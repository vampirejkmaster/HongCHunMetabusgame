// 홍천강 낚시터: 물 그물이 물가 선에 맞는지, 물살이 구간마다 다른지, 돌과 나무가 제자리인지. node tools/test-fish-river.mjs
import assert from 'node:assert/strict';
import { REACH, X0, X1, edgeOf, halfOf, midOf, layout, riverGrid } from '../src/fish-river-rules.js';

const white = {};
for (const [id, R] of Object.entries(REACH)) {
  const at = layout(id); assert.deepEqual(at, layout(id), `${id}: 늘 같은 자리`);
  for (const t of at.trees) assert(t.z < midOf(R, t.x) - halfOf(R, t.x) - 3.9, `${id}: 나무는 북쪽 건너편 땅에`);
  for (const o of [...at.reeds, ...at.gravel]) assert(edgeOf(R, o.x, o.z) >= -1e-9, `${id}: 갈대와 자갈은 물 밖에`);
  for (const o of at.rocks) assert(o.wet ? edgeOf(R, o.x, o.z) < 0 : edgeOf(R, o.x, o.z) > 1, `${id}: 돌`);
  const t0 = performance.now(), { pos, flow, index } = riverGrid(id, at.rocks), ms = performance.now() - t0, n = pos.length / 2;
  assert(n > 3000 && n < 9000, `${id}: 점 ${n}`); assert.equal(flow.length, n * 4); assert(flow.every(Number.isFinite)); assert.equal(Math.max(...index), n - 1); assert(ms < 1500, `${id}: ${ms}ms`);
  let shoreMax = 0, east = 0; white[id] = 0;
  for (let i = 0; i < n; i++) {
    const e = edgeOf(R, pos[i * 2], pos[i * 2 + 1]); assert(e < 1e-6, `${id}: 물이 물가 밖으로 번지지 않는다`);
    if (e > -1e-6) shoreMax = Math.max(shoreMax, flow[i * 4 + 3]); if (flow[i * 4] > 0) east++; white[id] += flow[i * 4 + 2] / n;
  }
  const deep = riverGrid(id, []).flow.filter((_, i) => i % 4 === 3); assert(shoreMax < 0.1, `${id}: 물가는 얕다 ${shoreMax}`); assert(Math.max(...deep) > 0.9, `${id}: 가운데는 깊다`); assert(east / n > 0.98, `${id}: 한쪽으로 흐른다`);
  // 세모가 모두 위를 본다 (화면에서 보이고 눌러진다)
  for (let k = 0; k < index.length; k += 300) { const [a, b, c] = [0, 1, 2].map((q) => index[k + q]), P = (i) => [pos[i * 2], pos[i * 2 + 1]], [ax, az] = P(a), [bx, bz] = P(b), [cx, cz] = P(c); assert((bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0, `${id}: 뒤집힌 면`); }
  console.log(`${id} 통과: 점 ${n}, ${Math.round(ms)}ms`);
}
assert(white.up > white.mid && white.mid > white.down, '상류일수록 흰 물결이 많다'); assert(X0 < X1);
