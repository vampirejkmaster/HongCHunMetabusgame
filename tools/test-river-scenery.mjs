// 강 둘레: 땅 끝이 가려지는지, 걸을 수 있는 곳과 물·카메라를 막지 않는지. node tools/test-river-scenery.mjs
import assert from 'node:assert/strict';
import { REACH, X0, X1, midOf, halfOf, edgeOf, riverGrid, layout, solidsIn } from '../src/fish-river-rules.js';
import { step } from '../src/solids.js';
import { SCENE, EDGE, blockers, farMid, hillAt, ringRows, extendGrid, scenery, barAt } from '../src/river-scenery-rules.js';
for (const id of Object.keys(SCENE)) {
  const R = REACH[id], at = scenery(id); assert.deepEqual(at, scenery(id), '늘 같은 자리');
  for (let x = X0; x <= X1; x += 5) { assert.equal(farMid(id, x), midOf(R, x), '땅 안의 강은 그대로'); for (let z = -72; z <= 84; z += 6) assert.equal(hillAt(id, x, z), 0, '걷는 곳과 카메라 자리에는 산이 없다'); }
  for (const x of [98, -98]) assert.equal(hillAt(id, x, 30), 0, '땅 끝에 선 농부 뒤 20m 에도 산이 없다');
  // 농부의 눈높이에서 땅 끝을 보면 어느 쪽이든 산에 가로막힌다(강이 나가는 쪽도 산굽이가 막는다)
  for (const [px, pz] of [[-76, 40], [76, 40], [-76, -40], [76, -40], [0, 50], [0, -40]]) for (let i = 0; i < 180; i++) {
    const a = i / 180 * Math.PI * 2; let top = 0, ends = false; for (let d = 10; d < 150 && !ends; d += 2.5) { const x = px + Math.sin(a) * d, z = pz + Math.cos(a) * d; if (Math.abs(x) > 178 || z < -167 || z > 179) ends = true; else top = Math.max(top, hillAt(id, x, z)); }
    assert.ok(!ends || top > 7, `${id} (${px}, ${pz}) ${Math.round(a * 57.3)}도: 가리는 산이 ${top.toFixed(1)}m 뿐이다`);      // 150m 부터는 맑은 날에도 안개가 다 가린다
  }
  const rows = ringRows(id); for (const row of rows) for (const p of row) assert.ok(p.every(Number.isFinite));
  for (const [x, y, z] of rows[0]) assert.ok(y < 0 && y > -0.1 && Math.abs(x) < 95 && z > -94 && z < 106, '산은 땅에 붙어 시작한다');
  // 물 그물: 원래 점과 세모는 그대로이고, 덧붙인 세모도 위를 본다
  const old = riverGrid(id, layout(id).rocks), g = extendGrid(id, old); assert.deepEqual(g.pos.slice(0, old.pos.length), old.pos); assert.deepEqual(g.index.slice(0, old.index.length), old.index); assert.equal(g.flow.length, g.pos.length * 2);
  assert.ok(Math.max(...g.index) === g.pos.length / 2 - 1 && g.flow.every(Number.isFinite)); assert.equal(Math.max(...g.pos.filter((_, i) => i % 2 === 0)), EDGE.water);
  for (let k = old.index.length; k < g.index.length; k += 3) { const [[ax, az], [bx, bz], [cx, cz]] = [0, 1, 2].map((q) => [g.pos[g.index[k + q] * 2], g.pos[g.index[k + q] * 2 + 1]]); assert.ok((bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0, '세모가 위를 본다'); }
  for (const o of [...at.bushes, ...at.pebbles, ...at.reeds]) assert.ok(edgeOf(R, o.x, o.z) > 0, '물 밖에 놓는다');
  for (const o of at.bushes) assert.ok(edgeOf(R, o.x, o.z) >= 4.9 && o.k <= 0.8, '덤불은 물가에서 떨어지고 낮다');
  for (const o of at.south) assert.ok(o.z > 66 && edgeOf(R, o.x, o.z) > 10, '남쪽 나무는 걸을 수 없는 곳에');
  for (const o of at.crags) assert.ok(o.z + Math.max(...o.s) < -56 && edgeOf(R, o.x, o.z) - Math.max(...o.s) > 10, '벼랑은 걸을 수 없는 곳에, 물가에서 10m 넘게');
  for (const o of [...at.willows, ...at.mossy]) assert.ok(edgeOf(R, o.x, o.z) > 10 && (o.z < midOf(R, o.x) || Math.abs(o.x + 11) > 19), '큰 것은 물가에서 10m 넘게, 매점과 첫 자리를 비운다');
  assert.equal(at.willows.length + at.mossy.length, (SCENE[id].willows ?? 0) + (SCENE[id].mossy ?? 0));
  const solids = [...solidsIn(layout(id)), ...blockers(at)]; let through = 0;      // 남쪽 들판 끝에서 물가까지 똑바로 걸어 나올 수 있다
  for (let x = -70; x <= 70; x += 5) { let px = x, pz = 60; for (let i = 0; i < 1500 && edgeOf(R, px, pz) > 1; i++) [px, pz] = step(solids, px, pz, px, pz - 0.08); if (edgeOf(R, px, pz) <= 1) through++; } assert.ok(through >= 26, `${id}: 29곳 가운데 ${through}곳만 물가에 닿았다`);
  assert.equal(at.hills.length, SCENE[id].trees); assert.ok(Array.from({ length: 180 }, (_, i) => barAt(id, i - 90, 1)).some((w) => w > 4));
  console.log(`${id}: 산의 나무 ${at.hills.length}, 덤불 ${at.bushes.length}, 통과`);
}
