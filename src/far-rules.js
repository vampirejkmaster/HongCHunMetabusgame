// ⛰️ 9경에서 멀리 보이거나 내려다보이는 것의 모양: 겹겹의 산줄기, 위에서 본 나무 한 그루. THREE·화면을 쓰지 않는다 (시험: node tools/test-far.mjs)
import { noise } from './rock-rules.js';
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// 산줄기 한 겹의 점들 [x, y, z, t, 빛]. crest(az): 능선 높이, d: 능선까지의 거리, low: 밑동 높이, t: 0 밑동 ~ 1 능선, wide: 골짜기 사이의 너비(m)
// 앞뒤 산줄기를 뚫거나 앞의 강을 덮지 않게 모양은 d-14 ~ d 안에서만 움직이고, 산등성이와 골짜기는 빛(-1 그늘 ~ 1 햇빛)으로 나타낸다
export function rangeRows({ crest, d, low, seed = 0, wide = 17, cz = -10 }, N = 260, M = 9) {
  const rows = [], K = d / wide, wave = (az, t, k, s) => noise(Math.sin(az) * k + 50 + s, t, Math.cos(az) * k + 50);
  const spur = (az, t) => 1 - Math.min(1, 3 * Math.abs(wave(az + 0.05 * t, t * 0.7, K, seed) - 0.5)) + 0.45 * wave(az - 0.04 * t, t * 1.6, K * 2.6, seed + 4), step = wide * 0.09 / d;
  for (let j = 0; j <= M; j++) {
    const t = j / M, row = []; rows.push(row);
    for (let i = 0; i <= N; i++) {
      const az = i % N / N * 6.2832 - Math.PI, top = crest(az) + (j === M ? 0.9 * (wave(az, 0, d / 2.6, seed + 9) - 0.5) : 0), r = d - 12 * (1 - t) - 2 * (1 - t) * Math.min(1, spur(az, t));      // 이음매는 등 뒤(남쪽)에 둔다
      const light = Math.max(-1, Math.min(1, (spur(az + step, t) - spur(az - step, t)) * 1.5 + 0.35 * (spur(az, t) - 0.7)));
      row.push([Math.sin(az) * r, low + (top - low) * t, cz - Math.cos(az) * r, t, light]);
    }
  }
  return rows;
}
// 위에서 본 나무 한 그루(크기 1)의 울퉁불퉁한 만큼: 방향 (x, y, z) → 가운데에서 떨어진 거리
export const crownPush = (x, y, z, seed) => 0.94 + 0.5 * (noise(x * 1.9 + seed + 9, y * 1.9 + 9, z * 1.9 + 9) - 0.5) + 0.36 * (noise(x * 4.3 + 9, y * 4.3 + seed + 9, z * 4.3 + 9) - 0.5);
