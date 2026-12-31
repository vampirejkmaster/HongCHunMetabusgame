// 농사 배움·계절 작물·밭 조건. node tools/test-growth.mjs
import assert from 'node:assert/strict';
import * as G from '../src/growth-rules.js';
import * as R from '../src/farm-rules.js';
import { gameSeason, opensIn, EPOCH_MS, WEEK_MS } from '../src/game-season.js';
import { needOf } from '../src/tutorial-steps.js';

const DAY = 86400000, noon = Date.parse('2026-12-30T12:00:00+09:00');
{ // 하루 상한은 한국 날짜로 바뀌고, 100%에서 멈춘다. 명칭은 10%마다 한 번
  const g = G.newGrowth(); assert.equal(G.titleOf(g), ''); let full = 0;
  for (let k = 0; k < 40; k++) if (G.learn(g, 5, noon).full) full++;
  assert.deepEqual([g.xp, G.leftToday(g, noon), full, G.pctOf(g)], [150, 0, 1, 21]);
  assert.equal(G.leftToday(g, Date.parse('2026-12-30T23:59:59+09:00')), 0); assert.equal(G.leftToday(g, Date.parse('2026-12-31T00:00:00+09:00')), 150);
  assert.equal(G.learn(g, 89, noon + DAY).rank, 0); assert.deepEqual(G.learn(g, 1, noon + DAY), { got: 1, rank: 3, full: false }); assert.equal(G.titleOf(g), '흙냄새 나는');
  let t = noon + DAY; const ranks = []; while (g.xp < G.XP_FULL) { const r = G.learn(g, 5, t += DAY / 20); if (r.rank) ranks.push(r.rank); }
  assert.deepEqual(ranks, [4, 5, 6, 7, 8, 9, 10]); assert.equal(G.titleOf(g), '농부 그랜드마스터'); assert.equal(G.learn(g, 5, t + DAY).got, 0);
  assert.equal(G.TITLES.length, 11); assert.deepEqual([1, 3, 4, 7, 8, 9, 10].map(G.toneOf), ['gray', 'gray', 'green', 'green', 'blue', 'blue', 'gold']);
}
{ // 갈수록 어려워지는 표: 구간 끝 누적, 각 %의 바로 앞과 그 점수
  assert.deepEqual([10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(G.xpAt), [60, 140, 240, 370, 530, 720, 940, 1190, 1470, 1800]); assert.equal(G.VETERAN_XP, 1190);
  for (let p = 1; p <= 100; p++) assert.deepEqual([G.xpAt(p) - 1, G.xpAt(p)].map((xp) => G.pctOf({ xp })), [p - 1, p]);
}
{ // 놀던 사람 옮기기: 처음 한 번만. 저장된 값은 놀던 사람이어도 그대로 읽는다
  assert.equal(G.pctOf(G.readGrowth(undefined, true)), 80); assert.equal(G.readGrowth(undefined, false).xp, 0);
  const kid = { xp: 4, day: G.kstDay(noon), got: 4 }; kid.charm = G.newCharm(); assert.deepEqual(G.readGrowth(JSON.parse(JSON.stringify(kid)), true), kid, '튜토리얼을 마치고 새로고침해도 80%로 뛰지 않는다');
  assert.deepEqual(G.readGrowth({ xp: 1e9, day: 'x', got: -4, charm: { xp: -5, day: 3, once: ['greet', 'x'], sell: 999, sellLeft: 999 } }, false), { xp: 1800, day: 0, got: 0, charm: { ...G.newCharm(), day: 3, once: ['greet'], sell: 54, sellLeft: 39 } });
  assert.deepEqual([[undefined, true], [undefined, false], [{ xp: 30, day: 1, got: 3 }, true], [{ xp: 30, day: 1, got: 3 }, false]].map(([s, old]) => { const g = G.readGrowth(s, old); return [G.pctOf(g), G.pctOf(g.charm), g.charm.xp]; }), [[80, 20, 140], [0, 0, 0], [5, 20, 140], [5, 0, 0]], '농사만 있는 저장에는 매력만 더한다');
  // 5분이던 때 심은 작물: 익은 것은 익은 채, 자라던 것은 남은 시간이 그대로. 두 번 옮기지 않는다
  const now = 5e6, old = { v: 4, landUnit: 2, owned: 3, seeds: { corn: 3 }, plots: [400, 200].map((ago) => ({ tilled: true, compost: now - 900, mulch: now - 800, t0: now - ago, crop: { id: 'corn', t0: now - ago, water: 5, off: true, pulled: true }, lv: 1, hv: 14 })) };
  const f = R.restore(old, now); assert.equal(R.phaseOf(f.plots[0], now), 'ripe'); assert.equal(R.remainOf(f.plots[1], now), 110); assert.equal(f.plots[0].hv, 7, '새 조건보다 많이 쌓은 것은 한 번 남긴다'); assert.equal(f.seeds.corn, 3); assert.equal(f.owned, 3);
  assert.deepEqual(R.restore(R.snapshot(f), now), f);
}
// 심을 준비가 된 밭
const ready = (id, water = 5) => { const f = R.newFarm(), p = f.plots[0]; Object.assign(p, { tilled: true, compost: 0, mulch: 0, crop: { id, t0: 0, water } }); return f; }, RIPE = R.SPROUT_SEC + R.growSecOf('corn');
const cut = (g, water, random, tweak = () => {}) => { const f = ready('corn', water); tweak(f.plots[0], f); return { f, box: R.harvest(f, 0, RIPE, random, g) }; };
{ // 경험치: 퇴비 1 + 멀칭 1 + 수확 1 + 물 5~6번 1 + 깨끗이 뽑은 잡초 1
  const got = (...a) => cut(G.newGrowth(), ...a).box.xp.got, mid = () => 0.5;
  assert.deepEqual([0, 4, 5, 6, 7, 10].map((w) => got(w, mid)), [3, 3, 4, 4, 3, 2]);
  assert.equal(got(5, mid, (p) => { p.crop.wk = 1; p.crop.pulled = p.crop.clean = true; }), 5); assert.equal(got(5, mid, (p) => { p.crop.wk = 1; p.crop.pulled = true; }), 4, '적당히 뽑은 잡초는 없다');
  assert.equal(got(5, mid, (p, f) => { f.sprk[0] = 1; }), 3, '스프링쿨러가 준 물은 배움이 없다');
  const f = ready('corn'); f.plots[0].crop.wk = 5; assert.equal(R.pullWeeds(f, 0, 100, 9), 'perfect'); assert.equal(R.restore(R.snapshot(f), 200).plots[0].crop.clean, true, '깨끗이 뽑은 것이 저장된다');
}
{ // 품질: 농사 %만큼만 상·최상. 땅 등급은 스킬 전 품질로
  const seq = (...v) => () => v.shift(), at = (pct) => G.newGrowth(G.xpAt(pct));
  assert.equal(cut(at(0), 5, () => 0).box.grade, 1); assert.equal(cut(at(0), 5, () => 0).f.plots[0].hv, 4, '땅에는 최상으로 센다');
  assert.equal(cut(at(40), 5, seq(0.5, 0.49)).box.grade, 2); assert.equal(cut(at(40), 5, seq(0.5, 0.5)).box.grade, 1); assert.equal(cut(at(80), 5, seq(0.5, 0.999)).box.grade, 2);
  assert.equal(cut(at(99), 5, seq(0.15, 0)).box.grade, 2); const top = cut(at(100), 5, seq(0.15, 0)); assert.equal(top.box.grade, 3); assert.equal(top.f.plots[0].hv, 3, '100%의 덤도 땅에는 세지 않는다');
  for (const w of [0, 3, 8]) assert.equal(cut(at(0), w, () => 0.5).box.grade, cut(at(100), w, () => 0.5).box.grade);
  assert.equal(cut(at(0), 0, () => 0.5, (p, f) => { f.sprk[0] = 1; }).box.grade, 1, '스프링쿨러 수확에도'); const weed = cut(at(80), 5, () => 0.5, (p) => { p.crop.wk = 1; }); assert.deepEqual([weed.box.grade, weed.f.plots[0].hv], [1, 2]);
}
{ // 거두면 퇴비부터 다시, 동물 피해 없음
  const { f, box } = cut(G.newGrowth(), 5, () => 0); assert.equal(R.phaseOf(f.plots[0], RIPE), 'cleared'); assert.equal(f.plots[0].pest, undefined); assert.equal(box.qty, 12); assert.deepEqual(f.storage.boxes, [{ crop: 'corn', grade: 1, qty: 12 }]);
  f.items.mulch = 1; assert.equal(R.layMulch(f, 0, RIPE), false); f.items.compost = 1; assert(R.spreadCompost(f, 0, RIPE));
}
{ // 밭 조건: 조건 안팎과 여러 칸
  const buy = (owned, n, pct, points, out = 0, charm = 100) => { const f = R.newFarm(), w = { points }; f.owned = owned; return [R.buyPlots(f, n, w, out, pct, charm), w.points, f.owned]; };
  assert.deepEqual([3, 4, 5, 6, 7, 8, 9, 10].map((n) => [R.plotNeed(n), R.plotPrice(n)]), [[3, 100], [20, 800], [30, 1500], [40, 2500], [50, 4000], [60, 6000], [70, 8000], [80, 10000]]);
  assert.deepEqual(buy(2, 1, 2, 500), [false, 500, 2]); assert.deepEqual(buy(2, 1, 3, 500), [true, 400, 3]); assert.deepEqual(buy(2, 1, 3, 99), [false, 99, 2]);
  assert.deepEqual(buy(2, 2, 19, 5000), [false, 5000, 2], '마지막 칸의 조건까지'); assert.deepEqual(buy(2, 2, 20, 5000), [true, 4100, 4]); assert.deepEqual(buy(3, 1, 29, 5000, 1), [false, 5000, 3], '내놓은 밭도 센다');
  assert.deepEqual(buy(1, 1, 0, 100), [true, 0, 2]); assert.equal(G.lackOf(24, 30), '농사 30% 필요 (지금 24%)'); assert.equal(G.lackOf(30, 30), '');
  const sp = (owned, pct, have = 0, charm = 20) => { const f = R.newFarm(); f.owned = owned; for (let k = 0; k < have; k++) f.sprk[k] = 1; return R.buySprinkler(f, { points: 500 }, 9, pct, charm); };
  assert.deepEqual([sp(2, 39), sp(2, 40), sp(2, 40, 1), sp(3, 40, 1), sp(4, 40, 1), sp(1, 99)], [-1, 0, -1, -1, 1, -1]); assert.deepEqual([sp(2, 40, 0, 19), sp(2, 40, 0, 20)], [-1, 0], '스프링쿨러는 매력 20%부터');
  assert.deepEqual([3, 4, 5, 6, 7, 8, 9, 10].map(R.plotCharm), [0, 0, 10, 20, 30, 40, 50, 60]); assert.deepEqual([buy(4, 1, 30, 1500, 0, 9), buy(4, 1, 30, 1500, 0, 10), buy(3, 2, 30, 5000, 0, 9)], [[false, 1500, 4], [true, 0, 5], [false, 5000, 3]]);
  assert.equal(G.lackOf(24, 30, 5, 10), '농사 30% 필요 (지금 24%) · 매력 10% 필요 (지금 5%)'); assert.equal(G.lackOf(30, 30, 5, 10), '매력 10% 필요 (지금 5%)'); assert(!G.howTo(G.lackOf(30, 30, 5, 10)).includes('농사')); assert.equal(R.needText(20, 0), '농사 20%'); assert.equal(R.needText(0, 0), '');
}
{ // 계절: 바뀌는 순간, 다른 계절 씨앗, 튜토리얼 중에 바뀌어도 이어진다
  assert.deepEqual(['spring', 'summer', 'autumn', 'winter'].map((s) => R.cropsInSeason(s).sort().join()), ['cabbage,cucumber,potato', 'corn,potato,pumpkin', 'cabbage,carrot,potato', 'garlic,greenonion,spinach']);
  const turn = EPOCH_MS + 3 * WEEK_MS, f = R.newFarm(), p = f.plots[0]; Object.assign(p, { tilled: true, compost: 0, mulch: 0 });      // 1월 4일 0시: 여름 → 가을
  assert.deepEqual([gameSeason(turn - 1), gameSeason(turn)], ['summer', 'autumn']);
  assert.equal(R.plant(f, 0, 'corn', 20, gameSeason(turn)), false); assert.equal(f.seeds.corn, 5, '남은 씨앗은 그대로');
  assert.deepEqual(opensIn('corn', turn), { season: 'summer', days: 21 }); assert.deepEqual(opensIn('carrot', turn - 1), { season: 'autumn', days: 1 }); assert.equal(opensIn('carrot', turn), null); assert.equal(opensIn('garlic', turn).days, 7);
  assert.equal(needOf('mulched', f.items, f.seeds, true, 'autumn').id, 'seed:potato', '다른 계절 씨앗은 없는 것으로 본다');
  assert(R.swapSeeds(f, 'autumn')); assert.deepEqual([f.seeds.corn, f.seeds.potato], [0, 5]); assert.equal(R.swapSeeds(f, 'autumn'), false); assert.equal(needOf('mulched', f.items, f.seeds, true, 'autumn'), null);
  assert(R.plant(f, 0, 'potato', 20, 'autumn', () => 0.99)); for (let k = 0; k < 5; k++) R.water(f, 0, 21); assert.equal(R.harvest(f, 0, 20 + RIPE, () => 0.5, G.newGrowth()).qty, 12, '심어 둔 것은 계절과 상관없이 거둔다');
}
{ // 새 사람이 500P로 시작해 첫날 막히지 않는다: 밭 두 칸으로 심고 상인에게 팔며(감자 10P, 중) 3%까지
  const f = R.newFarm(), g = G.newGrowth(), w = { points: 500 }; f.seeds = { ...f.seeds, corn: 0, potato: 5 }; let now = noon / 1000, low = 500, rounds = 0;
  const price = (id) => R.SHOP.find((s) => s.id === id).price, pay = (id) => { w.points -= price(id); low = Math.min(low, w.points); };
  pay('hoe');
  while (!R.buyPlots(f, 1, w, 0, G.pctOf(g))) {
    assert(++rounds < 12, '3번째 밭까지 너무 오래 걸린다');
    for (const i of [0, 1]) { if (R.phaseOf(f.plots[i], now) === 'wild') R.till(f, i, now, () => 0.99); pay('compost'); f.items.compost++; assert(R.spreadCompost(f, i, now)); pay('mulch'); f.items.mulch++; assert(R.layMulch(f, i, now + 10, () => 0.99)); if (!f.seeds.potato) { pay('seed:potato'); f.seeds.potato++; } assert(R.plant(f, i, 'potato', now + 20, 'summer', () => 0.99)); for (let k = 0; k < 5; k++) assert(R.water(f, i, now + 21)); }
    now += 640; for (const i of [0, 1]) w.points += R.harvest(f, i, now, () => 0.99, g).qty * 10;
  }
  assert(low > 300 && rounds <= 7, `${rounds}바퀴, 가장 적을 때 ${low}P`); console.log(`3번째 밭까지 ${rounds}바퀴(약 ${Math.round(rounds * 640 / 60)}분), 포인트는 ${low}P 아래로 내려가지 않는다`);
}
{ // 매력: 하루 한 번, 40개 묶음, 하루 54점, 나머지는 이어지고 넘친 것은 버린다
  const c = G.newCharm(), day2 = Date.parse('2026-12-31T00:00:00+09:00');
  assert.deepEqual(Object.keys(G.ONCE).flatMap((k) => [G.charmOnce(c, k, noon), G.charmOnce(c, k, noon)]), [9, 0, 9, 0, 9, 0, 9, 0]);
  assert.deepEqual([39, 1, 85, 34].map((n) => G.charmPile(c, 'sell', n, noon)), [0, 18, 36, 0]); assert.deepEqual([c.xp, c.sellLeft], [90, 39]);
  assert.equal(G.charmPile(c, 'sell', 99, noon), 0, '하루치를 채운 뒤'); assert.equal(c.sellLeft, 18, '넘친 묶음은 버리고 나머지만');
  assert.deepEqual([G.charmSeen(c, day2).once, G.charmSeen(c, day2).sellLeft], [[], 18]); assert.equal(G.charmOnce(c, 'greet', day2 - 1), 0); assert.equal(G.charmOnce(c, 'greet', day2), 9, '한국 0시에 바뀐다'); assert.equal(G.charmPile(c, 'sell', 22, day2), 18, '어제 나머지와 이어진다');
  assert.deepEqual(G.readGrowth(JSON.parse(JSON.stringify({ ...G.newGrowth(5), charm: c })), true).charm, c, '저장했다 읽어도 같다');
  c.xp = 1795; assert.equal(G.charmOnce(c, 'story', day2), 5, '실제로 오른 만큼만'); assert.equal(G.pctOf(c), 100);
}
{ // 첫 퀘스트의 첫 수확: 물을 안 준 채 껐다 켜도 팔 수 있는 '중'
  const g = G.newGrowth(); for (const w of [0, 2, 5]) assert.equal(cut(g, w, () => 0.99, (p, f) => R.firstCare(f, 0)).box.grade, 1); assert.equal(cut(g, 0, () => 0.99).box.grade, 0);
}
{ // 기부: 10개 3점, 하루 9점, 나머지는 이어진다
  const c = G.newCharm(); assert.deepEqual([4, 5, 1, 15, 100].map((n) => G.charmPile(c, 'give', n, noon)), [0, 0, 3, 3, 3]); assert.deepEqual([c.give, c.giveLeft, G.charmPile(c, 'give', 50, noon)], [9, 5, 0]);
  // 답례: 50P 미만, 하루 한 번. 매력 한도를 다 채웠어도 주고, 저장했다 읽어도 두 번은 못 받는다
  const f = R.newFarm(), had = { ...f.items, s: f.seeds.garlic }, day2 = noon + 86400000; let g = { ...G.newGrowth(), charm: c };
  assert.equal(R.GIFT_UNDER, 50); assert.equal(R.takeGift(f, g, 50, 'winter', noon), null); assert.equal(R.takeGift(f, g, 49, 'winter', noon), 'garlic');
  assert.deepEqual([f.seeds.garlic - had.s, f.items.compost - had.compost, f.items.mulch - had.mulch], [1, 1, 2]);
  g = G.readGrowth(JSON.parse(JSON.stringify(g)), true); assert.equal(R.takeGift(f, g, 0, 'winter', noon), null); assert.equal(R.takeGift(f, g, 0, 'spring', day2), 'potato', '다음 날에는 다시, 그 계절 씨앗으로');
  for (const s of ['spring', 'summer', 'autumn', 'winter']) assert(R.cropsInSeason(s).length);
}
// 머리 위 이름표는 밭 안내 글을 덮지 않게 비켜 올라간다
{
  const { liftOver } = await import('../src/growth-rules.js');
  const tag = { x: 195, y: 340, w: 80, h: 30 }, plot = { x: 195, y: 335, w: 300, h: 18 }, clear = (t, up, b) => t.y - up <= b.y - b.h || t.y - up - t.h >= b.y;
  assert.equal(liftOver(tag, [], false), 0); assert.equal(liftOver(tag, [{ ...plot, y: 200 }], false), 0, '떨어져 있으면 그대로'); assert.equal(liftOver(tag, [{ ...plot, x: 500 }], false), 0, '옆으로 비켜 있으면 그대로');
  assert(clear(tag, liftOver(tag, [plot], false), plot)); const next = { ...plot, y: 300 }, up = liftOver(tag, [next, plot], false); assert(clear(tag, up, plot) && clear(tag, up, next), '뒤쪽 밭의 글도 덮지 않는다');
  const edge = { ...tag, y: 335 + 30 + 5 }; assert.equal(liftOver(edge, [plot], false), 0); assert(liftOver(edge, [plot], true) > 0, '올라간 것은 조금 더 멀어져야 내려온다(떨림 방지)');
}
console.log('농사 배움 시험 통과');
