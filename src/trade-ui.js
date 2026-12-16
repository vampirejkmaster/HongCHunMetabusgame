// 🧺 장터 창 화면
import { CROPS } from './farm.js';
import { PRICE_MIN, PRICE_MAX } from './trade.js';

export function createTradeUI(trade, bodyEl, toast) {
  let tab = 'buy';
  let crop = Object.keys(CROPS)[0];
  let qty = 1;
  let price = trade.ref[crop];

  const c = () => CROPS[crop];
  function render() {
    const have = trade.stock(crop);
    qty = Math.min(Math.max(1, qty), Math.max(1, have));
    let html = `<div class="tabs"><button data-tab="buy" class="${tab === 'buy' ? 'on' : ''}">사기</button><button data-tab="sell" class="${tab === 'sell' ? 'on' : ''}">팔기</button></div>
      <p class="hint">💰 내 포인트 <b>${trade.wallet.points}P</b> · ${c().emoji} 내 ${c().name} <b>${have}개</b></p>`;
    if (tab === 'buy') {
      const rows = trade.listings.filter((l) => !l.mine);
      html += rows.length ? rows.map((l) => `<div class="trow"><span class="emoji">${CROPS[l.crop].emoji}</span>
          <div><b>${CROPS[l.crop].name} ×${l.qty}</b><small>${l.seller} · 개당 ${l.price}P</small></div>
          <div class="btns"><button data-buy="${l.id}" data-n="1" ${trade.wallet.points < l.price ? 'disabled' : ''}>1개</button>
          <button data-buy="${l.id}" data-n="all" ${trade.wallet.points < l.price * l.qty ? 'disabled' : ''}>모두</button></div></div>`).join('')
        : '<p class="hint">지금 올라온 물건이 없어요. 조금 뒤에 다시 와 주세요.</p>';
    } else {
      html += `<div class="sell-form">
        <p class="hint">지금 시세 약 <b>${trade.ref[crop]}P</b> (시세의 1.15배를 넘으면 안 팔려요)</p>
        <div class="srow"><span>개수</span><button data-q="-1">−</button><b>${qty}</b><button data-q="1">＋</button></div>
        <div class="srow"><span>개당 가격</span><button data-p="-1">−</button><b>${price}P</b><button data-p="1">＋</button></div>
        <button class="primary" data-sell ${have < 1 ? 'disabled' : ''}>${have < 1 ? '내놓을 수확물이 없어요' : `내놓기 (합계 ${qty * price}P)`}</button></div>`;
      const mine = trade.listings.filter((l) => l.mine);
      html += '<h4>내 판매중</h4>' + (mine.length ? mine.map((l) => `<div class="trow"><span class="emoji">${CROPS[l.crop].emoji}</span>
          <div><b>${CROPS[l.crop].name} ×${l.qty} · 개당 ${l.price}P</b><small>${trade.sellable(l) ? '구매자를 기다리는 중' : '시세보다 비싸서 안 팔려요'}</small></div>
          <div class="btns"><button data-cancel="${l.id}">취소</button></div></div>`).join('') : '<p class="hint small">판매 중인 물건이 없어요.</p>');
    }
    bodyEl.innerHTML = html;
  }

  const say = (r) => toast(r.msg, 2200);
  bodyEl.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.tab) { tab = d.tab; price = trade.ref[crop]; }
    else if (d.buy) say(trade.buy(Number(d.buy), d.n === 'all' ? 'all' : Number(d.n)));
    else if (d.q) qty += Number(d.q);
    else if (d.p) price = Math.min(PRICE_MAX, Math.max(PRICE_MIN, price + Number(d.p)));
    else if (d.sell !== undefined) { const r = trade.sell(crop, qty, price); say(r); if (r.ok) qty = 1; }
    else if (d.cancel) say(trade.cancel(Number(d.cancel)));
    render();
  });
  return { render };
}
