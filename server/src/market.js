// 5일장 장부: 팔려고 내놓은 물건, 받을 우편(판 돈), 처리한 요청 기록. kv(동기 저장소)만 쓰는 순수 함수라 node 에서도 시험할 수 있다.
// src/market-rules.js 와 같은 값을 복사해 둠 (tools/test-market.mjs 가 같은지 확인)
export const MARKET = { startMs: Date.parse('2026-12-18T18:00:00+09:00'), everyDays: 5, openMin: 30 };
export const PRICE_MIN = 1, PRICE_MAX = 99, QTY_MAX = 99, MAX_MY_LISTINGS = 5, MAX_LISTINGS = 300;
export const MERCHANT_SEC = [60, 120], MERCHANT_LIMIT = 1.0;
export const BASE_PRICE = { corn: 10, potato: 8, cabbage: 12, cucumber: 9, pumpkin: 13, carrot: 9, garlic: 11,
  // 물고기 (src/fish-data.js 의 가격과 같아야 해요)
 sogari: 20, kkeokji: 9, pirami: 2, galgyeoni: 3, kkuri: 10, megi: 14, moraemuji: 5, ayu: 12, shiri: 4, trout: 8, ginseng: 30 };
export const DEFAULT_BASE = 8;   // 표에 없는 새 작물의 시세 (새 작물을 넣을 때 BASE_PRICE 에도 한 줄 더할 것)
export const basePrice = (id) => BASE_PRICE[id] ?? DEFAULT_BASE;
// 🏢 부동산 게시판: 밭을 사고파는 목록. 장이 열려 있지 않아도 언제든 거래할 수 있다. src/estate-rules.js 와 같은 값
export const LAND_PRICE_MIN = 1, LAND_PRICE_MAX = 999, MAX_MY_LANDS = 3, MAX_LANDS = 100;
const RID_KEEP_MS = 3 * 24 * 3600 * 1000;

// 시험용: 로컬 서버를 --var MARKET_ALWAYS_OPEN:1 로 띄우면 장이 늘 열려 있다 (배포 서버에는 이 변수가 없다)
export const cfg = { m: MARKET };
export const alwaysOpen = () => { cfg.m = { ...MARKET, openMin: MARKET.everyDays * 1440 }; };
export function marketClock(nowMs, m = cfg.m) {
  const cyc = m.everyDays * 86400000, open = m.openMin * 60000;
  const t = (((nowMs - m.startMs) % cyc) + cyc) % cyc;
  return t < open ? { open: true, ms: open - t } : { open: false, ms: cyc - t };
}

const all = (kv, prefix) => [...kv.list({ prefix })].map(([k, v]) => [k.slice(prefix.length), v]);
export const listings = (kv) => all(kv, 'mk:').map(([lid, v]) => ({ lid, ...v })).sort((a, b) => a.at - b.at);
export const lands = (kv) => all(kv, 'ld:').map(([lid, v]) => ({ lid, ...v })).sort((a, b) => a.at - b.at);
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
  const clock = marketClock(now);
  if (req.t === 'mk-list') {
    if (!clock.open) return no('장이 닫혀 있어요. 장이 서는 시간에 내놓아 주세요');
    const { id, grade, qty, price } = req;
    if (typeof id !== 'string' || !/^[a-z]{2,16}$/.test(id) || typeof req.nm !== 'string' || !/^[가-힣]{1,8}$/.test(req.nm) || !(int(grade) >= -1 && grade <= 3) || !(int(qty) >= 1 && qty <= QTY_MAX) || !(int(price) >= PRICE_MIN && price <= PRICE_MAX)) return no('내놓을 수 없는 물건이에요');
    const cur = listings(kv);
    if (cur.filter((l) => l.pid === pid).length >= MAX_MY_LISTINGS) return no(`한 번에 ${MAX_MY_LISTINGS}칸까지만 내놓을 수 있어요`);
    if (cur.length >= MAX_LISTINGS) return no('장터가 가득 찼어요');
    kv.put(`mk:${newId(now)}`, { pid, seller: name, crop: id, nm: req.nm, grade, qty, price, at: now, rid: req.rid });
    return { res: { ok: true, msg: '장터에 내놓았어요' }, mails: [] };
  }
  if (req.t === 'mk-buy') {
    if (!clock.open) return no('장이 닫혀 있어요');
    const l = kv.get(`mk:${req.lid}`);
    const n = int(req.n);
    if (!l || !(n >= 1)) return no('이미 팔린 물건이에요');
    if (l.pid === pid) return no('내 물건은 살 수 없어요');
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
    if (!(int(price) >= LAND_PRICE_MIN && price <= LAND_PRICE_MAX) || !(int(lv) >= 0 && lv <= 2) || !(int(hv) >= 0 && hv <= 9)) return no('내놓을 수 없는 밭이에요');
    const cur = lands(kv);
    if (cur.filter((l) => l.pid === pid).length >= MAX_MY_LANDS) return no(`밭은 ${MAX_MY_LANDS}개까지만 내놓을 수 있어요`);
    if (cur.length >= MAX_LANDS) return no('부동산 게시판이 가득 찼어요');
    kv.put(`ld:${newId(now)}`, { pid, seller: name, price, lv, hv, at: now });
    return { res: { ok: true, msg: '부동산에 밭을 내놓았어요' }, mails: [] };
  }
  if (req.t === 'mk-land-buy') {
    const l = kv.get(`ld:${req.lid}`);
    if (!l) return no('이미 팔린 밭이에요');
    if (l.pid === pid) return no('내 밭은 살 수 없어요');
    kv.delete(`ld:${req.lid}`);
    const mail = addMail(kv, l.pid, { pts: l.price, text: `🏢 내놓은 밭이 팔렸어요 +${l.price}P (${name})` }, now);
    return { res: { ok: true, msg: '밭을 샀어요', land: { lv: l.lv, hv: l.hv }, cost: l.price }, mails: [{ to: l.pid, mail }] };
  }
  if (req.t === 'mk-land-cancel') {
    const l = kv.get(`ld:${req.lid}`);
    if (!l || l.pid !== pid) return no('이미 팔렸어요');
    kv.delete(`ld:${req.lid}`);
    return { res: { ok: true, msg: '내놓은 밭을 거둬들였어요', land: { lv: l.lv, hv: l.hv } }, mails: [] };
  }
  return no('알 수 없는 요청이에요');
}

// 가상 상인: 장이 열려 있는 동안 시세 이하로 내놓은 물건을 일정 시간 뒤 사 간다 (사람 구매자가 없어도 포인트가 돌게)
export function merchantDue(l) { return l.at + (MERCHANT_SEC[0] + ((hash(l.rid || '') % 1000) / 1000) * (MERCHANT_SEC[1] - MERCHANT_SEC[0])) * 1000; }
const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export function merchantSweep(kv, now) {
  const out = [];
  if (!marketClock(now).open) return { out, next: null };
  let next = null;
  for (const l of listings(kv)) {
    if (l.price > Math.round(basePrice(l.crop) * MERCHANT_LIMIT)) continue;
    const due = merchantDue(l);
    if (due > now) { next = next === null ? due : Math.min(next, due); continue; }
    kv.delete(`mk:${l.lid}`);
    out.push({ to: l.pid, mail: addMail(kv, l.pid, { pts: l.qty * l.price, text: `🧺 ${l.nm} ${l.qty}개를 떠돌이 상인이 사 갔어요 +${l.qty * l.price}P` }, now) });
  }
  return { out, next };
}
// 오래된 요청 기록 지우기
// 다음에 가상 상인이 사 갈 시각(ms), 없으면 null
export function nextDue(kv, now) {
  if (!marketClock(now).open) return null;
  const d = listings(kv).filter((l) => l.price <= Math.round(basePrice(l.crop) * MERCHANT_LIMIT)).map(merchantDue);
  return d.length ? Math.max(now + 1000, Math.min(...d)) : null;
}
export function purge(kv, now) { for (const [k, v] of [...kv.list({ prefix: 'rid:' })]) if (now - v.at > RID_KEEP_MS) kv.delete(k); }
