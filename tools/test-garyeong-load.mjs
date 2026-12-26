// 가령폭포 장면을 화면 없이 실제로 지어 본다: 오류 없이 지어지는지, 들어갈 때 오래 걸리지 않는지. node tools/test-garyeong-load.mjs
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const three = new URL('../vendor/three.module.js', import.meta.url).href;
registerHooks({ resolve: (name, ctx, next) => (name === 'three' ? { url: three, shortCircuit: true } : next(name, ctx)) });
// 브라우저가 아니라서 없는 것들의 흉내. 그림판은 무엇을 불러도 아무 일도 하지 않는다
const pen = new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.window = globalThis; globalThis.location = { search: '' }; globalThis.document = { createElement: () => ({ getContext: () => pen }) };
globalThis.localStorage = { getItem: () => null, setItem() {} };
const THREE = await import(three), { GARYEONG } = await import('../src/garyeong.js');

const LIMIT = 4000;      // 지금은 1.3초쯤. 땅 색 계산이 6.9초까지 늘어난 적이 있어 그 사이로 잡았다
for (const quality of ['low', 'mid', 'high']) {
  location.search = `?quality=${quality}`; let s = 23, parts = 0; const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, g = new THREE.Group();
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const t = process.cpuUsage(), update = GARYEONG.build({ g, season: 'summer', rand, add, many: (geo, mat, list) => g.add(new THREE.InstancedMesh(geo, mat, list.length)), ribbon: (line, half, y, mat) => add(new THREE.PlaneGeometry(1, 1), mat, 0, 0, 0), flowTexture: () => new THREE.Texture() });
  const ms = process.cpuUsage(t).user / 1000; g.traverse(() => parts++);
  assert.equal(typeof update, 'function'); assert(parts > 20); assert(ms < LIMIT, `${quality}: 장면을 짓는 데 ${ms.toFixed(0)}ms`); console.log(`${quality} ${ms.toFixed(0)}ms, 모형 ${parts}`);
}
console.log('가령폭포 짓기 시험 통과');
