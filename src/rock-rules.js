// 🪨 바위 면 빚기(디스플레이스먼트)의 계산: 면을 잘게 나눠 바위 결만큼 밀고 당긴다. THREE·화면을 쓰지 않는다 (시험: node tools/test-rock.mjs)
// 구역에 들어갈 때 한 번만 계산해 모양을 굳히므로, 걷는 동안에는 추가 계산이 없다
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// 자리마다 늘 같은 부드러운 무작위 값 0~1
const hash = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483629); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t) => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j), c = s(z - k), mix = (p, q, t) => p + (q - p) * t;
  const edge = (dj, dk) => mix(hash(i, j + dj, k + dk), hash(i + 1, j + dj, k + dk), a);
  return mix(mix(edge(0, 0), edge(1, 0), b), mix(edge(0, 1), edge(1, 1), b), c);
}
// 절벽의 바위 결 -1~1 (m 단위 자리): 가로로 쌓인 층, 세로로 갈라진 틈, 울퉁불퉁한 덩어리. 양수는 튀어나온 곳
export function cliffGrain(x, y, z) {
  const t = y * 0.4 + 2.4 * noise(x * 0.13, y * 0.1, z * 0.13), f = t - Math.floor(t), layer = (f < 0.78 ? f / 0.78 : (1 - f) / 0.22) - 0.5;
  const crack = 1 - ramp(0, 0.075, Math.abs(noise(x * 0.34 + 7, y * 0.08, z * 0.34) - 0.5)), lump = noise(x * 0.65, y * 0.5, z * 0.65) - 0.5;
  return Math.max(-1, Math.min(1, 0.6 * layer + 0.8 * lump - 0.75 * crack));
}

// 바위 기둥·봉우리(가운데가 x 0, z 0)의 결: 안쪽으로만 파여 길이나 화면으로 튀어나오지 않는다. seed: 봉우리마다 다른 결
export const pillarPush = (seed, deep = 0.6) => (x, y, z) => { const h = cliffGrain(x + seed, y, z - seed), k = -deep * Math.max(0, 0.35 - h) / Math.max(1, Math.hypot(x, z)); return [x * k, 0, z * k, Math.min(1.2, 1 + 0.4 * h)]; };

// 세모 그물 { pos, col }(꼭짓점을 나눠 쓰지 않는 것)의 세모를 n×n 개로 나누고 push(x, y, z) → [dx, dy, dz, 밝기] 만큼 옮긴다
// push 가 자리로만 정해지므로 이웃한 세모 사이가 벌어지지 않는다. uv: 세모가 바라보는 쪽에서 비춘 무늬 자리(tile = 무늬 한 장의 크기)
export function carve({ pos, col = null }, n, push, tile = 1) {
  const P = [], C = [], U = [];
  for (let t = 0; t < pos.length; t += 9) {
    const at = (o, i, j) => [0, 1, 2].map((k) => (o[t + k] * (n - i - j) + o[t + 3 + k] * i + o[t + 6 + k] * j) / n);
    const e = [0, 1, 2].map((k) => pos[t + 3 + k] - pos[t + k]), f = [0, 1, 2].map((k) => pos[t + 6 + k] - pos[t + k]);
    const w = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]].map(Math.abs), top = w.indexOf(Math.max(...w)), [u, v] = [[2, 1], [0, 2], [0, 1]][top];
    const put = (i, j) => { const p = at(pos, i, j), [dx, dy, dz, light] = push(...p), c = col ? at(col, i, j) : [1, 1, 1]; P.push(p[0] + dx, p[1] + dy, p[2] + dz); C.push(...c.map((q) => q * light)); U.push(p[u] / tile, p[v] / tile); };
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { put(i, j); put(i + 1, j); put(i, j + 1); if (j < n - i - 1) { put(i + 1, j); put(i + 1, j + 1); put(i, j + 1); } }
  }
  return { pos: P, col: C, uv: U };
}
