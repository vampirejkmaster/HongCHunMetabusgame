// 종묘사: 두촌농협에 들어가면 열리는 창. 포인트로 퇴비·멀칭 비닐·작물 씨앗·도구를 산다.
import { SHOP, CROPS, TILL_SEC, isInSeason } from './farm-rules.js';

const SEASON_NAME = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
const cropSeasons = (id) => CROPS[id].seasons.map((s) => SEASON_NAME[s]).join('·');

export function createShop(farm, trade, body, toast, onChange, getSeason = () => 'summer') {
  const owned = (it) => (it.crop ? farm.state.seeds[it.crop] : farm.state.items[it.id]);
  function buy(it) {
    if (trade.wallet.points < it.price) return `포인트가 모자라요 (${it.price}P 필요)`;
    trade.wallet.points -= it.price;
    if (it.crop) farm.state.seeds[it.crop]++; else farm.state.items[it.id]++;
    onChange();
    return `${it.emoji} ${it.name}을(를) 샀어요 (-${it.price}P)`;
  }
  function detail(it) {
    if (it.tool) return ` · 밭을 ${TILL_SEC}초에 갈아요 · 부서질 확률 ${Math.round(it.breakRate * 100)}%`;
    if (it.crop) return ` · 제철 ${cropSeasons(it.crop)}${isInSeason(it.crop, getSeason()) ? ' (지금 제철)' : ' (지금은 제철이 아니라 더디고 적게 나요)'}`;
    return '';
  }
  function render() {
    body.replaceChildren(...SHOP.map((it) => {
      const row = document.createElement('div'); row.className = 'trow';
      const info = document.createElement('div'); info.style.flex = '1';
      const n = document.createElement('b'); n.textContent = `${it.emoji} ${it.name}`;
      const s = document.createElement('small');
      s.textContent = `${it.price}P · 가진 것 ${owned(it)}개` + detail(it);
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
