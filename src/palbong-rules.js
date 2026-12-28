// 🌄 홍천 9경 · 팔봉산: 새벽 강가의 모양·산책로·이야기·조각 자리. THREE·화면을 쓰지 않는다 (시험: node tools/test-palbong.mjs)
// 길과 봉우리 배치는 게임을 위해 지어낸 것이고 실제 등산로가 아니다. 좌표는 PB 를 가운데로 한 값, 북쪽(-z)에 여덟 봉우리가 서고 강이 그 앞을 감싸 돈다
import { smooth, nearestOn, pointAt, lengthOf, makeWalk } from './nine-walk.js';

export const PB = { x: 6600, z: 0 };
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// 산책로: 남쪽 강가 입구 → 서쪽 나무다리 → 해산굴 → 산허리 오르막 → 3봉 전망 → 동쪽 나무다리 → 모래밭 → 거울 강 → 입구
export const TRAIL = smooth([
  [-3, 25.5], [-9.5, 25], [-16, 22], [-20.5, 16.5], [-22, 10], [-22.5, 3], [-23.5, -4], [-24, -9], [-24, -15], [-23, -19], [-17.5, -20.6], [-10, -19.6], [-3, -17.4],
  [3, -14.2], [7.6, -10], [9.6, -5], [10, 1], [9.5, 7], [5, 11.5], [-1, 12.5], [-6.5, 13], [-7.5, 16.5], [-2, 18.8], [4.5, 18.6], [7.5, 22], [3.5, 25.8],
], true);
const LOOP = [...TRAIL, TRAIL[0]], on = (x, z) => { const { s } = nearestOn(LOOP, x, z); return { s, ...pointAt(LOOP, s) }; };
const beside = (p, out) => ({ x: p.x + Math.cos(p.yaw) * out, z: p.z - Math.sin(p.yaw) * out });       // 걷는 쪽의 왼쪽으로 out 만큼
export const trailD = (x, z) => nearestOn(LOOP, x, z).d;
export const SHORE = on(-22, 8.5), CAVE = on(-24, -12.5), VIEW = on(1, -15.5), REST = on(5.3, 11.3), MIRROR = on(-5.5, 12.9);      // 능선을 세는 자리, 해산굴 안, 3봉 전망, 모래밭, 거울 강

// ---- 강과 땅 ----
export const WATER_Y = 0;
export const RIVER = smooth([[-128, -150], [-84, -104], [-58, -62], [-44, -26], [-24, -2], [0, 0.5], [20, -1], [42, -20], [60, -52], [88, -92], [130, -130]]);
export const halfOf = (x) => 5 + 4 * ramp(26, 60, Math.abs(x));
export const edgeOf = (x, z) => nearestOn(RIVER, x, z).d - halfOf(x);                // 물가에서 떨어진 거리(물속은 음수)
export const PEAKS = [[17, 0], [25, -3], [22, 1], [20.5, -2], [21, 2], [18, -1], [16.5, 1], [14.5, -2]].map(([h, dz], i) => ({ x: -28 + 8 * i, z: -60 + dz, r: 3.9, top: 5 + h }));      // 서쪽부터 1봉. 2봉이 가장 높다
export function hillOf(x, z) {
  const inside = z < 0 ? 1 - ramp(24, 46, Math.abs(x) + Math.min(0, (z + 20) * 0.35)) : 0, north = 4 * ramp(-9, -29, z) + 3 * ramp(-34, -56, z) - 5 * ramp(-66, -90, z);
  return 1 + north * inside + 7 * ramp(34, 78, z) + 9 * ramp(62, 120, Math.abs(x)) * ramp(-40, 10, z);
}
export function groundY(x, z) { const e = edgeOf(x, z), h = hillOf(x, z); return e < 0 ? WATER_Y - 0.5 * Math.min(1, -e) : WATER_Y + (h - WATER_Y) * ramp(-0.6, 3.4, e); }
export const DECK = 0.95;                            // 다리 높이
export const liftAt = (x, z) => (edgeOf(x, z) < 3.4 ? Math.max(DECK, groundY(x, z)) : groundY(x, z));

// 땅을 물가 선에서 잘라 낸다(품질 보통·높음). 세모 { pos, col } 와 꼭짓점마다의 물가까지 거리 far → 거리가 min 이상인 쪽만 남긴 세모
export function cutShore(pos, col, far, min = 0.12) {
  const P = [], C = [], E = [];
  for (let t = 0; t < far.length; t += 3) {
    const poly = [], at = (i) => ({ p: [0, 1, 2].map((k) => pos[(t + i) * 3 + k]), c: [0, 1, 2].map((k) => col[(t + i) * 3 + k]), e: far[t + i] });
    for (let i = 0; i < 3; i++) {
      const a = at(i), b = at((i + 1) % 3); if (a.e >= min) poly.push(a); if (a.e >= min === b.e >= min) continue;
      const q = (min - a.e) / (b.e - a.e), p = a.p.map((v, k) => v + (b.p[k] - v) * q); p[1] = WATER_Y + 0.035; poly.push({ p, c: a.c, e: min });
    }
    for (let i = 2; i < poly.length; i++) for (const o of [poly[0], poly[i - 1], poly[i]]) { P.push(...o.p); C.push(...o.c); E.push(o.e); }
  }
  return { pos: P, col: C, far: E };      // 자른 끝은 물 높이에 맞닿는다: 떠 있으면 낮은 눈높이에서 땅 밑이 보인다
}

export const SIGN = { x: -11, z: 19.5 };
export const TUNNEL = { x: -23.9, from: -8.2, to: -18, half: 2.6, high: 4.7 };      // 해산굴: 남쪽 어귀에서 북쪽 어귀까지 곧은 바위굴. 나가는 쪽으로 갈수록 좁아진다
export const squeeze = (z) => 1 - 0.36 * Math.min(1, Math.max(0, (TUNNEL.from - z) / (TUNNEL.from - TUNNEL.to)));

const stop = (p, o) => ({ x: p.x, z: p.z, ...o });
// 이야기 여섯. geo: 땅·물의 특성을 알려 주는 글
export const STOPS = [
  stop({ x: TRAIL[0][0], z: TRAIL[0][1] }, { text: '홍천강이 넓어졌습니다. 미약골의 샘물이 여러 물줄기를 만나 여기까지 왔습니다.' }),
  stop(SHORE, { text: '해발 328미터, 나지막한 산에 바위 봉우리가 여덟 개 이어집니다. 하나씩 세어 보세요.' }),
  stop(CAVE, { text: '좁은 바위굴, 해산굴입니다. 힘들게 빠져나온 만큼 하늘이 넓어 보입니다.' }),
  stop(VIEW, { geo: true, text: '강이 산허리를 감싸고 흐릅니다. 단단한 바위는 남고, 물은 그 곁을 돌아갑니다.' }),
  stop(REST, { text: '모래밭은 강이 오래 돌을 나르며 만든 자리입니다. 여기 앉아 아침을 기다려 보세요.' }),
  stop(MIRROR, { text: '작은 샘에서 시작한 길이 넓은 강이 되었습니다. 여기까지 걸어오신 걸음도 그렇습니다.' }),
];
export const ITEMS = [
  { name: '바위솔', emoji: '🌱', ...beside(on(-16, -20.6), 1.2) },
  { name: '강 모래', emoji: '⏳', ...beside(on(8, 9.5), -1.2) },
  { name: '조개껍데기 모양 돌', emoji: '🐚', ...beside(on(4.5, 18.6), 1.2) },
];

// ---- 멈추는 자리와 특별한 화면. 앞뒤 1.4~1.8초는 화면이 옮겨 가고, 그 사이 5초 넘게 다 드러난 모습을 본다 ----
const SIGN_AT = 1.5;
export const SHORE_SEC = 8.2, CAVE_SEC = 11.8, VIEW_SEC = 8.6, MIRROR_SEC = 9.2;
export const OUTSIDE = 5;                            // 굴을 빠져나와 하늘이 열리는 때. 음악이 처음 커지는 42초에 맞춘다
const PAUSES = [{ s: SIGN_AT, sec: 2 }, { s: SHORE.s, sec: SHORE_SEC }, { s: CAVE.s, sec: CAVE_SEC }, { s: VIEW.s, sec: VIEW_SEC }, { s: MIRROR.s, sec: MIRROR_SEC }];
const inOut = (t, sec, a, b) => ramp(0, a, t) * (1 - ramp(sec - b, sec, t)), toward = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), MID = { x: 0, z: -60 };
// row: 여덟 봉우리가 다 들어와야 하는 화면. 화면 너비에 맞춰 넓게 잡는다 (palbong.js). wide: 가로로 눕힌 화면에서 쓰는 값(글이 물에 비친 모습을 가리지 않게)
const face = (x, y, z, pitch) => ({ x, y, z, yaw: toward({ x, z }, MID), pitch, fov: 72, row: true });
export const SHORE_EYE = face(-12, 3.4, 11, 0.1), REST_EYE = face(4.4, 3.6, 16.8, 0.1), MIRROR_EYE = { ...face(-3, 1.25, 7.2, 0.03), wide: { fov: 70, pitch: -0.15 } }, VIEW_EYE = { x: VIEW.x + 3, y: groundY(VIEW.x, VIEW.z) + 21, z: VIEW.z + 2, yaw: toward(VIEW, { x: -42, z: -30 }), pitch: -0.4, fov: 72 };
export function caveEye(t) {      // 어두운 굴속을 더듬어 나가 하늘을 올려다본다
  const k = ramp(1.4, OUTSIDE, t), z = -13.1 - 7.5 * k; return { x: TUNNEL.x, y: liftAt(TUNNEL.x, z) + 1.5, z, yaw: Math.PI - 0.42 * ramp(3.2, OUTSIDE + 0.4, t), pitch: 0.02 + 0.3 * ramp(3.2, OUTSIDE + 0.4, t), fov: 62 + 10 * k };
}
export const SHOTS = {
  1: (t) => ({ k: inOut(t, SHORE_SEC, 1.6, 1.4), eye: SHORE_EYE, talk: true }),
  2: (t) => ({ k: inOut(t, CAVE_SEC, 1.4, 1.4), eye: caveEye(t), talk: true }),
  3: (t) => ({ k: inOut(t, VIEW_SEC, 1.8, 1.4), eye: { ...VIEW_EYE, yaw: VIEW_EYE.yaw + 0.12 - 0.24 * ramp(1, 8, t) }, talk: true }),
  4: (t) => ({ k: inOut(t, MIRROR_SEC, 1.6, 1.4), eye: MIRROR_EYE, talk: true }),
};
// 여덟 봉우리 깨우기. act 는 1에서 시작하는 초. 음악(palbong.mp3)이 비는 1분 40초부터 불이 하나씩 켜지고, 활짝 트이는 2분 6초에 해가 다 뜬다
export const IN = 4, LIGHT = 4.6, EACH = 1.6, DAWN = 17, RISEN = 27, OUT = 37.4, SIT = 38.4, WAIT = 5;      // 화면이 다 옮겨 간 때, 첫 불, 불 사이, 밝아 오기 시작, 해가 다 뜬 때, 화면이 돌아가기 시작
export const lookOf = (t) => (t === null ? 0 : ramp(1, IN, t) * (1 - ramp(OUT, OUT + 1.8, t)));
export const lampsBy = (t) => (t === null ? 0 : Math.min(8, Math.max(0, Math.floor((t - LIGHT) / EACH + 1e-6) + 1)));      // 저절로 켜진 불의 수
export const dayOf = (t) => (t === null ? 0 : ramp(DAWN, RISEN, t));            // 0 푸른 새벽 ~ 1 아침
export const NOTES = [349.23, 392, 440, 523.25, 587.33, 698.46, 783.99, 880];      // 봉우리마다 한 음: 파 솔 라 도 레 파 솔 라. 곡이 바장조라 어느 순서로 눌러도 어울린다
export const photoOn = (t) => t !== null && t >= RISEN + 5.2 && t < SIT + 4.5;      // 실제 사진: 해가 다 뜬 모습을 5초 본 뒤 나오고, 다시 걷고 4초쯤 뒤 사라진다
export const SUN_AZ = 0.075;
// 누른 자리에서 가장 가까운 봉우리. at(i) → 화면에 보이는 봉우리 가운데 [x, y], reach: 이만큼 안이면 누른 것으로 친다
export function peakAt(at, x, y, reach) { let best = -1, d = reach; for (let i = 0; i < 8; i++) { const [px, py] = at(i), n = Math.hypot(px - x, (py - y) * 0.5); if (n < d) { d = n; best = i; } } return best; }

function viewYaw(s, act, resting) {
  const { x, z } = pointAt(LOOP, s), p = { x, z };
  if (s <= SIGN_AT) return toward(p, SIGN);
  if (resting) return Math.PI;
  if (Math.abs(s - SHORE.s) < 3) return SHORE_EYE.yaw;
  if (z < TUNNEL.from + 7 && z > TUNNEL.to - 4 && x < -18) return Math.PI;      // 굴 안에서는 곧장 앞을
  return toward(p, pointAt(LOOP, s < REST.s ? Math.min(REST.s + 1, s + 8) : s + 8));
}
// 물소리: 강가에서 잔잔하고 다리 위에서 가장 크다. 굴속과 산허리에서는 멀어진다
export function waterAt(x, z) { const { s } = nearestOn(RIVER, x, z), p = pointAt(RIVER, s); return { v: 0.5 * Math.max(0, 1 - Math.max(0, edgeOf(x, z)) / 15) ** 1.5, x: p.x, z: p.z }; }

const CAMERA = Array.from({ length: 106 }, (_, i) => { const s = i * 1.5, p = pointAt(LOOP, s), a = viewYaw(s, null, false); return [p.x - Math.sin(a) * 6.4, p.z - Math.cos(a) * 6.4]; });
export const nearCamera = (x, z) => Math.min(...CAMERA.map(([a, b]) => Math.hypot(x - a, z - b)));
// 봉우리를 보는 눈앞에는 키 큰 나무를 두지 않는다. top: 나무 꼭대기 높이
export const clearOf = (x, z, top) => Math.hypot(x - TUNNEL.x, z - (TUNNEL.from + TUNNEL.to) / 2) > 11 && PEAKS.every((p) => Math.hypot(x - p.x, z - p.z) > p.r + 0.6)
  && [SHORE_EYE, REST_EYE, MIRROR_EYE].every((e) => { const d = Math.hypot(x - e.x, z - e.z), a = Math.atan2(x - e.x, z - e.z) - e.yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 0.8 || top < e.y + 0.1 * d; })
  && (Math.hypot(x - VIEW_EYE.x, z - VIEW_EYE.z) > 12 || top < 6) && (Math.hypot(x - TUNNEL.x, z + 34) > 16 || top < 8);
export const TREES = (() => {
  let s = 37; const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, out = [];
  for (let n = 0; n < 9000 && out.length < 260; n++) {
    const a = rand() * 6.2832, r = 100 * Math.sqrt(rand()), x = Math.sin(a) * r, z = Math.cos(a) * r - 12, k = 0.7 + rand() * 0.45, pine = rand() < 0.35;
    if (nearestOn(LOOP, x, z).d < 2.7 || nearCamera(x, z) < 2.8 || edgeOf(x, z) < 2.4 || Math.hypot(x - SIGN.x, z - SIGN.z) < 5 || !clearOf(x, z, groundY(x, z) + 7.6 * k)) continue;
    if (out.some((t) => Math.hypot(x - t.x, z - t.z) < 3.6)) continue;
    out.push({ x, z, k, pine });
  }
  return out;
})();
// 저절로 걷는 한 바퀴. act = 봉우리를 깨우기 시작한 뒤 지난 시간
// 명소만 보기: 간판 → 봉우리 깨우기와 해돋이 → 거울 강. 사이의 길 [떠나는 s, 닿는 s] 은 안개로 덮고 건너뛴다
export const CUTS = [[14, REST.s - 7], [MIRROR.s + 2, lengthOf(LOOP) - 11]];
export const createWalk = (items, short) => makeWalk({
  loop: LOOP, stops: STOPS, items: ITEMS, pauses: PAUSES, restAt: REST.s, wait: WAIT, sit: SIT, view: viewYaw, after: (t, dt) => t + dt, ...(short && { cuts: CUTS }),
}, items);
