// 버스를 타고 이동할 때 3초 남짓 보여 주는 "창밖 풍경" 장면. 그림 파일 없이 그 자리에서 그려요.
// 조용한 산자락과 천천히 흐르는 강(홍천강)이 해질녘 빛 속에서 지나가요. 화면을 누르면 건너뛸 수 있어요.
const DURATION = 3400;

export function playBusRide(fromName, toName) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'busride';
    const cv = document.createElement('canvas');
    const cap = document.createElement('div');
    cap.className = 'busride-cap';
    cap.innerHTML = `<b></b><span>고요한 산과 천천히 흐르는 홍천강</span>`;
    cap.querySelector('b').textContent = `${fromName} → ${toName}`;
    wrap.append(cv, cap);
    document.body.append(wrap);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = (cv.width = Math.round(window.innerWidth * dpr)), H = (cv.height = Math.round(window.innerHeight * dpr));
    const g = cv.getContext('2d');
    const start = performance.now();
    let done = false, raf;

    const ridge = (t, speed, base, amp, color, seed) => {
      g.fillStyle = color;
      g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 8 * dpr) {
        const u = (x / W) * 4 + t * speed + seed;
        const y = base - amp * (0.55 * Math.sin(u) + 0.3 * Math.sin(u * 2.3 + 1.7) + 0.15 * Math.sin(u * 5.1));
        g.lineTo(x, y);
      }
      g.lineTo(W, H); g.closePath(); g.fill();
    };

    function draw(now) {
      const p = Math.min(1, (now - start) / DURATION);
      const t = (now - start) / 1000;
      // 하늘: 복숭아빛 → 연한 금빛
      const sky = g.createLinearGradient(0, 0, 0, H * 0.6);
      sky.addColorStop(0, '#f6c9a0'); sky.addColorStop(0.6, '#fbe3b8'); sky.addColorStop(1, '#fff1d2');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      // 해
      const sg = g.createRadialGradient(W * 0.72, H * 0.3, 4, W * 0.72, H * 0.3, H * 0.28);
      sg.addColorStop(0, 'rgba(255,248,220,1)'); sg.addColorStop(0.25, 'rgba(255,226,170,.7)'); sg.addColorStop(1, 'rgba(255,226,170,0)');
      g.fillStyle = sg; g.fillRect(0, 0, W, H);
      // 먼 산 → 가까운 산 (멀수록 느리게 지나감)
      ridge(t, 0.06, H * 0.52, H * 0.09, '#c9b79a', 0);
      ridge(t, 0.14, H * 0.58, H * 0.11, '#8fa27d', 2);
      ridge(t, 0.3, H * 0.64, H * 0.12, '#5f7f5a', 5);
      // 강: 하늘빛을 받아 반짝이는 띠
      const ry = H * 0.68, rh = H * 0.1;
      const rg = g.createLinearGradient(0, ry, 0, ry + rh);
      rg.addColorStop(0, '#f2c98f'); rg.addColorStop(1, '#8fb6c4');
      g.fillStyle = rg; g.fillRect(0, ry, W, rh);
      g.strokeStyle = 'rgba(255,250,230,.6)'; g.lineWidth = 2 * dpr;
      for (let i = 0; i < 22; i++) {
        const x = ((i * 137 + t * 40 * (1 + (i % 3) * 0.5)) % (W + 80)) - 40;
        const y = ry + 6 * dpr + ((i * 53) % (rh - 10 * dpr));
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26 * dpr, y); g.stroke();
      }
      // 강둑과 가까운 나무 (빠르게 스쳐 감)
      g.fillStyle = '#3f5c3a'; g.fillRect(0, ry + rh, W, H - ry - rh);
      for (let i = 0; i < 7; i++) {
        const x = W - (((t * 0.55 + i / 7) % 1) * (W + 200 * dpr)) + 100 * dpr;
        const s = (0.8 + (i % 3) * 0.25) * dpr;
        g.fillStyle = '#2f4a31';
        g.fillRect(x - 3 * s, ry + rh - 30 * s, 6 * s, 40 * s);
        g.beginPath(); g.moveTo(x - 26 * s, ry + rh - 20 * s); g.lineTo(x, ry + rh - 100 * s); g.lineTo(x + 26 * s, ry + rh - 20 * s); g.fill();
      }
      // 버스 안: 창틀과 앞 좌석 등받이 그림자, 따뜻한 빛
      g.fillStyle = 'rgba(70,45,30,.92)';
      const f = 22 * dpr;
      g.fillRect(0, 0, W, f); g.fillRect(0, H - H * 0.17, W, H * 0.17);
      g.fillRect(0, 0, f, H); g.fillRect(W - f, 0, f, H);
      const px = W * 0.55 + Math.sin(t * 0.7) * 3 * dpr;   // 창기둥이 살짝 흔들림
      g.fillRect(px, 0, 14 * dpr, H);
      g.fillStyle = 'rgba(40,28,22,.95)';
      g.beginPath(); g.roundRect(W * 0.08, H - H * 0.26, W * 0.3, H * 0.2, 16 * dpr); g.fill();
      const warm = g.createLinearGradient(0, 0, W, H);
      warm.addColorStop(0, 'rgba(255,190,110,.18)'); warm.addColorStop(1, 'rgba(255,150,80,.05)');
      g.fillStyle = warm; g.fillRect(0, 0, W, H);
      // 들어오고 나가는 부드러운 페이드
      const fade = Math.min(1, p / 0.12, (1 - p) / 0.15);
      wrap.style.opacity = String(Math.max(0, fade));
      cap.style.opacity = String(Math.max(0, Math.min(1, (p - 0.15) / 0.2, (0.9 - p) / 0.1)));
      if (p < 1 && !done) raf = requestAnimationFrame(draw); else finish();
    }
    function finish() { if (done) return; done = true; cancelAnimationFrame(raf); wrap.remove(); resolve(); }
    wrap.addEventListener('click', finish);
    raf = requestAnimationFrame(draw);
  });
}
