// 🏛️ 군청 창구 두 곳의 창: ① 📮 민원(접수·내 민원 내역) ② 🪧 5일장 좌판 신청(이번 회차 대여 현황). 서버와 주고받는 일은 market.js 가 맡아요.
import { MYEON, myeonOf, TRANSFER_COST, WHO, faceImg, CLOSED_MSG } from './residence.js';
import { VIEW, SHAPES, COLORS, ART, RIVER, SOIL } from './county-map.js';
import { STALL_MAX, STALL_PRICE, COMPLAINT_LEN, MARKET, fairRound, fairDateText } from './market-rules.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const when = (ms) => { const d = new Date(ms + 9 * 3600000); return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };

// move: { residence, nickname(), goHome(regionId), timing? } — ③ 주소지 이전 창구가 쓰는 것들
export const MOVE_TIMING = { checkMs: 5000, countFrom: 3, tickMs: 1000 };
export function createGunchungUI(market, wallet, bodyEl, titleEl, toast, move) {
  let mode = 'stall', draft = '';
  // 입주 흐름: pick(캐릭터 → 지도에서 면 → 결정) → wait(접수 확인 중 5초) → count(카운트다운) → card(주민등록증·축하 → 버스로 내 면)
  if (move) move.timing = { ...MOVE_TIMING, ...(move.timing || {}) };
  let phase = 'pick', picked = null, who = null, count = 0, timers = [], pop = false;      // pop: 방금 고른 면을 한 번만 떠오르게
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
        <button class="primary" data-act="go">🚌 ${esc(mine.name)}으로 가기</button>`;
    }
    // pick: 캐릭터를 고르면 지도가 열린다
    if (!who) return `<div class="clerk-say">🧑‍💼 어서 오세요! 먼저 게임에서 쓸 캐릭터를 골라 주세요.</div><div class="move-grid who-grid" role="group" aria-label="캐릭터 고르기">`
      + Object.entries(WHO).map(([id, w]) => `<button class="move-btn" data-who="${id}"><img src="${faceImg(id)}" alt="" width="64" height="64">${w.name} · ${w.nick}</button>`).join('') + '</div><p class="hint small">게임 속 가상 창구예요.</p>';
    return mapView();
  }
  const mapping = () => mode === 'move' && phase === 'pick' && !!who && !move.residence.info;
  // 그림지도와 이름 단추는 같은 일을 한다. 화면 읽기와 키보드는 이름 단추를 쓴다
  function mapView() {
    const pm = picked ? myeonOf(picked) : null, isPop = pop; pop = false;
    const kind = (s) => { const m = myeonOf(s.id); return !m ? 'office' : m.open ? 'open' : 'locked'; };
    const rest = SHAPES.filter((s) => s.id !== picked), up = SHAPES.find((s) => s.id === picked), gold = pm?.open ? COLORS.picked : null;      // 닫힌 면은 떠올라도 노랗게 하지 않는다
    const land = (s) => {
      const c = COLORS[kind(s)], deep = s === up ? SOIL.upDeep : SOIL.deep, line = s === up && gold, at = (y, fill) => `<path d="${s.d}" transform="translate(0 ${y})" fill="${fill}"/>`;
      return `<g${myeonOf(s.id) ? ` data-pick="${s.id}"` : ''}>${at(deep, c.base)}${Array.from({ length: deep - 1 }, (_, i) => at(deep - 1 - i, c.side)).join('')}${at(0, s.fill ?? c.fill)}
        <g clip-path="url(#cm-${s.id})" fill="none"><path d="${RIVER.d}" stroke="${c.bank}" stroke-width="${RIVER.bank}"/><path d="${RIVER.d}" stroke="${c.water}" stroke-width="${RIVER.water}"/></g>
        <path d="${s.d}" fill="none" stroke="${line ? gold.fill : COLORS.line}" stroke-width="${line ? 3.4 : 2.2}"/>${s.art.map(([k, x, y, z]) => `<g transform="translate(${x} ${y}) scale(${z})">${ART[k]}</g>`).join('')}</g>`;
    };
    const label = (s) => {
      const plate = s === up && gold, c = plate || COLORS[kind(s)], sub = { office: '여기', locked: '준비 중' }[kind(s)], [x, y] = s.label, w = s.name.length * 7 + 7;
      return `${plate ? `<rect x="${x - w}" y="${y - 10}" width="${w * 2}" height="20" rx="10" fill="${c.fill}" stroke="#fff6d8" stroke-width="1.5"/>` : ''}<g fill="${c.text}"${plate ? '' : ` stroke="${c.halo}" stroke-width="3.5" stroke-linejoin="round"`}><text x="${x}" y="${y}">${esc(s.name)}</text>${sub ? `<text class="sub" x="${x}" y="${y + 12}">${sub}</text>` : ''}</g>`;
    };
    const lift = (inner) => `<g transform="translate(0 ${-SOIL.lift})"><g${isPop ? ` class="pop" style="--lift: ${SOIL.lift}px"` : ''}>${inner}</g></g>`;
    // 이름은 모든 면을 그린 뒤에, 고른 면의 이름은 맨 나중에 그려야 이웃에 가리지 않는다
    return `<div><svg class="county-map" viewBox="${VIEW}" aria-hidden="true"><defs>${SHAPES.map((s) => `<clipPath id="cm-${s.id}"><path d="${s.d}"/></clipPath>`).join('')}</defs>${rest.map(land).join('')}${up ? `<path d="${up.d}" transform="translate(0 ${SOIL.shadow})" fill="#33291a" opacity=".35" pointer-events="none"/>${lift(land(up))}` : ''}<g pointer-events="none">${rest.map(label).join('')}${up ? lift(label(up)) : ''}</g></svg>
      <p class="hint small">📍 지금 있는 곳은 홍천읍이에요 · 실제 경계와 다른 그림지도</p></div>
      <div class="move-detail" id="myeon-info">${!pm ? '👆 지도에서 색이 있는 면을 눌러 보세요. 어떤 곳인지 알려 드려요.<br>☁️ 구름 낀 면은 아직 준비 중이에요.'
        : !pm.open ? `<b>${esc(pm.name)}</b> · 준비 중<br>${CLOSED_MSG}`
        : `<b>${esc(pm.name)}</b><br>${esc(pm.feature)}<br>📍 ${pm.spots.map(esc).join(' · ')}<small class="src">자료: 한국민족문화대백과 「홍천군」(2015년 기준)</small>`}</div>
      <div class="move-grid myeon-grid" role="group" aria-label="지낼 면 고르기">${MYEON.map((m) => `<button class="move-btn${picked === m.id ? ' sel' : ''}${m.open ? '' : ' closed'}" data-pick="${m.id}" aria-pressed="${picked === m.id}"${picked === m.id ? ' aria-describedby="myeon-info"' : ''}>${esc(m.name)}${m.open ? '' : '<small>준비 중</small>'}</button>`).join('')}</div>
      <div class="county-foot"><p class="move-warn">⚠️ 결정하면 캐릭터와 면을 다시 고를 수 없어요.</p>
      <div><button type="button" class="move-who" data-act="rewho"><img src="${faceImg(who)}" alt="${WHO[who].nick}" width="36" height="36">캐릭터<br>바꾸기</button>
      <button class="primary" data-act="apply" ${pm?.open ? '' : 'disabled'}>${pm?.open ? `${esc(pm.name)}으로 결정` : '결정'}</button></div></div>`;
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
    titleEl.textContent = mode === 'civil' ? '📮 군청 민원 창구' : mode === 'move' ? (mapping() ? '🗺️ 어느 면에서 지낼까요?' : '🏠 주소지 이전 창구') : '🪧 5일장 좌판 신청 창구';
    const ta = bodyEl.querySelector('#civil-text'); if (ta) draft = ta.value;
    bodyEl.closest('.sheet')?.classList.toggle('county', mapping());
    bodyEl.innerHTML = mode === 'civil' ? civil() : mode === 'move' ? moveView() : stall();
  }
  // 새로 그려도 키보드로 누르던 단추에 그대로 있게
  const refocus = (b) => { const k = b.dataset.pick ? 'pick' : b.dataset.who ? 'who' : null; if (k) bodyEl.querySelector(`button[data-${k}="${b.dataset[k]}"]`)?.focus({ preventScroll: true }); };
  const show = (m) => { mode = m === 'civil' ? 'civil' : m === 'move' ? 'move' : 'stall'; render(); };
  bodyEl.addEventListener('input', (e) => { if (e.target.id === 'civil-text') draft = e.target.value; });
  bodyEl.addEventListener('keydown', (e) => { if (e.repeat && e.key === 'Enter' && mode === 'move') e.preventDefault(); });      // Enter 를 오래 눌러 결정까지 넘어가지 않게
  bodyEl.addEventListener('click', (e) => {
    const b = e.target.closest('button, [data-pick]');
    if (!b || b.disabled) return;
    if (mode === 'move') {
      const a = b.dataset.act;
      if (b.dataset.pick) { pop = picked !== b.dataset.pick; picked = b.dataset.pick; }
      else if (b.dataset.who) who = b.dataset.who;
      else if (a === 'rewho') who = null;
      else if (a === 'apply') start();
      else if (a === 'transfer') toast(move.residence.transfer().msg, 2400);
      else if (a === 'go' || a === 'gohome') { const id = move.residence.region; phase = 'pick'; move.goHome(id); return; }
      render(); refocus(b); return;
    }
    if (b.dataset.slot) { const r = market.rentStall(Number(b.dataset.slot)); toast(r.msg, 2400); }
    else if (b.dataset.send !== undefined) {
      const ta = bodyEl.querySelector('#civil-text'); if (ta) draft = ta.value;
      const r = market.complain(draft); toast(r.msg, 2400); if (r.ok) draft = '';
    }
    render();
  });
  return { render, show, mounted, _phase: () => phase, _picked: () => (myeonOf(picked)?.open ? picked : null), _closed: () => !!picked && !myeonOf(picked).open, _who: () => who };
}
