// 📦 창고 창 화면: 작물·물고기를 종류별로 묶어 품질(하·중·상·최상)별 개수를 보여 줘요. 하 품질 작물은 여기서 기부해요.
import { ITEMS, KINDS, GRADES } from './items.js';
import { isLow } from './market-rules.js';
import { GIFT_UNDER } from './farm-rules.js';
import { PILE, charmSeen } from './growth-rules.js';

export function createWarehouseUI(farm, wallet, bodyEl, onGive) {      // onGive(작물, 개수): 하 품질 작물을 기부한다. 답례를 받았으면 창에 남겨 둘 글을 돌려준다
  let kind = 'all', note = '';
  function render() {
    const all = farm.warehouse();
    const list = all.filter((e) => kind === 'all' || ITEMS[e.id].kind === kind);
    const tabs = [['all', '전체'], ...Object.entries(KINDS).map(([k, v]) => [k, `${v.emoji} ${v.name}`])];
    let html = `<div class="tabs">${tabs.map(([k, n]) => `<button data-kind="${k}" class="${kind === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    if (note) html += `<p class="hint gift" role="status">${note}</p>`;
    if (all.some((e) => isLow(e.id, e.grade))) {
      const { every, pts, day } = PILE.give, c = charmSeen(farm.growth.charm, Date.now());
      html += `<p class="hint">🎁 하 품질 작물은 시장에서 팔 수 없어요. <b>우리 면 나눔 창고</b>에 기부하면 이웃과 나눠요. ${c.give >= day ? '<b>오늘 기부 점수는 다 받았어요.</b> 지금 더 기부해도 매력은 오르지 않아요' : `${every}개마다 💛 매력 +${pts}점 (오늘 ${c.give}/${day}점 · 지금 ${c.giveLeft}개 모임)`}</p>`;
      if (farm.giftReady(wallet.points)) html += `<p class="hint gift">🌱 돈이 ${GIFT_UNDER}P보다 적을 때 기부하면 <b>씨앗 1개·퇴비 1개·비닐 2장</b>을 답례로 드려요 (하루 1번)</p>`;
    }
    const ids = [...new Set(list.map((e) => e.id))];
    html += ids.length ? ids.map((id) => {
      const it = ITEMS[id], rows = list.filter((e) => e.id === id), total = rows.reduce((s, e) => s + e.qty, 0), low = rows.find((e) => isLow(id, e.grade))?.qty ?? 0;
      return `<div class="trow"><span class="emoji">${it.emoji}</span><div><b>${it.name} ${total}개</b>
        <small>${rows.map((e) => `${e.grade < 0 ? '낱개' : GRADES[e.grade]} ${e.qty}`).join(' · ')}</small></div>${low ? `<div class="btns">${low > 10 ? `<button data-give="${id}" data-n="10" aria-label="${it.name} 하 품질 10개 기부">10개 기부</button>` : ''}<button data-give="${id}" data-n="${low}" aria-label="${it.name} 하 품질 ${low}개 모두 기부">모두 기부</button></div>` : ''}</div>`;
    }).join('') : '<p class="hint">창고가 비어 있어요. 밭에서 수확하면 여기에 쌓여요.</p>';
    bodyEl.innerHTML = html;
  }
  bodyEl.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.give) { note = onGive(b.dataset.give, Number(b.dataset.n)) || note; render(); } else if (b?.dataset.kind) { kind = b.dataset.kind; render(); }
  });
  return { render() { note = ''; render(); } };
}
