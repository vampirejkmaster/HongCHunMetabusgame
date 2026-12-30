// 쉬는 의자: 농부의 뒷모습과 산들바람 부는 노을(3D, rest-view.js). 화면을 누르거나 키를 누르면 끝나요.
import { QUOTES, makeDeck } from './rest-quotes.js';
import { openSeat } from './seat-view.js';
import { buildRest } from './rest-view.js';

const nextQuote = makeDeck(QUOTES);                  // 일어났다 다시 앉아도 안 본 글부터 이어진다
const QUOTE_SHOW = 16000, QUOTE_FADE = 2500;        // 한 글이 머무는 시간 · 사라지고 나타나는 시간(ms)

// ridge: 먼 산→가까운 산, woods: 나무, fall: 흩날리는 것
const LOOK = {
  spring: { sky: ['#8f8ac0', '#f4a9a0', '#ffe0b0'], ridge: ['#a98aa8', '#7d7590', '#4d6258'], river: '#f2b39c', ground: '#4f6b43', grass: '#7fa05a', woods: ['#e8a3b8', '#a8bf72', '#f0bccb'], fall: ['#f7c6d6', '#fde4ec'], cap: '꽃바람이 부는 저녁' },
  summer: { sky: ['#4a5a9a', '#f08a6a', '#ffd27a'], ridge: ['#8a6f95', '#52607a', '#24483a'], river: '#f5a672', ground: '#2c5232', grass: '#4f8545', woods: ['#3f7a45', '#4f8a48', '#35683f'], fall: ['#f8f7a0'], cap: '반딧불이 뜨는 여름 저녁' },
  autumn: { sky: ['#7a5a80', '#ee7f4f', '#ffd089'], ridge: ['#a9677a', '#8a4f45', '#62382a'], river: '#f59a62', ground: '#6b4a2a', grass: '#c59540', woods: ['#d9822b', '#c4452d', '#d9a53a'], fall: ['#d9822b', '#c4452d', '#e2b233'], cap: '단풍이 물드는 저녁' },
  winter: { sky: ['#5a6798', '#d99aa8', '#ffdcc0'], ridge: ['#c6bfd6', '#9a9cbd', '#6f7d9c'], river: '#c9b3c4', ground: '#e4e6f0', grass: '#a89c8c', woods: ['#7f93a0', '#8fa3ad', '#6f8592'], fall: ['#ffffff'], cap: '눈 내리는 고요한 저녁' },
};

let open = false;
export const isResting = () => open;
export function playRest(season) {
  if (open) return;
  open = true;
  const L = LOOK[season] || LOOK.autumn;
  const wrap = document.createElement('div');
  wrap.className = 'busride';
  const cap = document.createElement('div');
  cap.className = 'busride-cap';
  cap.innerHTML = '<b>마음 편하게 쉬는 중</b><span></span>';
  cap.querySelector('span').textContent = L.cap;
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
  wrap.append(quote, cap, up); wrap.style.opacity = '0';
  document.body.append(wrap);
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = performance.now(), close = openSeat(wrap, () => buildRest(L, season, still), () => (performance.now() - start) / 1000);
  let raf = requestAnimationFrame(function appear(now) {
    const k = Math.min(1, Math.max(0, now - start) / 900); wrap.style.opacity = String(k);
    if (k < 1) raf = requestAnimationFrame(appear);
  });

  // 키를 누르면 바로 일어난다. 누른 키는 그대로 게임에 전달돼 걷기 시작한다
  function finish() {
    if (!open) return; open = false;
    cancelAnimationFrame(raf);
    clearTimeout(quoteTimer);
    removeEventListener('keydown', finish);
    close(); wrap.remove();
  }
  wrap.addEventListener('click', finish);
  addEventListener('keydown', finish);
  up.focus({ preventScroll: true });
}
