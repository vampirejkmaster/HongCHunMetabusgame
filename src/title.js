import { createAlive, farmerSvg, RESTING } from './title-alive.js';
// 첫 화면: 그림 위에 제목·버튼을 SVG 로 얹는다. 그림과 버튼이 함께 커지고 줄어서 화면 크기가 달라도 자리가 어긋나지 않는다
// 그림에는 농부가 없다(title-alive.js 가 그려 얹는다). ?v=2: 농부가 있던 예전 그림이 저장돼 있으면 둘로 보여서 주소를 바꾼다
// move = 바람·물·구름 자리, sun = 해, fog = 안개 띠의 [높이, 두께], farmer = 농부 자리 [x, y, 크기] (모두 그림 단위)
const TALL = { src: 'assets/images/title-tall.jpg?v=2', move: 'assets/images/title-tall-move.png', w: 944, h: 1680, sun: [755, 472], fog: [630, 95], farmer: [440, 980, 0.25] };
const WIDE = { src: 'assets/images/title-wide.jpg?v=2', move: 'assets/images/title-wide-move.png', w: 1680, h: 944, sun: [1375, 335], fog: [450, 75], farmer: [782, 636, 0.2] };
const MAX_CROP = 120;     // 이보다 더 자르면 제목이 잘린다. 넘으면 그림 전체를 보인다
// 화면 크기 → 그림 고르기. 세로로 긴 휴대폰은 좌우를 조금 잘라 화면을 꽉 채운다. crop = 한쪽에서 잘리는 너비(그림 단위)
export function titleLayout(w, h) {
  if (!(w > 0 && h > 0)) return { art: 'tall', slice: false, crop: 0 };
  const crop = (TALL.w - (TALL.h * w) / h) / 2, slice = crop > 0 && crop <= MAX_CROP;
  return { art: w < h ? 'tall' : 'wide', slice, crop: slice ? crop : 0 };
}

// 파란 톱니바퀴. 게임 안 설정 버튼도 같은 그림이다. 첫 화면이 사라져도 남도록 색과 톱니의 id 를 따로 쓴다
const blue = (id) => `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="#3f86c9"/><stop offset="1" stop-color="#1c5796"/></linearGradient>`;
const gear = (id) => `<circle r="38" fill="url(#${id}-i)" stroke="#fff" stroke-width="4"/><g id="${id}-k"><rect x="-6" y="-26" width="12" height="52" rx="4"/><rect x="-26" y="-6" width="52" height="12" rx="4"/></g><use href="#${id}-k" transform="rotate(45)"/><circle r="18"/><circle r="8" fill="#2a69aa"/>`;
export const GEAR_ICON = `<svg viewBox="-40 -40 80 80" fill="#fff" aria-hidden="true"><defs>${blue('hud-i')}</defs>${gear('hud')}</svg>`;
const DEFS = `<defs>
<linearGradient id="ti-w" x2="0" y2="1"><stop stop-color="#d99a55"/><stop offset="1" stop-color="#a9652c"/></linearGradient>
<linearGradient id="ti-b" x2="0" y2="1"><stop stop-color="#62cf3f"/><stop offset="1" stop-color="#22932a"/></linearGradient>
${blue('ti-i')}
<filter id="ti-s" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dy="6" stdDeviation="5" flood-color="#3b2410" flood-opacity=".4"/></filter>
</defs>`;
const ICONS = `<g filter="url(#ti-s)" fill="#fff">
<g id="title-settings" role="button" tabindex="0" aria-label="설정" transform="translate(77 0)"><circle cx="703" cy="74" r="50" fill="none" pointer-events="all"/><g transform="translate(703 74)">${gear('ti')}</g></g>
<g id="title-friends" role="button" tabindex="0" aria-label="친구 초대하기"><circle cx="880" cy="74" r="50" fill="none" pointer-events="all"/><circle cx="880" cy="74" r="38" fill="url(#ti-i)" stroke="#fff" stroke-width="4"/><circle cx="861" cy="64" r="8"/><circle cx="899" cy="64" r="8"/><path d="M847 91Q847 75 861 75Q868 75 870 80V91ZM913 91Q913 75 899 75Q892 75 890 80V91Z"/><circle cx="880" cy="60" r="11" stroke="#2a69aa" stroke-width="3"/><path d="M860 97Q860 75 880 75Q900 75 900 97Z" stroke="#2a69aa" stroke-width="3"/></g>
</g>`;
const START = `<g id="intro-go" role="button" tabindex="0" aria-label="시작하기" filter="url(#ti-s)"><rect x="222" y="1306" width="502" height="172" rx="74" fill="url(#ti-w)" stroke="#7a4319" stroke-width="5"/><rect x="240" y="1322" width="466" height="138" rx="62" fill="#176d20"/><rect x="240" y="1322" width="466" height="126" rx="62" fill="url(#ti-b)" stroke="#b9f08f" stroke-width="4"/><path d="M270 1350Q300 1332 340 1332H600" stroke="#fff" stroke-opacity=".55" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M334 1354L386 1384L334 1414Z" fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round"/><g class="t"><text x="522" y="1409" font-size="72" fill="#fff" stroke="#1c7424" stroke-width="8">시작하기</text></g></g>`;
const GUIDE = `<g id="title-guide" role="button" tabindex="0" aria-label="게임 방법 보기" filter="url(#ti-s)"><rect x="-160" y="-48" width="320" height="96" rx="44" fill="url(#ti-w)" stroke="#7a4319" stroke-width="5"/><text y="13" font-size="38" fill="#fff8e4">게임 방법 보기 ›</text></g>`;
const title = (size, line) => `<g class="title-name" fill="#2f2a20" stroke="#fffbee" stroke-opacity=".6" stroke-width="${line}"><text font-size="${size}">홍천 한 달 살이</text></g>`;
// 로고와 패치 판은 그림이 따로다. 업데이트하면 title-patch.webp 만 바꾸고 이름(aria-label)과 ?v= 를 올린다. logo·patch = [x, y, 너비, 높이]
const pic = (src, [x, y, w, h]) => `<image href="assets/images/${src}" x="${x}" y="${y}" width="${w}" height="${h}" onerror="this.remove()"/>`;      // 못 받으면 깨진 그림 대신 빈자리
const logo = (box, patch) => `<g role="img" aria-label="더홍천 패치 1.1" pointer-events="none" filter="url(#ti-s)">${pic('title-logo.webp?v=1', box)}${pic('title-patch.webp?v=1', patch)}</g>`;
const NOTE = `<g><rect x="-236" y="-24" width="472" height="48" rx="24" fill="#fffbee" fill-opacity=".88"/><text y="8" font-size="22" fill="#4a4335">개인 제작 게임 · 홍천군 공식 서비스 아님</text></g>`;

const at = (part, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${part}</g>`;
// 볼거리(집·주민·옥수수밭)를 가리지 않게 버튼은 아래 풀밭에 모은다. 설정·친구 버튼은 잘린 만큼 왼쪽으로 들여 놓는다
const tall = (c) => at(title(98, 10), 472, 222) + logo([242, 246, 460, 260], [542, 447, 152, 57]) + at(ICONS, -c, 0) + at(START, -1, -20) + at(GUIDE, 472, 1530) + at(NOTE, 472, 1622);
const wide = () => at(title(84, 9), 840, 104) + logo([635, 122, 410, 232], [902, 302, 135, 51]) + at(ICONS, 730, 0) + at(START, 348, -78, 0.66) + at(GUIDE, 1018, 840, 1.05) + at(NOTE, 840, 922, 0.88);

const ASK = '게임 주소를 복사해서<br>친구에게 전달해 주세요!';
const DIALOGS = `
<dialog data-dlg="friends" aria-labelledby="td-fr"><h2 id="td-fr">👥 친구 초대하기</h2><p role="status">${ASK}</p><span class="url"></span><button type="button" class="go">📋 주소 복사하기</button><button type="button" class="x">닫기</button></dialog>
<dialog data-dlg="guide" aria-labelledby="td-gd"><h2 id="td-gd">📖 게임 방법</h2><ul>
<li><b>이동</b> 땅을 누르거나 방향키·왼쪽 아래 조이스틱</li><li><b>시점</b> 화면을 끌어서 돌리기, 두 손가락·휠로 확대</li>
<li><b>농사</b> 🌱 재배 → 밭 갈기 → 퇴비 → 멀칭 → 심기 → 물 5~6번 → 수확</li><li><b>재료</b> 농협 종묘사에서 사기</li><li><b>팔기</b> 🧺 장터</li></ul>
<p>처음이면 첫 수확까지 하나씩 알려 드려요.</p><p>더 좋은 게임을 만들려고 접속 수와 진행 단계를 이름 없이 세고 있어요.</p><button type="button" class="x">닫기</button></dialog>`;

// 고르는 줄 다시 그리기: [[값, 글자]…]
function choices(el, list, now, pick) {
  el.replaceChildren(...list.map(([v, text]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.setAttribute('aria-pressed', String(v === now()));
    b.onclick = () => { pick(v); for (const c of el.children) c.setAttribute('aria-pressed', String(c === b)); };
    return b;
  }));
}
// 설정의 소리·그래픽 품질 두 줄. 창(index.html #settings-dlg)은 첫 화면과 게임 안에서 함께 쓴다. sound: { get(), set(켜기) } · quality: { options: [{ id, name }], get(), set(id) }
export function settingRows(root, sound, quality) {
  choices(root.querySelector('[data-row="sound"]'), [[true, '켜기'], [false, '끄기']], sound.get, sound.set);
  choices(root.querySelector('[data-row="quality"]'), quality.options.map((q) => [q.id, q.name]), quality.get, quality.set);
}
export function createTitle({ host, onStart, onSettings, onInvite, gameUrl }) {
  if (!document.getElementById('title-font')) document.head.insertAdjacentHTML('beforeend', '<link id="title-font" rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&display=swap">');
  host.innerHTML = '<div class="title-back"></div><canvas class="title-move" aria-hidden="true"></canvas><svg class="title-art title-scene" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"></svg><svg class="title-art title-ui" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="홍천 한 달 살이 첫 화면"></svg>' + DIALOGS;
  const back = host.querySelector('.title-back'), svg = host.querySelector('.title-ui'), scene = host.querySelector('.title-scene'), dlg = (n) => host.querySelector(`[data-dlg="${n}"]`);
  const status = dlg('friends').querySelector('p'), url = dlg('friends').querySelector('.url');
  url.textContent = gameUrl;
  let ready = null;           // 움직이는 그림이 나오고 있는 쪽(TALL·WIDE). 없으면 멈춘 그림을 보인다
  const still = () => { scene.querySelector('image').style.display = ready && scene.dataset.src === ready.src ? 'none' : ''; };
  const alive = matchMedia('(prefers-reduced-motion: reduce)').matches ? null : createAlive({
    canvas: host.querySelector('canvas'),
    onReady(a) { ready = a; still(); },
    onLost() { ready = null; still(); scene.querySelector('.farmer').innerHTML = farmerSvg(RESTING); },
    onPose(pose) { scene.querySelector('.farmer').innerHTML = farmerSvg(pose); },
  });
  function draw() {
    const { art, slice, crop } = titleLayout(host.clientWidth, host.clientHeight), a = art === 'tall' ? TALL : WIDE;
    const id = svg.contains(document.activeElement) ? document.activeElement.id : '';
    for (const s of [scene, svg]) { s.setAttribute('viewBox', `0 0 ${a.w} ${a.h}`); s.setAttribute('preserveAspectRatio', `xMidYMid ${slice ? 'slice' : 'meet'}`); }
    if (scene.dataset.src !== a.src) {
      scene.dataset.src = a.src;
      scene.innerHTML = `<image href="${a.src}" width="${a.w}" height="${a.h}"/><g class="farmer" transform="translate(${a.farmer[0]} ${a.farmer[1]}) scale(${a.farmer[2]})">${farmerSvg(RESTING)}</g>`;
    }
    still();
    svg.innerHTML = DEFS + (art === 'tall' ? tall(crop) : wide());
    if (host.clientWidth && host.clientHeight) {
      const k = Math[slice ? 'max' : 'min'](host.clientWidth / a.w, host.clientHeight / a.h);
      alive?.show(a, { x: (host.clientWidth - a.w * k) / 2, y: (host.clientHeight - a.h * k) / 2, w: a.w * k, h: a.h * k });
    }
    back.style.backgroundImage = `url(${a.src})`;       // 그림이 닿지 않는 가장자리는 같은 그림을 흐리게 깐다
    if (id) document.getElementById(id)?.focus();
  }
  function open(name) {
    if (name === 'settings') return onSettings();
    if (name === 'friends') status.innerHTML = ASK;
    dlg(name).showModal();
  }
  async function copy() {
    let ok = false;
    try { await navigator.clipboard.writeText(gameUrl); ok = true; }
    catch { getSelection().selectAllChildren(url); try { ok = document.execCommand('copy'); } catch { /* 아래 안내로 */ } }
    if (ok) onInvite?.();
    status.innerHTML = ok ? '✅ 복사했어요!<br>카톡이나 문자에 붙여 넣어 주세요.' : '복사가 안 됐어요.<br>아래 주소를 길게 눌러 복사해 주세요.';
  }
  let started = false;
  function press(id) {
    if (id === 'intro-go') { if (!started) { started = true; onStart(); } }
    else open(id.slice('title-'.length));
  }
  svg.addEventListener('click', (e) => { const b = e.target.closest('[role="button"]'); if (b) press(b.id); });
  svg.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; const b = e.target.closest('[role="button"]'); if (b) { e.preventDefault(); press(b.id); } });
  host.querySelectorAll('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.x')) d.close(); }));   // 바깥을 눌러도 닫힌다
  dlg('friends').querySelector('.go').addEventListener('click', copy);
  addEventListener('resize', draw); draw();
  // 브라우저가 음악을 막았을 때: 버튼 대신 '화면을 눌러 주세요'를 먼저 보이고, 누르면 음악과 버튼이 함께 나온다
  function gate() {
    if (started || document.querySelector('dialog[open]')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'title-gate'; b.innerHTML = '<span>🎵 화면을 눌러 주세요</span>';
    b.onclick = () => { b.remove(); host.classList.remove('gated'); };
    host.classList.add('gated'); host.append(b); b.focus({ preventScroll: true });
  }
  return { gate, hide() { removeEventListener('resize', draw); alive?.stop(); host.querySelectorAll('dialog[open]').forEach((d) => d.close()); host.classList.add('hidden'); host.replaceChildren(); } };
}
