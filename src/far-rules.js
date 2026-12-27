// ⛰️ 9경에서 멀리 보이거나 내려다보이는 것의 모양: 겹겹의 산줄기, 위에서 본 나무 한 그루. THREE·화면을 쓰지 않는다 (시험: node tools/test-far.mjs)
import { noise } from './rock-rules.js';
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// 산줄기 한 겹의 점들. crest(az): 능선 높이, d: 능선까지의 거리, low: 밑동 높이, depth: 밑동이 앞으로 나온 만큼, fold: 골짜기의 깊이(m)
// 능선에서 앞으로 뻗은 작은 산등성이와 골짜기가 번갈아 나오고, 능선은 나무 꼭대기처럼 잘게 오르내린다. 줄마다 t = 0 밑동 ~ 1 능선
export function rangeRows({ crest, d, low, depth = 34, fold = 26, seed = 0, wide = 17, cz = -10 }, N = 260, M = 9) {
  const rows = [], K = d / wide, wave = (az, t, k, s) => noise(Math.sin(az) * k + 50 + s, t, Math.cos(az) * k + 50);
  for (let j = 0; j <= M; j++) {
    const t = j / M, row = []; rows.push(row);
    for (let i = 0; i <= N; i++) {
      const az = i % N / N * 6.2832 - Math.PI,      // 이음매는 등 뒤(남쪽)에 둔다
        top = crest(az) + 0.9 * (wave(az, 0, d / 2.6, seed + 9) - 0.5) * (j === M ? 1 : 0), spur = 1 - Math.min(1, 3.4 * Math.abs(wave(az, t * 0.8, K, seed) - 0.5));
      const r = d - depth * (1 - t) - fold * (spur - 0.4) * (1 - ramp(0.5, 1, t)) - fold * 0.5 * (wave(az, t * 2, K * 2.7, seed + 4) - 0.5) * (1 - t);
      row.push([Math.sin(az) * r, low + (top - low) * t ** 1.12, cz - Math.cos(az) * r, t]);
    }
  }
  return rows;
}
// 위에서 본 나무 한 그루(크기 1)의 울퉁불퉁한 만큼: 방향 (x, y, z) → 가운데에서 떨어진 거리
export const crownPush = (x, y, z, seed) => 0.94 + 0.5 * (noise(x * 1.9 + seed + 9, y * 1.9 + 9, z * 1.9 + 9) - 0.5) + 0.36 * (noise(x * 4.3 + 9, y * 4.3 + seed + 9, z * 4.3 + 9) - 0.5);
