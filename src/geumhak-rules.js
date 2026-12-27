// 🌅 홍천 9경 · 금학산: 해 질 녘 산의 모양·산책로·이야기·조각 자리. THREE·화면을 쓰지 않는다 (시험: node tools/test-geumhak.mjs)
// 길과 강의 배치는 게임을 위해 지어낸 것이고 실제 지도가 아니다. 좌표는 GH 를 가운데로 한 값, 북쪽(-z)으로 오르다가 능선 너머는 강까지 떨어진다
import { smooth, nearestOn, pointAt, lengthOf, makeWalk } from './nine-walk.js';

export const GH = { x: 6200, z: 0 };
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// 산책로: 남쪽 입구 → 솔숲 오르막 → 서쪽 솔숲 창문 → 전망 바위 → 정상 → 노을 쉼터 → 동쪽 내리막 → 입구
export const TRAIL = smooth([
  [9, 5], [4, 11.5], [-4.5, 14.5], [-13, 11.5], [-21, 15], [-28.5, 11], [-29, 2], [-34.5, -5], [-40, -13], [-39, -22], [-32, -28.5], [-25, -27], [-20.5, -18.5], [-14, -18], [-11, -25], [-6, -29],
  [2, -29.5], [10, -28.5], [15.5, -24], [16.5, -16], [15.5, -8], [14, -1],
], true);
const LOOP = [...TRAIL, TRAIL[0]], on = (x, z) => { const { s } = nearestOn(LOOP, x, z); return { s, ...pointAt(LOOP, s) }; };
const beside = (p, out) => ({ x: p.x + Math.cos(p.yaw) * out, z: p.z - Math.sin(p.yaw) * out });       // 걷는 쪽의 왼쪽으로 out 만큼
export const trailD = (x, z) => nearestOn(LOOP, x, z).d;
export const GAP = on(-32, -28.5), ROCK = on(-9.5, -27), REST = on(2, -29.5), DUSK = on(11, -28.2);      // 솔숲 창문, 전망 바위, 정상, 노을 쉼터

// ---- 산 모양: 북쪽 능선으로 오르고, 능선 너머는 강가까지 가파르게 떨어진다 ----
export const RIVER_Y = -38, FLOOR_Y = RIVER_Y - 0.6;
export function groundY(x, z) {
  const up = Math.min(1, Math.max(0, (14 - z) / 44)), h = 8.4 * up * (1 - 0.32 * ramp(-14, -36, x) - 0.3 * ramp(8, 30, x)) + 1.2 * Math.exp(-(((x - 2) / 8) ** 2 + ((z + 31) / 8) ** 2));
  return Math.max(FLOOR_Y - 12, h - 64 * Math.max(ramp(-34, -62, z), 0.5 * ramp(52, 120, Math.hypot(x, z))));
}
export const liftAt = groundY;                       // 길은 산을 따라 오르내린다
export const SIGN = { x: 0, z: 4.5 };
export const STONE = beside(REST, 2.3);

// ---- 강: 정상에 떠오른 눈에서 보면 동그란 태극이 되도록, 화면 위의 모양을 강가 평지에 비춰 그린다 ----
export const EYE = { x: REST.x, z: REST.z + 3.6, y: groundY(REST.x, REST.z) + 14, yaw: Math.PI, pitch: -0.66, fov: 68 };
const HIGH = EYE.y - RIVER_Y, SP = Math.sin(-EYE.pitch), CP = Math.cos(EYE.pitch);
export const R = 0.265;                              // 태극의 반지름(눈에서 1만큼 앞에 둔 화면 기준)
export const toLand = (u, v) => { const t = HIGH / (SP - v * R * CP); return [EYE.x + u * R * t, EYE.z - (CP + v * R * SP) * t]; };
export const toDisc = (x, z) => { const d = (EYE.z - z) / HIGH, v = (d * SP - CP) / (SP + d * CP), t = HIGH / (SP - v * CP); return [(x - EYE.x) / t / R, v / R]; };
const arc = (cy, r, a, b, n) => Array.from({ length: n }, (_, i) => { const k = (a + (b - a) * i / (n - 1)) * Math.PI / 180; return [r * Math.cos(k), cy + r * Math.sin(k)]; });
// 동쪽에서 들어와 오른쪽을 감아 오르고, 가운데를 S로 지나 왼쪽을 감아 나간다
export const FLOW = smooth([[3.6, -1.35], [2.4, -1], [1.5, -0.86], [1.06, -0.62], ...arc(0, 1, -18, 90, 12), ...arc(0.5, 0.5, 110, 270, 9), ...arc(-0.5, 0.5, 70, -90, 9), ...arc(0, 1, 260, 162, 11), [-1.06, 0.62], [-1.5, 0.84], [-2.4, 0.96], [-3.8, 1]], false, 5);
export const RIVER = FLOW.map(([u, v]) => toLand(u, v));
export const wideAt = (x, z) => 0.03 * Math.hypot(x - EYE.x, z - EYE.z, HIGH);      // 강 너비의 절반: 멀수록 넓어 눈에는 고르게 보인다
export const bankOf = (u, v) => nearestOn(FLOW, u, v).d;                            // 강 가운데에서 떨어진 거리(태극 반지름 = 1)
// 태극의 어느 쪽인가: 'village' 노일마을 쪽, 'wood' 건너 숲, null 태극 바깥
export const lobeOf = (u, v) => (Math.hypot(u, v) > 1 ? null : Math.hypot(u, v + 0.5) < 0.5 ? 'village' : Math.hypot(u, v - 0.5) < 0.5 ? 'wood' : u < 0 ? 'village' : 'wood');
export const VILLAGE = toLand(-0.08, -0.5);

const stop = (p, o) => ({ x: p.x, z: p.z, ...o });
// 이야기 여섯. geo: 땅·물의 특성을 알려 주는 글, after: 정상에서 할 일을 시작한 뒤 이만큼 지나야 나온다
export const DRAW = 5, DRAWN = 12, TILT = 18, TILTED = 21, OUT = 26.2;      // 강줄기를 저절로 그리기 시작, 다 그린 때, 노을로 고개를 들기 시작, 든 때, 내려오기 시작
export const STOPS = [
  stop({ x: TRAIL[0][0], z: TRAIL[0][1] }, { text: '해발 652미터, 홍천강을 내려다보기 좋은 산입니다. 오늘은 강을 위에서 만나 봅니다.' }),
  stop(GAP, { text: '나무 사이로 강이 조금씩 보입니다. 아직은 그저 굽은 물길 같습니다.' }),
  stop(ROCK, { geo: true, text: '강은 산을 만나면 돌아갑니다. 산자락을 비켜 흐르다 보니 이렇게 크게 휘었습니다.' }),
  stop(REST, { text: '이제 모양이 보입니다. 홍천강과 노일마을이 어우러져 태극무늬를 그립니다.' }),
  stop(REST, { after: DRAWN + 1, text: '가까이서는 돌아가는 길로만 보였는데, 높은 곳에서는 무늬였습니다. 지난 몇 해도 그럴지 모릅니다.' }),
  stop(DUSK, { text: '마을에 불이 하나둘 켜집니다. 강도 하루를 마치고 천천히 흘러갑니다.' }),
];
export const ITEMS = [
  { name: '학 깃털', emoji: '🕊️', ...beside(on(-28, 6), 1.2) },
  { name: '노을빛 솔잎', emoji: '🌿', ...beside(on(-20.5, -19), 1.2) },
  { name: '태극 물길 엽서', emoji: '💌', ...beside(on(17, -8), -1.2) },
];

// ---- 멈추는 자리와 특별한 화면. 앞뒤 1.4~1.8초는 화면이 옮겨 가고, 그 사이 5초 넘게 다 드러난 모습을 본다 ----
const SIGN_AT = 1.5, GAP_SEC = 8.6, ROCK_SEC = 9.2;
export const DUSK_SEC = 18.4, LAMPS = 2, LAMPED = 10, GLOW = 10.8, GLOWED = 13.8;      // 노을 쉼터: 마을 불이 켜지는 동안(음악이 고요한 대목), 강둑 불빛이 이어지는 동안(음악이 다시 차오르는 2분 24초부터)
const PAUSES = [{ s: SIGN_AT, sec: 2 }, { s: GAP.s, sec: GAP_SEC }, { s: ROCK.s, sec: ROCK_SEC }, { s: DUSK.s, sec: DUSK_SEC }];
const inOut = (t, sec, a, b) => ramp(0, a, t) * (1 - ramp(sec - b, sec, t)), toward = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const look = (from, to) => ({ ...from, yaw: toward(from, to), pitch: -Math.atan2(from.y - RIVER_Y, Math.hypot(to.x - from.x, to.z - from.z)) });
const land = (u, v) => { const [x, z] = toLand(u, v); return { x, z }; };
export const GAP_EYE = { ...look({ x: GAP.x, z: GAP.z - 7.5, y: groundY(GAP.x, GAP.z) + 2.8 }, land(-0.9, 0.1)), fov: 50 };
export const ROCK_EYE = { ...look({ x: ROCK.x, z: ROCK.z - 9, y: groundY(ROCK.x, ROCK.z) + 3 }, land(-0.75, -0.2)), fov: 54 };
export const DUSK_EYE = { ...look({ x: DUSK.x, z: DUSK.z - 7, y: groundY(DUSK.x, DUSK.z) + 7 }, land(-0.05, -0.1)), fov: 64 };
export const SHOTS = {
  1: (t) => ({ k: inOut(t, GAP_SEC, 1.6, 1.4), eye: GAP_EYE, talk: true }),
  2: (t) => ({ k: inOut(t, ROCK_SEC, 1.8, 1.4), eye: { ...ROCK_EYE, yaw: ROCK_EYE.yaw + 0.1 - 0.2 * ramp(1, 8, t) }, talk: true }),
  3: (t) => ({ k: inOut(t, DUSK_SEC, 1.8, 1.6), eye: { ...DUSK_EYE, y: DUSK_EYE.y + 2.5 * ramp(1, GLOWED, t) }, talk: true }),
};
// 강줄기 따라 그리기. act 는 1에서 시작하는 초. 화면이 떠올라, 음악(geumhak.mp3)이 트이는 1분 44초에 태극이 다 드러난다
export const IN = 4.4, SIT = OUT + 1, WAIT = 5;
export const lookOf = (t) => (t === null ? 0 : ramp(1, IN, t) * (1 - ramp(OUT, OUT + 1.8, t)));
export const drawOf = (t) => (t === null ? 0 : ramp(DRAW - 1, DRAWN, t));       // 저절로 그려진 정도 0~1
export const tiltOf = (t) => ramp(TILT, TILTED, t);                             // 0 강 ~ 1 노을
export const SUN_AZ = -0.3, SUNSET = { yaw: Math.PI - SUN_AZ, pitch: -0.17 };
export const lookEye = (t) => { const k = tiltOf(t); return { ...EYE, yaw: EYE.yaw + (SUNSET.yaw - EYE.yaw) * k, pitch: EYE.pitch + (SUNSET.pitch - EYE.pitch) * k }; };
// 날이 저문 정도 0~1: 정상에서 고개를 들 때부터 해가 지고, 노을 쉼터에서 어스름이 된다
export const duskOf = (w) => (w.act === null ? 0 : 0.45 * ramp(TILT, OUT, w.act) + 0.55 * ramp(OUT, OUT + 12, w.act));

function viewYaw(s, act, resting) {
  const { x, z } = pointAt(LOOP, s), p = { x, z };
  if (s <= SIGN_AT) return toward(p, SIGN);
  if (resting || Math.abs(s - DUSK.s) < 2) return Math.PI;
  if (Math.abs(s - GAP.s) < 3) return GAP_EYE.yaw;
  if (Math.abs(s - ROCK.s) < 3) return ROCK_EYE.yaw;
  return toward(p, pointAt(LOOP, s < REST.s ? Math.min(REST.s + 1, s + 9) : s + 9));
}
// 강은 멀리 아래에 있어, 능선에 서면 아주 옅게만 들린다
export const waterAt = (x, z) => ({ v: 0.1 * ramp(-14, -28, z), x, z: z - 40 });

const CAMERA = Array.from({ length: 125 }, (_, i) => { const s = i * 1.5, p = pointAt(LOOP, s), a = viewYaw(s, null, false); return [p.x - Math.sin(a) * 6.4, p.z - Math.cos(a) * 6.4]; });
export const nearCamera = (x, z) => Math.min(...CAMERA.map(([a, b]) => Math.hypot(x - a, z - b)));
// 강을 내려다보는 눈앞에는 나무를 두지 않는다: 능선 끝은 비우고, 비탈의 나무는 눈길보다 낮게
export const clearOf = (x, z, top) => z > -27 || [GAP_EYE, ROCK_EYE, DUSK_EYE, EYE].every((e) => { const d = Math.hypot(x - e.x, z - e.z); return d > 9 && top < e.y - 1.15 * d; });
// 솔숲 창문: 강을 내다보는 틈 양쪽의 큰 소나무와, 눈앞을 두른 솔가지(가로·세로 각도, 크기)
const side = (d, a) => ({ x: GAP_EYE.x + Math.sin(GAP_EYE.yaw + a) * d, z: GAP_EYE.z + Math.cos(GAP_EYE.yaw + a) * d });
export const FRAME = [[4.6, 0.2, 1.5], [5.2, -0.21, 1.6], [6, 0.62, 1.6], [6.4, -0.66, 1.6]].map(([d, a, k]) => ({ ...side(d, a), k, y: GAP_EYE.y - 7.4 }));
export const BOUGHS = [[0.24, 0.36, 0.5], [-0.23, 0.4, 0.55], [0.02, 0.47, 0.5], [0.42, 0.2, 0.6], [-0.42, 0.22, 0.62], [0.5, -0.06, 0.55], [-0.48, -0.08, 0.5], [0.7, 0.36, 0.8], [-0.7, 0.36, 0.8], [0.78, 0.05, 0.8], [-0.78, 0.05, 0.8], [0.3, 0.02, 0.3], [-0.31, 0.06, 0.32]].map(([a, b, r]) => {
  const p = GAP_EYE.pitch + b, d = 4.6; return { x: GAP_EYE.x + Math.sin(GAP_EYE.yaw + a) * Math.cos(p) * d, y: GAP_EYE.y + Math.sin(p) * d, z: GAP_EYE.z + Math.cos(GAP_EYE.yaw + a) * Math.cos(p) * d, r };
});
export const TREES = (() => {
  let s = 71; const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, out = FRAME.map((t) => ({ ...t }));
  for (let n = 0; n < 9000 && out.length < 270; n++) {
    const a = rand() * 6.2832, r = 78 * Math.sqrt(rand()), x = Math.sin(a) * r - 6, z = Math.cos(a) * r - 4, k = 0.75 + rand() * 0.45;
    if (nearestOn(LOOP, x, z).d < 2.6 || nearCamera(x, z) < 2.7 || Math.hypot(x - SIGN.x, z - SIGN.z) < 5 || Math.hypot(x - STONE.x, z - STONE.z) < 4 || !clearOf(x, z, groundY(x, z) + 9 * k)) continue;
    if (out.some((t) => Math.hypot(x - t.x, z - t.z) < 3.7)) continue;
    out.push({ x, z, k });
  }
  return out;
})();
// 저절로 걷는 한 바퀴. act = 강줄기를 그리기 시작한 뒤 지난 시간
// 명소만 보기: 간판 → 정상에서 강줄기 그리기 → 노을 쉼터. 사이의 길 [떠나는 s, 닿는 s] 은 안개로 덮고 건너뛴다
export const CUTS = [[14, REST.s - 7], [DUSK.s + 2, lengthOf(LOOP) - 11]];
export const createWalk = (items, short) => makeWalk({
  loop: LOOP, stops: STOPS, items: ITEMS, pauses: PAUSES, restAt: REST.s, wait: WAIT, sit: SIT, view: viewYaw, after: (t, dt) => t + dt, ...(short && { cuts: CUTS }),
}, items);
