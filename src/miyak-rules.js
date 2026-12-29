// 🍃 홍천 9경 · 미약골(시범): 산책로·물길·이야기·조각 자리와 진행 규칙. THREE·화면을 쓰지 않는다 (시험: node tools/test-miyakgol.mjs)
// 길과 물길 모양은 게임을 위해 지어낸 것이고 실제 탐방로가 아니다. 좌표는 MK 를 가운데로 한 값
import { smooth, nearestOn, pointAt, lengthOf, makeWalk } from './nine-walk.js';

export const MK = { x: 3400, z: 0 };
const WAIT = 5, SIT = 5;                // 샘 앞에 앉아 배 띄우기를 기다리는 시간(지나면 저절로 띄운다), 띄운 뒤 더 앉아 있는 시간

export const TRAIL = smooth([[5, 38], [-14, 35], [-32, 25], [-43, 3], [-36, -21], [-19, -34], [2, -38], [24, -30], [38, -8], [34, 14], [21, 30]], true);
const LOOP = [...TRAIL, TRAIL[0]];
export const STREAM = smooth([[2, -31], [19, -24], [30.5, -7], [27, 11], [15, 24], [3, 30], [-5, 38], [-8, 62]], false);
export const STREAM_HALF = 1.6;          // 물길 반폭

export const SPRING = { x: 2, z: -31 };
export const SIGN = { x: -12, z: 40.5 };
export const CANDLE = { x: -30, z: -45, r: 1.8 }, FALLS = { x: 25.6, z: -5.5, r: 2.4 };
// 산책로와 물길이 만나는 자리 = 나무다리
export const BRIDGE = (() => { let b = { d: Infinity }; for (const p of STREAM) { const n = nearestOn(TRAIL, ...p); if (n.d < b.d) b = { d: n.d, x: p[0], z: p[1], yaw: pointAt(TRAIL, n.s).yaw }; } return b; })();
const REST_AT = nearestOn(LOOP, 2, -38).s;      // 샘 앞에 앉는 자리
const BOAT_END = nearestOn(STREAM, BRIDGE.x, BRIDGE.z).s - 1;     // 배는 다리 앞에서 멈춘다

// 이야기 다섯. geo: 땅·물의 특성을 알려 주는 글 · look: 그 앞에서 화면이 바라볼 것
export const STOPS = [
  { x: 5, z: 38, text: '매일 건너다니던 큰 강도 시작은 작습니다. 여기는 400리 홍천강이 태어나는 미약골입니다.' },
  { x: -43, z: 3, text: '높은 산 사이로 골이 깊어 숲 그늘이 짙습니다. 서두르지 않으셔도 됩니다. 물도 아직 천천히 흐릅니다.' },
  { x: -24, z: -31, look: CANDLE, text: '우뚝 솟은 촛대바위입니다. 바위마다 모양이 아름다워 미암동, 미약골이라 불렀다고 전합니다.' },
  { x: 2, z: -38, look: SPRING, geo: true, text: '땅속에서 샘물이 솟습니다. 이 물이 400리를 흘러 북한강 청평댐까지 갑니다.' },
  { x: 38, z: -8, look: FALLS, text: '띄운 나뭇잎이 저만치 앞서갑니다. 오늘 걱정도 하나쯤 물에 맡겨 두고 걸어 보세요.' },
];
// 걷다가 잠깐 멈춰 서서 보는 자리(산책로 길이 s, 초): 다리 앞에서 간판, 촛대바위 앞
const CANDLE_AT = nearestOn(LOOP, -24, -31).s, SIGN_AT = 6;
export const VIEW_SEC = 9.8;             // 밑동에서 꼭대기까지 올려다보고, 바위가 다 보이는 채로 5초 머문다
const PAUSES = [{ s: SIGN_AT, sec: 2 }, { s: CANDLE_AT, sec: VIEW_SEC }];
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// 촛대바위 앞에 선 t초: 화면이 바위 앞으로 옮겨 가(k 0→1) 천천히 고개를 든다(pitch)
export const viewShot = (t) => ({ k: ramp(0, 1.2, t) * (1 - ramp(VIEW_SEC - 1.2, VIEW_SEC, t)), pitch: -0.12 + 0.36 * ramp(1, 3.5, t) });
export const VIEW_EYE = (() => { const p = pointAt(LOOP, CANDLE_AT), yaw = Math.atan2(CANDLE.x - p.x, CANDLE.z - p.z); return { x: CANDLE.x - Math.sin(yaw) * 12, y: 1.3, z: CANDLE.z - Math.cos(yaw) * 12, yaw, fov: 70 }; })();
// 화면이 바라볼 방향: 간판·볼거리 앞에서는 그쪽, 배를 띄운 뒤에는 나란히 흘러가는 배 쪽, 그 밖에는 산책로가 뻗은 쪽
function viewYaw(s, boat, resting) {
  const { x, z, yaw } = pointAt(LOOP, s), to = (o) => Math.atan2(o.x - x, o.z - z);
  if (s <= SIGN_AT) return to(SIGN);
  if (resting) return to(SPRING) + 0.5;
  if (boat !== null) { const a = to(pointAt(STREAM, boat)); return a + 0.19 * Math.sign(Math.sin(yaw - a)); }      // 배가 사람 뒤에 숨지 않게 길 쪽으로 조금 비켜 본다
  const o = STOPS.find((p) => p.look && Math.hypot(x - p.x, z - p.z) < 8);
  return o ? to(o.look) : yaw;
}
// 명소만 보기: 간판 → 촛대바위 → 샘 → 암석폭포 → 입구. 사이의 길은 건너뛴다. 폭포는 여기서만 멈춰 서서 본다
const FALLS_AT = nearestOn(LOOP, 38, -8).s, NEAR = 7;
export const FALLS_SEC = 8, CUTS = [[14, CANDLE_AT - NEAR], [CANDLE_AT + 2, REST_AT - NEAR], [REST_AT + 12, FALLS_AT - NEAR], [FALLS_AT + 2, lengthOf(LOOP) - 11]];
const FALLS_YAW = (() => { const p = pointAt(STREAM, nearestOn(STREAM, FALLS.x, FALLS.z).s); return Math.atan2(FALLS.x - p.x, FALLS.z - p.z); })();
export const FALLS_EYE = { x: FALLS.x - Math.sin(FALLS_YAW) * 9.5, y: 1.7, z: FALLS.z - Math.cos(FALLS_YAW) * 9.5, yaw: FALLS_YAW, pitch: 0.02, fov: 56 };
export const fallsShot = (t) => ramp(0, 1.2, t) * (1 - ramp(FALLS_SEC - 1.2, FALLS_SEC, t));
function shortView(s, boat, resting) {
  if (Math.abs(s - FALLS_AT) > NEAR + 1) return viewYaw(s, boat, resting);
  const { x, z } = pointAt(LOOP, s); return Math.atan2(FALLS.x - x, FALLS.z - z);
}
// 물소리: 샘 앞에서 가장 크고(1), 물길 옆은 그 절반 아래, 14 밖은 0. x, z: 소리가 나는 쪽
export function waterAt(x, z) {
  const spring = Math.hypot(x - SPRING.x, z - SPRING.z), n = nearestOn(STREAM, x, z), k = (d, near, far) => Math.min(1, Math.max(0, (far - d) / (far - near)));
  const a = k(spring, 7, 16), b = 0.45 * k(n.d, 3, 14), p = a > b ? SPRING : pointAt(STREAM, n.s);
  return { v: Math.max(a, b), x: p.x, z: p.z };
}
export const ITEMS = [
  { name: '이끼', emoji: '🌿', x: -39.5, z: -13 },
  { name: '촛대바위 조각', emoji: '🕯️', x: -29, z: -30.5 },
  { name: '샘물 한 방울', emoji: '💧', x: 9.5, z: -34.5 },
];

// 숲: 산책로·물길·쉬는 자리는 비워 두고 심는다. 늘 같은 자리
export const TREES = (() => {
  let s = 7; const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, out = [];
  for (let n = 0; n < 4000 && out.length < 190; n++) {
    const x = (rand() - 0.5) * 128, z = (rand() - 0.5) * 128, k = 0.9 + rand() * 0.9, pine = rand() < 0.55;
    if (nearestOn(LOOP, x, z).d < 5.5 || Math.hypot(x - TRAIL[0][0], z - TRAIL[0][1]) < 7 || nearestOn(STREAM, x, z).d < 4) continue;
    if ([[SPRING, 14], [CANDLE, 6], [FALLS, 6], [SIGN, 5]].some(([o, r]) => Math.hypot(x - o.x, z - o.z) < r) || out.some((t) => Math.hypot(x - t.x, z - t.z) < 4)) continue;
    out.push({ x, z, k, pine });
  }
  return out;
})();
// 저절로 걷는 한 바퀴. act = 띄운 배가 물길을 내려간 길이. 배는 나보다 조금 앞서 흘러간다. short: 명소만 보기
export const createWalk = (items, short) => makeWalk({
  loop: LOOP, stops: STOPS, items: ITEMS, pauses: PAUSES, restAt: REST_AT, wait: WAIT, sit: SIT, view: viewYaw,
  after: (boat, dt, x, z) => Math.max(boat, Math.min(boat + 7 * dt, nearestOn(STREAM, x, z).s + 7, BOAT_END)),
  ...(short && { cuts: CUTS, pauses: [...PAUSES, { s: FALLS_AT, sec: FALLS_SEC }], view: shortView }),
}, items);
