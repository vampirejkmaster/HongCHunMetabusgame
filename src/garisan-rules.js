// 🌸 홍천 9경 · 가리산: 봄 산의 모양·산책로·이야기·조각 자리. THREE·화면을 쓰지 않는다 (시험: node tools/test-garisan.mjs)
// 길과 봉우리 배치는 게임을 위해 지어낸 것이고 실제 등산로가 아니다. 좌표는 GA 를 가운데로 한 값, 북쪽(-z)으로 오를수록 높고 정상 너머는 소양호까지 떨어진다
import { smooth, nearestOn, pointAt, makeWalk } from './nine-walk.js';

export const GA = { x: 5800, z: 0 };
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const bell = (d, r) => Math.exp(-((d / r) ** 2));

// 산책로: 남쪽 입구 → 진달래 오르막 → 서쪽 바위 전망 자리 → 석간수 → 북쪽 정상 → 동쪽 내리막 → 용소폭포 → 입구
export const TRAIL = smooth([
  [8, 29.5], [1.5, 34.5], [-7.5, 35.2], [-15, 31.5], [-16.5, 24.5], [-12.5, 18], [-17, 11.5], [-26, 12], [-32, 7], [-31.3, 0], [-30.5, -7], [-33, -14], [-31, -22], [-24.5, -28], [-16, -31], [-8, -33.5],
  [0.5, -34], [8, -30], [12.5, -22], [14.5, -13], [16.5, -4], [16.5, 5], [15, 13], [13, 21],
], true);
const LOOP = [...TRAIL, TRAIL[0]], on = (x, z) => { const { s } = nearestOn(LOOP, x, z); return { s, ...pointAt(LOOP, s) }; };
const beside = (p, out) => ({ x: p.x + Math.cos(p.yaw) * out, z: p.z - Math.sin(p.yaw) * out });       // 걷는 쪽의 왼쪽으로 out 만큼
export const trailD = (x, z) => nearestOn(LOOP, x, z).d;

export const VIEW = on(-30.7, -5), WELL = on(-12.5, -32), REST = on(0, -34), FOOT = on(15.2, 12.5);      // 바위 봉우리를 보는 자리, 석간수 앞, 정상, 폭포 앞
// 세 바위 봉우리: 1봉(북쪽)·2봉(큰바위얼굴)·3봉. 안쪽 골에서 솟아 정상 곁까지 올라온다. r 굵기, top 꼭대기 높이
export const CRAGS = [{ x: -4, z: -21, r: 4.4, top: 15 }, { x: -2, z: -11.5, r: 4.1, top: 14 }, { x: -0.5, z: -2.6, r: 3.8, top: 12 }];

// ---- 물: 용소폭포의 소와 산 밖으로 흘러 나가는 개울 ----
export const FALLS = { x: 27.5, z: 11, h: 7.2 }, POOL = { x: 25, z: 13, r: 3 }, WATER_Y = 0.7, HALF = 1;
export const STREAM = smooth([[25, 13], [27, 18.5], [30, 24], [36, 30], [45, 36], [58, 46], [80, 62]]);
export const edgeOf = (x, z) => Math.min(nearestOn(STREAM, x, z).d - HALF, Math.hypot(x - POOL.x, z - POOL.z) - POOL.r);      // 물가에서 떨어진 거리(물속은 음수)
// 산 모양: 북쪽으로 오르는 비탈 + 정상 + 봉우리 안쪽 골 + 폭포 뒤 언덕. 둘레는 골짜기로 떨어지고 정상 너머(북쪽)는 더 일찍 떨어진다
export function hillOf(x, z) {
  const up = Math.min(1, Math.max(0, (30 - z) / 64)), low = (z > 20 ? ramp(38, 20, z) : 1);
  const h = 8.6 * up * low + 3 * bell(Math.hypot(x + 1, z + 34), 19) - 6.5 * bell(Math.hypot(x + 9, (z + 10) * 0.8), 10) + 6.4 * bell(Math.hypot(x - 35, z - 5), 7.5);
  return h - 50 * Math.max(ramp(56, 128, Math.hypot(x + 4, z)), ramp(-37, -84, z));
}
export const waterY = (x, z) => Math.min(WATER_Y, hillOf(x, z) - 0.7);
export function groundY(x, z) {
  const e = edgeOf(x, z), h = hillOf(x, z); if (e > 2) return h;
  const w = waterY(x, z); return e < 0 ? w - 0.4 * Math.min(1, -e) : w + (h - w) * ramp(0, 2, e);
}
export const liftAt = groundY;                       // 길은 산을 따라 오르내린다
export const LAKE_Y = -42;
// 멀리 겹겹이 선 산줄기의 능선 높이. az: 북쪽 0, 동쪽 +. 북서쪽(LAKE_AZ)은 호수가 보이게 dip 만큼 낮춘다
const LAKE_AZ = -0.46;
export const RANGES = [
  { R: 112, y: -22, amp: 5, dip: 1, colors: ['#6c9a58', '#709e5c'] },
  { R: 142, y: -14, amp: 5, dip: 1, colors: ['#6a9a70', '#6f9e74'] },
  { R: 174, y: -7, amp: 5, dip: 1, colors: ['#74a28f', '#78a693'] },
  { R: 206, y: -2, amp: 5, dip: 0.55, colors: ['#83abab', '#87aeae'] },
  { R: 236, y: 5, amp: 5, dip: 0.12, colors: ['#97b9c5', '#9abcc8'] },
  { R: 264, y: 12, amp: 5.5, dip: 0.05, colors: ['#aecbd9', '#b1cddb'] },
].map((o, i) => ({ ...o, turn: i * 1.9 + 0.4 }));
export function crestOf({ y, amp, dip, turn }, az) {
  const m = dip * Math.exp(-(((az - LAKE_AZ) / 0.52) ** 2)), n = Math.sin(az * 5 + turn) + 0.6 * Math.sin(az * 11 + turn * 2) + 0.35 * Math.sin(az * 23 + turn * 3);
  return (y + amp * n) * (1 - m) + (LAKE_Y - 6 + amp * 0.7 * n) * m;
}

export const SIGN = { x: -3.5, z: 28.5 };
export const SPRING = { ...beside(WELL, -3.6) };                              // 바위틈 샘
export const STONE = beside(REST, 2.3);                                       // 정상 표석
const stop = (p, o) => ({ x: p.x, z: p.z, ...o });
// 이야기 여섯. geo: 땅·물의 특성을 알려 주는 글
export const STOPS = [
  stop({ x: TRAIL[0][0], z: TRAIL[0][1] }, { text: '단으로 묶은 곡식을 쌓아 둔 더미를 가리라고 합니다. 봉우리가 그 모습을 닮아 가리산이라 부른다고 전합니다.' }),
  stop(on(-13.8, 20), { text: '참나무 숲에 진달래가 피었습니다. 오르막이니 서두르지 말고, 꽃을 보며 한 걸음씩 가 보세요.' }),
  stop(VIEW, { text: '바위 봉우리 셋이 솟아 있습니다. 가운데 바위에서 사람 얼굴이 보이시나요? 큰바위얼굴이라 부릅니다.' }),
  stop(WELL, { geo: true, text: '바위틈에서 물이 솟습니다. 이런 샘물을 석간수라고 합니다. 산을 내려간 물은 홍천강으로 흘러갑니다.' }),
  stop(REST, { text: '해발 1,051미터. 앞이 탁 트이고 발아래로 소양호가 펼쳐집니다. 크게 숨 한 번 쉬어 가세요.' }),
  stop(FOOT, { text: '산자락의 작은 폭포가 물소리로 배웅합니다. 올라올 때보다 마음이 가벼우셨으면 합니다.' }),
];
export const ITEMS = [
  { name: '진달래 꽃잎', emoji: '🌸', ...beside(on(-17, 11.5), 1.2) },
  { name: '도토리', emoji: '🌰', ...beside(on(-33, -14), 1.2) },
  { name: '바위틈 풀꽃', emoji: '🌼', ...beside(on(14.5, -13), -1.2) },
];

// ---- 멈추는 자리와 특별한 화면. 앞뒤 1.4~1.8초는 화면이 옮겨 가고, 그 사이 5초 넘게 다 드러난 모습을 본다 ----
const SIGN_AT = 1.5, CRAG_SEC = 10, WELL_SEC = 8.4, FOOT_SEC = 8.4, PAUSES = [{ s: SIGN_AT, sec: 2 }, { s: VIEW.s, sec: CRAG_SEC }, { s: WELL.s, sec: WELL_SEC }, { s: FOOT.s, sec: FOOT_SEC }];
const inOut = (t, sec, a, b) => ramp(0, a, t) * (1 - ramp(sec - b, sec, t)), toward = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const spot = (from, to, d, up) => { const l = Math.hypot(to.x - from.x, to.z - from.z), x = from.x + (to.x - from.x) * d / l, z = from.z + (to.z - from.z) * d / l; return { x, z, y: groundY(x, z) + up }; };
const CRAG_EYE = spot(VIEW, CRAGS[1], 4, 1.7), WELL_EYE = spot(WELL, SPRING, 1, 1.35), FOOT_EYE = spot(FOOT, FALLS, 2.6, 1.5);
export const SHOTS = {
  1: (t) => ({ k: inOut(t, CRAG_SEC, 1.8, 1.4), eye: { ...CRAG_EYE, yaw: toward(CRAG_EYE, { x: -2.2, z: -12.3 }), pitch: 0.1 + 0.08 * ramp(1, 8, t), fov: 70 }, talk: true }),
  2: (t) => ({ k: inOut(t, WELL_SEC, 1.6, 1.4), eye: { ...WELL_EYE, yaw: toward(WELL_EYE, SPRING), pitch: -0.2, fov: 58 }, talk: true }),
  3: (t) => ({ k: inOut(t, FOOT_SEC, 1.6, 1.4), eye: { ...FOOT_EYE, yaw: toward(FOOT_EYE, FALLS), pitch: 0.12 + 0.08 * ramp(1, 6.5, t), fov: 66 }, talk: true }),
};
// 크게 숨 쉬기. act 는 1에서 시작하는 초. 들이쉬는 동안 화면이 사람 뒤로 떠올라, 음악(garisan.mp3)이 활짝 트이는 1분 42초에 다 열린다
export const IN = 4, TURN = 9.2, TURNED = 12.8, OUT = 18.4, SIT = 19.4, WAIT = 5;      // 다 떠오른 때, 옆으로 돌기 시작, 호수를 마주한 때, 내려오기 시작, 다시 걷기까지, 버튼을 기다리는 시간
export const lookOf = (t) => (t === null ? 0 : ramp(1, IN, t) * (1 - ramp(OUT, OUT + 1.8, t)));
export const panOf = (t) => ramp(TURN, TURNED, t);                             // 0 산줄기(북동) ~ 1 소양호(북서)
export const RANGE_YAW = Math.PI - 0.72, LAKE_YAW = Math.PI + 0.42;
export const lookEye = (t) => ({ x: REST.x, z: REST.z + 3.6, y: groundY(REST.x, REST.z) + 5.2 + 1.8 * ramp(1, OUT, t), yaw: RANGE_YAW + (LAKE_YAW - RANGE_YAW) * panOf(t), pitch: -0.24 - 0.1 * panOf(t), fov: 68 });

function viewYaw(s, act, resting) {
  const { x, z } = pointAt(LOOP, s), p = { x, z };
  if (s <= SIGN_AT) return toward(p, SIGN);
  if (resting) return Math.PI - 0.25;
  if (Math.abs(s - VIEW.s) < 5) return toward(p, CRAGS[1]);
  if (Math.abs(s - WELL.s) < 1.5) return toward(p, SPRING);
  if (s > FOOT.s - 7 && s < FOOT.s + 1.5) return toward(p, FALLS);
  return toward(p, pointAt(LOOP, s < REST.s ? Math.min(REST.s + 1, s + 9) : s + 9));
}
// 정상에서 내려다보이는 호숫가의 숲. 더 가까운 비탈은 정상 턱에 가려 보이지 않아 심지 않는다. 품질 보통·높음에서만 그린다. 늘 같은 자리
export const FOREST = (() => {
  let s = 91; const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, out = [];
  for (let n = 0; n < 2600 && out.length < 520; n++) {
    const x = (rand() - 0.5) * 200 - 25, z = -78 - rand() * 54, k = 2.1 + rand() * 1.7, y = hillOf(x, z);
    if (y < LAKE_Y || z < -124 - 6 * Math.sin(x * 0.09) - 3 * Math.sin(x * 0.31) || out.some((t) => Math.hypot(x - t.x, z - t.z) < (k + t.k) * 0.62)) continue;
    out.push({ x, y, z, k });
  }
  return out;
})();
// 물소리: 폭포 가까이에서 크고, 석간수 앞에서는 졸졸. x, z: 소리가 나는 쪽
export function waterAt(x, z) {
  const near = (o, r) => Math.max(0, 1 - Math.hypot(x - o.x, z - o.z) / r), a = 0.6 * near(FALLS, 34) ** 1.6, b = 0.24 * near(SPRING, 12), o = a > b ? FALLS : SPRING;
  return { v: Math.max(a, b), x: o.x, z: o.z };
}

// 걷는 동안 카메라가 지나는 자리(사람 뒤 6.4)와 가까운지. 여기에 나무가 있으면 화면이 막힌다
const CAMERA = Array.from({ length: 145 }, (_, i) => { const s = i * 1.5, p = pointAt(LOOP, s), a = viewYaw(s, null, false); return [p.x - Math.sin(a) * 6.4, p.z - Math.cos(a) * 6.4]; });
export const openTo = (x, z) => Math.min(nearestOn([[FOOT.x, FOOT.z], [FALLS.x, FALLS.z]], x, z).d, nearestOn([[WELL.x, WELL.z], [SPRING.x, SPRING.z]], x, z).d);      // 폭포·샘을 보는 눈앞에서 떨어진 거리
export const nearCamera = (x, z) => Math.min(...CAMERA.map(([a, b]) => Math.hypot(x - a, z - b)));
// 나무가 가리면 안 되는 곳: 봉우리 앞의 골, 샘, 폭포 앞, 정상에서 내다보는 북쪽(먼 아래쪽 숲은 괜찮다)
export function clearOf(x, z, top = 0) {
  const a = Math.atan2(x - CRAG_EYE.x, z - CRAG_EYE.z), d = Math.hypot(x - CRAG_EYE.x, z - CRAG_EYE.z), e = lookEye(1), far = Math.hypot(x - e.x, z - e.z);
  if (d < 40 && Math.abs(a - toward(CRAG_EYE, CRAGS[1])) < 0.85) return false;
  if (Math.hypot(x - SPRING.x, z - SPRING.z) < 6 || Math.hypot(x - (FOOT.x + FALLS.x) / 2, z - (FOOT.z + FALLS.z) / 2) < 8 || Math.hypot(x - FALLS.x, z - FALLS.z) < 4.5 || CRAGS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 2)) return false;
  return z > -28 || (far > 16 && top < e.y - 0.3 * far);
}
// 나무: 새잎이 돋은 참나무와 소나무. 늘 같은 자리
export const TREES = (() => {
  let s = 53; const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, out = [];
  for (let n = 0; n < 9000 && out.length < 300; n++) {
    const a = rand() * 6.2832, r = 86 * Math.sqrt(rand()), x = Math.sin(a) * r - 4, z = Math.cos(a) * r - 2, k = 0.75 + rand() * 0.45, pine = rand() < 0.2;
    if (nearestOn(LOOP, x, z).d < 2.8 || nearCamera(x, z) < 2.8 || edgeOf(x, z) < 1.6 || Math.hypot(x - SIGN.x, z - SIGN.z) < 6.5 || !clearOf(x, z, groundY(x, z) + 9.4 * k)) continue;
    if (out.some((t) => Math.hypot(x - t.x, z - t.z) < 3.8)) continue;
    out.push({ x, z, k, pine });
  }
  return out;
})();
// 실제 사진: 게임 속 바위 봉우리를 5초 본 뒤 나오고, 다시 걷고 4초쯤 뒤 사라진다
export function photoOn(w) {
  if (w.stood) return w.stood.i === 1 && w.stood.t >= 6.9;
  const { s } = nearestOn(LOOP, w.at.x, w.at.z); return w.act === null && !w.veil && s > VIEW.s - 0.01 && s < VIEW.s + 7;
}
// 저절로 걷는 한 바퀴. act = 숨을 들이쉬기 시작한 뒤 지난 시간
// 명소만 보기: 간판 → 바위 봉우리 → 정상 → 용소폭포. 사이의 길 [떠나는 s, 닿는 s] 은 안개로 덮고 건너뛴다. 닿자마자 볼거리를 바라보는 자리에 내린다
export const CUTS = [[14, VIEW.s - 4.9], [VIEW.s + 7, REST.s - 6], [REST.s + 2, FOOT.s - 6.5]];
export const createWalk = (items, short) => makeWalk({
  loop: LOOP, stops: STOPS, items: ITEMS, pauses: PAUSES, restAt: REST.s, wait: WAIT, sit: SIT, view: viewYaw, after: (t, dt) => t + dt, ...(short && { cuts: CUTS }),
}, items);
