// 종묘사: 두촌농협에 들어가면 열리는 창. 포인트로 퇴비·멀칭 비닐·작물 씨앗·도구를 산다.
import { SHOP, SHOP_CATS, CROPS, TILL_SEC, isInSeason, cropsInSeason, yieldOf, sprinklerCount, SPRK_MAX, SPRK_SEC, TILL_SEC_HAND } from './farm-rules.js';

const SEASON_NAME = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
const cropSeasons = (id) => CROPS[id].seasons.map((s) => SEASON_NAME[s]).join('·');

// 도구는 사기 전에 무엇에 쓰는지 알려 준다
const TOOL_INFO = {
  shovel: '흙을 떠서 뒤집는 농기구예요. 값이 가장 싸지만 잘 부서져요.',
  fork: '뾰족한 날로 돌과 풀을 걷어 내는 농기구예요. 값도 튼튼함도 중간이에요.',
  hoe: '흙을 내리찍어 잘게 부수는 농기구예요. 가장 튼튼해서 오래 써요.',
  sprinkler: '밭 2칸 사이에 세워 두면 <b>물을 저절로 줘요</b>. 물 주기를 누르지 않아도 돼요.',
};
const BEST_TOOL = 'hoe';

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
  let tab = 'seed', look = null, sprinklerSeen = false;      // look: 설명을 보고 있는 도구
  const picOf = (it) => (it.tool ? `<img src="assets/images/tool-${it.id}.webp" alt="" width="60" height="60">` : it.emoji);
  // 도구 설명 창: 무엇에 쓰는지 읽고 나서 산다
  function lookView(it) {
    const box = document.createElement('div'); box.className = 'tool-look';
    const short = it.price - trade.wallet.points;
    const facts = it.sprinkler
      ? ['💧 물을 알맞게 줘서 품질이 <b>상</b>이나 <b>최상</b>이 돼요', `⏳ 실제 시간 ${Math.round(SPRK_SEC / 3600)}시간 뒤에 사라져요`, `🚿 가진 것 ${owned(it)}/${SPRK_MAX}개`]
      : [`⏱️ 돌밭을 <b>${TILL_SEC}초</b>에 갈아요 (맨손은 ${TILL_SEC_HAND}초)`, `💥 10번 갈면 <b>${Math.round(it.breakRate * 10)}번쯤</b> 부서져요. 부서지면 새로 사요`, `🎒 가진 것 ${owned(it)}개`];
    if (short > 0) facts.push(`💰 지금 ${trade.wallet.points}P 있어요. <b>${short}P</b> 더 모으면 살 수 있어요`);
    box.innerHTML = `<span class="shop-pic">${picOf(it)}</span><h3>${it.name} · ${it.price}P${it.id === BEST_TOOL ? ' <em>추천</em>' : ''}</h3><p>${TOOL_INFO[it.id]}</p><ul>${facts.map((f) => `<li>${f}</li>`).join('')}</ul>
      <div class="btns2"><button type="button" class="primary" data-buy="${it.id}"${short > 0 ? ' disabled' : ''}>${it.price}P로 사기</button><button type="button" data-back>${it.sprinkler ? '알겠어요' : '다른 도구 보기'}</button></div>`;
    box.querySelector('[data-buy]').onclick = () => { toast(buy(it), 1800); look = null; render(); };
    box.querySelector('[data-back]').onclick = () => { look = null; render(); };
    return box;
  }
  function render() {
    const season = getSeason();
    const tabs = document.createElement('div'); tabs.className = 'tabs'; tabs.setAttribute('role', 'tablist');
    for (const c of SHOP_CATS) {
      const t = document.createElement('button'); t.type = 'button'; t.textContent = c.name; t.dataset.tab = c.id;
      t.setAttribute('role', 'tab'); t.setAttribute('aria-selected', String(c.id === tab));
      t.classList.toggle('on', c.id === tab);
      t.onclick = () => { tab = c.id; look = null; render(); };
      tabs.append(t);
    }
    if (look) { body.replaceChildren(tabs, lookView(SHOP.find((it) => it.id === look))); return; }
    const tip = document.createElement('p'); tip.className = 'hint small';
    tip.textContent = tab === 'seed'
      ? `지금은 ${SEASON_NAME[season]}이에요. 제철 씨앗: ${cropsInSeason(season).map((id) => CROPS[id].emoji + CROPS[id].name).join(' ') || '없음'} (제철 씨앗을 맨 위에 보여 줘요)`
      : '';
    // 씨앗 탭은 지금 제철인 작물을 맨 위로
    const list = SHOP.filter((it) => it.cat === tab).sort((a, b) => (tab === 'seed' ? isInSeason(b.crop, season) - isInSeason(a.crop, season) : 0));
    body.replaceChildren(tabs, ...(tab === 'seed' ? [tip] : []), ...list.map((it) => {
      const row = document.createElement('div'); row.className = 'trow';
      const info = document.createElement('div'); info.style.flex = '1';
      const n = document.createElement('b'); n.textContent = `${it.cat === 'tool' ? '' : it.emoji + ' '}${it.name}${it.crop && isInSeason(it.crop, season) ? ' ⭐제철' : ''}${it.id === BEST_TOOL ? ' ⭐추천' : ''}`;
      const s = document.createElement('small');
      s.textContent = `${it.price}P` + (it.sprinkler ? '' : ` · 가진 것 ${owned(it)}개`) + detail(it);
      info.append(n, s);
      const btns = document.createElement('div'); btns.className = 'btns';
      const b = document.createElement('button'); b.type = 'button';
      if (it.cat === 'tool') {
        if (it.tool) row.dataset.tool = it.id;
        b.textContent = '설명 보기'; b.dataset.look = it.id;
        b.onclick = () => { look = it.id; if (it.sprinkler) sprinklerSeen = true; render(); };
      } else {
        b.textContent = '사기'; b.dataset.buy = it.id;
        b.onclick = () => { toast(buy(it), 1800); render(); };
      }
      btns.append(b);
      if (it.cat === 'tool') { const pic = document.createElement('span'); pic.className = 'shop-pic'; pic.innerHTML = picOf(it); row.append(pic); }
      row.append(info, btns);
      return row;
    }));
  }
  return { open() { look = null; render(); }, get tab() { return tab; }, get look() { return look; }, get sprinklerSeen() { return sprinklerSeen; } };
}
