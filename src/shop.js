// 종묘사: 두촌농협에 들어가면 열리는 창. 포인트로 퇴비·멀칭 비닐·작물 씨앗·도구를 산다.
import { SHOP, SHOP_CATS, CROPS, TILL_SEC, isInSeason, cropsInSeason, yieldOf, sprinklerCount, sprinklerRoom, sprinklerSpot, SPRK_NEED, SPRK_CHARM, needText, SPRK_SEC, TILL_SEC_HAND, GIFT_UNDER } from './farm-rules.js';
import { isLow } from './market-rules.js';
import { opensIn, SEASON_KO } from './game-season.js';
import { lackOf } from './growth-rules.js';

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
  // 스프링쿨러를 살 수 없는 까닭(포인트 말고). 살 수 있으면 ''
  const sprinklerLack = () => (lackOf(farm.pct, SPRK_NEED, farm.charmPct, SPRK_CHARM) ? `🌱 ${lackOf(farm.pct, SPRK_NEED, farm.charmPct, SPRK_CHARM)}` : sprinklerSpot(farm.state) < 0 ? '🚜 가진 밭 2칸에 1개씩 놓을 수 있어요. 지금은 놓을 자리가 없어요' : '');
  function buy(it) {
    if (it.sprinkler) {                                  // 밭 사이에 바로 설치된다
      if (sprinklerLack()) return sprinklerLack();
      if (farm.buySprinkler(trade.wallet) < 0) return `포인트가 모자라요 (${it.price}P 필요)`;
      onChange();
      return `🚿 스프링쿨러를 밭 사이에 설치했어요 (-${it.price}P)`;
    }
    if (it.crop && !isInSeason(it.crop, getSeason())) return '지금은 팔지 않는 씨앗이에요';      // 창을 열어 둔 채 계절이 바뀌었을 때
    if (trade.wallet.points < it.price) return `포인트가 모자라요 (${it.price}P 필요)`;
    trade.wallet.points -= it.price;
    if (it.crop) farm.state.seeds[it.crop]++; else farm.state.items[it.id]++;
    onChange();
    return `${it.emoji} ${it.name}을(를) 샀어요 (-${it.price}P)`;
  }
  function detail(it) {
    if (it.sprinkler) return ` · 물을 저절로 줘요 · ${needText(SPRK_NEED, SPRK_CHARM)}부터 · 가진 것 ${sprinklerCount(farm.state)}/${sprinklerRoom(farm.owned)}개`;
    if (it.crop) return ` · 수확 ${yieldOf(it.crop)}개`;
    return '';
  }
  let tab = 'seed', look = null, sprinklerSeen = false;      // look: 설명을 보고 있는 도구
  const picOf = (it, size) => (it.tool ? `<img src="assets/images/tool-${it.id}.webp" alt="" width="${size}" height="${size}">` : it.emoji);
  // 도구 설명 창: 무엇에 쓰는지 읽고 나서 산다
  function lookView(it) {
    const box = document.createElement('div'); box.className = 'tool-look';
    const short = it.price - trade.wallet.points, lack = it.sprinkler ? sprinklerLack() : '';
    const facts = it.sprinkler
      ? ['💧 물을 알맞게 줘서 좋은 품질이 나올 수 있어요. 대신 물 주기로 배우는 점수는 없어요', `⏳ 실제 시간 ${Math.round(SPRK_SEC / 3600)}시간 뒤에 사라져요`, `🚿 가진 밭 2칸에 1개씩 · 가진 것 ${owned(it)}/${sprinklerRoom(farm.owned)}개`]
      : [`⏱️ 돌밭을 <b>${TILL_SEC}초</b>에 갈아요 (맨손은 ${TILL_SEC_HAND}초)`, `💥 10번 갈면 <b>${Math.round(it.breakRate * 10)}번쯤</b> 부서져요. 부서지면 새로 사요`, `🎒 가진 것 ${owned(it)}개`];
    if (lack) facts.push(`<b>${lack}</b>`);
    if (short > 0) facts.push(`💰 지금 ${trade.wallet.points}P 있어요. <b>${short}P</b> 더 ${lack ? '모아야 해요' : '모으면 살 수 있어요'}`);
    box.innerHTML = `<span class="shop-pic">${picOf(it, 60)}</span><h3>${it.name} · ${it.price}P${it.id === BEST_TOOL ? ' <em>추천</em>' : ''}</h3><p>${TOOL_INFO[it.id]}</p><ul>${facts.map((f) => `<li>${f}</li>`).join('')}</ul>
      <div class="btns2"><button type="button" class="primary" data-buy="${it.id}"${short > 0 || lack ? ' disabled' : ''}>${it.price}P로 사기</button><button type="button" data-back>${it.sprinkler ? '알겠어요' : '다른 도구 보기'}</button></div>`;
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
      ? `지금은 ${SEASON_KO[season]}이에요. ${cropsInSeason(season).map((id) => CROPS[id].emoji + CROPS[id].name).join(' ')} 씨앗을 팔아요. 계절은 일주일마다 바뀌어요`
      : '';
    // 씨앗 탭은 지금 파는 씨앗을 맨 위로. 나머지는 잠긴 채 언제 나오는지 보여 준다
    const list = SHOP.filter((it) => it.cat === tab).sort((a, b) => (tab === 'seed' ? isInSeason(b.crop, season) - isInSeason(a.crop, season) : 0));
    const help = document.createElement('p'); help.className = 'hint gift';      // 돈도 팔 것도 없이 하 작물만 남은 사람에게 길을 알려 준다
    help.innerHTML = `🎁 돈이 ${GIFT_UNDER}P보다 적어요. <b>📦 창고</b>에서 하 품질 작물을 기부하면 씨앗 1개·퇴비 1개·비닐 2장을 받아요 (하루 1번)`;
    const poor = farm.giftReady(trade.wallet.points) && farm.warehouse().some((e) => isLow(e.id, e.grade));
    body.replaceChildren(tabs, ...(poor ? [help] : []), ...(tab === 'seed' ? [tip] : []), ...list.map((it) => {
      const row = document.createElement('div'); row.className = 'trow'; const wait = it.crop && opensIn(it.crop, Date.now());
      const info = document.createElement('div'); info.style.flex = '1';
      const n = document.createElement('b'); n.textContent = `${it.cat === 'tool' ? '' : it.emoji + ' '}${it.name}${it.id === BEST_TOOL ? ' ⭐추천' : ''}`;
      const s = document.createElement('small');
      s.textContent = wait ? `🔒 ${SEASON_KO[wait.season]}에 나와요 (${wait.days}일 뒤) · 가진 것 ${owned(it)}개` : `${it.price}P` + (it.sprinkler ? '' : ` · 가진 것 ${owned(it)}개`) + detail(it);
      info.append(n, s);
      const btns = document.createElement('div'); btns.className = 'btns';
      const b = document.createElement('button'); b.type = 'button';
      if (it.cat === 'tool') {
        if (it.tool) row.dataset.tool = it.id;
        b.textContent = '설명 보기'; b.dataset.look = it.id;
        b.onclick = () => { look = it.id; if (it.sprinkler) sprinklerSeen = true; render(); };
      } else {
        b.textContent = wait ? '🔒' : '사기'; b.dataset.buy = it.id; b.disabled = !!wait; if (wait) { row.classList.add('locked'); b.setAttribute('aria-label', `${it.name}은 아직 팔지 않아요`); }
        b.onclick = () => { toast(buy(it), 1800); render(); };
      }
      btns.append(b);
      if (it.cat === 'tool') { const pic = document.createElement('span'); pic.className = 'shop-pic'; pic.innerHTML = picOf(it, 48); row.append(pic); }
      row.append(info, btns);
      return row;
    }));
  }
  return { open() { look = null; render(); }, get tab() { return tab; }, get look() { return look; }, get sprinklerSeen() { return sprinklerSeen; } };
}
