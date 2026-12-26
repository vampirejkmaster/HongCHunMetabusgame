// 종묘사: 두촌농협에 들어가면 열리는 창. 포인트로 퇴비·멀칭 비닐·작물 씨앗·도구를 산다.
import { SHOP, SHOP_CATS, CROPS, TILL_SEC, isInSeason, cropsInSeason, yieldOf, sprinklerCount, SPRK_MAX } from './farm-rules.js';

const SEASON_NAME = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
const cropSeasons = (id) => CROPS[id].seasons.map((s) => SEASON_NAME[s]).join('·');

export function createShop(farm, trade, body, toast, onChange, getSeason = () => 'summer') {
  const owned = (it) => (it.sprinkler ? sprinklerCount(farm.state) : it.crop ? farm.state.seeds[it.crop] : farm.state.items[it.id]);
  function buy(it) {
    if (it.sprinkler) {                                  // 밭 사이에 바로 설치된다. 최대 5개
      if (sprinklerCount(farm.state) >= SPRK_MAX) return `스프링쿨러는 밭 2개당 1개, 최대 ${SPRK_MAX}개까지 설치할 수 있어요`;
      if (farm.buySprinkler(trade.wallet) < 0) return `포인트가 모자라요 (${it.price}P 필요)`;
      onChange();
      return `🚿 스프링쿨러를 밭 사이에 설치했어요 (-${it.price}P)`;
    }
    if (trade.wallet.points < it.price) return `포인트가 모자라요 (${it.price}P 필요)`;
    trade.wallet.points -= it.price;
    if (it.crop) farm.state.seeds[it.crop]++; else farm.state.items[it.id]++;
    onChange();
    return `${it.emoji} ${it.name}을(를) 샀어요 (-${it.price}P)`;
  }
  function detail(it) {
    if (it.sprinkler) return ` · 밭 2개 사이에 설치돼 자동으로 물을 줘요 · 게임 시간 10일 뒤 사라져요 · 가진 것 ${sprinklerCount(farm.state)}/${SPRK_MAX}개`;
    if (it.tool) return ` · 밭을 ${TILL_SEC}초에 갈아요 · 부서질 확률 ${Math.round(it.breakRate * 100)}%`;
    if (it.crop) return ` · 제철 ${cropSeasons(it.crop)}${isInSeason(it.crop, getSeason()) ? ' (지금 제철)' : ' (지금은 제철이 아니에요)'} · 수확 ${yieldOf(it.crop, !isInSeason(it.crop, getSeason()))}개`;
    return '';
  }
  let tab = 'seed';
  function render() {
    const season = getSeason();
    const tabs = document.createElement('div'); tabs.className = 'tabs'; tabs.setAttribute('role', 'tablist');
    for (const c of SHOP_CATS) {
      const t = document.createElement('button'); t.type = 'button'; t.textContent = c.name; t.dataset.tab = c.id;
      t.setAttribute('role', 'tab'); t.setAttribute('aria-selected', String(c.id === tab));
      t.classList.toggle('on', c.id === tab);
      t.onclick = () => { tab = c.id; render(); };
      tabs.append(t);
    }
    const tip = document.createElement('p'); tip.className = 'hint small';
    tip.textContent = tab === 'seed'
      ? `지금은 ${SEASON_NAME[season]}이에요. 제철 씨앗: ${cropsInSeason(season).map((id) => CROPS[id].emoji + CROPS[id].name).join(' ') || '없음'} (제철 씨앗을 맨 위에 보여 줘요)`
      : '';
    // 씨앗 탭은 지금 제철인 작물을 맨 위로
    const list = SHOP.filter((it) => it.cat === tab).sort((a, b) => (tab === 'seed' ? isInSeason(b.crop, season) - isInSeason(a.crop, season) : 0));
    body.replaceChildren(tabs, ...(tab === 'seed' ? [tip] : []), ...list.map((it) => {
      const row = document.createElement('div'); row.className = 'trow';
      const info = document.createElement('div'); info.style.flex = '1';
      const n = document.createElement('b'); n.textContent = `${it.cat === 'tool' ? '' : it.emoji + ' '}${it.name}${it.crop && isInSeason(it.crop, season) ? ' ⭐제철' : ''}`;
      const s = document.createElement('small');
      s.textContent = `${it.price}P` + (it.sprinkler ? '' : ` · 가진 것 ${owned(it)}개`) + detail(it);
      info.append(n, s);
      const btns = document.createElement('div'); btns.className = 'btns';
      const b = document.createElement('button'); b.type = 'button'; b.textContent = '사기'; b.dataset.buy = it.id;
      b.onclick = () => { toast(buy(it), 1800); render(); };
      btns.append(b);
      if (it.cat === 'tool') { const pic = document.createElement('span'); pic.className = 'shop-pic'; pic.innerHTML = it.tool ? `<img src="assets/images/tool-${it.id}.webp" alt="" width="60" height="60">` : it.emoji; row.append(pic); }
      row.append(info, btns);
      return row;
    }));
  }
  return { render, get tab() { return tab; } };
}
