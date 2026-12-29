// 🏞️ 홍천 9경 · 용소계곡: 골짜기 모양·산책로·이야기·조각 자리. THREE·화면을 쓰지 않는다 (시험: node tools/test-yongso.mjs)
// 골짜기와 길은 게임을 위해 지어낸 것이고 실제 탐방로가 아니다. 좌표는 YS 를 가운데로 한 값, 물은 북쪽(-z)에서 남쪽으로 흐른다
import { smooth, nearestOn, pointAt, makeWalk } from './nine-walk.js';

export const YS = { x: 3800, z: 0 };
const WAIT = 5, SIT = 9;                // 너래바위에서 발 담그기를 기다리는 시간(지나면 저절로 담근다), 담근 뒤 더 앉아 있는 시간
const bell = (v) => Math.exp(-v * v), ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- 골짜기 모양: z 마다 물길 가운데 x, 물 반폭, 물가 길의 높이 ----
export const riverX = (z) => 5 * Math.sin(z / 19) + 2.2 * Math.sin(z / 8.5 + 1) + 0.012 * Math.max(0, Math.abs(z) - 55) ** 2 * Math.sign(z);     // 양 끝은 굽어서 골짜기가 산에 가려진다
export const halfOf = (z) => 2.7 + 3.8 * bell((z + 30) / 9);                                 // z -30 언저리가 넓고 깊은 소
export const baseOf = (z) => 1.8 * ramp(12, 0, z) + 3 * ramp(-63, -65, z);                   // 여울에서 1.8, 폭포에서 3 높아진다
export const WATER_DROP = 0.7;           // 물은 길보다 이만큼 낮다
// 협곡: 여울 바로 위에서 바위벽이 양쪽에서 좁아지고 두 배로 높아진다
export const GORGE_Z = -4, gorgeOf = (z) => bell((z - GORGE_Z) / 8);
export const wallOf = (z) => 10.5 + 6 * bell((z - 43) / 11) - 4.4 * gorgeOf(z);                                 // 물가에서 바위벽까지. 입구는 조금 넓다
export const edgeOf = (x, z) => Math.abs(x - riverX(z)) - halfOf(z);                         // 물가에서 떨어진 거리(물속은 음수)
const REST_Z = -12;
// 너래바위 둘레는 물 가까이까지 낮아진다
const dip = (x, z) => (x > riverX(z) ? 0.42 * (1 - ramp(3, 6, Math.abs(z - REST_Z))) * (1 - ramp(3.5, 6.5, edgeOf(x, z))) : 0);
export const pathY = (x, z) => baseOf(z) - dip(x, z);                                        // 걷는 높이(징검다리와 다리 위도 이 높이)
export function groundY(x, z) {
  const e = edgeOf(x, z), w = baseOf(z) - WATER_DROP, t = e - wallOf(z);
  if (e < 0) return w - 0.9 * Math.min(1, -e / 1.5);
  if (t < 0) return w + (pathY(x, z) - w) * ramp(0, 1.6, e);
  return baseOf(z) + (9 + 9 * gorgeOf(z)) * ramp(0, 2.5, t) + 8 * ramp(4.5, 7, t) + 0.35 * Math.max(0, t - 7);  // 턱이 하나 있는 두 단 바위벽
}
export const RIVER = Array.from({ length: 221 }, (_, i) => [riverX(i - 110), i - 110]);
const bank = (side, z, e = 3.6 - 1.1 * gorgeOf(z)) => [riverX(z) + side * (halfOf(z) + e), z], W = -1, E = 1;
const onRiver = (z) => ({ x: riverX(z), z });

// 산책로: 동쪽 입구 → 다리 → 서쪽 물가를 거슬러 오르기 → 징검다리 → 동쪽 물가로 내려오기
export const TRAIL = smooth([
  bank(E, 43, 5), [riverX(43), 43], bank(W, 42, 2.6), ...[33, 24, 14, 5, -5, -14, -23, -32, -41].map((z) => bank(W, z)), bank(W, -50, 2.4),
  [riverX(-53), -53], bank(E, -50, 2.4), ...[-41, -32, -22].map((z) => bank(E, z)), bank(E, REST_Z, 0), ...[-2, 8, 17, 26].map((z) => bank(E, z)), bank(E, 35, 4),
], true);
const LOOP = [...TRAIL, TRAIL[0]], sOf = (p) => nearestOn(LOOP, ...p).s;
export const BRIDGE = { ...onRiver(43), yaw: pointAt(LOOP, nearestOn(LOOP, riverX(43), 43).s).yaw, len: 2 * (halfOf(43) + 1.6) };
export const SIGN = { x: bank(W, 33, 6.5)[0], z: 33 };
export const RAPID = onRiver(2), POOL = onRiver(-30), FALLS = onRiver(-64), REST = { x: bank(E, REST_Z, 0)[0], z: REST_Z }, FEET = { x: REST.x - 0.6, z: REST_Z };
export const TOWER = { x: bank(E, 26, 7.6)[0], z: 26, r: 1.3 };

const stop = (p, o) => ({ x: p[0], z: p[1], ...o });
// 이야기 다섯. geo: 땅·물의 특성을 알려 주는 글 · look: 그 앞에서 화면이 바라볼 것
export const STOPS = [
  stop(TRAIL[0], { text: '내촌면 광암리에서 두촌면 천현리까지, 10킬로미터를 잇는 긴 골짜기입니다. 오늘은 한 굽이만 걷습니다.' }),
  stop(bank(W, 9), { look: RAPID, text: '바위를 만나면 물은 빨라지고 하얗게 부서집니다. 이런 곳이 여울입니다.' }),
  stop(bank(W, -29), { look: POOL, geo: true, text: '여기서는 물빛이 짙어지고 소리가 잦아듭니다. 깊게 파여 물이 쉬어 가는 곳, 소라고 부릅니다.' }),
  stop([REST.x, REST.z], { text: '넓고 평평한 너래바위입니다. 신발을 벗고 앉아 발을 담가 보세요.' }),
  stop(bank(E, 26), { look: TOWER, text: '옛 절터의 삼층석탑을 옮기려 하자 호랑이가 나타났다고 합니다. 제자리가 가장 어울리는 것도 있나 봅니다.' }),
];
const at = (side, z, e) => { const [x] = bank(side, z, e); return { x, z }; };
export const ITEMS = [
  { name: '동그란 조약돌', emoji: '⚪', ...at(W, 26, 2.2) },
  { name: '갈대 이삭', emoji: '🌾', ...at(W, -43, 2.2) },
  { name: '호랑이 발자국', emoji: '🐾', ...at(E, 33, 5) },
];
// 간판 앞 2초, 여울 5초, 협곡 8초(올려다보기), 소 5초, 석탑 5초
const SIGN_AT = 1.5, PAUSES = [{ s: SIGN_AT, sec: 2 }, { s: sOf(bank(W, 8)), sec: 5 }, { s: sOf(bank(W, GORGE_Z)), sec: 8 }, { s: sOf(bank(W, -30)), sec: 5 }, { s: sOf(bank(E, 26)), sec: 5 }];
// 화면이 바라볼 방향: 간판·볼거리 앞에서는 그쪽, 다리에서는 상류, 징검다리에서는 폭포, 그 밖에는 앞쪽 물길을 비스듬히
function viewYaw(s, act, resting) {
  const { x, z, yaw } = pointAt(LOOP, s), to = (o) => Math.atan2(o.x - x, o.z - z), north = Math.cos(yaw);
  if (s <= SIGN_AT) return to(SIGN);
  if (resting) return to(FEET) + 1.1;      // 옆에서 발끝과 물고기가 보이게
  const calm = (a) => { const d = yaw - a; return a + Math.atan2(Math.sin(d), Math.cos(d)) * Math.max(ramp(0.12, 0.35, gorgeOf(z)), ramp(0.05, 0.2, gorgeOf(z - 6 * north))); };      // 협곡에서는 앞을 똑바로 봐서 화면이 벽에 박히지 않게
  const o = STOPS.find((p) => p.look && Math.hypot(x - p.x, z - p.z) < 7);
  if (o) { const a = to(o.look); return calm(a + 0.22 * Math.sign(Math.sin(yaw - a))); }      // 볼거리가 사람 뒤에 숨지 않게 조금 비켜 본다
  if (z < -46) return to(FALLS);
  return calm(to(onRiver(z + 16 * (z > 38 ? -1 : Math.sign(north)))));
}
// 협곡 올려다보기: 멈춰 선 뒤 t초. 화면이 물 위로 내려가(k 0→1) 5초 동안 벽 아래에서 하늘까지 천천히 고개를 들고 돌아온다
export const LOOK_AT = 2, LOOK_SEC = 8, LOOK_EYE = { x: riverX(GORGE_Z + 6), y: baseOf(GORGE_Z + 6) - WATER_DROP + 0.55, z: GORGE_Z + 6 };
export const lookUp = (t) => ({ k: ramp(0, 1.5, t) * (1 - ramp(6.5, LOOK_SEC, t)), pitch: 0.06 + 1.02 * ramp(1.7, 6.1, t) });
// 삼층석탑 앞: 늘 보던 자리에서 넓게 잡아 꼭대기가 위쪽 이야기 글 아래에 오게
export const TOWER_AT = 4, TOWER_SEC = PAUSES[TOWER_AT].sec, TOWER_EYE = (() => { const { s } = PAUSES[TOWER_AT], p = pointAt(LOOP, s), yaw = viewYaw(s, null, false); return { x: p.x - Math.sin(yaw) * 6.4, y: groundY(TOWER.x, TOWER.z) + 2.2, z: p.z - Math.cos(yaw) * 6.4, yaw, pitch: 0, fov: 62 }; })();
export const towerShot = (t) => ramp(0, 1.2, t) * (1 - ramp(TOWER_SEC - 1.2, TOWER_SEC, t));
// 물소리: 골짜기라 늘 들리고, 여울과 폭포 가까이에서 커지며 소에서는 잦아든다. x, z: 소리가 나는 쪽
export function waterAt(x, z) {
  const k = (o, near, far) => Math.min(1, Math.max(0, (far - Math.hypot(x - o.x, z - o.z)) / (far - near)));
  const all = [[0.4 - 0.22 * k(POOL, 8, 18), onRiver(z)], [k(RAPID, 7, 22), RAPID], [0.8 * k(FALLS, 11, 26), FALLS]];
  const [v, p] = all.reduce((a, b) => (b[0] > a[0] ? b : a));
  return { v, x: p.x, z: p.z };
}

// 걷는 동안 카메라가 지나는 자리(사람 뒤 6.4)와 가까운지. 여기에 나무가 있으면 화면이 막힌다
const CAMERA = Array.from({ length: 160 }, (_, i) => { const s = i * 1.5, p = pointAt(LOOP, s), a = viewYaw(s, null, false); return [p.x - Math.sin(a) * 6.4, p.z - Math.cos(a) * 6.4]; });
export const nearCamera = (x, z) => Math.min(...CAMERA.map(([a, b]) => Math.hypot(x - a, z - b)));
// 나무: 바위벽 턱과 꼭대기, 벽 아래 드문드문. 산책로와 볼거리 앞은 비운다. 늘 같은 자리
export const TREES = (() => {
  let s = 11; const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, out = [];
  for (let n = 0; n < 6000 && out.length < 210; n++) {
    const z = (rand() - 0.5) * 190, side = rand() < 0.5 ? W : E, kind = rand(), w = wallOf(z);
    const e = kind < 0.16 ? Math.min(8 + rand() * 1.4, w - 1) : kind < 0.42 ? w + 3 + rand() : w + 8 + rand() * 16, k = (kind < 0.42 ? 0.65 : 0.9) + rand() * 0.6, [x] = bank(side, z, e);
    if (kind < 0.16 && ([RAPID, POOL, REST, TOWER, SIGN].some((o) => Math.hypot(x - o.x, z - o.z) < 13) || z > 29 || z < -44)) continue;
    if (nearCamera(x, z) < 3.4 || nearestOn(LOOP, x, z).d < 3.8 || out.some((t) => Math.hypot(x - t.x, z - t.z) < 3.2)) continue;
    out.push({ x, z, k, pine: kind < 0.42 || rand() < 0.5 });
  }
  return out;
})();
// 저절로 걷는 한 바퀴. act = 발을 담근 뒤 지난 시간
// 명소만 보기: 간판 → 협곡 올려다보기 → 발 담그기 → 석탑. 사이의 길 [떠나는 s, 닿는 s] 은 안개로 덮고 건너뛴다
export const CUTS = [[14, sOf(bank(W, GORGE_Z)) - 7], [sOf(bank(W, GORGE_Z)) + 2, sOf([REST.x, REST.z]) - 7], [sOf([REST.x, REST.z]) + 2, sOf(bank(E, 26)) - 7]];
export const createWalk = (items, short) => makeWalk({
  loop: LOOP, stops: STOPS, items: ITEMS, pauses: PAUSES, restAt: sOf([REST.x, REST.z]), wait: WAIT, sit: SIT, view: viewYaw, after: (t, dt) => t + dt, ...(short && { cuts: CUTS }),
}, items);
