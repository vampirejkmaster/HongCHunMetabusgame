// 🎪 장터 꾸미기의 계산: 땅 색, 둘레 나무·풀 자리, 천막 모양, 농산물 더미. THREE·화면을 쓰지 않는다 (시험: node tools/test-market-dress.mjs)
import { random } from './tree-rules.js';
import { tileNoise } from './texture-rules.js';

// yard: 밟혀 다져진 마당 [왼쪽, 오른쪽, 북쪽, 남쪽], walk: 걸어 다니는 끝 (bazaar.js·gmarket.js 의 자리와 같다)
export const LAND = {
  bazaar: { size: [170, 160], yard: [[-18, 18, -11, 15], [-22, 22, 11, 37]], walk: [-21, 21, -10, 36.5], inside: '#cdb58a', outside: '#93a862' },
  gmarket: { size: [170, 160], yard: [[-18, 18, -24, 40]], walk: [-17, 17, -22, 38.5], inside: '#8f9296', outside: '#8fa468' },
};
const out = ([l, r, n, s], x, z) => { const dx = Math.max(l - x, x - r), dz = Math.max(n - z, z - s); return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz); };      // 네모 밖으로 나간 거리(안은 음수)
const patch = tileNoise(83, 23, 23);
// 풀이 덮인 정도 0(마당)~1(풀밭). 경계는 들쭉날쭉하다
export function grassAt(id, x, z) { const e = Math.min(...LAND[id].yard.map((y) => out(y, x, z))) + 5 * (patch(x / 90, z / 90) - 0.5), t = Math.min(1, Math.max(0, (e + 0.5) / 3)); return t * t * (3 - 2 * t); }

// 나무 { x, z, k, r, round }: 걷는 곳에서 10m 넘게 떨어뜨려 뒤에서 따라오는 카메라를 가리지 않는다. 풀 포기는 마당 가장자리에
export function around(id) {
  const rand = random(id.length * 13 + 5), { walk, size } = LAND[id], trees = [], tufts = [];
  for (let i = 0; i < 4000 && trees.length < 90; i++) { const x = (rand() - 0.5) * 120, z = 12 + (rand() - 0.5) * 120, e = out(walk, x, z); if (e < 10 || e > 34 || Math.abs(z) > size[1] / 2 - 4 || trees.some((t) => Math.hypot(t.x - x, t.z - z) < 3.4)) continue; trees.push({ x, z, k: 1 + rand(), r: rand() * 6, round: rand() < 0.45 }); }
  for (let i = 0; i < 6000 && tufts.length < 260; i++) { const x = (rand() - 0.5) * 80, z = 12 + (rand() - 0.5) * 90, g = grassAt(id, x, z); if (g < 0.5 || out(walk, x, z) > 9) continue; tufts.push({ x, z, h: 0.16 + rand() * 0.24, r: rand() * 6 }); }
  const clear = (t) => id !== 'gmarket' || Math.abs(t.x) > 18 || t.z < 0 || t.z > 58;      // 시장 남쪽 끝에 서면 카메라가 z 53 까지 물러난다. 그 자리의 나무만 뺀다
  return { trees: trees.filter(clear), tufts };
}
// 줄무늬 천막 천: 가로 w, 뒤(높은 쪽) [y, z] 에서 앞(낮은 쪽) [y, z] 으로 늘어지고, 앞에는 물결 모양 자락이 달린다 → { pos, tone(줄무늬 0·1), index }
export function awning({ w, back, front, stripes = 7 }) {
  const fine = 4, nx = stripes * fine, rows = 5, pos = [], tone = [], index = [];
  for (let s = 0; s < stripes; s++) for (let j = 0; j <= rows + 1; j++) for (let i = 0; i <= fine; i++) {      // 줄마다 점을 따로 두어 색이 번지지 않게
    const u = (s * fine + i) / nx, t = Math.min(1, j / rows), hang = j > rows ? 0.13 + 0.1 * Math.sin(Math.PI * i / fine) : 0;
    pos.push((u - 0.5) * w, back[0] + (front[0] - back[0]) * t - 0.09 * Math.sin(Math.PI * t) * (0.6 + 0.4 * Math.sin(Math.PI * u)) - hang, back[1] + (front[1] - back[1]) * t + (j > rows ? 0.02 : 0)); tone.push(s % 2);
    if (i < fine && j <= rows) { const a = s * (rows + 2) * (fine + 1) + j * (fine + 1) + i; index.push(a, a + fine + 1, a + 1, a + 1, a + fine + 1, a + fine + 2); }
  }
  return { pos, tone, index };
}
// 상자에 수북이 쌓인 농산물 [x, y, z, 돌린 각도]. 아래부터 3×3, 2×2, 1
const SHAPE = { corn: [0.21, 0.065, 0.065], cucumber: [0.2, 0.05, 0.05], carrot: [0.19, 0.05, 0.05], potato: [0.11, 0.085, 0.09], garlic: [0.075, 0.07, 0.075], cabbage: [0.15, 0.13, 0.15], pumpkin: [0.15, 0.1, 0.15], spinach: [0.13, 0.08, 0.13], greenonion: [0.24, 0.04, 0.04] };
export const cropShape = (id) => SHAPE[id] ?? SHAPE.potato;
export function heap(n, seed) {
  const rand = random(seed + 3), all = [];
  for (const [m, y] of [[3, 0], [2, 0.1], [1, 0.19]]) for (let i = 0; i < m * m; i++) all.push([(i % m - (m - 1) / 2) * 0.16 + (rand() - 0.5) * 0.03, y, (Math.floor(i / m) - (m - 1) / 2) * 0.15 + (rand() - 0.5) * 0.03, (rand() - 0.5) * 0.9]);
  return all.slice(0, Math.max(1, Math.min(all.length, Math.round(n))));
}
