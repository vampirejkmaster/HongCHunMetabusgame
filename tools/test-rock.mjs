// 바위 빚기: 늘 같은 모양인지, 세모 사이가 벌어지지 않는지, 폭포를 뚫지 않는지. node tools/test-rock.mjs
import assert from 'node:assert/strict';
import { noise, cliffGrain, carve, pillarPush } from '../src/rock-rules.js';
import { CLIFF, cliffPush } from '../src/garyeong-rules.js';

let lo = 1, hi = -1;
for (let i = 0; i < 4000; i++) { const p = [Math.sin(i) * 20, i % 34, Math.cos(i * 1.7) * 20], v = noise(...p), h = cliffGrain(...p); assert(v >= 0 && v <= 1); assert.equal(h, cliffGrain(...p)); lo = Math.min(lo, h); hi = Math.max(hi, h); }
assert(lo >= -1 && hi <= 1 && hi - lo > 1, `바위 결 ${lo}~${hi}`);

const quad = { pos: [0, 0, 0, 3, 0, 0, 0, 3, 0, 3, 0, 0, 3, 3, 0, 0, 3, 0], col: Array(18).fill(0.5) }, push = (x, y, z) => [0, 0, cliffGrain(x, y, z), 1.1];
for (const n of [1, 3, 5]) {
  const o = carve(quad, n, push), count = o.pos.length / 3; assert.equal(count, 2 * n * n * 3); assert.equal(o.col.length, count * 3); assert.equal(o.uv.length, count * 2);
  let area = 0; const edges = new Map(), key = (i) => o.pos.slice(i * 3, i * 3 + 3).map((v) => v.toFixed(4)).join();
  for (let i = 0; i < count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => o.pos.slice((i + k) * 3, (i + k) * 3 + 2)); const s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); assert(s > 0, '뒤집힌 세모가 없다'); area += s / 2;
    for (const [p, q] of [[0, 1], [1, 2], [2, 0]]) { const e = [key(i + p), key(i + q)].sort().join('|'); edges.set(e, (edges.get(e) ?? 0) + 1); }
  }
  assert(Math.abs(area - 9) < 1e-6, '빈틈없이 덮는다'); assert.equal([...edges.values()].filter((v) => v === 1).length, 4 * n, '바깥 둘레 말고는 벌어진 곳이 없다');
}
// 가령폭포: 물줄기 뒤(가운데와 곁의 가는 물)에서는 앞으로 나오지 않고, 땅에 닿는 밑동은 그대로다
let far = 0;
for (let a = -1.9; a <= 1.9; a += 0.01) for (let y = 0; y < 34; y += 0.4) {
  const x = CLIFF.x + Math.sin(a) * CLIFF.r, z = CLIFF.z - Math.cos(a) * CLIFF.r, [dx, , dz] = cliffPush(x, y, z), out = (CLIFF.r - Math.hypot(x + dx - CLIFF.x, z + dz - CLIFF.z)); far = Math.max(far, out);
  if (Math.abs(x) < 4.5 && z < CLIFF.z) assert(out < 1e-9, `물줄기 앞으로 ${out}`); if (y < 0.3) assert(Math.abs(out) < 1e-9);
}
assert(far > 0.3 && far < 1, `튀어나온 거리 ${far}`);
// 봉우리와 기둥: 안쪽으로만 파인다 (길·얼굴 바위·화면을 뚫지 않는다)
for (const seed of [0, 13, 34]) { const push = pillarPush(seed); for (let i = 0; i < 2000; i++) { const x = Math.sin(i) * 4, z = Math.cos(i * 1.7) * 4, y = i % 17, [dx, dy, dz] = push(x, y, z); assert(Math.hypot(x + dx, z + dz) <= Math.hypot(x, z) + 1e-9 && dy === 0); } }
console.log(`바위 빚기 시험 통과: 바위 결 ${lo.toFixed(2)}~${hi.toFixed(2)}`);
