// node tools/test-stall-pool.mjs — 공터 좌판 배정
import assert from 'node:assert/strict';
import { poolStalls } from '../src/stall-pool.js';
const L = (seller, mine = false) => ({ seller, mine, id: 'corn', qty: 1 });
assert.deepEqual(poolStalls([], 12), { slots: [], rest: 0 });
let r = poolStalls([L('하나'), L('가나'), L('나', true), L('가나')], 12);
assert.deepEqual(r.slots.map((s) => s.who), ['나', '가나', '하나']); assert.equal(r.slots[1].ls.length, 2); assert(r.slots[0].mine);
r = poolStalls(Array.from({ length: 15 }, (_, i) => L('상인' + String(i).padStart(2, '0'))), 12);
assert.equal(r.slots.length, 12); assert.equal(r.rest, 3);
console.log('stall-pool OK');
