// node tools/test-underwater.mjs : 꽁꽁낚시 물속 장면에서 고기와 바늘이 제자리에 있는지
import assert from 'node:assert/strict';
import { depthY, ICE_Y, FLOOR_Y, HOOK, WIDE, newHunter, stepHunter, schoolAt, SCHOOL, lengthOf } from '../src/underwater-rules.js';

const run = (h, v, sec, see = () => {}, from = 0) => { for (let i = 0; i < sec * 30; i++) { stepHunter(h, v, 1 / 30, from + i / 30); see(h); } return h; };
assert.ok(depthY(0) < ICE_Y && depthY(100) - HOOK > FLOOR_Y, '바늘은 얼음 밑과 바닥 사이');
for (const depth of [5, 50, 100]) {
  const h = newHunter(), base = { depth, approach: 0, s: 0.6, progress: 0.2, surge: false };
  run(h, { ...base, state: 'wait' }, 20, (f) => assert.ok(f.y < ICE_Y - 0.1 && f.y > FLOOR_Y + 0.1));
  let touch = 9; run(h, { ...base, state: 'wait', approach: 0.95 }, 9, (f) => { touch = Math.min(touch, Math.hypot(f.x - f.hook.x, f.y - f.hook.y)); }); assert.ok(touch < 0.1, `미끼를 건드린다 ${touch}`);
  run(h, { ...base, state: 'bite' }, 0.6); assert.ok(Math.hypot(h.x, h.y - (depthY(depth) - HOOK)) < 0.05, '문다');
  for (const surge of [false, true]) run(h, { ...base, state: 'fight', surge, s: 0.9 }, 4, (f) => { assert.ok(Math.abs(f.x) < WIDE / 2 - 0.4 && f.y < ICE_Y && f.y > FLOOR_Y, '창 안에서 싸운다'); assert.equal(f.hook.x, f.x); assert.ok(f.float >= f.y); });
  run(h, { ...base, state: 'fight', progress: 1 }, 2); assert.ok(h.y > ICE_Y - 0.35, '다 감으면 구멍 밑까지 올라온다');
  assert.ok(Object.values(h).every((n) => typeof n === 'object' || Number.isFinite(n)));
}
for (let i = 0; i < SCHOOL; i++) for (let t = 0; t < 200; t += 0.5) { const a = schoolAt(i, t), b = schoolAt(i, t + 0.05); assert.ok(a.z < -0.7 && a.y > FLOOR_Y + 0.2 && a.y < ICE_Y - 0.2); if (Math.abs(b.x - a.x) < 1) assert.ok((b.x - a.x) * Math.cos(a.yaw) > 0, '앞을 보고 헤엄친다'); }
assert.ok(lengthOf(25) < lengthOf(50));
// 막 걸렸을 때는 아래로 처박히되 바닥을 뚫지 않는다
const duel = { state: 'fight', depth: 50, approach: 1, progress: 0.1, surge: false, s: 0.5 }, calmFish = run(run(newHunter(), { ...duel, state: 'bite' }, 1), duel, 0.2), kicked = run(run(newHunter(), { ...duel, state: 'bite' }, 1), { ...duel, kick: 1 }, 0.2);
assert.ok(kicked.y < calmFish.y - 0.2); run(newHunter(), { ...duel, depth: 100, kick: 1 }, 1, (h) => assert.ok(h.y > FLOOR_Y));
// 바닥에서 걸려도 떠오르지 않고 옆으로 내뺀다
{ const low = run(newHunter(), { ...duel, state: 'bite', depth: 100 }, 1), y0 = low.y, x0 = low.x; let side = 0; for (let i = 0; i < 8; i++) { stepHunter(low, { ...duel, depth: 100, progress: 0.18, kick: 1 - i / 12 }, 1 / 30, 1 + i / 30); assert.ok(low.y < y0 + 0.05); side = Math.max(side, Math.abs(low.x - x0)); } assert.ok(side > 0.2); }
console.log('물속 장면 시험 통과');
