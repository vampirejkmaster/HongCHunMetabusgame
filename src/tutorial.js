// 첫 퀘스트 화면: 눌러야 할 곳만 밝게 두고 나머지는 어둡게 덮어 누를 수 없게 한다. 무엇을 할지는 tutorial-steps.js 가 정한다
import { nextStep, QUEST_TOTAL } from './tutorial-steps.js';

const GAME_KEYS = /^(Arrow|Key[WASD]$)/;
const PAD = 6;
// state(): 지금 상태 · place(go): 그 자리의 화면 좌표 [x, y] · go(name): 그곳으로 가기 · onNext(): 첫 퀘스트에서 다음을 눌렀을 때 · onEnd(done, sell): 끝났을 때. sell 은 팔러 가기를 골랐는지
// start(guide): 다음 할 일 따라 하기(todo-steps.js). guide = { title, total, state(), next(state, ack), card(): { title, html, go, later }, onEnd(done, go) }. 없으면 첫 퀘스트
export function createTutorial({ state, place, go, onNext, onEnd }) {
  const root = document.createElement('div');
  root.id = 'quest'; root.className = 'hidden';
  root.innerHTML = '<i class="q-shade"></i><i class="q-shade"></i><i class="q-shade"></i><i class="q-shade"></i><div class="q-ring"></div>'
    + '<button type="button" class="q-spot">👆 여기를 누르세요</button>'
    + '<div class="q-say" role="status"><small></small><p></p><div class="q-btns"><button type="button" class="q-next">다음 ›</button><button type="button" class="q-quit">그만 볼래요</button></div></div>'
    + '<div class="q-done" role="dialog" aria-modal="true" aria-labelledby="q-done-title"><h2 id="q-done-title">🎉 첫 수확 성공!</h2><p>이제 홍천 농부가 되셨어요.<br>첫 작물 품질은 <b>중</b>! 농사를 배울수록 좋은 작물이 나와요.</p>'
    + '<p class="q-goal"><b>이제 할 일</b>심고, 팔고, 낚고, 걸으며<br>홍천에서 해 볼 일 8가지를 채워 보세요!</p>'
    + '<p class="q-tip">화면 왼쪽 위 <b>다음 할 일</b>을 누르면 그곳으로 데려다줘요.</p>'
    + '<button type="button" class="intro-go">🧺 첫 수확물 팔러 가기</button><button type="button" class="q-later">혼자 둘러볼게요</button></div>';
  document.body.appendChild(root);
  const shades = [...root.querySelectorAll('.q-shade')], ring = root.querySelector('.q-ring'), spotBtn = root.querySelector('.q-spot');
  const say = root.querySelector('.q-say'), sayN = say.querySelector('small'), sayT = say.querySelector('p');
  const done = root.querySelector('.q-done'), cardBtns = () => [...done.querySelectorAll('button')];
  const nextBtn = say.querySelector('.q-next'), quitBtn = say.querySelector('.q-quit'), questCard = done.innerHTML;
  let on = false, step = null, open = [], guide = null, ack = new Set();          // open: 지금 누를 수 있는 요소들

  const focusables = () => [...open, ...(step?.kind !== 'done' ? [step?.next && nextBtn, guide && quitBtn].filter(Boolean) : [])].flatMap((e) => (e.matches('button') ? [e] : [...e.querySelectorAll('button')])).filter((b) => !b.disabled);
  const box = (e, x, y, w, h) => { e.style.cssText = `left:${x}px;top:${y}px;width:${Math.max(0, w)}px;height:${Math.max(0, h)}px`; };
  // 구멍 r 만 남기고 네 조각으로 덮는다. r 이 없으면 전체를 덮는다
  function cover(r) {
    const W = innerWidth, H = innerHeight;
    if (!r) r = { left: 0, top: 0, right: 0, bottom: 0 };
    box(shades[0], 0, 0, W, r.top); box(shades[1], 0, r.bottom, W, H - r.bottom);
    box(shades[2], 0, r.top, r.left, r.bottom - r.top); box(shades[3], r.right, r.top, W - r.right, r.bottom - r.top);
  }
  // 요소들을 모두 담는 네모. 스크롤되는 창 밖으로 나간 부분은 뺀다
  function rectOf(list) {
    const rs = list.map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height);
    if (!rs.length) return null;
    const r = { left: Math.min(...rs.map((a) => a.left)) - PAD, top: Math.min(...rs.map((a) => a.top)) - PAD, right: Math.max(...rs.map((a) => a.right)) + PAD, bottom: Math.max(...rs.map((a) => a.bottom)) + PAD };
    const s = list[0].closest('.sheet')?.getBoundingClientRect();
    if (s) { r.left = Math.max(r.left, s.left); r.top = Math.max(r.top, s.top); r.right = Math.min(r.right, s.right); r.bottom = Math.min(r.bottom, s.bottom); }
    return r.bottom > r.top && r.right > r.left ? r : null;
  }
  function enter(s) {
    sayN.textContent = `${s.who ? `${s.who} · ` : ''}${guide?.title ?? '📜 첫 퀘스트'} ${s.n}/${guide?.total ?? QUEST_TOTAL}`;
    nextBtn.hidden = !s.next;
    root.dataset.kind = s.kind; root.dataset.step = s.id;
    if (s.kind === 'done') {
      const c = guide?.card();
      done.innerHTML = c ? `<h2 id="q-done-title">${c.title}</h2>${c.html}${c.go ? `<button type="button" class="intro-go">${c.go}</button>` : ''}<button type="button" class="q-later">${c.later}</button>` : questCard;
      open = cardBtns(); open[0].focus();
    }
    else if (s.kind === 'spot') { open = [spotBtn]; spotBtn.focus({ preventScroll: true }); }
    else open = [];
  }
  function tick() {
    if (!on) return;
    const s = guide ? guide.next(guide.state(), ack) : nextStep(state());
    root.classList.toggle('hidden', !s);
    if (!s) { step = null; open = []; return; }
    if (s.kind === 'quit') return end(false);
    const fresh = step?.id !== s.id;
    if (fresh) enter(s);
    if (step?.text !== s.text) sayT.innerHTML = s.text;
    step = s;
    let r = null;
    if (s.kind === 'el' || s.kind === 'hold') {
      const found = [...document.querySelectorAll(s.sel)];
      const main = found.at(-1);                   // 창 아래쪽에 있는 것이 지금 누를 버튼이다
      if (main && !s.still && (fresh || main !== open.at(-1))) { main.scrollIntoView({ block: main.offsetHeight > (main.closest('.sheet')?.clientHeight ?? innerHeight) ? 'start' : 'center' }); (main.matches('button') ? main : main.querySelector('button'))?.focus({ preventScroll: true }); }
      open = found; r = rectOf(found);
    } else if (s.kind === 'spot') {                // 화면 밖에 있는 곳이면 가장자리에 붙여 보여 준다
      const [x, y] = place(s.go);
      const w = spotBtn.offsetWidth / 2 + 10;
      spotBtn.style.left = `${Math.min(innerWidth - w, Math.max(w, x))}px`;
      spotBtn.style.top = `${Math.min(innerHeight - 130, y)}px`;
    }
    cover(r);
    ring.style.display = r ? '' : 'none';
    if (r) box(ring, r.left, r.top, r.right - r.left, r.bottom - r.top);
    // 말풍선: 창이 열려 있으면 창 위에, 아니면 밝은 곳의 위아래 가운데 넓은 쪽에. 그 밖에는 화면 위쪽(눕힌 화면에서 이장이 말할 때는 얼굴을 가리지 않게 아래쪽)
    const h = say.offsetHeight, sheet = r && open[0].closest('.sheet')?.getBoundingClientRect().top;
    if (s.kind === 'spot') spotBtn.style.top = `${Math.max(70 + h + 14 + spotBtn.offsetHeight, parseFloat(spotBtn.style.top))}px`;
    if (s.kind === 'hold' || s.kind === 'watch') { say.style.top = ''; return; }      // 낚시 화면을 가리지 않는 자리(style.css)
    say.style.top = `${s.kind === 'talk' && innerHeight <= 480 ? innerHeight - h - 8 : sheet > h + 18 ? sheet - h - 10 : !r ? 70 : r.top >= innerHeight - r.bottom ? Math.max(8, r.top - h - 14) : Math.min(innerHeight - h - 8, r.bottom + 14)}px`;
  }
  // 키보드: 게임 키는 막고, Tab·Enter 는 지금 누를 버튼에만 듣게 한다
  function onKey(e) {
    if (!on || root.classList.contains('hidden')) return;
    const list = focusables(), i = list.indexOf(document.activeElement);
    if (e.key === 'Tab') { e.preventDefault(); if (list.length) list[(i + (e.shiftKey ? -1 : 1) + list.length) % list.length].focus(); }
    else if (e.key === 'Enter' || e.key === ' ') { if (i >= 0) return; e.preventDefault(); if (step.kind !== 'watch') list[0]?.focus(); }
    else if (!GAME_KEYS.test(e.code)) return;
    e.stopImmediatePropagation();
  }
  spotBtn.addEventListener('click', () => { if (step?.kind === 'spot') go(step.go); });
  done.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) end(true, b.matches('.intro-go')); });
  nextBtn.addEventListener('click', () => { if (!step?.next) return; if (guide) ack.add(step.id); else onNext(); });
  quitBtn.addEventListener('click', () => { if (guide) end(false); });
  // 밝은 곳을 누르면 넘어가는 단계. 창이 다시 그려지기 전에 먼저 본다
  addEventListener('click', (e) => { if (on && step?.tap && open.some((b) => b.contains(e.target))) ack.add(step.id); }, true);
  function end(finished, sell) {
    if (!on) return;
    on = false; step = null; open = [];
    root.classList.add('hidden'); removeEventListener('keydown', onKey, true);
    const g = guide; guide = null; delete root.dataset.guide;
    (g?.onEnd ?? onEnd)(finished, sell);
  }
  return {
    get on() { return on; },
    get step() { return step; },
    get guide() { return guide; },
    start(g = null) { if (on) return; on = true; guide = g; ack = new Set(); if (g) root.dataset.guide = ''; addEventListener('keydown', onKey, true); },
    tick,
  };
}
