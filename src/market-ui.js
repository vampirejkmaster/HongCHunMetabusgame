// 🧺 5일장 창 화면
import { ITEMS, GRADES } from './items.js';
import { PRICE_MIN, PRICE_MAX, QTY_MAX, untilText, OPEN_RULE_TEXT, merchantPrice, bulkPay, BULK_FULL, BULK_MID, CROP_IDS, isLow } from './market-rules.js';

const gradeName = (g) => (g < 0 ? '낱개' : GRADES[g]);
const clockText = (c, venue) => {
  if (venue === 'general') return `🟢 일반 시장은 언제나 열려 있어요 · 팔리는 속도는 5일장보다 느리고 값은 시세까지예요`;
  return c.open ? `🟢 장이 섰어요! 앞으로 약 ${untilText(c.ms)}` : `🔴 장이 닫혔어요. ${untilText(c.ms)} 뒤에 다시 열려요 (${OPEN_RULE_TEXT})`;
};

export function createMarketUI(market, wallet, bodyEl, toast) {
  let tab = 'buy', pick = null, qty = 1, price = 10;
  const choose = (id, grade) => { pick = { id, grade, venue: market.venue }; price = Math.min(PRICE_MAX, Math.max(PRICE_MIN, merchantPrice(id, grade, market.venue))); qty = 1; };   // 고르면 상인이 사 가는 값으로 맞춰 둔다

  // 일반 시장 상인에게 작물을 많이 팔면 값이 내려가요: 오늘 판 개수와, 지금 내놓으면 실제로 받을 돈을 알려 줘요
  function bulkNote() {
    if (market.venue !== 'general' || !CROP_IDS.includes(pick.id) || price > merchantPrice(pick.id, pick.grade, 'general')) return '';
    const sold = market.soldToday(pick.id);
    const waiting = market.itemsOf('general').filter((l) => l.mine && l.id === pick.id && l.price <= merchantPrice(l.id, l.grade, 'general')).reduce((s, l) => s + l.qty, 0);
    const pay = bulkPay(price, qty, sold + waiting);
    return `<p class="hint small">📉 오늘 상인에게 판 ${ITEMS[pick.id].name} <b>${sold}개</b>${waiting ? ` (팔리는 중 ${waiting}개)` : ''} · 하루 ${BULK_FULL}개까지 제값, ${BULK_MID}개까지 0.7배, 그 뒤 0.5배${pay < qty * price ? `<br>상인이 사 가면 <b>약 ${pay}P</b>를 받아요${waiting ? ' (먼저 팔리는 순서에 따라 달라질 수 있어요)' : ''}` : ''}</p>`;
  }

  function render() {
    const c = market.clock();
    const stock = market.sellable();
    if (!pick || !stock.some((e) => e.id === pick.id && e.grade === pick.grade)) { if (stock[0]) choose(stock[0].id, stock[0].grade); else pick = null; }
    else if (pick.venue !== market.venue) choose(pick.id, pick.grade);   // 5일장 ↔ 일반 시장: 값 한도가 달라요
    const have = pick ? stock.find((e) => e.id === pick.id && e.grade === pick.grade).qty : 0;
    qty = Math.max(1, Math.min(qty, have, QTY_MAX));
    const venue = market.venue;
    let html = `<p class="hint"><b>${clockText(c, venue)}</b></p>
      ${venue === 'fair' && !market.myRent ? '<p class="hint">🪧 이번 5일장 좌판을 신청하지 않아서 물건을 올려 팔 수는 없어요. 사기와 구경만 돼요. (홍천군청 좌판 창구에서 신청)</p>' : ''}
      <div class="tabs"><button data-tab="buy" class="${tab === 'buy' ? 'on' : ''}">사기</button><button data-tab="sell" class="${tab === 'sell' ? 'on' : ''}">팔기</button></div>
      <p class="hint">💰 내 포인트 <b>${wallet.points}P</b></p>`;
    if (!market.connected()) html += '<p class="hint">🔌 장터는 서버에 연결돼 있을 때만 열려요. 지금은 연결되지 않았어요.</p>';
    if (market.pending.length) html += `<p class="hint small">⏳ 처리 중인 일 ${market.pending.length}건 (연결되면 마저 처리돼요)</p>`;
    if (tab === 'buy') {
      const rows = market.itemsOf(venue).filter((l) => !l.mine && !isLow(l.id, l.grade));
      html += rows.length ? rows.map((l) => `<div class="trow"><span class="emoji">${ITEMS[l.id]?.emoji ?? '📦'}</span>
          <div><b>${ITEMS[l.id]?.name ?? l.id} ×${l.qty} <small>(${gradeName(l.grade)})</small></b><small>${l.seller} · 개당 ${l.price}P</small></div>
          <div class="btns"><button data-buy="${l.lid}" data-n="1" ${!c.open || wallet.points < l.price ? 'disabled' : ''}>1개</button>
          <button data-buy="${l.lid}" data-n="all" ${!c.open || wallet.points < l.price * l.qty ? 'disabled' : ''}>모두</button></div></div>`).join('')
        : '<p class="hint">지금 올라온 물건이 없어요. 장이 서는 시간에 다시 와 주세요.</p>';
    } else {
      html += `<div class="sell-form">
        <p class="hint">창고에서 내놓을 물건</p>${market.hasLow ? '<p class="hint small">🎁 하 품질 작물은 팔 수 없어요. 아래 메뉴의 📦 창고에서 기부해요</p>' : ''}
        <div class="tabs stock">${stock.length ? stock.map((e) => `<button data-pick="${e.id}|${e.grade}" data-kind="${ITEMS[e.id].kind}" class="${pick && pick.id === e.id && pick.grade === e.grade ? 'on' : ''}">${ITEMS[e.id].emoji} ${ITEMS[e.id].name}<small>${gradeName(e.grade)} · ${e.qty}${ITEMS[e.id].kind === 'fish' ? '마리' : '개'}</small></button>`).join('') : '<span class="hint">창고에 팔 물건이 없어요</span>'}</div>
        ${pick ? `<p class="hint">${venue === 'fair' ? '5일장 시세' : '일반 시장 시세'} <b>${merchantPrice(pick.id, pick.grade, venue)}P</b> · ${ITEMS[pick.id].name} ${gradeName(pick.grade)} (떠돌이 상인은 이 값까지만 사 가요${ITEMS[pick.id].kind === 'crop' ? '. 품질이 좋을수록 값이 올라요' : ''})</p>
        <div class="srow qty"><span>개수</span><button data-q="-10" aria-label="10개 빼기">−10</button><button data-q="-1" aria-label="1개 빼기">−</button><b>${qty}</b><button data-q="1" aria-label="1개 더하기">＋</button><button data-q="10" aria-label="10개 더하기">＋10</button></div>
        <div class="srow price"><span>개당 가격</span><button data-p="-1">−</button><b>${price}P</b><button data-p="1">＋</button></div>
        ${price > merchantPrice(pick.id, pick.grade, venue) ? '<p class="hint small">상인이 쳐주는 값보다 비싸서 다른 이웃이 살 때까지 기다려야 해요.</p>' : ''}
        ${bulkNote()}
        <button class="primary" data-sell ${!c.open || !market.connected() || (venue === 'fair' && !market.myRent) ? 'disabled' : ''}>${!c.open ? '장이 닫혀 있어요' : venue === 'fair' && !market.myRent ? '좌판을 신청해야 팔 수 있어요' : `내놓기 (합계 ${qty * price}P)`}</button>` : ''}</div>`;
      // 하 품질 판매를 막기 전에 내놓은 것은 팔리지 않으니, 다른 시장에 내놓은 것까지 여기서 거둘 수 있게 보여 준다
      const mine = [...market.itemsOf(venue).filter((l) => l.mine), ...market.itemsOf(venue === 'general' ? 'fair' : 'general').filter((l) => l.mine && isLow(l.id, l.grade))];
      html += '<h4>내 판매중</h4>' + (mine.length ? mine.map((l) => `<div class="trow"><span class="emoji">${ITEMS[l.id]?.emoji ?? '📦'}</span>
          <div><b>${ITEMS[l.id]?.name ?? l.id} ×${l.qty} · 개당 ${l.price}P</b><small>${isLow(l.id, l.grade) ? '하 품질은 이제 팔리지 않아요. 거둬서 창고에서 기부해요' : `${gradeName(l.grade)} · 구매자를 기다리는 중`}</small></div>
          <div class="btns"><button data-cancel="${l.lid}">거두기</button></div></div>`).join('') : '<p class="hint small">판매 중인 물건이 없어요.</p>');
    }
    bodyEl.innerHTML = html;
  }

  const say = (r) => toast(r.msg, 2200);
  bodyEl.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.tab) { tab = d.tab; market.refresh(); }
    else if (d.buy) say(market.buy(d.buy, d.n === 'all' ? 'all' : Number(d.n)));
    else if (d.pick) { const [id, g] = d.pick.split('|'); choose(id, Number(g)); }
    else if (d.q) qty = qty === 1 && d.q === '10' ? 10 : qty + Number(d.q);   // 1에서 ＋10은 11이 아니라 10
    else if (d.p) price = Math.min(PRICE_MAX, Math.max(PRICE_MIN, price + Number(d.p)));
    else if (d.sell !== undefined && pick) { const r = market.list(pick.id, pick.grade, qty, price); say(r); if (r.ok) qty = 1; }
    else if (d.cancel) say(market.cancel(d.cancel));
    render();
  });
  return { render, openSell() { tab = 'sell'; }, get state() { return { tab, qty, price, pickKind: pick && ITEMS[pick.id].kind, limit: pick ? merchantPrice(pick.id, pick.grade, market.venue) : 0 }; } };
}
