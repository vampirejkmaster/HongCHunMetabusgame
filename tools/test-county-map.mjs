// 홍천군 그림지도: node tools/test-county-map.mjs
import assert from 'node:assert/strict';
import { VIEW, SHAPES, COLORS, ART, SOIL, RIVER } from '../src/county-map.js';
import { REGIONS } from '../src/regions.js';
const OPEN = ['duchon', 'hwachon', 'nam'], want = REGIONS.filter((r) => r.myeon || r.id === 'hongcheon-eup');
assert.equal(SHAPES.length, 10); assert.deepEqual(SHAPES.map((s) => s.id).sort(), want.map((r) => r.id).sort());
for (const s of SHAPES) assert.equal(s.name, want.find((r) => r.id === s.id).name);
// 둥근 모서리(Q)를 짧은 직선으로 펴서 잰다
const flat = (d) => { const out = []; for (const [, c, v] of d.matchAll(/([MLQ])([^MLQZ]+)/g)) { const n = v.trim().split(/\s+/).map(Number); assert.ok(n.every(Number.isFinite), d); if (c !== 'Q') out.push(n); else { const [ax, ay] = out.at(-1); for (let t = 0.25; t <= 1; t += 0.25) out.push([(1 - t) ** 2 * ax + 2 * t * (1 - t) * n[0] + t * t * n[2], (1 - t) ** 2 * ay + 2 * t * (1 - t) * n[1] + t * t * n[3]]); } } return out; };
const inside = ([x, y], g) => g.reduce((r, [ax, ay], i) => { const [bx, by] = g[(i + 1) % g.length]; return (ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay) ? !r : r; }, false);
const edge = ([x, y], g) => Math.min(...g.map(([ax, ay], i) => { const [bx, by] = g[(i + 1) % g.length], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - dx * t, y - ay - dy * t); }));
const [, Y0, W, H] = VIEW.split(' ').map(Number), poly = new Map(SHAPES.map((s) => [s.id, flat(s.d)])), px = 358 / W;
const box = (s, dy = 0, pad = 0) => { const half = s.name.length * 6.5 + pad; return [s.label[0] - half, s.label[1] + dy - 7 - pad / 2, s.label[0] + half, s.label[1] + dy + 7 + pad / 2]; };
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
for (const s of SHAPES) {
  const g = poly.get(s.id), xs = g.map((p) => p[0]), ys = g.map((p) => p[1]);
  assert.ok(Math.min(...xs) >= 0 && Math.max(...xs) <= W && Math.min(...ys) >= Y0 && Math.max(...ys) + SOIL.deep <= Y0 + H, `${s.name}: 그림 밖`);
  assert.ok(inside(s.label, g) && (OPEN.includes(s.id) || inside([s.label[0], s.label[1] + 17], g)), `${s.name}: 이름이나 '준비 중' 자리가 모양 밖`);
  for (const [k, x, y] of s.art) { assert.ok(ART[k], `${s.name}: 없는 그림 ${k}`); assert.ok(inside([x, y], g), `${s.name}: ${k} 이(가) 모양 밖`); }
  for (const o of SHAPES) if (o !== s) assert.ok(!hit(box(s), box(o)), `${s.name}·${o.name} 이름이 겹친다`);
  if (!OPEN.includes(s.id)) continue;
  assert.ok(s.fill, `${s.name}: 땅 색이 없다`);
  let wide = 0; for (let x = 0; x < W; x += 2) for (let y = 0; y < Y0 + H; y += 2) if (inside([x, y], g)) wide = Math.max(wide, 2 * edge([x, y], g)); wide *= px;
  assert.ok(wide >= 44, `${s.name}: 손가락으로 누르기에 좁다(${wide.toFixed(1)}px, 안에 들어가는 동그라미)`);
  for (const o of SHAPES) if (o !== s) assert.ok(!hit(box(s, -SOIL.lift, 6), box(o)), `${s.name} 이(가) 떠오르면 이름판이 ${o.name} 이름을 가린다`);
}
let both = 0; for (let x = 1; x < W; x += 2) for (let y = 1; y < Y0 + H; y += 2) if (SHAPES.filter((s) => inside([x + 0.37, y + 0.41], poly.get(s.id))).length > 1) both++;
assert.ok(both * 4 < 60, `면끼리 겹친 넓이 ${both * 4}`);
assert.ok(RIVER.d && RIVER.bank > RIVER.water); assert.ok(JSON.stringify([SHAPES, ART]).length < 9000, '그림이 무겁다');
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
for (const k of ['open', 'picked', 'office', 'locked']) { const a = lum(COLORS[k].text), c = (lum(COLORS[k].halo) + 0.05) / (a + 0.05); assert.ok(c >= 4.5, `${k}: 글자가 잘 안 보인다 ${c.toFixed(2)}`); }
console.log('county map ok');
