// 시작하기를 누른 뒤 내 면으로 들어가는 로딩화면의 시간 셈과 안내 글. DOM·THREE 를 쓰지 않는다 (시험: node tools/test-enter.mjs, 화면은 enter-view.js)
import { CROPS, cropsInSeason, growSecOf, yieldOf, SPRK_NEED, SPRK_CHARM, needText } from './farm-rules.js';
import { gameSeason, SEASON_KO } from './game-season.js';
import { kstDay } from './growth-rules.js';
import { MARKET, marketClock } from './market-rules.js';

// 새 소식 한 줄. 알릴 것이 있으면 여기에만 적는다. 비워 두면 나오지 않는다
export const NEWS = '🍗 홍천치킨 앞에서 주인장과 이야기해 보세요';

export const ENTER_MS = 1500, ENTER_MAX_MS = 3000;      // 보통 / 준비가 덜 됐어도 반드시 넘어가는 때
export const DRAWN = 2;                                 // 모형을 다 받은 뒤 마을을 이만큼 그려 보아야 준비가 끝난 것이다(처음 그릴 때 멈칫한다)
// ms: 지난 시간, all·done: 불러오기 시작한 것과 끝난 것(실패도 끝난 것), drawn: 다 받은 뒤 마을을 그린 횟수, was: 지금까지 찬 막대(0~1)
export function enterStep({ ms, all, done, drawn, was }) {
  const ready = (Math.min(done, all) + Math.min(drawn, DRAWN)) / (all + DRAWN), over = ms >= ENTER_MAX_MS || (ms >= ENTER_MS && ready >= 1);
  return { bar: over ? 1 : Math.max(was, ready), over };      // 새로 불러올 것이 늘어도 막대는 뒤로 가지 않는다
}

function fairLine(ms) {
  const c = marketClock(ms), hour = new Date(MARKET.startMs + 9 * 3600000).getUTCHours() - 12;
  if (c.open) return '🧺 지금 5일장이 열려 있어요. 아래 🧺 장터로 가 보세요';
  const days = kstDay(ms + c.ms) - kstDay(ms);
  return `🧺 다음 5일장은 ${days ? `${days}일 뒤` : '오늘'} 저녁 ${hour}시에 열려요`;
}
export function tips(ms) {
  const season = gameSeason(ms), crops = cropsInSeason(season);
  return [
    `🌱 지금은 ${SEASON_KO[season]}이에요. ${crops.map((id) => CROPS[id].name).join('·')} 씨앗을 심어요`,
    '💧 물을 5~6번 주면 좋은 작물이 나와요. 10번 주면 썩어요',
    fairLine(ms),
    `⏱️ 작물은 ${growSecOf(crops[0]) / 60}분이면 자라요. 게임을 꺼도 자라요`,
    '🎁 하 품질 작물은 📦 창고에서 기부하면 매력이 올라요',
    `🧑‍🌾 밭 한 칸에서 ${yieldOf(crops[0])}개를 거둬요. 거둘 때마다 농사를 배워요`,
    `🚿 스프링쿨러는 ${needText(SPRK_NEED, SPRK_CHARM)}부터 살 수 있어요`,
  ];
}
