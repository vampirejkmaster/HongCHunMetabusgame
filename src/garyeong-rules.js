// 💦 홍천 9경 · 가령폭포: 숲에 숨은 폭포의 땅 모양·산책로·이야기·조각 자리. THREE·화면을 쓰지 않는다 (시험: node tools/test-garyeong.mjs)
// 숲과 길은 게임을 위해 지어낸 것이고 실제 탐방로가 아니다. 좌표는 GR 을 가운데로 한 값, 폭포는 북쪽(-z)에 있고 개울이 남쪽으로 흐른다
import { smooth, nearestOn, pointAt, lengthOf, makeWalk } from './nine-walk.js';
import { cliffGrain, noise } from './rock-rules.js';

export const GR = { x: 4600, z: 0 };
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- 물: 폭포 아래 소와 거기서 흘러나오는 개울 ----
export const POOL = { x: 0, z: -32, r: 7.5 }, FALLS = { x: 0, z: -38.6 }, WATER_Y = -0.5, HALF = 1.7;
export const STREAM = smooth([[0, -34], [0, -27], [-3, -20], [-6, -11], [-9, -1], [-8, 9], [-11, 19], [-15, 28], [-14, 38], [-18, 52], [-14, 80], [-20, 130]]);
export const edgeOf = (x, z) => Math.min(nearestOn(STREAM, x, z).d - HALF, Math.hypot(x - POOL.x, z - POOL.z) - POOL.r);      // 물가에서 떨어진 거리(물속은 음수)

// 산책로: 남쪽 입구 → 다리 → 서쪽 숲을 굽이굽이 → 바위 틈 → 폭포 앞 징검다리 → 폭포 앞 바위 → 동쪽 물가로 내려오기
export const TRAIL = smooth([
  [3, 31.5], [-5, 34.6], [-14.5, 35.5], [-25, 38], [-36, 40], [-46, 35], [-47.2, 25.5], [-39, 17.5], [-28, 14], [-24, 7], [-29, 0], [-40, -2], [-49.6, -5.5], [-51, -14.6], [-42.8, -20.9], [-33, -20.5], [-25, -18.5],
  [-16, -20], [-9, -20.5], [-1.5, -22], [5, -22.4], [8.2, -16], [6.2, -6], [4, 3], [4.6, 14], [5.4, 23.5],
], true);
const LOOP = [...TRAIL, TRAIL[0]], on = (x, z) => { const { s } = nearestOn(LOOP, x, z); return { s, ...pointAt(LOOP, s) }; };
const beside = (p, out) => ({ x: p.x + Math.cos(p.yaw) * out, z: p.z - Math.sin(p.yaw) * out });       // 걷는 쪽의 왼쪽으로 out 만큼

// ---- 땅: 폭포를 말굽처럼 감싼 절벽, 숲 속의 낮은 언덕, 둘레의 산. 길 가까이는 평평하다 ----
export const CLIFF = { x: 0, z: -22, r: 17.6, h: 34 };      // 절벽 안쪽 둘레의 가운데와 반지름, 높이
const trailGap = (x, z) => ramp(3.2, 9, nearestOn(LOOP, x, z).d);
export const cliffTop = (a) => CLIFF.h * (1 - ramp(1, 1.95, Math.abs(a)));      // a: 북쪽에서 돌아간 각도
// 바위 결을 새긴다: 안쪽(보는 쪽)으로 튀어나온다. 물줄기 뒤에서는 파이기만 하고, 땅과 길에 닿는 밑동은 그대로 둔다
export function cliffPush(x, y, z) {
  const dx = x - CLIFF.x, dz = z - CLIFF.z, r = Math.hypot(dx, dz) || 1, h = cliffGrain(x, y, z), out = h > 0 && dz < 0 ? h * ramp(4.6, 6.6, Math.abs(dx)) : h, k = -0.95 * out * ramp(0.3, 3, y) / r;
  return [dx * k, 0, dz * k, Math.min(1.2, 1 + 0.42 * h)];
}
// 절벽의 얼룩 0~1. wet: 폭포 곁에서 세로로 흘러내린 젖은 자국, moss: 움푹한 곳에 번진 이끼
export function cliffStain(x, y, z) {
  const near = 1 - ramp(3, 10, Math.abs(x)), run = noise(x * 1.1 + 5, y * 0.06, z * 1.1), wet = z < CLIFF.z ? Math.min(1, near * ramp(0.3, 0.62, run + 0.25 * near)) : 0;
  return { wet, moss: ramp(0.56, 0.72, noise(x * 0.3 + 3, y * 0.24, z * 0.3) * 0.8 + 0.2 * noise(x * 1.6, y * 1.6, z * 1.6)) * (1 - 0.6 * wet) };
}
// 숲 바닥의 흙 0~1: 군데군데 드러난 흙. 길가는 밟혀서 더 많다
export const soilAt = (x, z) => Math.min(1, ramp(0.55, 0.75, 0.7 * noise(x * 0.16 + 40, 2, z * 0.16) + 0.3 * noise(x * 0.7, 6, z * 0.7)) + 0.55 * (1 - ramp(1, 2.6, nearestOn(LOOP, x, z).d)));
export const notch = (x, z) => ramp(2.6, 7.5, nearestOn(LOOP, x, z).d);          // 길이 지나는 바위 틈
const KNOLLS = [[-15, -8, 8, 6], [-38, -11, 7, 4], [-33, 27, 8, 4.5], [-15, 20, 6, 2], [18, 4, 9, 6], [-62, 8, 12, 8]];
export function hillOf(x, z) {
  const dx = x - CLIFF.x, dz = z - CLIFF.z, r = Math.hypot(dx, dz), R = Math.hypot(x + 20, z - 5), a = Math.atan2(x + 20, z - 5);
  const cliff = cliffTop(Math.atan2(dx, -dz)) * ramp(CLIFF.r + 2.2, CLIFF.r + 5, r) * notch(x, z);
  const hills = ramp(44, 90, R) * (24 + 5 * Math.sin(a * 3 + 2) + 3 * Math.sin(a * 7)), knoll = KNOLLS.reduce((n, [kx, kz, kr, h]) => n + h * Math.exp(-(((x - kx) ** 2 + (z - kz) ** 2) / kr ** 2)), 0);
  return Math.max(cliff, (hills + knoll) * trailGap(x, z));
}
export function groundY(x, z) {
  const e = edgeOf(x, z);
  if (e < 0) return WATER_Y - 0.6 * Math.min(1, -e / 1.2);
  return WATER_Y * (1 - ramp(0, 1.4, e)) + hillOf(x, z) * ramp(0.4, z < -34 ? 2.5 : 9, e);
}

export const BRIDGE = { ...on(-14.5, 35.5), len: 8.5 };
export const SIGN = { x: -1, z: 24 };
export const VIEW = on(-14, -20), REST = on(5, -22.4), ROCK = { x: REST.x + 0.25, z: REST.z + 1.15, h: 0.46 };      // 폭포가 처음 보이는 자리, 앉는 자리, 앉는 바위
const stop = (p, o) => ({ x: p.x, z: p.z, ...o }), LAST = on(3.6, 4);
// 이야기 다섯. geo: 땅·물의 특성을 알려 주는 글
export const STOPS = [
  stop({ x: TRAIL[0][0], z: TRAIL[0][1] }, { text: '백암산 서남쪽 기슭입니다. 폭포는 아직 보이지 않습니다. 숲이 감춰 두었거든요.' }),
  stop(on(-47, 32), { text: '귀를 기울이면 물소리가 먼저 옵니다. 소리가 커지는 쪽이 가는 길입니다.' }),
  stop(on(-37, -1.6), { text: '길가에 산나물과 야생화가 자랍니다. 찾는 사람이 드물어 숲이 제 모습을 지켰습니다.' }),
  stop(VIEW, { geo: true, text: '50미터 남짓한 낭떠러지에서 물이 한 번에 떨어집니다. 산이 뚝 끊긴 자리에서는 물도 뛰어내립니다.' }),
  stop(LAST, { text: '등 뒤로 물소리가 작아집니다. 요란하던 물도 금세 잔잔해져 홍천강을 찾아갑니다.' }),
];
export const ITEMS = [
  { name: '산새 소리', emoji: '🐦', ...beside(on(-25, 10), 1.2) },
  { name: '산나물 잎', emoji: '🌿', ...beside(on(-50, -5), -1.2) },
  { name: '물안개', emoji: '💧', ...beside(on(-9, -20.5), -0.9) },
];
// 간판 앞 2초, 폭포가 처음 보이는 자리 7.4초(화면이 옮겨 간 뒤 5초 동안 본다)
const SIGN_AT = 1.5, VIEW_SEC = 7.4, PAUSES = [{ s: SIGN_AT, sec: 2 }, { s: VIEW.s, sec: VIEW_SEC }];

// ---- 폭포 앞에서 눈 감고 듣기. act 는 1에서 시작하는 초. 음악(garyeong.mp3)이 2분 9초에 고요해졌다가 2분 10초에 터질 때 눈을 뜨도록 길이를 맞췄다 ----
export const SHUT = 2.5, OPEN = 8.5, LOOK_TO = 17.3, SIT = 18.2, WAIT = 5;      // 다 감은 때, 뜨기 시작하는 때(6초 동안 깜깜), 다 올려다본 때, 다시 걷기까지, 버튼을 기다리는 시간
// 눈을 감은 정도 0~1
export const shutOf = (t) => (t === null ? 0 : ramp(1, SHUT, t) * (1 - ramp(OPEN, OPEN + 1.5, t)));
// 눈을 뜨면 물가에서 폭포 꼭대기까지 올려다본다. 화면은 깜깜할 때 물가로 옮겨 둔다
export const lookUp = (t) => (t === null ? { k: 0, pitch: 0 } : { k: ramp(SHUT, SHUT + 1, t) * (1 - ramp(LOOK_TO, LOOK_TO + 1.8, t)), pitch: 0.08 + 0.87 * ramp(OPEN + 1.3, LOOK_TO - 1.2, t) });
export const LOOK_EYE = { x: 2.2, y: 0.3, z: -24.2 };
// 숲이 열리며 폭포가 처음 보이는 장면: 서 있는 t초 동안 사람 뒤에서 낮게 올려다본다
export const viewShot = (t) => ramp(0, 1.2, t) * (1 - ramp(VIEW_SEC - 1.2, VIEW_SEC, t));
const VIEW_YAW = Math.atan2(FALLS.x - VIEW.x, FALLS.z - VIEW.z);
export const VIEW_EYE = { x: VIEW.x - Math.sin(VIEW_YAW - 0.12) * 5.2, y: 1.5, z: VIEW.z - Math.cos(VIEW_YAW - 0.12) * 5.2, yaw: VIEW_YAW, pitch: 0.42, fov: 74 };

function viewYaw(s, act, resting) {
  const { x, z } = pointAt(LOOP, s), to = (o) => Math.atan2(o.x - x, o.z - z);
  if (s <= SIGN_AT) return to(SIGN);
  if (resting) return to(FALLS) + 0.2;
  if (s > VIEW.s - 4 && s < REST.s) return to(FALLS);
  return to(pointAt(LOOP, s + 9 > REST.s && s < REST.s ? REST.s : s + 9));
}
// 물소리: 길을 따라갈수록 커져서 폭포 앞에서 가장 크고, 돌아오며 작아진다. 개울가에서는 개울 소리. x, z: 소리가 나는 쪽
export function waterAt(x, z) {
  const { s } = nearestOn(LOOP, x, z), v = s < REST.s ? 0.1 + 0.9 * (s / REST.s) ** 2 : Math.max(0.1, 1 - (s - REST.s) / 50), w = 0.22 * Math.min(1, Math.max(0, (12 - edgeOf(x, z)) / 10));
  if (v >= w) return { v, x: FALLS.x, z: FALLS.z };
  const p = pointAt(STREAM, nearestOn(STREAM, x, z).s); return { v: w, x: p.x, z: p.z };
}

// 걷는 동안 카메라가 지나는 자리(사람 뒤 6.4)와 가까운지. 여기에 나무가 있으면 화면이 막힌다
const CAMERA = Array.from({ length: 170 }, (_, i) => { const s = i * 1.5, p = pointAt(LOOP, s), a = viewYaw(s, null, false); return [p.x - Math.sin(a) * 6.4, p.z - Math.cos(a) * 6.4]; });
export const nearCamera = (x, z) => Math.min(...CAMERA.map(([a, b]) => Math.hypot(x - a, z - b)));
// 나무: 길가까지 빽빽한 숲. 폭포 앞만 비어 있다. 늘 같은 자리
export const TREES = (() => {
  let s = 29; const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, out = [];
  for (let n = 0; n < 9000 && out.length < 300; n++) {
    const a = rand() * 6.2832, r = 66 * Math.sqrt(rand()), x = Math.sin(a) * r - 18, z = Math.cos(a) * r + 2, k = 0.85 + rand() * 0.55, c = Math.hypot(x - CLIFF.x, z - CLIFF.z);
    if (c < CLIFF.r + 1.5 && z < -8 || Math.abs(x) < 5 && z < -30) continue;                      // 폭포 앞 빈터와 물길
    if (cliffTop(Math.atan2(x - CLIFF.x, CLIFF.z - z)) > 3 && c < CLIFF.r + 6) continue;          // 절벽 면
    if (nearestOn(LOOP, x, z).d < 2.7 || nearCamera(x, z) < 2.7 || edgeOf(x, z) < 1.6 || Math.hypot(x - SIGN.x, z - SIGN.z) < 7) continue;
    if (out.some((t) => Math.hypot(x - t.x, z - t.z) < 3.4)) continue;
    out.push({ x, z, k, pine: rand() < 0.6 });
  }
  return out;
})();
// 저절로 걷는 한 바퀴. act = 눈을 감기 시작한 뒤 지난 시간
// 명소만 보기: 간판 → 폭포가 보이는 자리 → 눈 감고 듣기. 사이의 길 [떠나는 s, 닿는 s] 은 안개로 덮고 건너뛴다. 닿자마자 볼거리를 바라보는 자리에 내린다
export const CUTS = [[14, VIEW.s - 3.9], [REST.s + 2, lengthOf(LOOP) - 11]];
export const createWalk = (items, short) => makeWalk({
  loop: LOOP, stops: STOPS, items: ITEMS, pauses: PAUSES, restAt: REST.s, wait: WAIT, sit: SIT, view: viewYaw, after: (t, dt) => t + dt, ...(short && { cuts: CUTS }),
}, items);
