// node tools/test-market.mjs : 5일장 규칙(서버 장부·시간표)과 클라이언트 정산 시험
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHANNEL_MAX } from '../server/src/channels.js';
import * as MK from '../server/src/market.js';
import * as MR from '../src/market-rules.js';
import { CROPS } from '../src/farm-rules.js';
import * as G from '../src/growth-rules.js';
import { newFarm, takeItem, giveItem, warehouse, addItem } from '../src/farm-rules.js';
import { createMarket } from '../src/market.js';

// 서버와 클라이언트가 같은 값을 쓰는지
assert.deepEqual(MK.MARKET, MR.MARKET);
for (const k of ['STALL_MAX', 'STALL_PRICE', 'GENERAL_RATE', 'FAIR_RATE', 'GENERAL_SLOW', 'MAX_COMPLAINTS', 'COMPLAINT_LEN', 'PRICE_MIN', 'PRICE_MAX', 'QTY_MAX', 'MAX_MY_LISTINGS', 'MERCHANT_SEC', 'MERCHANT_LIMIT', 'GRADE_RATE', 'CROP_IDS', 'BULK_FULL', 'BULK_MID']) assert.deepEqual(MK[k], MR[k], k);
assert.deepEqual(MK.BASE_PRICE, MR.BASE_PRICE);
import { SPECIES } from '../src/fish-data.js';
for (const [id, s] of Object.entries(SPECIES)) if (id !== 'goldginseng') assert.equal(MR.BASE_PRICE[id], s.price, `${id} 물고기 시세`);
for (const id of Object.keys(CROPS)) assert.equal(MR.BASE_PRICE[id], CROPS[id].basePrice, `${id} 시세가 farm-rules 와 같아야 한다`);

assert.deepEqual(MR.CROP_IDS, Object.keys(CROPS), '품질 값이 붙는 작물 목록');
for (const id of [...Object.keys(MR.BASE_PRICE), 'zzz']) for (const grade of [-1, 0, 1, 2, 3]) for (const venue of ['fair', 'general']) assert.equal(MK.limitOf({ crop: id, grade, venue }), MR.merchantPrice(id, grade, venue), `${id} ${grade} ${venue} 상인 값`);
assert.deepEqual([-1, 0, 1, 2, 3].map((g) => MR.merchantPrice('corn', g, 'general')), [10, 9, 10, 11, 13], '하 0.9 · 중 1 · 상 1.1 · 최상 1.25배');
for (const id of [...MR.CROP_IDS, 'sogari']) for (const g of [-1, 0, 1, 2, 3]) assert.deepEqual([MK.isLow(id, g), MR.isLow(id, g)], [g === 0 && id !== 'sogari', g === 0 && id !== 'sogari'], '하 품질 작물만 막는다');
assert.deepEqual([0, 3].map((g) => MR.merchantPrice('sogari', g, 'general')), [40, 40], '물고기는 품질을 안 따진다');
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
const lst = { t: 'mk-list', venue: 'fair', id: 'potato', nm: '감자', grade: 1, qty: 5, price: 12 };
{
  const kv = fakeKv();
  let r = MK.handle(kv, 'A', '가', { ...lst, rid: 'aaaa1111' }, kst(18, 30));
  assert.equal(r.res.ok, false, '5일장이 닫힌 시간엔 5일장에 못 내놓음'); assert.match(r.res.msg, /닫혀/);
  r = MK.handle(kv, 'A', '가', { ...lst, rid: 'aaaa1113' }, T);
  assert.equal(r.res.ok, false, '좌판을 신청하지 않으면 5일장에 못 내놓음'); assert.match(r.res.msg, /신청/);
  r = MK.handle(kv, 'A', '가', { ...lst, venue: 'general', rid: 'aaaa1114' }, kst(18, 30));
  assert.equal(r.res.ok, true, '일반 시장은 5일장이 닫혀도·신청 없이도 내놓을 수 있다');
  kv.delete(`mk:${MK.listings(kv)[0].lid}`);
  assert.equal(MK.handle(kv, 'A', '가', { t: 'mk-stall-rent', slot: 1, rid: 'renta001' }, T).res.ok, true);
  assert.equal(MK.handle(kv, 'B', '나', { t: 'mk-stall-rent', slot: 2, rid: 'rentb001' }, T).res.ok, true);
  r = MK.handle(kv, 'A', '가', { ...lst, rid: 'aaaa1112' }, T);
  assert.equal(r.res.ok, true);
  const again = MK.handle(kv, 'A', '가', { ...lst, rid: 'aaaa1112' }, T + 5000);
  assert.deepEqual(again.res, r.res); assert.equal(MK.listings(kv).length, 1, '같은 rid 는 한 번만 처리');
  for (const bad of [{ ...lst, price: 0 }, { ...lst, price: 100 }, { ...lst, qty: 0 }, { ...lst, qty: 1.5 }, { ...lst, grade: 4 }, { ...lst, id: 'A<b>' }, { ...lst, nm: '<script>' }, { ...lst, nm: undefined }]) {
    assert.equal(MK.handle(kv, 'A', '가', { ...bad, rid: 'bad' + Math.random().toString(36).slice(2, 8) }, T).res.ok, false, JSON.stringify(bad));
  }
  const lid = MK.listings(kv)[0].lid;
  assert.equal(MK.handle(kv, 'A', '가', { t: 'mk-buy', lid, n: 1, rid: 'aaaa2222' }, T).res.ok, false, '내 물건은 못 산다');
  assert.equal(MK.handle(kv, 'B', '나', { t: 'mk-buy', lid, n: 2, rid: 'bbbb2222' }, kst(18, 40)).res.ok, false, '5일장이 닫힌 시간엔 5일장 물건을 못 산다');
  const b = MK.handle(kv, 'B', '나', { t: 'mk-buy', lid, n: 2, rid: 'bbbb2223' }, T);
  assert.deepEqual(b.res.got, { id: 'potato', grade: 1, qty: 2 }); assert.equal(b.res.cost, 24);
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
  assert.deepEqual(MK.handle(kv, 'A', '가', { t: 'mk-cancel', lid: l2, rid: 'aaaa3334' }, T).res.got, { id: 'potato', grade: 1, qty: 5 });
  // 한 사람이 내놓을 수 있는 칸 수
  MK.handle(kv, 'C', '다', { t: 'mk-stall-rent', slot: 3, rid: 'rentc001' }, T);
  for (let i = 0; i < 6; i++) MK.handle(kv, 'C', '다', { ...lst, rid: `cccc000${i}` }, T);
  assert.equal(MK.listings(kv).filter((l) => l.pid === 'C').length, MR.MAX_MY_LISTINGS);
}
// 가상 상인: 시세 이하만, 시간이 지난 뒤, 장이 열려 있을 때만
{
  const kv = fakeKv();
  MK.handle(kv, 'A', '가', { t: 'mk-stall-rent', slot: 1, rid: 'renta001' }, T);
  MK.handle(kv, 'A', '가', { ...lst, price: 10, rid: 'aaaa0001' }, T);      // 감자 시세 10 → 사 감
  MK.handle(kv, 'A', '가', { ...lst, price: 14, rid: 'aaaa0002' }, T);      // 5일장 한도(10×1.25=12.5 → 13)보다 비쌈
  MK.handle(kv, 'A', '가', { ...lst, price: 13, rid: 'aaaa0005' }, T);      // 시세보다 비싸도 5일장에선 팔림
  assert.equal(MK.merchantSweep(kv, T + 30000).out.length, 0, '60초 전에는 안 사 감');
  assert(MK.nextDue(kv, T) > T + 59000 && MK.nextDue(kv, T) <= T + 120000);
  const r = MK.merchantSweep(kv, T + 130000);
  assert.equal(r.out.length, 2, '5일장은 시세보다 비싼 값(13P)도 사 간다'); assert.deepEqual(r.out.map((o) => o.mail.pts).sort(), [50, 65]);
  assert.equal(MK.listings(kv).length, 1, '한도(13P)보다 비싼 것은 남는다');
  assert.equal(MK.merchantSweep(kv, kst(18, 45)).out.length, 0, '5일장이 닫힌 시간엔 5일장 물건을 안 사 감');
  // 일반 시장: 시세(감자 10) 이하만, 5일장보다 2배 느리게, 장이 닫힌 시간에도
  MK.handle(kv, 'A', '가', { ...lst, venue: 'general', price: 10, rid: 'aaaa0003' }, kst(3, 0));
  MK.handle(kv, 'A', '가', { ...lst, venue: 'general', price: 11, rid: 'aaaa0004' }, kst(3, 0));
  assert.equal(MK.merchantSweep(kv, kst(3, 0) + 100000).out.length, 0, '일반 시장은 5일장(최대 120초)보다 느려 120초 전엔 안 사 감');
  const g = MK.merchantSweep(kv, kst(3, 0) + 250000);
  assert.equal(g.out.length, 1, '일반 시장은 시세 이하만 사 감'); assert.equal(g.out[0].mail.pts, 50);
}
// 많이 팔면 값 내리기: 일반 시장 상인만, 사람별·작물별·하루(한국 시간)
for (const q of [1, 50, 99]) for (const s of [0, 60, 100, 150, 199, 200, 500]) assert.equal(MK.bulkPay(10, q, s), MR.bulkPay(10, q, s));
assert.deepEqual([[99, 0], [20, 90], [20, 190], [99, 150], [10, 300]].map(([q, s]) => MR.bulkPay(10, q, s)), [990, 170, 120, 595, 50]);
{
  const kv = fakeKv(), noon = kst(12, 0); let n = 0;
  const sell = (pid, id, qty, at, venue = 'general') => { MK.handle(kv, pid, '가', { t: 'mk-list', id, nm: '작물', grade: 1, qty, price: 10, venue, rid: 'bulk' + String(n++).padStart(4, '0') }, at); return MK.merchantSweep(kv, at + 250000).out.reduce((s, o) => s + o.mail.pts, 0); };
  assert.equal(sell('A', 'corn', 90, noon), 900); assert.equal(sell('A', 'corn', 20, noon), 170, '100개를 넘긴 10개는 0.7배');
  assert.deepEqual(MK.soldToday(kv, 'A', noon), { corn: 110 });
  assert.equal(sell('A', 'potato', 20, noon), 200, '작물마다 따로'); assert.equal(sell('B', 'corn', 20, noon), 200, '사람마다 따로');
  assert.equal(sell('A', 'corn', 99, noon), 675, '90개 0.7배 + 9개 0.5배');
  for (let k = 0; k < 3; k++) assert.equal(sell('A', 'megi', 90, noon), 900, '물고기는 안 센다');
  assert.equal(sell('A', 'corn', 10, kst(23, 50)), 50); assert.equal(sell('A', 'corn', 10, kst(23, 58)), 100, '자정을 넘겨 팔리면 다음 날 몫');
  MK.handle(kv, 'A', '가', { t: 'mk-list', id: 'garlic', nm: '마늘', grade: 1, qty: 50, price: 10, venue: 'general', rid: 'bulkbuy1' }, noon);
  MK.handle(kv, 'B', '나', { t: 'mk-buy', lid: MK.listings(kv)[0].lid, n: 50, rid: 'bulkbuy2' }, noon); assert.equal(MK.soldToday(kv, 'A', noon).garlic, undefined, '이웃이 사면 안 센다');
  MK.handle(kv, 'A', '가', { t: 'mk-stall-rent', slot: 1, rid: 'bulkrent' }, T); assert.equal(sell('A', 'corn', 99, T, 'fair'), 990, '5일장은 안 센다');
  MK.purge(kv, kstD(19, 10, 0)); assert.deepEqual(MK.soldToday(kv, 'A', noon), {}, '지난 날 기록은 지운다'); assert.equal(MK.soldToday(kv, 'A', kstD(19, 10, 0)).corn, 10);
}
// ---- 🪧 군청 좌판 대여·📮 민원 ----
{
  const kv = fakeKv(), t = kst(12, 0), round = MK.fairRound(t);
  assert.equal(MK.fairRound(kst(18, 1)), 0, '첫 장날 장이 선 동안은 0회차'); assert.equal(MK.fairRound(kstD(19, 10, 0)), 1, '장이 끝나면 다음 회차'); assert.equal(MK.fairRound(kstD(23, 18, 5)), 1);
  assert.equal(MR.fairRound(kst(18, 1)), MK.fairRound(kst(18, 1))); assert.equal(MR.fairRound(kstD(23, 12, 0)), MK.fairRound(kstD(23, 12, 0)));
  assert.equal(round, 0);
  const rent = (pid, slot, rid, now = t) => MK.handle(kv, pid, '이' + pid, { t: 'mk-stall-rent', slot, rid }, now).res;
  assert.equal(rent('P0', 1, 'rent0001').ok, true);
  assert.equal(rent('P0', 2, 'rent0002').ok, false, '한 사람이 한 자리만'); assert.match(rent('P0', 2, 'rent0003').msg, /이미/);
  assert.equal(rent('P1', 1, 'rent0004').ok, false, '이미 찬 자리'); assert.equal(rent('P1', 0, 'rent0005').ok, false); assert.equal(rent('P1', 11, 'rent0006').ok, false);
  for (let i = 1; i < MR.STALL_MAX; i++) assert.equal(rent('Q' + i, i + 1, 'rentq0' + String(i).padStart(2, '0')).ok, true, `${i + 1}번 자리`);
  assert.equal(MK.rentals(kv, 0).length, MR.STALL_MAX);
  const full = rent('Z', 5, 'rentz001'); assert.equal(full.ok, false); assert.match(full.msg, /더 이상 신청받을 수 없습니다/);
  assert.equal(MK.rentals(kv, 0)[0].pid, 'P0', '접수 순서');
  assert.equal(MK.handle(kv, 'P0', '가', { t: 'mk-stall-rent', slot: 1, rid: 'rent0001' }, t).res.ok, true, '같은 rid 는 처음 결과를 그대로');
  // 다음 회차는 새로 신청할 수 있다
  const later = kstD(19, 10, 0);
  assert.equal(rent('Z', 5, 'rentz002', later).ok, true); assert.equal(MK.rentals(kv, 1).length, 1);
  // 민원
  const c = (pid, text, rid) => MK.handle(kv, pid, '가', { t: 'mk-complaint', text, rid }, t).res;
  assert.equal(c('P0', '가로등이 꺼졌어요', 'cv000001').ok, true); assert.equal(MK.complaintsOf(kv, 'P0')[0].text, '가로등이 꺼졌어요');
  assert.equal(c('P0', '   ', 'cv000002').ok, false); assert.equal(c('P0', 'ㅁ'.repeat(MR.COMPLAINT_LEN + 1), 'cv000003').ok, false); assert.equal(c('P0', 12, 'cv000004').ok, false);
  assert.equal(MK.complaintsOf(kv, 'P1').length, 0, '내 민원만 보인다');
  for (let i = 0; i < 25; i++) c('P0', '또 ' + i, 'cvx0000' + i);
  assert.equal(MK.complaintsOf(kv, 'P0').length, MR.MAX_COMPLAINTS);
}

// ---- 클라이언트: 요청 보내기 전에 먼저 빼고, 결과로 정산한다 ----
{
  const farm = newFarm(); addItem(farm, 'potato', 2, 10);
  const api = { warehouse: () => warehouse(farm), takeItem: (...a) => takeItem(farm, ...a), giveItem: (...a) => giveItem(farm, ...a) };
  const wallet = { points: 50 }, sent = [], notes = []; let room = 'market';
  const realNow = Date.now; Date.now = () => T;
  const m = createMarket({ farm: api, wallet, send: (x) => { sent.push(x); return true; }, getRoom: () => room, notify: (x) => notes.push(x), onChange() {} });
  m.setVenue('general');   // 일반 시장: 5일장 시간·좌판 신청과 상관없이 늘 거래
  assert.equal(m.list('potato', 2, 4, 12).ok, true);
  assert.equal(warehouse(farm)[0].qty, 6, '내놓는 순간 창고에서 빠진다');
  assert.equal(m.pending.length, 1);
  const snap = JSON.parse(JSON.stringify(m.snapshot()));
  const op = m.pending[0];
  m.onMessage({ t: 'mk-res', rid: op.rid, ok: false, msg: '내놓을 수 없는 물건이에요' });
  assert.equal(warehouse(farm)[0].qty, 10, '거절되면 돌려받는다');
  // 새로고침: pending 이 저장돼 있다가 다시 접속하면 같은 rid 로 다시 보낸다
  let sales = 0;
  const m2 = createMarket({ farm: api, wallet, send: (x) => { sent.push(x); return true; }, getRoom: () => room, notify: (x) => notes.push(x), onSold: () => { sales++; }, onChange() {} });
  m2.setVenue('general');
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
  m2.onMessage({ t: 'mk-mail', mail: [{ id: 'm1', pts: 24, text: '팔렸어요' }] }); m2.onMessage({ t: 'mk-mail', mail: [{ id: 'm1', pts: 24, text: '팔렸어요' }] }); assert.equal(sales, 1, '같은 우편은 한 번만 판매로 센다');
  assert.equal(wallet.points, 54);
  // 닫힌 시간·연결 안 됨
  room = 'hongcheon'; assert.equal(m2.list('potato', 2, 1, 10).ok, false);
  room = 'market'; Date.now = () => kst(18, 30); assert.equal(m2.clock().open, true, '일반 시장은 늘 열림'); assert.equal(m2.fairClock().open, false, '5일장 마당은 닫힘'); assert.equal(m2.list('potato', 2, 1, 10).ok, true);
  Date.now = realNow;
}

// ---- 🏢 부동산: 밭 사고팔기 ----
import * as ER from '../src/estate-rules.js';
import * as FR from '../src/farm-rules.js';
for (const k of ['LAND_PRICE_MIN', 'LAND_PRICE_MAX', 'MAX_MY_LANDS']) assert.equal(MK[k], ER[k], k);
assert.equal(MK.LAND_UNIT, FR.LAND_UNIT);
for (let lv = 0; lv < 4; lv++) for (let hv = 0; hv < 45; hv++) assert.equal(MK.landHv(lv, hv), FR.landHv(lv, hv));
{
  const kv = fakeKv(), closed = kst(3, 0);               // 장이 닫힌 시간에도 부동산은 된다
  assert.equal(MK.marketClock(closed).open, false);
  let r = MK.handle(kv, 'A', '가', { t: 'mk-land-list', rid: 'land0001', price: 30, lv: 1, hv: 4 }, closed);
  assert.equal(r.res.ok, true);
  assert.equal(MK.handle(kv, 'A', '가', { t: 'mk-land-list', rid: 'land0002', price: 0, lv: 0, hv: 0 }, closed).res.ok, false, '가격 0 거절');
  assert.equal(MK.handle(kv, 'A', '가', { t: 'mk-land-list', rid: 'land0003', price: 5, lv: 4, hv: 0 }, closed).res.ok, false, "등급 범위 밖");
  for (let n = 4; n <= 6; n++) r = MK.handle(kv, 'A', '가', { t: 'mk-land-list', rid: 'land000' + n, price: 5, lv: 0, hv: 0 }, closed);
  assert.equal(r.res.ok, false, '한 사람이 3개까지'); assert.equal(MK.lands(kv).length, 3);
  const lid = MK.lands(kv).find((l) => l.price === 30).lid;
  assert.equal(MK.handle(kv, 'A', '가', { t: 'mk-land-buy', rid: 'land0010', lid }, closed).res.ok, false, '내 밭은 못 산다');
  r = MK.handle(kv, 'B', '나', { t: 'mk-land-buy', rid: 'land0011', lid }, closed);
  assert.deepEqual([r.res.ok, r.res.land, r.res.cost, r.mails[0].to, r.mails[0].mail.pts], [true, { lv: 1, hv: 2 }, 30, 'A', 30], '옛 점수(u 없음)는 새 횟수로 바뀐다');
  { const k2 = fakeKv(); k2.put('ld:old', { pid: 'A', seller: '가', price: 5, lv: 2, hv: 30, at: 1 }); assert.equal(MK.lands(k2)[0].hv, 10, '이미 올라와 있던 옛 밭');
    MK.handle(k2, 'A', '가', { t: 'mk-land-list', rid: 'landnew1', price: 6, lv: 2, hv: 12, u: 2 }, closed); assert.equal(MK.lands(k2).find((l) => l.price === 6).hv, 12, '새 횟수는 그대로'); }
  assert.equal(MK.handle(kv, 'B', '나', { t: 'mk-land-buy', rid: 'land0011', lid }, closed).res.cost, 30, '같은 rid 는 처음 결과를 그대로');
  assert.equal(MK.handle(kv, 'C', '다', { t: 'mk-land-buy', rid: 'land0012', lid }, closed).res.ok, false, '이미 팔렸다');
  const l2 = MK.lands(kv)[0].lid;
  assert.equal(MK.handle(kv, 'B', '나', { t: 'mk-land-cancel', rid: 'land0013', lid: l2 }, closed).res.ok, false, '남의 밭은 못 거둔다');
  assert.equal(MK.handle(kv, 'A', '가', { t: 'mk-land-cancel', rid: 'land0014', lid: l2 }, closed).res.ok, true);
}
{
  // 나중에 생긴 작물: 옛 화면(v 없음)이 사면 거절해 값을 돌려받게 한다. 새 화면은 산다
  const kv = fakeKv(), at = kst(3, 0); MK.handle(kv, 'A', '가', { t: 'mk-list', venue: 'general', rid: 'late0001', id: 'spinach', nm: '시금치', grade: 1, qty: 2, price: 11 }, at); const { lid } = MK.listings(kv)[0];
  assert.match(MK.handle(kv, 'B', '나', { t: 'mk-buy', rid: 'late0002', lid, n: 1 }, at).res.msg, /새로고침/); assert.equal(MK.listings(kv)[0].qty, 2);
  assert.equal(MK.handle(kv, 'B', '나', { t: 'mk-buy', rid: 'late0003', lid, n: 1, v: 2 }, at).res.got.id, 'spinach');
  assert.equal(MK.handle(kv, 'A', '가', { t: 'mk-land-list', rid: 'late0004', price: 9999, lv: 0, hv: 0 }, at).res.ok, true); assert.equal(MK.handle(kv, 'A', '가', { t: 'mk-land-list', rid: 'late0005', price: 10000, lv: 0, hv: 0 }, at).res.ok, false);
}
{
  // 규칙: 밭 사기 · 내놓기 · 받기
  const f = FR.newFarm(), w = { points: 205 }, t0 = 1000;
  f.owned = 1; const buy = (g, n, wallet, out) => FR.buyPlots(g, n, wallet, out, 100, 100);   // 밭 1개에서 시작하는 경우(기존 사용자)로 규칙을 본다
  assert.equal(buy(f, 3, w), false, '205P 로 3개(100+100+800P)는 못 산다');
  assert.equal(buy(f, 2, w), true); assert.deepEqual([f.owned, w.points], [3, 5]);
  assert.equal(buy(f, 8, { points: 99999 }), false, '최대 10개');
  assert.deepEqual([3, 4, 9, 10].map(FR.plotPrice), [100, 800, 8000, 10000]); assert.equal(FR.plotsCost(2, 8), 32900, '3~10번째를 한 번에 사도 하나씩 산 값과 같다');
  { const g = FR.newFarm(), w2 = { points: 7000 }; g.owned = 4; assert.equal(buy(g, 1, w2, 3), true); assert.equal(w2.points, 1000, '내놓은 밭 3개를 함께 세어 8번째 값 6,000P'); assert.equal(buy(g, 3, { points: 99999 }, 3), false, '내놓은 밭까지 합쳐 10개를 못 넘는다'); assert.equal(buy(g, 2, { points: 99999 }, 3), true); }
  f.plots[1].lv = 1; f.plots[1].hv = 3;
  FR.till(f, 2, t0); f.plots[2].compost = t0 - 100; f.plots[2].mulch = t0 - 100; f.plots[2].crop = { id: 'corn', t0, water: 0, off: false };
  assert.equal(FR.canSellPlot(f, 2, t0 + 5), false, '심어 둔 밭은 못 내놓는다');
  assert.deepEqual(FR.takePlot(f, 1, t0), { lv: 1, hv: 3 }); assert.equal(f.owned, 2); assert.equal(f.plots.length, 10);
  assert.equal(f.plots[1].crop.id, 'corn', '뒤 밭이 한 칸 당겨진다');
  assert.equal(FR.givePlot(f, { lv: 2, hv: 6 }), true); assert.deepEqual([f.owned, f.plots[2].lv, f.plots[2].hv], [3, 2, 6]);
  const one = FR.newFarm(); one.owned = 1; assert.equal(FR.canSellPlot(one, 0, t0), false, '마지막 하나는 못 내놓는다');
  const full = FR.newFarm(); full.owned = 10; assert.equal(FR.givePlot(full, {}), false);
}
{
  // 클라이언트: 내놓는 순간 밭이 빠지고, 거절되면 돌려받는다 / 살 때 포인트가 먼저 빠지고 못 사면 환불
  const f = FR.newFarm(); f.owned = 3;
  let pct = 19; const api = { charmPct: 0, get pct() { return pct; }, get owned() { return f.owned; }, takePlot: (i) => FR.takePlot(f, i, 0), givePlot: (l) => FR.givePlot(f, l), warehouse: () => [], takeItem() {}, giveItem() {} };
  const wallet = { points: 40 }, sent = [], notes = []; let room = 'market';
  const m = createMarket({ farm: api, wallet, send: (x) => { sent.push(x); return true; }, getRoom: () => room, notify: (x) => notes.push(x), onChange() {} });
  assert.equal(m.landList(1, 10).ok, true); assert.equal(f.owned, 2, '내놓는 순간 밭이 빠진다');
  const op = m.pending[0]; assert.deepEqual([op.t, op.price, op.u], ['mk-land-list', 10, 2]);
  { const m3 = createMarket({ farm: api, wallet, send: () => true, getRoom: () => room, notify() {}, onChange() {} }); m3.restore({ pending: [{ rid: 'oldland1', t: 'mk-land-list', price: 5, lv: 1, hv: 20 }], seen: [] }); assert.deepEqual([m3.pending[0].hv, m3.pending[0].u], [10, 2], '옛 점수로 저장된 요청'); }
  m.onMessage({ t: 'mk-res', rid: op.rid, ok: false, msg: '내놓을 수 없는 밭이에요' });
  assert.equal(f.owned, 3, '거절되면 돌려받는다');
  m.onMessage({ t: 'mk-list', open: false, ms: 1, items: [], lands: [{ lid: 'x1', seller: '가', mine: false, price: 30, lv: 2, hv: 5 }], mail: [] });
  assert.match(m.landBuy('x1').msg, /농사 20% 필요 \(지금 19%\)/, '4번째 밭은 농사 20%부터'); assert.equal(wallet.points, 40); pct = 20;
  assert.equal(m.landBuy('x1').ok, true); assert.equal(wallet.points, 10, '사는 순간 포인트가 빠진다');
  m.onMessage({ t: 'mk-res', rid: m.pending.at(-1).rid, ok: false, msg: '이미 팔린 밭이에요' });
  assert.equal(wallet.points, 40, '못 사면 환불');
  assert.equal(m.landBuy('x1').ok, true);
  m.onMessage({ t: 'mk-res', rid: m.pending.at(-1).rid, ok: true, land: { lv: 2, hv: 5 }, cost: 30 });
  assert.deepEqual([f.owned, f.plots[3].lv, f.plots[3].hv, wallet.points], [4, 2, 5, 10], '산 밭은 등급 그대로 받는다');
  assert.equal(m.landBuy('x1').ok, false, '이미 목록에서 사라진 밭');
  pct = 0; m.onMessage({ t: 'mk-list', open: false, ms: 1, items: [], lands: [{ lid: 'mine1', mine: true, price: 30, lv: 0, hv: 0 }], mail: [] }); assert.equal(m.landCancel('mine1').ok, true, '내놓은 밭을 거두는 데는 조건이 없다');
  m.onMessage({ t: 'mk-res', rid: m.pending.at(-1).rid, ok: true, land: { lv: 0, hv: 0 } }); assert.equal(f.owned, 5);
  room = 'hongcheon'; assert.equal(m.landList(1, 10).ok, false, '서버에 연결 안 되면 못 내놓는다');
}
console.log('market OK');

// ---- 클라이언트: 5일장 좌판 신청·민원·5일장은 신청해야 팔기 ----
{
  const farm = newFarm(); addItem(farm, 'potato', 2, 10);
  const api = { warehouse: () => warehouse(farm), takeItem: (...a) => takeItem(farm, ...a), giveItem: (...a) => giveItem(farm, ...a) };
  const wallet = { points: 12000 }, sent = [], notes = []; let room = 'market';
  const realNow = Date.now; Date.now = () => kst(18, 5);
  const m = createMarket({ farm: api, wallet, send: (x) => { sent.push(x); return true; }, getRoom: () => room, notify: (x) => notes.push(x), onChange() {} });
  m.setVenue('fair');
  assert.equal(m.list('potato', 2, 1, 10).ok, false, '신청 전엔 5일장에 못 올림'); assert.match(m.list('potato', 2, 1, 10).msg, /신청/);
  assert.equal(m.rentStall(0).ok, false);
  assert.equal(m.rentStall(3).ok, true); assert.equal(wallet.points, 11550, '신청하는 순간 450P 가 먼저 빠진다');
  assert.equal(m.rentStall(4).ok, false, '대기 중에 또 신청 못 함');
  const op = m.pending.at(-1); assert.deepEqual([op.t, op.slot, op.cost], ['mk-stall-rent', 3, 450]);
  m.onMessage({ t: 'mk-res', rid: op.rid, ok: false, msg: '이미 다른 분이 신청한 자리예요' });
  assert.equal(wallet.points, 12000, '거절되면 환불');
  m.onMessage({ t: 'mk-list', rent: [{ slot: 1, seller: '가', mine: false, at: 1 }], items: [], mail: [] });
  assert.equal(m.rentStall(1).ok, false, '이미 찬 자리'); assert.equal(m.rentStall(2).ok, true);
  m.onMessage({ t: 'mk-res', rid: m.pending.at(-1).rid, ok: true, slot: 2, cost: 450 });
  assert.equal(wallet.points, 11550);
  m.onMessage({ t: 'mk-list', rent: [{ slot: 2, seller: '나', mine: true, at: 2 }], items: [], mail: [] });
  assert.equal(m.myRent.slot, 2); assert.equal(m.list('potato', 2, 1, 10).ok, true, '신청하면 5일장에 올릴 수 있다'); assert.equal(m.pending.at(-1).venue, 'fair');
  // 5일장이 닫히면 신청했어도 못 올린다. 일반 시장은 된다
  Date.now = () => kst(18, 40);
  assert.equal(m.list('potato', 2, 1, 10).ok, false);
  m.setVenue('general'); assert.equal(m.list('potato', 2, 1, 10).ok, true); assert.equal(m.pending.at(-1).venue, 'general');
  assert.equal(m.itemsOf('general').length + m.itemsOf('fair').length, m.items.length);
  // 민원
  assert.equal(m.complain('   ').ok, false); assert.equal(m.complain('길이 패였어요').ok, true); assert.equal(m.pending.at(-1).text, '길이 패였어요');
  m.onMessage({ t: 'mk-res', rid: m.pending.at(-1).rid, ok: true });
  assert.match(notes.at(-1), /접수/);
  Date.now = realNow;
}
{ // 서버가 '잠시 뒤에'라고 돌려보내면 같은 번호로 다시 보낸다. 가장 긴 민원도 서버가 받는 길이 안에 든다
  const sent = [], farm = newFarm(), wallet = { points: 100 };
  const m = createMarket({ farm: { state: farm, warehouse: () => warehouse(farm) }, wallet, send: (x) => { sent.push(x); return true; }, getRoom: () => 'market', notify() {}, onChange() {} });
  const worst = '\ud800'.repeat(MK.COMPLAINT_LEN); assert.equal(m.complain(worst).ok, true);
  const rid = m.pending[0].rid; assert(JSON.stringify(sent[0]).length <= MK.MSG_MAX, '가장 긴 민원');
  m.onMessage({ t: 'mk-res', rid, ok: false, retry: true });
  await new Promise((r) => setTimeout(r, 400));
  assert.deepEqual(sent.map((x) => x.rid), [rid, rid], '한 번 다시 보낸다'); assert.equal(m.pending.length, 1);
  m.onMessage({ t: 'mk-res', rid, ok: true }); assert.equal(m.pending.length, 0);
}
{ // 새로 들어온 사람도 같은 채널의 이웃을 모두 본다
  const src = fs.readFileSync(new URL('../src/multiplayer.js', import.meta.url), 'utf8');
  assert.equal(Number(src.match(/d\.players : \[\]\)\.slice\(0, (\d+)\)/)[1]), CHANNEL_MAX - 1);
}
// 하 품질 작물: 새로 내놓지 못하고, 전에 내놓은 것은 아무도 못 사지만 주인이 거둘 수 있다
{
  const kv = fakeKv(), now = kst(18, 40), general = { ...lst, venue: 'general', price: 9 }, late = now + 3600000;
  const r = MK.handle(kv, 'A', '가', { ...general, grade: 0, rid: 'lowa0001' }, now); assert.equal(r.res.ok, false); assert.match(r.res.msg, /새로고침/);
  assert.equal(MK.handle(kv, 'A', '가', { ...general, id: 'megi', nm: '메기', grade: 0, rid: 'lowa0002' }, now).res.ok, true, '물고기는 하 품질도 판다'); kv.delete(`mk:${MK.listings(kv)[0].lid}`);
  for (const venue of ['general', 'fair']) kv.put(`mk:low${venue}`, { pid: 'A', seller: '가', venue, crop: 'corn', nm: '옥수수', grade: 0, qty: 7, price: 5, at: now, rid: 'old' });
  assert.equal(MK.nextDue(kv, late), null, '팔리지 않을 것 때문에 서버가 계속 깨어나지 않는다'); assert.deepEqual(MK.merchantSweep(kv, late), { out: [], next: null });
  assert.equal(MK.handle(kv, 'B', '나', { t: 'mk-buy', lid: 'lowgeneral', n: 1, v: 2, rid: 'lowb0001' }, now).res.ok, false);
  assert.deepEqual(['general', 'fair'].map((v, i) => MK.handle(kv, 'A', '가', { t: 'mk-cancel', lid: `low${v}`, rid: `lowa001${i}` }, now).res.got), Array(2).fill({ id: 'corn', grade: 0, qty: 7 }), '5일장이 닫혀 있어도 거둘 수 있다');
  // 상인이 산 것에만 개수가 붙는다
  MK.handle(kv, 'A', '가', { ...general, rid: 'sella001' }, now); assert.equal(MK.merchantSweep(kv, late).out[0].mail.n, 5);
  MK.handle(kv, 'A', '가', { ...general, rid: 'sella002' }, now); assert.equal(MK.handle(kv, 'B', '나', { t: 'mk-buy', lid: MK.listings(kv)[0].lid, n: 5, v: 2, rid: 'lowb0002' }, now).mails[0].mail.n, undefined, '사용자끼리 거래는 매력에 세지 않는다');
  // 화면 쪽
  const farm = newFarm(); addItem(farm, 'corn', 0, 5); addItem(farm, 'corn', 1, 5);
  const api = { warehouse: () => warehouse(farm), takeItem: (...a) => takeItem(farm, ...a), giveItem: (...a) => giveItem(farm, ...a) }, notes = []; let traded = 0;
  const m = createMarket({ farm: api, wallet: { points: 0 }, send: () => true, getRoom: () => 'market', notify: (x) => notes.push(x), onTraded: (n) => { traded += n; return ' 매력'; }, onChange() {} }); m.setVenue('general');
  assert.deepEqual([m.sellable().map((e) => e.grade), m.hasLow, m.list('corn', 0, 1, 9).ok], [[1], true, false]); assert.equal(warehouse(farm).find((e) => e.grade === 0).qty, 5);
  const mail = [{ id: 'm1', pts: 5, text: '가', n: 30 }, { id: 'm2', pts: 5, text: '나' }, { id: 'm3', pts: 5, text: '다', n: 12 }, { id: 'm4', pts: 5, text: '라', n: -3 }];
  m.onMessage({ t: 'mk-mail', mail }); m.onMessage({ t: 'mk-mail', mail }); assert.equal(traded, 42, '같은 우편을 두 번 세지 않는다'); assert.equal(notes.at(-1), '라 매력');
}
// 돈 0P에 하 작물만 남은 사람: 기부 → 답례 → 심기 → 물 5번 → 중 수확 → 판매. 동물이 비닐을 망가뜨려도(pest) 고쳐서 이어진다
for (const pest of [false, true]) {
  const f = newFarm(), g = G.newGrowth(), wallet = { points: 0 }, ms = kst(12, 0), season = 'winter'; for (const k in f.seeds) f.seeds[k] = 0; for (const k in f.items) f.items[k] = 0;
  addItem(f, 'garlic', 0, 3); takeItem(f, 'garlic', 0, 3); const id = FR.takeGift(f, g, wallet.points, season, ms); assert.equal(id, 'garlic');
  let t = 1000; FR.till(f, 0, t); assert(FR.spreadCompost(f, 0, t)); t += FR.COMPOST_SEC + 1; assert(FR.layMulch(f, 0, t, () => (pest ? 0 : 0.99))); t += FR.MULCH_SEC + 1;
  if (pest) { assert.equal(FR.plant(f, 0, id, t, season), false, '망가진 채로는 못 심는다'); assert(FR.layMulch(f, 0, t, () => 0.99), '남은 비닐로 고친다'); t += FR.MULCH_SEC + 1; }
  assert.equal(f.items.mulch, pest ? 0 : 1); assert(FR.plant(f, 0, id, t, season, () => 0.99));
  for (let i = 0; i < 5; i++) assert(FR.water(f, 0, t + 1 + i)); const box = FR.harvest(f, 0, t + FR.SPROUT_SEC + FR.growSecOf(id) + 1, () => 0.99, g); assert.equal(box.grade, 1);
  const kv = fakeKv(), api = { warehouse: () => warehouse(f), takeItem: (...a) => takeItem(f, ...a), giveItem: (...a) => giveItem(f, ...a) }; let m, now = ms;
  m = createMarket({ farm: api, wallet, send: (o) => { if (o.t === 'mk-list') { const { res } = MK.handle(kv, 'A', '가', o, now); assert(res.ok, res.msg); queueMicrotask(() => m.onMessage({ t: 'mk-res', rid: o.rid, ...res })); } return true; }, getRoom: () => 'market', notify() {}, onChange() {} }); m.setVenue('general');
  assert.equal(m.list(id, 1, 12, 12).ok, true); await new Promise((r) => setTimeout(r, 20)); m.onMessage({ t: 'mk-mail', mail: [MK.merchantSweep(kv, now + 3600000).out[0].mail] });
  assert.equal(wallet.points, 144); assert(wallet.points >= FR.GIFT_UNDER, '다음 농사를 스스로 이어 간다');
}
console.log('하 품질 막기·매력 개수·답례로 다시 시작 시험 통과');
