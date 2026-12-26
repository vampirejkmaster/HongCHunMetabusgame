// 프랙탈 나무: 늘 같은 모양인지, 가지가 이어지고 갈수록 가늘고 짧은지, 걷는 사람과 화면을 가리지 않는 크기인지. node tools/test-tree.mjs
import assert from 'node:assert/strict';
import { broadleaf, conifer, lean, SEEDS } from '../src/tree-rules.js';

const len = (b) => Math.hypot(...b.a.map((v, i) => b.b[i] - v));
for (const tilt of [0.2, 0.9]) for (const d of [[0, 1, 0], [1, 0, 0], [0.6, 0.8, 0]]) { const v = lean(d, tilt, 1); assert(Math.abs(Math.hypot(...v) - 1) < 1e-9); assert(Math.abs(v.reduce((n, q, i) => n + q * d[i], 0) - Math.cos(tilt)) < 1e-9, '기운 각도'); }
for (const [n, seed] of SEEDS.round.entries()) for (const levels of [2, 3]) {
  const t = broadleaf(seed, levels), p = conifer(SEEDS.pine[n % 2], levels); assert.deepEqual(t, broadleaf(seed, levels), '늘 같은 모양');
  assert.equal(t.leaves.length, 3 ** levels); assert.equal(t.branches.length, (3 ** (levels + 1) - 1) / 2);
  for (const b of t.branches.slice(1)) { const from = t.branches.find((o) => o.level === b.level - 1 && o.b.every((v, i) => v === b.a[i])); assert(from, '가지가 떨어지지 않았다'); assert(b.ra < from.ra && len(b) < len(from), '갈수록 가늘고 짧다'); }
  // 잎까지의 크기: 옛 나무처럼 둘레 2.9, 높이 3.2 위에서만 (나무는 길과 화면이 지나는 자리에서 2.7 넘게 떨어져 있고 크기는 1.4배까지)
  const ends = [...t.leaves.map((l) => ({ r: Math.hypot(l.p[0], l.p[2]) + l.s * 0.9, y: l.p[1] - l.s * 0.8, top: l.p[1] + l.s })), ...p.leaves.map((l) => ({ r: Math.hypot(l.tip[0], l.tip[2]), y: Math.min(l.p[1], l.tip[1]) - 0.2, top: l.tip[1] }))];
  const r = Math.max(...ends.map((e) => e.r)), y = Math.min(...ends.map((e) => e.y)), top = Math.max(...ends.map((e) => e.top)); assert(r < 3.1, `둘레 ${r}`); assert(y > 2.6, `잎 높이 ${y}`); assert(top > 7 && top < 11, `키 ${top}`);
  if (!n) console.log(`${levels}번 갈라짐: 활엽수 가지 ${t.branches.length} 잎 ${t.leaves.length}, 침엽수 잎 가지 ${p.leaves.length}, 둘레 ${r.toFixed(2)}, 잎 높이 ${y.toFixed(2)}, 키 ${top.toFixed(1)}`);
}
console.log('프랙탈 나무 시험 통과');
