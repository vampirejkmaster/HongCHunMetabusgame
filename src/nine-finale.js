// ✨ 홍천 9경 완주 장면: 아홉 풍경이 음악에 맞춰 지나가고, 글과 보상이 나온다. 풍경 그림은 assets/nine/<구역 id>.webp (게임 속 모습을 미리 찍은 것)
export const FINALE_REWARD = 70;           // 아홉 곳을 모두 걸은 뒤 처음 볼 때 한 번만
export const SHOWS = 6.8, FADE = 1.3, FIRST = 4;      // 한 풍경이 머무는 시간, 겹쳐 바뀌는 시간, 첫 풍경이 나오는 때(초). 음악이 58초쯤 가장 커져 마지막 풍경과 겹친다
export const LINES = [      // [나오는 때, 글]. 66초부터 음악이 고요해진다
  [66, '샘은 강이 되었고, 강은 바위를 만나면 돌아갔습니다.'],
  [70, '떨어지기도 하고, 고여서 쉬기도 했습니다.'],
  [74, '그래도 물은 제 길을 갔습니다.'],
  [78, '오늘 여기까지 걸어온 당신도 그렇습니다.'],
];
export const END = 86;
// t초에 보일 것: 풍경 번호(아직이면 -1), 나온 글 수, 끝났는지
export const sceneAt = (t, count = 9) => ({ slide: t < FIRST ? -1 : Math.min(count - 1, Math.floor((t - FIRST) / SHOWS)), lines: LINES.filter(([at]) => t >= at).length, end: t >= END });
export const picOf = (id) => `./assets/nine/${id}.webp`;

// zones: 구역 목록 · isMuted() · onEnd(): 끝까지 봤거나 건너뛰었을 때. 처음이면 true 를 돌려준다(보상을 주는 곳)
export function createNineFinale({ zones, isMuted, onEnd }) {
  const dlg = document.createElement('dialog'); dlg.className = 'nine-finale'; dlg.setAttribute('aria-label', '홍천 9경 완주'); document.body.append(dlg);
  let on = false, t = 0, last = 0, sync = 0, ended = false, song = null, shown = {}, slides = [], peek = 0;
  const $ = (s) => dlg.querySelector(s);

  function fit() {      // 그림은 정사각형이라 화면 밖으로 남는 쪽을 천천히 보여 준다
    const w = innerWidth, h = innerHeight, size = Math.max(w, h) * 1.06;
    dlg.style.setProperty('--size', `${size}px`); dlg.style.setProperty('--pan', `${SHOWS + FADE}s`); dlg.style.setProperty('--px', `${(size - w) * 0.36}px`); dlg.style.setProperty('--py', `${(size - h) * 0.36}px`);
  }
  function open() {
    if (on) return;
    on = true; ended = false; t = 0; shown = { slide: -1, lines: 0 };
    dlg.innerHTML = `<div class="nf-open"><small>홍천 9경</small><b>아홉 곳을 모두 걸었습니다</b></div>
      ${zones.map((z) => `<figure><img src="${picOf(z.id)}" alt="${z.name}"><figcaption>${z.name}</figcaption></figure>`).join('')}
      <div class="nf-words" role="status">${LINES.map(([, s]) => `<p>${s}</p>`).join('')}</div>
      <button type="button" class="nf-skip">건너뛰기</button>`;
    slides = [...dlg.querySelectorAll('figure')]; dlg.className = 'nine-finale'; fit(); dlg.showModal();
    if (!isMuted()) { song = new Audio('./assets/music/finale.mp3'); song.play().catch(() => { song = null; }); }
    last = performance.now(); sync = 0; requestAnimationFrame(tick);
  }
  function tick(now) {
    if (!on || ended) return;
    t += Math.min(0.25, (now - last) / 1000); last = now;
    if (song && !song.paused && song.readyState > 2 && now > sync) {      // 음악과 맞춘다: 화면이 늦으면 화면을, 음악이 늦게 왔으면 음악을 앞으로. 음악이 안 와도 장면은 흐른다
      const gap = song.currentTime - t; if (gap > 0.3) t = song.currentTime; else if (gap < -0.3) { song.currentTime = t; sync = now + 3000; }
    }
    const s = sceneAt(t, zones.length);
    if (s.slide !== shown.slide) { slides.forEach((f, i) => { f.classList.toggle('on', i === s.slide); f.classList.toggle('was', i === s.slide - 1); }); }
    if (s.lines !== shown.lines) { dlg.classList.toggle('dim', s.lines > 0); dlg.querySelectorAll('.nf-words p').forEach((p, i) => p.classList.toggle('on', i < s.lines)); }
    shown = s;
    if (s.end) finish(); else requestAnimationFrame(tick);
  }
  function finish() {
    if (ended) return;
    ended = true; const first = onEnd(); hush();
    dlg.innerHTML = `<div class="nine-box"><h2>홍천 9경을 모두 걸었어요</h2><div class="nf-stamps" aria-hidden="true">${zones.map((z) => `<i>${z.button.split(' ')[0]}</i>`).join('')}</div>
      ${first ? `<p><b>+${FINALE_REWARD}P</b>를 받았어요</p><p>밀짚모자에 물빛 띠를 둘렀어요</p><p>아홉 풍경 엽서집이 수첩에 담겼어요</p>` : '<p>다시 봐 주셔서 고마워요.<br>아홉 풍경은 늘 이 자리에 있습니다.</p>'}
      <div class="catch-btns"><button type="button" class="primary" data-close>닫기</button></div></div>`;
    $('[data-close]').focus({ preventScroll: true });
  }
  function hush() {      // 음악을 1.5초에 걸쳐 줄인다. 아이폰은 소리 크기를 못 바꿔 그대로 있다가 멈춘다
    const s = song, from = performance.now(); song = null; if (!s) return;
    const id = setInterval(() => { const k = 1 - (performance.now() - from) / 1500; if (k > 0) s.volume = k; else { clearInterval(id); s.pause(); } }, 60);
  }
  function showSkip() { dlg.classList.add('peek'); clearTimeout(peek); peek = setTimeout(() => dlg.classList.remove('peek'), 4000); }
  dlg.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) dlg.close();
    else if (e.target.closest('.nf-skip') && dlg.classList.contains('peek')) finish();
    else if (!ended) showSkip();
  });
  dlg.addEventListener('keydown', (e) => { e.stopPropagation(); if (ended) return; if (e.key === 'Escape') { e.preventDefault(); finish(); } else showSkip(); });      // 뒤에 있는 게임이 키를 받지 않게
  dlg.addEventListener('cancel', (e) => { if (!ended) { e.preventDefault(); finish(); } });
  dlg.addEventListener('close', () => { if (!ended) { ended = true; onEnd(); hush(); } on = false; slides = []; dlg.innerHTML = ''; });
  addEventListener('resize', () => { if (on) fit(); });
  document.addEventListener('visibilitychange', () => { if (!song) return; if (document.hidden) song.pause(); else song.play().catch(() => {}); });      // 화면을 내리면 장면도 음악도 멈춘다
  return { open, get on() { return on; }, get time() { return t; } };
}
