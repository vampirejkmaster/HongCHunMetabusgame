// 첫 화면 음악: 노래 파일 하나를 되풀이한다. 브라우저는 사람이 화면을 누르기 전에는 소리를 막으므로, 막히면 첫 누름에 튼다
// onBlocked: 처음 틀 때 막혔으면 한 번 부른다(화면을 눌러 달라고 안내하는 데 쓴다)
const FADE = 600;            // 사라지는 데 걸리는 시간(ms)
const TOUCH = ['pointerup', 'click', 'keydown'];
export function createTitleMusic(url, onBlocked) {
  const el = new Audio(); el.preload = 'none'; el.loop = true; el.src = url;      // 소리를 꺼 둔 사람은 내려받지 않는다
  let want = false, timer = 0;
  const wake = () => { if (want && el.paused) el.play().then(() => { onBlocked = null; }, (e) => { if (e.name === 'NotAllowedError') { onBlocked?.(); onBlocked = null; } }); };     // 아직 막혀 있으면 다음 누름에
  for (const t of TOUCH) addEventListener(t, wake, true);
  function set(on) {
    if (on === want) return;
    want = on; clearInterval(timer);
    if (on) { el.preload = 'auto'; el.volume = 1; wake(); return; }      // 누르기 전에 미리 받아 둔다
    if (document.hidden) { el.pause(); return; }           // 화면을 내리면 곧바로 멈춘다
    const from = performance.now();
    timer = setInterval(() => {
      const left = 1 - (performance.now() - from) / FADE;
      if (left > 0) el.volume = left; else { clearInterval(timer); el.pause(); }
    }, 50);
  }
  return { set, end() { set(false); for (const t of TOUCH) removeEventListener(t, wake, true); } };
}
