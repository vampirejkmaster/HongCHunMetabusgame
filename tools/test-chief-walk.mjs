// 이장이 도는 마을 한 바퀴: node tools/test-chief-walk.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, n) => s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : n(s, c);`));
const pen = new Proxy(() => pen, { get: () => pen, set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => pen, style: {} }), getElementById: () => ({ appendChild() {} }) }; globalThis.location = { search: '?quality=low' };
const { CHIEF_AT, LAP_SEC, WALKS, hasChief, walkAt } = await import('../src/chief-talk.js');
const { LOTS, LOT_HALF } = await import('../src/lots.js');
const { inRiver } = await import('../src/roads.js');
const { solidsOf, blocked } = await import('../src/solids.js');
const { nature } = (await import('../src/world.js')).buildWorld(new (await import(three)).Scene());

assert.ok(WALKS.every(hasChief)); assert.ok(nature.length > 20);
assert.ok(LAP_SEC > 160 && LAP_SEC < 190, `한 바퀴 ${LAP_SEC}초`);

// 집 10채가 다 있어도 건물·나무·집터·시냇물에 닿지 않고, 어르신께 인사하는 구역 밖으로 돌고, 순간 이동하지 않는다
const S = solidsOf('duchon', { homes: LOTS.map((l, i) => ({ ...l, key: i ? `n${i}` : 'me' })), boxes: 12, nature });
const lot = (p) => Math.min(...LOTS.map((l) => Math.hypot(Math.max(0, Math.abs(p.x - l.x) - LOT_HALF.w), Math.max(0, Math.abs(p.z - l.z) - LOT_HALF.d))));
const stops = []; let gap = 9, before = walkAt(-0.1);
for (let t = 0; t < LAP_SEC; t += 0.1) {
  const p = walkAt(t), at = `(${p.x.toFixed(1)}, ${p.z.toFixed(1)})`;
  assert.ok(!blocked(S, p.x, p.z), `막힌 곳 ${at}`); assert.ok(!inRiver(p.x, p.z), `시냇물 ${at}`); assert.ok(Math.hypot(p.x + 12.5, p.z - 17) > 5.6, `어르신 ${at}`);
  assert.ok(Math.hypot(p.x - before.x, p.z - before.z) < 0.11, `순간 이동 ${at}`);
  gap = Math.min(gap, lot(p));
  if (p.rest && !before.rest) stops.push(p);
  before = p;
}
assert.ok(gap > 0.25, `집터까지 ${gap}`);
assert.equal(stops.length + (walkAt(-0.1).rest ? 1 : 0), 5);
assert.deepEqual(walkAt(0), { x: CHIEF_AT.x, z: CHIEF_AT.z, rot: CHIEF_AT.rot, rest: true });      // 첫 퀘스트 때 서 있던 자리도 지나간다

// 시각이 같으면 자리도 같고, 한 바퀴 뒤에는 제자리
const now = 1798621200; const a = walkAt(now), b = walkAt(now + LAP_SEC * 7); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.01);
// 누르면 멈추고, 10초 뒤나 내가 떠나면 다시 걷고, 늦은 만큼 따라잡는다. 길에 서 있으면 옆으로 비켜 돌아간다
const { createChief } = await import('../src/chief.js');
let clock = now - (now % LAP_SEC) + 14; const realNow = Date.now; Date.now = () => clock * 1000;      // 첫 자리에서 막 걷기 시작한 때
const c = createChief({ add() {} }, nature); c.setRegion('duchon');
const FAR = { x: 40, z: 0 }, run = (sec, me, o = {}) => { for (let i = 0; i < Math.round(sec * 20); i++) { clock += 0.05; c.update(0.05, !!o.stay, me, !!o.called); } }, spot = () => ({ x: c.at.x, z: c.at.z }), far = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), behind = () => far(c.at, walkAt(clock));
run(1, FAR, { stay: true }); assert.ok(!c.walks); assert.ok(far(c.at, CHIEF_AT) < 1e-9);
run(1, null); run(1, FAR); assert.ok(c.walks); assert.ok(behind() < 0.01);
let p = spot(); run(4, FAR, { called: true }); assert.ok(far(p, c.at) < 0.01, '부르면 멈춘다');
const beside = { x: p.x + 1.5, z: p.z }; c.talk(); run(9.5, beside); assert.ok(far(p, c.at) < 0.01, '이야기하는 동안 서 있는다'); assert.ok(Math.abs(c.at.rot - Math.PI / 2) < 0.05, '나를 본다');
run(2, beside); assert.ok(far(p, c.at) > 0.5, '10초 뒤에는 다시 걷는다'); run(60, FAR); assert.ok(behind() < 0.3, '따라잡는다');
clock += LAP_SEC * 3 + 40; run(0.1, FAR); assert.ok(behind() < 0.2, '오래 쉬었다 오면 지금 자리로');
c.talk(); run(0.05, beside); run(1, FAR); p = spot(); run(1, FAR); assert.ok(far(p, c.at) > 0.5 || walkAt(clock).rest, '내가 떠나면 바로 걷는다');
clock = LAP_SEC * 10000 + 111; run(1, null); run(0.1, FAR);      // 부동산 앞 넓은 길
p = walkAt(clock + 3); let close = 9, jump = 0; for (let i = 0; i < 100; i++) { const q = spot(); run(0.05, p); close = Math.min(close, far(c.at, p)); jump = Math.max(jump, far(q, c.at)); }
assert.ok(close > 0.6, `사람을 뚫고 지나간다 ${close}`); assert.ok(jump < 0.12, `옆으로 튄다 ${jump}`); run(3, FAR); assert.ok(behind() < 0.01, '길로 돌아온다');
// 한 바퀴 어디에 사람이 서 있어도 비키다가 집터나 건물에 들어가지 않는다
let beside2 = 0;
for (let t = 13; t < LAP_SEC; t += 1.5) for (const off of [-0.4, 0, 0.4]) {
  const q = walkAt(t); if (q.rest) continue;
  const m = { x: q.x + Math.cos(q.rot) * off, z: q.z - Math.sin(q.rot) * off }; clock = LAP_SEC * 10000 + t - 4; run(0.05, null); let near = 9;
  for (let i = 0; i < 160; i++) { run(0.05, m); near = Math.min(near, far(c.at, m)); assert.ok(lot(c.at) > 0, `집터로 비킨다 ${t} ${off} (${c.at.x.toFixed(1)}, ${c.at.z.toFixed(1)})`); assert.ok(!blocked(S, c.at.x, c.at.z), `건물로 비킨다 ${t} ${off} (${c.at.x.toFixed(1)}, ${c.at.z.toFixed(1)})`); }
  if (near > 0.6) beside2++;
}
assert.ok(beside2 > 100, `비켜 간 곳 ${beside2}`);
// 걷지 않는 면의 이장은 말할 때도 보던 쪽 그대로 (떨지 않는다)
c.setRegion('nam'); run(0.1, FAR); c.talk(); for (let i = 0; i < 40; i++) { clock += 0.016; c.update(i % 2 ? 0.016 : 0.05, false, { x: CHIEF_AT.x + 1.5, z: CHIEF_AT.z }, false); assert.equal(c.at.rot, CHIEF_AT.rot); }
Date.now = realNow;
console.log(`chief walk ok (한 바퀴 ${LAP_SEC.toFixed(0)}초, 집터까지 ${gap.toFixed(2)}칸)`);
