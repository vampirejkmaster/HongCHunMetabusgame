// node tools/test-farm-rules.mjs
import assert from 'node:assert/strict';
import * as R from '../src/farm-rules.js';
import { LOTS, LOT_COUNT, LOT_HALF, HOMELAND, fallbackSlot } from '../src/lots.js';
import { LOT_COUNT as SERVER_COUNT } from '../server/src/lots.js';

const f = R.newFarm();
let t = 1000;
assert.equal(f.seeds.corn, 5);
assert.equal(R.phaseOf(f.plots[0], t), 'wild');
f.items.compost = f.items.mulch = 1;
assert.equal(R.spreadCompost(f, 0, t), false, '돌·잡초가 있으면 퇴비 불가');
assert.equal(R.clearSeconds(f), 2);
for (let i = 0; i < 3; i++) { assert(R.clearOne(f, 0, 'rocks')); assert(R.clearOne(f, 0, 'weeds')); }
assert.equal(R.clearOne(f, 0, 'rocks'), false);
assert.equal(R.layMulch(f, 0, t), false, '퇴비 전에는 멀칭 불가');
assert(R.spreadCompost(f, 0, t));
assert.equal(R.layMulch(f, 0, t + 1), false, '색이 다 변하기 전');
t += R.COMPOST_SEC;
assert(R.layMulch(f, 0, t));
assert.equal(R.plant(f, 0, 'corn', t + 9, 'clear'), false, '멀칭 10초 전');
t += R.MULCH_SEC;
assert(R.plant(f, 0, 'corn', t, 'clear'));
assert.equal(f.seeds.corn, 4);
assert(R.water(f, 0, t + 1)); assert(R.water(f, 0, t + 2)); assert.equal(R.water(f, 0, t + 3), false);
assert.equal(R.water(f, 0, t + 11), false);
assert.equal(R.harvest(f, 0, t + 11), null);
const box = R.harvest(f, 0, t + R.SPROUT_SEC + R.GROW_SEC);
assert.deepEqual(box, { crop: 'corn', grade: 3, qty: 2 });
assert.equal(R.phaseOf(f.plots[0], t + 99), 'cleared');
assert.equal(R.gradeOf(0, 'snow'), 0);

R.addStock(f, 'corn', 1);
assert.equal(R.stock(f, 'corn'), 3);
assert.equal(R.takeStock(f, 'corn', 4), false);
assert(R.takeStock(f, 'corn', 2));
assert.equal(R.stock(f, 'corn'), 1);
assert.equal(f.storage.boxes[0].qty, 1);

assert.deepEqual(R.restore(R.snapshot(f), t + 100), f);
const old = R.restore({ v: 1, inventory: { corn: 2 }, harvested: { corn: 7 }, plots: [{ i: 0, id: 'corn', t0: 1 }] }, t);
assert.equal(old.seeds.corn, 3);
assert.equal(R.stock(old, 'corn'), 7);
assert.deepEqual(R.restore({ v: 2, plots: 'x', storage: { boxes: [null, { crop: 'zz', qty: 3 }] } }, t).storage.boxes, []);

assert.equal(LOT_COUNT, SERVER_COUNT);
for (const a of LOTS) {
  assert(a.x - LOT_HALF.w >= HOMELAND.minX && a.x + LOT_HALF.w <= HOMELAND.maxX && a.z - LOT_HALF.d >= HOMELAND.minZ && a.z + LOT_HALF.d <= HOMELAND.maxZ, '집터가 평지 밖');
  for (const b of LOTS) if (a !== b) assert(Math.abs(a.x - b.x) >= 2 * LOT_HALF.w || Math.abs(a.z - b.z) >= 2 * LOT_HALF.d, '집터가 겹침');
}
assert(fallbackSlot('abc12345') < LOT_COUNT);
console.log('farm rules OK');

// 이웃에게 보여 줄 밭 모습 글자
{
  const g = R.newFarm(); const now = 5000;
  const s = R.farmLook(g, now);
  assert.equal(s.length, 6);
  assert(/^[0-~]{6}$/.test(s));
  assert.deepEqual(R.parseLook(s)[0], { phase: 'wild', stage: -1 });
  g.plots[1] = { rocks: 0, weeds: 0, compost: 1, mulch: 2, crop: { id: 'corn', t0: now - R.SPROUT_SEC - R.GROW_SEC - 1, water: 1, weather: 'clear' } };
  assert.deepEqual(R.parseLook(R.farmLook(g, now))[1], { phase: 'ripe', stage: 3 });
  assert.deepEqual(R.parseLook('~~~~~~')[2], { phase: 'wild', stage: -1 });
  assert.deepEqual(R.parseLook('')[0], { phase: 'wild', stage: -1 });
  console.log('farm look ok');
}
