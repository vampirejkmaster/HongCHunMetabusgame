// 🏞️ 홍천강 낚시터의 계산: 강 모양, 물의 흐름, 돌·갈대·나무 자리. THREE·화면을 쓰지 않는다 (시험: node tools/test-fish-river.mjs)
import { makeFlow } from './water-rules.js';
import { random } from './tree-rules.js';
import { noise } from './rock-rules.js';
import { spotsOf, rocksWith, riffleAt, poolAt } from './sogari-den-rules.js';

// 구간마다 강 모양과 분위기. A·k: 굽이, hw: 강폭의 절반, flow: 물살
export const REACH = {
  down: { name: '홍천강 하류', A: 6, k: 0.05, hw: 22, grass: '#8fae6a', water: '#86c4c2', deep: '#5a9fa4', flow: 0.15, rocks: 10, reeds: 60, pines: 10 },
  mid: { name: '홍천강 중류', A: 7, k: 0.07, hw: 17, grass: '#7fa05a', water: '#7cc0cc', deep: '#4d93ad', flow: 0.4, rocks: 34, reeds: 30, pines: 24 },
  up: { name: '홍천강 상류', A: 5, k: 0.11, hw: 12, grass: '#6f9450', water: '#7fc6d6', deep: '#478fb2', flow: 0.9, rocks: 90, reeds: 10, pines: 50 },
};
export const X0 = -95, X1 = 95;
export const midOf = (R, x) => R.A * Math.sin(R.k * x);                             // 강 가운데 선의 z
export const halfOf = (R, x) => R.hw * (1 + 0.18 * Math.sin(x * 0.13 + 1));
export const edgeOf = (R, x, z) => Math.abs(z - midOf(R, x)) - halfOf(R, x);        // 물가에서 떨어진 거리(물속은 음수)

// 수심(m): 여울은 얕고, 소는 깊고, 물가에서 가운데로 갈수록 깊어진다. 걷기와 루어가 함께 쓴다. 측정값이 아니라 게임에 맞춘 값이다
export const DEPTH = { down: { riffle: 0.6, run: 2, pool: 5 }, mid: { riffle: 0.5, run: 1.5, pool: 3.5 }, up: { riffle: 0.3, run: 1, pool: 2.5 } };
export function bedDepth(id, x, z) {
  const R = REACH[id], D = DEPTH[id], e = -edgeOf(R, x, z); if (e <= 0) return 0;
  const t = Math.min(1, e / (halfOf(R, x) * 0.6)), mid = D.run + (D.riffle - D.run) * riffleAt(id, x) + (D.pool - D.run) * poolAt(id, x);
  return mid * t * t * (3 - 2 * t) * (1 - 0.15 * noise(x * 0.3, 3, z * 0.3));
}
// 버튼으로 던지는 거리(m). power: 힘 게이지 0~1, wet(d): 그 거리가 물인가. 물이 아니면 0. 끝까지 채웠는데 그 자리가 땅이면 거기서 가장 가까운 물로 옮긴다
export const CAST = { least: 3, most: 30, full: 0.99 };
export function castReach(power, wet) {
  const far = Math.min(CAST.most - 0.01, CAST.least + (CAST.most - CAST.least) * power);      // 0.01: 딱 30이면 반올림 때문에 '너무 멀어요'에 걸릴 수 있다
  if (power < CAST.full) return wet(far) ? far : 0;
  for (let d = far; d >= CAST.least; d -= 0.5) if (wet(d)) return d;
  return 0;
}
export const CHEST = 1;                                                              // 아무리 깊어도 가슴까지만 잠긴다(m)
// 부딪히는 것 { x, z, r }: 나무 밑동과 큰 돌. 작은 돌은 밟고 지나간다
export const solidsIn = (at) => [...at.trees.map((t) => ({ x: t.x, z: t.z, r: 0.3 * t.k })), ...at.rocks.filter((o) => o.k > 0.75).map((o) => ({ x: o.x, z: o.z, r: o.k * 0.85 }))];

// 돌 { x, z, k, wet }, 갈대 { x, z, h, r }, 나무 { x, z, k, round }. 나무는 모두 북쪽 건너편 땅에 선다
export function layout(id) {
  const R = REACH[id], rand = random(11 + id.length * 7 + id.charCodeAt(0)), along = (m) => X0 + m + rand() * (X1 - X0 - 2 * m), side = () => (rand() < 0.5 ? -1 : 1);
  const rocks = Array.from({ length: R.rocks }, () => { const x = along(10), wet = rand() < 0.65, h = halfOf(R, x); return { x, z: midOf(R, x) + (wet ? (rand() - 0.5) * 2 * (h - 0.8) : side() * (h + 1.5 + rand() * 3)), k: 0.4 + rand() * 0.8, wet, r: rand() * 6 }; });
  const reeds = Array.from({ length: R.reeds }, () => { const x = along(5); return { x, z: midOf(R, x) + side() * (halfOf(R, x) + 0.5 + rand() * 1.8), h: 1 + rand() * 0.8, r: rand() * 6 }; });
  const trees = Array.from({ length: R.pines * 2 + 40 }, (_, i) => { const x = along(5), far = i >= R.pines * 2; return { x, z: midOf(R, x) - halfOf(R, x) - (far ? 24 + rand() * 24 : 4 + rand() ** 1.5 * 20), k: 1 + rand() * 1.2, round: !far && i % 3 === 2, r: rand() * 6 }; });
  const gravel = Array.from({ length: 220 }, () => { const x = along(5); return { x, z: midOf(R, x) + side() * (halfOf(R, x) + rand() * 1.8), k: 0.07 + rand() ** 2 * 0.24, r: rand() * 6 }; });
  const mid = (x) => midOf(R, x), half = (x) => halfOf(R, x), spots = spotsOf(id, mid, half);      // 쏘가리 자리
  return { rocks: rocksWith(id, rocks, spots, mid, half), reeds, trees, gravel, spots };
}
// 강을 덮는 그물 (water.js 의 flowWater 가 쓴다): 물가 선에 꼭 맞고, 자리마다 흐름·거품·깊이가 있다. 여울은 얕고 빠르고 희며, 소는 깊고 느리다
export function riverGrid(id, rocks) {
  const R = REACH[id];
  const line = Array.from({ length: 96 }, (_, i) => { const x = X0 + (X1 - X0) * i / 95; return [x, midOf(R, x)]; });
  const lean = (x) => 1 / Math.hypot(1, R.A * R.k * Math.cos(R.k * x)), at = makeFlow({ line, half: (x) => halfOf(R, x) * lean(x), rocks: rocks.filter((o) => o.wet).map((o) => ({ x: o.x, z: o.z, r: o.k })), shelf: R.hw * 0.45 });
  const nx = 170, nz = Math.round(R.hw * 1.7), white = Math.min(1, 0.35 + R.flow), pos = [], flow = [], index = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const x = X0 + (X1 - X0) * i / nx, z = midOf(R, x) + halfOf(R, x) * (2 * j / nz - 1), f = at(x, z), wavy = R.flow * 0.6 * Math.max(0, noise(x * 0.07, 5, z * 0.16) - 0.45), fast = riffleAt(id, x), slow = poolAt(id, x), v = 1 + 0.9 * fast - 0.55 * slow, a = i * (nz + 1) + j;
    pos.push(x, z); flow.push(f.vx * v, f.vz * v, Math.min(1, (f.foam * white + wavy * f.deep) * (1 - 0.6 * slow) + fast * (0.02 + 0.17 * noise(x * 0.4, 9, z * 0.7))), f.deep * (1 - 0.6 * fast) * (0.75 + 0.25 * slow)); if (i < nx && j < nz) index.push(a, a + 1, a + nz + 1, a + nz + 1, a + 1, a + nz + 2);
  }
  return { pos, flow, index };
}
