// node tools/test-sogari-den.mjs : 쏘가리 돌틈 자리, 헤엄치는 길, 덮치는 시간
import assert from 'node:assert/strict';
import { REACH, midOf, edgeOf, layout } from '../src/fish-river-rules.js';
import { loopAt, nearestDen, strikeSec, leapAt, followAt, LOOP, LEAP_SEC, DEN_PASS } from '../src/sogari-den-rules.js';

for (const id of Object.keys(REACH)) {
  const R = REACH[id], { dens, rocks } = layout(id);
  assert.ok(dens.length >= 3 && dens.length <= 5, id);
  for (const d of dens) {
    assert.ok(edgeOf(R, d.x, d.z) < -LOOP - 1 && Math.abs(d.x) < 40, `${id} 물속이고 낚시 자리에서 보인다`);
    assert.ok(d.z >= midOf(R, d.x), `${id} 낚시하는 쪽 물이다`);
    const own = rocks.slice(-dens.length * 4);
    for (let t = 0; t < 40; t += 0.1) { const p = loopAt(d, t); assert.ok(own.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > o.k * 1.05), `${id} 은신처 돌을 뚫지 않는다`); assert.ok(Math.abs(Math.hypot(p.dx, p.dz) - 1) < 1e-9); }
    assert.ok(dens.every((o) => o === d || Math.hypot(o.x - d.x, o.z - d.z) > DEN_PASS * 2), '돌틈끼리 떨어져 있다');
  }
  assert.equal(nearestDen(dens, dens[1].x, dens[1].z).i, 1); assert.notEqual(nearestDen(dens, dens[1].x, dens[1].z, (i) => i === 1).i, 1); assert.equal(nearestDen(dens, 0, 0, () => true), null);
}
assert.ok(strikeSec(0) >= 0.4 && strikeSec(100) <= 1.1);
assert.equal(leapAt(-1), 0); assert.equal(leapAt(LEAP_SEC), 0); assert.ok(leapAt(LEAP_SEC / 2) > 0.99); assert.ok(followAt(1) > 0.7 && followAt(1) < 1 && followAt(2) === 0, '따라오지만 닿지 않는다');
console.log('쏘가리 돌틈 시험 통과');
