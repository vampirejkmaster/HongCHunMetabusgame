// 🍁 홍천 9경 · 가칠봉 삼봉약수: 가을 숲과 약수터의 모양·산책로·이야기·조각 자리. THREE·화면을 쓰지 않는다 (시험: node tools/test-sambong.mjs)
// 길과 산의 배치는 게임을 위해 지어낸 것이고 실제 탐방로가 아니다. 좌표는 SB 를 가운데로 한 값, 개울은 약수터 옆에서 남쪽으로 흐른다
import { smooth, nearestOn, pointAt, lengthOf, makeWalk } from './nine-walk.js';

export const SB = { x: 5400, z: 0 };
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- 물: 숲에서 내려와 약수터 옆을 지나는 개울 ----
export const WATER_Y = -1.1, HALF = 1.5;
export const STREAM = smooth([[62, -96], [50, -62], [40, -42], [35, -26], [32, -14], [29, -2], [25, 9], [25.5, 19], [24, 30], [20, 41], [22, 56], [17, 80], [20, 128]]);
export const edgeOf = (x, z) => nearestOn(STREAM, x, z).d - HALF;      // 물가에서 떨어진 거리(물속은 음수)

// 산책로: 남쪽 입구 → 서쪽의 깊은 숲 → 북쪽 숲이 열리는 자리 → 동쪽 약수터 → 개울 옆 단풍길 → 입구
export const TRAIL = smooth([
  [9, 37.5], [1, 41], [-8, 41], [-17, 35.5], [-19, 25], [-26, 17], [-36, 15], [-43.2, 8.5], [-43.8, -3], [-39, -10], [-37, -20], [-31, -30], [-21, -36.5],
  [-10, -38.5], [0, -36], [8, -28], [15.5, -20], [21.4, -10], [20.5, -1], [15, 6], [12, 13], [13, 21], [18.8, 26.5], [17.5, 34.8],
], true);
const LOOP = [...TRAIL, TRAIL[0]], on = (x, z) => { const { s } = nearestOn(LOOP, x, z); return { s, ...pointAt(LOOP, s) }; };
const beside = (p, out) => ({ x: p.x + Math.cos(p.yaw) * out, z: p.z - Math.sin(p.yaw) * out });       // 걷는 쪽의 왼쪽으로 out 만큼
export const trailD = (x, z) => nearestOn(LOOP, x, z).d;

export const VIEW = on(-7, -38), REST = on(20.6, -11);                       // 숲이 열리는 자리, 약수터 앞
export const SPRING = { x: 23.6, z: -12.3, r: 1.25, y: 0.24 };                // 돌로 두른 샘. y 는 물 높이
export const HOLES = [[-0.5, 0.14], [0.08, -0.4], [0.5, 0.22]].map(([x, z]) => ({ x: SPRING.x + x, z: SPRING.z + z }));      // 물이 솟는 구멍 셋
// 세 봉우리: 왼쪽부터 가칠봉, 응복산, 사삼봉 (실제 높이 1,240·1,156·1,107m 의 차례만 따랐다)
export const PEAKS = [{ x: -41, z: -146, h: 58, r: 56 }, { x: -5, z: -154, h: 50, r: 56 }, { x: 30, z: -143, h: 43, r: 52 }];

// 둘레의 산. 봉우리가 보이는 북쪽은 낮게 연다
const NORTH = (x, z) => Math.exp(-((Math.atan2(x - VIEW.x, 20 - z) / 0.62) ** 2));
export function hillOf(x, z) {
  const dx = x + 8, dz = z - 2, a = Math.atan2(dx, -dz);
  return ramp(58, 108, Math.hypot(dx, dz)) * (27 + 5 * Math.sin(a * 5 + 1) + 4 * Math.cos(a * 3)) * (1 - 0.88 * NORTH(x, z)) * ramp(3, 14, trailD(x, z));
}
export function groundY(x, z) {
  const e = edgeOf(x, z);
  if (e < 0) return WATER_Y - 0.5 * Math.min(1, -e);
  return WATER_Y * (1 - ramp(0, 2.2, e)) + hillOf(x, z) * ramp(3, 20, e);
}
export const liftAt = () => 0;
export const SIGN = { x: -0.5, z: 35 };
const stop = (p, o) => ({ x: p.x, z: p.z, ...o });
// 이야기 다섯. geo: 땅·물의 특성을 알려 주는 글
export const STOPS = [
  stop({ x: TRAIL[0][0], z: TRAIL[0][1] }, { text: '여기부터는 물길이 다릅니다. 내면의 물은 내린천이 되어 인제를 지나 소양강으로 갑니다.' }),
  stop(on(-26, 17), { text: '전나무와 이깔나무가 높이 자란 깊은 숲입니다. 걸음을 조금 늦추고, 서늘한 공기를 천천히 들이마셔 보세요.' }),
  stop(on(-11, -38), { text: '안개 너머로 세 봉우리가 보입니다. 가칠봉, 응복산, 사삼봉. 그 가운데 있다고 삼봉약수라 부릅니다.' }),
  stop(on(18.4, -14.5), { geo: true, text: '땅에 스민 물이 바위 부스러기 층을 지나며 탄산과 철분을 품었습니다. 그래서 톡 쏘고, 샘 둘레의 돌은 붉게 물들었습니다.' }),
  stop(on(16.2, 10), { text: '조선 시대에는 실론약수라 불렀습니다. 이름은 바뀌어도 쉬어 가는 자리는 그대로입니다.' }),
];
export const ITEMS = [
  { name: '전나무 잎', emoji: '🌲', ...beside(on(-45, 5), 1.2) },
  { name: '탄산 방울', emoji: '💧', ...beside(on(14, -20), -1.2) },
  { name: '붉은 물때 돌', emoji: '🍁', ...beside(on(20.4, -3), 1.2) },
];
// 간판 앞 2초, 숲이 열리는 자리 8.8초(3초에 다 드러난 세 봉우리를 5초 동안 본다)
const SIGN_AT = 1.5, VIEW_SEC = 8.8, PAUSES = [{ s: SIGN_AT, sec: 2 }, { s: VIEW.s, sec: VIEW_SEC }];
// 봉우리 i 가 안개에서 드러난 정도. t: 그 자리에 선 뒤 지난 초
export const peakOf = (i, t) => ramp(0.1 + i * 0.85, 1.3 + i * 0.85, t);
export const viewShot = (t) => ramp(0, 0.9, t) * (1 - ramp(VIEW_SEC - 0.8, VIEW_SEC, t));
export const viewEye = (t) => ({ x: VIEW.x + 1.5, y: 3.4 + 0.12 * t, z: VIEW.z + 6.5, yaw: Math.PI + 0.2 * (1 - ramp(0.6, 2.4, t)), pitch: 0.13, fov: 72 });

// ---- 약수 한 모금. act 는 1에서 시작하는 초. 음악(sambong.mp3)이 1분 55초~2분 15초에 고요해질 때 물속을 들여다보도록 길이를 맞췄다 ----
export const SIP = 1.9, GO = 2.9, IN = 4.4, OUT = 14.4, SIT = 15.8, WAIT = 5, FIZZ = 3.4;      // 물을 뜨는 때, 다가가기 시작, 다 다가간 때, 물러나기 시작, 다시 걷기까지, 버튼을 기다리는 시간, 거품 소리
export const lookOf = (t) => (t === null ? 0 : ramp(GO, IN, t) * (1 - ramp(OUT, OUT + 1.8, t)));
export const fizzOf = (t) => (t === null ? 0.12 : 0.12 + 0.88 * ramp(3, 4.2, t) * (1 - ramp(6.8, 8.8, t)));      // 거품이 오르는 정도
export const mirrorOf = (t) => (t === null ? 0 : ramp(7, 9.4, t) * (1 - ramp(OUT + 0.6, OUT + 2, t)));      // 잔잔해진 물에 산이 비친 정도. 온전히 비친 모습을 5초 동안 본다
const NORTHWARD = Math.PI;
export const LOOK_EYE = { x: SPRING.x, y: 2.5, z: SPRING.z + 1.15, yaw: NORTHWARD, pitch: -1.08, fov: 50 };

function viewYaw(s, act, resting) {
  const { x, z } = pointAt(LOOP, s), to = (o) => Math.atan2(o.x - x, o.z - z);
  if (s <= SIGN_AT) return to(SIGN);
  if (resting) return to(SPRING) + 0.34;
  if (Math.abs(s - VIEW.s) < 6) return Math.PI + 0.02;
  return to(pointAt(LOOP, s < REST.s ? Math.min(REST.s + 1, s + 9) : s + 9));
}
// 물소리: 개울 가까이에서 크다. x, z: 소리가 나는 쪽
export function waterAt(x, z) {
  const p = pointAt(STREAM, nearestOn(STREAM, x, z).s); return { v: 0.05 + 0.5 * Math.min(1, Math.max(0, (22 - edgeOf(x, z)) / 20)) ** 1.6, x: p.x, z: p.z };
}

// 걷는 동안 카메라가 지나는 자리(사람 뒤 6.4)와 가까운지. 여기에 나무가 있으면 화면이 막힌다
const CAMERA = Array.from({ length: 172 }, (_, i) => { const s = i * 1.5, p = pointAt(LOOP, s), a = viewYaw(s, null, false); return [p.x - Math.sin(a) * 6.4, p.z - Math.cos(a) * 6.4]; });
export const nearCamera = (x, z) => Math.min(...CAMERA.map(([a, b]) => Math.hypot(x - a, z - b)));
// 숲이 열리는 자리에서 봉우리 쪽으로 트인 빈터
export const inGap = (x, z) => { const dz = VIEW.z + 10 - z; return dz > 0 && dz < 62 && Math.abs(x - VIEW.x) < 5 + dz * 0.52; };
// 나무: 전나무·이깔나무·단풍 든 활엽수. 늘 같은 자리
export const TREES = (() => {
  let s = 41; const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, out = [];
  for (let n = 0; n < 9000 && out.length < 300; n++) {
    const a = rand() * 6.2832, r = 82 * Math.sqrt(rand()), x = Math.sin(a) * r - 8, z = Math.cos(a) * r - 2, k = 0.85 + rand() * 0.5, kind = rand();
    if (nearestOn(LOOP, x, z).d < 2.8 || nearCamera(x, z) < 2.8 || edgeOf(x, z) < 2 || inGap(x, z) || Math.hypot(x - SIGN.x, z - SIGN.z) < 6.5 || Math.hypot(x - SPRING.x, z - SPRING.z) < 5.5) continue;
    if (out.some((t) => Math.hypot(x - t.x, z - t.z) < 3.7)) continue;
    const bright = x > 6 && z > -26 ? 0.72 : 0.24;                                // 돌아오는 개울가는 단풍이 많다
    out.push({ x, z, k, kind: kind < bright ? 'maple' : kind < bright + (1 - bright) * 0.5 ? 'fir' : 'larch' });
  }
  return out;
})();
// 저절로 걷는 한 바퀴. act = 약수를 뜨기 시작한 뒤 지난 시간
// 명소만 보기: 간판 → 숲이 열리는 자리 → 약수 한 모금. 사이의 길 [떠나는 s, 닿는 s] 은 안개로 덮고 건너뛴다. 닿자마자 볼거리를 바라보는 자리에 내린다
export const CUTS = [[14, VIEW.s - 5.8], [VIEW.s + 2, REST.s - 7], [REST.s + 2, lengthOf(LOOP) - 11]];
export const createWalk = (items, short) => makeWalk({
  loop: LOOP, stops: STOPS, items: ITEMS, pauses: PAUSES, restAt: REST.s, wait: WAIT, sit: SIT, view: viewYaw, after: (t, dt) => t + dt, ...(short && { cuts: CUTS }),
}, items);
