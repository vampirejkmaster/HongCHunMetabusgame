// 집터 10곳(채널 하나에 10명, 채널마다 같은 10곳)과 집터 안 배치. THREE 를 쓰지 않아 Node 시험에서도 읽을 수 있다.
// 서버(server/src/lots.js)의 LOT_COUNT 와 개수가 같아야 한다.
export const LOTS = [
  [9.1, 33.5], [9.1, 25], [9.1, 16.5], [-2.5, 33.5], [-2.5, 25], [-14.1, 33.5], [-14.1, 25], [22.4, 33.6], [9.1, 42], [-4.5, 42.5],      // 앞집 지붕이 화면을 덜 가리게 앞뒤로 8.5 이상 띄운다. 마지막 집은 냇물을 피해 조금 비켜 있다
].map(([x, z]) => ({ x, z }));
export const LOT_COUNT = LOTS.length;
// 집터와 가게가 모인 마을 전체(이 안은 땅을 평평하게 다진다). 바로 밖은 원래 산이라 걸을 수 있는 곳의 끝이 숲으로 보인다
export const HOMELAND = { minX: -22, maxX: 29, minZ: -3, maxZ: 47 };
export const LOT_HALF = { w: 5.7, d: 3.6 };
// 아래 좌표는 집터 가운데 기준. +z 가 집 앞.
export const PLOT_OFFSETS = [{ x: 2.3, z: 0 }];     // 밭 가운데
export const FIELD = { w: 6.6, d: 3.6 };
// 밭 가장자리에서 떨어진 거리 (밭 안이면 0)
export const fieldDist = (c, p) => Math.hypot(Math.max(0, Math.abs(p.x - c.x) - FIELD.w / 2), Math.max(0, Math.abs(p.z - c.z) - FIELD.d / 2));
export const HOME_SPOTS = {
  house: { x: -3.2, z: -1.4 }, spawn: { x: -2.3, z: 3.2 },
  chair: { x: -4.6, z: 2 }, fan: { x: -3.4, z: 2.2 }, boxes: { x: -5.4, z: 0 },
  pinwheel: { x: -0.2, z: 2.6 },      // 30일 도장을 다 채우면 서는 옥수수 바람개비. 집 문 앞길, 의자, 밭을 비켜 서고 이름표에 가리지 않는다
};

// 서버가 없을 때 아이디로 정하는 내 집터
export function fallbackSlot(id) {
  let h = 0;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % LOT_COUNT;
}
export const validSlot = (n) => Number.isInteger(n) && n >= 0 && n < LOT_COUNT;
