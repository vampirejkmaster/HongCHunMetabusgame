// 📋 밭 상태 화면: 앞에 선 밭의 아이콘(누르면 두 줄 카드)과, 떨어진 밭의 급한 일 그림. 셈은 plot-status-rules.js
import * as THREE from 'three';
import { FIELD } from './lots.js';
import { liftOver } from './growth-rules.js';
import { plotStatus, dodge } from './plot-status-rules.js';

const R = 16, HINT_SEC = 8, KEEP_OFF = '#hud > *, #growth-btn, #stamp-btn, #act-btn, #fish-pad, .bottom-menu, .plot-card, .my-tag';      // 그림이 비켜 갈 것들

// seen(): 처음 안내를 본 적이 있는지      onSeen(): 봤다고 적기
export function createPlotStatus({ farm, labels, seen, onSeen }) {
  const el = (tag, cls, parent = labels) => { const e = document.createElement(tag); e.className = cls; e.hidden = true; parent.appendChild(e); return e; };
  const now = el('button', 'plot-now'), hint = el('div', 'plot-hint', document.body), card = el('section', 'plot-card', document.body), far = farm.plots.map(() => el('span', 'plot-far'));
  now.type = 'button'; now.innerHTML = '<i></i><span><small>밭 상태</small><b></b></span>'; hint.textContent = '눌러서 밭 상태를 볼 수 있어요';
  card.innerHTML = '<p></p><p></p><p></p><button type="button" aria-label="닫기">✕</button>'; card.setAttribute('aria-live', 'polite');
  const icon = now.querySelector('i'), say = now.querySelector('b'), rows = card.querySelectorAll('p'), v = new THREE.Vector3();
  const set = (e, html) => { if (e.dataset.t !== html) { e.dataset.t = html; e.innerHTML = html; } };
  let open = -1, at = -1, lift = 0, aside = false, push = 0, last = 0, hinted = 0, boxes = [], boxesAt = -Infinity;      // open: 카드를 연 밭, at: 지금 앞에 선 밭
  const close = () => { open = -1; card.hidden = true; now.setAttribute('aria-expanded', 'false'); };
  const learned = () => { if (!seen()) onSeen(); hint.hidden = true; };
  now.addEventListener('click', () => { learned(); if (open === at) close(); else { open = at; boxesAt = -Infinity; now.setAttribute('aria-expanded', 'true'); } });
  card.querySelector('button').addEventListener('click', close);
  const project = (camera, x, y, z) => { v.set(x, y, z).project(camera); return v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 ? [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight] : null; };
  return {
    // show: 내 농장에 있고 창이 닫혀 있는지      i: 앞에 선 밭(없으면 -1)      tag: 내 이름표      teach: 처음 안내를 띄워도 되는지
    update(camera, show, i, tag, teach) {
      const t = Date.now() / 1000, ms = performance.now(), dt = ms - last; last = ms;
      if (!show || i !== open) { if (open >= 0) close(); }
      const p = show && i >= 0 ? farm.plots[i] : null, pos = p && project(camera, p.x, p.y + 0.2, p.z - FIELD.d / 2);
      now.hidden = !pos; at = pos ? i : -1;
      let mine = null;
      if (pos) {
        const s = plotStatus(farm.state, i, t);
        set(icon, s.icon); set(say, s.say); now.dataset.tone = s.tone;
        const w = now.offsetWidth, h = now.offsetHeight; let x = Math.max(w / 2 + 6, Math.min(innerWidth - w / 2 - 6, pos[0]));
        const y = Math.max(h + 6, pos[1] + 4), b = tag.getBoundingClientRect(), pill = document.getElementById('todo-pill')?.getBoundingClientRect();
        const want = b.width ? liftOver({ x, y, w, h }, [{ x: b.left + b.width / 2, y: b.bottom, w: b.width, h: b.height }], lift > 1) : 0;      // 이름표가 있으면 그 위로
        lift = dt > 500 ? want : want + (lift - want) * Math.exp(-dt / 80);
        let up = y - lift;
        // 화면을 당기면 '다음 할 일'에 가리지 않게 오른쪽 '농사 %' 아래로. 비킨 뒤에는 넉넉히 멀어져야 돌아온다(떨림 방지)
        const gap = aside ? 30 : 4;
        aside = !!pill?.width && up - h < pill.bottom + gap && x - w / 2 < pill.right + gap;
        push = dt > 500 ? +aside : +aside + (push - aside) * Math.exp(-dt / 80);
        if (push > 0.01) { x += (innerWidth - w / 2 - 6 - x) * push; up += (Math.max(up, document.getElementById('stamp-btn').getBoundingClientRect().bottom + 6 + h) - up) * push; }
        now.style.transform = `translate(-50%, -100%) translate(${x}px, ${up}px)`;
        mine = { left: x - w / 2, right: x + w / 2, top: up - h, bottom: up };
        card.hidden = open !== i; if (open === i) rows.forEach((e, k) => { e.hidden = !s.rows[k]; set(e, s.rows[k] ?? ''); });
        if (teach && !seen()) { hint.hidden = false; hinted += Math.min(dt, 100) / 1000; if (hinted > HINT_SEC) learned(); hint.style.transform = `translate(-50%, -100%) translate(${Math.max(112, Math.min(innerWidth - 112, x))}px, ${mine.top - 12}px)`; } else hint.hidden = true;
      } else hint.hidden = true;
      if (show && ms - boxesAt > 400) { boxesAt = ms; boxes = [...document.querySelectorAll(KEEP_OFF)].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect()).filter((b) => b.width < innerWidth * 0.98 || b.height < innerHeight * 0.5); }
      farm.plots.forEach((q, k) => {
        const inside = (o) => o && o.x > R && o.x < innerWidth - R && o.y > R && o.y < innerHeight - R;
        const s = show && k !== i && k < farm.owned && plotStatus(farm.state, k, t), c = s && s.far && project(camera, q.x, q.y + (q.stage >= 3 ? 1 : 0.3), q.z), to = c && inside({ x: c[0], y: c[1] }) && dodge(c[0], c[1], R, mine ? [...boxes, mine] : boxes), d = inside(to) && to;
        far[k].hidden = !d;
        if (d) { set(far[k], s.far); far[k].dataset.tone = s.tone; far[k].style.transform = `translate(-50%, -50%) translate(${d.x}px, ${d.y}px)`; }
      });
    },
  };
}
