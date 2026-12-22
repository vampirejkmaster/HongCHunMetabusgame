import assert from 'node:assert';
import { ringSlots } from '../src/seed-ring.js';
const a = ringSlots(5);
assert.equal(a.length, 5); assert.equal(a[2].x, 0); assert.equal(a[0].x, -a[4].x); assert(a.every((p) => p.y <= 0), '반원은 머리 위쪽만');
const c = ringSlots(4, 360);
assert.equal(c[0].x, 0); assert(c.some((p) => p.y > 0), '완전한 원은 아래쪽도 쓴다');
assert.deepEqual(ringSlots(1), [{ x: 0, y: -88 }]);
console.log('seed-ring ok');
