// 홍천 9경 장면을 화면 없이 실제로 지어 본다: 오류와 잘못된 숫자 없이 지어지는지, 들어갈 때 오래 걸리지 않는지. node tools/test-nine-load.mjs
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const three = new URL('../vendor/three.module.js', import.meta.url).href;
registerHooks({ resolve: (name, ctx, next) => (name === 'three' ? { url: three, shortCircuit: true } : next(name, ctx)) });
// 브라우저가 아니라서 없는 것들의 흉내. 그림판은 무엇을 불러도 아무 일도 하지 않는다
const pen = new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.window = globalThis; globalThis.location = { search: '' }; globalThis.document = { createElement: () => ({ getContext: () => pen }) };
globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.innerWidth = 412; globalThis.innerHeight = 760;
const THREE = await import(three), { instanced } = await import('../src/gfx.js');

const LIMIT = 4000;      // 가령폭포의 땅 색 계산이 6.9초까지 늘어난 적이 있어 지금 값과 그 사이로 잡았다
for (const name of ['miyakgol', 'yongso', 'saldun', 'garyeong', 'sutasa', 'sambong', 'garisan', 'geumhak', 'palbong']) {
  const zone = (await import(`../src/${name}.js`))[name.toUpperCase()], said = [];
  for (const quality of ['low', 'mid', 'high']) {
    location.search = `?quality=${quality}`; let s = 23, tris = 0; const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, g = new THREE.Group();
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
    const t = process.cpuUsage(), update = zone.build({ g, season: 'summer', rand, add, many: (geo, mat, list) => g.add(instanced(geo, mat, list)), ribbon: (line, half, y, mat) => add(new THREE.PlaneGeometry(1, 1), mat, 0, 0, 0), flowTexture: () => new THREE.Texture() });
    const ms = process.cpuUsage(t).user / 1000; assert.equal(typeof update, 'function'); assert(ms < LIMIT, `${name} ${quality}: 장면을 짓는 데 ${ms.toFixed(0)}ms`);
    update(0.016, 1, zone.createWalk([]));
    g.traverse((m) => {
      const p = m.geometry?.attributes.position; if (!p) return; assert(p.array.every(Number.isFinite), `${name} ${quality}: 잘못된 자리 값`); if (m.instanceMatrix) assert(m.instanceMatrix.array.every(Number.isFinite), `${name} ${quality}: 잘못된 자리 값`);
      const c = m.material.vertexColors ? m.geometry.attributes.color : true; assert(c, `${name} ${quality}: 색이 없는 모양에 색 재질을 썼다(검게 보인다)`);
      if (m.material.map || m.material.normalMap) assert(m.isSprite || m.isPoints || m.geometry.attributes.uv, `${name} ${quality}: 무늬 자리가 없다`);
      if (m.isMesh) tris += (m.geometry.index?.count ?? p.count) / 3 * (m.isInstancedMesh ? m.count : 1);
    });
    said.push(`${quality} ${ms.toFixed(0)}ms 세모 ${Math.round(tris / 1000)}천`);
  }
  console.log(name, said.join(' · '));
}
console.log('9경 짓기 시험 통과');
