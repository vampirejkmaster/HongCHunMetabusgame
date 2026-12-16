// 집터 20곳과 집터 안 배치. THREE 를 쓰지 않아 Node 시험에서도 읽을 수 있다.
// 서버(server/src/lots.js)의 LOT_COUNT 와 개수가 같아야 한다.
export const LOTS = [
  [1, 35], [1, 26.5], [1, 18], [1, 9.5], [-11.5, 35], [-11.5, 26.5], [-11.5, 18], [-11.5, 9.5], [-24, 18], [-24, 9.5],
  [13.5, -11], [1, -11], [-11.5, -11], [-24, -11], [13.5, -19.5], [1, -19.5], [-24, -19.5], [13.5, -28], [1, -28], [-11.5, -28],
].map(([x, z]) => ({ x, z }));
export const LOT_COUNT = LOTS.length;
// 집터 마을 전체(이 안은 땅을 평평하게 다진다)
export const HOMELAND = { minX: -30.5, maxX: 20, minZ: -32, maxZ: 39 };
export const LOT_HALF = { w: 5.7, d: 3.6 };
// 아래 좌표는 집터 가운데 기준. +z 가 집 앞.
export const PLOT_OFFSETS = [{ x: 2.3, z: 0 }];     // 밭 가운데
export const FIELD = { w: 6.6, d: 3.6 };
// 밭 가장자리에서 떨어진 거리 (밭 안이면 0)
export const fieldDist = (c, p) => Math.hypot(Math.max(0, Math.abs(p.x - c.x) - FIELD.w / 2), Math.max(0, Math.abs(p.z - c.z) - FIELD.d / 2));
export const HOME_SPOTS = {
  house: { x: -3.2, z: -1.4 }, spawn: { x: -2.3, z: 3.2 },
  chair: { x: -4.6, z: 2 }, fan: { x: -3.4, z: 2.2 }, boxes: { x: -5.4, z: 0 },
};

// 서버가 없을 때 아이디로 정하는 내 집터
export function fallbackSlot(id) {
  let h = 0;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % LOT_COUNT;
}
export const validSlot = (n) => Number.isInteger(n) && n >= 0 && n < LOT_COUNT;
