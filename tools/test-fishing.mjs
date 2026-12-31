// node tools/test-fishing.mjs : 어종·확률·릴링 줄다리기
import assert from 'node:assert/strict';
import { SPECIES, SPOTS, METHODS, rollCatch, gradeOfSize, strengthOf, GOLD_CHANCE, GOLD_REWARD, fishIds, hookChance, biteWindowOf, FIERCE, ROCKY, sizeOf } from '../src/fish-data.js';
import { createCast, castPhase, createFight, stepFight, isSurging, zoneOf, slackSec, BITE_WINDOW, inFront, hitStop, punchAt, kickAt, closeIn, isTrembling, DRAG_STOP, lungeAt, turnsSide, DIG } from '../src/fishing-rules.js';
import { ITEMS } from '../src/items.js';

for (const [id, sp] of Object.entries(SPECIES)) { assert(/^[a-z]{2,16}$/.test(id), id); assert(/^[가-힣]{1,8}$/.test(sp.name), sp.name); assert(sp.max > sp.min && sp.power > 0 && sp.power <= 1); }
for (const id of fishIds()) assert(ITEMS[id]?.kind === 'fish' && ITEMS[id].live, `${id} 는 창고 카드(items.js)가 필요`);
// 낚시하는 동안 치우는 매점: 농부보다 카메라 쪽이면(옆으로 비켜 있어도) 가린다. 농부 너머에 있으면 둔다
{ const cam = { x: 0, z: 20 }, who = { x: 0, z: 0 }; assert(inFront(cam, who, { x: 0, z: 10 }) && inFront(cam, who, { x: -9, z: 8 }) && inFront(cam, who, { x: 0, z: 30 })); assert(!inFront(cam, who, { x: 0, z: -8 }) && !inFront(cam, who, { x: 9, z: -6 })); }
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
assert(strengthOf('sogari', 55) > strengthOf('sogari', 25) && Math.abs(strengthOf('trout', 40, { ice: true }) - 0.7 * strengthOf('trout', 40)) < 1e-9 && strengthOf('megi', 70) > strengthOf('pirami', 16));

// 입질 시간표
{ const c = createCast([4, 10], 1, () => 0.5); assert.equal(c.biteAt, 7); c.t = 6.9; assert.equal(castPhase(c), 'wait'); c.t = 7.1; assert.equal(castPhase(c), 'bite'); c.t = 7 + BITE_WINDOW + 0.01; assert.equal(castPhase(c), 'miss');
  assert(createCast([3, 8], 0.7, () => 0).biteAt < createCast([3, 8], 1, () => 0).biteAt, '구더기는 빨리 문다'); }

// 얼음낚시: 약한 송어도 차고 나갈 때마다 쪽이 바뀌고, 히트 직후에는 뒤집히지 않는다
for (const s of [0.15, 0.6]) { const f = createFight(s, seeded(5), true); let was = false, turns = 0, starts = 0, early = 0; for (let i = 0; i < 300; i++) { stepFight(f, 1 / 30, false); const on = isSurging(f); if (on && !was) starts++; if (turnsSide(on, was, f.t)) { turns++; if (f.t < 0.5) early++; } was = on; } assert(turns >= 2 && early === 0 && starts - turns <= 1, `방향 바꾸기 ${turns}/${starts}`); }

// 줄다리기: 요령(당길 땐 놓기)을 쓰면 이기고, 계속 감으면 큰 놈에게 줄이 끊긴다
function play(strength, strategy, seed) {
  const f = createFight(strength, seeded(seed)); const dt = 1 / 30;
  for (let i = 0; i < 30 * 240 && f.status === 'fight'; i++) {
    const reeling = strategy === 'always' ? true : strategy === 'never' ? false : strategy === 'smart' ? !isSurging(f) && f.tension < 0.7 : Math.random() < 0.5;
    stepFight(f, dt, reeling);
  }
  return f;
}
for (const [name, s] of [['작은놈', 0.1], ['중간', 0.5], ['큰놈', 0.9]]) {
  let smart = 0, always = 0, never = 0; const N = 200;
  for (let i = 1; i <= N; i++) { if (play(s, 'smart', i).status === 'win') smart++; if (play(s, 'always', i).status === 'win') always++; if (play(s, 'never', i).status === 'win') never++; }
  console.log(name, `요령 ${smart}/${N}, 계속 감기 ${always}/${N}, 안 감기 ${never}/${N}`);
  assert(smart >= N * 0.9, `${name}: 요령대로 하면 이길 수 있다`);
  assert.equal(never, 0, '안 감으면 놓친다'); assert.equal(play(s, 'never', 3).status, 'away', '느슨하면 도망간다');
  if (s >= 0.5) assert(always <= N * 0.2, `${name}: 계속 감기만 하면 줄이 끊긴다`);
}
{ const f = createFight(0.9, seeded(5)); for (let i = 0; i < 300 && f.status === 'fight'; i++) stepFight(f, 1 / 30, true); assert(['snap', 'win'].includes(f.status)); stepFight(f, 1, false); }
{ // 영역: 차고 나갈 때 놓으면 안전에 머물고, 쉴 때 놓으면 느슨해져 정한 시간 뒤 도망간다
  const f = createFight(0.8, seeded(2)); f.surgeLeft = 5; f.surge = 0.8; f.tension = 0.05; for (let i = 0; i < 60; i++) stepFight(f, 1 / 30, false); assert.equal(zoneOf(f), 'safe');
  const g = createFight(0.8, seeded(2)); g.surgeLeft = 0; g.nextSurge = 99; g.tension = 0; let n = 0; while (g.status === 'fight') { stepFight(g, 1 / 30, false); n++; } assert.equal(g.status, 'away'); assert(Math.abs(n / 30 - slackSec(0.8)) < 0.1);
  assert(slackSec(0.05) > slackSec(0.9)); assert.equal(zoneOf({ ...f, tension: 0.9 }), 'danger'); assert.equal(zoneOf({ ...f, tension: 0.1 }), 'slack'); }
// 육식 어종: 클수록 안전 칸이 좁고 빨리 빨개진다. 처음 배울 때와 다른 어종은 그대로다
{ const lo = createFight(0.9, seeded(1)), hi = createFight(0.9, seeded(1), false, { big: 1 }); assert.equal(zoneOf({ ...lo, tension: 0.6 }), 'safe'); assert.equal(zoneOf({ ...hi, tension: 0.6 }), 'danger'); lo.surgeLeft = hi.surgeLeft = 9; stepFight(lo, 0.1, true); stepFight(hi, 0.1, true); assert(hi.tension > lo.tension); assert(!lo.aim && !hi.aim);
  assert.equal(strengthOf('kkeokji', 28, { easy: true }), SPECIES.kkeokji.power); assert(strengthOf('kkeokji', 28) > SPECIES.kkeokji.power && !FIERCE.trout && !ROCKY.includes('megi')); }
// 돌틈: 놓고 있으면 크기와 상관없이 파고들고, 감으면 머리가 돌아온다. 작을수록 빨리 돌고 늦게 파고든다. 차고 나가면 다시 노린다
{ const hold = (s, reel) => { const f = createFight(s, () => 0.5, false, { rock: true }); let t = 0; while (f.aim && f.status === 'fight') { stepFight(f, 1 / 60, reel); t += 1 / 60; assert(t < 20); } return [f.status, t]; };
  const [a, ta] = hold(0.25, true), [b, tb] = hold(0.9, true); assert(a === 'fight' && b === 'fight' && ta < 0.4 && tb > ta * 1.5, `돌리기 ${ta} ${tb}`);
  assert(hold(0.9, false)[1] > 1.5, '글을 읽고 감을 틈'); const [c, tc] = hold(0.25, false), [d, td] = hold(0.9, false); assert(c === 'rock' && d === 'rock' && td < tc, `파고들기 ${tc} ${td}`);
  const f = createFight(0.25, () => 0.05, false, { rock: true }); while (f.aim) stepFight(f, 1 / 60, false); assert(f.freed && f.status === 'fight', '열에 한 번은 빠져나온다'); f.nextSurge = 0; stepFight(f, 1 / 60, false); assert(f.aim && f.dig > 0.4 && f.dig < 0.6, '다시 노린다');
  const g = createFight(0.9, () => 0.5, false, { rock: true }); g.aim = false; g.surgeLeft = 0; g.progress = DIG.near; g.nextSurge = 0; stepFight(g, 1 / 60, true); assert(!g.aim && isSurging(g), '가까이 끌려오면 돌틈이 멀다'); }
// 보통 솜씨(반응 0.36초, 가끔 한눈팔기)로 가장 큰 쏘가리는 60~75% 잡히고, 돌틈과 상관없이 당길 때마다 놓기만 하면 거의 못 잡는다
{ const go = (cm, seed, shy) => { const rand = seeded(seed * 7919), f = createFight(strengthOf('sogari', cm), rand, false, { big: sizeOf('sogari', cm), rock: true }), past = [], h = 1 / 30; let on = true, late = 0.36, blind = 0;
    for (let i = 0; i < 6000 && f.status === 'fight'; i++) { past.push([isSurging(f), f.tension, f.aim]); const [sg, te, aim] = past[Math.max(0, past.length - 1 - Math.round(late / h))]; if (rand() < h * 2) late = 0.36 * (0.6 + 0.9 * rand()); if (rand() < h * 0.1) blind = 0.4 + 0.6 * rand(); blind -= h; const red = f.hi + 0.25 * (1 - f.hi);
      if (blind <= 0) { if (te > red) on = false; else if (aim && !shy) { if (te < red - 0.12) on = true; } else if (sg && te > f.lo + 0.08) on = false; else if (te < f.lo + 0.35 * (f.hi - f.lo) || !sg) on = true; } if (i * h < 0.8) on = false; stepFight(f, h, on); } return f.status; };
  const wins = (cm, shy) => { let n = 0; for (let i = 1; i <= 500; i++) if (go(cm, i, shy) === 'win') n++; return n / 5; }, small = wins(28), big = wins(55), shy = wins(55, true); console.log(`쏘가리 보통 솜씨 28cm ${small}% 55cm ${big}%, 놓기만 55cm ${shy}%`); assert(small > 95 && big >= 55 && big <= 75 && shy < big - 15, '돌틈을 노릴 때 감아야 한다'); }
console.log('fishing OK');

// ---- 장비·기록 ----
import { createGear, GEAR, ROD_PRICE, FOODS, SHOP_CATS, KYUNJI_OPEN } from '../src/fish-gear.js';
{ // 견지낚시를 연 상태(true)로 시험한다. 숨긴 상태는 바로 아래
  const w = { points: 100 }, g = createGear(w, true);
  assert.equal(g.ready('river').ok, false); assert.equal(g.ready('ice').ok, false);
  g.owned.lurerod = 1; assert(g.buy('minnow').ok); assert.equal(w.points, 70); assert.equal(g.ready('river').method, 'minnow');
  assert(g.buy('kyunji').ok); assert.equal(g.buy('kyunji').ok, false, '견지대는 하나만');
  g.method = 'kyunji'; assert.equal(g.ready('river').ok, false, '미끼 없이 견지 불가');
  assert(g.buy('maggot').ok); assert.equal(g.owned.maggot, 10); assert.equal(g.ready('river').method, 'kyunji');
  g.bait = 'worm'; assert.equal(g.useBait('kyunji'), 'maggot', '지렁이가 없으면 구더기를 쓴다'); assert.equal(g.owned.maggot, 9);
  w.points = 0; assert.equal(g.buy('worm').ok, false);
  assert.equal(g.ready('ice').ok, false); w.points = 50; g.buy('icerod'); assert.equal(g.ready('ice').ok, false, '미끼 필요'); g.buy('icebait'); assert.equal(g.ready('ice').method, 'ice');
  assert.equal(g.useBait('ice'), 'icebait'); assert.equal(g.owned.icebait, 9);
  assert.equal(g.onSnap('kyunji', null, () => 0), false); assert.equal(g.onSnap('minnow', 'tiger', () => 0.5), false); assert.equal(g.onSnap('minnow', 'tiger', () => 0.1), true); assert.equal(g.owned.minnow, 0);
  const r1 = g.record('sogari', 31.2); assert(r1.isNew); r1.save(); assert(!g.record('sogari', 30).isNew); assert(g.record('sogari', 31.3).isNew);
  const h = createGear({ points: 0 }, true); h.restore(JSON.parse(JSON.stringify(g.snapshot()))); assert.deepEqual(h.snapshot(), g.snapshot());
  h.restore({ owned: { minnow: -4, kyunji: 'x' }, records: { 'A<b>': { cm: 5 }, sogari: { cm: 999 }, megi: { cm: 40.04 } }, method: 'zz' });
  assert.equal(h.owned.minnow, 0); assert.equal(h.records.megi.cm, 40); assert(!('A<b>' in h.records)); assert(h.records.sogari.cm < 300, '이상한 크기는 무시');
  const e = createGear({ points: 5 }); assert(e.eat('ramyeon').ok === true); assert.equal(e.eat('troutgrill').ok, false);
  for (const f of FOODS) assert(f.price >= 1 && f.price <= 20);
}
console.log('gear OK');
{ // 루어 낚싯대: 한 번만 사고, 없으면 강에 못 던진다. 전부터 강낚시를 하던 사람은 그냥 받는다
  const load = (s, open) => { const g = createGear({ points: 0 }, open); g.restore(JSON.parse(JSON.stringify(s))); return g; }, rod = (s) => load(s).owned.lurerod;
  const w = { points: ROD_PRICE + GEAR.minnow.price }, g = createGear(w);
  assert(g.ready('river').msg.includes('루어 낚싯대를')); g.buy('minnow'); assert(g.ready('river').msg.includes('루어 낚싯대를'), '루어만 있으면 못 던진다');
  assert.equal(load(g.snapshot()).owned.lurerod, 0, '새로 온 사람이 루어만 사고 다시 켜도 공짜로 받지 않는다');
  assert(g.buy('lurerod').ok); assert.equal(w.points, 0); assert.equal(g.ready('river').method, 'minnow'); w.points = 999; assert.equal(g.buy('lurerod').ok, false); assert.equal(w.points, 999);
  assert.equal(load(g.snapshot()).owned.lurerod, 1); g.loseLure('minnow', 'tiger'); assert(g.ready('river').msg.startsWith('루어가 없어요')); assert.equal(g.owned.lurerod, 1, '루어를 잃어도 낚싯대는 남는다');
  for (const s of [{ owned: { minnow: 1 } }, { owned: { jighead: 2 } }, { owned: { kyunji: 1 } }, { owned: {}, records: { pirami: { cm: 9 } } }]) assert.equal(rod(s), 1, JSON.stringify(s));
  for (const s of [{}, { owned: {} }, { owned: { waders: 1, chum: 3 } }, { owned: { icerod: 1, icebait: 5 }, records: { trout: { cm: 30 }, goldginseng: { cm: 80 } } }, { owned: { lurerod: 0, minnow: 1 }, records: { sogari: { cm: 30 } } }]) assert.equal(rod(s), 0, JSON.stringify(s));
  const k = load({ owned: { kyunji: 1 } }, false); assert.equal(k.owned.lurerod, 1); assert.equal(k.giftLure(), true); assert.equal(k.ready('river').method, 'jighead', '견지대만 있던 사람은 바로 던질 수 있다'); assert.equal(load(k.snapshot(), false).giftLure(), false);
  const told = load({ owned: { minnow: 1 } }); const later = load(told.snapshot()); assert.equal(later.tellRod(), true, '강에 갈 때까지 알림이 남는다'); assert.equal(later.tellRod(), false); assert.equal(load(later.snapshot()).tellRod(), false); assert.equal(g.tellRod(), false, '산 사람에게는 알리지 않는다');
  const o = createGear({ points: 99 }, true); o.buy('kyunji'); o.buy('worm'); assert.equal(o.ready('river').method, 'kyunji', '견지낚시에는 루어 낚싯대가 필요 없다');
  console.log('rod OK');
}
{ // 견지낚시를 숨긴 동안: 고를 수 없고 루어로 이어지며, 산 물건은 저장에 남아 다시 열면 쓴다
  const old = { owned: { minnow: 1, kyunji: 1, worm: 7, maggot: 4 }, method: 'kyunji', bait: 'maggot' }, load = (s, open) => { const g = createGear({ points: 0 }, open); g.restore(JSON.parse(JSON.stringify(s))); return g; };
  const g = load(old, false); assert.deepEqual(g.methodsFor('river'), ['minnow', 'jighead']); assert.equal(g.method, 'minnow'); assert.equal(g.ready('river').method, 'minnow');
  assert.equal(load({ ...old, owned: { ...old.owned, minnow: 0, jighead: 2 } }, false).ready('river').method, 'jighead', '지그헤드만 있어도 이어진다');
  assert.equal(load({ ...old, owned: { kyunji: 1, worm: 7 } }, false).ready('river').ok, false, '견지대만 있으면 루어를 사야 한다');
  const back = load(g.snapshot(), true); assert.deepEqual([back.owned.kyunji, back.owned.worm, back.owned.maggot, back.bait], [1, 7, 4, 'maggot']); back.method = 'kyunji'; assert.equal(back.ready('river').method, 'kyunji', '다시 열면 쓴다');
  assert.equal(SHOP_CATS.river.some(([c]) => c === 'kyunji'), KYUNJI_OPEN); assert.equal(createGear({ points: 0 }).methodsFor('river').includes('kyunji'), KYUNJI_OPEN); assert.deepEqual(g.methodsFor('ice'), ['ice']);
  // 견지대만 있으면 지그헤드 1개를 한 번만 받는다. 다시 켜도, 그 루어를 잃어도 또 받지 않는다
  const only = { owned: { kyunji: 1, worm: 7 }, method: 'kyunji' }, p = load(only, false); assert(p.ready('river').msg.includes('준비 중')); assert.equal(p.giftLure(), true); assert.deepEqual([p.owned.jighead, p.colors.jighead.brown, p.owned.kyunji, p.owned.worm, p.method, p.ready('river').method], [1, 1, 1, 7, 'jighead', 'jighead']); assert.equal(p.giftLure(), false);
  const q = load(p.snapshot(), false); assert.equal(q.owned.jighead, 1); q.loseLure('jighead', 'brown'); const z = load(q.snapshot(), false); assert.equal(z.giftLure(), false, '한 번만'); assert(z.ready('river').msg.includes('준비 중'));
  assert.equal(load(old, false).giftLure(), false, '루어가 있으면 안 준다'); assert.equal(load({}, false).giftLure(), false, '견지대가 없으면 안 준다'); assert(!load({}, false).ready('river').msg.includes('견지')); assert.equal(load(only, true).giftLure(), false, '열려 있으면 안 준다');
  console.log('kyunji hide OK');
}
{ const w = { points: 50 }; const g = createGear(w); assert.ok(g.buy('chum').ok); assert.equal(g.owned.chum, 10); assert.equal(w.points, 45); console.log('chum OK'); }
{ // 웨이더: 한 번만 살 수 있고, 물속에서 던지면 큰 고기가 더 자주 나온다
  const w = { points: 500 }; const g = createGear(w);
  assert.ok(g.buy('waders').ok); assert.ok(!g.buy('waders').ok); assert.ok(g.buy('headlamp').ok);
  const avg = (wade) => { let s = 0; for (let i = 0; i < 4000; i++) { const r = rollCatch('mid', 'minnow', null, Math.random, { wade }); s += (r.cm - SPECIES[r.id].min) / (SPECIES[r.id].max - SPECIES[r.id].min); } return s / 4000; };
  assert.ok(avg(true) > avg(false), '물속 낚시가 더 큰 어종');
  { // 웨이더 입기/벗기: 사면 바로 입고, 버튼으로 벗고 입고, 저장·불러오기도 된다
    const w2 = { points: 1000 }; const g2 = createGear(w2);
    assert.ok(!g2.toggleWaders().ok && !g2.wadersOn);
    g2.buy('waders'); assert.ok(g2.wadersOn);
    const off = g2.toggleWaders(); assert.ok(off.ok && !off.on && !g2.wadersOn);
    assert.ok(g2.toggleWaders().on && g2.wadersOn);
    const g3 = createGear({ points: 0 }); g3.restore(JSON.parse(JSON.stringify(g2.snapshot()))); assert.ok(g3.wadersOn);
    const g4 = createGear({ points: 0 }); g4.restore({ wadersOn: true }); assert.ok(!g4.wadersOn);   // 없는데 입었다고 해도 무시
  }
  console.log('wade OK');
}
{ // 쏘가리는 쉽게 잡히지 않는다: 중류 미노우에서 입질의 20% 이하, 그중 바늘에 걸리는 건 60% 이하
  const N = 6000; let sg = 0; for (let i = 0; i < N; i++) if (rollCatch('mid', 'minnow', null).id === 'sogari') sg++;
  assert.ok(sg / N < 0.2, `쏘가리 비율 ${sg / N}`);
  assert.ok(hookChance('sogari') <= 0.6 && hookChance('pirami') > 0.9);
  assert.ok(biteWindowOf('sogari') < biteWindowOf('pirami'));
  console.log('sogari rarity OK', (sg / N).toFixed(3));
}
// 히트의 손맛: 큰 고기일수록 오래 멈추고 많이 다가간다. 멈춘 동안에는 처박히지 않고, 0.6초 안에 모두 제자리로 돌아온다
for (const s of [0, 0.5, 1]) {
  assert(hitStop(s) >= 0.06 && hitStop(s) <= 0.121); assert.equal(kickAt(hitStop(s) / 2, s), 0); assert(kickAt(hitStop(s), s) > 0.99);
  let top = 0; for (let t = 0; t < 1; t += 0.01) { const p = punchAt(t, s); assert(p >= 0 && p < 0.07); top = Math.max(top, p); if (t > 0.6) assert(p === 0 && kickAt(t, s) === 0); }
  assert(top > 0.03);
}
assert(punchAt(0.05, 1) > punchAt(0.05, 0)); assert(punchAt(-0.1, 1) === 0);
// 릴링과 드랙: 팽팽할수록 다가가되 4%까지. 힘센 고기만 차고 나가기 직전에 떨린다
assert(closeIn(0.2) === 0 && closeIn(0.6) > 0 && closeIn(1) <= 0.04); assert(lungeAt(DRAG_STOP / 2) === 0 && lungeAt(DRAG_STOP) === 1 && lungeAt(1) === 0);
for (const s of [0.1, 0.8]) { const f = createFight(s, () => 0.5, true); let shook = 0, burst = 0; for (let i = 0; i < 600 && f.status === 'fight'; i++) { const before = isTrembling(f), was = isSurging(f); stepFight(f, 1 / 60, false); if (before) shook++; if (!was && isSurging(f)) { burst++; if (s > 0.3) assert(before, '떨림이 먼저 온다'); } } assert(burst > 0 && (s > 0.3 ? shook > 0 : shook === 0)); }
