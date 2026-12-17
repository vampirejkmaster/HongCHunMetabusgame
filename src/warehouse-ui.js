// 📦 창고 창 화면: 작물·물고기를 종류별로 묶어 품질(하·중·상·최상)별 개수를 보여 줘요.
import { ITEMS, KINDS, GRADES } from './items.js';

export function createWarehouseUI(farm, bodyEl) {
  let kind = 'all';
  function render() {
    const all = farm.warehouse();
    const list = all.filter((e) => kind === 'all' || ITEMS[e.id].kind === kind);
    const tabs = [['all', '전체'], ...Object.entries(KINDS).map(([k, v]) => [k, `${v.emoji} ${v.name}`])];
    let html = `<div class="tabs">${tabs.map(([k, n]) => `<button data-kind="${k}" class="${kind === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    const ids = [...new Set(list.map((e) => e.id))];
    html += ids.length ? ids.map((id) => {
      const it = ITEMS[id], rows = list.filter((e) => e.id === id), total = rows.reduce((s, e) => s + e.qty, 0);
      return `<div class="trow"><span class="emoji">${it.emoji}</span><div><b>${it.name} ${total}개</b>
        <small>${rows.map((e) => `${e.grade < 0 ? '낱개' : GRADES[e.grade]} ${e.qty}`).join(' · ')}</small></div></div>`;
    }).join('') : '<p class="hint">창고가 비어 있어요. 밭에서 수확하면 여기에 쌓여요.</p>';
    bodyEl.innerHTML = html;
  }
  bodyEl.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-kind]');
    if (b) { kind = b.dataset.kind; render(); }
  });
  return { render };
}
