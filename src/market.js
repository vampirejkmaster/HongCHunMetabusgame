// 🧺 5일장 클라이언트: 서버 장터와 주고받는 일을 맡는다. THREE·DOM 을 쓰지 않는다.
// 안전장치: 물건·포인트는 요청을 보내는 순간 먼저 빼고(pending), 서버가 결과를 알려 주면 정산한다.
// 연결이 끊겨도 pending 은 저장돼 있다가 다시 접속하면 같은 번호(rid)로 다시 보낸다. 서버는 같은 rid 를 두 번 처리하지 않는다.
import { ITEMS } from './items.js';
import { marketClock, PRICE_MIN, PRICE_MAX, QTY_MAX, MAX_MY_LISTINGS, STALL_PRICE, STALL_MAX, COMPLAINT_LEN, MAX_COMPLAINTS, isLow } from './market-rules.js';
import { LAND_PRICE_MIN, LAND_PRICE_MAX, MAX_MY_LANDS } from './estate-rules.js';
import { PLOT_COUNT, LAND_UNIT, landHv, plotNeed, plotCharm } from './farm-rules.js';
import { lackOf } from './growth-rules.js';

const rid = () => Array.from({ length: 10 }, () => Math.floor(Math.random() * 36).toString(36)).join('');
const SEND_GAP = 300;    // 서버가 요청 사이 간격을 요구한다(250ms)

export function createMarket({ farm, wallet, send, getRoom, notify, onChange, onSold, onTraded, onListed, onLand }) {
  let pending = [];      // { rid, t:'mk-list'|'mk-buy'|'mk-cancel', ... }
  let seen = [];         // 이미 정산한 우편 번호 (같은 우편을 두 번 받지 않게)
  let items = [], lands = [], serverOpen = null, ack = [], rent = [], complaints = [], sold = {}, venue = 'fair';
  const queue = []; let timer = 0;

  function pump() {
    if (timer || !queue.length) return;
    const msg = queue.shift();
    if (!send(msg)) { queue.length = 0; return; }
    timer = setTimeout(() => { timer = 0; pump(); }, SEND_GAP);
  }
  const post = (msg) => { queue.push(msg); pump(); };
  const wire = (op) => (op.t === 'mk-list' ? { t: op.t, rid: op.rid, venue: op.venue ?? 'fair', id: op.id, nm: ITEMS[op.id].name, grade: op.grade, qty: op.qty, price: op.price }
    : op.t === 'mk-land-list' ? { t: op.t, rid: op.rid, price: op.price, lv: op.lv, hv: op.hv, u: LAND_UNIT }
    : op.t === 'mk-stall-rent' ? { t: op.t, rid: op.rid, slot: op.slot }
    : op.t === 'mk-complaint' ? { t: op.t, rid: op.rid, text: op.text }
    : op.t === 'mk-buy' ? { t: op.t, rid: op.rid, lid: op.lid, n: op.n, v: 2 } : { t: op.t, rid: op.rid, lid: op.lid });

  const connected = () => getRoom() === 'market';
  // 5일장 마당이 열렸는지 (장날 저녁 30분). 거래 자체는 5일장이 아닐 때도 일반 시장에서 늘 돼요
  const fairClock = (now = Date.now()) => marketClock(now);
  // 지금 장소의 거래가 열려 있는지: 5일장은 장날 저녁 30분만, 일반 시장은 언제나
  const clock = () => (venue === 'general' ? { open: true, ms: 0 } : fairClock());
  const myRent = () => rent.find((r) => r.mine) || null;
  const sellable = () => farm.warehouse().filter((e) => (ITEMS[e.id].kind === 'crop' || ITEMS[e.id].kind === 'fish') && ITEMS[e.id].live && !isLow(e.id, e.grade));
  const hasLow = () => farm.warehouse().some((e) => isLow(e.id, e.grade));      // 팔 수 없고 기부만 하는 '하' 작물이 창고에 있는지

  // 서버에 접속했을 때: 못 끝낸 요청을 다시 보내고 장터 목록·우편을 받는다
  function sync() {
    if (!connected()) return;
    queue.length = 0;
    for (const op of pending) post(wire(op));
    post({ t: 'mk-get', ack: ack.splice(0, 8) });
  }
  const refresh = () => { if (connected()) post({ t: 'mk-get', ack: ack.splice(0, 8) }); };

  function addPending(op) { pending.push(op); onChange(); if (connected()) post(wire(op)); }

  function list(id, grade, qty, price) {
    if (!connected()) return { ok: false, msg: '장터는 서버에 연결돼야 열려요' };
    if (venue === 'fair') {
      if (!clock().open) return { ok: false, msg: '5일장이 닫혀 있어요. 장이 서는 시간에 내놓아 주세요' };
      if (!myRent()) return { ok: false, msg: '이번 5일장 좌판을 신청하지 않았어요. 홍천군청 좌판 창구에서 신청해 주세요' };
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > QTY_MAX || !Number.isInteger(price) || price < PRICE_MIN || price > PRICE_MAX) return { ok: false, msg: `개수는 1~${QTY_MAX}, 가격은 ${PRICE_MIN}~${PRICE_MAX}P예요` };
    if (items.filter((l) => l.mine && l.venue === venue).length + pending.filter((o) => o.t === 'mk-list' && (o.venue ?? 'fair') === venue).length >= MAX_MY_LISTINGS) return { ok: false, msg: `한 번에 ${MAX_MY_LISTINGS}칸까지만 내놓을 수 있어요` };
    if (isLow(id, grade)) return { ok: false, msg: '하 품질 작물은 팔 수 없어요. 📦 창고에서 기부해요' };
    if (!farm.takeItem(id, grade, qty)) return { ok: false, msg: '창고에 물건이 모자라요' };
    addPending({ rid: rid(), t: 'mk-list', venue, id, grade, qty, price });
    return { ok: true, msg: '장터에 내놓는 중이에요…' };
  }
  function buy(lid, n) {
    const l = items.find((x) => x.lid === lid && !x.mine);
    if (!connected()) return { ok: false, msg: '장터에 연결되지 않았어요' };
    if (!l) return { ok: false, msg: '이미 팔린 물건이에요' };
    if (l.venue !== 'general' && !fairClock().open) return { ok: false, msg: '5일장이 닫혀 있어요' };
    const k = Math.min(n === 'all' ? l.qty : n, l.qty), cost = k * l.price;
    if (cost > wallet.points) return { ok: false, msg: `포인트가 부족해요 (${cost}P 필요)` };
    wallet.points -= cost;
    addPending({ rid: rid(), t: 'mk-buy', lid, n: k, cost });
    return { ok: true, msg: '사는 중이에요…' };
  }
  function cancel(lid) {
    if (!connected()) return { ok: false, msg: '장터에 연결되지 않았어요' };
    addPending({ rid: rid(), t: 'mk-cancel', lid });
    return { ok: true, msg: '거둬들이는 중이에요…' };
  }

  // ---- 🪧 5일장 좌판 대여 (홍천군청 창구) ----
  function rentStall(slot) {
    if (!connected()) return { ok: false, msg: '군청 창구는 서버에 연결돼 있을 때만 열려요' };
    if (myRent() || pending.some((o) => o.t === 'mk-stall-rent')) return { ok: false, msg: '이미 이번 5일장 좌판을 신청했어요' };
    if (!Number.isInteger(slot) || slot < 1 || slot > STALL_MAX) return { ok: false, msg: '없는 자리예요' };
    if (rent.length >= STALL_MAX) return { ok: false, msg: '더 이상 신청받을 수 없습니다' };
    if (rent.some((r) => r.slot === slot)) return { ok: false, msg: '이미 다른 분이 신청한 자리예요' };
    if (STALL_PRICE > wallet.points) return { ok: false, msg: `포인트가 부족해요 (${STALL_PRICE}P 필요)` };
    wallet.points -= STALL_PRICE;
    addPending({ rid: rid(), t: 'mk-stall-rent', slot, cost: STALL_PRICE });
    return { ok: true, msg: '좌판을 신청하는 중이에요…' };
  }
  function complain(text) {
    const t = String(text ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
    if (!connected()) return { ok: false, msg: '군청 창구는 서버에 연결돼 있을 때만 열려요' };
    if (!t || t.length > COMPLAINT_LEN) return { ok: false, msg: `민원은 1~${COMPLAINT_LEN}자로 적어 주세요` };
    if (complaints.length + pending.filter((o) => o.t === 'mk-complaint').length >= MAX_COMPLAINTS) return { ok: false, msg: `민원은 ${MAX_COMPLAINTS}건까지 보관돼요` };
    addPending({ rid: rid(), t: 'mk-complaint', text: t });
    return { ok: true, msg: '민원을 접수하는 중이에요…' };
  }

  // ---- 🏢 부동산 게시판: 밭 내놓기·사기·거두기 (장이 닫혀 있어도 돼요) ----
  // 내놓았거나 사는 중인 밭: 가진 밭에 더해 몇 번째 밭인지 센다
  const landsOut = () => lands.filter((l) => l.mine).length + pending.filter((o) => o.t === 'mk-land-list' || o.t === 'mk-land-buy').length;
  // 다음 밭을 사는 데 농사 %나 매력 %가 모자라면 그 말. 서버는 그 %를 모르므로 이 기기에서만 본다. 내놓은 밭을 거둘 때는 보지 않는다
  const landLack = () => { const nth = farm.owned + landsOut() + 1; return lackOf(farm.pct, plotNeed(nth), farm.charmPct, plotCharm(nth)); };
  const landRoom = () => farm.owned + pending.filter((o) => o.t === 'mk-land-buy' || o.t === 'mk-land-cancel').length < PLOT_COUNT;
  function landList(i, price) {
    if (!connected()) return { ok: false, msg: '부동산 게시판은 서버에 연결돼야 열려요' };
    if (!Number.isInteger(price) || price < LAND_PRICE_MIN || price > LAND_PRICE_MAX) return { ok: false, msg: `가격은 ${LAND_PRICE_MIN}~${LAND_PRICE_MAX}P예요` };
    if (lands.filter((l) => l.mine).length + pending.filter((o) => o.t === 'mk-land-list').length >= MAX_MY_LANDS) return { ok: false, msg: `밭은 ${MAX_MY_LANDS}개까지만 내놓을 수 있어요` };
    const land = farm.takePlot(i);
    if (!land) return { ok: false, msg: '작물을 심어 둔 밭이나 마지막 하나 남은 밭은 내놓을 수 없어요' };
    addPending({ rid: rid(), t: 'mk-land-list', price, lv: land.lv, hv: land.hv, u: LAND_UNIT });
    return { ok: true, msg: '부동산에 내놓는 중이에요…' };
  }
  function landBuy(lid) {
    const l = lands.find((x) => x.lid === lid && !x.mine);
    if (!connected()) return { ok: false, msg: '부동산 게시판에 연결되지 않았어요' };
    if (!l) return { ok: false, msg: '이미 팔린 밭이에요' };
    if (!landRoom()) return { ok: false, msg: `밭은 최대 ${PLOT_COUNT}개까지 가질 수 있어요` };
    if (landLack()) return { ok: false, msg: `🌱 ${landLack()}` };
    if (l.price > wallet.points) return { ok: false, msg: `포인트가 부족해요 (${l.price}P 필요)` };
    wallet.points -= l.price;
    addPending({ rid: rid(), t: 'mk-land-buy', lid, cost: l.price });
    return { ok: true, msg: '밭을 사는 중이에요…' };
  }
  function landCancel(lid) {
    if (!connected()) return { ok: false, msg: '부동산 게시판에 연결되지 않았어요' };
    if (!landRoom()) return { ok: false, msg: `밭을 ${PLOT_COUNT}개 가지고 있어 거둘 수 없어요` };
    addPending({ rid: rid(), t: 'mk-land-cancel', lid });
    return { ok: true, msg: '거둬들이는 중이에요…' };
  }

  // 서버 응답 처리
  function onMessage(d) {
    if (d.t === 'mk-list') {
      sold = d.sold && typeof d.sold === 'object' ? d.sold : {}; serverOpen = d.open; items = Array.isArray(d.items) ? d.items : []; rent = Array.isArray(d.rent) ? d.rent : []; complaints = Array.isArray(d.complaints) ? d.complaints : []; lands = Array.isArray(d.lands) ? d.lands : [];
      applyMail(d.mail); onChange();
    } else if (d.t === 'mk-mail') applyMail(d.mail);
    else if (d.t === 'mk-changed') refresh();
    else if (d.t === 'mk-res') {
      const i = pending.findIndex((o) => o.rid === d.rid);
      if (i < 0) return;
      if (d.retry) { post(wire(pending[i])); return; }      // 서버가 너무 빠르다고 돌려보냄: 간격을 두고 다시 보낸다
      const op = pending.splice(i, 1)[0];
      settle(op, d);
      onChange(); refresh();
    }
  }
  function settle(op, d) {
    if (op.t === 'mk-stall-rent') {
      if (d.ok) notify(`🪧 이번 5일장 좌판 ${op.slot}번을 신청했어요 -${op.cost}P`);
      else { wallet.points += op.cost; notify(`🪧 ${d.msg || '좌판을 신청하지 못했어요'}`); }
      return;
    }
    if (op.t === 'mk-complaint') { notify(d.ok ? '📮 민원이 접수됐어요' : `📮 ${d.msg}`); return; }
    if (op.t === 'mk-land-list') {
      if (!d.ok) { farm.givePlot({ lv: op.lv, hv: op.hv }); notify(`🏢 ${d.msg}`); } else notify('🏢 밭을 부동산에 내놓았어요');
      return;
    }
    if (op.t === 'mk-land-buy') {
      if (d.ok && d.land && farm.givePlot(d.land)) { onLand?.(); notify(`🏢 밭을 샀어요 -${d.cost ?? op.cost}P`); }
      else { wallet.points += op.cost; notify(`🏢 ${d.msg || '밭을 사지 못했어요'}`); }
      return;
    }
    if (op.t === 'mk-land-cancel') {
      if (d.ok && d.land) { farm.givePlot(d.land); notify('🏢 내놓은 밭을 거둬들였어요'); } else notify(`🏢 ${d.msg}`);
      return;
    }
    if (op.t === 'mk-list') {
      if (!d.ok) { farm.giveItem(op.id, op.grade, op.qty); notify(`🧺 ${d.msg}`); } else { notify(`🧺 ${ITEMS[op.id].name} ${op.qty}개를 장터에 내놓았어요`); onListed?.(ITEMS[op.id].kind); }
    } else if (op.t === 'mk-buy') {
      if (d.ok && d.got) {
        farm.giveItem(d.got.id, d.got.grade, d.got.qty);
        wallet.points += Math.max(0, op.cost - (d.cost ?? op.cost));   // 일부만 샀으면 남은 돈 돌려받음
        notify(`🧺 ${ITEMS[d.got.id]?.name ?? '물건'} ${d.got.qty}개를 샀어요 -${d.cost}P`);
      } else { wallet.points += op.cost; notify(`🧺 ${d.msg}`); }
    } else if (op.t === 'mk-cancel') {
      if (d.ok && d.got) { farm.giveItem(d.got.id, d.got.grade, d.got.qty); notify(`🧺 ${ITEMS[d.got.id]?.name ?? '물건'} ${d.got.qty}개를 거둬들였어요`); } else notify(`🧺 ${d.msg}`);
    }
  }
  // n: 떠돌이 상인이 사 간 개수(서버가 적는다). 사용자끼리 사고판 것에는 없다
  function applyMail(mail) {
    let traded = 0, last = '';
    for (const m of Array.isArray(mail) ? mail : []) {
      if (!m || typeof m.id !== 'string') continue;
      if (!ack.includes(m.id)) ack.push(m.id);
      if (seen.includes(m.id) || !Number.isInteger(m.pts) || m.pts < 0) continue;
      seen.push(m.id); if (seen.length > 60) seen.shift();
      wallet.points += m.pts; if (m.pts) onSold?.(String(m.text ?? ''));
      notify(last = typeof m.text === 'string' ? m.text.slice(0, 80) : `🧺 +${m.pts}P`);
      if (Number.isInteger(m.n) && m.n > 0 && m.n <= QTY_MAX) traded += m.n;
      onChange();
    }
    const more = traded && onTraded?.(traded);
    if (more) notify(last + more);
    if (ack.length) setTimeout(refresh, 400);
  }

  const snapshot = () => ({ pending, seen });
  function restore(s) {
    const ok = (o) => o && /^[0-9a-z]{4,16}$/.test(o.rid) && ((o.t === 'mk-stall-rent' && Number.isInteger(o.slot) && Number.isInteger(o.cost)) || (o.t === 'mk-complaint' && typeof o.text === 'string') || (o.t === 'mk-list' && ITEMS[o.id] && Number.isInteger(o.grade) && Number.isInteger(o.qty) && Number.isInteger(o.price))
      || ((o.t === 'mk-buy') && typeof o.lid === 'string' && Number.isInteger(o.n) && Number.isInteger(o.cost)) || (o.t === 'mk-cancel' && typeof o.lid === 'string')
      || (o.t === 'mk-land-list' && Number.isInteger(o.price) && Number.isInteger(o.lv) && Number.isInteger(o.hv)) || (o.t === 'mk-land-buy' && typeof o.lid === 'string' && Number.isInteger(o.cost)) || (o.t === 'mk-land-cancel' && typeof o.lid === 'string'));
    pending = (Array.isArray(s?.pending) ? s.pending : []).filter(ok).slice(0, 20)
      .map((o) => (o.t === 'mk-land-list' && o.u !== LAND_UNIT ? { ...o, hv: landHv(o.lv, o.hv), u: LAND_UNIT } : o));   // 옛 점수로 저장된 밭
    seen = (Array.isArray(s?.seen) ? s.seen : []).filter((x) => typeof x === 'string').slice(-60);
  }
  return { get hasLow() { return hasLow(); }, list, buy, cancel, landList, landBuy, landCancel, onMessage, sync, refresh, sellable, clock, fairClock, rentStall, complain, setVenue: (v) => { venue = v === 'general' ? 'general' : 'fair'; }, itemsOf: (v) => items.filter((l) => (l.venue === 'general' ? 'general' : 'fair') === v), get venue() { return venue; }, get rent() { return rent; }, get myRent() { return myRent(); }, get complaints() { return complaints; }, soldToday: (id) => (Number.isInteger(sold[id]) ? sold[id] : 0), snapshot, restore, connected, get items() { return items; }, get lands() { return lands; }, get landsOut() { return landsOut(); }, get landLack() { return landLack(); }, get pending() { return pending; } };
}
