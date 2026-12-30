// 게임 계절: 실제 계절과 따로, 실제 시간 일주일마다 봄 → 여름 → 가을 → 겨울 순서로 돈다. THREE 를 쓰지 않는다.
// 모두에게 같은 계절이 되도록 기준일(2026-12-14 월요일 0시, 한국 시간)부터 센다. 기준 주는 겨울.
import { CROPS, cropsInSeason } from './farm-rules.js';

export const SEASON_ORDER = ['spring', 'summer', 'autumn', 'winter'];
export const SEASON_KO = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
export const WEEK_MS = 7 * 24 * 3600 * 1000;
export const EPOCH_MS = Date.parse('2026-12-14T00:00:00+09:00');
const START = SEASON_ORDER.indexOf('winter');
export const weekNo = (ms) => Math.floor((ms - EPOCH_MS) / WEEK_MS);
export const gameSeason = (ms) => SEASON_ORDER[(((weekNo(ms) + START) % 4) + 4) % 4];
// 이 계절이 끝나기까지 남은 일(올림)
export const daysLeft = (ms) => Math.ceil(((weekNo(ms) + 1) * WEEK_MS + EPOCH_MS - ms) / 86400000);

// 씨앗이 다시 나오는 계절과 그때까지 남은 일. 지금 계절 작물이면 null
export function opensIn(id, ms) {
  for (let k = 0; k < 4; k++) { const season = gameSeason(ms + k * WEEK_MS); if (CROPS[id].seasons.includes(season)) return k ? { season, days: daysLeft(ms) + (k - 1) * 7 } : null; }
  return null;
}

// 추천 멘트 (순수 함수, 시험용으로 따로 둔다)
export function recommendLine(season) {
  const names = cropsInSeason(season).map((id) => `${CROPS[id].emoji} ${CROPS[id].name}`);
  const list = names.length > 1 ? names.slice(0, -1).join(', ') + ', ' + names[names.length - 1] : names[0];
  return `지금은 ${SEASON_KO[season]}이에요. ${list} 씨앗을 팔아요!`;
}

