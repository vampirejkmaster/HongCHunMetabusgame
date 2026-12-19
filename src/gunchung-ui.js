// 🏛️ 군청 창구 두 곳의 창: ① 📮 민원(접수·내 민원 내역) ② 🪧 5일장 좌판 신청(이번 회차 대여 현황). 서버와 주고받는 일은 market.js 가 맡아요.
import { STALL_MAX, STALL_PRICE, COMPLAINT_LEN, MARKET, fairRound, fairDateText } from './market-rules.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const when = (ms) => { const d = new Date(ms + 9 * 3600000); return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };

export function createGunchungUI(market, wallet, bodyEl, titleEl, toast) {
  let mode = 'stall', draft = '';
  const mounted = () => ({ mode });

  function stall() {
    const rent = market.rent, mine = market.myRent, full = rent.length >= STALL_MAX, round = fairRound(Date.now());
    let html = `<p class="hint">💰 내 포인트 <b>${wallet.points}P</b> · 신청 비용 <b>${STALL_PRICE}P</b></p>
      <div class="clerk-say">👩‍💼 ${mine ? `${mine.slot}번 좌판 신청이 끝났어요. 장날에 5일장 ${mine.slot}번 자리로 오세요.`
        : full ? '더 이상 신청받을 수 없습니다. 다음 장날에 다시 신청해 주세요.' : '이번 5일장에서 물건을 팔려면 좌판 신청이 필요해요. 남은 자리를 골라 주세요.'}</div>
      <h4>이번 주 5일장 좌판 대여 현황 <small>(${fairDateText(round)} 장 · ${rent.length}/${STALL_MAX}명 접수)</small></h4>`;
    if (!market.connected()) html += '<p class="hint">🔌 서버에 연결돼 있지 않아 신청할 수 없어요.</p>';
    const bySlot = new Map(rent.map((r) => [r.slot, r]));
    html += '<div class="stall-grid">' + Array.from({ length: STALL_MAX }, (_, i) => {
      const r = bySlot.get(i + 1);
      return r ? `<div class="trow"><span class="emoji">${r.mine ? '⭐' : '🧺'}</span><div><b>${i + 1}번 좌판</b><small>${esc(r.mine ? '내 좌판' : r.seller)} · ${when(r.at)} 접수</small></div></div>`
        : `<div class="trow"><span class="emoji">🪧</span><div><b>${i + 1}번 좌판 · 비어 있어요</b><small>${STALL_PRICE}P</small></div>
          <div class="btns"><button data-slot="${i + 1}" ${mine || full || wallet.points < STALL_PRICE || !market.connected() ? 'disabled' : ''}>신청</button></div></div>`;
    }).join('') + '</div>';
    html += '<h4>접수 순서</h4>' + (rent.length ? '<ol class="stall-order">' + [...rent].sort((a, b) => a.at - b.at).map((r) => `<li>${esc(r.mine ? '나' : r.seller)} · ${r.slot}번 (${when(r.at)})</li>`).join('') + '</ol>' : '<p class="hint small">아직 신청한 사람이 없어요.</p>');
    return html;
  }
  function civil() {
    const mine = market.complaints, waiting = market.pending.filter((o) => o.t === 'mk-complaint').length;
    let html = `<div class="clerk-say">🧑‍💼 어서 오세요. 민원 내용을 적어 접수해 주세요. (최대 ${COMPLAINT_LEN}자)</div>`;
    if (!market.connected()) html += '<p class="hint">🔌 서버에 연결돼 있지 않아 접수할 수 없어요.</p>';
    html += `<textarea id="civil-text" maxlength="${COMPLAINT_LEN}" rows="4" placeholder="예) 마을 길가에 가로등이 꺼져 있어요" style="width:100%;box-sizing:border-box">${esc(draft)}</textarea>
      <button class="primary" data-send ${market.connected() ? '' : 'disabled'}>민원 접수하기</button>`;
    if (waiting) html += `<p class="hint small">⏳ 접수 중인 민원 ${waiting}건 (연결되면 마저 처리돼요)</p>`;
    html += '<h4>내 민원 내역</h4>' + (mine.length ? mine.map((c) => `<div class="trow"><span class="emoji">📮</span><div><b>${esc(c.text)}</b><small>${when(c.at)} · ${esc(c.status || '접수')}</small></div></div>`).join('') : '<p class="hint small">접수한 민원이 없어요.</p>');
    html += '<p class="hint small">게임 속 가상 창구예요. 실제 군청에 전달되지 않아요.</p>';
    return html;
  }
  function render() {
    titleEl.textContent = mode === 'civil' ? '📮 군청 민원 창구' : '🪧 5일장 좌판 신청 창구';
    const ta = bodyEl.querySelector('#civil-text'); if (ta) draft = ta.value;
    bodyEl.innerHTML = mode === 'civil' ? civil() : stall();
  }
  const show = (m) => { mode = m === 'civil' ? 'civil' : 'stall'; render(); };
  bodyEl.addEventListener('input', (e) => { if (e.target.id === 'civil-text') draft = e.target.value; });
  bodyEl.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.slot) { const r = market.rentStall(Number(b.dataset.slot)); toast(r.msg, 2400); }
    else if (b.dataset.send !== undefined) {
      const ta = bodyEl.querySelector('#civil-text'); if (ta) draft = ta.value;
      const r = market.complain(draft); toast(r.msg, 2400); if (r.ok) draft = '';
    }
    render();
  });
  return { render, show, mounted };
}
