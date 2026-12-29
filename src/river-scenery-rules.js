// ⛰️ 홍천강 낚시터 둘레의 계산: 땅 끝을 가리는 산, 산굽이로 돌아 나가는 강, 덤불·자갈밭·숲 자리. 분위기만 본뜬 것이고 실제 지형이 아니다. THREE·화면을 쓰지 않는다 (시험: node tools/test-river-scenery.mjs)
// 물속·수심·돌바닥·쏘가리 자리는 fish-river-rules.js 의 것이고 여기서 바꾸지 않는다. 걸을 수 있는 곳에는 부딪히는 것을 놓지 않는다
import { random } from './tree-rules.js';
import { noise } from './rock-rules.js';
import { REACH, X0, X1, midOf, halfOf } from './fish-river-rules.js';

// high: 산 높이(m), steep: 산자락의 너비(좁을수록 가파르다), pine: 산의 소나무 비율, trees: 산의 나무 수, crags: 건너편 바위벼랑 { x, z, s: [너비, 높이, 두께], r }
// willows·poplars: 버드나무와 미루나무 수, mossy: 이끼 낀 큰 바위 수, plumes: 갈대에 물억새 이삭을 단다, bush: 덤불 크기
export const SCENE = {
  down: { high: 25, steep: 50, pine: 0.3, trees: 280, bushes: 40, pebbles: 320, reeds: 64, south: 6, willows: 6, poplars: 9, plumes: true, crags: [] },
  up: { high: 50, steep: 32, pine: 0.88, trees: 420, bushes: 70, bush: 0.75, pebbles: 200, reeds: 4, south: 20, mossy: 9, crags: [{ x: -34, z: -88, s: [13, 26, 9], r: 0.8 }, { x: -48, z: -89, s: [12, 20, 9], r: 2.5 }, { x: 52, z: -88, s: [14, 22, 9], r: 1.7 }] },
  mid: { high: 36, steep: 36, pine: 0.6, trees: 340, bushes: 46, pebbles: 260, reeds: 26, south: 12, crags: [{ x: 30, z: -87, s: [15, 24, 9], r: 0.3 }, { x: 47, z: -90, s: [12, 30, 9], r: 1.4 }, { x: 61, z: -87, s: [11, 18, 8], r: 2.2 }, { x: 17, z: -86, s: [8, 11, 6], r: 0.9 }] },
};
export const EDGE = { x: 102, north: -84, south: 96, water: 150 };      // 여기부터 산이 솟는다. 농부가 땅 끝에 서도 뒤의 카메라(20m)가 산속에 들어가지 않는 거리다. water: 물을 그리는 끝
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// 땅 밖(|x| > 95)의 강은 동쪽은 북으로, 서쪽은 남으로 휘어 산 뒤로 사라진다. 땅 안에서는 원래 강과 똑같다. 넓은 강은 더 빨리 휘어야 산에 가려진다
export const farMid = (id, x) => midOf(REACH[id], x) - Math.sign(x) * Math.max(0, Math.abs(x) - X1) ** 2 / (REACH[id].hw > 20 ? 42 : 60);
export function hillAt(id, x, z) {
  const S = SCENE[id], out = Math.max(Math.abs(x) - EDGE.x, EDGE.north - z, z - EDGE.south), bank = Math.abs(z - farMid(id, x)) - halfOf(REACH[id], x);
  if (out <= 0 || bank <= 7) return 0;
  return S.high * ramp(0, S.steep, out) * ramp(7, 27, bank) * (0.55 + 0.9 * noise(x * 0.028 + 40, 2, z * 0.028 + 40)) + 1.2 * ramp(0, 14, out) * ramp(8, 20, bank) * noise(x * 0.2 + 40, 7, z * 0.2 + 40);
}
// 땅을 두르는 고리: 안쪽 네모(x ±94, z -83 ~ 95)에서 바깥으로 85m. 산이 솟기 전에 시작해야 땅과 산 사이가 벌어지지 않는다. 점은 [x, y, z] 의 줄
export const RINGS = [0, 8, 14, 21, 29, 38, 48, 60, 72, 85];
export function ringRows(id, n = 200) {
  return RINGS.map((o) => Array.from({ length: n + 1 }, (_, i) => {
    const a = i % n / n * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), r = Math.min(94 / Math.max(1e-6, Math.abs(s)), 89 / Math.max(1e-6, Math.abs(c))) + o, x = s * r, z = 6 + c * r;
    return [x, hillAt(id, x, z) - 0.03, z];
  }));
}
// 물 그물(riverGrid)의 양쪽 끝을 산굽이까지 잇는다. 원래 점은 그대로 두고 뒤에 덧붙인다
export function extendGrid(id, { pos, flow, index }) {
  const R = REACH[id], P = pos.slice(), F = flow.slice(), I = index.slice(), nz = P.findIndex((v, i) => i % 2 === 0 && i > 0 && v !== P[0]) / 2 - 1, cols = 16;
  for (const side of [1, -1]) {
    let before = side > 0 ? P.length / 2 - nz - 1 : 0; if (side > 0) before = pos.length / 2 - nz - 1; const end = before;
    for (let k = 1; k <= cols; k++) {
      const x = side * (X1 + (EDGE.water - X1) * k / cols), lean = (farMid(id, x + 0.5) - farMid(id, x - 0.5)), now = P.length / 2;
      for (let j = 0; j <= nz; j++) { const q = (end + j) * 4, v = Math.hypot(F[q], F[q + 1]) / Math.hypot(1, lean); P.push(x, farMid(id, x) + halfOf(R, x) * (2 * j / nz - 1)); F.push(v, v * lean, F[q + 2] * (1 - k / cols), F[q + 3]); }
      for (let j = 0; j < nz; j++) { const [a, b] = side > 0 ? [before + j, now + j] : [now + j, before + j]; I.push(a, a + 1, b, b, a + 1, b + 1); }
      before = now;
    }
  }
  return { pos: P, flow: F, index: I };
}
// 놓을 것들. bushes: 낮은 덤불, pebbles: 굽이 안쪽 자갈밭, reeds: 물가 갈대 무리, south: 남쪽 땅 끝의 나무(걸을 수 없는 곳), hills: 산의 나무
export function scenery(id) {
  const S = SCENE[id], R = REACH[id], rand = random(907 + id.charCodeAt(0)), half = (x) => halfOf(R, x), mid = (x) => midOf(R, x), side = () => (rand() < 0.5 ? -1 : 1);
  const bushes = [], pebbles = [], reeds = [], hills = [];
  while (bushes.length < S.bushes) { const x = X0 + 6 + rand() * (X1 - X0 - 12), s = side(), z = mid(x) + s * (half(x) + 5 + rand() * 26); if (z > 90 || z < -80 || (s > 0 && Math.hypot(x + 14, z - mid(-14) - half(-14) - 8) < 10)) continue; bushes.push({ x, z, k: (0.4 + rand() * 0.4) * (S.bush ?? 1), r: rand() * 6 }); }      // 매점 앞은 비운다
  while (pebbles.length < S.pebbles) { const x = X0 + 6 + rand() * (X1 - X0 - 12), s = side(), w = barAt(id, x, s); if (w < 0.6) continue; pebbles.push({ x, z: mid(x) + s * (half(x) + 0.3 + rand() * w), k: 0.08 + rand() ** 2 * 0.26, r: rand() * 6 }); }
  for (let n = 0; n < S.reeds; n++) { const x = X0 + 6 + rand() * (X1 - X0 - 12), s = side(); for (let i = 0; i < 5; i++) { const px = x + (rand() - 0.5) * 2.6; reeds.push({ x: px, z: mid(px) + s * (half(px) + 0.5 + rand() * 1.6), h: 1.1 + rand() * 0.9, r: rand() * 6 }); } }
  const south = Array.from({ length: S.south }, (_, i) => ({ x: X0 + 8 + (i + rand()) * (X1 - X0 - 16) / S.south, z: 72 + rand() * 20, k: 1 + rand() * 0.9, round: i % 3 !== 0, r: rand() * 6 }));
  // 걸을 수 있는 곳에 서는 큰 것: 물가에서 10m 넘게, 매점과 첫 자리에서 떨어뜨린다. 부딪히므로 blockers 로 solids 에 넣는다
  const big = (n, make) => { const out = []; for (let i = 0; i < 4000 && out.length < n; i++) { const x = -70 + rand() * 140, s = side(), z = mid(x) + s * (half(x) + 11.5 + rand() * 9), o = make(x, z); if (Math.abs(x + 11) < 20 && s > 0 || [...out, ...taken].some((q) => Math.hypot(q.x - x, q.z - z) < 13)) continue; out.push(o); } taken.push(...out); return out; }, taken = [];
  const willows = big(S.willows ?? 0, (x, z) => ({ x, z, k: 0.9 + rand() * 0.35, r: rand() * 6 })), mossy = big(S.mossy ?? 0, (x, z) => ({ x, z, k: 1.1 + rand() * 0.9, r: rand() * 6 }));
  const poplars = Array.from({ length: S.poplars ?? 0 }, (_, i) => ({ x: X0 + 10 + (i + rand() * 0.6) * (X1 - X0 - 20) / S.poplars, z: 69 + rand() * 12, k: 0.9 + rand() * 0.5, r: rand() * 6 }));
  // y 는 둘레에서 가장 낮은 땅: 비탈에서도 밑동이 뜨지 않는다. 벼랑처럼 가파른 곳은 비운다
  for (let n = 0; n < 6000 && hills.length < S.trees; n++) { const a = rand() * Math.PI * 2, o = 8 + rand() ** 1.3 * 50, s = Math.sin(a), c = Math.cos(a), r = Math.min(94 / Math.abs(s), 89 / Math.abs(c)) + o, x = s * r, z = 6 + c * r, k = 1.05 + rand() * 0.95, y0 = hillAt(id, x, z), y = Math.min(y0, ...[[k, 0], [-k, 0], [0, k], [0, -k]].map(([u, v]) => hillAt(id, x + u, z + v))); if (y0 > 0.8 && y0 - y < 1.8 * k) hills.push({ x, y, z, k, pine: rand() < S.pine, r: rand() * 6 }); }
  return { bushes, pebbles, reeds, south, hills, willows, mossy, poplars, crags: S.crags };
}
export const blockers = (at) => [...at.willows.map((o) => ({ x: o.x, z: o.z, r: 0.45 * o.k })), ...at.mossy.map((o) => ({ x: o.x, z: o.z, r: 0.9 * o.k }))];      // 부딪히는 것 { x, z, r }
// 자갈밭의 너비(m): 강이 휘는 안쪽 물가가 넓다. side: 1 남쪽, -1 북쪽
export const barAt = (id, x, side) => { const R = REACH[id]; return 5 * ramp(0.35, 0.9, -side * Math.sin(R.k * x)); };
