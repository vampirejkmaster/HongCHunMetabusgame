// 🧊 꽁꽁낚시 물속 장면: 얼음구멍 아래를 옆에서 본 2D 그림. 찌가 누른 깊이만큼 내려가고, 물고기가 다가와 건드리다 물면
// 줄다리기까지 이어져요. 가벼운 캔버스 2D 라 휴대폰에서도 부담이 적어요. fishing.view() 값을 받아 그려요.
import { SPECIES } from './fish-data.js';

const W = 300, H = 250, ICE = 26, SEA = 222;        // 그림 크기, 얼음 두께, 바닥 높이
const depthY = (d) => ICE + 12 + (d / 100) * (SEA - ICE - 40);

export function createUnderwater(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.scale(dpr, dpr);
  let t = 0, fx = 250, fy = 120, fdir = -1, nib = 0, lastState = '', hookedShown = false;
  const school = Array.from({ length: 5 }, (_, i) => ({ x: 30 + i * 55, y: 70 + ((i * 47) % 120), v: (i % 2 ? 1 : -1) * (14 + i * 4), s: 0.55 + (i % 3) * 0.15 }));
  const bubbles = [];

  function fish(x, y, dir, size, body, fin, gold, wig = 0) {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * size, size); ctx.rotate(wig * 0.25);
    if (gold) { ctx.shadowColor = '#ffe27a'; ctx.shadowBlur = 16; }
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, 0, 26, 11, 0, 0, 7); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = fin;
    ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(40, -11 + Math.sin(t * 14) * 3); ctx.lineTo(40, 11 + Math.sin(t * 14) * 3); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-6, -9); ctx.quadraticCurveTo(4, -19, 14, -8); ctx.fill();
    ctx.fillStyle = '#1b2a36'; ctx.beginPath(); ctx.arc(-15, -2, 2.4, 0, 7); ctx.fill();
    if (gold) { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 4; i++) { const a = t * 3 + i * 1.6; ctx.fillRect(-12 + Math.cos(a) * 18, Math.sin(a * 1.3) * 8, 2, 2); } }
    ctx.restore();
  }

  function draw(v, dt) {
    t += dt;
    const bx = 150, by = depthY(v.depth);
    // 물·빛
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8fd3ee'); g.addColorStop(0.5, '#3b8fc0'); g.addColorStop(1, '#14456b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e8f2f8'; ctx.fillRect(0, 0, W, ICE - 6); ctx.fillStyle = '#cfe6f2'; ctx.fillRect(0, ICE - 8, W, 8);
    ctx.fillStyle = '#8fd3ee'; ctx.fillRect(bx - 22, 0, 44, ICE);
    const ray = ctx.createLinearGradient(0, ICE, 0, H); ray.addColorStop(0, 'rgba(255,255,255,.4)'); ray.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = ray; ctx.beginPath(); ctx.moveTo(bx - 22, ICE); ctx.lineTo(bx + 22, ICE); ctx.lineTo(bx + 100, SEA); ctx.lineTo(bx - 100, SEA); ctx.fill();
    ctx.fillStyle = '#2b4a3a'; ctx.beginPath(); ctx.ellipse(W / 2, SEA + 14, 170, 22, 0, 0, 7); ctx.fill();
    // 배경 물고기
    for (const f of school) { f.x += f.v * dt; if (f.x > W + 40) f.x = -40; if (f.x < -40) f.x = W + 40; fish(f.x, f.y + Math.sin(t * 1.5 + f.x * 0.02) * 4, f.v > 0 ? -1 : 1, f.s * 0.7, 'rgba(155,184,214,.6)', 'rgba(138,166,196,.6)', false); }
    // 물방울
    if (Math.random() < dt * 3) bubbles.push({ x: 60 + Math.random() * 180, y: SEA, r: 1.5 + Math.random() * 2.5 });
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.y -= 26 * dt; b.x += Math.sin(t * 3 + i) * 0.2; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); if (b.y < ICE) bubbles.splice(i, 1); }

    const sp = v.fishId ? SPECIES[v.fishId] : null, gold = v.fishId === 'goldginseng';
    const body = sp ? sp.color : '#e58f9f', fin = sp ? sp.spot : '#d9778a';
    let hx = bx, hy = by + 26;                          // 바늘 끝(미끼) 위치
    let wob = 0;
    if (v.state === 'wait') {
      // 입질이 가까울수록 물고기가 다가와 미끼 주변을 맴돌고 톡톡 건드린다
      const a = v.approach, tx = hx + 40 - a * 22, ty = hy - 4;
      fx += (a > 0.25 ? (tx - fx) * Math.min(1, dt * 2) : (fx > W + 20 ? 0 : -18 * dt)); if (a <= 0.25 && fx < 40) fx = 270;
      fy += ((a > 0.25 ? ty : 90 + Math.sin(t) * 30) - fy) * Math.min(1, dt * 2);
      fdir = fx > hx ? 1 : -1;
      nib = a > 0.6 ? Math.max(0, Math.sin(t * 9)) * (a - 0.4) * 9 : 0;
      fish(fx - nib * fdir, fy, fdir, 0.95, body, fin, false, Math.sin(t * 7) * 0.4);
      hy += nib * 0.6; wob = nib * 0.5;
    } else if (v.state === 'bite') {
      fx += (hx + 14 - fx) * Math.min(1, dt * 12); fy += (hy - fy) * Math.min(1, dt * 12);
      fish(fx, fy, 1, 1, body, fin, gold, Math.sin(t * 30) * 0.8);
      hy = by + 26 + Math.sin(t * 30) * 3; wob = 3;
    } else if (v.state === 'fight') {
      // 걸린 물고기: 당길 땐 크게 요동치고, 감을수록 위(얼음구멍)로 끌려 올라와요
      const up = v.progress, sg = v.surge ? 1 : 0.35;
      const dy = depthY(v.depth) + 26, targetY = ICE + 20 + (dy - ICE - 20) * (1 - up);
      fx = hx + 30 * Math.sin(t * (v.surge ? 11 : 4)) * (0.4 + v.s) * sg; fy = targetY + Math.sin(t * 9) * 6 * sg;
      hx = fx - 22; hy = fy;
      fish(fx, fy, 1, 0.9 + v.s * 0.5, body, fin, gold, Math.sin(t * (v.surge ? 24 : 10)) * sg);
      wob = v.surge ? 4 : 1;
      if (v.surge && Math.random() < dt * 22) bubbles.push({ x: fx + (Math.random() - 0.5) * 30, y: fy + 8, r: 2 + Math.random() * 3 });
    }
    // 줄과 찌, 바늘
    const sx = hx + Math.sin(t * 20) * wob * 0.4;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx, hy - 26 > ICE ? Math.min(by, hy) : ICE); ctx.lineTo(sx, hy); ctx.stroke();
    const fy2 = v.state === 'fight' ? Math.min(by, hy - 26) : by;
    ctx.fillStyle = '#e8e4d8'; ctx.beginPath(); ctx.ellipse(bx, fy2, 7, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#d9453a'; ctx.beginPath(); ctx.arc(bx, fy2 - 7, 5, 0, 7); ctx.fill();
    if (v.state !== 'bite' && v.state !== 'fight') { ctx.fillStyle = '#c97a4a'; ctx.beginPath(); ctx.arc(sx, hy, 3.4, 0, 7); ctx.fill(); }
    // 깊이 눈금
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '700 10px sans-serif'; ctx.textAlign = 'right';
    for (const d of [0, 50, 100]) { const y = depthY(d); ctx.fillRect(W - 26, y, 12, 1.5); ctx.fillText(String(d), W - 30, y + 4); }
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(W - 21, depthY(0), 2, depthY(100) - depthY(0));
    ctx.fillStyle = '#f6d860'; ctx.beginPath(); ctx.arc(W - 20, depthY(v.depth), 4.5, 0, 7); ctx.fill();
    if (gold && v.state !== 'wait') { ctx.fillStyle = '#ffe27a'; ctx.font = '900 13px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('✨ 황금인삼송어!', 10, H - 10); }
  }

  return {
    update(v, dt) {
      canvas.classList.toggle('hidden', !v.on);
      if (!v.on) { lastState = ''; return; }
      if (v.state !== lastState) { if (v.state === 'wait') { fx = 280; fy = 100; } lastState = v.state; }
      draw(v, Math.min(dt, 0.05));
    },
  };
}
