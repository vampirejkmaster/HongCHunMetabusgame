// 종묘사: 터미널 창 안의 탭. 포인트로 퇴비·멀칭 비닐·씨앗·도구를 산다.
import { SHOP, TILL_SEC } from './farm-rules.js';

export function createShop(farm, trade, body, toast, onChange) {
  const owned = (it) => (it.id === 'seed' ? farm.state.seeds.corn : farm.state.items[it.id]);
  function buy(it) {
    if (trade.wallet.points < it.price) return `포인트가 모자라요 (${it.price}P 필요)`;
    trade.wallet.points -= it.price;
    if (it.id === 'seed') farm.state.seeds.corn++; else farm.state.items[it.id]++;
    onChange();
    return `${it.emoji} ${it.name}을(를) 샀어요 (-${it.price}P)`;
  }
  function render() {
    body.replaceChildren(...SHOP.map((it) => {
      const row = document.createElement('div'); row.className = 'trow';
      const info = document.createElement('div'); info.style.flex = '1';
      const n = document.createElement('b'); n.textContent = `${it.emoji} ${it.name}`;
      const s = document.createElement('small');
      s.textContent = `${it.price}P · 가진 것 ${owned(it)}개` + (it.tool ? ` · 밭을 ${TILL_SEC}초에 갈아요 · 부서질 확률 ${Math.round(it.breakRate * 100)}%` : '');
      info.append(n, s);
      const btns = document.createElement('div'); btns.className = 'btns';
      const b = document.createElement('button'); b.type = 'button'; b.textContent = '사기';
      b.onclick = () => { toast(buy(it), 1800); render(); };
      btns.append(b);
      row.append(info, btns);
      return row;
    }));
  }
  return { render };
}
