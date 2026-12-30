// 예전에 팔던 버스표 환불. 이제 버스는 군청행만 있고 무료라 표가 없다. 가지고 있던 표는 산 값 그대로 한 번 돌려준다 (시험: node tools/test-tickets.mjs)
import { REGIONS } from './regions.js';

// 표를 팔던 때의 값. 한 번도 바뀐 적이 없다
const DEFAULT_FARE = 20;
const FARES = { 'hongcheon-eup': 30, hwachon: 15, naechon: 20, seoseok: 25, yeonggwimi: 30, nam: 35, seo: 30, bukbang: 25, nae: 40 };

// 저장된 표 { 읍·면 id: 장수 } → 돌려줄 목록과 합계
export function refundOf(owned) {
  const lines = REGIONS.map((r) => ({ name: r.id === 'hongcheon-eup' ? '홍천군청' : r.name, n: owned?.[r.id], fare: FARES[r.id] ?? DEFAULT_FARE }))
    .filter((l) => Number.isInteger(l.n) && l.n > 0);
  return { lines, total: lines.reduce((sum, l) => sum + l.n * l.fare, 0) };
}
// 표 0장과 늘어난 포인트를 한 번에 저장해 두 번 돌려받지 못하게 한다. refunded 는 안내를 보여 줄 때까지 남겨 둔다
export function refundTickets(save, wallet) {
  const { total } = refundOf(save.data.tickets);
  if (!total) return;
  wallet.points += total;
  save.write({ tickets: {}, points: wallet.points, refunded: save.data.tickets });
}
