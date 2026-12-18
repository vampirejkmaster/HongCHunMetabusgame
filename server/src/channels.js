// 채널: 한 면(방) 안에서 최대 10명씩 나눠 담는 칸. 11번째 사람은 다음 채널로 간다.
// 5일장(x=2000 일대)은 모든 채널 사람이 한 곳에서 만난다. src/channels.js 와 같은 값을 쓴다.
export const CHANNEL_MAX = 10;        // 채널 하나의 정원
export const MAX_CHANNELS = 30;       // 방 하나에 만들 수 있는 채널 수 (무료 한도를 지키기 위한 상한)
export const BAZAAR_X = [1500, 2300]; // 이 x 범위 안은 5일장 마당 (모든 채널이 함께)
export const inBazaar = (x) => Number.isFinite(x) && x >= BAZAAR_X[0] && x < BAZAAR_X[1];

// counts: Map<채널 번호, 접속 인원>. prefer: 지난번에 있던 채널(자리가 있으면 거기로). 갈 곳이 없으면 null
export function pickChannel(counts, prefer, max = CHANNEL_MAX, limit = MAX_CHANNELS) {
  const room = (c) => (counts.get(c) || 0) < max;
  if (Number.isInteger(prefer) && prefer >= 1 && prefer <= limit && room(prefer)) return prefer;
  for (let c = 1; c <= limit; c++) if (room(c)) return c;
  return null;
}
