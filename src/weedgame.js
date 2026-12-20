// 🌿 잡초뽑기 미니게임: 7초 동안 버튼을 연타하면 잡초가 바닥에서 조금씩 뽑혀 올라온다.
// 20번 이상 완벽 · 10~19번 적당히 · 9번 이하 실패 (기준은 farm-rules.js 의 WEED_* 와 같다)
import { WEED_TIME, WEED_PERFECT, WEED_OK, weedResult } from './farm-rules.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const MSG = {
  perfect: ['🌿 뿌리째 쑥! 완벽하게 뽑았어요', '품질이 내려가지 않아요'],
  ok: ['🌱 적당히 뽑았어요', '뿌리가 조금 남았어요 · 절반쯤은 품질이 한 단계 내려갈 수 있어요'],
  fail: ['😵 잡초가 안 뽑혔어요', '잡초는 그대로예요 · 다시 도전할 수 있어요'],
};

// onDone(taps) 는 결과 창의 확인 버튼을 눌렀을 때 불린다. open() 은 끝난 뒤 결과 문자열을 돌려주지 않고 onDone 으로만 알린다
export function createWeedGame({ onDone }) {
  const root = el('section', 'weedgame hidden'); root.setAttribute('aria-label', '잡초뽑기');
  const cv = el('canvas', 'weed-cv'); cv.width = 420; cv.height = 360;
  const top = el('div', 'weed-top');
  const timeEl = el('b', 'weed-time', `${WEED_TIME.toFixed(1)}초`);
  const cntEl = el('b', 'weed-cnt', '0번');
  top.append(el('span', '', '⏱️ '), timeEl, el('span', 'sp', ''), cntEl);
  const gauge = el('div', 'weed-gauge'); const fill = el('i'); gauge.append(fill);
  for (const [n, t] of [[WEED_OK, '적당'], [WEED_PERFECT, '완벽']]) { const m = el('u', '', t); m.style.left = `${Math.min(100, n / 25 * 100)}%`; gauge.append(m); }
  const hint = el('p', 'weed-hint', '버튼을 연타하세요! 처음 누를 때부터 7초가 시작돼요');
  const btn = el('button', 'weed-btn'); btn.type = 'button'; btn.innerHTML = '🌿<small>뽑기!</small>';
  const res = el('div', 'weed-res hidden');
  root.append(top, cv, gauge, hint, btn, res);
  document.body.append(root);
  const g = cv.getContext('2d');

  let taps = 0, t0 = 0, left = WEED_TIME, state = 'idle', raf = 0, lift = 0, shake = 0, parts = [], endAt = 0, shown = 0;
  const GY = 190;                                   // 땅 윗면 높이

  function draw(now) {
    const W = cv.width, H = cv.height;
    g.clearRect(0, 0, W, H);
    const sky = g.createLinearGradient(0, 0, 0, GY); sky.addColorStop(0, '#cfe8ef'); sky.addColorStop(1, '#eaf3d4');
    g.fillStyle = sky; g.fillRect(0, 0, W, GY);
    g.fillStyle = '#7a5836'; g.fillRect(0, GY, W, H - GY);                       // 흙 단면: 뿌리가 보인다
    g.fillStyle = '#6a4a2c'; for (let i = 0; i < 30; i++) g.fillRect((i * 83) % W, GY + 20 + (i * 47) % (H - GY - 30), 7, 4);
    g.fillStyle = '#5d9b3a'; g.fillRect(0, GY - 6, W, 10);                        // 풀 덮인 지표면
    // 잡초: lift(0~1.25)만큼 위로 뽑혀 올라온다. 뿌리는 땅속에서 점점 드러난다
    const up = lift * 78, sx = (shake ? (Math.random() - 0.5) * 7 * shake : 0), cx = W / 2 + sx, cy = GY - 4 - up;
    g.strokeStyle = '#d9c79a'; g.lineWidth = 3; g.lineCap = 'round';
    for (let k = -3; k <= 3; k++) {                                              // 뿌리
      g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + k * 12, cy + 38, cx + k * 20, cy + 76 - Math.abs(k) * 6); g.stroke();
    }
    if (up > 6) {                                                                // 뿌리째 들린 흙덩이
      g.fillStyle = '#6a4a2c'; g.beginPath(); g.ellipse(cx, cy + 14, 22 + up * 0.12, 9, 0, 0, 7); g.fill();
    }
    g.fillStyle = '#3f7d2c';
    for (let k = -4; k <= 4; k++) {                                              // 잎
      const ang = k * 0.2, len = 74 - Math.abs(k) * 5;
      g.beginPath(); g.moveTo(cx - 6, cy); g.quadraticCurveTo(cx + Math.sin(ang) * len * 0.5 + k * 3, cy - len * 0.6, cx + Math.sin(ang) * len, cy - len * Math.cos(ang)); g.quadraticCurveTo(cx + Math.sin(ang) * len * 0.5 + k * 3 + 10, cy - len * 0.55, cx + 6, cy); g.fill();
    }
    g.fillStyle = '#5d9b3a'; g.beginPath(); g.ellipse(cx, cy + 2, 30, 7, 0, 0, 7); g.fill();
    for (const p of parts) { g.fillStyle = p.c; g.fillRect(p.x, p.y, 5, 5); }   // 튀는 흙
    // 손(캐릭터)이 잡초를 쥐고 당기는 모습
    const hy = cy - 10 + (shake ? 4 : 0);
    g.fillStyle = '#f0c9a0'; g.beginPath(); g.ellipse(cx, hy, 15, 11, 0, 0, 7); g.fill();
    g.fillStyle = '#4f7a3a'; g.fillRect(cx - 12, hy - 52, 24, 44);               // 소매
  }
  function step(now) {
    raf = requestAnimationFrame(step);
    if (state === 'run') {
      left = Math.max(0, WEED_TIME - (now - t0) / 1000);
      timeEl.textContent = `${left.toFixed(1)}초`;
      if (left <= 0) finish();
    }
    const goal = state === 'done' && weedResult(taps) === 'fail' ? 0 : Math.min(taps, WEED_PERFECT) / WEED_PERFECT + (taps > WEED_PERFECT ? Math.min(taps - WEED_PERFECT, 5) * 0.05 : 0);
    lift += (goal - lift) * 0.35;
    shake = Math.max(0, shake - 0.08);
    for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += 0.5; }
    parts = parts.filter((p) => p.y < cv.height);
    fill.style.width = `${Math.min(100, taps / 25 * 100)}%`;
    fill.className = taps >= WEED_PERFECT ? 'perfect' : taps >= WEED_OK ? 'ok' : '';
    draw(now);
    if (state === 'done' && now > endAt && res.classList.contains('hidden')) showResult();
  }
  function tap() {
    if (state === 'idle') { state = 'run'; t0 = performance.now(); hint.textContent = '계속 연타!!'; }
    if (state !== 'run') return;
    taps++; cntEl.textContent = `${taps}번`; shake = 1;
    const cx = cv.width / 2;
    for (let i = 0; i < 4; i++) parts.push({ x: cx + (Math.random() - 0.5) * 50, y: GY - 6 - lift * 78, vx: (Math.random() - 0.5) * 6, vy: -2 - Math.random() * 4, c: Math.random() < 0.5 ? '#6a4a2c' : '#8b6a40' });
    btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
    if (navigator.vibrate) try { navigator.vibrate(8); } catch { /* 진동 안 되는 기기 */ }
  }
  function finish() {
    state = 'done';
    btn.disabled = true;
    endAt = performance.now() + 700;                 // 뽑힌 모습을 잠깐 보여 준 뒤 결과
  }
  function showResult() {
    const r = weedResult(taps), [a, b] = MSG[r];
    res.replaceChildren(el('b', '', a), el('small', '', `${taps}번 · ${b}`));
    const ok = el('button', '', '확인'); ok.type = 'button'; ok.onclick = close; res.append(ok);
    res.classList.remove('hidden');
  }
  function close() {
    cancelAnimationFrame(raf); root.classList.add('hidden'); res.classList.add('hidden'); state = 'closed';
    onDone(taps);
  }
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); });
  btn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) tap(); } });
  function open() {
    taps = 0; lift = 0; shake = 0; parts = []; left = WEED_TIME; state = 'idle'; 
    cntEl.textContent = '0번'; timeEl.textContent = `${WEED_TIME.toFixed(1)}초`; hint.textContent = '버튼을 연타하세요! 처음 누를 때부터 7초가 시작돼요';
    btn.disabled = false; res.classList.add('hidden'); root.classList.remove('hidden');
    cancelAnimationFrame(raf); raf = requestAnimationFrame(step);
    btn.focus({ preventScroll: true });
  }
  return { open, get active() { return !root.classList.contains('hidden'); } };
}
