// 심을 씨앗 링: 밭 앞(멀칭 끝)에서 캐릭터 머리 위에 가진 씨앗을 띄우고, 누르면 그 품종으로 심는다.
export const RING_SPAN = 140;   // 도. 140=반원(부채), 360=완전한 원 — 모양을 바꿀 땐 이 값만 바꾼다
export const RING_R = 72;       // px (씨앗이 적을 때 최소 반지름. 많으면 서로 안 겹치게 자동으로 넓어진다)
export const CHIP = 40;         // px — style.css 의 .seed-chip 크기와 같아야 한다

// n개를 머리 위(90°) 기준 좌우 대칭으로 펼친 좌표(px, 머리 중심 기준, 위쪽이 -y)
export function ringSlots(n, span = RING_SPAN, r = RING_R) {
  const full = span >= 360;
  const step = n < 2 ? 0 : full ? 360 / n : span / (n - 1);
  if (n > 1) r = Math.max(r, (CHIP + 8) / (2 * Math.sin((step * Math.PI) / 360)));   // 이웃 아이콘과 8px 이상 떨어지게
  const from = n < 2 ? 90 : full ? 90 : 90 + span / 2;
  return Array.from({ length: n }, (_, i) => {
    const a = ((from - i * step) * Math.PI) / 180;
    return { x: Math.round(r * Math.cos(a)), y: -Math.round(r * Math.sin(a)) };
  });
}

export function createSeedRing(host, onPick) {
  const el = document.createElement('div');
  el.id = 'seed-ring'; el.className = 'hidden';
  host.appendChild(el);
  let key = '';
  return {
    // items: [{id, emoji, n, sel, off}] — 같은 내용이면 DOM을 다시 만들지 않고 위치만 옮긴다
    show(items, x, y) {
      const k = items.map((s) => `${s.id}${s.n}${s.sel ? '*' : ''}${s.off ? '~' : ''}`).join();
      if (k !== key) {
        key = k;
        el.replaceChildren(...items.map((s) => {
          const b = document.createElement('button');
          b.className = 'seed-chip' + (s.sel ? ' sel' : '') + (s.off ? ' off' : '');
          b.innerHTML = `${s.emoji}<i>${s.n}</i>`;
          b.setAttribute('aria-label', `${s.name} 씨앗 ${s.n}개${s.off ? ' (비제철)' : ''}`);
          b.addEventListener('click', () => onPick(s.id));
          return b;
        }));
        ringSlots(items.length).forEach((p, i) => { el.children[i].style.transform = `translate(${p.x}px, ${p.y}px)`; });
      }
      el.style.left = `${x}px`; el.style.top = `${y}px`;
      el.classList.remove('hidden');
    },
    hide() { el.classList.add('hidden'); },
  };
}
