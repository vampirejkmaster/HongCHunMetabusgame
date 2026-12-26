// 🌊 9경의 물: 플로우맵으로 흐르는 물 면과, 떨어지고 튀고 피어오르는 물방울(파티클). 흐름 계산은 water-rules.js
// 그래픽 품질이 '낮음'이면 구역 파일이 전부터 쓰던 간단한 물을 그린다
import * as THREE from 'three';
import { currentQuality } from './gfx.js';
import { flowGrid } from './water-rules.js';

const AMOUNT = { low: 0, mid: 0.6, high: 1 };      // 물방울 수의 배율. 0 이면 간단한 물
export const waterAmount = () => AMOUNT[currentQuality()];

const TILE = 4.5, TURN = 2.4;                       // 물결 그림 한 장의 크기(m), 한 번 밀려가는 시간(초)
// 잔물결 그림 (이어 붙여도 티가 안 난다). r 높낮이, g 거품 그물, b·a 기울기
function rippleTexture(rand) {
  const N = 128, layer = (f) => { const g = Array.from({ length: f * f }, rand); return (x, y) => { const u = x / N * f, v = y / N * f, i = Math.floor(u), j = Math.floor(v), s = (t) => t * t * (3 - 2 * t), a = s(u - i), b = s(v - j), at = (p, q) => g[(q % f) * f + p % f]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };
  const fbm = (list) => { const ls = list.map(([f, w]) => [layer(f), w]); return (x, y) => ls.reduce((n, [l, w]) => n + l(x, y) * w, 0); };
  const high = fbm([[6, 0.5], [13, 0.3], [27, 0.2]]), net = fbm([[5, 0.55], [11, 0.3], [23, 0.15]]), data = new Uint8Array(N * N * 4), H = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = high(x, y);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, dx = H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N], dy = H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x];
    data.set([H[i] * 255, 255 * Math.max(0, 1 - Math.abs(net(x, y) - 0.5) * 5), 127.5 + 127.5 * Math.max(-1, Math.min(1, dx * 5)), 127.5 + 127.5 * Math.max(-1, Math.min(1, dy * 5))], i * 4);
  }
  const t = new THREE.DataTexture(data, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// 흐르는 물 면. flow: water-rules.js 의 makeFlow 값(이미 만든 그물이 있으면 대신 grid. grid.y 가 있으면 자리마다 높이가 다르다), fade: 물가를 투명하게 녹인다, speed: 물길 한가운데의 빠르기(m/초) → { mesh, update(time) }
export function flowWater({ flow, grid = flowGrid(flow), y, speed = 1.1, shallow = '#6fb3ac', deep = '#3b837f', rand, fade = false }) {
  const n = grid.pos.length / 2, geo = new THREE.BufferGeometry(), time = { value: 0 };
  geo.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: n }, (_, i) => [grid.pos[i * 2], grid.y?.[i] ?? 0, grid.pos[i * 2 + 1]]).flat(), 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [0, 1, 0]).flat(), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(grid.pos.map((v) => v / TILE), 2));
  geo.setAttribute('flow', new THREE.Float32BufferAttribute(grid.flow, 4)); geo.setIndex(grid.index);
  const mat = new THREE.MeshStandardMaterial({ map: rippleTexture(rand), roughness: 0.2, ...(fade && { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }) });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { time, push: { value: speed * TURN / TILE }, shallow: { value: new THREE.Color(shallow) }, deepC: { value: new THREE.Color(deep) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 flow; varying vec4 vFlow;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvFlow = flow;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float time, push; uniform vec3 shallow, deepC; varying vec4 vFlow; vec4 rip;')
      // 물결을 흐르는 쪽으로 밀다가 되돌리는 두 장을 번갈아 겹쳐, 되돌아가는 순간이 보이지 않게 한다
      .replace('#include <map_fragment>', `float ph = time / ${TURN.toFixed(1)} + texture2D(map, vMapUv * .31).r, pa = fract(ph), pb = fract(ph + .5);
rip = mix(texture2D(map, vMapUv - vFlow.xy * pa * push), texture2D(map, vMapUv + .43 - vFlow.xy * pb * push), abs(1. - 2. * pa));
float rush = .3 * smoothstep(.55, 1.5, length(vFlow.xy)) + vFlow.z, white = smoothstep(1. - rush, 1.18 - rush, rip.g) * smoothstep(.02, .2, rush);
diffuseColor.rgb = mix(mix(shallow, deepC, vFlow.w) * (.74 + .52 * rip.r), vec3(.93, .97, .97), white * .85);${fade ? ' diffuseColor.a *= smoothstep(.02, .3, vFlow.w);' : ''}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec2 tilt = (rip.ba - .5) * (.5 + .5 * min(1., length(vFlow.xy))); normal = normalize((viewMatrix * vec4(-tilt.x, 1., -tilt.y, 0.)).xyz);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .9, white);');
  };
  if (fade) mat.customProgramCacheKey = () => 'flow-fade';
  const mesh = new THREE.Mesh(geo, mat); mesh.position.y = y; mesh.receiveShadow = true;
  return { mesh, update(t) { time.value = t; } };
}

// 폭포의 물방울: 떨어지는 물방울(drops), 바닥에서 튀는 물(splash), 피어오르는 물안개(mist)를 한 번에 그린다. 앞(+z)으로 튄다
// top·foot: [x, y, z] 넘어오는 자리와 떨어지는 자리, wide: [위, 아래] 반폭, bulge: 떨어지며 앞으로 나오는 거리
export function fallDrops({ top, foot, wide, bulge = 0, drops, splash, mist, amount, rand }) {
  const kinds = [drops, splash, mist].flatMap((n, k) => Array(Math.round(n * amount)).fill(k)), geo = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(2, 2), time = { value: 0 };
  geo.setAttribute('position', quad.attributes.position); geo.setIndex(quad.index); geo.instanceCount = kinds.length;
  geo.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(kinds.length * 4).map(() => rand()), 4)); geo.setAttribute('kind', new THREE.InstancedBufferAttribute(new Float32Array(kinds), 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), time, top: { value: new THREE.Vector3(...top) }, foot: { value: new THREE.Vector3(...foot) }, wide: { value: new THREE.Vector2(...wide) }, bulge: { value: bulge } },
    vertexShader: `#include <common>
#include <fog_pars_vertex>
attribute vec4 seed; attribute float kind; uniform float time, bulge; uniform vec3 top, foot; uniform vec2 wide; varying vec2 q; varying float a, soft;
void main(){ vec3 p, dir = vec3(0., 1., 0.); vec2 size; q = position.xy; soft = step(1.5, kind);
  if (kind < .5) { float k = fract(time * (.36 + .16 * seed.y) + seed.x), f = mix(k, k * k, .55), s = seed.z * 2. - 1.;
    p = mix(top, foot, f); p.x += s * mix(wide.x, wide.y, f) + (seed.w - .5) * f * f * 1.6; p.z += bulge * f * f + (.25 + seed.w) * f;
    size = vec2(.035 + .05 * seed.w, .28 + .75 * f * (.5 + seed.y)); a = .62 * smoothstep(0., .06, k) * smoothstep(1., .95, k);
  } else if (kind < 1.5) { float k = fract(time * (.75 + .5 * seed.y) + seed.x), t = k * 1.15, an = (seed.z - .5) * 2.7, o = 1. + 3.4 * seed.w, up = 2.6 + 3.2 * fract(seed.w * 7.3);
    vec3 v = vec3(sin(an) * o, up - 9.8 * t, cos(an) * o); p = foot + vec3((seed.y - .5) * wide.y * 2., .1, bulge) + vec3(v.x * t, up * t - 4.9 * t * t, v.z * t); p.y = max(p.y, foot.y);
    dir = normalize(v); size = vec2(.022 + .03 * seed.y, .04 + .07 * seed.y); a = .6 * smoothstep(0., .08, k) * smoothstep(1., .6, k);
  } else { float k = fract(time * (.055 + .03 * seed.y) + seed.x);
    p = foot + vec3((seed.z - .5) * 7. * (.6 + .9 * k), .8 + 5.5 * k, bulge + .4 + 3.2 * k); size = vec2((.8 + .6 * seed.w) * (1.5 + 2.5 * k)); a = .42 * sin(3.14159 * k); }
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.); vec2 d = (modelViewMatrix * vec4(dir, 0.)).xy; d = length(d) > .05 ? normalize(d) : vec2(0., 1.);
  a *= smoothstep(1.2, 4., -mvPosition.z); mvPosition.xy += d * q.y * size.y + vec2(d.y, -d.x) * q.x * size.x; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `#include <common>
#include <fog_pars_fragment>
varying vec2 q; varying float a, soft; void main(){ float r = length(q); gl_FragColor = vec4(.95, .985, 1., a * mix(smoothstep(1., .35, r), pow(max(0., 1. - r), 1.5), soft));
#include <colorspace_fragment>
#include <fog_fragment>
}`,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 4;
  return { mesh, update(t) { time.value = t; } };
}
