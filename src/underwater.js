// 🔍 꽁꽁축제 물속 화면: 찌를 내린 깊이 그대로 보여 주고, 물고기가 다가와 덥석 무는 모습을 그려요. 2D 캔버스.
export function createUnderwater(canvas) {
  const g = canvas.getContext('2d');
  let t = 0;
  function fish(x, y, s, dir, gold, open, rot = 0) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s * dir, s);
    if (gold) { g.shadowColor = '#ffd75a'; g.shadowBlur = 24; }
    const wag = Math.sin(t * 9 + x * 0.05) * 6;
    g.fillStyle = gold ? '#f2c94c' : '#8fae8b';
    g.beginPath(); g.moveTo(-34, 0); g.lineTo(-54, -15 + wag); g.lineTo(-48, 0); g.lineTo(-54, 15 + wag); g.fill();
    g.beginPath(); g.ellipse(0, 0, 38, 16, 0, 0, 7); g.fill();
    g.shadowBlur = 0;
    g.fillStyle = gold ? '#fff0b0' : '#e89a9a'; g.fillRect(-28, -2, 50, 5);
    g.fillStyle = gold ? '#e0a21a' : '#2c3a33';
    for (const [a, b] of [[-18, -8], [-6, -11], [6, -9], [-10, 8], [12, -6]]) { g.beginPath(); g.arc(a, b, 1.8, 0, 7); g.fill(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(23, -4, 4.5, 0, 7); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(24, -4, 2.3, 0, 7); g.fill();
    if (open) { g.fillStyle = '#7a2b2b'; g.beginPath(); g.moveTo(40, -8); g.lineTo(24, 3); g.lineTo(40, 11); g.fill(); }
    g.restore();
  }
  // v: { phase: 'lower'|'wait'|'bite'|'fight', depth: 0~1, near: 0~1(입질이 가까움), surge, gold, release }
  function draw(v, dt) {
    canvas.classList.remove('hidden');
    t += dt;
    const W = canvas.clientWidth, H = canvas.clientHeight, k = Math.min(2, window.devicePixelRatio || 1);
    if (!W || !H) return;
    if (canvas.width !== Math.round(W * k) || canvas.height !== Math.round(H * k)) { canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); }
    g.setTransform(k, 0, 0, k, 0, 0);
    const water = g.createLinearGradient(0, 30, 0, H); water.addColorStop(0, '#6fc3dc'); water.addColorStop(1, '#0d3552');
    g.fillStyle = water; g.fillRect(0, 0, W, H);
    g.fillStyle = '#e8f4f8'; g.fillRect(0, 0, W, 30); g.fillStyle = '#6fc3dc'; g.fillRect(W / 2 - 30, 18, 60, 14);
    g.fillStyle = 'rgba(255,255,255,.09)';
    for (const a of [0.1, 0.45, 0.75]) { const x = W * a + Math.sin(t * 0.5 + a * 9) * 10; g.beginPath(); g.moveTo(x, 30); g.lineTo(x + 36, 30); g.lineTo(x - 10, H); g.lineTo(x - 80, H); g.fill(); }
    g.fillStyle = '#4a4636'; g.fillRect(0, H - 12, W, 12);
    g.strokeStyle = '#3d7a4a'; g.lineWidth = 3;
    for (const x of [22, 36, W - 40, W - 18]) { g.beginPath(); g.moveTo(x, H - 12); g.quadraticCurveTo(x + 10 + Math.sin(t * 1.5 + x) * 6, H - 36, x, H - 58); g.stroke(); }
    if (v.release) for (let i = 0; i < 7; i++) { const x = ((t * (18 + i * 5) + i * 97) % (W + 80)) - 40; fish(x, 46 + ((i * 53) % Math.max(20, H - 80)), 0.28, 1, false, false); }
    else { fish(((t * 14) % (W + 80)) - 40, H * 0.3, 0.35, 1, false, false); fish(W + 40 - ((t * 10) % (W + 80)), H * 0.72, 0.4, -1, false, false); }

    const fight = v.phase === 'fight', bite = v.phase === 'bite';
    const amp = fight ? (v.surge ? 46 : 18) : 0;
    const lx = W / 2 + Math.sin(t * (v.surge ? 11 : 4)) * amp;
    const ly = 38 + v.depth * (H - 66) + (bite ? Math.abs(Math.sin(t * 20)) * 8 : Math.sin(t * 2.4) * 2);
    g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(W / 2, 18); g.quadraticCurveTo(W / 2 + (bite ? Math.sin(t * 30) * 14 : 0), (ly + 18) / 2, lx, ly); g.stroke();
    g.fillStyle = '#d9453a'; g.beginPath(); g.ellipse(lx, ly, 5, 10, 0, 0, 7); g.fill(); g.fillStyle = '#f7f3ea'; g.fillRect(lx - 5, ly - 3, 10, 5);

    if (bite || fight) {
      fish(lx - 42 * 1.1, ly + 8, 1.1, 1, v.gold, bite || v.surge, Math.sin(t * (fight ? 14 : 18)) * (v.surge ? 0.35 : 0.14));
      g.strokeStyle = v.gold ? '#ffe27a' : '#fff'; g.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) { const p = (t * 1.6 + i / 6) % 1; g.beginPath(); g.arc(lx + Math.sin(i * 2.4) * 30 * p, ly - p * 60, 2 + (i % 3), 0, 7); g.stroke(); }
    } else if (v.phase === 'wait') {                       // 기다리는 동안 어슬렁거리다가 입질 직전에 다가온다
      const far = 96 - 56 * v.near;
      fish(lx + far + Math.sin(t * 1.7) * 14 * (1 - v.near), ly + 18 * (1 - v.near) + Math.sin(t * 2.2) * 8, 0.85, -1, false, false, 0.1);
    }
    g.font = '800 13px sans-serif'; g.fillStyle = '#2b4a5a'; g.textAlign = 'left'; g.fillText('🔍 얼음 아래', 10, 16);
    g.textAlign = 'right'; g.fillText(`깊이 ${Math.round(v.depth * 100)}`, W - 10, 16);
    if (bite) { g.textAlign = 'center'; g.font = '900 20px sans-serif'; g.fillStyle = v.gold ? '#ffe27a' : '#fff'; g.fillText(v.gold ? '✨ 황금빛 입질!' : '❗ 입질!', W / 2, H - 22); }
  }
  return { draw, hide: () => canvas.classList.add('hidden') };
}
