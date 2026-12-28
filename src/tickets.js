// 터미널 매표소: 읍·면으로 가는 표를 포인트로 산다. 실제 돈은 쓰지 않는다.
// 요금은 아직 정해지지 않아 임시 값이다. 아래 FARES 한 곳만 고치면 된다. (DEFAULT_FARE: 적혀 있지 않은 곳)
import { REGIONS } from './regions.js';

export const DEFAULT_FARE = 20;
export const FARES = {            // 읍·면 id → 포인트 (임시)
  'hongcheon-eup': 30,
  hwachon: 15, naechon: 20, seoseok: 25, yeonggwimi: 30, nam: 35, seo: 30, bukbang: 25, nae: 40,
};
export const fareOf = (id) => FARES[id] ?? DEFAULT_FARE;

export function createTickets(trade, onChange) {
  const owned = {};                 // 읍·면 id → 가진 표 장수
  function buy(id) {
    const fare = fareOf(id);
    if (trade.wallet.points < fare) return { ok: false, msg: `포인트가 모자라요 (${fare}P 필요)` };
    trade.wallet.points -= fare;
    owned[id] = (owned[id] || 0) + 1;
    onChange();
    return { ok: true, msg: `🎫 ${REGIONS.find((r) => r.id === id).name}행 표를 샀어요 (-${fare}P)` };
  }
  // 탈 때 표 한 장을 쓴다
  function use(id) { if (!owned[id]) return false; owned[id]--; onChange(); return true; }
  // 저장해 둔 표 불러오기
  function restore(snap) {
    for (const r of REGIONS) { const n = snap?.[r.id]; if (Number.isInteger(n) && n > 0) owned[r.id] = n; }
  }
  return { owned, buy, use, restore };
}

// 매표소 창. onBoard(id): 탑승 시도 (갈 수 있으면 true를 돌려주고, 그때만 표를 쓴다)
export function createTicketUI(tickets, body, toast, onBoard, currentId) {
  function render() {
    body.replaceChildren();
    const here = currentId();
    REGIONS.filter((r) => r.id !== here && !r.hidden).forEach((r) => {
      const row = document.createElement('div'); row.className = 'trow';
      const info = document.createElement('div'); info.style.flex = '1';
      const n = document.createElement('b'); n.textContent = `🚌 ${r.name}`;
      const s = document.createElement('small');
      s.textContent = `${fareOf(r.id)}P · 가진 표 ${tickets.owned[r.id] || 0}장` + (r.open ? '' : ' · 추후 업로드 예정');
      info.append(n, s);
      const btns = document.createElement('div'); btns.className = 'btns';
      const buy = document.createElement('button'); buy.textContent = '표 사기';
      buy.onclick = () => { toast(tickets.buy(r.id).msg, 1800); render(); };
      const go = document.createElement('button'); go.textContent = '타기'; go.className = 'primary';
      go.disabled = !tickets.owned[r.id];
      go.onclick = () => {
        if (!r.open) { toast(`🚧 <b>${r.name}</b>은(는) 추후 업로드 예정이에요<br>표는 그대로 남아 있어요`, 2600); return; }
        if (onBoard(r.id)) tickets.use(r.id);
      };
      btns.append(buy, go);
      row.append(info, btns);
      body.append(row);
    });
  }
  return { render };
}
