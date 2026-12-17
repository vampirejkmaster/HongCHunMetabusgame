// 🧺 5일장 클라이언트: 서버 장터와 주고받는 일을 맡는다. THREE·DOM 을 쓰지 않는다.
// 안전장치: 물건·포인트는 요청을 보내는 순간 먼저 빼고(pending), 서버가 결과를 알려 주면 정산한다.
// 연결이 끊겨도 pending 은 저장돼 있다가 다시 접속하면 같은 번호(rid)로 다시 보낸다. 서버는 같은 rid 를 두 번 처리하지 않는다.
import { ITEMS } from './items.js';
import { marketClock, PRICE_MIN, PRICE_MAX, QTY_MAX, MAX_MY_LISTINGS } from './market-rules.js';

const rid = () => Array.from({ length: 10 }, () => Math.floor(Math.random() * 36).toString(36)).join('');
const SEND_GAP = 300;    // 서버가 요청 사이 간격을 요구한다(250ms)

export function createMarket({ farm, wallet, send, getRoom, notify, onChange }) {
  let pending = [];      // { rid, t:'mk-list'|'mk-buy'|'mk-cancel', ... }
  let seen = [];         // 이미 정산한 우편 번호 (같은 우편을 두 번 받지 않게)
  let items = [], serverOpen = null, ack = [];
  const queue = []; let timer = 0;

  function pump() {
    if (timer || !queue.length) return;
    const msg = queue.shift();
    if (!send(msg)) { queue.length = 0; return; }
    timer = setTimeout(() => { timer = 0; pump(); }, SEND_GAP);
  }
  const post = (msg) => { queue.push(msg); pump(); };
  const wire = (op) => (op.t === 'mk-list' ? { t: op.t, rid: op.rid, id: op.id, nm: ITEMS[op.id].name, grade: op.grade, qty: op.qty, price: op.price }
    : op.t === 'mk-buy' ? { t: op.t, rid: op.rid, lid: op.lid, n: op.n } : { t: op.t, rid: op.rid, lid: op.lid });

  const connected = () => getRoom() === 'duchon';
  const clock = (now = Date.now()) => marketClock(now);
  const sellable = () => farm.warehouse().filter((e) => (ITEMS[e.id].kind === 'crop' || ITEMS[e.id].kind === 'fish') && ITEMS[e.id].live);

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
    if (!connected()) return { ok: false, msg: '장터는 두촌면에서 서버에 연결돼야 열려요' };
    if (!clock().open) return { ok: false, msg: '장이 닫혀 있어요. 장이 서는 시간에 내놓아 주세요' };
    if (!Number.isInteger(qty) || qty < 1 || qty > QTY_MAX || !Number.isInteger(price) || price < PRICE_MIN || price > PRICE_MAX) return { ok: false, msg: `개수는 1~${QTY_MAX}, 가격은 ${PRICE_MIN}~${PRICE_MAX}P예요` };
    if (items.filter((l) => l.mine).length + pending.filter((o) => o.t === 'mk-list').length >= MAX_MY_LISTINGS) return { ok: false, msg: `한 번에 ${MAX_MY_LISTINGS}칸까지만 내놓을 수 있어요` };
    if (!farm.takeItem(id, grade, qty)) return { ok: false, msg: '창고에 물건이 모자라요' };
    addPending({ rid: rid(), t: 'mk-list', id, grade, qty, price });
    return { ok: true, msg: '장터에 내놓는 중이에요…' };
  }
  function buy(lid, n) {
    const l = items.find((x) => x.lid === lid && !x.mine);
    if (!connected()) return { ok: false, msg: '장터에 연결되지 않았어요' };
    if (!clock().open) return { ok: false, msg: '장이 닫혀 있어요' };
    if (!l) return { ok: false, msg: '이미 팔린 물건이에요' };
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

  // 서버 응답 처리
  function onMessage(d) {
    if (d.t === 'mk-list') {
      serverOpen = d.open; items = Array.isArray(d.items) ? d.items : [];
      applyMail(d.mail); onChange();
    } else if (d.t === 'mk-mail') applyMail(d.mail);
    else if (d.t === 'mk-changed') refresh();
    else if (d.t === 'mk-res') {
      if (d.retry) return;                       // 서버가 너무 빠르다고 돌려보냄: pending 그대로 두고 다음 접속·새로고침 때 다시 보낸다
      const i = pending.findIndex((o) => o.rid === d.rid);
      if (i < 0) return;
      const op = pending.splice(i, 1)[0];
      settle(op, d);
      onChange(); refresh();
    }
  }
  function settle(op, d) {
    if (op.t === 'mk-list') {
      if (!d.ok) { farm.giveItem(op.id, op.grade, op.qty); notify(`🧺 ${d.msg}`); } else notify(`🧺 ${ITEMS[op.id].name} ${op.qty}개를 장터에 내놓았어요`);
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
  function applyMail(mail) {
    for (const m of Array.isArray(mail) ? mail : []) {
      if (!m || typeof m.id !== 'string') continue;
      if (!ack.includes(m.id)) ack.push(m.id);
      if (seen.includes(m.id) || !Number.isInteger(m.pts) || m.pts < 0) continue;
      seen.push(m.id); if (seen.length > 60) seen.shift();
      wallet.points += m.pts;
      notify(typeof m.text === 'string' ? m.text.slice(0, 80) : `🧺 +${m.pts}P`);
      onChange();
    }
    if (ack.length) setTimeout(refresh, 400);
  }

  const snapshot = () => ({ pending, seen });
  function restore(s) {
    const ok = (o) => o && /^[0-9a-z]{4,16}$/.test(o.rid) && ((o.t === 'mk-list' && ITEMS[o.id] && Number.isInteger(o.grade) && Number.isInteger(o.qty) && Number.isInteger(o.price))
      || ((o.t === 'mk-buy') && typeof o.lid === 'string' && Number.isInteger(o.n) && Number.isInteger(o.cost)) || (o.t === 'mk-cancel' && typeof o.lid === 'string'));
    pending = (Array.isArray(s?.pending) ? s.pending : []).filter(ok).slice(0, 20);
    seen = (Array.isArray(s?.seen) ? s.seen : []).filter((x) => typeof x === 'string').slice(-60);
  }
  return { list, buy, cancel, onMessage, sync, refresh, sellable, clock, snapshot, restore, connected, get items() { return items; }, get pending() { return pending; } };
}
