// 🐟 꽁꽁축제 방류와 황금 인삼 송어 규칙. THREE·DOM 을 쓰지 않는다 (시험: node tools/test-fishing.mjs).
// 게임 시간 = 실제 시간: 매시 정각부터 10분 동안 방류해서 모두에게 같은 때예요.
export const GOLD_ANYWHERE = true;   // 시험용: 얼음낚시 입질은 모두 황금송어. 요청("황금적용")이 오면 false
export const HOUR_MS = 3600000, RELEASE_MS = 10 * 60000, BITE_BOOST = 3;
export function releaseState(ms, force = false) {
  const into = ms % HOUR_MS, on = force || into < RELEASE_MS;
  return { on, hour: Math.floor(ms / HOUR_MS), left: into < RELEASE_MS ? RELEASE_MS - into : HOUR_MS - into };
}
// 방류 때마다 자리(구멍 번호)의 약 1/11 이 황금 자리. 같은 시간·같은 자리는 누구에게나 같다
export function goldSeat(hour, hole) {
  let h = (Math.imul(hour, 0x9e3779b1) ^ Math.imul(hole + 1, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) % 11 === 0;
}
