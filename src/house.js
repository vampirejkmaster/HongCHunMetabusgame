// 🏠 규칙으로 짓는 건물: house-rules.js 의 설계를 재료마다 한 덩어리 모형으로 만든다. 새 건물은 설계(spec)와 색만 바꿔 쓴다
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { houseFaces } from './house-rules.js';
import { textured } from './texture.js';
import { woodTile, plasterTile, roofTile } from './texture-rules.js';

// 눈: 위를 보는 면에만 쌓인다. snow.value 0~1 이 늘면 군데군데에서 시작해 고르게 덮인다
function snowy(mat, snow) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.snow = snow;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform float snow;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float patchy = .5 + .25 * (sin(vAt.x * 5. + sin(vAt.z * 4.)) + sin(vAt.z * 6. + vAt.x * 2.)), upward = smoothstep(.3, .6, dot(normal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .93, .97), upward * smoothstep(0., .35, snow * 1.35 - patchy));`);
  };
  return mat;
}
// 밤에 불 켜진 유리와 쌓인 눈을 맞춘다. light 0(꺼짐)~1(켜짐), snow 0~1
export function houseLook(mats, light, snow) { mats.glass.emissiveIntensity = light; mats.snow.value = snow; }
// colors: 재료 이름마다 색. 재질은 여러 채가 나눠 쓰므로 한 번만 만든다
export function houseMats(colors) {
  const tile = { wall: plasterTile, stone: plasterTile, wood: woodTile, door: woodTile, frame: woodTile, roof: roofTile };
  const snow = { value: 0 }, mats = Object.fromEntries(Object.entries(colors).map(([k, c]) => { const m = makeMat(c, { vertexColors: true }); return [k, tile[k] ? textured(m, tile[k]()) : m]; }));
  for (const k of ['roof', 'ridge', 'stone', 'frame']) snowy(mats[k], snow);
  mats.glass.emissive.set('#ffc266'); mats.glass.emissiveIntensity = 0;
  return { ...mats, snow };
}
export function houseModel(spec, mats) {
  const g = new THREE.Group();
  for (const [name, faces] of Object.entries(houseFaces(spec))) {
    const pos = [], uv = [], shade = []; for (const f of faces) for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...f.p[i]); uv.push(...f.uv[i]); shade.push(f.c[i], f.c[i], f.c[i]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3)); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, mats[name]));
  }
  return g;
}
