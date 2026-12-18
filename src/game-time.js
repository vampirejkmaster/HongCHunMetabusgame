// 🕐 게임 시간: 실제 48분 = 게임 하루 (게임 1시간 = 실제 2분). 모두에게 같은 시각이 되도록 기준일(2026-12-14 0시, 한국 시간)부터 센다.
// THREE·DOM 을 쓰지 않는다 (주소 끝 ?hour=0~23 / ?night=1 미리 보기만 location 을 읽는다).
// 5일장·꽁꽁축제 황금 송어 방류·실제 날씨/기온은 게임 시간이 아니라 실제 시간(한국 시간)을 그대로 써요.
export const GAME_DAY_MS = 48 * 60000;
export const GAME_HOUR_MS = GAME_DAY_MS / 24;
export const GAME_EPOCH_MS = Date.parse('2026-12-14T00:00:00+09:00');
export const NIGHT_FROM = 19, NIGHT_TO = 6;     // 게임 시간 19시~다음날 6시가 밤

// 게임 시각(0 이상 24 미만, 소수 포함)
export const gameHourOf = (ms) => ((((ms - GAME_EPOCH_MS) % GAME_DAY_MS) + GAME_DAY_MS) % GAME_DAY_MS) / GAME_HOUR_MS;
export const isNightHour = (h) => h >= NIGHT_FROM || h < NIGHT_TO;
export function clockText(h) {   // "🕐 오후 3:20" (10분 단위로 내려 보여 줘요)
  const m = Math.floor(h * 6) * 10, hh = Math.floor(m / 60) % 24, mm = m % 60;
  return `🕐 ${hh < 12 ? '오전' : '오후'} ${hh % 12 === 0 ? 12 : hh % 12}:${String(mm).padStart(2, '0')}`;
}
// 미리 보기용 덮어쓰기: ?hour=14 (게임 14시 고정), ?night=1 (밤 고정)
function forced() {
  if (typeof location === 'undefined') return null;
  const q = new URLSearchParams(location.search);
  const h = Number(q.get('hour'));
  if (q.get('hour') !== null && h >= 0 && h < 24) return h;
  return q.get('night') === '1' ? 23 : null;
}
export const gameHourNow = (ms = Date.now()) => forced() ?? gameHourOf(ms);
export const isNightNow = (ms = Date.now()) => isNightHour(gameHourNow(ms));
