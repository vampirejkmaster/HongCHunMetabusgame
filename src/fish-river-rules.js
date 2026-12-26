// 🏞️ 홍천강 낚시터의 계산: 강 모양, 물의 흐름, 돌·갈대·나무 자리. THREE·화면을 쓰지 않는다 (시험: node tools/test-fish-river.mjs)
import { makeFlow } from './water-rules.js';
import { random } from './tree-rules.js';

// 구간마다 강 모양과 분위기. A·k: 굽이, hw: 강폭의 절반, flow: 물살
export const REACH = {
  down: { name: '홍천강 하류', A: 6, k: 0.05, hw: 22, grass: '#8fae6a', water: '#6fb3b8', deep: '#3f8388', flow: 0.15, rocks: 5, reeds: 60, pines: 10 },
  mid: { name: '홍천강 중류', A: 7, k: 0.07, hw: 17, grass: '#7fa05a', water: '#5fa7bf', deep: '#35788f', flow: 0.4, rocks: 16, reeds: 30, pines: 24 },
  up: { name: '홍천강 상류', A: 5, k: 0.11, hw: 12, grass: '#6f9450', water: '#58a3c9', deep: '#2f6f94', flow: 0.9, rocks: 34, reeds: 10, pines: 50 },
};
export const X0 = -95, X1 = 95;
export const midOf = (R, x) => R.A * Math.sin(R.k * x);                             // 강 가운데 선의 z
export const halfOf = (R, x) => R.hw * (1 + 0.18 * Math.sin(x * 0.13 + 1));
export const edgeOf = (R, x, z) => Math.abs(z - midOf(R, x)) - halfOf(R, x);        // 물가에서 떨어진 거리(물속은 음수)

// 돌 { x, z, k, wet }, 갈대 { x, z, h, r }, 나무 { x, z, k, round }. 나무는 모두 북쪽 건너편 땅에 선다
export function layout(id) {
  const R = REACH[id], rand = random(11 + id.length * 7 + id.charCodeAt(0)), along = (m) => X0 + m + rand() * (X1 - X0 - 2 * m), side = () => (rand() < 0.5 ? -1 : 1);
  const rocks = Array.from({ length: R.rocks }, () => { const x = along(10), wet = rand() < 0.65, h = halfOf(R, x); return { x, z: midOf(R, x) + (wet ? (rand() - 0.5) * 2 * (h - 0.8) : side() * (h + 1.5 + rand() * 3)), k: 0.4 + rand() * 0.8, wet, r: rand() * 6 }; });
  const reeds = Array.from({ length: R.reeds }, () => { const x = along(5); return { x, z: midOf(R, x) + side() * (halfOf(R, x) + 0.5 + rand() * 1.8), h: 1 + rand() * 0.8, r: rand() * 6 }; });
  const trees = Array.from({ length: R.pines + 20 }, (_, i) => { const x = along(5), far = i >= R.pines; return { x, z: midOf(R, x) - halfOf(R, x) - (far ? 22 + rand() * 24 : 4 + rand() * 18), k: 1 + rand() * 1.2, round: !far && i % 3 === 2, r: rand() * 6 }; });
  const gravel = Array.from({ length: 220 }, () => { const x = along(5); return { x, z: midOf(R, x) + side() * (halfOf(R, x) + rand() * 1.8), k: 0.07 + rand() ** 2 * 0.24, r: rand() * 6 }; });
  return { rocks, reeds, trees, gravel };
}
// 강을 덮는 그물 (water.js 의 flowWater 가 쓴다): 물가 선에 꼭 맞고, 자리마다 흐름·거품·깊이가 있다
export function riverGrid(R, rocks) {
  const line = Array.from({ length: 96 }, (_, i) => { const x = X0 + (X1 - X0) * i / 95; return [x, midOf(R, x)]; });
  const lean = (x) => 1 / Math.hypot(1, R.A * R.k * Math.cos(R.k * x)), at = makeFlow({ line, half: (x) => halfOf(R, x) * lean(x), rocks: rocks.filter((o) => o.wet).map((o) => ({ x: o.x, z: o.z, r: o.k })), shelf: R.hw * 0.45 });
  const nx = 170, nz = Math.round(R.hw * 1.7), white = Math.min(1, 0.35 + R.flow), pos = [], flow = [], index = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const x = X0 + (X1 - X0) * i / nx, z = midOf(R, x) + halfOf(R, x) * (2 * j / nz - 1), f = at(x, z), a = i * (nz + 1) + j;
    pos.push(x, z); flow.push(f.vx, f.vz, f.foam * white, f.deep); if (i < nx && j < nz) index.push(a, a + 1, a + nz + 1, a + nz + 1, a + 1, a + nz + 2);
  }
  return { pos, flow, index };
}
