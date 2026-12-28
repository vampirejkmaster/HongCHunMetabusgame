// 장터 꾸미기: 나무가 걷는 곳과 카메라를 가리지 않는지, 천막이 좌판을 덮고 머리에 닿지 않는지, 더미가 상자 안에 있는지. node tools/test-market-dress.mjs
import assert from 'node:assert/strict';
import { LAND, around, grassAt, awning, heap, cropShape } from '../src/market-dress-rules.js';
import { paveTile } from '../src/texture-rules.js';

for (const [id, { walk: [l, r, n, s], size }] of Object.entries(LAND)) {
  const at = around(id); assert.deepEqual(at, around(id), '늘 같은 자리'); assert(at.trees.length > 60 && at.tufts.length > 150, `${id}: ${at.trees.length}, ${at.tufts.length}`);
  if (id === 'gmarket') assert(!at.trees.some((t) => Math.abs(t.x) < 18 && t.z > 38 && t.z < 58), '시장 남쪽 카메라 자리에 나무가 없다');
  for (const t of at.trees) { assert(t.x < l - 5 || t.x > r + 5 || t.z < n - 5 || t.z > s + 5, `${id}: 나무가 가깝다`); assert(Math.abs(t.x) < size[0] / 2 && Math.abs(t.z) < size[1] / 2, `${id}: 땅 밖의 나무`); assert(grassAt(id, t.x, t.z) > 0.9); }
  for (const [x, z] of [[0, 0], [0, 20], [0, 32]]) assert.equal(grassAt(id, x, z), 0, `${id}: 마당 가운데는 흙`);
}
const { pos, tone, index } = awning({ w: 3.75, back: [2.74, -0.95], front: [2.27, 1.28] }), ys = pos.filter((_, i) => i % 3 === 1);
assert(Math.min(...ys) > 1.95 && Math.max(...ys) <= 2.75, '천막 높이'); assert.equal(tone.length * 3, pos.length); assert.equal(Math.max(...index), tone.length - 1); assert(pos.every(Number.isFinite));
{ const P = (i) => pos.slice(i * 3, i * 3 + 3), [a, b, c] = index.slice(0, 3).map(P); assert((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0, '천막이 위를 본다'); }
for (const id of ['corn', 'cucumber', 'carrot', 'potato', 'garlic', 'cabbage', 'pumpkin', '없는것']) { const s = cropShape(id); for (const [x, , z] of heap(14, 1)) assert(Math.abs(x) + s[0] < 0.42 && Math.abs(z) + s[2] < 0.36, id); }
assert.equal(heap(0, 1).length, 1); assert.equal(heap(99, 1).length, 14); assert(heap(3, 1).length < heap(10, 1).length, '많이 내놓으면 수북하다');
const t = paveTile(64); assert.equal(t.data.length, 64 * 64 * 4); console.log('장터 꾸미기 시험 통과');
