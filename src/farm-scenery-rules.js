// 🚜 내 농장 둘레의 계산: 둘러싼 산, 길, 나무·덤불·바위·꽃·풀 자리, 연못 모양. 분위기만 본뜬 것이고 실제 지형이 아니다. THREE·화면을 쓰지 않는다 (시험: node tools/test-farm-scenery.mjs)
// 좌표는 농장 한가운데(x 0)가 기준이다. 밭·울타리 자리는 myfarm.js 의 것이고 여기서 바꾸지 않는다
import { random } from './tree-rules.js';
import { noise } from './rock-rules.js';

export const YARD = { x: 13, north: -24, south: 15 };                // 울타리
export const EDGE = { x: 42, north: -52, south: 46 };                // 여기부터 산이 솟는다. 울타리에 선 농부 뒤의 카메라(26m)가 산속에 들어가지 않는 거리다
export const HILL = { high: 27, steep: 34, trees: 260, pine: 0.55 };
export const POND = { x: -10.2, z: 5, r: 2.1 };
export const BARN = { x: 8.5, z: -21, w: 5, d: 3.6 };
export const JARS = { x: -9.6, z: -21.4 };
export const SCARECROW = { x: 10.6, z: 1 };
const HX = EDGE.x - 2, HZ = (EDGE.south - EDGE.north) / 2 - 2, CZ = (EDGE.south + EDGE.north) / 2;
export const LAND = { w: HX * 2, d: HZ * 2, z: CZ };                 // 누르면 걸어가는 평평한 땅
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// 대문에서 남쪽으로 굽어 나가 산 사이로 사라지는 길의 가운데 x
export const roadX = (z) => 9 * ramp(20, 74, z) + 1.2 * Math.sin((z - 15) / 9) * ramp(16, 30, z);
export function hillAt(x, z) {
  const out = Math.max(Math.abs(x) - EDGE.x, EDGE.north - z, z - EDGE.south); if (out <= 0) return 0;
  const pass = z > 0 ? 0.42 + 0.58 * ramp(4, 22, Math.abs(x - roadX(z))) : 1;      // 길이 나가는 쪽은 낮은 고개
  return pass * HILL.high * ramp(0, HILL.steep, out) * (0.5 + 1 * noise(x * 0.035 + 40, 2, z * 0.035 + 40));
}
// 땅을 두르는 고리. 점은 [x, y, z] 의 줄. 산이 솟기 전에 시작해 땅과 산 사이가 벌어지지 않는다
export const RINGS = [0, 6, 12, 19, 27, 36, 46, 58];
export function ringRows(n = 128) {
  return RINGS.map((o) => Array.from({ length: n + 1 }, (_, i) => {
    const a = i % n / n * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), r = Math.min(HX / Math.max(1e-6, Math.abs(s)), HZ / Math.max(1e-6, Math.abs(c))), x = s * (r + o), z = CZ + c * (r + o);
    return [x, hillAt(x, z) - 0.03, z];
  }));
}
// 연못 물가의 반지름: 둥글되 조금 찌그러졌다
export const pondR = (a) => POND.r * (1 + 0.09 * Math.sin(2 * a + 0.6) + 0.05 * Math.sin(3 * a + 2));
// 농장에서 연못으로 가는 물이 아니라 바람에 천천히 도는 물. water.js 의 grid 모양. deep: 가운데로 갈수록 깊다
export function pondGrid(rings = 6, n = 28) {
  const pos = [POND.x, POND.z], flow = [0.1, 0.06, 0, 1], index = [];
  for (let j = 1; j <= rings; j++) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = pondR(a) * j / rings; pos.push(POND.x + Math.sin(a) * r, POND.z + Math.cos(a) * r); flow.push(0.1, 0.06, 0, 1 - (j / rings) ** 2); }
  const at = (j, i) => 1 + (j - 1) * n + i % n;
  for (let i = 0; i < n; i++) { index.push(0, at(1, i), at(1, i + 1)); for (let j = 1; j < rings; j++) index.push(at(j, i), at(j + 1, i), at(j, i + 1), at(j, i + 1), at(j + 1, i), at(j + 1, i + 1)); }
  return { pos, flow, index };
}
const inYard = (x, z, pad) => Math.abs(x) < YARD.x + pad && z > YARD.north - pad && z < YARD.south + pad;
export const onRoad = (x, z, pad = 0) => z > YARD.south - 6 && Math.abs(x - roadX(z)) < 2.2 + pad;
// 울타리 안에서 꾸며도 되는 가장자리: 밭·헛간 앞·연못·장독대·허수아비를 비운다
export const verge = (x, z) => Math.abs(x) > 8.6 && Math.abs(x) < 12.5 && z > YARD.north + 0.7 && z < YARD.south - 0.7 && Math.hypot(x - POND.x, z - POND.z) > POND.r + 1.1 && Math.hypot(x - JARS.x, z - JARS.z) > 2.6 && Math.hypot(x - SCARECROW.x, z - SCARECROW.z) > 1.3 && !(x > 5 && z < -15.5);
export function scenery() {
  const rand = random(20261219), trees = [], bushes = [], rocks = [], flowers = [], tufts = [], hills = [];
  const outside = (pad, road) => { for (;;) { const x = (rand() * 2 - 1) * (EDGE.x - 3), z = EDGE.north + 3 + rand() * (EDGE.south - EDGE.north - 6); if (!inYard(x, z, pad) && !onRoad(x, z, road)) return { x, z }; } };
  // 나무는 네다섯 그루씩 모여 선다. 남쪽은 처음 보는 카메라가 있는 곳이라 비운다
  for (let n = 0; n < 4000 && trees.length < 34; n++) { const p = outside(3.5, 3); if (p.z > 4 && Math.abs(p.x) < 17 || trees.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < 3.4) || (trees.length > 7 && !trees.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < 8))) continue; trees.push({ ...p, k: 0.85 + rand() * 0.6, r: rand() * 6, round: rand() < 0.55 }); }
  for (const x of [-11.2, 11.2]) trees.push({ x, z: YARD.south - 2.5, k: 0.62, r: x, round: true });      // 대문 양옆의 그늘
  while (bushes.length < 24) bushes.push({ ...outside(1.6, 1.4), k: 0.55 + rand() * 0.6, r: rand() * 6 });
  while (rocks.length < 16) rocks.push({ ...outside(1.6, 1.4), k: 0.3 + rand() ** 2 * 0.9, r: rand() * 6 });
  while (flowers.length < 70) { const p = outside(0.6, 0.6); if (Math.abs(p.x) < 24 && Math.abs(p.z + 4) < 27) for (let i = 0; i < 5; i++) flowers.push({ x: p.x + (rand() - 0.5) * 1.6, z: p.z + (rand() - 0.5) * 1.6, k: 0.8 + rand() * 0.5, r: rand() * 6, c: Math.floor(rand() * 4) }); }
  const edge = () => { for (;;) { const x = (rand() < 0.5 ? -1 : 1) * (8.6 + rand() * 3.9), z = YARD.north + 0.7 + rand() * (YARD.south - YARD.north - 1.4); if (verge(x, z)) return { x, z }; } };
  for (let i = 0; i < 60; i++) flowers.push({ ...edge(), k: 0.75 + rand() * 0.45, r: rand() * 6, c: Math.floor(rand() * 4) });
  for (let i = 0; i < 9; i++) bushes.push({ ...edge(), k: 0.32 + rand() * 0.22, r: rand() * 6 });
  for (let i = 0; i < 60; i++) tufts.push({ ...edge(), k: 0.7 + rand() * 0.6, r: rand() * 6 });
  for (let i = 0; i < 170; i++) tufts.push({ ...outside(0.4, 0.2), k: 0.8 + rand() * 0.9, r: rand() * 6 });
  const shore = Array.from({ length: 15 }, (_, i) => { const a = (i + rand() * 0.5) / 15 * Math.PI * 2, r = pondR(a) + 0.12 + rand() * 0.16; return { x: POND.x + Math.sin(a) * r, z: POND.z + Math.cos(a) * r, k: 0.2 + rand() * 0.2, r: rand() * 6 }; });
  const reeds = Array.from({ length: 16 }, () => { const a = 3.4 + rand() * 1.9, r = pondR(a) - 0.1 - rand() * 0.3; return { x: POND.x + Math.sin(a) * r, z: POND.z + Math.cos(a) * r, h: 0.8 + rand() * 0.6, r: rand() * 6 }; });      // 물풀은 울타리 쪽 물가에
  const pads = Array.from({ length: 7 }, (_, i) => { const a = i * 2.4 + 0.5, r = 0.5 + 0.17 * i; return { x: POND.x + Math.sin(a) * r, z: POND.z + Math.cos(a) * r, k: 0.2 + rand() * 0.12, r: rand() * 6, bloom: i % 3 === 1 }; });
  // y 는 둘레에서 가장 낮은 땅: 비탈에서도 밑동이 뜨지 않는다
  for (let n = 0; n < 6000 && hills.length < HILL.trees; n++) { const a = rand() * Math.PI * 2, o = 7 + rand() ** 1.25 * 36, s = Math.sin(a), c = Math.cos(a), r = Math.min(HX / Math.abs(s), HZ / Math.abs(c)) + o, x = s * r, z = CZ + c * r, k = 1.2 + rand() * 0.95, y0 = hillAt(x, z), y = Math.min(y0, ...[[k, 0], [-k, 0], [0, k], [0, -k]].map(([u, v]) => hillAt(x + u, z + v))); if (y0 > 0.7 && y0 - y < 1.8 * k && !onRoad(x, z, 2.5)) hills.push({ x, y, z, k, r: rand() * 6, pine: rand() < HILL.pine }); }
  return { trees, bushes, rocks, flowers, tufts, shore, reeds, pads, hills };
}
