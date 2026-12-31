// 농사 배움 화면: 내 머리 위 두 줄(명칭·이름), "내 성장" 창, 명칭이 오를 때의 축하, 바뀐 점 안내. 셈은 growth-rules.js 에 있다
import * as THREE from 'three';
import { TITLES, XP_DAY, ONCE, CHARM_ONCE, PILE, xpAt, rankOf, toneOf, leftToday, liftOver, charmSeen } from './growth-rules.js';
import { PLOT_COUNT, SPRK_NEED, SPRK_CHARM, plotNeed, plotCharm, needText } from './farm-rules.js';

// 농사가 이 %가 되면 새로 살 수 있는 것과, 함께 있어야 하는 매력 %
const plotAt = (pct) => pct && Array.from({ length: PLOT_COUNT }, (_, k) => k + 1).find((k) => plotNeed(k) === pct);
const opens = (pct) => { const n = plotAt(pct); return n ? `${n}번째 밭${pct === SPRK_NEED ? '과 스프링쿨러를' : '을'}` : ''; };

// getName(): 내 이름      hasChief(): 내 면에 이장이 있는지      landsOut(): 게시판에 내놓은 내 밭 수(부동산과 같은 셈)
export function createGrowthUI({ farm, hasChief, landsOut, getName, labels, button, body, card }) {
  const tag = document.createElement('div'), titleEl = document.createElement('small'), nameEl = document.createElement('b');
  tag.className = 'tag my-tag'; tag.style.display = 'none'; tag.append(titleEl, nameEl); labels.append(tag);
  const v = new THREE.Vector3(), set = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  let timer = 0, lift = 0, seen = 0;      // seen: 이름표를 마지막으로 보인 때(ms)
  card.addEventListener('click', () => card.classList.add('hidden'));
  return {
    updateLabel(camera, show, p, home, plots = []) {      // home: 마을과 내 농장. 여기서만 버튼이 보인다. plots: 보이는 밭 안내 글의 상자
      const rank = rankOf(farm.growth);
      set(titleEl, TITLES[rank]); set(nameEl, getName()); titleEl.dataset.tone = toneOf(rank); titleEl.hidden = !rank;
      set(button, `🌱 농사 ${farm.pct}%`);
      button.classList.toggle('hidden', !home);
      v.set(p.x, p.y + 2.25, p.z).project(camera);
      const vis = show && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      tag.style.display = vis ? '' : 'none';
      if (!vis) return;
      const x = (v.x * 0.5 + 0.5) * window.innerWidth, y = (-v.y * 0.5 + 0.5) * window.innerHeight, t = performance.now(), dt = t - seen; seen = t;
      const want = plots.length ? liftOver({ x, y, w: tag.offsetWidth, h: tag.offsetHeight }, plots, lift > 1) : 0;
      lift = dt > 500 ? want : want + (lift - want) * Math.exp(-dt / 80);      // 부드럽게 오르내린다. 막 나타났으면 바로 그 자리
      tag.style.transform = `translate(-50%, -100%) translate(${x}px, ${y - lift}px)`;
    },
    render() {
      const g = farm.growth, pct = farm.pct, rank = rankOf(g), left = leftToday(g, Date.now());
      const nth = farm.owned + landsOut() + 1, charm = farm.charmPct, c = charmSeen(g.charm, Date.now()), row = (name, got) => `<li><span>${name}</span><b>${got}</b></li>`;
      const pile = (name, { every, pts, day }, had, left) => row(`${name} ${every}개마다 +${pts}점 <small>(지금 ${left}개 모임)</small>`, `${had}/${day}점`);
      body.innerHTML = `<p class="grow-who"><b data-tone="${toneOf(rank)}"></b><span></span></p>
        <div class="grow-line"><b>농사 ${pct}%</b><div class="grow-bar" role="progressbar" aria-label="농사" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div></div>
        <p class="hint">${rank < 10 ? `다음 명칭 <b>${TITLES[rank + 1]}</b>까지 <b>${(rank + 1) * 10 - pct}%</b> 남았어요` : '🏆 가장 높은 명칭이에요. 최상 작물이 더 잘 나와요'}</p>
        ${pct < 100 ? `<p class="hint">농사 ${pct + 1}%까지 <b>${xpAt(pct + 1) - g.xp}점</b> 남았어요</p><p class="hint">오늘 남은 배움 <b>${left}점</b> / ${XP_DAY}점${left ? '' : ' · 내일 또 배워요'}</p>` : ''}
        <p class="hint small">거둘 때 한꺼번에 배워요: 퇴비 1점, 멀칭 1점, 수확 1점. 물을 직접 5~6번 주면 1점, 잡초를 깨끗이 뽑으면 1점을 더 배워요. 농사 %가 높아질수록 1%를 올리는 데 점수가 더 많이 들어요. 농사 %가 높을수록 상·최상 작물이 잘 나와요.</p>
        <div class="grow-line"><b>💛 매력 ${charm}%</b><div class="grow-bar" role="progressbar" aria-label="매력" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${charm}"><i class="charm" style="width:${charm}%"></i></div></div>
        ${charm < 100 ? `<p class="hint">매력 ${charm + 1}%까지 <b>${xpAt(charm + 1) - g.charm.xp}점</b> 남았어요. 이웃과 정답게 지내면 올라요</p>
        <ul class="grow-today" aria-label="오늘의 매력">${Object.entries(ONCE).filter(([k]) => k !== 'chief' || hasChief()).map(([k, name]) => row(`${name} +${CHARM_ONCE}점`, c.once.includes(k) ? '✅ 오늘 했어요' : '하루 1번')).join('')}
        ${pile('시장 상인에게 팔기', PILE.sell, c.sell, c.sellLeft)}${pile('하 품질 작물 기부', PILE.give, c.give, c.giveLeft)}</ul>` : '<p class="hint">🏆 매력을 다 채웠어요</p>'}
        ${nth <= PLOT_COUNT && plotNeed(nth) ? `<p class="hint">🔓 ${nth}번째 밭: <b>${needText(plotNeed(nth), plotCharm(nth))}</b> 필요</p>` : ''}
        ${pct < SPRK_NEED || charm < SPRK_CHARM ? `<p class="hint">🚿 스프링쿨러: <b>${needText(SPRK_NEED, SPRK_CHARM)}</b> 필요</p>` : ''}`;
      body.querySelector('.grow-who b').textContent = TITLES[rank]; body.querySelector('.grow-who span').textContent = getName();
    },
    // 새 명칭 축하: 4.5초 뒤 저절로 사라지고, 누르면 바로 닫힌다. 게임을 막지 않는다
    celebrate(rank) {
      const got = opens(rank * 10), charm = plotCharm(plotAt(rank * 10));      // 매력도 모자라면 살 수 있다고 말하지 않는다
      card.innerHTML = `${'<i></i>'.repeat(14)}<small>새 명칭을 얻었어요!</small><b data-tone="${toneOf(rank)}">${TITLES[rank]}</b><span>농사 ${rank * 10}%</span>${got ? `<span>🔓 ${farm.charmPct < charm ? `매력 ${charm}%도 되면` : '이제'} ${got} 살 수 있어요</span>` : ''}`;
      card.classList.remove('hidden'); clearTimeout(timer); timer = setTimeout(() => card.classList.add('hidden'), 4500);
    },
  };
}
