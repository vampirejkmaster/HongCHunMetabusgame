// 🌌 홍천 9경 · 살둔계곡: 두 물이 만나는 밤 골짜기의 모양·산책로·이야기·조각 자리. THREE·화면을 쓰지 않는다 (시험: node tools/test-saldun.mjs)
// 골짜기와 길은 게임을 위해 지어낸 것이고 실제 탐방로가 아니다. 좌표는 SD 를 가운데로 한 값, 물은 북쪽(-z) 두 갈래에서 내려와 만나 남쪽으로 흐른다
import { smooth, nearestOn, pointAt, makeWalk } from './nine-walk.js';

export const SD = { x: 4200, z: 0 };
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- 물길: 서쪽 갈래는 그대로 큰 물이 되고, 동쪽 갈래가 MEET 에서 합쳐진다 ----
export const MEET = { x: 0, z: -4 }, WATER_Y = -0.55;
export const WEST = smooth([[-62, -130], [-50, -84], [-37, -58], [-22, -36], [-10, -18], [0, -4], [3, 9], [0, 23], [-3, 37], [2, 54], [12, 82], [18, 130]]);
export const EAST = smooth([[68, -130], [54, -84], [38, -58], [24, -36], [11, -18], [1, -4], [2.4, 4]]);
export const westHalf = (z) => 2 + 1.3 * ramp(-9, 8, z), EAST_HALF = 1.9;
export const edgeOf = (x, z) => Math.min(nearestOn(WEST, x, z).d - westHalf(z), nearestOn(EAST, x, z).d - EAST_HALF);      // 물가에서 떨어진 거리(물속은 음수)
// 산: 골짜기 둘레를 빙 둘러싸고, 물이 드나드는 곳만 갈라진다
export function hillOf(x, z) {
  const r = Math.hypot(x, z + 3), a = Math.atan2(x, z + 3);
  return r < 48 ? 0 : ramp(48, 92, r) * (25 + 6 * Math.sin(a * 3 + 1) + 3.5 * Math.sin(a * 7) + 2 * Math.sin(a * 13 + 2));
}
export function groundY(x, z) {
  const e = edgeOf(x, z);
  if (e < 0) return WATER_Y - 0.6 * Math.min(1, -e / 1.2);
  return WATER_Y * (1 - ramp(0, 1.4, e)) + hillOf(x, z) * ramp(2, 24, e);
}

// 산책로: 남쪽 입구 → 다리 → 서쪽 물가 → 징검다리 → 두 물 사이 → 징검다리 → 동쪽 평상 → 입구
export const TRAIL = smooth([
  [7, 36], [-2.8, 33], [-9, 28], [-9, 18], [-7.5, 8], [-10, -2], [-17, -12], [-25, -23], [-29, -32], [-24.5, -39.5], [-17, -39], [-9, -31], [-3, -23.5], [2, -21.5], [8, -28],
  [14, -37], [21, -40], [28.5, -36], [29, -27], [23, -17.5], [17, -8], [12.5, 1], [10, 11], [9, 20], [9, 28],
], true);
const LOOP = [...TRAIL, TRAIL[0]], sNear = (x, z) => nearestOn(LOOP, x, z).s, on = (x, z) => { const s = sNear(x, z); return { s, ...pointAt(LOOP, s) }; };
const beside = (p, out) => ({ x: p.x + Math.cos(p.yaw) * out, z: p.z - Math.sin(p.yaw) * out });       // 걷는 쪽의 왼쪽으로 out 만큼 (바깥은 +)
export const BRIDGE = { ...on(-2.8, 33), len: 10.5 };
export const SIGN = { x: -15, z: 28 };
// 평상: 길 바깥쪽에 길을 따라 놓인다. REST 는 걸터앉는 앞 가장자리
export const REST = on(20.5, -13.5), FACE = REST.yaw - Math.PI / 2, DECK = { ...beside(REST, 1.45), yaw: FACE, w: 3.6, d: 2.9, h: 0.46 };
export const EYE = { ...beside(REST, 1.35), y: 0.95 };      // 누웠을 때의 눈

const stop = (p, o) => ({ x: p.x, z: p.z, ...o });
const FIRST = { x: TRAIL[0][0], z: TRAIL[0][1] }, WEST_BANK = on(-17, -12), POINT = on(0, -22), LAST = on(9.2, 17);
// 이야기 다섯. geo: 땅·물의 특성을 알려 주는 글 · look: 그 앞에서 화면이 바라볼 것
export const STOPS = [
  stop(FIRST, { text: '산 너머 또 산입니다. 살둔은 사람이 기대어 살 만한 둔덕이라는 뜻으로 전해집니다.' }),
  stop(WEST_BANK, { text: '옛사람들은 난리를 피할 곳으로 삼둔사가리를 꼽았습니다. 살둔이 그중 한 곳입니다.' }),
  stop(POINT, { look: MEET, geo: true, text: '한쪽은 계방천, 다른 쪽은 자운천입니다. 두 물이 어우러져 살둔계곡을 만들었습니다.' }),
  stop(REST, { text: '맑은 물에 사는 열목어와 어름치가 이 계곡에 있습니다. 평상에 누워 물소리와 하늘만 남겨 두세요.' }),
  stop(LAST, { text: '숨어들기 좋던 땅이 이제는 쉬어 가기 좋은 땅이 되었습니다. 쉬고 싶을 때 언제든 다시 오세요.' }),
];
export const ITEMS = [
  { name: '열목어 비늘빛', emoji: '🐟', ...beside(on(-7.5, 8), -1.3) },
  { name: '별 하나', emoji: '⭐', ...beside(on(-9, -31), 1.2) },
  { name: '철쭉 꽃잎', emoji: '🌸', ...beside(on(13, 0), 1.2) },
];
// 간판 앞 2초, 두 물이 만나는 곳 5초
const SIGN_AT = 1.5, PAUSES = [{ s: SIGN_AT, sec: 2 }, { s: POINT.s, sec: 5 }];

// ---- 평상에 누워 하늘 보기: 누운 뒤 t초 ----
export const SKY_FROM = 3, SKY_TO = 11.6, SIT = 14.2, WAIT = 5;      // 하늘만 보이는 때(약 8.6초), 다시 일어나 걷기까지, 버튼을 기다리는 시간
// 하늘로 눈을 돌린 정도 0~1
export const gazeOf = (t) => (t === null ? 0 : ramp(1.2, SKY_FROM, t) * (1 - ramp(SKY_TO, SKY_TO + 1.8, t)));
export const lyingAt = (t) => t !== null && t < SKY_TO + 0.4;

function viewYaw(s, act, resting) {
  const { x, z, yaw } = pointAt(LOOP, s), to = (o) => Math.atan2(o.x - x, o.z - z);
  if (s <= SIGN_AT) return to(SIGN);
  if (resting) return FACE + 0.7;      // 옆에서 앉고 눕는 모습이 보이게
  if (Math.hypot(x - POINT.x, z - POINT.z) < 7) return to(MEET);
  const ahead = pointAt(LOOP, Math.min(s + 9, sNear(...TRAIL.at(-1))));                   // 그 밖에는 앞길과 물을 비스듬히
  const a = to(ahead), w = nearestWater(x, z), d = Math.atan2(Math.sin(to(w) - a), Math.cos(to(w) - a));
  return Math.hypot(w.x - x, w.z - z) < 2 ? a : a + Math.max(-0.35, Math.min(0.35, d * 0.3));
}
function nearestWater(x, z) {
  const a = nearestOn(WEST, x, z), b = nearestOn(EAST, x, z);
  return a.d < b.d ? pointAt(WEST, a.s) : pointAt(EAST, b.s);
}
// 물소리: 물가에서 잔잔하고, 두 물이 만나는 곳에서 가장 크다. x, z: 소리가 나는 쪽
export function waterAt(x, z) {
  const near = (d, a, b) => Math.min(1, Math.max(0, (b - d) / (b - a))), m = near(Math.hypot(x - MEET.x, z - MEET.z), 14, 30), w = nearestWater(x, z), v = 0.5 * near(edgeOf(x, z), 3, 18);
  return m > v ? { v: m, ...MEET } : { v, x: w.x, z: w.z };
}

// 걷는 동안 카메라가 지나는 자리(사람 뒤 6.4)와 가까운지. 여기에 나무가 있으면 화면이 막힌다
const CAMERA = Array.from({ length: 160 }, (_, i) => { const s = i * 1.5, p = pointAt(LOOP, s), a = viewYaw(s, null, false); return [p.x - Math.sin(a) * 6.4, p.z - Math.cos(a) * 6.4]; });
export const nearCamera = (x, z) => Math.min(...CAMERA.map(([a, b]) => Math.hypot(x - a, z - b)));
// 나무: 산비탈은 빽빽하게, 골짜기 안은 드문드문. 늘 같은 자리
export const TREES = (() => {
  let s = 17; const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, out = [];
  for (let n = 0; n < 5000 && out.length < 230; n++) {
    const a = rand() * 6.2832, hill = rand() < 0.8, r = hill ? 47 + rand() * 42 : rand() * 46, x = Math.sin(a) * r, z = Math.cos(a) * r - 3, k = 0.8 + rand() * 0.6;
    if (nearestOn(LOOP, x, z).d < 4 || out.some((t) => Math.hypot(x - t.x, z - t.z) < 3.3)) continue;
    if ([MEET, SIGN, DECK].some((o) => Math.hypot(x - o.x, z - o.z) < 9) || nearCamera(x, z) < 3.4 || edgeOf(x, z) < 3) continue;
    out.push({ x, z, k, pine: rand() < 0.65 });
  }
  return out;
})();
// 저절로 걷는 한 바퀴. act = 평상에 누운 뒤 지난 시간
// 명소만 보기: 간판 → 두 물이 만나는 자리 → 평상에 누워 별 보기 → 마지막 이야기. 사이의 길 [떠나는 s, 닿는 s] 은 안개로 덮고 건너뛴다
export const CUTS = [[14, POINT.s - 7], [POINT.s + 2, REST.s - 7], [REST.s + 2, sNear(STOPS[4].x, STOPS[4].z) - 7]];
export const createWalk = (items, short) => makeWalk({
  loop: LOOP, stops: STOPS, items: ITEMS, pauses: PAUSES, restAt: REST.s, wait: WAIT, sit: SIT, view: viewYaw, after: (t, dt) => t + dt, ...(short && { cuts: CUTS }),
}, items);
