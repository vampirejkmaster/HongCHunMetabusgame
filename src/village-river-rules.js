// 🏞️ 면 마을 냇물의 계산: 실제 하천 모양 안에 그물을 치고, 자리마다 흐르는 방향·거품·깊이를 정한다. THREE·화면을 쓰지 않는다 (시험: node tools/test-village-river.mjs)
export const HALF = 70, STEP = 0.5, N = Math.round(HALF * 2 / STEP) + 1;      // 길 그림판(roads.js)과 같은 0.5칸 눈금이라 언덕에서도 꼭 붙는다
const xy = (i) => i * STEP - HALF;

// 하천 도형 안의 점 표시 (줄마다 테두리와 만나는 자리를 한 번만 셈한다)
function maskOf(rivers) {
  const mask = new Uint8Array(N * N);
  for (const p of rivers) for (let j = 0; j < N; j++) {
    const z = xy(j) * 10 + 0.001, cut = [];
    for (const r of [p.o, ...p.h]) for (let a = 0, b = r.length - 2; a < r.length; b = a, a += 2) if ((r[a + 1] > z) !== (r[b + 1] > z)) cut.push(((r[b] - r[a]) * (z - r[a + 1])) / (r[b + 1] - r[a + 1]) + r[a]);
    cut.sort((a, b) => a - b);
    for (let k = 0; k + 1 < cut.length; k += 2) for (let i = Math.max(0, Math.ceil((cut[k] / 10 + HALF) / STEP)), e = Math.min(N - 1, Math.floor((cut[k + 1] / 10 + HALF) / STEP)); i <= e; i++) mask[j * N + i] = 1;
  }
  return mask;
}
const AROUND = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

// → { pos: [x, z…], y, flow: [흐름x, 흐름z, 거품, 깊이…], index }. 물은 이어진 냇물마다 가장 낮은 끝으로 흘러간다
export function riverNet(rivers, heightAt, lift = 0.07) {
  const mask = maskOf(rivers), inside = []; for (let k = 0; k < mask.length; k++) if (mask[k]) inside.push(k);
  const at = (i, j) => (i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i), h = new Map(), high = (k) => { if (!h.has(k)) h.set(k, heightAt(xy(k % N), xy(Math.floor(k / N)))); return h.get(k); };
  // 물가까지의 거리
  const shore = new Float32Array(N * N).fill(99); let edge = [];
  for (const k of inside) { const i = k % N, j = Math.floor(k / N); if (AROUND.some(([a, b]) => { const q = at(i + a, j + b); return q >= 0 && !mask[q]; })) { shore[k] = STEP / 2; edge.push(k); } }
  while (edge.length) { const next = []; for (const k of edge) { const i = k % N, j = Math.floor(k / N); for (const [a, b, l] of AROUND) { const q = at(i + a, j + b); if (q >= 0 && mask[q] && shore[q] > shore[k] + l * STEP + 1e-4) { shore[q] = shore[k] + l * STEP; next.push(q); } } } edge = next; }
  // 이어진 냇물마다: 맵 끝에 닿은 가장 낮은 점(없으면 가장 낮은 점)에서 거슬러 올라가며 거리를 잰다
  const seen = new Uint8Array(N * N), far = new Float32Array(N * N).fill(1e9);
  for (const first of inside) {
    if (seen[first]) continue;
    const group = [first]; seen[first] = 1;
    for (let g = 0; g < group.length; g++) { const i = group[g] % N, j = Math.floor(group[g] / N); for (const [a, b] of AROUND) { const q = at(i + a, j + b); if (q >= 0 && mask[q] && !seen[q]) { seen[q] = 1; group.push(q); } } }
    const rim = group.filter((k) => { const i = k % N, j = Math.floor(k / N); return i < 2 || j < 2 || i > N - 3 || j > N - 3; }), out = (rim.length ? rim : group).reduce((m, k) => (high(k) < high(m) ? k : m));
    far[out] = 0; let wave = [out];
    while (wave.length) { const next = []; for (const k of wave) { const i = k % N, j = Math.floor(k / N); for (const [a, b, l] of AROUND) { const q = at(i + a, j + b); if (q >= 0 && mask[q] && far[q] > far[k] + l + 1e-3) { far[q] = far[k] + l; next.push(q); } } } wave = next; }
  }
  // 거리가 줄어드는 쪽이 물이 흐르는 쪽. 둘레와 몇 번 섞어 부드럽게 한다
  let dir = new Map();
  for (const k of inside) { const i = k % N, j = Math.floor(k / N); let x = 0, z = 0; for (const [a, b, l] of AROUND) { const q = at(i + a, j + b); if (q >= 0 && mask[q]) { const w = (far[k] - far[q]) / l; x += a * w; z += b * w; } } const n = Math.hypot(x, z) || 1; dir.set(k, [x / n, z / n]); }
  for (let t = 0; t < 5; t++) { const soft = new Map(); for (const [k, d] of dir) { const i = k % N, j = Math.floor(k / N); let x = d[0], z = d[1]; for (const [a, b] of AROUND) { const o = dir.get(at(i + a, j + b)); if (o) { x += o[0]; z += o[1]; } } const n = Math.hypot(x, z) || 1; soft.set(k, [x / n, z / n]); } dir = soft; }
  // 그물: 물에 한 귀퉁이라도 닿은 칸. 물 밖 귀퉁이는 깊이 0 이라 투명해진다
  const pos = [], y = [], flow = [], index = [], id = new Map();
  const point = (k) => {
    if (id.has(k)) return id.get(k);
    const i = k % N, j = Math.floor(k / N), x = xy(i), z = xy(j), n = id.size; id.set(k, n); pos.push(x, z); y.push(high(k) + lift);
    let d = dir.get(k); if (!d) { d = [0, 0]; for (const [a, b] of AROUND) { const o = dir.get(at(i + a, j + b)); if (o) d = [d[0] + o[0], d[1] + o[1]]; } const l = Math.hypot(...d) || 1; d = [d[0] / l, d[1] / l]; }
    const s = mask[k] ? shore[k] : 0, v = 0.4 + 0.6 * Math.min(1, s / 1.5), drop = (heightAt(x - d[0], z - d[1]) - heightAt(x + d[0], z + d[1])) / 2;      // 가파르게 떨어지는 여울에는 흰 거품
    flow.push(d[0] * v, d[1] * v, Math.min(0.34, Math.max(0, drop * 0.7 - 0.08)), Math.min(1, s / 1.6)); return n;
  };
  const cells = new Set(); for (const k of inside) { const i = k % N, j = Math.floor(k / N); for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (i + a >= 0 && j + b >= 0 && i + a < N - 1 && j + b < N - 1) cells.add((j + b) * N + i + a); }
  for (const k of cells) { const [a, b, c, d] = [k, k + N, k + 1, k + N + 1].map(point); index.push(a, b, c, b, d, c); }
  return { pos, y, flow, index };
}
// 냇가의 자갈과 풀 { x, z, k, r }: 물가 바로 바깥
export function riverside(net, rand, dry) {
  const pebbles = [], tufts = [], n = net.pos.length / 2;
  for (let t = 0; t < 9000 && (pebbles.length < 260 || tufts.length < 260); t++) {
    const i = Math.floor(rand() * n); if (net.flow[i * 4 + 3] > 0) continue;
    const x = net.pos[i * 2] + (rand() - 0.5) * 0.9, z = net.pos[i * 2 + 1] + (rand() - 0.5) * 0.9; if (Math.hypot(x, z) > 64 || !dry(x, z)) continue;
    if (rand() < 0.5) { if (pebbles.length < 260) pebbles.push({ x, z, k: 0.06 + rand() ** 2 * 0.2, r: rand() * 6 }); } else if (tufts.length < 260) tufts.push({ x, z, k: 0.25 + rand() * 0.4, r: rand() * 6 });
  }
  return { pebbles, tufts };
}
