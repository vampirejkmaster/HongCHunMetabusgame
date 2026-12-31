// 이장의 말과 첫인사 순서: node tools/test-chief.mjs
import assert from 'node:assert/strict';
import { CHIEFS, CHIEF_AT, TALK_R, hasChief, helloSpot, needsHello, nextLine } from '../src/chief-talk.js';
import { MYEON } from '../src/residence.js';
import { LOTS, LOT_HALF } from '../src/lots.js';
import { solidsOf, blocked, route, BODY, COOP_AT } from '../src/solids.js';
import { newFarm } from '../src/farm-rules.js';
import { nextStep } from '../src/tutorial-steps.js';

assert.deepEqual(Object.keys(CHIEFS).sort(), MYEON.filter((m) => m.open).map((m) => m.id).sort());      // 새로 입주를 받는 면에만
assert.ok(!hasChief('seo') && !hasChief(null) && !hasChief('toString'));
for (const m of MYEON.filter((o) => o.open)) {
  const { hello, again } = CHIEFS[m.id];
  assert.equal(hello.length, 3); assert.ok(hello[0].includes(`${m.name} 이장`)); assert.match(hello[2], /<b>농협<\/b>/);
  for (const t of [...hello, ...again]) { assert.ok(t.length <= 65, t); assert.doesNotMatch(t, /홉|농공단지|철정/); }
  for (const last of again) for (const r of [0, 0.5, 0.999]) { const t = nextLine(m.id, last, () => r); assert.ok(again.includes(t) && t !== last); }
}

// 첫인사는 농사를 시작하지 않은 첫 퀘스트 중인 사람에게만
const f = newFarm(), on = { quest: 'on' };
assert.ok(needsHello(on, 'nam', f)); assert.ok(!needsHello(on, 'seo', f)); assert.ok(!needsHello({ ...on, hello: true }, 'nam', f));
assert.ok(!needsHello({ quest: 'done' }, 'nam', f)); assert.ok(!needsHello({}, 'nam', f));
assert.ok(!needsHello(on, 'nam', { ...f, items: { ...f.items, mulch: 1 } })); assert.ok(!needsHello(on, 'nam', { ...f, plots: [{ ...f.plots[0], tilled: true }] }));

// 말 두 번 → 농협 안내(이장의 말) → 농협 창부터는 원래 안내
const hello = { at: 0, lines: CHIEFS.nam.hello, who: '남면 이장님' }, need = { id: 'compost', tab: 'fert', name: '퇴비' };
const c = { playing: true, area: 'duchon', region: 'nam', need, sheet: null, tab: 'seed', hello };
for (const at of [0, 1]) { hello.at = at; const s = nextStep(c); assert.deepEqual([s.kind, s.next, s.text, s.who, s.n], ['talk', true, hello.lines[at], hello.who, 5]); }
hello.at = 2; let s = nextStep(c); assert.deepEqual([s.id, s.kind, s.go, s.text], ['coop', 'spot', 'coop', hello.lines[2]]);
s = nextStep({ ...c, moving: true }); assert.deepEqual([s.id, s.kind, s.who], ['coop-walk', 'wait', undefined]);
assert.equal(nextStep({ ...c, sheet: 'coop' }).id, 'tab');
assert.doesNotMatch(nextStep({ ...c, need: { id: 'mulch', tab: 'fert', name: '멀칭 비닐' } }).text, /서두르지/); assert.match(nextStep({ ...c, hello: null }).text, /농사 재료를 사러/);

// 집 10채가 다 있어도 이장과 내리는 자리가 집터와 겹치지 않고, 끼이지 않고, 이웃끼리 떨어져 있고, 농협까지 걸어갈 수 있다
const S = solidsOf('duchon', { homes: LOTS.map((l, i) => ({ ...l, key: `n${i}` })), boxes: 6, chief: CHIEF_AT }), lot = (p) => Math.min(...LOTS.map((l) => Math.hypot(Math.max(0, Math.abs(p.x - l.x) - LOT_HALF.w), Math.max(0, Math.abs(p.z - l.z) - LOT_HALF.d))));
const spots = LOTS.map((_, i) => helloSpot(i));
assert.ok(lot(CHIEF_AT) > 1); assert.ok(blocked(S, CHIEF_AT.x, CHIEF_AT.z));
spots.forEach((p, i) => {
  assert.ok(!blocked(S, p.x, p.z), `${i}: 끼인다`); assert.ok(lot(p) > 0, `${i}: 남의 집터`); assert.ok(Math.hypot(p.x - CHIEF_AT.x, p.z - CHIEF_AT.z) < TALK_R);
  for (const q of spots.slice(0, i)) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > BODY * 2, `${i}: 이웃과 겹친다`);
  const door = { x: COOP_AT.x - 3.6, z: COOP_AT.z + 2.3 }, end = route(S, p, door).at(-1); assert.ok(Math.hypot(end.x - door.x, end.z - door.z) < 1);
});
console.log('chief ok');
