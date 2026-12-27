// 🔔 홍천 9경 · 공작산 수타사: 계곡과 절 마당의 모양·산책로·이야기·조각 자리. THREE·화면을 쓰지 않는다 (시험: node tools/test-sutasa.mjs)
// 길과 건물 배치는 게임을 위해 지어낸 것이고 실제 절·탐방로가 아니다. 좌표는 ST 를 가운데로 한 값, 물은 북서쪽에서 내려와 남쪽으로 흐른다
import { smooth, nearestOn, pointAt, lengthOf, makeWalk } from './nine-walk.js';

export const ST = { x: 5000, z: 0 };
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- 물: 암반 사이로 흐르다 다리 아래에서 넓고 깊은 소가 된다. 생태숲에는 연못 ----
export const WATER_Y = -1.7, POOL = { x: -36, z: -13, r: 5.2 }, POND = { x: 27, z: 1, r: 5.5 };
export const STREAM = smooth([[-80, -128], [-62, -84], [-48, -56], [-42, -40], [-39, -27], [-36, -13], [-34, 0], [-29, 14], [-21, 28], [-15, 44], [-13, 66], [-20, 92], [-16, 130]]);
export const HALF = 2.1;
export const edgeOf = (x, z) => Math.min(nearestOn(STREAM, x, z).d - HALF, Math.hypot(x - POOL.x, z - POOL.z) - POOL.r);      // 물가에서 떨어진 거리(물속은 음수)

// 산책로: 남쪽 입구 → 노송 길 → 출렁다리 → 건너편 숲 → 돌다리 → 서쪽 문 → 절 마당의 종각 → 남동쪽 문 → 연못 옆 생태숲 → 입구
export const TRAIL = smooth([
  [9.5, 26], [2, 33], [-6.5, 28], [-9.5, 19], [-4, 11], [-3, 2], [-11, -4], [-21, -7], [-28, -11.5], [-36, -13], [-44, -14.5], [-51, -13], [-56.1, -17.5], [-57.1, -25.5], [-53.6, -33.3], [-49.5, -38], [-42, -40], [-33, -41],
  [-24, -37], [-16, -32], [-7, -29.5], [3, -28], [9.6, -21], [14.2, -13], [16.6, -4], [16.6, 5], [14.6, 14], [12.6, 20],
], true);
const LOOP = [...TRAIL, TRAIL[0]], on = (x, z) => { const { s } = nearestOn(LOOP, x, z); return { s, ...pointAt(LOOP, s) }; };
const beside = (p, out) => ({ x: p.x + Math.cos(p.yaw) * out, z: p.z - Math.sin(p.yaw) * out });       // 걷는 쪽의 왼쪽으로 out 만큼
export const trailD = (x, z) => nearestOn(LOOP, x, z).d;

// ---- 절: 담장 안 마당과 건물. w 가로, d 세로, h 기둥 높이, yaw 앞쪽 ----
export const YARD = { x0: -17, x1: 17, z0: -49, z1: -17 };
export const HALL = { x: -3, z: -42, w: 13, d: 7.5, h: 3.4, roof: 3.6, yaw: 0 }, SIDE = { x: -7, z: -21.5, w: 11, d: 4.2, h: 2.4, roof: 2.2, yaw: Math.PI }, LODGE = { x: 13, z: -40, w: 8, d: 4, h: 2.3, roof: 2, yaw: -Math.PI / 2 };
export const BELL = { x: 6.4, z: -33, w: 4.6, d: 4.6, h: 3, roof: 2.4, yaw: 0 };
export const HOUSES = [HALL, SIDE, LODGE, BELL];
const inYard = (x, z, m = 0) => x > YARD.x0 - m && x < YARD.x1 + m && z > YARD.z0 - m && z < YARD.z1 + m;

// 산: 절 뒤로 공작이 날개를 편 듯 가운데가 솟고 양옆으로 봉우리가 이어진다
export function hillOf(x, z) {
  const dx = x + 14, dz = z + 4, r = Math.hypot(dx, dz), a = Math.atan2(dx, -dz);
  const wing = 24 + 13 * Math.exp(-((a / 0.4) ** 2)) + 5 * Math.cos(a * 6) * Math.exp(-((a / 1.7) ** 2)) + 3 * Math.sin(a * 5 + 1);
  return ramp(56, 108, r) * wing * ramp(3, 14, trailD(x, z));
}
export function groundY(x, z) {
  const e = edgeOf(x, z);
  if (e < 0) return WATER_Y - 0.7 * Math.min(1, -e / 1.4);
  return WATER_Y * (1 - ramp(0, 2.8, e)) + hillOf(x, z) * ramp(3, 20, e);
}

export const SWING = { ...on(-36, -13), len: 17 }, STONE = { ...on(-42, -40), len: 9.5 };      // 출렁다리, 돌다리
const along = (B, x, z) => { const dx = x - B.x, dz = z - B.z; return [dx * Math.sin(B.yaw) + dz * Math.cos(B.yaw), Math.abs(dx * Math.cos(B.yaw) - dz * Math.sin(B.yaw))]; };
export const sagOf = (v) => 0.16 - 0.42 * Math.max(0, 1 - (2 * v / SWING.len) ** 2);      // 출렁다리 바닥: 가운데가 처진다
export function liftAt(x, z) {
  const [v, w] = along(SWING, x, z), [q, p] = along(STONE, x, z);
  if (w < 2.5 && Math.abs(v) < SWING.len / 2) return sagOf(v);
  return p < 2.5 ? 0.16 * Math.min(1, Math.max(0, (STONE.len / 2 + 0.3 - Math.abs(q)) / 0.5)) : 0;
}
export const SIGN = { x: -1, z: 21 };
export const REST = on(3, -28);                     // 종을 치는 자리
const stop = (p, o) => ({ x: p.x, z: p.z, ...o }), LAST = on(18.5, 1);
// 이야기 다섯. geo: 땅·물의 특성을 알려 주는 글
export const STOPS = [
  stop({ x: TRAIL[0][0], z: TRAIL[0][1] }, { text: '산세가 날개를 편 공작 같다고 공작산입니다. 그 끝자락에 천년 고찰이 앉아 있습니다.' }),
  stop(on(-3, 3), { text: '신라 때 세워졌다고 전하는 절입니다. 옛 이름에는 물 수(水) 자가 들어 있었습니다. 참 오래 물소리를 들어 왔습니다.' }),
  stop(on(-30, -12), { geo: true, text: '계곡에 넓은 암반이 깔려 있고, 움푹한 곳마다 물이 고여 큼직한 소가 되었습니다. 이런 계곡이 12킬로미터쯤 이어집니다.' }),
  stop(on(1, -28.4), { text: '이 절에는 1670년에 만든 종이 전해 옵니다. 게임 속 종을 한 번 울리고, 소리가 사라질 때까지 들어 보세요.' }),
  stop(LAST, { text: '생태숲에는 이 산과 고장의 나무와 풀을 심어 가꾸었습니다. 돌아가는 길은 그 그늘로 이어집니다.' }),
];
export const ITEMS = [
  { name: '노송 솔방울', emoji: '🌰', ...beside(on(-9.5, 22), 1.2) },
  { name: '공작 깃털 무늬 잎', emoji: '🍃', ...beside(on(-59, -24), 1.2) },
  { name: '종소리', emoji: '🔔', ...beside(on(-11, -30.5), 1.2) },
];
// 간판 앞 2초, 출렁다리 가운데 7초(화면이 옮겨 간 뒤 5초 동안 본다)
const SIGN_AT = 1.5, SWING_SEC = 7, PAUSES = [{ s: SIGN_AT, sec: 2 }, { s: SWING.s, sec: SWING_SEC }];

// ---- 종 치기. act 는 1에서 시작하는 초. 음악(sutasa.mp3)이 1분 57초~2분 10초에 침묵할 때 종이 울리고, 다시 펼쳐질 때 떠오르도록 길이를 맞췄다 ----
export const STRIKE = 1.9, RISE = 11.4, UP = 14.2, DOWN = 22.2, SIT = 23, WAIT = 5;      // 종이 울리는 때, 떠오르기 시작, 다 떠오른 때, 내려오기 시작, 다시 걷기까지, 버튼을 기다리는 시간
// 실제 수타사 사진: 게임 속 절을 다 떠오른 채 5초 본 뒤에 나오고, 다시 걷기 시작하고 4초쯤 뒤에 사라진다
export const photoOn = (t) => t !== null && t >= UP + 5.2 && t < SIT + 5.5;
export const riseOf = (t) => (t === null ? 0 : ramp(RISE, UP, t) * (1 - ramp(DOWN, DOWN + 1.8, t)));
export const hushOf = (t) => (t === null ? 0 : ramp(1, STRIKE, t) * (1 - ramp(RISE - 0.6, RISE + 0.6, t)));      // 음악이 잦아드는 정도
// 빛의 고리가 종에서 퍼져 나간 거리
export const ringOf = (t) => (t === null || t < STRIKE ? 0 : 2 + 5.2 * (t - STRIKE) ** 0.98);
// 지붕 위로 떠오른 눈: 절에서 시작해 천천히 물러나며 옆 계곡과 뒷산까지 한눈에 내려다본다
export function riseEye(t) {
  const p = Math.min(1, Math.max(0, (t - RISE) / (DOWN + 1.8 - RISE)));
  return { x: 13 - 8 * p, y: 13 + 17 * p, z: 1 + 13 * p, yaw: Math.PI + 0.3 + 0.16 * p, pitch: -0.3 - 0.1 * p, fov: 64 };
}
// 출렁다리 가운데: 서 있는 t초 동안 어깨 위에서 아래의 소를 내려다본다
export const swingShot = (t) => ramp(0, 1, t) * (1 - ramp(SWING_SEC - 1, SWING_SEC, t));
const DOWNSTREAM = Math.atan2(-34 - SWING.x, 0 - SWING.z);
export const SWING_EYE = { x: SWING.x - Math.sin(DOWNSTREAM) * 3.4, y: 4, z: SWING.z - Math.cos(DOWNSTREAM) * 3.4, yaw: DOWNSTREAM, pitch: -0.5, fov: 66 };

function viewYaw(s, act, resting) {
  const { x, z } = pointAt(LOOP, s), to = (o) => Math.atan2(o.x - x, o.z - z);
  if (s <= SIGN_AT) return to(SIGN);
  if (resting) return to(BELL) + 0.2;
  if (Math.abs(s - SWING.s) < 0.01) return to(pointAt(LOOP, s + 9)) + 0.5;
  return to(pointAt(LOOP, s < REST.s ? Math.min(REST.s + 1, s + 9) : s + 9));
}
// 물소리: 계곡 가까이에서 크고 절 마당에서는 거의 들리지 않는다. x, z: 소리가 나는 쪽
export function waterAt(x, z) {
  const p = pointAt(STREAM, nearestOn(STREAM, x, z).s); return { v: 0.08 + 0.62 * Math.min(1, Math.max(0, (24 - edgeOf(x, z)) / 22)) ** 1.5, x: p.x, z: p.z };
}

// 걷는 동안 카메라가 지나는 자리(사람 뒤 6.4)와 가까운지. 여기에 나무가 있으면 화면이 막힌다
const CAMERA = Array.from({ length: 172 }, (_, i) => { const s = i * 1.5, p = pointAt(LOOP, s), a = viewYaw(s, null, false); return [p.x - Math.sin(a) * 6.4, p.z - Math.cos(a) * 6.4]; });
export const nearCamera = (x, z) => Math.min(...CAMERA.map(([a, b]) => Math.hypot(x - a, z - b)));
export const CAMERA_LINE = CAMERA;
// 나무: 길가의 노송과 둘레의 숲. 절 마당과 종 위 하늘은 비운다. 늘 같은 자리
export const TREES = (() => {
  let s = 37; const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, out = [];
  for (let n = 0; n < 9000 && out.length < 290; n++) {
    const a = rand() * 6.2832, r = 84 * Math.sqrt(rand()), x = Math.sin(a) * r - 14, z = Math.cos(a) * r - 6, k = 0.8 + rand() * 0.5;
    if (inYard(x, z, 3.5) || nearestOn(LOOP, x, z).d < 2.8 || nearCamera(x, z) < 2.8 || edgeOf(x, z) < 3 || Math.hypot(x - SIGN.x, z - SIGN.z) < 7 || Math.hypot(x - POND.x, z - POND.z) < POND.r + 2.5) continue;
    if (Math.hypot(x - 1, z + 8) < 12 && rand() < 0.85) continue;                  // 노송 길에서 절 지붕이 보이게 드문드문
    if (out.some((t) => Math.hypot(x - t.x, z - t.z) < 3.8)) continue;
    out.push({ x, z, k, pine: rand() < 0.6 });
  }
  return out;
})();
// 저절로 걷는 한 바퀴. act = 종을 치기 시작한 뒤 지난 시간
// 명소만 보기: 간판 → 흔들다리 → 종 울리기. 클립 사진이 사라진 뒤에 떠난다. 사이의 길 [떠나는 s, 닿는 s] 은 안개로 덮고 건너뛴다
export const CUTS = [[14, SWING.s - 7], [SWING.s + 2, REST.s - 7], [REST.s + 11, lengthOf(LOOP) - 11]];
export const createWalk = (items, short) => makeWalk({
  loop: LOOP, stops: STOPS, items: ITEMS, pauses: PAUSES, restAt: REST.s, wait: WAIT, sit: SIT, view: viewYaw, after: (t, dt) => t + dt, ...(short && { cuts: CUTS }),
}, items);
