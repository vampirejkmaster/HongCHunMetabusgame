// 🌿 잡초뽑기 미니게임: 제한 시간(WEED_TIME) 동안 버튼을 연타하면 잡초가 바닥에서 조금씩 뽑혀 올라온다.
// 20번 이상 완벽 · 10~19번 적당히 · 9번 이하 실패 (기준은 farm-rules.js 의 WEED_* 와 같다)
import { WEED_TIME, WEED_PERFECT, WEED_OK, WEED_MISS, weedResult } from './farm-rules.js';

const MAXT = Math.ceil(WEED_PERFECT * 1.25);   // 게이지 끝 = 완벽 기준의 1.25배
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
  const missEl = el('small', 'weed-miss', '');
  top.append(el('span', '', '⏱️ '), timeEl, el('span', 'sp', ''), missEl, cntEl);
  const gauge = el('div', 'weed-gauge'); const fill = el('i'); gauge.append(fill);
  for (const [n, t] of [[WEED_OK, '적당'], [WEED_PERFECT, '완벽']]) { const m = el('u', '', t); m.style.left = `${Math.min(100, n / MAXT * 100)}%`; gauge.append(m); }
  const hint = el('p', 'weed-hint', `버튼을 연타하세요! 헛손질(미스)도 나요! 처음 누를 때부터 ${WEED_TIME}초가 시작돼요`);
  const btn = el('button', 'weed-btn'); btn.type = 'button'; btn.innerHTML = '🌿<small>뽑기!</small>';
  const res = el('div', 'weed-res hidden');
  root.append(top, cv, gauge, hint, btn, res);
  document.body.append(root);
  const g = cv.getContext('2d');

  let missT = 0, missSide = 1, misses = 0, sweat = [], pull = 0, taps = 0, t0 = 0, left = WEED_TIME, state = 'idle', raf = 0, lift = 0, shake = 0, parts = [], endAt = 0, shown = 0;
  const GY = 190;                                   // 땅 윗면 높이

  function draw(now) {
    const W = cv.width, H = cv.height;
    g.clearRect(0, 0, W, H);
    const sky = g.createLinearGradient(0, 0, 0, GY); sky.addColorStop(0, '#cfe8ef'); sky.addColorStop(1, '#eaf3d4');
    g.fillStyle = sky; g.fillRect(0, 0, W, GY);
    g.fillStyle = '#7a5836'; g.fillRect(0, GY, W, H - GY);                       // 흙 단면: 뿌리가 보인다
    g.fillStyle = '#6a4a2c'; for (let i = 0; i < 30; i++) g.fillRect((i * 83) % W, GY + 20 + (i * 47) % (H - GY - 30), 7, 4);
    g.fillStyle = '#5d9b3a'; g.fillRect(0, GY - 6, W, 10);                        // 풀 덮인 지표면
    // 잡초: 처음엔 땅이 꽉 잡고 있어 흔들리기만 하고, 연타할수록 힘겹게 조금씩 뽑혀 올라온다
    const hard = 1 - Math.min(1, lift);                                          // 아직 박힌 정도(1=꽉 박힘)
    const up = lift * 78, sx = shake ? (Math.random() - 0.5) * (4 + 9 * hard) * shake : 0, cx = W / 2 + sx, cy = GY - 4 - up;
    const lean = Math.sin(now / 38) * 0.10 * shake * (0.4 + hard);              // 버티며 부르르 떨리는 기울기
    g.strokeStyle = '#d9c79a'; g.lineWidth = 3; g.lineCap = 'round';
    for (let k = -3; k <= 3; k++) {                                              // 뿌리: 박힌 동안엔 팽팽하게 당겨져 늘어난다
      const tense = 0.35 + 0.65 * (1 - hard);
      g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + k * 12 * tense, cy + 38, cx + k * 20 * tense + (k % 2 ? 3 : -3) * shake, cy + 76 - Math.abs(k) * 6 + (1 - tense) * 14); g.stroke();
    }
    if (up > 3) {                                                                // 뿌리째 들린 흙덩이
      g.fillStyle = '#6a4a2c'; g.beginPath(); g.ellipse(cx, cy + 14, 22 + up * 0.12, 9, 0, 0, 7); g.fill();
    } else if (taps > 0) {                                                       // 땅이 불룩 솟았다 가라앉는다
      g.fillStyle = '#6f9b46'; g.beginPath(); g.ellipse(cx, GY - 4, 36 + shake * 6, 5 + shake * 7, 0, 0, 7); g.fill();
    }
    g.save(); g.translate(cx, cy); g.rotate(lean); g.scale(1 - 0.05 * shake, 1 + 0.08 * shake); g.translate(-cx, -cy);   // 당길 때 길쭉하게 늘어난다
    g.fillStyle = '#3f7d2c';
    for (let k = -4; k <= 4; k++) {                                              // 잎
      const ang = k * 0.2, len = 74 - Math.abs(k) * 5;
      g.beginPath(); g.moveTo(cx - 6, cy); g.quadraticCurveTo(cx + Math.sin(ang) * len * 0.5 + k * 3, cy - len * 0.6, cx + Math.sin(ang) * len, cy - len * Math.cos(ang)); g.quadraticCurveTo(cx + Math.sin(ang) * len * 0.5 + k * 3 + 10, cy - len * 0.55, cx + 6, cy); g.fill();
    }
    g.fillStyle = '#5d9b3a'; g.beginPath(); g.ellipse(cx, cy + 2, 30, 7, 0, 0, 7); g.fill();
    g.restore();
    if (state === 'run' && taps > 0) {                                           // 낑낑대는 소리
      g.save(); g.font = 'bold 20px "Malgun Gothic","Apple SD Gothic Neo",sans-serif'; g.fillStyle = '#fff'; g.strokeStyle = '#3a4a2a'; g.lineWidth = 4;
      const t = taps % 3 === 0 ? '으랏차!' : taps % 3 === 1 ? '낑낑…' : '끄응!';
      const bx = cx + 54 + (Math.random() - 0.5) * 4 * shake, by = 40 + (Math.random() - 0.5) * 4 * shake;
      g.strokeText(t, bx, by); g.fillText(t, bx, by); g.restore();
    }
    for (const d of sweat) { g.fillStyle = 'rgba(120,200,255,.9)'; g.beginPath(); g.ellipse(d.x, d.y, 2.6, 4, 0, 0, 7); g.fill(); }   // 땀방울
    for (const p of parts) { g.fillStyle = p.c; g.fillRect(p.x, p.y, 5, 5); }   // 튀는 흙
    // 손: 줄기를 꽉 움켜쥐고 위로 당긴다. 누를 때마다 손이 위로 확 당겨졌다 다시 쥔다
    const mo = missT > 0 ? missSide * 40 * Math.sin(missT * Math.PI) : 0;           // 미스: 손이 잡초 옆을 헛잡는다
    const hx = cx + mo, hy = cy - 14 - pull * 22 + Math.sin(now / 38) * 2 * shake + (missT > 0 ? 18 * Math.sin(missT * Math.PI) : 0);
    g.fillStyle = '#f0c9a0'; g.fillRect(hx - 11, 0, 22, hy);                     // 팔
    g.fillStyle = '#4f7a3a'; g.fillRect(hx - 14, 0, 28, Math.max(0, hy - 70));   // 소매
    g.fillStyle = '#f0c9a0'; g.beginPath(); g.ellipse(hx, hy, 17, 13, 0, 0, 7); g.fill();
    g.strokeStyle = '#d3a97c'; g.lineWidth = 2;
    for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(hx + k * 8 - 2, hy - 2); g.lineTo(hx + k * 8 - 2, hy + 10); g.stroke(); }   // 움켜쥔 손가락
    g.beginPath(); g.ellipse(hx - 16, hy + 3, 5, 8, 0.4, 0, 7); g.fillStyle = '#f0c9a0'; g.fill(); g.stroke();   // 엄지
    if (missT > 0) {                                                             // 미스! 글자
      g.save(); g.font = 'bold 26px "Malgun Gothic","Apple SD Gothic Neo",sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#fff'; g.fillStyle = '#d9453a';
      const ty = hy + 44 - (1 - missT) * 14; g.strokeText('미스!', hx, ty); g.fillText('미스!', hx, ty); g.restore();
    }
  }
  function step(now) {
    raf = requestAnimationFrame(step);
    if (state === 'run') {
      left = Math.max(0, WEED_TIME - (now - t0) / 1000);
      timeEl.textContent = `${left.toFixed(1)}초`;
      if (left <= 0) finish();
    }
    const goal = state === 'done' && weedResult(taps) === 'fail' ? 0 : Math.min(taps, WEED_PERFECT) / WEED_PERFECT + (taps > WEED_PERFECT ? Math.min(taps - WEED_PERFECT, 3) * 0.08 : 0);
    // 힘겹게: 눌러서 확 올라왔다가 땅이 잡아당겨 조금 도로 내려앉는다. 끝나면 쑥 뽑히거나 도로 박힌다
    const finalPop = state === 'done';
    lift += (goal * (finalPop ? 1 : 0.93) - lift) * (finalPop ? 0.3 : 0.09);
    pull = Math.max(0, pull - 0.07); missT = Math.max(0, missT - 0.06);
    for (const d of sweat) { d.x += d.vx; d.y += d.vy; d.vy += 0.35; }
    sweat = sweat.filter((d) => d.y < cv.height);
    shake = Math.max(0, shake - 0.05);
    for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += 0.5; }
    parts = parts.filter((p) => p.y < cv.height);
    fill.style.width = `${Math.min(100, taps / MAXT * 100)}%`;
    fill.className = taps >= WEED_PERFECT ? 'perfect' : taps >= WEED_OK ? 'ok' : '';
    draw(now);
    if (state === 'done' && now > endAt && res.classList.contains('hidden')) showResult();
  }
  function tap() {
    if (state === 'idle') { state = 'run'; t0 = performance.now(); hint.textContent = '계속 연타!!'; }
    if (state !== 'run') return;
    if (Math.random() < WEED_MISS) {                  // 헛손질: 횟수에 안 들어가고 잡초는 안 올라온다
      misses++; missT = 1; missSide = Math.random() < 0.5 ? -1 : 1; missEl.textContent = `미스 ${misses}`;
      btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
      return;
    }
    taps++; cntEl.textContent = `${taps}번`; shake = 1; pull = 1;
    if (taps % 2 === 1) sweat.push({ x: cv.width / 2 + (Math.random() < 0.5 ? -26 : 26), y: GY - 4 - lift * 78 - 72 - pull * 22, vx: (Math.random() - 0.5) * 3, vy: -3 - Math.random() * 2 }); lift += 0.045;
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
    taps = 0; lift = 0; shake = 0; pull = 0; sweat = []; misses = 0; missT = 0; missEl.textContent = ''; parts = []; left = WEED_TIME; state = 'idle'; 
    cntEl.textContent = '0번'; timeEl.textContent = `${WEED_TIME.toFixed(1)}초`; hint.textContent = `버튼을 연타하세요! 헛손질(미스)도 나요! 처음 누를 때부터 ${WEED_TIME}초가 시작돼요`;
    btn.disabled = false; res.classList.add('hidden'); root.classList.remove('hidden');
    cancelAnimationFrame(raf); raf = requestAnimationFrame(step);
    btn.focus({ preventScroll: true });
  }
  return { open, get active() { return !root.classList.contains('hidden'); } };
}
