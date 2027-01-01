// 30일 도장의 화면: 달력 버튼, 30칸 달력, 도장이 찍힐 때의 카드, 증명서. 셈은 stamp-rules.js 에 있다
import { CELLS, NO_CHIEF, DAY_MAX, countOf, leftToday, flush, progress, span } from './stamp-rules.js';
import { saveCardImage } from './fish-card.js';

const SHOW_SEC = 4.5, QUIET_SEC = 0.6, READ_SEC = 2;      // 카드가 떠 있는 시간 · 다른 알림이 모두 끝나고 기다리는 시간
const CERT_NOTE = '게임 속 기념 증명서이며 실제 증명 서류가 아니에요';

// stamp: 셈 상태 · hasChief(): 내 면에 이장이 있는지 · onPrize(선물): 포인트와 매력을 주고 덧붙일 글을 돌려준다 · onSave(): 저장 · isFree(): 창이나 장면이 없어 카드를 띄워도 되는 때 · isQuiet(): 떠 있는 알림이 없는지 · onOpen(): 달력 여닫기
export function createStampUI({ stamp, getName, hasChief, onPrize, onSave, isFree, isQuiet, isOpen, onOpen, toast, button, body, pop, dialog }) {
  const cell = (id) => ({ ...CELLS.find((c) => c.id === id), ...(id === 'chief' && !hasChief() ? NO_CHIEF : {}) });
  const full = () => countOf(stamp) >= CELLS.length;
  let cells = [], gifts = [], later = false, toldDay = 0, quiet = 0, left = 0, seen = 0, last = null, picked = null;
  button.addEventListener('click', onOpen);
  button.addEventListener('animationend', () => button.classList.remove('pop'));
  const hide = () => { left = 0; pop.classList.add('hidden'); };
  pop.addEventListener('click', () => { const cert = pop.dataset.cert; hide(); if (cert) openCert(); else if (!isOpen()) onOpen(); });

  // 기다리는 칸을 찍고, 받은 선물까지 한 번에 저장한다. 카드는 한가해질 때 update 가 띄운다
  function settle(changed) {
    const r = flush(stamp, Date.now());
    for (const p of r.prizes) gifts.push({ at: p.at, text: onPrize(p) });
    cells.push(...r.cells);
    if (changed && stamp.wait.length && toldDay !== stamp.day) { later = true; toldDay = stamp.day; }      // 오늘 3칸을 다 찍은 뒤에 한 일. 하루에 한 번만 알린다
    if (changed || r.cells.length) { onSave(); if (isOpen()) render(); }
    if (r.cells.length) button.classList.add('pop');
  }
  function show() {
    const cert = gifts.some((g) => g.at === CELLS.length), first = !stamp.told;
    pop.dataset.cert = cert ? '1' : '';
    if (cells.length) {
      pop.innerHTML = `<div class="stamp-stickers">${cells.slice(-3).map((id) => `<i>${cell(id).emoji}</i>`).join('')}</div><b>${cells.length > 1 ? `도장 ${cells.length}개를 받았어요!` : '도장을 받았어요!'}</b>${cells.map((id) => cell(id).name).join(', ')} · 모두 ${countOf(stamp)}/${CELLS.length}`
        + gifts.map((g) => `<div class="gift">${g.text}</div>`).join('')
        + (cert ? '<div class="gift">📜 눌러서 증명서 보기</div>' : first ? `<div class="gift">📅 한 달 살이 달력이에요. 해 본 일마다 하루 ${DAY_MAX}개까지 도장이 찍혀요. 이 카드나 마을의 <b>달력</b> 버튼을 누르면 볼 수 있어요</div>` : '')
        + (later ? '<div class="gift">오늘 3개를 다 받았어요. 나머지는 기억해 두었다가 내일 찍어 드려요</div>' : '');
      if (first) { stamp.told = true; onSave(); }
      left = first || gifts.length ? SHOW_SEC * 2 : SHOW_SEC;
    } else { pop.innerHTML = '<b>📅 내일 찍혀요</b>오늘 도장 3개를 다 받았어요.<br>방금 한 일은 기억해 두었다가 내일 찍어 드려요'; left = SHOW_SEC; }
    last = { cells, gifts, later, first }; cells = []; gifts = []; later = false; seen = 0;
    pop.classList.remove('hidden');
  }
  function render() {
    const n = countOf(stamp), today = DAY_MAX - leftToday(stamp, Date.now()), at = picked && cell(picked), more = picked && !(picked in stamp.done) && progress(stamp, picked);
    const how = !at ? '칸을 누르면 어떻게 하는지 알려 드려요. 순서는 마음대로예요' : stamp.wait.includes(picked) ? `${at.emoji} ${at.name}: 했어요! 다음 날 도장이 찍혀요` : `${at.emoji} ${at.how}${more ? ` (지금 ${more})` : ''}`;
    body.innerHTML = `<div class="stamp-top"><span>오늘 도장 <b>${today}/${DAY_MAX}</b></span><span>모두 <b>${n}/${CELLS.length}</b></span></div>
      <div class="stamp-bar" role="progressbar" aria-label="도장" aria-valuemin="0" aria-valuemax="${CELLS.length}" aria-valuenow="${n}"><i style="width:${n / CELLS.length * 100}%"></i><em style="left:33.3%">10칸 🎁</em><em style="left:66.7%">20칸 🎁</em><em style="left:100%">30칸 📜</em></div>
      <div class="stamp-how" role="status"><span>${how}</span></div>
      <div class="stamp-grid">${CELLS.map(({ id }) => { const c = cell(id), on = id in stamp.done, wait = stamp.wait.includes(id);
        return `<button type="button" data-cell="${id}" class="${on ? 'on' : wait ? 'wait' : ''}" aria-pressed="${id === picked}" aria-label="${c.name}${on ? ', 도장 받음' : wait ? ', 다음 날 찍혀요' : ''}"><span>${c.emoji}</span>${c.name}${wait ? '<small>내일</small>' : ''}</button>`; }).join('')}</div>
      ${full() ? '<button type="button" class="primary stamp-cert">📜 한 달 살이 증명서 보기</button>' : ''}`;
  }
  body.addEventListener('click', (e) => {
    const id = e.target.closest('[data-cell]')?.dataset.cell;
    if (id) { picked = id; render(); body.querySelector(`[data-cell="${id}"]`).focus({ preventScroll: true }); }
    else if (e.target.closest('.stamp-cert')) openCert();
  });

  // 증명서: 그림 하나로 그려서 그대로 저장한다
  const canvas = dialog.querySelector('canvas');
  function drawCert() {
    const x = canvas.getContext('2d'), W = canvas.width, [from, to] = span(stamp), name = getName();
    const line = (text, y, size, color = '#3b3a33', weight = 400) => { x.font = `${weight} ${size}px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`; x.fillStyle = color; x.fillText(text, W / 2, y, W - 130); };
    x.fillStyle = '#fffaf0'; x.fillRect(0, 0, W, 960); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.strokeStyle = '#b9862c'; x.lineWidth = 10; x.strokeRect(24, 24, W - 48, 912); x.lineWidth = 3; x.strokeRect(42, 42, W - 84, 876);
    line('🌽', 115, 54); line('한 달 살이 증명서', 195, 62, '#3b3a33', 700);
    line(name, 278, 50, '#2f7d2c', 700);
    line('님은 홍천에서 농사짓고, 낚시하고,', 338, 33); line('이웃과 어울리며', 384, 33); line('30가지 도장을 모두 모았습니다', 438, 38, '#3b3a33', 700);
    x.font = '34px sans-serif'; x.fillStyle = '#000'; CELLS.forEach((c, i) => x.fillText(cell(c.id).emoji, 108 + (i % 10) * 56, 512 + Math.floor(i / 10) * 52));
    line(`첫 도장 ${from}   ·   마지막 도장 ${to}`, 676, 29);
    x.save(); x.translate(W / 2, 757); x.rotate(-0.16); x.strokeStyle = x.fillStyle = '#c8452f'; x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 56, 0, 7); x.stroke(); x.font = '700 29px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif'; x.fillText('한 달', 0, -4); x.fillText('살이', 0, 30); x.restore();
    line('게임 속 기념 증명서이며', 861, 32, '#5d594c'); line('실제 증명 서류가 아니에요', 902, 32, '#5d594c');
    canvas.setAttribute('aria-label', `한 달 살이 증명서. ${name} 님은 30가지 도장을 모두 모았습니다. 첫 도장 ${from}, 마지막 도장 ${to}. ${CERT_NOTE}`);
  }
  function openCert() { if (!full()) return; drawCert(); if (!dialog.open) dialog.showModal(); }
  dialog.querySelector('.go').addEventListener('click', async () => { const ok = await saveCardImage(canvas, '홍천-한달살이-증명서'); dialog.close(); toast(ok ? '📸 증명서를 이미지로 저장했어요' : '📸 이미지를 저장하지 못했어요', 2600); });
  dialog.querySelector('.x').addEventListener('click', () => dialog.close());

  let text = '', was = 0;
  return {
    render, settle, get full() { return full(); },
    // home: 마을과 내 농장. 농사 % 버튼과 함께 보인다
    update(home) {
      const at = performance.now() / 1000, dt = Math.min(1, at - was); was = at;      // 화면이 느린 기기에서도 카드가 제때 사라지게 진짜 시간으로 센다
      const now = `📅 달력 ${countOf(stamp)}/${CELLS.length}`;
      if (now !== text) button.textContent = text = now;
      button.classList.toggle('hidden', !home);
      if (stamp.wait.length && leftToday(stamp, Date.now()) > 0) settle(false);      // 날이 바뀌었다
      const free = isFree();
      if (left > 0) {
        seen += dt;
        if (!free && seen < READ_SEC) {      // 읽기 전에 다른 창이 덮었으면 나중에 다시 띄운다
          cells = [...last.cells, ...cells]; gifts = [...last.gifts, ...gifts]; later ||= last.later; if (last.first) stamp.told = false; hide();
        } else if ((left -= dt) <= 0 || !free) hide();
        return;
      }
      quiet = free && isQuiet() ? quiet + dt : 0;
      if (quiet > QUIET_SEC && (cells.length || later)) show();
    },
  };
}
