// 5일장 장부: 팔려고 내놓은 물건, 받을 우편(판 돈), 처리한 요청 기록. kv(동기 저장소)만 쓰는 순수 함수라 node 에서도 시험할 수 있다.
// src/market-rules.js 와 같은 값을 복사해 둠 (tools/test-market.mjs 가 같은지 확인)
export const MARKET = { startMs: Date.parse('2026-12-18T18:00:00+09:00'), everyDays: 5, openMin: 30 };
export const PRICE_MIN = 1, PRICE_MAX = 99, QTY_MAX = 99, MAX_MY_LISTINGS = 5, MAX_LISTINGS = 300;
export const MERCHANT_SEC = [60, 120], MERCHANT_LIMIT = 1.0;
export const BASE_PRICE = { corn: 10, potato: 10, cabbage: 12, cucumber: 11, pumpkin: 12, carrot: 10, garlic: 12, spinach: 11, greenonion: 12,
  // 물고기 (src/fish-data.js 의 가격과 같아야 해요)
 sogari: 40, kkeokji: 18, pirami: 4, galgyeoni: 6, kkuri: 20, megi: 28, moraemuji: 10, ayu: 24, shiri: 8, trout: 16, ginseng: 60 };
export const LATE_ITEMS = ['spinach', 'greenonion'];   // 나중에 생긴 물건. 이것을 모르는 옛 화면(mk-buy 에 v 가 없다)이 사면 값만 내고 물건을 못 받으므로 거절한다
export const DEFAULT_BASE = 8;   // 표에 없는 새 작물의 시세 (새 작물을 넣을 때 BASE_PRICE 에도 한 줄 더할 것)
export const basePrice = (id) => BASE_PRICE[id] ?? DEFAULT_BASE;
// 🏢 부동산 게시판: 밭을 사고파는 목록. 장이 열려 있지 않아도 언제든 거래할 수 있다. src/estate-rules.js 와 같은 값
export const LAND_PRICE_MIN = 1, LAND_PRICE_MAX = 9999, MAX_MY_LANDS = 3, MAX_LANDS = 100;
// 🪧 5일장 좌판 대여(홍천군청 창구): 5일장 한 회차마다 STALL_MAX 명까지, 한 자리 STALL_PRICE P. src/market-rules.js 와 같은 값
export const STALL_MAX = 10, STALL_PRICE = 450;
export const FAIR_RATE = 1.25, GENERAL_RATE = 1.0;   // 시세 대비 판매 한도: 5일장은 시세보다 25% 비싸게, 일반 시장은 시세까지 (가상 상인이 사 가는 한도)
// 품질별 판매가 배율(하 중 상 최상). 작물만 해당하고 물고기·등급 없는 낱개는 1배. src/market-rules.js 와 같은 값
export const GRADE_RATE = [0.9, 1, 1.1, 1.25];
export const CROP_IDS = ['corn', 'potato', 'cabbage', 'cucumber', 'pumpkin', 'carrot', 'garlic', 'spinach', 'greenonion'];
// 하 품질 작물은 사고팔 수 없고 창고에서 기부만 한다. 물고기와 등급 없는 옛 낱개는 팔 수 있다. src/market-rules.js 와 같은 규칙
export const isLow = (id, grade) => grade === 0 && CROP_IDS.includes(id);
// 많이 팔면 값 내리기: 일반 시장의 떠돌이 상인은 한 사람의 같은 작물을 하루(한국 시간) 100개까지 제값, 200개까지 0.7배, 그 뒤 0.5배로 산다. src/market-rules.js 와 같은 값
export const BULK_FULL = 100, BULK_MID = 200;
export const bulkPay = (price, qty, sold) => {              // sold: 오늘 이미 상인에게 판 개수
  const upTo = (n) => Math.min(Math.max(n - sold, 0), qty), full = upTo(BULK_FULL), mid = upTo(BULK_MID) - full;
  return Math.round((price * (full * 10 + mid * 7 + (qty - full - mid) * 5)) / 10);
};
export const GENERAL_SLOW = 2;                        // 일반 시장은 팔리는 데 5일장보다 2배 오래 걸려요
export const MAX_COMPLAINTS = 20, COMPLAINT_LEN = 200;
export const MSG_MAX = 100 + COMPLAINT_LEN * 6;      // 서버가 받는 메시지 길이. 민원 글자는 JSON 에서 한 글자가 최대 여섯 글자가 된다
const RID_KEEP_MS = 3 * 24 * 3600 * 1000;

// 시험용: 로컬 서버를 --var MARKET_ALWAYS_OPEN:1 로 띄우면 장이 늘 열려 있다 (배포 서버에는 이 변수가 없다)
export const cfg = { m: MARKET };
export const alwaysOpen = () => { cfg.m = { ...MARKET, openMin: MARKET.everyDays * 1440 }; };
export function marketClock(nowMs, m = cfg.m) {
  const cyc = m.everyDays * 86400000, open = m.openMin * 60000;
  const t = (((nowMs - m.startMs) % cyc) + cyc) % cyc;
  return t < open ? { open: true, ms: open - t } : { open: false, ms: cyc - t };
}

// 지금 열려 있거나 다음에 열리는 5일장이 몇 번째 장인지 (좌판 신청은 이 번호 단위로 모아요). 시작 전이면 0
export function fairRound(nowMs, m = cfg.m) {
  const cyc = m.everyDays * 86400000, k = Math.floor((nowMs - m.startMs) / cyc);
  return Math.max(0, marketClock(nowMs, m).open ? k : k + 1);
}
const all = (kv, prefix) => [...kv.list({ prefix })].map(([k, v]) => [k.slice(prefix.length), v]);
export const listings = (kv) => all(kv, 'mk:').map(([lid, v]) => ({ lid, ...v })).sort((a, b) => a.at - b.at);
// 밭의 hv(쌓은 점수·횟수): u 가 2 면 새 횟수제, 없으면 옛 점수제라 채운 비율 그대로 바꾼다. src/farm-rules.js 의 LAND_UNIT·landHv 와 같다
export const LAND_UNIT = 2;
export const landHv = (lv, hv) => Math.floor(hv * ([1, 1 / 2, 1 / 3][lv] ?? 0) + 1e-9);
const landOf = (l) => ({ lv: l.lv, hv: l.u === LAND_UNIT ? l.hv : landHv(l.lv, l.hv) });
export const lands = (kv) => all(kv, 'ld:').map(([lid, v]) => ({ lid, ...v, ...landOf(v) })).sort((a, b) => a.at - b.at);
export const rentals = (kv, round) => all(kv, `rent:${round}:`).map(([k, v]) => ({ slot: Number(k), ...v })).sort((a, b) => a.at - b.at);
export const complaintsOf = (kv, pid) => all(kv, `cv:${pid}:`).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.at - a.at);
const venueOf = (l) => l.venue === 'general' ? 'general' : 'fair';
export const limitOf = (l) => Math.max(1, Math.round(basePrice(l.crop) * MERCHANT_LIMIT * (venueOf(l) === 'general' ? GENERAL_RATE : FAIR_RATE) * (CROP_IDS.includes(l.crop) ? GRADE_RATE[l.grade] ?? 1 : 1)));
export const dayOf = (now) => Math.floor((now + 9 * 3600000) / 86400000);   // 한국 시간 날짜 번호
const soldKey = (pid, crop, now) => `sold:${dayOf(now)}:${pid}:${crop}`;
export const soldToday = (kv, pid, now) => Object.fromEntries(all(kv, `sold:${dayOf(now)}:${pid}:`));   // { 작물: 오늘 상인에게 판 개수 }
let seq = 0;
const newId = (now) => `${now.toString(36)}${(seq++ % 1296).toString(36).padStart(2, '0')}`;
const addMail = (kv, pid, mail, now) => { const id = newId(now); kv.put(`mail:${pid}:${id}`, mail); return { id, ...mail }; };
export const mailOf = (kv, pid) => all(kv, `mail:${pid}:`).map(([id, v]) => ({ id, ...v }));
export const ackMail = (kv, pid, ids) => { for (const id of ids) if (typeof id === 'string' && /^[0-9a-z]{1,12}$/.test(id)) kv.delete(`mail:${pid}:${id}`); };

const int = (x) => (Number.isInteger(x) ? x : NaN);
// 요청 하나를 처리해 결과를 돌려준다. 같은 rid 로 다시 오면 처음 결과를 그대로 돌려준다(연결이 끊겨 다시 보낸 경우).
// 결과 { ok, msg, got?: {id,grade,qty}, pts? }, mails: 지금 접속 중일 수 있는 상대에게 보낼 우편 [{to, mail}]
export function handle(kv, pid, name, req, now) {
  if (typeof req.rid !== 'string' || !/^[0-9a-z]{4,16}$/.test(req.rid)) return null;
  const key = `rid:${pid}:${req.rid}`;
  const done = kv.get(key);
  if (done) return { res: { ...done.res, rid: req.rid }, mails: [] };
  const r = run(kv, pid, name, req, now);
  if (!r.res.retry) kv.put(key, { res: r.res, at: now });
  return { res: { ...r.res, rid: req.rid }, mails: r.mails };
}
const no = (msg, extra = {}) => ({ res: { ok: false, msg, ...extra }, mails: [] });

function run(kv, pid, name, req, now) {
  // 5일장(venue 'fair')은 장이 선 동안 좌판을 신청한 사람만 팔 수 있고, 일반 시장('general')은 언제나 누구나 팔 수 있어요
  if (req.t === 'mk-list') {
    const { id, grade, qty, price } = req;
    const venue = req.venue === 'fair' ? 'fair' : 'general';
    if (venue === 'fair') {
      if (!marketClock(now).open) return no('5일장이 닫혀 있어요. 장이 서는 시간에 내놓아 주세요');
      if (!rentals(kv, fairRound(now)).some((r) => r.pid === pid)) return no('이번 5일장 좌판을 신청하지 않았어요. 홍천군청 좌판 창구에서 신청해 주세요');
    }
    if (typeof id !== 'string' || !/^[a-z]{2,16}$/.test(id) || typeof req.nm !== 'string' || !/^[가-힣]{1,8}$/.test(req.nm) || !(int(grade) >= -1 && grade <= 3) || !(int(qty) >= 1 && qty <= QTY_MAX) || !(int(price) >= PRICE_MIN && price <= PRICE_MAX)) return no('내놓을 수 없는 물건이에요');
    if (isLow(id, grade)) return no('하 품질 작물은 이제 팔 수 없어요. 게임을 새로고침하면 창고에서 기부할 수 있어요');      // 새 화면은 스스로 막으므로 옛 화면만 이 말을 본다. 물건은 창고로 돌아간다
    const cur = listings(kv);
    if (cur.filter((l) => l.pid === pid && venueOf(l) === venue).length >= MAX_MY_LISTINGS) return no(`한 번에 ${MAX_MY_LISTINGS}칸까지만 내놓을 수 있어요`);
    if (cur.length >= MAX_LISTINGS) return no('장터가 가득 찼어요');
    kv.put(`mk:${newId(now)}`, { pid, seller: name, venue, crop: id, nm: req.nm, grade, qty, price, at: now, rid: req.rid });
    return { res: { ok: true, msg: '장터에 내놓았어요' }, mails: [] };
  }
  if (req.t === 'mk-buy') {
    const l = kv.get(`mk:${req.lid}`);
    const n = int(req.n);
    if (!l || !(n >= 1)) return no('이미 팔린 물건이에요');
    if (l.pid === pid) return no('내 물건은 살 수 없어요');
    if (isLow(l.crop, l.grade)) return no('하 품질 작물은 이제 사고팔 수 없어요');
    if (venueOf(l) === 'fair' && !marketClock(now).open) return no('5일장이 닫혀 있어요');
    if (LATE_ITEMS.includes(l.crop) && !(int(req.v) >= 2)) return no('새로 나온 작물이에요. 게임을 새로고침하면 살 수 있어요');
    const k = Math.min(n, l.qty);
    l.qty -= k;
    if (l.qty <= 0) kv.delete(`mk:${req.lid}`); else kv.put(`mk:${req.lid}`, l);
    const mail = addMail(kv, l.pid, { pts: k * l.price, text: `🧺 ${l.nm} ${k}개가 팔렸어요 +${k * l.price}P (${name})` }, now);
    return { res: { ok: true, msg: `${l.nm} ${k}개를 샀어요`, got: { id: l.crop, grade: l.grade, qty: k }, cost: k * l.price }, mails: [{ to: l.pid, mail }] };
  }
  if (req.t === 'mk-cancel') {
    const l = kv.get(`mk:${req.lid}`);
    if (!l || l.pid !== pid) return no('이미 팔렸어요');
    kv.delete(`mk:${req.lid}`);
    return { res: { ok: true, msg: '내놓은 물건을 거둬들였어요', got: { id: l.crop, grade: l.grade, qty: l.qty } }, mails: [] };
  }
  if (req.t === 'mk-land-list') {
    const { price, lv, hv } = req;
    if (!(int(price) >= LAND_PRICE_MIN && price <= LAND_PRICE_MAX) || !(int(lv) >= 0 && lv <= 3) || !(int(hv) >= 0 && hv <= 44)) return no('내놓을 수 없는 밭이에요');
    const cur = lands(kv);
    if (cur.filter((l) => l.pid === pid).length >= MAX_MY_LANDS) return no(`밭은 ${MAX_MY_LANDS}개까지만 내놓을 수 있어요`);
    if (cur.length >= MAX_LANDS) return no('부동산 게시판이 가득 찼어요');
    kv.put(`ld:${newId(now)}`, { pid, seller: name, price, ...landOf({ lv, hv, u: req.u }), u: LAND_UNIT, at: now });
    return { res: { ok: true, msg: '부동산에 밭을 내놓았어요' }, mails: [] };
  }
  if (req.t === 'mk-land-buy') {
    const l = kv.get(`ld:${req.lid}`);
    if (!l) return no('이미 팔린 밭이에요');
    if (l.pid === pid) return no('내 밭은 살 수 없어요');
    kv.delete(`ld:${req.lid}`);
    const mail = addMail(kv, l.pid, { pts: l.price, text: `🏢 내놓은 밭이 팔렸어요 +${l.price}P (${name})` }, now);
    return { res: { ok: true, msg: '밭을 샀어요', land: landOf(l), cost: l.price }, mails: [{ to: l.pid, mail }] };
  }
  if (req.t === 'mk-land-cancel') {
    const l = kv.get(`ld:${req.lid}`);
    if (!l || l.pid !== pid) return no('이미 팔렸어요');
    kv.delete(`ld:${req.lid}`);
    return { res: { ok: true, msg: '내놓은 밭을 거둬들였어요', land: landOf(l) }, mails: [] };
  }
  if (req.t === 'mk-stall-rent') {                       // 🪧 이번 5일장 좌판 신청 (홍천군청 창구). 값은 클라이언트가 먼저 빼고, 실패하면 돌려받아요
    const slot = req.slot, round = fairRound(now);
    if (!(int(slot) >= 1 && slot <= STALL_MAX)) return no('없는 자리예요');
    const cur = rentals(kv, round);
    if (cur.some((r) => r.pid === pid)) return no('이미 이번 5일장 좌판을 신청했어요');
    if (cur.length >= STALL_MAX) return no('더 이상 신청받을 수 없습니다');
    const key = `rent:${round}:${String(slot).padStart(2, '0')}`;
    if (kv.get(key)) return no('이미 다른 분이 신청한 자리예요');
    kv.put(key, { pid, seller: name, at: now });
    return { res: { ok: true, msg: `좌판 ${slot}번을 신청했어요`, cost: STALL_PRICE, slot }, mails: [] };
  }
  if (req.t === 'mk-complaint') {                        // 📮 민원 접수 (글자만 저장해요)
    const text = typeof req.text === 'string' ? req.text.replace(/[\u0000-\u001f\u007f]/g, ' ').trim() : '';
    if (!text || text.length > COMPLAINT_LEN) return no(`민원은 1~${COMPLAINT_LEN}자로 적어 주세요`);
    const mine = complaintsOf(kv, pid);
    if (mine.length >= MAX_COMPLAINTS) return no(`민원은 ${MAX_COMPLAINTS}건까지 보관돼요`);
    kv.put(`cv:${pid}:${newId(now)}`, { text, at: now, status: '접수' });
    return { res: { ok: true, msg: '민원이 접수됐어요' }, mails: [] };
  }
  return no('알 수 없는 요청이에요');
}

// 가상 상인: 장이 열려 있는 동안 시세 이하로 내놓은 물건을 일정 시간 뒤 사 간다 (사람 구매자가 없어도 포인트가 돌게)
export function merchantDue(l) { return l.at + (MERCHANT_SEC[0] + ((hash(l.rid || '') % 1000) / 1000) * (MERCHANT_SEC[1] - MERCHANT_SEC[0])) * 1000 * (venueOf(l) === 'general' ? GENERAL_SLOW : 1); }
const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export function merchantSweep(kv, now) {
  const out = [];
  let next = null;
  const fairOpen = marketClock(now).open;
  for (const l of listings(kv)) {
    if (isLow(l.crop, l.grade) || l.price > limitOf(l) || (venueOf(l) === 'fair' && !fairOpen)) continue;
    const due = merchantDue(l);
    if (due > now) { next = next === null ? due : Math.min(next, due); continue; }
    kv.delete(`mk:${l.lid}`);
    let pts = l.qty * l.price;
    if (venueOf(l) === 'general' && CROP_IDS.includes(l.crop)) {
      const key = soldKey(l.pid, l.crop, now), sold = kv.get(key) ?? 0;
      pts = bulkPay(l.price, l.qty, sold); kv.put(key, sold + l.qty);
    }
    const less = pts < l.qty * l.price ? ' (오늘 많이 팔아 값이 내렸어요)' : '';
    out.push({ to: l.pid, mail: addMail(kv, l.pid, { pts, n: l.qty, text: `🧺 ${l.nm} ${l.qty}개를 떠돌이 상인이 사 갔어요 +${pts}P${less}` }, now) });
  }
  return { out, next };
}
// 오래된 요청 기록 지우기
// 다음에 가상 상인이 사 갈 시각(ms), 없으면 null
export function nextDue(kv, now) {
  const fairOpen = marketClock(now).open;
  const d = listings(kv).filter((l) => !isLow(l.crop, l.grade) && l.price <= limitOf(l) && (venueOf(l) === 'general' || fairOpen)).map(merchantDue);
  return d.length ? Math.max(now + 1000, Math.min(...d)) : null;
}
export function purge(kv, now) { for (const [k] of [...kv.list({ prefix: 'sold:' })]) if (Number(k.split(':')[1]) < dayOf(now)) kv.delete(k); const keep = fairRound(now) - 3; for (const [k] of [...kv.list({ prefix: 'rent:' })]) if (Number(k.split(':')[1]) < keep) kv.delete(k); for (const [k, v] of [...kv.list({ prefix: 'rid:' })]) if (now - v.at > RID_KEEP_MS) kv.delete(k); }
