// 게임 계절: 실제 계절과 따로, 실제 시간 일주일마다 봄 → 여름 → 가을 → 겨울 순서로 돈다. THREE 를 쓰지 않는다.
// 모두에게 같은 계절이 되도록 기준일(2026-12-14 월요일 0시, 한국 시간)부터 센다. 기준 주는 겨울.
import { CROPS, cropsInSeason } from './farm-rules.js';

export const SEASON_ORDER = ['spring', 'summer', 'autumn', 'winter'];
export const SEASON_KO = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
export const WEEK_MS = 7 * 24 * 3600 * 1000;
export const EPOCH_MS = Date.parse('2026-12-14T00:00:00+09:00');
const START = SEASON_ORDER.indexOf('winter');
const weekNo = (ms) => Math.floor((ms - EPOCH_MS) / WEEK_MS);
export const gameSeason = (ms) => SEASON_ORDER[(((weekNo(ms) + START) % 4) + 4) % 4];
// 이 계절이 끝나기까지 남은 일(올림)
export const daysLeft = (ms) => Math.ceil(((weekNo(ms) + 1) * WEEK_MS + EPOCH_MS - ms) / 86400000);

// 추천 멘트 (순수 함수, 시험용으로 따로 둔다)
export function recommendLine(season) {
  const names = cropsInSeason(season).map((id) => `${CROPS[id].emoji} ${CROPS[id].name}`);
  const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' 와 ' + names[names.length - 1] : names[0];
  return names.length
    ? `지금 ${SEASON_KO[season]}에는 ${list} 씨앗을 사시는 게 좋아요!`
    : `지금 ${SEASON_KO[season]}에는 제철 작물이 없어서, 퇴비와 도구를 챙겨 두세요.`;
}

