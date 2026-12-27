// 멀리 보이는 산줄기·내려다본 숲·노일마을 논밭: 늘 같은지, 앞의 강을 덮거나 앞뒤 산을 뚫지 않는지, 이음매가 없는지. node tools/test-far.mjs
import assert from 'node:assert/strict';
import { rangeRows, crownPush } from '../src/far-rules.js';
import { NOIL, noilTile, lanes, woodHill, plotAt } from '../src/noil-rules.js';
import { canopyTile, riverTile, shoreTile, blossomTile, GAIN } from '../src/texture-rules.js';
import { RIVER, FLOOR_Y, RIVER_Y, EYE, toLand, lobeOf, bankOf, toDisc } from '../src/geumhak-rules.js';

const o = { d: 188, low: -40, crest: (az) => -21 + 4 * Math.sin(az * 5) }, rows = rangeRows(o); assert.deepEqual(rows, rangeRows(o), '늘 같은 산');
let low = 1, high = -1;
for (const row of rows) {
  row[0].forEach((v, k) => assert(Math.abs(v - row.at(-1)[k]) < 1e-6, '산줄기의 처음과 끝이 이어진다'));
  for (const [x, y, z, t, l] of row) { const r = Math.hypot(x, z + 10); assert(r <= 188.001 && r >= 188 - 14.001, `산이 자리를 벗어남 ${r}`); assert(y >= -40.001 && y < -15 && t >= 0 && t <= 1); low = Math.min(low, l); high = Math.max(high, l); }
}
assert(low < -0.5 && high > 0.5, `골짜기의 빛 ${low} ${high}`);
// 태극을 이루는 강은 산줄기 앞에 있다
for (const [x, z] of RIVER) if (Math.hypot(...toDisc(x, z)) < 1.1) assert(Math.hypot(x, z + 10) < 188 - 14, `산이 강을 덮음 ${x},${z}`);
for (let i = 0; i < 300; i++) { const a = i * 2.4, y = 1 - i / 150, s = Math.sqrt(Math.max(0, 1 - y * y)), r = crownPush(Math.cos(a) * s, y, Math.sin(a) * s, i % 7); assert(r > 0.5 && r < 1.4, `나무 덩이 ${r}`); }
// 숲 언덕은 마을과 강가에서 평평하고, 정상에서 강을 보는 눈길보다 낮다
assert.equal(woodHill(...toLand(-0.08, -0.5)), 0); for (const [x, z] of RIVER) assert.equal(woodHill(x, z), 0);
for (const [x, z] of RIVER) { if (Math.hypot(...toDisc(x, z)) > 1.05) continue; for (let k = 0.5; k < 0.97; k += 0.02) { const px = EYE.x + (x - EYE.x) * k, pz = EYE.z + (z - EYE.z) * k; assert(FLOOR_Y + woodHill(px, pz) < EYE.y + (RIVER_Y - EYE.y) * k, `언덕이 강을 가림 ${px.toFixed(0)},${pz.toFixed(0)}`); } }
// 논밭 그림: 마을 쪽에만 있고 네모의 가장자리에는 닿지 않는다
const homes = [{ x: 0, z: -87 }, { x: 5, z: -84 }, { x: -5, z: -91 }], tile = noilTile(homes), at = (i, j) => tile.data[(j * tile.w + i) * 4 + 3]; assert.deepEqual(tile.data, noilTile(homes).data);
assert.equal(lanes(homes).length, 2); assert(plotAt(1, 2).edge >= 0); let shown = 0;
for (let j = 0; j < tile.h; j++) for (let i = 0; i < tile.w; i++) {
  if (!at(i, j)) continue; shown++; const [u, v] = toDisc(NOIL.x + ((i + 0.5) / tile.w - 0.5) * NOIL.w, NOIL.z + ((j + 0.5) / tile.h - 0.5) * NOIL.d);
  assert(i && j && i < tile.w - 1 && j < tile.h - 1, '논밭이 네모 끝에서 잘림'); if (at(i, j) > 128) assert(lobeOf(u, v) !== 'wood' && Math.hypot(u, v) < 1.02 && bankOf(u, v) > 0.12, `논밭이 강에 잠김 ${u},${v}`);
}
assert(shown > tile.w * tile.h * 0.1);
const lin = (b) => { const v = b / 255; return GAIN * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); };
for (const [name, f] of Object.entries({ 숲: canopyTile, 강물: riverTile, 모래톱: shoreTile, 진달래: blossomTile })) { const { w, h, data } = f(); assert.deepEqual(data, f().data); let sum = 0; for (let i = 1; i < data.length; i += 4) sum += lin(data[i]); const m = sum / (w * h); assert(m > 0.75 && m < 1.15, `${name} 밝기 ${m}`); }
const shore = shoreTile(); for (let y = 0; y < shore.h; y++) assert(shore.data[y * shore.w * 4 + 3] < 40, '모래톱 가장자리는 사라진다');
console.log('먼 풍경 시험 통과');
