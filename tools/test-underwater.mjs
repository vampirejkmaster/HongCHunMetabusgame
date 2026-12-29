// node tools/test-underwater.mjs : 꽁꽁낚시 물속 장면에서 고기와 바늘이 제자리에 있는지
import assert from 'node:assert/strict';
import { depthY, ICE_Y, FLOOR_Y, HOOK, WIDE, newHunter, stepHunter, schoolAt, SCHOOL, lengthOf, iceStage, peckAt, floatAt, FLOAT_Y, HOLE, winHeight, liftPx, LIFT } from '../src/underwater-rules.js';

const run = (h, v, sec, see = () => {}, from = 0) => { for (let i = 0; i < sec * 30; i++) { stepHunter(h, v, 1 / 30, from + i / 30); see(h); } return h; };
assert.ok(depthY(0) < ICE_Y && depthY(100) - HOOK > FLOOR_Y, '바늘은 얼음 밑과 바닥 사이');
for (const depth of [5, 50, 100]) {
  const h = newHunter(), base = { depth, dir: 1, approach: 0, s: 0.6, progress: 0.2, surge: false };
  run(h, { ...base, state: 'wait' }, 20, (f) => assert.ok(f.y < ICE_Y - 0.1 && f.y > FLOOR_Y + 0.1));
  let touch = 9; for (let i = 0; i < 90; i++) { stepHunter(h, { ...base, state: 'wait', approach: i / 90 }, 1 / 30, i / 30); touch = Math.min(touch, Math.hypot(h.x - h.hook.x, h.y - h.hook.y)); } assert.ok(touch < 0.1, `미끼를 건드린다 ${touch}`);
  run(h, { ...base, state: 'bite' }, 0.6); assert.ok(Math.hypot(h.x, h.y - (depthY(depth) - HOOK)) < 0.05, '문다');
  for (const surge of [false, true]) run(h, { ...base, state: 'fight', surge, s: 0.9 }, 4, (f) => { assert.ok(Math.abs(f.x) < WIDE / 2 - 0.4 && f.y < ICE_Y && f.y > FLOOR_Y, '창 안에서 싸운다'); assert.equal(f.hook.x, f.x); assert.ok(f.float >= f.y); });
  run(h, { ...base, state: 'fight', progress: 1 }, 2); assert.ok(h.y > ICE_Y - 0.35, '다 감으면 구멍 밑까지 올라온다');
  assert.ok(Object.values(h).every((n) => typeof n === 'object' || Number.isFinite(n)));
}
for (let i = 0; i < SCHOOL; i++) for (let t = 0; t < 200; t += 0.5) { const a = schoolAt(i, t), b = schoolAt(i, t + 0.05); assert.ok(a.z < -0.7 && a.y > FLOOR_Y + 0.2 && a.y < ICE_Y - 0.2); if (Math.abs(b.x - a.x) < 1) assert.ok((b.x - a.x) * Math.cos(a.yaw) > 0, '앞을 보고 헤엄친다'); }
assert.ok(lengthOf(25) < lengthOf(50));
// 막 걸렸을 때는 아래로 처박히되 바닥을 뚫지 않는다
const duel = { state: 'fight', dir: 1, depth: 50, approach: 1, progress: 0.1, surge: false, s: 0.5 }, calmFish = run(run(newHunter(), { ...duel, state: 'bite' }, 1), duel, 0.2), kicked = run(run(newHunter(), { ...duel, state: 'bite' }, 1), { ...duel, kick: 1 }, 0.2);
assert.ok(kicked.y < calmFish.y - 0.2); run(newHunter(), { ...duel, depth: 100, kick: 1 }, 1, (h) => assert.ok(h.y > FLOOR_Y));
// 바닥에서 걸려도 떠오르지 않고 옆으로 내뺀다
{ const low = run(newHunter(), { ...duel, state: 'bite', depth: 100 }, 1), y0 = low.y, x0 = low.x; let side = 0; for (let i = 0; i < 8; i++) { stepHunter(low, { ...duel, depth: 100, progress: 0.18, kick: 1 - i / 12 }, 1 / 30, 1 + i / 30); assert.ok(low.y < y0 + 0.05); side = Math.max(side, Math.abs(low.x - x0)); } assert.ok(side > 0.2); }
// 입질 단계: 잔잔 → 다가옴 → 흥미 → 툭툭. 방류로 입질이 1.3초 만에 와도 툭툭이 두 번 넘게 보인다
assert.deepEqual([0, 0.3, 0.5, 0.8].map(iceStage), ['calm', 'near', 'curious', 'peck']); assert.equal(peckAt(0.6), 0); assert.equal(peckAt(1), 0);
{ let n = 0, up = false; for (let i = 0; i < 1.3 * 30; i++) { const on = peckAt(i / 39) > 0.4; if (on && !up) n++; up = on; } assert.ok(n >= 2, `툭툭 ${n}번`); }
// 게임 화면의 찌: 툭툭은 살짝, 입질은 쑥 들어가 확실히 다르다. 걸리면 고기가 가는 쪽으로 끌려가고 창의 찌도 같은 쪽 구멍 안에 있다
const lowest = (v) => Math.min(...Array.from({ length: 200 }, (_, i) => floatAt({ ...v, approach: v.approach ?? i / 200 }, i / 30).y));
assert.ok(lowest({ state: 'wait' }) > -0.12 && lowest({ state: 'bite' }) < -0.2);
for (const dir of [-1, 1]) for (const surge of [false, true]) { const h = run(newHunter(), { ...duel, dir, surge }, 2); assert.ok(Math.sign(floatAt({ ...duel, dir, surge }, 0).x) === dir && Math.sign(h.x) === dir && Math.sign(h.fx) === dir && Math.abs(h.fx) < HOLE - 0.07); }
// 미끼를 얼마나 내려도 찌는 물 위에 있다
for (const depth of [0, 100]) { const h = run(newHunter(), { state: 'wait', depth, approach: 0.1 }, 1); assert.ok(Math.abs(h.float - FLOAT_Y) < 0.03 && Math.abs(h.hook.y - (depthY(depth) - HOOK)) < 1e-9); }
// 강의 세로 화면: 창은 예전(높이의 44.7% - 150px, 110~168px)보다 넉넉히 크고, 옆으로 넘치지 않으며, 위쪽에 사람과 강이 보일 자리를 남긴다
for (const [w, h] of [[390, 684], [360, 740], [360, 640], [320, 568], [390, 844], [430, 932]]) { const n = winHeight(w, h), old = Math.min(168, Math.max(110, 0.447 * h - 150)); assert.ok(n / old > 1.28, `${w}×${h} 창 ${n}, 예전의 ${(n / old).toFixed(2)}배`); assert.ok(n * 1.55 <= w - 23 && (h - 107 - n) / h > 0.5, `${w}×${h} 창 ${n} 이 화면을 넘친다`); const p = 0.55 * (1 - LIFT.pitch), up = liftPx(w, h, 20, p), foot = h * 0.557 - up; assert.ok(foot < h - LIFT.stack - n, `${w}×${h} 발 ${foot} 이 안내 글에 가린다`); assert.ok(up < 0.2 * h, `${w}×${h} 너무 올린다 ${up}`); }
console.log('물속 장면 시험 통과');
