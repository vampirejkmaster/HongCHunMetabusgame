// 첫 화면: 그림 위에 간판·버튼을 SVG 로 얹는다. 그림과 버튼이 함께 커지고 줄어서 화면 크기가 달라도 자리가 어긋나지 않는다
const TALL = { src: 'assets/images/title-tall.jpg', w: 941, h: 1672 }, WIDE = { src: 'assets/images/title-wide.jpg', w: 1672, h: 941 };
const MAX_CROP = 120;     // 이보다 더 자르면 제목이 잘린다. 넘으면 그림 전체를 보인다
// 화면 크기 → 그림 고르기. 세로로 긴 휴대폰은 좌우를 조금 잘라 화면을 꽉 채운다. crop = 한쪽에서 잘리는 너비(그림 단위)
export function titleLayout(w, h) {
  if (!(w > 0 && h > 0)) return { art: 'tall', slice: false, crop: 0 };
  const crop = (TALL.w - (TALL.h * w) / h) / 2, slice = crop > 0 && crop <= MAX_CROP;
  return { art: w < h ? 'tall' : 'wide', slice, crop: slice ? crop : 0 };
}

const DEFS = `<defs>
<linearGradient id="ti-w" x2="0" y2="1"><stop stop-color="#d99a55"/><stop offset="1" stop-color="#a9652c"/></linearGradient>
<linearGradient id="ti-wl" x2="0" y2="1"><stop stop-color="#f3cd8d"/><stop offset="1" stop-color="#d9a25a"/></linearGradient>
<linearGradient id="ti-g" x2="0" y2="1"><stop stop-color="#9be04a"/><stop offset="1" stop-color="#2f9a2c"/></linearGradient>
<linearGradient id="ti-y" x2="0" y2="1"><stop stop-color="#ffe95c"/><stop offset="1" stop-color="#ffb01f"/></linearGradient>
<linearGradient id="ti-c" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#ffeccb"/></linearGradient>
<linearGradient id="ti-b" x2="0" y2="1"><stop stop-color="#62cf3f"/><stop offset="1" stop-color="#22932a"/></linearGradient>
<linearGradient id="ti-i" x2="0" y2="1"><stop stop-color="#3f86c9"/><stop offset="1" stop-color="#1c5796"/></linearGradient>
<filter id="ti-s" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dy="6" stdDeviation="5" flood-color="#3b2410" flood-opacity=".4"/></filter>
<path id="ti-leaf" d="M0 0C14-34 52-46 84-36C72-4 40 16 0 0Z" fill="#5fb52e" stroke="#3b8420" stroke-width="3"/>
</defs>`;
const BADGE = `<g filter="url(#ti-s)"><rect x="36" y="34" width="232" height="92" rx="24" fill="#fffaeb" stroke="#c98d4b" stroke-width="5"/>
<text x="152" y="74" font-size="28" fill="#5a3717">개인 제작 게임</text><text x="152" y="107" font-size="21" fill="#7b5a37">홍천군 공식 서비스 아님</text></g>`;
const ICONS = `<g filter="url(#ti-s)" fill="#fff">
<g id="title-settings" role="button" tabindex="0" aria-label="설정" transform="translate(77 0)"><circle cx="703" cy="74" r="50" fill="none" pointer-events="all"/><circle cx="703" cy="74" r="38" fill="url(#ti-i)" stroke="#fff" stroke-width="4"/><g transform="translate(703 74)"><g id="ti-k"><rect x="-6" y="-26" width="12" height="52" rx="4"/><rect x="-26" y="-6" width="52" height="12" rx="4"/></g><use href="#ti-k" transform="rotate(45)"/><circle r="18"/><circle r="8" fill="#2a69aa"/></g></g>
<g id="title-friends" role="button" tabindex="0" aria-label="친구 초대하기"><circle cx="880" cy="74" r="50" fill="none" pointer-events="all"/><circle cx="880" cy="74" r="38" fill="url(#ti-i)" stroke="#fff" stroke-width="4"/><circle cx="861" cy="64" r="8"/><circle cx="899" cy="64" r="8"/><path d="M847 91Q847 75 861 75Q868 75 870 80V91ZM913 91Q913 75 899 75Q892 75 890 80V91Z"/><circle cx="880" cy="60" r="11" stroke="#2a69aa" stroke-width="3"/><path d="M860 97Q860 75 880 75Q900 75 900 97Z" stroke="#2a69aa" stroke-width="3"/></g>
</g>`;
const SIGN = `<g filter="url(#ti-s)">
<path d="M505 322L590 196L630 246L660 212L742 322Z" fill="#4aa843" stroke="#fff" stroke-width="10" stroke-linejoin="round"/><path d="M590 196L630 246L606 262L590 240L566 254L552 252Z" fill="#a6df6c"/><path d="M660 212L742 322H650Z" fill="#2f8a3b"/>
<use href="#ti-leaf" transform="translate(222 326) rotate(-150) scale(1.15)"/><use href="#ti-leaf" transform="translate(228 316) rotate(-75) scale(1.05)"/><use href="#ti-leaf" transform="translate(240 322) rotate(-22) scale(.9)"/>
<g stroke="#7a4319" stroke-width="5" stroke-linejoin="round" fill="url(#ti-w)"><path d="M160 316Q470 292 782 316L790 340L776 366H168L150 342Z"/><path d="M142 366H798L812 392L796 420H146L130 394Z"/><path d="M158 420H786L796 446L776 484Q470 502 172 484L150 450Z"/></g>
<g stroke="#8a5223" stroke-width="3" fill="none" opacity=".55"><path d="M180 338Q300 328 380 336M600 334Q690 328 760 340M160 394Q240 386 300 396M690 394Q740 388 784 396M180 454Q300 462 420 456M560 458Q680 464 770 450"/></g>
<g fill="#5b3212"><circle cx="176" cy="342" r="6"/><circle cx="768" cy="342" r="6"/><circle cx="176" cy="456" r="6"/><circle cx="768" cy="456" r="6"/></g>
</g>
<g class="t">
<g font-size="146" stroke="#fff" stroke-width="34" fill="#fff"><text x="412" y="316">홍천</text></g>
<g font-size="146" stroke="#1d5f1f" stroke-width="14" fill="url(#ti-g)"><text x="412" y="316">홍천</text></g>
<g font-size="138" stroke="#5a2f10" stroke-width="32" fill="#5a2f10"><text x="334" y="460">한 달</text><text x="640" y="460">살이</text></g>
<g font-size="138" stroke="#5a2f10" stroke-width="12"><text x="334" y="454" fill="url(#ti-c)">한 달</text><text x="640" y="454" fill="url(#ti-y)">살이</text></g>
</g>
<g transform="translate(757 262) rotate(24)" filter="url(#ti-s)"><path d="M0-74C34-60 38 10 22 60H-22C-38 10-34-60 0-74Z" fill="#ffd84a" stroke="#b77a12" stroke-width="5"/><g stroke="#e0a01f" stroke-width="4" fill="none"><path d="M-12-62Q-20 0-10 56M12-62Q20 0 10 56M0-70V58M-25-34H25M-29-14H29M-30 6H30M-27 26H27"/></g><path d="M-4 74C-52 60-58 10-40-26C-22 0-8 30-4 74ZM4 74C52 60 58 10 40-26C22 0 8 30 4 74Z" fill="#62b935" stroke="#34761d" stroke-width="5" stroke-linejoin="round"/></g>
<g transform="translate(800 366)" fill="#ff9dbd" stroke="#d9608b" stroke-width="3"><circle cy="-18" r="14"/><circle cx="17" cy="-5" r="14"/><circle cx="11" cy="15" r="14"/><circle cx="-11" cy="15" r="14"/><circle cx="-17" cy="-5" r="14"/><circle r="10" fill="#ffd84a" stroke="none"/></g>
<g filter="url(#ti-s)"><path d="M296 484Q500 500 700 482L708 512L698 552Q500 572 302 556L290 520Z" fill="url(#ti-wl)" stroke="#8a5223" stroke-width="5" stroke-linejoin="round"/><text x="499" y="540" font-size="46" fill="#4a2a10">홍천에 살어리랏다</text></g>`;
const HAND = `<g fill="none" stroke="#1f5fbf" stroke-width="5" stroke-linecap="round"><path d="M640 704Q730 682 836 692"/><path d="M893 668C862 640 872 622 884 626Q892 630 893 640Q896 626 906 626C920 628 916 648 893 668Z"/></g>
<g fill="#1f5fbf" style="font-weight:700" transform="rotate(-6 740 630)"><text x="712" y="618" font-size="54" textLength="330" lengthAdjust="spacingAndGlyphs" style="font-family:Gaegu">지금, 새로운 곳으로</text><text x="728" y="674" font-size="54" textLength="200" lengthAdjust="spacingAndGlyphs" style="font-family:Gaegu">떠나볼까요?</text></g>`;
const FLY = `<g fill="none" stroke="#1f5fbf" stroke-linecap="round"><path d="M746 560Q722 520 752 514Q772 512 776 530Q786 508 804 516Q824 532 776 562Q824 560 862 520" stroke-width="3" stroke-dasharray="8 8"/></g><path d="M910 474L852 498L872 508L876 530L888 516L900 522Z" fill="#1f5fbf"/>`;
const START = `<g id="intro-go" role="button" tabindex="0" aria-label="시작하기" filter="url(#ti-s)"><rect x="222" y="1306" width="502" height="172" rx="74" fill="url(#ti-w)" stroke="#7a4319" stroke-width="5"/><rect x="240" y="1322" width="466" height="138" rx="62" fill="#176d20"/><rect x="240" y="1322" width="466" height="126" rx="62" fill="url(#ti-b)" stroke="#b9f08f" stroke-width="4"/><path d="M270 1350Q300 1332 340 1332H600" stroke="#fff" stroke-opacity=".55" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M334 1354L386 1384L334 1414Z" fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round"/><g class="t"><text x="522" y="1409" font-size="72" fill="#fff" stroke="#1c7424" stroke-width="8">시작하기</text></g></g>`;
const LEFT = `<g filter="url(#ti-s)"><path d="M18 1486L330 1470L344 1482L340 1600L326 1612L30 1618L14 1604Z" fill="url(#ti-w)" stroke="#7a4319" stroke-width="5" stroke-linejoin="round"/><path d="M68 1594C40 1556 38 1546 38 1536A30 30 0 0 1 98 1536C98 1546 96 1556 68 1594Z" fill="#f0482f" stroke="#a82816" stroke-width="3"/><circle cx="68" cy="1535" r="11" fill="#fff"/><g fill="#fff8e4" font-size="29" transform="rotate(-2 218 1545)"><text x="218" y="1535">농사짓고 낚시하는</text><text x="218" y="1576" fill="#ffe36a">홍천 농촌 여행!</text></g></g>`;
const GUIDE = `<g id="title-guide" role="button" tabindex="0" aria-label="게임 방법 보기" filter="url(#ti-s)"><path d="M792 1470L826 1434L842 1450L856 1438L882 1470Z" fill="#4aa843" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M742 1470L918 1464L930 1478L926 1600L912 1612L754 1614L738 1598Z" fill="url(#ti-w)" stroke="#7a4319" stroke-width="5" stroke-linejoin="round"/><g fill="#fff8e4" font-size="34"><text x="834" y="1530">게임 방법</text><text x="834" y="1578">보기 ›</text></g></g>`;

const at = (part, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${part}</g>`;
// 잘린 만큼 왼쪽 것은 오른쪽으로, 오른쪽 것은 왼쪽으로 들여 놓는다
const tall = (c) => at(BADGE, c, 0) + SIGN + at(FLY + HAND, -c, c * 0.8) + at(ICONS, -c, 0) + START + at(LEFT, c, 0) + at(GUIDE, -c, 0);
const wide = () => at(SIGN, 416, -120, 0.9) + at(HAND, 807, -300, 0.88) + at(ICONS, 815, 0, 0.9) + at(START, 458, -352, 0.8) + at(LEFT, 22, -934, 1.14) + at(GUIDE, 650, -852, 1.09)
  + '<g filter="url(#ti-s)"><rect x="650" y="828" width="372" height="56" rx="28" fill="#fffaeb"/><text x="836" y="864" font-size="22" fill="#5a3717">개인 제작 게임 · 홍천군 공식 서비스 아님</text></g>';

const ASK = '게임 주소를 복사해서<br>친구에게 전달해 주세요!';
const DIALOGS = `
<dialog data-dlg="settings" aria-labelledby="td-set"><h2 id="td-set">⚙️ 설정</h2><div class="lab">🔊 소리</div><div class="row" data-row="sound"></div><div class="lab">🖼️ 그래픽 품질</div><div class="row" data-row="quality"></div><button type="button" class="x">닫기</button></dialog>
<dialog data-dlg="friends" aria-labelledby="td-fr"><h2 id="td-fr">👥 친구 초대하기</h2><p role="status">${ASK}</p><span class="url"></span><button type="button" class="go">📋 주소 복사하기</button><button type="button" class="x">닫기</button></dialog>
<dialog data-dlg="guide" aria-labelledby="td-gd"><h2 id="td-gd">📖 게임 방법</h2><ul>
<li><b>이동</b> 땅을 누르거나 방향키·왼쪽 아래 조이스틱</li><li><b>시점</b> 화면을 끌어서 돌리기, 두 손가락·휠로 확대</li>
<li><b>농사</b> 🌱 재배 → 밭 갈기 → 퇴비 → 멀칭 → 심기 → 물 5~6번 → 수확</li><li><b>재료</b> 농협 종묘사에서 사기</li><li><b>팔기</b> 🧺 장터</li></ul>
<p>처음이면 첫 수확까지 하나씩 알려 드려요.</p><button type="button" class="x">닫기</button></dialog>`;

// sound: { get(), set(켜기) } · quality: { options: [{ id, name }], get(), set(id) }
export function createTitle({ host, onStart, sound, quality, gameUrl }) {
  if (!document.getElementById('title-font')) document.head.insertAdjacentHTML('beforeend', '<link id="title-font" rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&family=Gaegu:wght@700&display=swap">');
  host.innerHTML = '<div class="title-back"></div><svg class="title-art" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="홍천 한 달 살이 첫 화면"></svg>' + DIALOGS;
  const back = host.querySelector('.title-back'), svg = host.querySelector('svg'), dlg = (n) => host.querySelector(`[data-dlg="${n}"]`);
  const status = dlg('friends').querySelector('p'), url = dlg('friends').querySelector('.url');
  url.textContent = gameUrl;
  function draw() {
    const { art, slice, crop } = titleLayout(host.clientWidth, host.clientHeight), a = art === 'tall' ? TALL : WIDE;
    const id = svg.contains(document.activeElement) ? document.activeElement.id : '';
    svg.setAttribute('viewBox', `0 0 ${a.w} ${a.h}`);
    svg.setAttribute('preserveAspectRatio', `xMidYMid ${slice ? 'slice' : 'meet'}`);
    svg.innerHTML = `${DEFS}<image href="${a.src}" width="${a.w}" height="${a.h}"/>${art === 'tall' ? tall(crop) : wide()}`;
    back.style.backgroundImage = `url(${a.src})`;       // 그림이 닿지 않는 가장자리는 같은 그림을 흐리게 깐다
    if (id) document.getElementById(id)?.focus();
  }
  // 고르는 줄 다시 그리기: [[값, 글자]…]
  function row(name, list, now, pick) {
    const el = host.querySelector(`[data-row="${name}"]`);
    el.replaceChildren(...list.map(([v, text]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.setAttribute('aria-pressed', String(v === now()));
      b.onclick = () => { pick(v); for (const c of el.children) c.setAttribute('aria-pressed', String(c === b)); };
      return b;
    }));
  }
  function open(name) {
    if (name === 'settings') {
      row('sound', [[true, '켜기'], [false, '끄기']], sound.get, sound.set);
      row('quality', quality.options.map((q) => [q.id, q.name]), quality.get, quality.set);
    }
    if (name === 'friends') status.innerHTML = ASK;
    dlg(name).showModal();
  }
  async function copy() {
    let ok = false;
    try { await navigator.clipboard.writeText(gameUrl); ok = true; }
    catch { getSelection().selectAllChildren(url); try { ok = document.execCommand('copy'); } catch { /* 아래 안내로 */ } }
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
  return { hide() { removeEventListener('resize', draw); host.querySelectorAll('dialog[open]').forEach((d) => d.close()); host.classList.add('hidden'); host.replaceChildren(); } };
}
