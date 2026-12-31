// 이미 면에 사는 사람이 시작하기를 눌렀을 때 1.5~3초 나오는 로딩화면. 그동안 뒤에서 마을을 불러오고 그려 둔다. 시간 셈과 글은 enter-rules.js
import { enterStep, tips, NEWS } from './enter-rules.js';
import { titleLayout } from './title.js';

const TIP_KEY = 'hc.enterTip';
function nextTip() {
  const list = tips(Date.now()); let n = 0;
  try { n = Number(localStorage.getItem(TIP_KEY)) || 0; localStorage.setItem(TIP_KEY, String(n + 1)); } catch { n = Math.floor(Math.random() * list.length); }
  return list[Math.abs(n) % list.length];
}
// place: 면 이름, loads(): { all, done } 모형을 불러오는 정도. drawn(): 뒤에서 마을을 한 번 그릴 때마다 부른다
export function enterView(place, loads, onDone) {
  const dlg = document.createElement('dialog'), t0 = performance.now(); let was = 0, frames = 0, over = false;
  dlg.id = 'enter-dlg'; dlg.tabIndex = -1; dlg.dataset.art = titleLayout(innerWidth, innerHeight).art; dlg.setAttribute('aria-labelledby', 'enter-name'); dlg.setAttribute('aria-describedby', 'enter-tip');
  dlg.innerHTML = `<div><h2 id="enter-name">🏡 ${place}으로 가는 중</h2><div class="enter-bar" role="progressbar" aria-label="마을 불러오는 중" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>${NEWS ? '<p class="news"></p>' : ''}<p id="enter-tip"></p></div>`;
  dlg.querySelector('#enter-tip').textContent = nextTip(); if (NEWS) dlg.querySelector('.news').textContent = NEWS;
  const bar = dlg.querySelector('.enter-bar'), turn = () => { dlg.dataset.art = titleLayout(innerWidth, innerHeight).art; };
  dlg.addEventListener('keydown', (e) => { e.stopPropagation(); e.preventDefault(); });      // 농부가 움직이거나 Esc 로 닫히지 않게
  dlg.addEventListener('cancel', (e) => e.preventDefault());
  addEventListener('resize', turn);
  document.body.append(dlg); dlg.showModal(); dlg.focus();
  // 화면 그리기가 막히거나 실패해도 끝나도록 매 프레임이 아니라 타이머로 센다
  const tick = () => {
    const s = enterStep({ ms: performance.now() - t0, ...loads(), drawn: frames, was });
    was = s.bar; bar.firstChild.style.transform = `scaleX(${was})`; bar.setAttribute('aria-valuenow', Math.round(was * 100));
    if (!s.over || over) return;
    over = true; clearInterval(timer); removeEventListener('resize', turn); dlg.close(); dlg.remove(); onDone();
  };
  const timer = setInterval(tick, 50); let shown = false;
  requestAnimationFrame(() => requestAnimationFrame(() => { shown = true; tick(); }));      // 막대를 0에서 불러온 만큼으로
  // 마을을 처음 그리는 동안 화면이 잠깐 막힌다. 로딩화면이 눈에 보인 뒤(shown)에 그리기 시작한다. 막대는 CSS 로 움직여 막힌 동안에도 차오른다
  return { get shown() { return shown; }, drawn() { const { all, done } = loads(); if (done >= all) frames++; } };
}
