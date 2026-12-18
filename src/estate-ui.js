// 🏢 부동산 창: ① 밭 사기(처음 밭 포함 최대 10개) ② 게시판(다른 사람이 내놓은 밭) ③ 내 밭 내놓기. 서버와 주고받는 일은 market.js 가 맡아요.
import { PLOT_COUNT, PLOT_PRICE, phaseOf } from './farm-rules.js';
import { LAND_GRADES, LAND_PRICE_MIN, LAND_PRICE_MAX, MAX_MY_LANDS } from './estate-rules.js';

export function createEstateUI(farm, market, wallet, bodyEl, toast) {
  let tab = 'buy', qty = 1, price = 10;
  const free = () => PLOT_COUNT - farm.owned;

  // 내 밭 모양: 2열×5행. 초록=내 밭, 노랑=이번에 살 밭, 회색=아직 잠긴 밭
  function shape() {
    const owned = farm.owned;
    const cells = Array.from({ length: PLOT_COUNT }, (_, i) => `<span class="plot-cell ${i < owned ? 'own' : i < owned + qty ? 'new' : 'lock'}">${i < owned ? '🌱' : i < owned + qty ? '＋' : '🔒'}</span>`);
    return `<div class="plot-shape">${cells.join('')}</div>`;
  }

  function render() {
    qty = Math.min(Math.max(1, qty), Math.max(1, free()));
    let html = `<p class="hint">💰 내 포인트 <b>${wallet.points}P</b> · 내 밭 <b>${farm.owned}/${PLOT_COUNT}</b>개</p>
      <div class="tabs"><button data-tab="buy" class="${tab === 'buy' ? 'on' : ''}">밭 사기</button><button data-tab="board" class="${tab === 'board' ? 'on' : ''}">게시판</button><button data-tab="sell" class="${tab === 'sell' ? 'on' : ''}">내 밭 내놓기</button></div>`;
    if (tab === 'buy') {
      html += shape();
      html += free() === 0 ? '<p class="hint">밭을 모두 가지고 있어요. (최대 10개)</p>'
        : `<p class="hint">밭 하나에 씨앗 하나로 같은 작물 12포기를 키워요. 몇 개를 살까요? (밭 하나 ${PLOT_PRICE}P)</p>
        <div class="srow"><span>개수</span><button data-q="-1">−</button><b>${qty}</b><button data-q="1">＋</button></div>
        <button class="primary" data-buy ${wallet.points < qty * PLOT_PRICE ? 'disabled' : ''}>밭 ${qty}개 사기 (${qty * PLOT_PRICE}P)</button>`;
    } else if (tab === 'board') {
      if (!market.connected()) html += '<p class="hint">🔌 게시판은 두촌면에서 서버에 연결돼 있을 때만 열려요. 지금은 연결되지 않았어요.</p>';
      const rows = market.lands.filter((l) => !l.mine);
      html += rows.length ? rows.map((l) => `<div class="trow"><span class="emoji">🌾</span>
          <div><b>${l.seller}의 밭 · ${l.price}P</b><small>${LAND_GRADES[l.lv] ?? LAND_GRADES[0]}</small></div>
          <div class="btns"><button data-landbuy="${l.lid}" ${wallet.points < l.price || free() === 0 ? 'disabled' : ''}>사기</button></div></div>`).join('')
        : '<p class="hint">지금 올라온 밭이 없어요.</p>';
    } else {
      html += `<p class="hint">작물을 심어 둔 밭은 내놓을 수 없어요. 팔리면 포인트가 우편으로 들어와요. (최대 ${MAX_MY_LANDS}개)</p>
        <div class="srow"><span>가격</span><button data-p="-5">−</button><b>${price}P</b><button data-p="5">＋</button></div>`;
      const now = Date.now() / 1000, st = farm.state;
      for (let i = 0; i < farm.owned; i++) {
        const p = st.plots[i], ph = phaseOf(p, now), ok = farm.canSellPlot(i);
        html += `<div class="trow"><span class="emoji">🌱</span><div><b>${i + 1}번 밭</b><small>${LAND_GRADES[p.lv] ?? LAND_GRADES[0]}${ok ? '' : (farm.owned <= 1 ? ' · 마지막 밭' : ' · 작물이 있어요')}</small></div>
          <div class="btns"><button data-sell="${i}" ${ok ? '' : 'disabled'}>내놓기</button></div></div>`;
      }
      const mine = market.lands.filter((l) => l.mine);
      html += '<h4>내가 내놓은 밭</h4>' + (mine.length ? mine.map((l) => `<div class="trow"><span class="emoji">🏷️</span><div><b>${l.price}P</b><small>${LAND_GRADES[l.lv] ?? LAND_GRADES[0]} · 구매자를 기다리는 중</small></div>
          <div class="btns"><button data-landcancel="${l.lid}">거두기</button></div></div>`).join('') : '<p class="hint small">내놓은 밭이 없어요.</p>');
    }
    if (market.pending.some((o) => o.t.startsWith('mk-land'))) html += '<p class="hint small">⏳ 처리 중인 일이 있어요 (연결되면 마저 처리돼요)</p>';
    bodyEl.innerHTML = html;
  }

  bodyEl.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.tab) { tab = d.tab; market.refresh(); }
    else if (d.q) qty += Number(d.q);
    else if (d.p) price = Math.min(LAND_PRICE_MAX, Math.max(LAND_PRICE_MIN, price + Number(d.p)));
    else if (d.buy !== undefined) {
      if (farm.buyPlots(qty, wallet)) { toast(`🏢 밭 ${qty}개를 샀어요! 이제 밭이 ${farm.owned}개예요 (-${qty * PLOT_PRICE}P)`, 2600); qty = 1; }
      else toast('밭을 살 수 없어요 (포인트가 모자라거나 이미 최대예요)', 2000);
    } else if (d.sell !== undefined) { const r = market.landList(Number(d.sell), price); toast(r.msg, 2400); }
    else if (d.landbuy) toast(market.landBuy(d.landbuy).msg, 2200);
    else if (d.landcancel) toast(market.landCancel(d.landcancel).msg, 2200);
    render();
  });
  return { render };
}
