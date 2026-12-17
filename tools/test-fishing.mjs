// node tools/test-fishing.mjs : 어종·확률·릴링 줄다리기
import assert from 'node:assert/strict';
import { SPECIES, SPOTS, METHODS, rollCatch, gradeOfSize, strengthOf, GOLD_CHANCE, GOLD_REWARD, fishIds } from '../src/fish-data.js';
import { createCast, castPhase, createFight, stepFight, isSurging, BITE_WINDOW } from '../src/fishing-rules.js';
import { ITEMS } from '../src/items.js';

for (const [id, sp] of Object.entries(SPECIES)) { assert(/^[a-z]{2,16}$/.test(id), id); assert(/^[가-힣]{1,8}$/.test(sp.name), sp.name); assert(sp.max > sp.min && sp.power > 0 && sp.power <= 1); }
for (const id of fishIds()) assert(ITEMS[id]?.kind === 'fish' && ITEMS[id].live, `${id} 는 창고 카드(items.js)가 필요`);
// 시드 난수로 반복 시험
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const tally = (spot, method, bait, n = 4000) => { const r = seeded(7), c = {}; for (let i = 0; i < n; i++) { const x = rollCatch(spot, method, bait, r); c[x.id] = (c[x.id] || 0) + 1; assert(x.cm >= SPECIES[x.id].min && x.cm <= SPECIES[x.id].max); } return c; };
{
  const a = tally('mid', 'minnow'), b = tally('mid', 'kyunji');
  assert((a.sogari || 0) > (b.sogari || 0) * 5, '쏘가리는 루어로');
  assert((b.pirami || 0) > (a.pirami || 0) * 5, '피라미는 견지로');
  const up = tally('up', 'kyunji'); assert(up.shiri > 0 && !tally('down', 'kyunji').shiri, '쉬리는 상류에서만');
  const ice = tally('ice', 'ice', null, 30000); assert(ice.trout > ice.ginseng * 4 && ice.ginseng > 0, '송어가 흔하고 인삼송어는 드묾');
  const gold = ice.goldginseng || 0; assert(gold > 30000 * GOLD_CHANCE * 0.3 && gold < 30000 * GOLD_CHANCE * 3, `황금 확률 ${gold}/30000`);
  assert.equal(tally('mid', 'minnow').goldginseng, undefined, '황금은 꽁꽁낚시터에서만');
  assert.equal(GOLD_REWARD, 1000);
  assert(rollCatch('nowhere', 'minnow') === null);
}
// 큰 놈이 드물다
{ const r = seeded(3); let big = 0; for (let i = 0; i < 5000; i++) { const x = rollCatch('mid', 'minnow', null, r); if (gradeOfSize(x.id, x.cm) === 3) big++; } assert(big > 150 && big < 1300, `최상 ${big}`); }
assert.equal(gradeOfSize('sogari', 25), 0); assert.equal(gradeOfSize('sogari', 55), 3);
assert(strengthOf('sogari', 55) > strengthOf('sogari', 25) && strengthOf('megi', 70) > strengthOf('pirami', 16));

// 입질 시간표
{ const c = createCast([4, 10], 1, () => 0.5); assert.equal(c.biteAt, 7); c.t = 6.9; assert.equal(castPhase(c), 'wait'); c.t = 7.1; assert.equal(castPhase(c), 'bite'); c.t = 7 + BITE_WINDOW + 0.01; assert.equal(castPhase(c), 'miss');
  assert(createCast([3, 8], 0.7, () => 0).biteAt < createCast([3, 8], 1, () => 0).biteAt, '구더기는 빨리 문다'); }

// 줄다리기: 요령(당길 땐 놓기)을 쓰면 이기고, 계속 감으면 큰 놈에게 줄이 끊긴다
// 'smart' 는 사람처럼 0.3초 늦게 반응해요(당기면 놓고, 느슨해지면 감기)
function play(strength, strategy, seed) {
  const f = createFight(strength, seeded(seed)); const dt = 1 / 30, seen = []; let r = true;
  for (let i = 0; i < 30 * 60 && f.status === 'fight'; i++) {
    seen.push([isSurging(f), f.tension]);
    const [sg, ten] = seen.length > 9 ? seen.shift() : [false, 0];
    if (sg || ten > 0.7) r = false; else if (ten < 0.45) r = true;
    stepFight(f, dt, strategy === 'always' ? true : strategy === 'never' ? false : r);
  }
  return f;
}
for (const [name, s, lo, hi] of [['작은놈', 0.1, 0.95, 1], ['중간', 0.5, 0.7, 1], ['큰 쏘가리', 0.95, 0.15, 0.55]]) {
  let smart = 0, always = 0, never = 0; const N = 200;
  for (let i = 1; i <= N; i++) { if (play(s, 'smart', i).status === 'win') smart++; if (play(s, 'always', i).status === 'win') always++; if (play(s, 'never', i).status === 'win') never++; }
  console.log(name, `요령 ${smart}/${N}, 계속 감기 ${always}/${N}, 안 감기 ${never}/${N}`);
  assert(smart >= N * lo && smart <= N * hi, `${name}: 요령대로일 때 이기는 비율 ${smart}/${N}`);
  assert.equal(never, 0, '안 감으면 놓친다');
  assert.equal(always, 0, `${name}: 계속 감기만 하면 줄이 끊긴다`);
}
{ const f = createFight(0.9, seeded(5)); for (let i = 0; i < 300 && f.status === 'fight'; i++) stepFight(f, 1 / 30, true); assert(['snap', 'win'].includes(f.status)); stepFight(f, 1, false); }
console.log('fishing OK');

// ---- 장비·기록 ----
import { createGear, GEAR, FOODS } from '../src/fish-gear.js';
{
  const w = { points: 100 }, g = createGear(w);
  assert.equal(g.ready('river').ok, false); assert.equal(g.ready('ice').ok, false);
  assert(g.buy('minnow').ok); assert.equal(w.points, 70); assert.equal(g.ready('river').method, 'minnow');
  assert(g.buy('kyunji').ok); assert.equal(g.buy('kyunji').ok, false, '견지대는 하나만');
  g.method = 'kyunji'; assert.equal(g.ready('river').ok, false, '미끼 없이 견지 불가');
  assert(g.buy('maggot').ok); assert.equal(g.owned.maggot, 10); assert.equal(g.ready('river').method, 'kyunji');
  g.bait = 'worm'; assert.equal(g.useBait('kyunji'), 'maggot', '지렁이가 없으면 구더기를 쓴다'); assert.equal(g.owned.maggot, 9);
  w.points = 0; assert.equal(g.buy('worm').ok, false);
  assert.equal(g.ready('ice').ok, false); w.points = 50; g.buy('icerod'); assert.equal(g.ready('ice').ok, false, '미끼 필요'); g.buy('icebait'); assert.equal(g.ready('ice').method, 'ice');
  assert.equal(g.useBait('ice'), 'icebait'); assert.equal(g.owned.icebait, 9);
  assert.equal(g.onSnap('kyunji', () => 0), false); assert.equal(g.onSnap('minnow', () => 0.5), false); assert.equal(g.onSnap('minnow', () => 0.1), true); assert.equal(g.owned.minnow, 0);
  const r1 = g.record('sogari', 31.2); assert(r1.isNew); r1.save(); assert(!g.record('sogari', 30).isNew); assert(g.record('sogari', 31.3).isNew);
  const h = createGear({ points: 0 }); h.restore(JSON.parse(JSON.stringify(g.snapshot()))); assert.deepEqual(h.snapshot(), g.snapshot());
  h.restore({ owned: { minnow: -4, kyunji: 'x' }, records: { 'A<b>': { cm: 5 }, sogari: { cm: 999 }, megi: { cm: 40.04 } }, method: 'zz' });
  assert.equal(h.owned.minnow, 0); assert.equal(h.records.megi.cm, 40); assert(!('A<b>' in h.records)); assert(h.records.sogari.cm < 300, '이상한 크기는 무시');
  const e = createGear({ points: 5 }); assert(e.eat('ramyeon').ok === true); assert.equal(e.eat('troutgrill').ok, false);
  for (const f of FOODS) assert(f.price >= 1 && f.price <= 20);
}
console.log('gear OK');
{ const w = { points: 50 }; const g = createGear(w); assert.ok(g.buy('chum').ok); assert.equal(g.owned.chum, 10); assert.equal(w.points, 45); console.log('chum OK'); }
{ // 웨이더: 한 번만 살 수 있고, 물속에서 던지면 큰 고기가 더 자주 나온다
  const w = { points: 500 }; const g = createGear(w);
  assert.ok(g.buy('waders').ok); assert.ok(!g.buy('waders').ok); assert.ok(g.buy('headlamp').ok);
  const avg = (wade) => { let s = 0; for (let i = 0; i < 4000; i++) { const r = rollCatch('mid', 'minnow', null, Math.random, { wade }); s += (r.cm - SPECIES[r.id].min) / (SPECIES[r.id].max - SPECIES[r.id].min); } return s / 4000; };
  assert.ok(avg(true) > avg(false), '물속 낚시가 더 큰 어종');
  console.log('wade OK');
}
