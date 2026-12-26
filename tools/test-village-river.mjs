// 면 마을: 냇물 그물이 실제 하천 안에만 있는지, 낮은 쪽으로 흐르는지, 나무·바위 자리가 품질과 상관없이 같은지. node tools/test-village-river.mjs
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
registerHooks({ resolve: (name, ctx, next) => (name === 'three' ? { url: three, shortCircuit: true } : next(name, ctx)) });
const pen = new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.location = { search: '' }; globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.document = { createElement: () => ({ getContext: () => pen }) };
const THREE = await import(three), { heightAt, buildWorld } = await import('../src/world.js'), { inRiver } = await import('../src/roads.js'), { RIVERS } = await import('../src/roads-data.js'), { riverNet, riverside, STEP } = await import('../src/village-river-rules.js');

const t0 = performance.now(), net = riverNet(RIVERS, heightAt), ms = performance.now() - t0, n = net.pos.length / 2;
assert(n > 1500 && n < 20000, `점 ${n}`); assert.equal(net.flow.length, n * 4); assert.equal(net.y.length, n); assert(net.flow.every(Number.isFinite) && net.y.every(Number.isFinite)); assert(ms < 1500, `${ms}ms`);
let off = 0, down = 0, total = 0;
for (let i = 0; i < n; i++) {
  const x = net.pos[i * 2], z = net.pos[i * 2 + 1], [vx, vz, , deep] = net.flow.slice(i * 4, i * 4 + 4);
  if ((deep > 0) !== inRiver(x, z)) off++; assert(Math.hypot(vx, vz) <= 1.001);
  if (deep > 0) { total++; if (heightAt(x + vx * 3, z + vz * 3) <= heightAt(x - vx * 3, z - vz * 3) + 0.25) down++; }
}
assert(off / n < 0.01, `하천 모양과 다른 점 ${off}`); assert(down / total > 0.8, `낮은 쪽으로 흐르는 곳 ${(down / total).toFixed(2)}`);
for (let k = 0; k < net.index.length; k += 303) { const P = (q) => [net.pos[net.index[k + q] * 2], net.pos[net.index[k + q] * 2 + 1]], [a, b, c] = [0, 1, 2].map(P); assert((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0, '뒤집힌 면'); }
const rand = (() => { let s = 5; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; })(), side = riverside(net, rand, (x, z) => !inRiver(x, z)); assert(side.pebbles.length > 150 && side.tufts.length > 150); assert(side.pebbles.every((o) => !inRiver(o.x, o.z)));
// 품질이 달라도 부딪히는 자리는 같다
const make = (q) => { location.search = `?quality=${q}`; const s = new THREE.Scene(), a = performance.now(), w = buildWorld(s); let draws = 0; s.traverse((o) => { if (o.isMesh) draws++; }); console.log(`${q} ${Math.round(performance.now() - a)}ms, 모형 ${draws}`); assert(draws < 260, '나무는 묶어서 그린다'); w.update(1); return w; };
const low = make('low'), mid = make('mid'); assert.deepEqual(low.nature, mid.nature); assert(low.nature.length > 100);
console.log(`면 마을 통과: 점 ${n}, ${Math.round(ms)}ms, 낮은 쪽 ${(100 * down / total).toFixed(0)}%`);
