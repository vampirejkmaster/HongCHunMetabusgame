// node tools/test-market.mjs : 5일장 규칙(서버 장부·시간표)과 클라이언트 정산 시험
import assert from 'node:assert/strict';
import * as MK from '../server/src/market.js';
import * as MR from '../src/market-rules.js';
MR.TEST.alwaysOpen = false;   // 시험은 실제 장 시간표로 확인해요 (src 의 시험용 항상 열림 스위치는 끈다)
import { CROPS } from '../src/farm-rules.js';
import { newFarm, takeItem, giveItem, warehouse, addItem } from '../src/farm-rules.js';
import { createMarket } from '../src/market.js';

// 서버와 클라이언트가 같은 값을 쓰는지
assert.deepEqual(MK.MARKET, MR.MARKET);
for (const k of ['PRICE_MIN', 'PRICE_MAX', 'QTY_MAX', 'MAX_MY_LISTINGS', 'MERCHANT_SEC', 'MERCHANT_LIMIT']) assert.deepEqual(MK[k], MR[k], k);
assert.deepEqual(MK.BASE_PRICE, MR.BASE_PRICE);
import { SPECIES } from '../src/fish-data.js';
for (const [id, s] of Object.entries(SPECIES)) if (id !== 'goldginseng') assert.equal(MR.BASE_PRICE[id], s.price, `${id} 물고기 시세`);
for (const id of Object.keys(CROPS)) assert.equal(MR.BASE_PRICE[id], CROPS[id].basePrice, `${id} 시세가 farm-rules 와 같아야 한다`);

// 시간표: 한국 시간 닷새마다 18:00부터 30분 (첫 장날 12/18)
const kst = (h, m) => Date.UTC(2026, 11, 18, h - 9, m);
const kstD = (d, h, m) => Date.UTC(2026, 11, d, h - 9, m);
assert.deepEqual(MR.marketClock(kst(18, 0)), { open: true, ms: 30 * 60000 });
assert.equal(MR.marketClock(kst(18, 29)).open, true);
assert.deepEqual(MR.marketClock(kst(18, 30)), { open: false, ms: 5 * 86400000 - 30 * 60000 });
assert.equal(MR.marketClock(kst(17, 59)).open, false);
assert.deepEqual(MR.marketClock(kst(17, 59)).ms, 60000);
for (const [d, o] of [[18, true], [19, false], [22, false], [23, true], [28, true], [29, false]]) assert.equal(MR.marketClock(kstD(d, 18, 5)).open, o, `12/${d} 18:05`);
assert.equal(MR.marketClock(kstD(23, 12, 0)).open, false, '장날 낮엔 닫힘');
assert.equal(MR.marketClock(kstD(33, 18, 5)).open, true, '1/2 장날');
assert.equal(MR.marketClock(kstD(17, 18, 5)).open, false, '첫 장날 전');
assert.deepEqual(MK.marketClock(kst(3, 5)), MR.marketClock(kst(3, 5)));
assert.deepEqual(MK.marketClock(kstD(23, 18, 10)), MR.marketClock(kstD(23, 18, 10)));

// 서버 장부 (Map 으로 만든 가짜 kv)
const fakeKv = () => { const m = new Map(); return { put: (k, v) => m.set(k, JSON.parse(JSON.stringify(v))), get: (k) => m.get(k), delete: (k) => m.delete(k),
  list: ({ prefix }) => [...m.entries()].filter(([k]) => k.startsWith(prefix)).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, JSON.parse(JSON.stringify(v))]) }; };
const T = kst(18, 1);
const lst = { t: 'mk-list', id: 'potato', nm: '감자', grade: 2, qty: 5, price: 12 };
{
  const kv = fakeKv();
  let r = MK.handle(kv, 'A', '가', { ...lst, rid: 'aaaa1111' }, kst(18, 30));
  assert.equal(r.res.ok, false, '장이 닫힌 시간엔 못 내놓음'); assert.match(r.res.msg, /닫혀/);
  r = MK.handle(kv, 'A', '가', { ...lst, rid: 'aaaa1112' }, T);
  assert.equal(r.res.ok, true);
  const again = MK.handle(kv, 'A', '가', { ...lst, rid: 'aaaa1112' }, T + 5000);
  assert.deepEqual(again.res, r.res); assert.equal(MK.listings(kv).length, 1, '같은 rid 는 한 번만 처리');
  for (const bad of [{ ...lst, price: 0 }, { ...lst, price: 100 }, { ...lst, qty: 0 }, { ...lst, qty: 1.5 }, { ...lst, grade: 4 }, { ...lst, id: 'A<b>' }, { ...lst, nm: '<script>' }, { ...lst, nm: undefined }]) {
    assert.equal(MK.handle(kv, 'A', '가', { ...bad, rid: 'bad' + Math.random().toString(36).slice(2, 8) }, T).res.ok, false, JSON.stringify(bad));
  }
  const lid = MK.listings(kv)[0].lid;
  assert.equal(MK.handle(kv, 'A', '가', { t: 'mk-buy', lid, n: 1, rid: 'aaaa2222' }, T).res.ok, false, '내 물건은 못 산다');
  assert.equal(MK.handle(kv, 'B', '나', { t: 'mk-buy', lid, n: 2, rid: 'bbbb2222' }, kst(18, 40)).res.ok, false, '닫힌 시간엔 못 산다');
  const b = MK.handle(kv, 'B', '나', { t: 'mk-buy', lid, n: 2, rid: 'bbbb2223' }, T);
  assert.deepEqual(b.res.got, { id: 'potato', grade: 2, qty: 2 }); assert.equal(b.res.cost, 24);
  assert.equal(b.mails[0].to, 'A'); assert.equal(b.mails[0].mail.pts, 24);
  assert.equal(MK.listings(kv)[0].qty, 3);
  const b2 = MK.handle(kv, 'B', '나', { t: 'mk-buy', lid, n: 9, rid: 'bbbb2224' }, T);   // 남은 3개만
  assert.equal(b2.res.got.qty, 3); assert.equal(b2.res.cost, 36); assert.equal(MK.listings(kv).length, 0);
  assert.equal(MK.handle(kv, 'B', '나', { t: 'mk-buy', lid, n: 1, rid: 'bbbb2225' }, T).res.ok, false, '이미 팔림');
  assert.equal(MK.mailOf(kv, 'A').length, 2);
  MK.ackMail(kv, 'A', MK.mailOf(kv, 'A').map((m) => m.id)); assert.equal(MK.mailOf(kv, 'A').length, 0);
  // 거두기: 주인만
  MK.handle(kv, 'A', '가', { ...lst, rid: 'aaaa3333' }, T);
  const l2 = MK.listings(kv)[0].lid;
  assert.equal(MK.handle(kv, 'B', '나', { t: 'mk-cancel', lid: l2, rid: 'bbbb3333' }, T).res.ok, false);
  assert.deepEqual(MK.handle(kv, 'A', '가', { t: 'mk-cancel', lid: l2, rid: 'aaaa3334' }, T).res.got, { id: 'potato', grade: 2, qty: 5 });
  // 한 사람이 내놓을 수 있는 칸 수
  for (let i = 0; i < 6; i++) MK.handle(kv, 'C', '다', { ...lst, rid: `cccc000${i}` }, T);
  assert.equal(MK.listings(kv).filter((l) => l.pid === 'C').length, MR.MAX_MY_LISTINGS);
}
// 가상 상인: 시세 이하만, 시간이 지난 뒤, 장이 열려 있을 때만
{
  const kv = fakeKv();
  MK.handle(kv, 'A', '가', { ...lst, price: 8, rid: 'aaaa0001' }, T);       // 감자 시세 8 → 사 감
  MK.handle(kv, 'A', '가', { ...lst, price: 9, rid: 'aaaa0002' }, T);       // 시세보다 비쌈
  assert.equal(MK.merchantSweep(kv, T + 30000).out.length, 0, '60초 전에는 안 사 감');
  assert(MK.nextDue(kv, T) > T + 59000 && MK.nextDue(kv, T) <= T + 120000);
  const r = MK.merchantSweep(kv, T + 130000);
  assert.equal(r.out.length, 1); assert.equal(r.out[0].mail.pts, 40);
  assert.equal(MK.listings(kv).length, 1, '비싼 것은 남는다');
  assert.equal(MK.merchantSweep(kv, kst(18, 45)).out.length, 0, '닫힌 시간엔 안 옴');
}

// ---- 클라이언트: 요청 보내기 전에 먼저 빼고, 결과로 정산한다 ----
{
  const farm = newFarm(); addItem(farm, 'potato', 2, 10);
  const api = { warehouse: () => warehouse(farm), takeItem: (...a) => takeItem(farm, ...a), giveItem: (...a) => giveItem(farm, ...a) };
  const wallet = { points: 50 }, sent = [], notes = []; let room = 'duchon';
  const realNow = Date.now; Date.now = () => T;
  const m = createMarket({ farm: api, wallet, send: (x) => { sent.push(x); return true; }, getRoom: () => room, notify: (x) => notes.push(x), onChange() {} });
  assert.equal(m.list('potato', 2, 4, 12).ok, true);
  assert.equal(warehouse(farm)[0].qty, 6, '내놓는 순간 창고에서 빠진다');
  assert.equal(m.pending.length, 1);
  const snap = JSON.parse(JSON.stringify(m.snapshot()));
  const op = m.pending[0];
  m.onMessage({ t: 'mk-res', rid: op.rid, ok: false, msg: '내놓을 수 없는 물건이에요' });
  assert.equal(warehouse(farm)[0].qty, 10, '거절되면 돌려받는다');
  // 새로고침: pending 이 저장돼 있다가 다시 접속하면 같은 rid 로 다시 보낸다
  const m2 = createMarket({ farm: api, wallet, send: (x) => { sent.push(x); return true; }, getRoom: () => room, notify: (x) => notes.push(x), onChange() {} });
  m2.restore(snap); sent.length = 0; m2.sync();
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(sent[0].rid, op.rid); assert.equal(sent[0].t, 'mk-list');
  // 사기: 포인트를 먼저 빼고, 일부만 샀으면 남은 돈을 돌려준다
  m2.onMessage({ t: 'mk-list', open: true, items: [{ lid: 'x1', seller: '이웃', mine: false, id: 'potato', grade: 1, qty: 3, price: 10 }], mail: [] });
  assert.equal(m2.buy('x1', 'all').ok, true); assert.equal(wallet.points, 20);
  const bop = m2.pending.find((o) => o.t === 'mk-buy');
  m2.onMessage({ t: 'mk-res', rid: bop.rid, ok: true, got: { id: 'potato', grade: 1, qty: 2 }, cost: 20 });
  assert.equal(wallet.points, 30); assert(warehouse(farm).some((e) => e.id === 'potato' && e.grade === 1 && e.qty === 2));
  m2.onMessage({ t: 'mk-res', rid: bop.rid, ok: true, got: { id: 'potato', grade: 1, qty: 2 }, cost: 20 });   // 같은 응답이 또 와도 두 번 받지 않는다
  assert.equal(wallet.points, 30);
  assert.equal(m2.buy('x1', 1).ok, true); m2.onMessage({ t: 'mk-res', rid: m2.pending.at(-1).rid, ok: false, msg: '이미 팔린 물건이에요' });
  assert.equal(wallet.points, 30, '못 사면 포인트 환불');
  // 우편: 같은 우편은 한 번만
  m2.onMessage({ t: 'mk-mail', mail: [{ id: 'm1', pts: 24, text: '팔렸어요' }] }); m2.onMessage({ t: 'mk-mail', mail: [{ id: 'm1', pts: 24, text: '팔렸어요' }] });
  assert.equal(wallet.points, 54);
  // 닫힌 시간·연결 안 됨
  room = 'hongcheon'; assert.equal(m2.list('potato', 2, 1, 10).ok, false);
  room = 'duchon'; Date.now = () => kst(18, 30); assert.equal(m2.list('potato', 2, 1, 10).ok, false); assert.equal(m2.buy('x1', 1).ok, false);
  Date.now = realNow;
}

// ---- 🏢 부동산: 밭 사고팔기 ----
import * as ER from '../src/estate-rules.js';
import * as FR from '../src/farm-rules.js';
for (const k of ['LAND_PRICE_MIN', 'LAND_PRICE_MAX', 'MAX_MY_LANDS']) assert.equal(MK[k], ER[k], k);
{
  const kv = fakeKv(), closed = kst(3, 0);               // 장이 닫힌 시간에도 부동산은 된다
  assert.equal(MK.marketClock(closed).open, false);
  let r = MK.handle(kv, 'A', '가', { t: 'mk-land-list', rid: 'land0001', price: 30, lv: 1, hv: 4 }, closed);
  assert.equal(r.res.ok, true);
  assert.equal(MK.handle(kv, 'A', '가', { t: 'mk-land-list', rid: 'land0002', price: 0, lv: 0, hv: 0 }, closed).res.ok, false, '가격 0 거절');
  assert.equal(MK.handle(kv, 'A', '가', { t: 'mk-land-list', rid: 'land0003', price: 5, lv: 3, hv: 0 }, closed).res.ok, false, '등급 범위 밖');
  for (let n = 4; n <= 6; n++) r = MK.handle(kv, 'A', '가', { t: 'mk-land-list', rid: 'land000' + n, price: 5, lv: 0, hv: 0 }, closed);
  assert.equal(r.res.ok, false, '한 사람이 3개까지'); assert.equal(MK.lands(kv).length, 3);
  const lid = MK.lands(kv).find((l) => l.price === 30).lid;
  assert.equal(MK.handle(kv, 'A', '가', { t: 'mk-land-buy', rid: 'land0010', lid }, closed).res.ok, false, '내 밭은 못 산다');
  r = MK.handle(kv, 'B', '나', { t: 'mk-land-buy', rid: 'land0011', lid }, closed);
  assert.deepEqual([r.res.ok, r.res.land, r.res.cost, r.mails[0].to, r.mails[0].mail.pts], [true, { lv: 1, hv: 4 }, 30, 'A', 30]);
  assert.equal(MK.handle(kv, 'B', '나', { t: 'mk-land-buy', rid: 'land0011', lid }, closed).res.cost, 30, '같은 rid 는 처음 결과를 그대로');
  assert.equal(MK.handle(kv, 'C', '다', { t: 'mk-land-buy', rid: 'land0012', lid }, closed).res.ok, false, '이미 팔렸다');
  const l2 = MK.lands(kv)[0].lid;
  assert.equal(MK.handle(kv, 'B', '나', { t: 'mk-land-cancel', rid: 'land0013', lid: l2 }, closed).res.ok, false, '남의 밭은 못 거둔다');
  assert.equal(MK.handle(kv, 'A', '가', { t: 'mk-land-cancel', rid: 'land0014', lid: l2 }, closed).res.ok, true);
}
{
  // 규칙: 밭 사기 · 내놓기 · 받기
  const f = FR.newFarm(), w = { points: 25 }, t0 = 1000;
  assert.equal(FR.buyPlots(f, 3, w), false, '25P 로 3개(30P)는 못 산다');
  assert.equal(FR.buyPlots(f, 2, w), true); assert.deepEqual([f.owned, w.points], [3, 5]);
  assert.equal(FR.buyPlots(f, 8, { points: 999 }), false, '최대 10개');
  f.plots[1].lv = 1; f.plots[1].hv = 3;
  FR.till(f, 2, t0); f.plots[2].compost = t0 - 100; f.plots[2].mulch = t0 - 100; f.plots[2].crop = { id: 'corn', t0, water: 0, off: false };
  assert.equal(FR.canSellPlot(f, 2, t0 + 5), false, '심어 둔 밭은 못 내놓는다');
  assert.deepEqual(FR.takePlot(f, 1, t0), { lv: 1, hv: 3 }); assert.equal(f.owned, 2); assert.equal(f.plots.length, 10);
  assert.equal(f.plots[1].crop.id, 'corn', '뒤 밭이 한 칸 당겨진다');
  assert.equal(FR.givePlot(f, { lv: 2, hv: 9 }), true); assert.deepEqual([f.owned, f.plots[2].lv, f.plots[2].hv], [3, 2, 9]);
  const one = FR.newFarm(); assert.equal(FR.canSellPlot(one, 0, t0), false, '마지막 하나는 못 내놓는다');
  const full = FR.newFarm(); full.owned = 10; assert.equal(FR.givePlot(full, {}), false);
}
{
  // 클라이언트: 내놓는 순간 밭이 빠지고, 거절되면 돌려받는다 / 살 때 포인트가 먼저 빠지고 못 사면 환불
  const f = FR.newFarm(); f.owned = 3;
  const api = { get owned() { return f.owned; }, takePlot: (i) => FR.takePlot(f, i, 0), givePlot: (l) => FR.givePlot(f, l), warehouse: () => [], takeItem() {}, giveItem() {} };
  const wallet = { points: 40 }, sent = [], notes = []; let room = 'duchon';
  const m = createMarket({ farm: api, wallet, send: (x) => { sent.push(x); return true; }, getRoom: () => room, notify: (x) => notes.push(x), onChange() {} });
  assert.equal(m.landList(1, 10).ok, true); assert.equal(f.owned, 2, '내놓는 순간 밭이 빠진다');
  const op = m.pending[0]; assert.deepEqual([op.t, op.price], ['mk-land-list', 10]);
  m.onMessage({ t: 'mk-res', rid: op.rid, ok: false, msg: '내놓을 수 없는 밭이에요' });
  assert.equal(f.owned, 3, '거절되면 돌려받는다');
  m.onMessage({ t: 'mk-list', open: false, ms: 1, items: [], lands: [{ lid: 'x1', seller: '가', mine: false, price: 30, lv: 2, hv: 5 }], mail: [] });
  assert.equal(m.landBuy('x1').ok, true); assert.equal(wallet.points, 10, '사는 순간 포인트가 빠진다');
  m.onMessage({ t: 'mk-res', rid: m.pending.at(-1).rid, ok: false, msg: '이미 팔린 밭이에요' });
  assert.equal(wallet.points, 40, '못 사면 환불');
  assert.equal(m.landBuy('x1').ok, true);
  m.onMessage({ t: 'mk-res', rid: m.pending.at(-1).rid, ok: true, land: { lv: 2, hv: 5 }, cost: 30 });
  assert.deepEqual([f.owned, f.plots[3].lv, f.plots[3].hv, wallet.points], [4, 2, 5, 10], '산 밭은 등급 그대로 받는다');
  assert.equal(m.landBuy('x1').ok, false, '이미 목록에서 사라진 밭');
  room = 'hongcheon'; assert.equal(m.landList(1, 10).ok, false, '서버에 연결 안 되면 못 내놓는다');
}
console.log('market OK');
