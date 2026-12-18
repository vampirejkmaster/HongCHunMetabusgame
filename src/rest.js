// 쉬는 의자: 농부의 뒷모습과 산들바람 부는 노을. 그림 파일 없이 그려요. 화면을 누르거나 키를 누르면 끝나요.
import { gameHourNow } from './game-time.js';
import { playRestMusic } from './rest-music.js';
import { QUOTES, makeDeck } from './rest-quotes.js';

const nextQuote = makeDeck(QUOTES);                  // 일어났다 다시 앉아도 안 본 글부터 이어진다
const QUOTE_SHOW = 16000, QUOTE_FADE = 2500;        // 한 글이 머무는 시간 · 사라지고 나타나는 시간(ms)

// ridge: 먼 산→가까운 산, fall: 흩날리는 것
const LOOK = {
  spring: { sky: ['#8f8ac0', '#f4a9a0', '#ffe0b0'], ridge: ['#a98aa8', '#7d7590', '#4d6258'], river: '#f2b39c', ground: '#4f6b43', grass: '#7fa05a', fall: ['#f7c6d6', '#fde4ec'], cap: '꽃바람이 부는 저녁' },
  summer: { sky: ['#4a5a9a', '#f08a6a', '#ffd27a'], ridge: ['#8a6f95', '#52607a', '#24483a'], river: '#f5a672', ground: '#2c5232', grass: '#4f8545', fall: ['#f8f7a0'], cap: '반딧불이 뜨는 여름 저녁' },
  autumn: { sky: ['#7a5a80', '#ee7f4f', '#ffd089'], ridge: ['#a9677a', '#8a4f45', '#62382a'], river: '#f59a62', ground: '#6b4a2a', grass: '#c59540', fall: ['#d9822b', '#c4452d', '#e2b233'], cap: '단풍이 물드는 저녁' },
  winter: { sky: ['#5a6798', '#d99aa8', '#ffdcc0'], ridge: ['#c6bfd6', '#9a9cbd', '#6f7d9c'], river: '#c9b3c4', ground: '#e4e6f0', grass: '#a89c8c', fall: ['#ffffff'], cap: '눈 내리는 고요한 저녁' },
};

let open = false;
export const isResting = () => open;
export function playRest(season) {
  if (open) return;
  open = true;
  const L = LOOK[season] || LOOK.autumn;
  const wrap = document.createElement('div');
  wrap.className = 'busride';
  const cv = document.createElement('canvas');
  const cap = document.createElement('div');
  cap.className = 'busride-cap';
  cap.innerHTML = '<b>마음 편하게 쉬는 중</b><span></span>';
  cap.querySelector('span').textContent = L.cap;
  cap.style.textShadow = '0 1px 3px rgba(35,20,45,.95), 0 0 12px rgba(35,20,45,.8)';
  const up = document.createElement('button');
  up.type = 'button'; up.className = 'busride-skip'; up.textContent = '일어나기';
  const quote = document.createElement('p');
  quote.className = 'rest-quote';
  quote.setAttribute('aria-live', 'polite');
  quote.style.transitionDuration = `${QUOTE_FADE}ms`;
  let quoteTimer = setTimeout(showQuote, 1200);
  function showQuote() {
    quote.textContent = nextQuote();
    quote.classList.add('on');
    quoteTimer = setTimeout(() => { quote.classList.remove('on'); quoteTimer = setTimeout(showQuote, QUOTE_FADE); }, QUOTE_SHOW);
  }
  wrap.append(cv, quote, cap, up);
  document.body.append(wrap);
  const g = cv.getContext('2d');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const music = playRestMusic(Math.floor(gameHourNow()));
  const start = performance.now();
  let raf;

  function draw(now) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.round(window.innerWidth * dpr), H = Math.round(window.innerHeight * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const t = still ? 0 : (now - start) / 1000;
    const u = Math.min(W / 400, H / 620);                              // 화면 크기에 맞춘 단위
    const circle = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };

    const sky = g.createLinearGradient(0, 0, 0, H * 0.6);
    L.sky.forEach((c, i) => sky.addColorStop(i / 2, c));
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const sx = W * 0.62, sy = H * 0.4;
    const glow = g.createRadialGradient(sx, sy, 0, sx, sy, 190 * u);
    glow.addColorStop(0, 'rgba(255,240,200,.95)'); glow.addColorStop(1, 'rgba(255,200,130,0)');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
    circle(sx, sy, 34 * u, '#fff1c4');
    // 천천히 흐르는 구름
    g.fillStyle = 'rgba(255,225,205,.55)';
    for (let i = 0; i < 4; i++) {
      const x = ((i * 0.31 + t * 0.006) % 1.3 - 0.15) * W, y = H * (0.1 + (i % 3) * 0.07);
      g.beginPath(); g.ellipse(x, y, 62 * u, 9 * u, 0, 0, Math.PI * 2); g.ellipse(x + 30 * u, y - 7 * u, 34 * u, 9 * u, 0, 0, Math.PI * 2); g.fill();
    }
    L.ridge.forEach((c, k) => {
      g.fillStyle = c; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8) {
        const a = (x / W) * (4 + k) + k * 2.6;
        g.lineTo(x, H * (0.48 + k * 0.06) - H * 0.07 * (0.6 * Math.sin(a) + 0.4 * Math.sin(a * 2.3 + 1)));
      }
      g.lineTo(W, H); g.fill();
    });
    // 노을이 비치는 강
    g.fillStyle = L.river; g.fillRect(0, H * 0.66, W, H * 0.09);
    g.strokeStyle = 'rgba(255,245,215,.8)'; g.lineWidth = 2 * u;
    for (let i = 0; i < 20; i++) {
      const y = H * (0.67 + (i % 7) * 0.011), x = sx + Math.sin(i * 7.3) * 70 * u * (1 + (i % 7) / 4), w = (10 + 14 * Math.abs(Math.sin(t * 0.8 + i))) * u;
      g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y); g.stroke();
    }
    g.fillStyle = L.ground; g.fillRect(0, H * 0.75, W, H * 0.25);

    // 의자에 앉은 농부의 뒷모습
    const fx = W * 0.34, fy = H * 0.75, breath = Math.sin(t * 1.4) * 1.5 * u;
    const box = (x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(fx + x * u, fy + y * u, w * u, h * u, 5 * u); g.fill(); };
    box(-42, -6, 10, 48, '#4a3020'); box(32, -6, 10, 48, '#4a3020');
    box(-30, -88 + breath / u, 60, 80, '#b85f3c');                  // 등
    circle(fx, fy - 102 * u + breath, 21 * u, '#3a2a20');           // 머리
    g.fillStyle = '#b9894a';                                        // 갈색 밀짚모자
    g.beginPath(); g.ellipse(fx, fy - 112 * u + breath, 45 * u, 11 * u, 0, 0, Math.PI * 2); g.fill();
    box(-22, -136 + breath / u, 44, 24, '#b9894a');
    box(-22, -118 + breath / u, 44, 6, '#6e4a2a');
    box(-48, -46, 96, 12, '#8a6440'); box(-48, -26, 96, 12, '#8a6440'); box(-48, -6, 96, 12, '#7a5534');   // 의자 등받이

    // 바람에 눕는 풀
    g.strokeStyle = L.grass; g.lineWidth = 2.4 * u; g.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const x = ((i * 0.618) % 1) * W, y = H * (0.9 + ((i * 0.377) % 1) * 0.11), h = (16 + (i % 5) * 7) * u;
      const sway = (5 + Math.sin(t * 1.3 + x / (90 * u)) * 9) * u;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h * 0.6, x + sway, y - h); g.stroke();
    }
    // 흩날리는 꽃잎·반딧불·낙엽·눈
    for (let i = 0; i < (season === 'winter' ? 70 : 26); i++) {
      const c = L.fall[i % L.fall.length];
      const fly = season === 'summer';
      const x = (((i * 0.618) + t * (fly ? 0.004 : 0.03) * (1 + (i % 3))) % 1) * W + Math.sin(t + i) * 14 * u;
      const y = fly ? H * (0.6 + ((i * 0.377) % 1) * 0.35) + Math.sin(t * 0.7 + i * 2) * 18 * u : (((i * 0.377) + t * 0.035 * (1 + (i % 4) * 0.3)) % 1) * H;
      g.globalAlpha = fly ? 0.35 + 0.65 * Math.abs(Math.sin(t * 1.1 + i)) : 0.9;
      if (fly || season === 'winter') circle(x, y, (fly ? 2.4 : 1.4 + (i % 3)) * u, c);
      else { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 5 * u, 2.6 * u, t * 1.5 + i, 0, Math.PI * 2); g.fill(); }
    }
    g.globalAlpha = 1;
    wrap.style.opacity = String(Math.min(1, (now - start) / 900));
    raf = requestAnimationFrame(draw);
  }

  // 키를 누르면 바로 일어난다. 누른 키는 그대로 게임에 전달돼 걷기 시작한다
  function finish() {
    if (!open) return; open = false;
    cancelAnimationFrame(raf);
    clearTimeout(quoteTimer);
    removeEventListener('keydown', finish);
    music.stop(1);
    wrap.remove();
  }
  wrap.addEventListener('click', finish);
  addEventListener('keydown', finish);
  up.focus({ preventScroll: true });
  raf = requestAnimationFrame(draw);
}
