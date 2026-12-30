// 홍천강 낚시터: 물 그물이 물가 선에 맞는지, 물살이 구간마다 다른지, 돌과 나무가 제자리인지. node tools/test-fish-river.mjs
import assert from 'node:assert/strict';
import { REACH, X0, X1, edgeOf, halfOf, midOf, layout, riverGrid, bedDepth, DEPTH, solidsIn, CAST, castReach } from '../src/fish-river-rules.js';

import { riffleAt, poolAt } from '../src/sogari-den-rules.js';
import { step } from '../src/solids.js';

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
for (const [id, R] of Object.entries(REACH)) {      // 수심: 물 밖 0, 여울은 얕고 소는 깊고, 정한 깊이를 넘지 않고, 물가에서 갑자기 깊어지지 않는다
  let deepest = 0, riffle = 0;
  for (let x = X0; x <= X1; x++) for (let z = -40; z <= 40; z += 0.5) {
    const d = bedDepth(id, x, z), e = edgeOf(R, x, z); if (e >= 0) assert.equal(d, 0); else assert(d > 0 && d <= DEPTH[id].pool);
    if (e > -0.5) assert(d < 0.1, `${id}: 물가 ${d}`); deepest = Math.max(deepest, d); if (riffleAt(id, x) > 0.99) riffle = Math.max(riffle, d);
  }
  assert(deepest > DEPTH[id].pool * 0.9, `${id}: 소 ${deepest}`); assert(riffle <= DEPTH[id].riffle && poolAt(id, 31) > 0.9);
  // 걸어서 건너기: 큰 돌과 나무를 비켜 건너편 땅에 닿는다
  const solids = solidsIn(layout(id)); let crossed = 0;
  for (let x = -70; x <= 70; x += 5) {
    let px = x, pz = midOf(R, x) + halfOf(R, x) + 2; const goal = midOf(R, x) - halfOf(R, x) - 2;
    for (let i = 0; i < 1500 && pz > goal; i++) [px, pz] = step(solids, px, pz, px, pz - 0.08);
    if (pz <= goal) crossed++;
  }
  assert(crossed >= 27, `${id}: 29곳 가운데 ${crossed}곳만 건넜다`); console.log(`${id}: 가장 깊은 곳 ${deepest.toFixed(1)}m, 여울 ${riffle.toFixed(1)}m, 건넌 곳 ${crossed}/29`);
}
assert(white.up > white.mid && white.mid > white.down, '상류일수록 흰 물결이 많다'); assert(X0 < X1);
// 던지기: 힘을 채울수록 멀리 가고, 끝까지 채우면 가장 멀리 간다(끝에서 코앞에 떨어지던 버그)
{ let was = CAST.least; for (let i = 0; i <= 1000; i++) { const d = castReach(i / 1000, () => true); assert(d >= was && d - was < 0.1, `힘 ${i / 10}%: ${was} → ${d}`); was = d; } assert(was > CAST.most - 0.1 && was < CAST.most); }
for (const [id, R] of Object.entries(REACH)) for (let x = -60; x <= 60; x += 5) {
  const z = midOf(R, x) + halfOf(R, x) + 0.3, wet = (d) => edgeOf(R, x, z - d) < 0, full = castReach(1, wet), width = 2 * halfOf(R, x);
  assert(wet(full) && full > Math.min(CAST.most, width) - 0.6, `${id} ${x}: 끝까지 채우면 ${full}m`);      // 상류처럼 30m가 건너편 땅이면 건너편 물가
}
assert(Math.abs(castReach(1, (d) => d < 12) - 12) <= 0.5 && castReach(0.98, (d) => d < 12) === 0 && castReach(1, () => false) === 0);
