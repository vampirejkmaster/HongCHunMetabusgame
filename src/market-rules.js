// 🧺 5일장 규칙: 열리는 시간, 가격 한도. THREE·DOM 을 쓰지 않는다. server/src/market.js 가 같은 값을 복사해 가지고 있고, 시험(tools/test-market.mjs)이 둘이 같은지 본다.
// 진짜 5일장은 닷새에 한 번 서지만, 접속자끼리 같은 시간에 만나야 하므로 게임에서는 "매시 정각부터 20분"으로 줄였어요 (한국 시간 기준).
export const MARKET = { cycleMin: 60, openMin: 20, tzOffsetMin: 9 * 60 };
export const PRICE_MIN = 1, PRICE_MAX = 99, QTY_MAX = 99;
export const MAX_MY_LISTINGS = 5;          // 내가 동시에 내놓을 수 있는 칸 수
export const MERCHANT_SEC = [60, 120];     // 가상 상인이 시세 이하 물건을 사 가기까지 걸리는 시간(초)
export const MERCHANT_LIMIT = 1.0;         // 시세의 이 배수 이하만 사 감

// 지금(ms)이 장이 서는 시간인지, 열려 있으면 닫힐 때까지 / 닫혀 있으면 열릴 때까지 남은 ms
export function marketClock(nowMs, m = MARKET) {
  const cyc = m.cycleMin * 60000, open = m.openMin * 60000;
  const t = (((nowMs + m.tzOffsetMin * 60000) % cyc) + cyc) % cyc;
  return t < open ? { open: true, ms: open - t } : { open: false, ms: cyc - t };
}
// 시세(개당 P). 작물 값은 farm-rules.js 의 basePrice 와 같아야 한다
export const BASE_PRICE = { corn: 10, potato: 8, cabbage: 12, cucumber: 9, pumpkin: 13, carrot: 9, garlic: 11,
  // 물고기 (src/fish-data.js 의 가격과 같아야 해요)
 sogari: 20, kkeokji: 9, pirami: 2, galgyeoni: 3, kkuri: 10, megi: 14, moraemuji: 5, ayu: 12, shiri: 4, trout: 8, ginseng: 30 };
