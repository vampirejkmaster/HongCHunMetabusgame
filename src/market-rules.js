// 🧺 5일장 규칙: 열리는 시간, 가격 한도. THREE·DOM 을 쓰지 않는다. server/src/market.js 가 같은 값을 복사해 가지고 있고, 시험(tools/test-market.mjs)이 둘이 같은지 본다.
// 5일장은 실제 시간(한국 시간)으로 닷새마다 저녁 6시부터 30분만 열려요. 첫 장날 2026-12-18, 다음 12/23, 12/28, 1/2 ...
export const MARKET = { startMs: Date.parse('2026-12-18T18:00:00+09:00'), everyDays: 5, openMin: 30 };
// 🧪 시험용: true 면 5일장이 늘 열려 있는 것으로 봐요(지금은 꺼 둠: 실제 닷새마다 18:00~18:30만 열려요)(실제 닷새 일정은 그대로 두고 화면·거래만 열림). 정식 출시 전에 false 로 되돌리세요. 서버는 server/wrangler.toml 의 MARKET_ALWAYS_OPEN 과 같이 바꿔요.
export const TEST = { alwaysOpen: false };
// 🪧 5일장 좌판 대여(홍천군청 창구): 5일장 한 회차마다 STALL_MAX 명까지(나중에 늘리기 쉽게 상수로), 한 자리 STALL_PRICE P. server/src/market.js 와 같은 값
export const STALL_MAX = 10, STALL_PRICE = 5000;
export const FAIR_RATE = 1.25, GENERAL_RATE = 1.0;   // 시세 대비 판매 한도: 5일장은 시세보다 25% 비싸게, 일반 시장은 시세까지 (가상 상인이 사 가는 한도)
// 품질별 판매가 배율(하 중 상 최상). 작물만 해당하고 물고기·등급 없는 낱개는 1배. server/src/market.js 와 같은 값
export const GRADE_RATE = [0.9, 1, 1.1, 1.25];
export const CROP_IDS = ['corn', 'potato', 'cabbage', 'cucumber', 'pumpkin', 'carrot', 'garlic'];
// 많이 팔면 값 내리기: 일반 시장의 떠돌이 상인은 한 사람의 같은 작물을 하루(한국 시간) 100개까지 제값, 200개까지 0.7배, 그 뒤 0.5배로 산다. server/src/market.js 와 같은 값
export const BULK_FULL = 100, BULK_MID = 200;
export const bulkPay = (price, qty, sold) => {              // sold: 오늘 이미 상인에게 판 개수
  const upTo = (n) => Math.min(Math.max(n - sold, 0), qty), full = upTo(BULK_FULL), mid = upTo(BULK_MID) - full;
  return Math.round((price * (full * 10 + mid * 7 + (qty - full - mid) * 5)) / 10);
};
export const GENERAL_SLOW = 2;                        // 일반 시장은 팔리는 데 5일장보다 2배 오래 걸려요
export const MAX_COMPLAINTS = 20, COMPLAINT_LEN = 200;
export const PRICE_MIN = 1, PRICE_MAX = 99, QTY_MAX = 99;
export const MAX_MY_LISTINGS = 5;          // 내가 동시에 내놓을 수 있는 칸 수
export const MERCHANT_SEC = [60, 120];     // 가상 상인이 시세 이하 물건을 사 가기까지 걸리는 시간(초)
export const MERCHANT_LIMIT = 1.0;         // 시세의 이 배수 이하만 사 감

// 지금(ms)이 장이 서는 시간인지, 열려 있으면 닫힐 때까지 / 닫혀 있으면 열릴 때까지 남은 ms
export function marketClock(nowMs, m = MARKET) {
  const cyc = m.everyDays * 86400000, open = m.openMin * 60000;
  const t = (((nowMs - m.startMs) % cyc) + cyc) % cyc;
  return t < open ? { open: true, ms: open - t } : { open: false, ms: cyc - t };
}
// 지금 열려 있거나 다음에 열리는 5일장이 몇 번째 장인지 (좌판 신청 단위). server/src/market.js 의 fairRound 와 같아야 한다
export function fairRound(nowMs, m = MARKET) {
  const cyc = m.everyDays * 86400000, k = Math.floor((nowMs - m.startMs) / cyc);
  return Math.max(0, marketClock(nowMs, m).open ? k : k + 1);
}
export const fairDateText = (round, m = MARKET) => { const d = new Date(m.startMs + round * m.everyDays * 86400000 + 9 * 3600000); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
// 장소(5일장 'fair' / 일반 시장 'general')별 시세 배수
export const venueRate = (venue) => (venue === 'general' ? GENERAL_RATE : FAIR_RATE);
// 남은 시간을 말로: "3일 4시간", "2시간 10분", "7분"
export function untilText(ms) {
  const min = Math.max(1, Math.ceil(ms / 60000)), d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
  return d > 0 ? `${d}일${h ? ` ${h}시간` : ''}` : h > 0 ? `${h}시간${m ? ` ${m}분` : ''}` : `${m}분`;
}
export const OPEN_RULE_TEXT = '닷새마다 저녁 6시부터 30분';
// 시세(개당 P). 작물 값은 farm-rules.js 의 basePrice 와 같아야 한다
export const BASE_PRICE = { corn: 10, potato: 10, cabbage: 12, cucumber: 11, pumpkin: 12, carrot: 10, garlic: 12,
  // 물고기 (src/fish-data.js 의 가격과 같아야 해요)
 sogari: 20, kkeokji: 9, pirami: 2, galgyeoni: 3, kkuri: 10, megi: 14, moraemuji: 5, ayu: 12, shiri: 4, trout: 8, ginseng: 30 };
// 떠돌이 상인이 쳐주는 개당 값(이 값 이하로 내놓으면 사 간다). server/src/market.js 의 limitOf 와 같은 식
export const merchantPrice = (id, grade, venue) => Math.max(1, Math.round((BASE_PRICE[id] ?? 8) * MERCHANT_LIMIT * venueRate(venue) * (CROP_IDS.includes(id) ? GRADE_RATE[grade] ?? 1 : 1)));
