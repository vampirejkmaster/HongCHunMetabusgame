// node tools/test-farm-rules.mjs
import assert from 'node:assert/strict';
import * as R from '../src/farm-rules.js';
import { LOTS, LOT_COUNT, LOT_HALF, HOMELAND, fallbackSlot } from '../src/lots.js';
import { LOT_COUNT as SERVER_COUNT } from '../server/src/lots.js';
// 옛 시험은 잡초가 없는 걸로 치고(잡초는 맨 아래 새 시험) 심은 뒤 잡초 시각을 지운다
const layQ = (f, i, t) => R.layMulch(f, i, t, () => 0.5);   // 동물 파손(10%)이 시험을 흔들지 않게 확률 밖 값으로 고정
const plantQ = (...a) => { const r = R.plant(a[0], a[1], a[2], a[3], a[4] ?? 'summer', () => 0.5); const p = a[0].plots[a[1]]; if (r && p.crop) delete p.crop.wk; return r; };

const f = R.newFarm();
let t = 1000;
assert.equal(f.seeds.corn, 5);
assert.equal(R.phaseOf(f.plots[0], t), 'wild');
f.items.compost = f.items.mulch = 1;
assert.equal(R.spreadCompost(f, 0, t), false, '갈기 전에는 퇴비 불가');
assert.equal(R.tillSeconds(f), R.TILL_SEC_HAND);
assert.deepEqual(R.till(f, 0, t), { tool: null, broke: null });
assert.equal(R.till(f, 0, t), null);
assert.equal(layQ(f, 0, t), false, '퇴비 전에는 멀칭 불가');
assert(R.spreadCompost(f, 0, t));
assert.equal(layQ(f, 0, t + 1), false, '색이 다 변하기 전');
t += R.COMPOST_SEC;
assert(layQ(f, 0, t));
assert.equal(plantQ(f, 0, 'corn', t + 9, 'summer'), false, '멀칭 10초 전');
t += R.MULCH_SEC;
assert(plantQ(f, 0, 'corn', t, 'summer'));
assert.equal(f.plots[0].crop.off, false);
assert.equal(f.seeds.corn, 4);
assert(R.water(f, 0, t + 1)); assert(R.water(f, 0, t + 2));
assert(R.water(f, 0, t + 11), '싹이 튼 뒤(자라는 중)에도 물을 줄 수 있다');
assert.equal(f.plots[0].crop.water, 3);
assert.equal(R.harvest(f, 0, t + 11), null);
const box = R.harvest(f, 0, t + R.SPROUT_SEC + R.growSecOf('corn'), () => 0.5);   // 물 3번 = 적당 → 중
assert.deepEqual(box, { crop: 'corn', grade: 1, qty: 15 });   // 제철 1.5배
assert.equal(R.phaseOf(f.plots[0], t + 99), 'mulched');   // 멀칭은 수확해도 유지(퇴비도 5일 유지): 바로 심을 수 있다

// ---- 물 주기 → 품질 ----
{
  const lo = () => 0, hi = () => 0.99;
  assert.equal(R.WATER_MAX, 10);
  for (const w of [0, 1, 2]) assert.equal(R.gradeOf(w, lo), 0, '1~2번: 품질 하락(하)');
  for (const w of [3, 4]) { assert.equal(R.gradeOf(w, lo), 1); assert.equal(R.gradeOf(w, hi), 1); }   // 적당 → 중, 확률 없음
  for (const w of [5, 6]) { assert.equal(R.gradeOf(w, hi), 2); assert.equal(R.gradeOf(w, () => 0.09), 3); assert.equal(R.gradeOf(w, () => 0.1), 2); }   // 좋음: 10% 최상
  for (const w of [7, 8, 9]) { assert.equal(R.gradeOf(w, hi), 1); assert.equal(R.gradeOf(w, () => 0.29), 0); }       // 조금 많음
  assert.equal(R.gradeOf(10, lo), -1, '10번: 썩음');
  // 확률이 대략 10%인지
  let best = 0; for (let k = 0; k < 20000; k++) if (R.gradeOf(5) === 3) best++;
  assert(best > 1700 && best < 2300, `최상 확률 ${best / 200}%`);
}
// 10번 다 주면 썩어서 보관함에 못 넣고 밭은 퇴비 단계로
{
  const g = R.newFarm(); g.items.compost = g.items.mulch = 1; g.seeds.potato = 1;
  R.till(g, 0, 0); R.spreadCompost(g, 0, 0); layQ(g, 0, 20);
  assert(plantQ(g, 0, 'potato', 40, 'summer'));
  for (let k = 0; k < 10; k++) assert(R.water(g, 0, 41 + k));
  assert.equal(R.water(g, 0, 60), false, '11번째는 못 준다');
  const r = R.harvest(g, 0, 40 + R.SPROUT_SEC + R.growSecOf('potato'), () => 0.99);
  assert.deepEqual(r, { rotten: true, crop: 'potato' });
  assert.equal(g.storage.boxes.length, 0);
  assert.equal(R.phaseOf(g.plots[0], 999), 'mulched');   // 멀칭은 남는다
}
// 작물 3종: 제철·성장 시간·수확량, 씨앗·종묘사
{
  assert.deepEqual(Object.keys(R.CROPS), ['corn', 'potato', 'cabbage', 'cucumber', 'pumpkin', 'carrot', 'garlic']);
  for (const season of ['spring', 'summer', 'autumn', 'winter']) assert(R.cropsInSeason(season).length >= 1, season + ' 제철 작물이 있다');
  assert.deepEqual(R.cropsInSeason('winter'), ['garlic']);
  assert(R.SHOP.every((it) => ['seed', 'fert', 'tool'].includes(it.cat)), '종묘사 물건은 모두 탭이 있다');
  assert(R.isInSeason('corn', 'summer') && !R.isInSeason('corn', 'winter'));
  assert(R.isInSeason('potato', 'autumn') && R.isInSeason('cabbage', 'autumn') && !R.isInSeason('cabbage', 'summer'));
  for (const id of Object.keys(R.CROPS)) {
    assert.equal(R.growSecOf(id), 300, '모든 작물 5분');
    assert.deepEqual([R.yieldOf(id, true), R.yieldOf(id, false)], [10, 15], '기본 10개, 제철 15개');
    assert.equal(R.CROPS[id].seedPrice, 20);
    assert(R.SHOP.some((it) => it.crop === id && it.price > 0), '종묘사에서 씨앗을 판다');
  }
  const g = R.newFarm(); g.items.compost = g.items.mulch = 1; g.seeds.cabbage = 1;
  R.till(g, 0, 0); R.spreadCompost(g, 0, 0); layQ(g, 0, 20);
  assert.equal(plantQ(g, 0, 'cabbage', 40, 'summer'), true);
  assert.equal(g.plots[0].crop.off, true);
  const ripeAt = 40 + R.SPROUT_SEC + R.growSecOf('cabbage');
  assert.equal(R.phaseOf(g.plots[0], ripeAt - 1), 'growing');
  assert.equal(R.phaseOf(g.plots[0], ripeAt), 'ripe');
  assert.deepEqual(R.harvest(g, 0, ripeAt, () => 0.5), { crop: 'cabbage', grade: 0, qty: 10 });   // 물 0번 → 하, 비제철 10개
  assert.equal(plantQ(R.newFarm(), 0, 'sweetpotato', 0, 'summer'), false, '고구마는 아직 심을 수 없다');
}


R.addStock(f, 'corn', 1);
assert.equal(R.stock(f, 'corn'), 16);
assert.equal(R.takeStock(f, 'corn', 17), false);
assert(R.takeStock(f, 'corn', 15));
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
// 게임 시간 일주일: 심지 않은 밭만, 밭마다 따로 잰다
{
  const g = R.newFarm(); g.plots.push(R.newPlot());
  R.till(g, 0, 100); R.till(g, 1, 2000);
  assert.equal(R.expire(g, 100 + R.WEED_SEC - 1), 0);
  assert.equal(R.expire(g, 100 + R.WEED_SEC), 1);
  assert.equal(g.plots[0].tilled, false);
  assert.equal(g.plots[1].tilled, true);
}
// 6칸 밭 저장 → 넓은 밭 하나, 심어 둔 작물은 씨앗으로
{
  const g = R.restore({ v: 2, seeds: { corn: 1 }, items: { shovel: 1 }, plots: [{ crop: { id: 'corn' } }, {}, { crop: { id: 'corn' } }] }, 10);
  assert.equal(g.seeds.corn, 3); assert.equal(g.items.shovel, 1);
  assert.equal(g.plots.length, R.PLOT_COUNT); assert.equal(g.owned, R.START_PLOTS); assert.equal(g.plots[0].tilled, false);
}
// 가진 밭 수는 저장되고, 이상한 값은 1~10 으로 맞춘다
{
  const g = R.newFarm(); assert.equal(g.owned, 2, '새로 시작하면 밭 2개'); assert.equal(R.START_PLOTS, 2); assert.equal(g.plots.length, 10);
  g.owned = 4;
  assert.equal(R.restore(R.snapshot(g), 10).owned, 4);
  assert.equal(R.restore({ v: 3, owned: 99 }, 10).owned, 10);
  assert.equal(R.restore({ v: 3, owned: -5 }, 10).owned, 1);
  assert.equal(R.restore({ v: 3 }, 10).owned, 1, '옛 저장은 밭 1개');
  assert.equal(R.restore({ v: 4, owned: 1 }, 10).owned, 1, '밭 1개로 시작한 기존 사용자는 그대로 1개');
}
// 땅 등급 4단계: 품질 점수 15점 → '상' 이상 15번 → '최상' 15번, 7일 수확이 없으면 한 단계 하락. 자라는 시간은 그대로고 최상 확률만 오른다
{
  const g = R.newFarm(); const p = g.plots[0]; let t = 5000;
  assert(g.plots.every((x) => x.lv === 0 && x.hv === 0), '새 밭은 모두 0점에서 시작');
  const cycle = (water = 0, r = 0.6) => { t += 1000; delete p.pest; p.tilled = true; p.compost = t - 100; p.mulch = t - 100; g.seeds.corn = 1; assert(plantQ(g, 0, 'corn', t, 'summer')); for (let k = 0; k < water; k++) R.water(g, 0, t + 1); t += R.SPROUT_SEC + 300; assert.equal(R.phaseOf(p, t - 1), 'growing', '땅 등급과 상관없이 5분'); return R.harvest(g, 0, t, () => r); };
  for (let k = 0; k < 14; k++) assert.equal(cycle(0).landUp, undefined);   // 하 품질 1점 × 14
  assert.deepEqual([p.lv, p.hv, R.landGoal(p)], [0, 14, '14/15점']);
  assert.equal(cycle(5, 0.05).landUp, 1); assert.deepEqual([p.lv, p.hv], [1, 0], '15점을 넘겨도 남는 점수는 이어지지 않는다(세는 방법이 달라서)');
  assert.equal(p.lh, t);
  for (let k = 0; k < 14; k++) assert.equal(cycle(5).grade, 2);
  cycle(3); cycle(0); assert.deepEqual([p.lv, p.hv, R.landGoal(p)], [1, 14, '상 이상 14/15번'], '중·하는 안 세고 줄지도 않는다');
  assert.equal(cycle(5).landUp, 2); assert.deepEqual([p.lv, p.hv], [2, 0]);
  for (let k = 0; k < 14; k++) assert.equal(cycle(5, 0.34).grade, 3, '매우 기름진 땅은 35% 최상');
  assert.equal(cycle(5, 0.36).grade, 2); assert.deepEqual([p.hv, R.landGoal(p)], [14, '최상 14/15번'], '상은 안 센다');
  assert.equal(cycle(5, 0.34).landUp, 3); assert.deepEqual([p.lv, p.hv, R.landGoal(p)], [3, 0, '']); assert.equal(p.crop, null);
  // 맨 윗 등급에서는 더 세지 않는다. 썩은 수확은 세지 않는다
  assert.equal(cycle(5, 0.49).grade, 3); assert.equal(cycle(5, 0.5).grade, 2); assert.equal(cycle(10).rotten, true); assert.deepEqual([p.lv, p.hv], [3, 0]);
  assert.deepEqual(R.LAND_BEST, [0.1, 0.2, 0.35, 0.5]);
  // 7일 하락: 6일 23시간은 그대로, 7일이면 한 단계, 14일이면 두 단계 (일반 땅 밑으론 안 간다)
  const lh = p.lh;
  assert.equal(R.decay(g, lh + R.LAND_DECAY_SEC - 1), 0); assert.equal(p.lv, 3);
  assert.equal(R.decay(g, lh + R.LAND_DECAY_SEC), 1); assert.equal(p.lv, 2);
  assert.equal(R.decay(g, lh + R.LAND_DECAY_SEC * 5), 2); assert.deepEqual([p.lv, p.lh], [0, null]);
  assert.equal(R.decay(g, lh + R.LAND_DECAY_SEC * 9), 0);
  // 옛 점수제 저장(landUnit 없음)은 채운 비율 그대로 새 횟수로. 새 저장은 그대로
  const conv = (v, lv, hv, extra = {}) => { const q = R.restore({ v, owned: 1, plots: [{ lv, hv, lh: 10 }], ...extra }, 100).plots[0]; return [q.lv, q.hv]; };
  assert.deepEqual([conv(4, 0, 14), conv(4, 1, 29), conv(4, 1, 10), conv(4, 2, 30), conv(4, 2, 44), conv(4, 3, 0)], [[0, 14], [1, 14], [1, 5], [2, 10], [2, 14], [3, 0]]);
  assert.deepEqual([conv(3, 1, 6), conv(3, 2, 9)], [[1, 4], [2, 4]], 'v3 는 1.5배 점수로 바꾼 뒤');
  assert.deepEqual(conv(4, 2, 12, { landUnit: R.LAND_UNIT }), [2, 12]);
  assert.equal(R.snapshot(R.newFarm()).landUnit, R.LAND_UNIT);
  // 저장·복원, 사고팔 때 따라가기
  const r = R.restore(R.snapshot(g), t + 1e6); assert.deepEqual([r.plots[0].lv, r.plots[0].hv], [p.lv, p.hv]);
  const s = R.newFarm(); R.givePlot(s, { lv: 2, hv: 4 }, 777); assert.deepEqual([s.plots[2].lv, s.plots[2].hv, s.plots[2].lh], [2, 4, 777]);
  // 1시간 안에 수확하지 못해 돌밭으로 돌아가도 땅 등급은 그대로
  const e = R.newFarm(); e.plots[0].lv = 1; e.plots[0].hv = 5; R.till(e, 0, 100); assert.equal(R.expire(e, 100 + R.WEED_SEC), 1); assert.deepEqual([e.plots[0].lv, e.plots[0].hv, e.plots[0].tilled], [1, 5, false]);
}
assert(R.litterOf(7).length >= 8);
assert.deepEqual(R.litterOf(7), R.litterOf(7));

assert.deepEqual(R.restore(R.snapshot(f), t + 1000), f);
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
  assert.deepEqual(R.parseLook(s)[0], { phase: 'wild', stage: -1, crop: 'corn' });
  g.plots[0] = { tilled: true, compost: 1, mulch: 2, crop: { id: 'corn', t0: now - R.SPROUT_SEC - R.growSecOf('corn') - 1, water: 1, off: false } };
  assert.deepEqual(R.parseLook(R.farmLook(g, now))[0], { phase: 'ripe', stage: 3, crop: 'corn' });
  // 작물 종류도 이웃에게 전해진다 (감자·배추가 옥수수로 보이던 문제)
  for (const id of Object.keys(R.CROPS)) { g.plots[0].crop.id = id; assert.equal(R.parseLook(R.farmLook(g, now))[0].crop, id); assert(/^[0-~]{6}$/.test(R.farmLook(g, now))); }
  assert.equal(R.parseLook('0Y5')[0].crop, 'corn', '옛 3글자 모양도 읽는다');
  assert.deepEqual(R.parseLook('~~~~~~')[0], { phase: 'wild', stage: -1, crop: 'corn' });
  assert.deepEqual(R.parseLook('')[0], { phase: 'wild', stage: -1, crop: 'corn' });
  // 집 앞 밭: 가장 많이 자란 작물의 진행률과 땅 등급
  {
    const h = R.newFarm(); h.owned = 3; const t = 9000;
    assert.equal(R.parseBest(R.farmLook(h, t)), null, '심은 게 없으면 표시 없음');
    assert.equal(R.parseBest('000000'), null, '옛 접속자 모양은 표시 없음');
    const tot = R.SPROUT_SEC + R.growSecOf('corn');
    h.plots[0] = { tilled: true, compost: 1, mulch: 2, lv: 0, crop: { id: 'corn', t0: t - tot * 0.2, water: 1, off: false } };
    h.plots[1] = { tilled: true, compost: 1, mulch: 2, lv: 1, crop: { id: 'potato', t0: t - (R.SPROUT_SEC + R.growSecOf('potato')) * 0.6, water: 1, off: false } };
    h.plots[2] = { tilled: true, compost: 1, mulch: 2, lv: 2, crop: { id: 'corn', t0: t - tot * 2, water: 1, off: false } };
    const b = R.parseBest(R.farmLook(h, t));
    assert.deepEqual(b, { id: 'corn', pct: 100, lv: 2 });
    h.plots[2].crop = null;
    assert.deepEqual(R.parseBest(R.farmLook(h, t)), { id: 'potato', pct: 60, lv: 1 });
    h.owned = 1;
    assert.deepEqual(R.parseBest(R.farmLook(h, t)), { id: 'corn', pct: 20, lv: 0 }, '가진 밭만 센다');
    assert(/^[0-~]{6}$/.test(R.farmLook(h, t)));
  }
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
    // 품질을 지정해 꺼내고 돌려주기
  const k = R.newFarm();
  R.addItem(k, 'potato', 2, 10); R.addItem(k, 'potato', 0, 4); R.addStock(k, 'potato', 3); R.addItem(k, 'sweetfish', 1, 5);
  assert.equal(R.takeItem(k, 'potato', 2, 11), false, '모자라면 그대로');
  assert(R.takeItem(k, 'potato', 2, 4)); assert(R.takeItem(k, 'potato', -1, 3)); assert(R.takeItem(k, 'sweetfish', 1, 2));
  assert.equal(R.takeItem(k, 'potato', -1, 1), false);
  assert.deepEqual(R.warehouse(k), [{ id: 'potato', grade: 2, qty: 6 }, { id: 'potato', grade: 0, qty: 4 }, { id: 'sweetfish', grade: 1, qty: 3 }]);
  assert(R.giveItem(k, 'potato', 2, 4)); assert(R.giveItem(k, 'potato', -1, 3));
  assert.equal(R.stock(k, 'potato'), 17);
  assert.equal(R.takeItem(k, 'zz', 0, 1), false); assert.equal(R.takeItem(k, 'potato', 9, 1), false); assert.equal(R.takeItem(k, 'potato', 0, 1.5), false);
  console.log('warehouse ok');
}

// ---- 퇴비 5일 유지 · 잡초 · 스프링쿨러 ----
{
  const g = R.newFarm(); g.items.compost = 1; g.items.mulch = 5; g.seeds.corn = 5;
  R.till(g, 0, 0); assert(R.spreadCompost(g, 0, 1)); assert.equal(g.items.compost, 0);
  let t = 1 + R.COMPOST_SEC + 1; assert(layQ(g, 0, t)); t += R.MULCH_SEC + 1;
  assert(R.plant(g, 0, 'corn', t, 'summer', () => 0.05));
  const wk = g.plots[0].crop.wk; assert(wk > t + R.SPROUT_SEC);
  t = t + R.SPROUT_SEC + R.growSecOf('corn') + 1;
  assert(R.weedy(g.plots[0], t), '자라는 동안 잡초가 났다');
  // 잡초를 안 뽑으면 한 단계 낮음: 물 5번(상) → 중
  g.plots[0].crop.water = 5;
  const b = R.harvest(g, 0, t, () => 0.99); assert.equal(b.grade, 1); assert(b.weedDown);
  // 수확 뒤: 퇴비는 남아 5일 건너뛰고 멀칭도 그대로 유지
  assert.equal(R.phaseOf(g.plots[0], t + 10), 'mulched');
  const c0 = g.plots[0].compost;
  assert.equal(R.phaseOf(g.plots[0], c0 + R.COMPOST_KEEP_SEC - 1), 'mulched');
  assert.equal(R.phaseOf(g.plots[0], c0 + R.COMPOST_KEEP_SEC), 'cleared');
  // 뽑으면 그대로(상)
  assert.equal(layQ(g, 0, t + 20), false, '멀칭이 남아 있으면 다시 안 해도 된다'); assert(R.plant(g, 0, 'corn', t + 40, 'summer', () => 0.05));
  const t2 = t + 40 + R.SPROUT_SEC + R.growSecOf('corn') + 1;
  assert.equal(R.pullWeeds(g, 0, t2, 4), 'fail'); assert(R.weedy(g.plots[0], t2), '실패하면 잡초 그대로'); assert.equal(R.pullWeeds(g, 0, t2, 12), 'perfect'); assert(!R.weedy(g.plots[0], t2)); g.plots[0].crop.water = 5;
  assert.equal(R.harvest(g, 0, t2, () => 0.99).grade, 2);
  // 잡초가 나는 건 25% 확률, 적당히 뽑기는 절반 확률로 한 단계 하락
  { const h = R.newFarm(); h.seeds.corn = 3; h.items.compost = 2; h.items.mulch = 2;
    for (const i of [0, 1]) { R.till(h, i, 0); R.spreadCompost(h, i, 1); layQ(h, i, 1 + R.COMPOST_SEC + 1); }
    assert(R.plant(h, 0, 'corn', 1 + R.COMPOST_SEC + R.MULCH_SEC + 10, 'summer', () => 0.05)); assert(Number.isFinite(h.plots[0].crop.wk), '10% 안이면 잡초');
    assert(R.plant(h, 1, 'corn', 1 + R.COMPOST_SEC + R.MULCH_SEC + 10, 'summer', () => 0.15)); assert(!('wk' in h.plots[1].crop), '10% 밖이면 잡초 없음');
    const tt = 1 + R.COMPOST_SEC + R.MULCH_SEC + 10 + R.SPROUT_SEC + R.growSecOf('corn') + 1;
    assert.equal(R.pullWeeds(h, 0, tt, 5, () => 0.1), 'ok'); assert(h.plots[0].crop.wdn);
    h.plots[0].crop.water = 5; assert(R.harvest(h, 0, tt, () => 0.99).weedDown);
    assert(R.WEED_MISS > 0 && R.WEED_MISS < 1); assert.equal(R.weedResult(9), 'perfect'); assert.equal(R.weedResult(8), 'ok'); assert.equal(R.weedResult(5), 'ok'); assert.equal(R.weedResult(4), 'fail'); }
  // 일주일 동안 안 심으면 돌·풀이 다시 난다
  assert.equal(R.expire(g, t2 + R.WEED_SEC - 1), 0); assert.equal(R.expire(g, t2 + R.WEED_SEC), 1);
  assert.equal(R.phaseOf(g.plots[0], t2 + R.WEED_SEC), 'wild');
}
{
  const g = R.newFarm(); const w = { points: 1250 };
  assert.equal(R.buySprinkler(g, w, 100), 0); assert.equal(w.points, 750);
  assert(R.sprinklerOn(g, 0, 101) && R.sprinklerOn(g, 1, 101) && !R.sprinklerOn(g, 2, 101));
  g.items.compost = g.items.mulch = 1; g.seeds.corn = 1; R.till(g, 0, 100); R.spreadCompost(g, 0, 101);
  layQ(g, 0, 101 + R.COMPOST_SEC + 1); R.plant(g, 0, 'corn', 200, 'summer');
  assert.equal(R.water(g, 0, 210), false, '스프링쿨러가 있으면 직접 물을 못 준다');
  g.plots[0].crop.wk = Infinity;
  const b = R.harvest(g, 0, 200 + R.SPROUT_SEC + R.growSecOf('corn') + 1, () => 0.99); assert.equal(b.grade, 2);   // 자동 물 5번 → 상
  R.buySprinkler(g, w, 100); assert.equal(w.points, 250); assert.equal(R.buySprinkler(g, w, 100), -1, '포인트 부족');
  g.sprk = [1, 1, 1, 1, 1]; assert.equal(R.buySprinkler(g, { points: 9999 }, 5), -1, '최대 5개');
  R.expire(g, 1 + R.SPRK_SEC); assert.deepEqual(g.sprk, [null, null, null, null, null], '10일 뒤 사라짐');
  const h = R.newFarm(); R.buySprinkler(h, { points: 500 }, 5); const r = R.restore(JSON.parse(JSON.stringify(R.snapshot(h))), 99); assert.equal(r.sprk[0], 5);
}
// 썩었는지의 판단(단추·이름표)이 실제 수확 결과와 같다: 스프링쿨러 켜짐·꺼짐·익은 뒤 꺼짐
for (const water of [9, 10]) for (const [name, on, off] of [['꺼짐', false, false], ['켜짐', true, false], ['익은 뒤 꺼짐', true, true]]) {
  const g = R.newFarm(), ripe = 40 + R.SPROUT_SEC + R.growSecOf('potato'), end = ripe + 10; g.items.compost = g.items.mulch = 1; g.seeds.potato = 1;
  R.till(g, 0, 0); R.spreadCompost(g, 0, 0); layQ(g, 0, 20); plantQ(g, 0, 'potato', 40);
  for (let k = 0; k < water; k++) assert(R.water(g, 0, 41 + k));
  if (on) g.sprk[0] = end - R.SPRK_SEC;                // end 에 꺼진다
  const at = off ? end : end - 1, want = water === 10 && (!on || off);
  if (off) assert.equal(R.rotten(g, 0, end - 1), false, '꺼지기 전에는 썩지 않았다');
  assert.equal(R.rotten(g, 0, at), want, `물 ${water}번, ${name}`);
  assert.equal(R.harvest(g, 0, at, () => 0.99).rotten === true, want, `수확 결과도 같다: 물 ${water}번, ${name}`);
  assert.equal(R.rotten(g, 0, at), false, '빈 밭');
}
// ---- 멀칭 유지 · 동물 파손(멀칭 직후부터 10%) · 멀칭 고치기 · 3일 초기화 · 잡초 10% ----
{
  assert.equal(R.WEED_DAYS, 3); assert.equal(R.WEED_CHANCE, 0.1); assert.equal(R.WEED_TIME, 2); assert.equal(R.WEED_MISS, 0.35); assert.equal(R.MULCH_HIT_CHANCE, 0.1);
  const base = () => { const h = R.newFarm(); h.items.compost = 1; h.items.mulch = 2; h.seeds.corn = 3; R.till(h, 0, 0); R.spreadCompost(h, 0, 1); return h; };
  const L = 1 + R.COMPOST_SEC;   // 멀칭을 시작하는 때
  // 확률 밖이면 멀칭 그대로: 심고 수확해도 다시 심을 수 있다
  { const g = base(); R.layMulch(g, 0, L, () => 0.5); let t = L + R.MULCH_SEC;
    assert.equal(R.phaseOf(g.plots[0], t), 'mulched'); assert(R.plant(g, 0, 'corn', t, 'summer', () => 0.99));
    t += R.SPROUT_SEC + R.growSecOf('corn') + 1;
    assert.equal(R.harvest(g, 0, t, () => 0.5).pest, undefined);
    assert.equal(R.phaseOf(g.plots[0], t + 1), 'mulched'); assert(R.plant(g, 0, 'corn', t + 1, 'summer', () => 0.99)); }
  // 멀칭을 끝낸 직후부터 10% 확률로 동물이 망가뜨려 둔다: 두더지(0)·쥐(1/3)·고양이(2/3). 멀칭하는 10초 동안은 그대로 보인다
  for (const [r2, pest] of [[0, 'mole'], [0.34, 'rat'], [0.67, 'cat']]) {
    const h = base(); const seq = [0.05, r2]; let k = 0;
    R.layMulch(h, 0, L, () => seq[k++] ?? 0.5);
    assert.equal(h.plots[0].pest, pest); assert.equal(h.plots[0].pestAt, L + R.MULCH_SEC);
    assert.equal(R.phaseOf(h.plots[0], L + 1), 'mulching'); assert.equal(R.mulchBroken(h.plots[0], L + R.MULCH_SEC - 1), false);
    const t3 = L + R.MULCH_SEC;
    assert.equal(R.mulchBroken(h.plots[0], t3), true); assert.equal(R.phaseOf(h.plots[0], t3), 'composted', '망가진 멀칭은 고쳐야 한다');
    assert.equal(R.plant(h, 0, 'corn', t3, 'summer'), false, '망가진 멀칭에는 못 심는다');
    assert(R.layMulch(h, 0, t3 + 5, () => 0.5), '멀칭 고치기(비닐 1장)'); assert.equal(h.items.mulch, 0); assert.equal(h.plots[0].pest, undefined);
    assert.equal(R.layMulch(h, 0, t3 + 6, () => 0.5), false, '비닐이 없으면 못 고친다');
    assert.equal(R.phaseOf(h.plots[0], t3 + 5 + R.MULCH_SEC), 'mulched');
    const r = R.restore(R.snapshot(base()), 10); assert.equal(r.plots[0].pest, undefined);
  }
  // 수확한 직후에도 남은 멀칭이 10% 확률로 망가져 있다
  { const h = base(); R.layMulch(h, 0, L, () => 0.5); let t = L + R.MULCH_SEC; R.plant(h, 0, 'corn', t, 'summer', () => 0.99); t += R.SPROUT_SEC + R.growSecOf('corn') + 1;
    const seq = [0.05, 0.9]; let k = 0; const box = R.harvest(h, 0, t, () => seq[k++] ?? 0.5);   // 물 0번이라 품질은 확률 없음
    assert.equal(box.pest, 'cat'); assert.equal(R.phaseOf(h.plots[0], t), 'composted'); }
  { const h = R.newFarm(); Object.assign(h.plots[0], { pest: 'cat', pestAt: 77 }); const r = R.restore(R.snapshot(h), 10); assert.deepEqual([r.plots[0].pest, r.plots[0].pestAt], ['cat', 77], '파손 상태도 저장된다'); }
  // 3일 동안 심지 않으면 밭이 처음 상태로: 멀칭도 사라진다. 손대면(퇴비·멀칭) 3일을 다시 센다
  const e = R.newFarm(); e.items.compost = 1; e.items.mulch = 1;
  R.till(e, 0, 0); R.spreadCompost(e, 0, 100); R.layMulch(e, 0, 200, () => 0.5);
  assert.equal(R.expire(e, 200 + R.WEED_SEC - 1), 0); assert.equal(R.expire(e, 200 + R.WEED_SEC), 1);
  assert.equal(e.plots[0].mulch, null); assert.equal(R.phaseOf(e.plots[0], 200 + R.WEED_SEC), 'wild');
  assert.equal(R.newFarm().owned, 2, '새로 시작하면 밭 2개');
  // 확률이 대략 10%인지 (멀칭할 때)
  let hits = 0; for (let n = 0; n < 20000; n++) { const h = R.newFarm(); h.items.mulch = 1; Object.assign(h.plots[0], { tilled: true, t0: 0, compost: 0 }); R.layMulch(h, 0, R.COMPOST_SEC + 1); if (h.plots[0].pest) hits++; }
  assert(hits > 1700 && hits < 2300, `멀칭 파손 확률 ${hits / 200}%`);
}
console.log('weeds/sprinkler OK');
