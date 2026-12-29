// 수확 장면의 셈: node tools/test-harvest-rules.mjs
import assert from 'node:assert/strict';
import { addHarvest, stepHarvest, totalOf, gradeText, pulled, END, LIFT_AT, LONGEST, PICKS } from '../src/harvest-rules.js';
import { GRADES } from '../src/farm-rules.js';
const box = (grade = 2, qty = 15, crop = 'corn') => ({ crop, grade, qty });
assert.equal(addHarvest(null, null), null); assert.equal(addHarvest(null, { rotten: true, crop: 'corn' }), null, '썩은 작물은 장면이 없다');
let s = addHarvest(null, box()); assert.equal(totalOf(s), 15); assert.equal(gradeText(s, GRADES), '품질 상');
s = stepHarvest(s, 1); assert.equal(addHarvest(s, { rotten: true, crop: 'corn' }), s, '떠 있던 장면은 그대로');
const two = addHarvest(s, box(3, 10)); assert.equal(two.t, 1, '다시 시작하지 않는다'); assert.equal(two.end, END); assert.equal(totalOf(two), 25); assert.equal(gradeText(two, GRADES), '최상 10 · 상 15'); assert.equal(totalOf(s), 15);
let late = { ...s, t: 4 }; late = addHarvest(late, box()); assert.ok(late.end > END, '들어 올린 뒤에 더 거두면 조금 더 보여 준다');
for (let i = 0; i < 50; i++) late = addHarvest(stepHarvest(late, 0.1) ?? late, box()); assert.ok(late.end <= LONGEST, '끝없이 늘어나지 않는다');
const other = addHarvest(two, box(1, 10, 'potato')); assert.deepEqual([other.crop, other.t, totalOf(other)], ['potato', 0, 10], '다른 작물은 새 장면');
assert.equal(stepHarvest(null, 1), null); assert.equal(stepHarvest({ ...s, t: END - 0.01 }, 0.02), null);
PICKS.forEach((at, i) => { assert.equal(pulled(at, i), 0); assert.equal(pulled(LIFT_AT, i), 1, '들어 올리기 전에 다 뽑힌다'); });
console.log('수확 장면 셈 시험 통과');
