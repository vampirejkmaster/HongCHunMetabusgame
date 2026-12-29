// 내 농장 둘레: 밭·길·대문·카메라를 막지 않는지, 땅 끝이 산에 가려지는지. node tools/test-farm-scenery.mjs
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
registerHooks({ resolve: (name, ctx, next) => (name === 'three' ? { url: three, shortCircuit: true } : next(name, ctx)) });
const { YARD, EDGE, LAND, HILL, POND, BARN, JARS, SCARECROW, hillAt, ringRows, roadX, onRoad, pondGrid, pondR, verge, scenery } = await import('../src/farm-scenery-rules.js');
const { MYFARM, MF_BOUNDS, MF_EXIT, MF_SPAWN, FIELD_SLOTS } = await import('../src/myfarm.js'), { FIELD } = await import('../src/lots.js');
const at = scenery(); assert.deepEqual(at, scenery(), '늘 같은 자리');
assert.deepEqual([MYFARM.x - YARD.x, MYFARM.x + YARD.x, YARD.north, YARD.south], [MF_BOUNDS.minX, MF_BOUNDS.maxX, MF_BOUNDS.minZ, MF_BOUNDS.maxZ], '울타리와 걷는 범위가 같다');
assert.ok(onRoad(MF_EXIT.x - MYFARM.x, MF_EXIT.z) && onRoad(MF_SPAWN.x - MYFARM.x, MF_SPAWN.z), '들어온 자리와 대문은 길 위');
// 밭에는 아무것도 놓지 않는다. 덤불은 큰 덩이 너비까지 본다
const plots = FIELD_SLOTS.map((s) => [s.x - MYFARM.x, s.z]), gap = (o) => Math.min(...plots.map(([x, z]) => Math.max(Math.abs(o.x - x) - FIELD.w / 2, Math.abs(o.z - z) - FIELD.d / 2)));
for (const [k, wide] of [['trees', 0.4], ['bushes', 1.6], ['rocks', 1], ['shore', 1], ['flowers', 0.15], ['tufts', 0.1], ['reeds', 0.1]]) for (const o of at[k]) assert.ok(gap(o) > wide * (o.k ?? 1), `${k} (${o.x.toFixed(1)}, ${o.z.toFixed(1)}) 이(가) 밭에 걸친다`);
for (const p of [POND, JARS, SCARECROW]) assert.ok(gap(p) > (p.r ? p.r * 1.14 : 0.8), '연못·장독대·허수아비는 밭 밖');
assert.ok(BARN.z - BARN.d / 2 > YARD.north && BARN.x + BARN.w / 2 < YARD.x && !verge(BARN.x, BARN.z + 3), '헛간은 울타리 안, 문 앞은 비운다');
for (const t of at.trees) assert.ok(!onRoad(t.x, t.z, 1.5) && (Math.abs(t.x) > YARD.x + 3 || t.z < YARD.north - 3 || t.z > YARD.south - 3), '나무는 길과 마당을 비운다');
for (const t of at.hills) assert.ok(!onRoad(t.x, t.z, 2), '산의 나무도 길을 비운다'); assert.equal(at.hills.length, HILL.trees);
// 울타리에 선 농부에게서 26m 떨어진 카메라까지 산이 없다 (구석은 비스듬히)
for (let x = -39; x <= 39; x += 3) for (let z = -50; z <= 41; z += 3) assert.equal(hillAt(x, z), 0);
for (const [px, pz] of [[0, 11], [-12, 14], [12, 14], [-12, -23], [12, -23], [0, -5]]) for (let i = 0; i < 180; i++) {
  const a = i / 180 * Math.PI * 2; let top = 0; for (let d = 10; d < 110; d += 2) top = Math.max(top, hillAt(px + Math.sin(a) * d, pz + Math.cos(a) * d));
  assert.ok(top > 5, `(${px}, ${pz}) ${i * 2}도: 가리는 산이 ${top.toFixed(1)}m 뿐이다`);
}
const rows = ringRows(); for (const row of rows) for (const p of row) assert.ok(p.every(Number.isFinite));
for (const [x, y, z] of rows[0]) assert.ok(y < 0 && y > -0.1 && Math.abs(x) <= LAND.w / 2 + 1e-6 && Math.abs(z - LAND.z) <= LAND.d / 2 + 1e-6, '산은 땅에 붙어 시작한다');
const g = pondGrid(); assert.equal(g.flow.length, g.pos.length * 2); assert.equal(Math.max(...g.index), g.pos.length / 2 - 1);
for (let k = 0; k < g.index.length; k += 3) { const [[ax, az], [bx, bz], [cx, cz]] = [0, 1, 2].map((q) => [g.pos[g.index[k + q] * 2], g.pos[g.index[k + q] * 2 + 1]]); assert.ok((bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0, '물이 위를 본다'); }
for (const o of at.pads) assert.ok(Math.hypot(o.x - POND.x, o.z - POND.z) + o.k < pondR(Math.atan2(o.x - POND.x, o.z - POND.z)), '연잎은 물 위에');
for (let z = 16; z < 90; z += 2) assert.ok(Math.abs(roadX(z + 2) - roadX(z)) < 2, '길이 갑자기 꺾이지 않는다');
console.log(`내 농장 둘레 시험 통과: 나무 ${at.trees.length}, 산의 나무 ${at.hills.length}`);
