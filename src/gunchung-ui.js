// 🏛️ 군청 창구 두 곳의 창: ① 📮 민원(접수·내 민원 내역) ② 🪧 5일장 좌판 신청(이번 회차 대여 현황). 서버와 주고받는 일은 market.js 가 맡아요.
import { MYEON, myeonOf, TRANSFER_COST, WHO, faceImg } from './residence.js';
import { STALL_MAX, STALL_PRICE, COMPLAINT_LEN, MARKET, fairRound, fairDateText } from './market-rules.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const when = (ms) => { const d = new Date(ms + 9 * 3600000); return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };

// move: { residence, nickname(), goHome(regionId), timing? } — ③ 주소지 이전 창구가 쓰는 것들
export const MOVE_TIMING = { checkMs: 5000, countFrom: 3, tickMs: 1000 };
export function createGunchungUI(market, wallet, bodyEl, titleEl, toast, move) {
  let mode = 'stall', draft = '';
  // 입주 흐름: pick(고르기) → confirm(신중히 확인) → wait(접수 확인 중 5초) → count(카운트다운) → card(주민등록증·축하·이동 묻기) → done
  if (move) move.timing = { ...MOVE_TIMING, ...(move.timing || {}) };
  let phase = 'pick', picked = null, who = null, count = 0, timers = [];
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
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

  const cardNo = (id) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return String(h % 1e6).padStart(6, '0'); };
  const dateText = (ms) => { const d = new Date(ms + 9 * 3600000); return `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`; };
  function idCard(m) {
    const r = move.residence;
    return `<div class="id-card"><div class="id-head">주민등록증 <small>(게임 속 가상 카드)</small></div>
      <div class="id-body"><div class="id-photo"><img src="${faceImg(r.who)}" alt=""></div><div>
        <div>이름 <b>${esc(move.nickname())}</b></div>
        <div>성별 <b>${WHO[r.who].name}</b></div>
        <div>주소 강원특별자치도 홍천군 <b>${esc(m.name)}</b></div>
        <div>번호 HC-${cardNo(m.id + r.at)}</div></div></div>
      <div class="id-foot">${dateText(r.at)} · 홍천군수 (가상)</div></div>`;
  }
  function moveView() {
    const r = move.residence, mine = r.info;
    if (phase === 'wait') return `<div class="clerk-say">🧑‍💼 접수 신청 확인 중입니다…</div><p class="wait-dots">⏳ ${esc(myeonOf(picked).name)} 입주 접수를 확인하고 있어요</p>`;
    if (phase === 'count') return `<div class="clerk-say">🧑‍💼 곧 발급됩니다.</div><p class="count-big">${count}</p>`;
    if (mine && phase !== 'card') {                                   // 이미 입주한 사람(재접속 포함)
      return `<div class="clerk-say">🧑‍💼 ${esc(mine.name)} 주민이시군요. 주소지 이전은 아직 준비 중이에요.</div>${idCard(mine)}
        <p class="hint">주소지 이전 비용은 <b>${TRANSFER_COST.toLocaleString('ko-KR')}P</b>예요. (이전 기능은 추후 열려요)</p>
        <button class="primary" data-act="transfer">주소지 이전 (준비 중)</button>
        <button data-act="gohome">🚌 ${esc(mine.name)}으로 가기</button>`;
    }
    if (phase === 'card' && mine) {
      return `<div class="clerk-say">🧑‍💼 입주 접수가 끝났어요. 주민등록증이 발급됐습니다.</div>${idCard(mine)}
        <p class="congrats">🎂 ${esc(mine.name)} 주민이 되신 것을 축하드려요!</p>
        <p><b>지금 이동하시겠습니까?</b></p>
        <div class="btns2"><button class="primary" data-act="go">확인</button><button data-act="later">나중에</button></div>`;
    }
    // pick / confirm
    const pm = picked ? myeonOf(picked) : null;
    let html = `<div class="clerk-say">🧑‍💼 캐릭터와 지낼 면을 골라 주세요. 철정리는 입주 대상이 아니에요.</div><div class="move-grid who-grid" role="group" aria-label="캐릭터 고르기">` +
      Object.entries(WHO).map(([id, w]) => `<button class="move-btn${who === id ? ' sel' : ''}" data-who="${id}" aria-pressed="${who === id}"><img src="${faceImg(id)}" alt="" width="64" height="64">${w.name} · ${w.nick}</button>`).join('') + `</div><div class="move-grid myeon-grid">` +
      MYEON.map((m) => `<button class="move-btn${picked === m.id ? ' sel' : ''}" data-pick="${m.id}">${esc(m.name)}</button>`).join('') + '</div>';
    html += pm ? `<div class="move-detail"><b>${esc(pm.name)}</b> · ${esc(pm.feature)}<br><small>📍 ${pm.spots.map(esc).join(' · ')}</small></div>
      ${who ? '<button class="primary" data-act="apply">🏠 주소지 이전</button>' : '<p class="hint">위에서 캐릭터도 골라 주세요.</p>'}` : '<p class="hint">면을 누르면 특징과 명소를 보여 드려요.</p>';
    if (phase === 'confirm') html += `<div class="confirm-box" role="alertdialog"><p><b>${WHO[who].name}(${WHO[who].nick})</b> · <b>${esc(pm.name)}</b><br>캐릭터는 다시 바꿀 수 없고, 면은 추후 변경 시 많은 비용이 듭니다.<br><b>신중히 선택해 주세요.</b></p>
      <div class="btns2"><button class="primary" data-act="ok">확인</button><button data-act="cancel">취소</button></div></div>`;
    return html + '<p class="hint small">게임 속 가상 창구예요.</p>';
  }
  function start() {                                   // 확인을 누른 순간 입주를 저장해요(창을 닫아도 접수는 이어져요)
    const r = move.residence.moveIn(picked, who);
    if (!r.ok) { toast(r.msg, 2200); phase = 'pick'; return; }
    phase = 'wait'; count = 0;
    timers.push(setTimeout(() => {
      phase = 'count'; count = move.timing.countFrom; tick(); render();
    }, move.timing.checkMs));
  }
  function tick() {
    timers.push(setTimeout(() => {
      count--;
      if (count <= 0) { phase = 'card'; if (move.onIssued) move.onIssued(); } else tick();
      if (mode === 'move') render();
    }, move.timing.tickMs));
  }
  function render() {
    titleEl.textContent = mode === 'civil' ? '📮 군청 민원 창구' : mode === 'move' ? '🏠 주소지 이전 창구' : '🪧 5일장 좌판 신청 창구';
    const ta = bodyEl.querySelector('#civil-text'); if (ta) draft = ta.value;
    bodyEl.innerHTML = mode === 'civil' ? civil() : mode === 'move' ? moveView() : stall();
  }
  const show = (m) => { mode = m === 'civil' ? 'civil' : m === 'move' ? 'move' : 'stall'; render(); };
  bodyEl.addEventListener('input', (e) => { if (e.target.id === 'civil-text') draft = e.target.value; });
  bodyEl.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (mode === 'move') {
      const a = b.dataset.act;
      if (b.dataset.pick) { if (phase === 'pick' || phase === 'confirm') { picked = b.dataset.pick; phase = 'pick'; } }
      else if (b.dataset.who) { if (phase === 'pick' || phase === 'confirm') { who = b.dataset.who; phase = 'pick'; } }
      else if (a === 'apply' && picked && who) phase = 'confirm';
      else if (a === 'cancel') phase = 'pick';                       // 취소 → 다시 면 고르기
      else if (a === 'ok') start();
      else if (a === 'transfer') toast(move.residence.transfer().msg, 2400);
      else if (a === 'go' || a === 'gohome') { const id = move.residence.region; phase = 'pick'; move.goHome(id); return; }
      else if (a === 'later') phase = 'pick';
      render(); return;
    }
    if (b.dataset.slot) { const r = market.rentStall(Number(b.dataset.slot)); toast(r.msg, 2400); }
    else if (b.dataset.send !== undefined) {
      const ta = bodyEl.querySelector('#civil-text'); if (ta) draft = ta.value;
      const r = market.complain(draft); toast(r.msg, 2400); if (r.ok) draft = '';
    }
    render();
  });
  return { render, show, mounted, _phase: () => phase, _picked: () => picked, _who: () => who };
}
