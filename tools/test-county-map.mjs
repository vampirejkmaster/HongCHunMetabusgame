// 홍천군 그림지도: node tools/test-county-map.mjs
import assert from 'node:assert/strict';
import { VIEW, SHAPES, COLORS } from '../src/county-map.js';
import { REGIONS } from '../src/regions.js';
const pts = (s) => s.d.slice(1, -1).split('L').map((p) => p.split(' ').map(Number));
const inside = ([x, y], g) => g.reduce((r, [ax, ay], i) => { const [bx, by] = g[(i + 1) % g.length]; return (ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay) ? !r : r; }, false);
const want = REGIONS.filter((r) => r.myeon || r.id === 'hongcheon-eup');
assert.equal(SHAPES.length, 10); assert.deepEqual(SHAPES.map((s) => s.id).sort(), want.map((r) => r.id).sort());
for (const s of SHAPES) assert.equal(s.name, want.find((r) => r.id === s.id).name);
const [, , W, H] = VIEW.split(' ').map(Number), edges = new Map();
for (const s of SHAPES) {
  const g = pts(s), xs = g.map((p) => p[0]), ys = g.map((p) => p[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys), half = s.name.length * 6;
  assert.ok(g.flat().every(Number.isFinite) && Math.min(...xs) >= 0 && Math.max(...xs) <= W && Math.min(...ys) >= 0 && Math.max(...ys) <= H, `${s.name}: 그림 밖`);
  for (const dx of [-half, 0, half]) for (const dy of [-6, 6]) assert.ok(inside([s.label[0] + dx, s.label[1] + dy], g), `${s.name}: 12px 이름 글자가 모양 밖으로 나간다`);
  assert.ok(Math.min(w, h) * 358 / W >= 44, `${s.name}: 손가락으로 누르기에 작다 ${w}x${h}`);
  g.forEach((p, i) => { const k = [p, g[(i + 1) % g.length]].map(String).sort().join('|'); edges.set(k, (edges.get(k) ?? 0) + 1); });
}
assert.ok([...edges.values()].every((n) => n <= 2), '한 변을 셋이 쓰면 겹친 것이다');
// 겹치지 않는다: 2칸마다 찍은 점이 두 면에 함께 들어가지 않는다. 틈도 없다: 바깥 변(한 번만 쓰인 변)이 고리 하나로 이어진다
for (let x = 1; x < W; x += 2) for (let y = 1; y < H; y += 2) assert.ok(SHAPES.filter((s) => inside([x + 0.37, y + 0.41], pts(s))).length <= 1, `겹침 ${x},${y}`);
const rim = [...edges].filter(([, n]) => n === 1).map(([k]) => k.split('|')), seen = new Set([rim[0][0]]);
for (let grew = true; grew;) { grew = false; for (const [a, b] of rim) if (seen.has(a) !== seen.has(b)) { seen.add(a); seen.add(b); grew = true; } }
assert.equal(seen.size, new Set(rim.flat()).size, '가운데에 구멍이 있다');
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
for (const k of ['open', 'picked', 'office', 'locked']) { const a = lum(COLORS[k].fill), b = lum(COLORS[k].text), c = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); assert.ok(c >= 4.5, `${k}: 글자가 잘 안 보인다 ${c.toFixed(2)}`); }
console.log('county map ok');
