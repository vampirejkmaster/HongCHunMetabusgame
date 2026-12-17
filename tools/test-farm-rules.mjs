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
assert.equal(R.spreadCompost(f, 0, t), false, '갈기 전에는 퇴비 불가');
assert.equal(R.tillSeconds(f), R.TILL_SEC_HAND);
assert.deepEqual(R.till(f, 0, t), { tool: null, broke: null });
assert.equal(R.till(f, 0, t), null);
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
assert.deepEqual(box, { crop: 'corn', grade: 3, qty: 12 });
assert.equal(f.plots[0].t0, null);
assert.equal(R.phaseOf(f.plots[0], t + 99), 'cleared');
assert.equal(R.gradeOf(0, 'snow'), 0);

R.addStock(f, 'corn', 1);
assert.equal(R.stock(f, 'corn'), 13);
assert.equal(R.takeStock(f, 'corn', 14), false);
assert(R.takeStock(f, 'corn', 12));
assert.equal(R.stock(f, 'corn'), 1);
assert.equal(f.storage.boxes[0].qty, 1);

// 가장 비싼 도구를 쓰고, 부서지면 하나 줄고 다음 도구를 든다
{
  const g = R.newFarm(); g.items.shovel = 2; g.items.hoe = 1;
  assert.equal(R.bestTool(g), 'hoe');
  assert.equal(R.tillSeconds(g), R.TILL_SEC);
  assert.deepEqual(R.till(g, 0, 0, () => 0.05), { tool: 'hoe', broke: 'hoe' });
  assert.equal(R.bestTool(g), 'shovel');
  g.plots[0] = R.newPlot();
  assert.deepEqual(R.till(g, 0, 0, () => 0.5), { tool: 'shovel', broke: null });
  assert.equal(g.items.shovel, 2);
}
// 1시간: 밭마다 따로 잰다
{
  const g = R.newFarm(); g.plots.push(R.newPlot());
  R.till(g, 0, 100); R.till(g, 1, 2000);
  assert.equal(R.expire(g, 100 + R.CYCLE_SEC - 1), 0);
  assert.equal(R.expire(g, 100 + R.CYCLE_SEC), 1);
  assert.equal(g.plots[0].tilled, false);
  assert.equal(g.plots[1].tilled, true);
}
// 6칸 밭 저장 → 넓은 밭 하나, 심어 둔 작물은 씨앗으로
{
  const g = R.restore({ v: 2, seeds: { corn: 1 }, items: { shovel: 1 }, plots: [{ crop: { id: 'corn' } }, {}, { crop: { id: 'corn' } }] }, 10);
  assert.equal(g.seeds.corn, 3); assert.equal(g.items.shovel, 1);
  assert.equal(g.plots.length, 1); assert.equal(g.plots[0].tilled, false);
}
assert(R.litterOf(7).length >= 8);
assert.deepEqual(R.litterOf(7), R.litterOf(7));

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
  g.plots[0] = { tilled: true, compost: 1, mulch: 2, crop: { id: 'corn', t0: now - R.SPROUT_SEC - R.GROW_SEC - 1, water: 1, weather: 'clear' } };
  assert.deepEqual(R.parseLook(R.farmLook(g, now))[0], { phase: 'ripe', stage: 3 });
  assert.deepEqual(R.parseLook('~~~~~~')[0], { phase: 'wild', stage: -1 });
  assert.deepEqual(R.parseLook('')[0], { phase: 'wild', stage: -1 });
  console.log('farm look ok');
}

// 창고: 작물 박스·낱개 + 물고기 쌓기, 저장·복원
{
  const g = R.newFarm();
  assert.deepEqual(R.warehouse(g), []);
  g.storage.boxes.push({ crop: 'corn', grade: 2, qty: 12 }, { crop: 'corn', grade: 2, qty: 12 }, { crop: 'corn', grade: 0, qty: 12 });
  R.addStock(g, 'corn', 3);
  assert(R.addItem(g, 'sweetfish', 3, 2));
  assert(R.addItem(g, 'sweetfish', 1, 1));
  assert(!R.addItem(g, 'nothing', 0, 1));
  assert.deepEqual(R.warehouse(g), [
    { id: 'corn', grade: 2, qty: 24 }, { id: 'corn', grade: 0, qty: 12 }, { id: 'corn', grade: -1, qty: 3 },
    { id: 'sweetfish', grade: 3, qty: 2 }, { id: 'sweetfish', grade: 1, qty: 1 }]);
  const h = R.restore(R.snapshot(g), 100);
  assert.deepEqual(R.warehouse(h), R.warehouse(g));
  assert.deepEqual(R.warehouse(R.restore({ v: 3, storage: { stacks: { zz: [1, 1, 1, 1], sweetfish: [-5, 'x', 2.7] } } }, 1)), [{ id: 'sweetfish', grade: 2, qty: 2 }]);
  console.log('warehouse ok');
}
