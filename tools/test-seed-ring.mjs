import assert from 'node:assert';
import { ringSlots, CHIP } from '../src/seed-ring.js';
const a = ringSlots(5);
assert.equal(a.length, 5); assert.equal(a[2].x, 0); assert.equal(a[0].x, -a[4].x); assert(a.every((p) => p.y <= 0), '반원은 머리 위쪽만');
const c = ringSlots(4, 360);
assert.equal(c[0].x, 0); assert(c.some((p) => p.y > 0), '완전한 원은 아래쪽도 쓴다');
assert.deepEqual(ringSlots(1), [{ x: 0, y: -72 }]);
for (const [n, span] of [[2, 140], [5, 140], [7, 140], [7, 360], [10, 360]]) {   // 아이콘끼리 겹치지 않는다
  const s = ringSlots(n, span);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) assert(Math.hypot(s[i].x - s[j].x, s[i].y - s[j].y) >= CHIP + 6, `겹침 n=${n} span=${span}`);
}
console.log('seed-ring ok');
