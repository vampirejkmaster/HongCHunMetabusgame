// 🏠 규칙으로 짓는 건물: house-rules.js(집)와 town-rules.js(마을 건물)의 설계를 재료마다 한 덩어리 모형으로 만든다
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { TOWN } from './town-rules.js';
import { tileTexture } from './texture.js';
import { GAIN, woodTile, plasterTile, roofTile } from './texture-rules.js';

// 눈: 위를 보는 면에만 쌓인다. snow.value 0~1 이 늘면 군데군데에서 시작해 고르게 덮인다. grain: 무늬의 잘기(넓은 옥상은 크고 성기게)
function snowy(mat, snow, grain) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.snow = snow; s.uniforms.grain = { value: grain };      // 글자로 끼워 넣으면 다른 재료와 섞인다(같은 프로그램을 나눠 쓴다)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform float grain;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position * grain;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform float snow;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float patchy = .5 + .25 * (sin(vAt.x * 5. + sin(vAt.z * 4.)) + sin(vAt.z * 6. + vAt.x * 2.)), upward = smoothstep(.3, .6, dot(normal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .93, .97), upward * smoothstep(0., .35, snow * 1.35 - patchy));`);
  };
  return mat;
}
// 지은 건물 모두: 밤이면 유리에 불이 켜지고(약 2초에 걸쳐), 땅에 눈이 쌓인 만큼(snow 0~1) 지붕에도 쌓인다. 매 장면 부른다
const glasses = [], cover = { value: 0 }; let light = null;
export function houseLook(night, snow, dt) {
  light = light === null ? +night : Math.min(1, Math.max(0, light + (night ? dt : -dt) / 2)); cover.value = snow; for (const m of glasses) m.emissiveIntensity = light;
}
// 밤이면 스스로 빛나는 재질로 등록한다
export const litAtNight = (m) => { m.emissiveIntensity = light ?? 0; glasses.push(m); return m; };
const TILE = { wall: plasterTile, stone: plasterTile, brick: plasterTile, wood: woodTile, door: woodTile, frame: woodTile, roof: roofTile, tin: roofTile }, DRY = ['wall', 'wood', 'door', 'glass', 'pane', 'soil', 'leaf', 'petal', 'berry', 'sack', 'seat', 'curb', 'yellow'];      // DRY: 눈이 쌓이지 않는 재료(처마나 승강장 지붕 밑에 있는 것도)
// colors: 재료 이름마다 색. 재질은 여러 채가 나눠 쓰므로 한 번만 만든다. snow: 땅에 눈이 쌓이는 곳인지(장터 땅에는 쌓이지 않는다)
export function houseMats(colors, snow = true) {
  const mats = Object.fromEntries(Object.entries(colors).map(([k, c]) => {
    const m = makeMat(c, { vertexColors: true }), tile = TILE[k]; if (tile) { m.map = tileTexture(tile); m.color.multiplyScalar(GAIN); }
    return [k, !snow || DRY.includes(k) ? m : snowy(m, cover, ['roof', 'ridge', 'stone', 'frame'].includes(k) ? 1 : 0.3)];
  }));
  mats.glass.emissive.set('#ffc266'); litAtNight(mats.glass);
  return mats;
}
export function houseModel(built, mats) {
  const g = new THREE.Group();
  for (const [name, faces] of Object.entries(built)) {
    const pos = [], uv = [], shade = []; for (const f of faces) for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...f.p[i]); uv.push(...f.uv[i]); shade.push(f.c[i], f.c[i], f.c[i]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3)); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, mats[name]));
  }
  return g;
}
// 마을 건물 하나. id: school, coop, terminal, chicken, office, estate, bzoffice(5일장 거래소), gmoffice(시장 거래소)
export const townModel = (id, snow) => houseModel(TOWN[id].build(), houseMats(TOWN[id].colors, snow));
