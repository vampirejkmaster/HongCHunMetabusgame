// 농사 배움 화면: 내 머리 위 두 줄(명칭·이름), "내 성장" 창, 명칭이 오를 때의 축하, 바뀐 점 안내. 셈은 growth-rules.js 에 있다
import * as THREE from 'three';
import { TITLES, XP_DAY, XP_PCT, rankOf, toneOf, leftToday } from './growth-rules.js';
import { PLOT_COUNT, SPRK_NEED, plotNeed } from './farm-rules.js';

// 이 %가 되면 새로 할 수 있는 일
const opens = (pct) => { const n = pct && Array.from({ length: PLOT_COUNT }, (_, k) => k + 1).find((k) => plotNeed(k) === pct); return n ? `${n}번째 밭${pct === SPRK_NEED ? '과 스프링쿨러를' : '을'}` : ''; };

// 이름표가 밭 안내 글을 덮지 않으려면 올라갈 높이(px). 상자는 { x: 가운데, y: 아래, w, h }.
// lifted: 이미 올라가 있으면 조금 더 멀어져야 내려온다(경계에서 떨지 않게)
export function liftOver({ x, y, w, h }, boxes, lifted) {
  const pad = lifted ? 10 : 2; let at = y;
  for (const b of [...boxes].sort((a, c) => c.y - a.y)) if (Math.abs(b.x - x) < (b.w + w) / 2 + pad && at > b.y - b.h - pad && at - h < b.y + pad) at = b.y - b.h - 4;
  return y - at;
}

// getName(): 내 이름
export function createGrowthUI({ farm, getName, labels, button, body, card }) {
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
      const next = Array.from({ length: 100 - pct }, (_, k) => pct + 1 + k).find(opens);
      body.innerHTML = `<p class="grow-who"><b data-tone="${toneOf(rank)}"></b><span></span></p>
        <div class="grow-line"><b>농사 ${pct}%</b><div class="grow-bar" role="progressbar" aria-label="농사" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div></div>
        <p class="hint">${rank < 10 ? `다음 명칭 <b>${TITLES[rank + 1]}</b>까지 <b>${(rank + 1) * 10 - pct}%</b> 남았어요` : '🏆 가장 높은 명칭이에요. 최상 작물이 더 잘 나와요'}</p>
        ${pct < 100 ? `<p class="hint">오늘 남은 배움 <b>${left}점</b> / ${XP_DAY}점${left ? '' : ' · 내일 또 배워요'}</p>` : ''}
        ${next ? `<p class="hint">🔓 농사 ${next}%가 되면 ${opens(next)} 살 수 있어요</p>` : ''}
        <p class="hint small">거둘 때 한꺼번에 배워요: 퇴비 1점, 멀칭 1점, 수확 1점. 물을 직접 5~6번 주면 1점, 잡초를 깨끗이 뽑으면 1점을 더 배워요. ${XP_PCT}점이 1%예요. 농사 %가 높을수록 상·최상 작물이 잘 나와요.</p>`;
      body.querySelector('.grow-who b').textContent = TITLES[rank]; body.querySelector('.grow-who span').textContent = getName();
    },
    // 새 명칭 축하: 4.5초 뒤 저절로 사라지고, 누르면 바로 닫힌다. 게임을 막지 않는다
    celebrate(rank) {
      const got = opens(rank * 10);
      card.innerHTML = `${'<i></i>'.repeat(14)}<small>새 명칭을 얻었어요!</small><b data-tone="${toneOf(rank)}">${TITLES[rank]}</b><span>농사 ${rank * 10}%</span>${got ? `<span>🔓 이제 ${got} 살 수 있어요</span>` : ''}`;
      card.classList.remove('hidden'); clearTimeout(timer); timer = setTimeout(() => card.classList.add('hidden'), 4500);
    },
  };
}
