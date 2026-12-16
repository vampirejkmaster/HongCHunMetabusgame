// 버스를 타고 이동할 때 5초 동안 보여 주는 "창밖 풍경" 장면. 그림 파일 없이 그 자리에서 그려요.
// 지금 계절(봄·여름·가을·겨울)과 날씨(맑음·흐림·안개·비·눈)에 맞는 풍경과 편안한 음악이 나오고, "바로 이동" 버튼으로 건너뛸 수 있어요.
import { playScenery } from './music.js';

const DURATION = 5000;
const INTRO_DURATION = 6500;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };

// 계절별 풍경. ridge: 먼 산→가까운 산, trees: 나무 모양과 색
const LOOK = {
  spring: { skyTop: '#cfe6f0', skyBot: '#f4f9e8', sun: '#fffbe0', ridge: ['#c3d3c0', '#93bb86', '#5f9a5a'], river: ['#bfe0e8', '#7fb3c9'], bank: '#6aa05a', trunk: '#5a4630', crowns: ['#f2b8cc', '#b7da86', '#f7dbe4'], shape: 'round', fall: 'petal', warm: 'rgba(255,230,200,.10)', cap: '꽃이 피는 산과 천천히 흐르는 홍천강' },
  summer: { skyTop: '#a9d6ee', skyBot: '#e9f6ee', sun: '#fffbe6', ridge: ['#a8c4a8', '#5f9a58', '#2f6f3f'], river: ['#8cc4d8', '#4f8fb0'], bank: '#3f7a3f', trunk: '#4a3a28', crowns: ['#4f8f45', '#3f7a3a', '#5f9f4f'], shape: 'round', fall: null, warm: 'rgba(255,240,200,.08)', cap: '푸르른 산과 시원하게 흐르는 홍천강' },
  autumn: { skyTop: '#f6c9a0', skyBot: '#fff1d2', sun: '#fff8dc', ridge: ['#d9b98a', '#c58a4a', '#a8532c'], river: ['#f2c98f', '#8fb6c4'], bank: '#7a5a2e', trunk: '#4a3626', crowns: ['#d9822b', '#c4452d', '#e2b233'], shape: 'round', fall: 'leaf', warm: 'rgba(255,170,90,.16)', cap: '단풍 든 산과 고요한 홍천강' },
  winter: { skyTop: '#dfe8f0', skyBot: '#f4f7fa', sun: '#fffdf4', ridge: ['#d4dde6', '#b7c4d0', '#93a5b5'], river: ['#cfe0e8', '#8fb0c0'], bank: '#eef3f6', trunk: '#4a3a2c', crowns: ['#2f4a31', '#35523a', '#2b4430'], shape: 'pine', fall: 'snow', warm: 'rgba(210,225,255,.10)', cap: '눈 덮인 산과 고요한 홍천강' },
};
// 인트로 전용: 계절·날씨와 상관없이 늘 맑고 경쾌한 여행 풍경
LOOK.intro = { skyTop: '#6fc0f0', skyBot: '#e6f6ff', sun: '#fffbe0', ridge: ['#a6d8b0', '#6cbf6c', '#3f9f4c'], river: ['#8fe0f2', '#4fb4dc'], bank: '#5fb352', trunk: '#6a4a30', crowns: ['#5fc255', '#7fd262', '#4fb04c'], shape: 'round', fall: 'petal', warm: 'rgba(255,246,200,.10)', cap: '푸른 산과 반짝이는 홍천강' };
const CAP_BY_KIND = { rain: '빗소리 속의 산과 홍천강', snow: '소복소복 눈 내리는 산과 홍천강', fog: '안개 낀 고요한 산과 홍천강' };

export function playBusRide(fromName, toName, env = {}) {
  const intro = !!env.intro;
  const season = intro ? 'intro' : (LOOK[env.season] ? env.season : 'autumn');
  const kind = intro ? 'clear' : (env.kind || 'clear');
  const L = LOOK[season];                 // 처음 접속할 때의 인트로: 끝에 홍천터미널에 서행하며 도착
  const DUR = intro ? INTRO_DURATION : DURATION;
  // 날씨를 풍경 색에 섞는다
  const grey = '#9aa8b0', white = '#f4f7fa', fogc = '#e6e9ea';
  const tint = (c, k) => (k === 'rain' ? mix(c, grey, 0.5) : k === 'cloud' ? mix(c, grey, 0.25) : k === 'fog' ? mix(c, fogc, 0.55) : k === 'snow' ? mix(c, white, 0.35) : mix(c, c, 0));
  const fall = kind === 'rain' ? 'rain' : kind === 'snow' ? 'snow' : kind === 'fog' ? null : L.fall;

  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'busride';
    const cv = document.createElement('canvas');
    const cap = document.createElement('div');
    cap.className = 'busride-cap';
    cap.innerHTML = '<b></b><span></span>';
    cap.querySelector('b').textContent = intro ? '답답한 도시를 떠나는 중' : `${fromName} → ${toName}`;
    cap.querySelector('span').textContent = intro ? '홍천행 버스' : (CAP_BY_KIND[kind] || L.cap);
    const skip = document.createElement('button');
    skip.type = 'button'; skip.className = 'busride-skip'; skip.textContent = intro ? '건너뛰기 ⏩' : '⏩ 바로 이동';
    wrap.append(cv, cap, skip);
    document.body.append(wrap);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = (cv.width = Math.round(window.innerWidth * dpr)), H = (cv.height = Math.round(window.innerHeight * dpr));
    const g = cv.getContext('2d');
    const start = performance.now();
    let done = false, raf;
    const music = playScenery({ season, kind, travel: intro });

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

    let swayT = 0;
    function tree(x, baseY, s, i) {
      const sw = intro ? Math.sin(swayT * 2.2 + i * 1.7) * 4 * s : 0;     // 바람에 흔들리는 나무
      g.fillStyle = L.trunk;
      g.fillRect(x - 3 * s, baseY - 30 * s, 6 * s, 40 * s);
      const c = tint(L.crowns[i % L.crowns.length], kind);
      g.fillStyle = c;
      if (L.shape === 'round') {
        g.beginPath(); g.arc(x + sw, baseY - 62 * s, 32 * s, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(x - 18 * s + sw, baseY - 46 * s, 22 * s, 0, Math.PI * 2); g.arc(x + 18 * s + sw, baseY - 46 * s, 22 * s, 0, Math.PI * 2); g.fill();
      } else {
        g.beginPath(); g.moveTo(x - 26 * s, baseY - 20 * s); g.lineTo(x, baseY - 100 * s); g.lineTo(x + 26 * s, baseY - 20 * s); g.fill();
        g.fillStyle = 'rgba(250,252,255,.92)';                         // 가지 위에 눈
        g.beginPath(); g.moveTo(x - 12 * s, baseY - 68 * s); g.lineTo(x, baseY - 100 * s); g.lineTo(x + 12 * s, baseY - 68 * s); g.closePath(); g.fill();
      }
    }

    // 처음 2초 남짓: 회색 도시에서 출발해 점점 맑고 푸른 풍경으로 (도시 → 홍천)
    const smooth = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
    function urban(t, p) {
      const u = 1 - smooth((p - 0.08) / 0.3);
      if (u <= 0.01) return;
      g.fillStyle = `rgba(150,156,162,${0.78 * u})`; g.fillRect(0, 0, W, H);            // 흐릿한 회색 빛
      const gy = H * 0.7;
      for (let i = 0; i < 9; i++) {                                                       // 빌딩들이 뒤로 스쳐 간다
        const bw = (70 + (i * 37) % 60) * dpr, bh = (H * 0.28) + ((i * 53) % 120) * dpr;
        const x = W - (((t * 0.28 + i / 9) % 1) * (W + 200 * dpr)) + 80 * dpr;
        g.fillStyle = `rgba(${96 + (i % 3) * 14},${100 + (i % 3) * 14},${108 + (i % 3) * 14},${u})`;
        g.fillRect(x, gy - bh, bw, bh + H * 0.1);
        g.fillStyle = `rgba(240,225,170,${0.5 * u})`;
        for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) g.fillRect(x + (8 + c * 20) * dpr, gy - bh + (12 + r * 26) * dpr, 10 * dpr, 12 * dpr);
      }
      g.fillStyle = `rgba(90,94,100,${u})`; g.fillRect(0, gy + H * 0.08, W, H * 0.3);   // 회색 도로
    }
    // 시원한 바람: 가로로 스치는 얇은 흰 줄
    function wind(t, p) {
      const a = smooth((p - 0.25) / 0.3) * 0.5;
      if (a <= 0) return;
      g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 1.5 * dpr;
      for (let i = 0; i < 9; i++) {
        const x = W - (((t * (0.5 + (i % 3) * 0.2) + i * 0.173) % 1) * (W + 160 * dpr)) + 80 * dpr;
        const y = H * (0.18 + (i * 0.061) % 0.45);
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 40 * dpr, y - 6 * dpr, x + 90 * dpr, y); g.stroke();
      }
    }
    // 홍천터미널: 오른쪽에서 천천히 들어와 멈춘다
    let arrived = false, fresh = false;
    function terminal(p) {
      const q = Math.max(0, Math.min(1, (p - 0.5) / 0.42));
      const e = 1 - Math.pow(1 - q, 2.2);
      if (q <= 0) return;
      const gy = H * 0.68 + H * 0.1;                 // 강둑 윗선
      const bw = Math.min(W * 0.62, 420 * dpr), bh = bw * 0.42;
      const x = W * 1.05 - (W * 1.05 - W * 0.2) * e;
      g.fillStyle = tint('#f1e3c4', kind); g.fillRect(x, gy - bh, bw, bh);
      g.fillStyle = tint('#b5543a', kind);
      g.beginPath(); g.moveTo(x - 12 * dpr, gy - bh); g.lineTo(x + bw / 2, gy - bh - bh * 0.32); g.lineTo(x + bw + 12 * dpr, gy - bh); g.closePath(); g.fill();
      g.fillStyle = tint('#8fb7c9', kind);
      for (let i = 0; i < 3; i++) g.fillRect(x + bw * (0.1 + i * 0.3), gy - bh * 0.78, bw * 0.2, bh * 0.36);
      g.fillStyle = '#5a3d28'; g.fillRect(x + bw * 0.42, gy - bh * 0.34, bw * 0.16, bh * 0.34);
      g.fillStyle = '#fff6e0'; g.beginPath(); g.roundRect(x + bw * 0.16, gy - bh - bh * 0.2, bw * 0.68, bh * 0.2, 6 * dpr); g.fill();
      g.fillStyle = '#4a3520'; g.font = `700 ${Math.round(bh * 0.14)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('홍천터미널', x + bw / 2, gy - bh - bh * 0.1);
      if (p > 0.82 && !arrived) { arrived = true; cap.querySelector('b').textContent = '홍천터미널'; cap.querySelector('span').textContent = '도착했어요'; }
    }

    function particles(t) {
      if (!fall) return;
      const n = fall === 'rain' ? 90 : 70;
      for (let i = 0; i < n; i++) {
        const sp = fall === 'rain' ? 900 : fall === 'snow' ? 70 : 90;
        const y = ((i * 97) % H + t * sp * dpr * (0.7 + (i % 5) * 0.12)) % (H + 20) - 10;
        const x = (((i * 53) % W) - t * (fall === 'rain' ? 120 : 110) * dpr * (0.5 + (i % 4) * 0.2) + Math.sin(t * 1.3 + i) * 18 * dpr + W * 4) % (W + 20) - 10;
        if (fall === 'rain') { g.strokeStyle = 'rgba(220,235,245,.55)'; g.lineWidth = dpr; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4 * dpr, y + 16 * dpr); g.stroke(); }
        else if (fall === 'snow') { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x, y, (1.6 + (i % 3)) * dpr, 0, Math.PI * 2); g.fill(); }
        else {
          g.fillStyle = fall === 'leaf' ? ['#d9822b', '#c4452d', '#e2b233'][i % 3] : ['#f7c6d6', '#fde4ec', '#ffffff'][i % 3];
          g.save(); g.translate(x, y); g.rotate(t * 1.5 + i); g.beginPath(); g.ellipse(0, 0, 5 * dpr, 2.6 * dpr, 0, 0, Math.PI * 2); g.fill(); g.restore();
        }
      }
    }

    function draw(now) {
      const p = Math.min(1, (now - start) / DUR);
      let t = (now - start) / 1000;
      if (intro) {                                   // 도착이 가까워지면 점점 느려져 터미널 앞에 멈춘다
        const T = DUR / 1000, s0 = T * 0.62, d = Math.max(0, t - s0), Ls = T - s0;
        t = t <= s0 ? t : s0 + d - (d * d) / (2 * Ls);
      }
      swayT = t;
      // 하늘
      const sky = g.createLinearGradient(0, 0, 0, H * 0.6);
      sky.addColorStop(0, tint(L.skyTop, kind)); sky.addColorStop(1, tint(L.skyBot, kind));
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      // 해 (맑거나 약간 흐릴 때만)
      if (kind === 'clear' || kind === 'cloud') {
        const a = kind === 'clear' ? 1 : 0.45;
        const sg = g.createRadialGradient(W * 0.72, H * 0.3, 4, W * 0.72, H * 0.3, H * 0.28);
        sg.addColorStop(0, `rgba(255,248,220,${a})`); sg.addColorStop(0.25, `rgba(255,236,190,${0.7 * a})`); sg.addColorStop(1, 'rgba(255,236,190,0)');
        g.fillStyle = sg; g.fillRect(0, 0, W, H);
      }
      // 먼 산 → 가까운 산
      ridge(t, 0.05, H * 0.52, H * 0.09, tint(L.ridge[0], kind), 0);
      ridge(t, 0.11, H * 0.58, H * 0.11, tint(L.ridge[1], kind), 2);
      ridge(t, 0.24, H * 0.64, H * 0.12, tint(L.ridge[2], kind), 5);
      // 강
      const ry = H * 0.68, rh = H * 0.1;
      const rg = g.createLinearGradient(0, ry, 0, ry + rh);
      rg.addColorStop(0, tint(L.river[0], kind)); rg.addColorStop(1, tint(L.river[1], kind));
      g.fillStyle = rg; g.fillRect(0, ry, W, rh);
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2 * dpr;
      for (let i = 0; i < 22; i++) {
        const x = ((i * 137 + t * 32 * (1 + (i % 3) * 0.5)) % (W + 80)) - 40;
        const y = ry + 6 * dpr + ((i * 53) % (rh - 10 * dpr));
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26 * dpr, y); g.stroke();
      }
      // 강둑과 스쳐 가는 나무
      g.fillStyle = tint(L.bank, kind); g.fillRect(0, ry + rh, W, H - ry - rh);
      for (let i = 0; i < 7; i++) {
        const x = W - (((t * 0.4 + i / 7) % 1) * (W + 200 * dpr)) + 100 * dpr;
        tree(x, ry + rh, (0.8 + (i % 3) * 0.25) * dpr, i);
      }
      if (intro && !arrived && p > 0.3 && !fresh) { fresh = true; cap.querySelector('b').textContent = '시원한 바람 부는 홍천으로'; cap.querySelector('span').textContent = CAP_BY_KIND[kind] || L.cap; }
      if (intro) { terminal(p); wind(t, p); urban(t, p); }
      particles(t);
      // 버스 안: 창틀, 창기둥, 앞 좌석, 따뜻한 빛
      g.fillStyle = 'rgba(70,45,30,.92)';
      const f = 22 * dpr;
      g.fillRect(0, 0, W, f); g.fillRect(0, H - H * 0.17, W, H * 0.17);
      g.fillRect(0, 0, f, H); g.fillRect(W - f, 0, f, H);
      const px = W * 0.55 + Math.sin(t * 0.7) * 3 * dpr;
      g.fillRect(px, 0, 14 * dpr, H);
      g.fillStyle = 'rgba(40,28,22,.95)';
      g.beginPath(); g.roundRect(W * 0.08, H - H * 0.26, W * 0.3, H * 0.2, 16 * dpr); g.fill();
      g.fillStyle = L.warm; g.fillRect(0, 0, W, H);
      if (kind === 'rain') { g.fillStyle = 'rgba(40,55,70,.18)'; g.fillRect(0, 0, W, H); }
      // 들어오고 나가는 페이드
      const fade = Math.min(1, p / 0.08, (1 - p) / 0.1);
      wrap.style.opacity = String(Math.max(0, fade));
      cap.style.opacity = String(Math.max(0, Math.min(1, (p - 0.1) / 0.12, (0.92 - p) / 0.08)));
      if (p < 1 && !done) raf = requestAnimationFrame(draw); else finish();
    }
    function finish() {
      if (done) return; done = true; cancelAnimationFrame(raf);
      music.stop(0.6);
      wrap.remove(); resolve();
    }
    skip.addEventListener('click', (e) => { e.stopPropagation(); finish(); });
    raf = requestAnimationFrame(draw);
  });
}
