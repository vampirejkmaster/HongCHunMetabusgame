// 규칙으로 짓는 마을 건물(학교, 농협, 터미널, 치킨집, 군청, 부동산, 거래소 두 곳): 막히는 자리와 문 자리가 맞는지, 색이 빠지지 않았는지, 너무 무겁지 않은지. node tools/test-town.mjs
import assert from 'node:assert/strict';
import { TOWN } from '../src/town-rules.js';
import { CHICKEN_AT, COOP_AT, ESTATE_AT, SCHOOL_AT, solidsOf } from '../src/solids.js';

// at: 막히는 자리의 가운데(땅 좌표), door: 문이 있어야 할 곳 [가운데 x, 문 위 높이], wall: 앞벽 z, top: 가장 높은 곳
const WANT = {
  school: { at: SCHOOL_AT && ['duchon', SCHOOL_AT.x, SCHOOL_AT.z], door: [0, 1.86], wall: 1.7, top: 4.9 }, coop: { at: ['duchon', COOP_AT.x, COOP_AT.z], door: [2.3, 2], wall: 2, top: 3.75 },
  terminal: { at: ['duchon', 21.6, 21], door: [1.03, 1.96], wall: 1.5, top: 4.2 }, chicken: { at: ['duchon', CHICKEN_AT.x, CHICKEN_AT.z], door: [0.3, 2.2], wall: 2.3, top: 4.8 }, office: { at: ['hongcheon', 400, -6], door: [0, 2.3], wall: 4, top: 8.3 },
  estate: { at: ['duchon', ESTATE_AT.x, ESTATE_AT.z], door: [1.9, 2.15], wall: 1.8, top: 4.6 }, bzoffice: { at: ['bazaar', 1991, 31], door: [-0.7, 1.6], wall: 1.1, top: 3.3 }, gmoffice: { at: ['gmarket', 2392.6, 15], door: [0.74, 1.76], wall: 0.9, top: 3 },
};
assert.deepEqual(Object.keys(TOWN).sort(), Object.keys(WANT).sort());
for (const [id, { at, door, wall, top }] of Object.entries(WANT)) {
  const { build, colors } = TOWN[id], all = build(), faces = Object.values(all).flat(), pts = faces.flatMap((f) => f.p); assert.deepEqual(all, build(), `${id}: 늘 같은 건물`);
  assert(faces.every((f) => [...f.p.flat(), ...f.uv.flat(), ...f.c].every(Number.isFinite) && f.c.every((v) => v > 0.3 && v <= 1)), `${id}: 숫자`);
  for (const m of Object.keys(all)) assert(colors[m], `${id}: ${m} 색`); assert(all.glass.length, `${id}: 밤에 불 켜질 유리`);
  assert(Math.min(...pts.map((p) => p[1])) >= -1e-9 && Math.max(...pts.map((p) => p[1])) <= top, `${id}: 높이`); assert(faces.length * 2 < 2600, `${id}: 세모 ${faces.length * 2}`);
  // 벽은 막히는 자리와 같은 크기
  if (!at) { console.log(`${id} 통과: 지금은 마을에 없다`); continue; }
  const [area, x, z] = at, solid = solidsOf(area, { homes: [] }).find((o) => Math.hypot(o.x - x, o.z - z) < 0.01 && !o.r); assert(solid, `${id}: 막히는 자리`);
  const body = (all.wall ?? all.pane).flatMap((f) => f.p), wide = (k) => Math.max(...body.map((p) => Math.abs(p[k]))); assert(Math.abs(wide(0) - solid.hw) < 0.12 && Math.abs(wide(2) - solid.hd) < 0.2, `${id}: 벽 ${wide(0)} ${wide(2)}`);
  // 유리가 있는 문: 앞벽에서 그 자리를 지나는 유리가 문 높이까지 온다 (5일장 거래소는 나무문)
  const hit = (all[id === 'bzoffice' ? 'door' : 'glass']).filter((f) => { const xs = f.p.map((p) => p[0]), ys = f.p.map((p) => p[1]); return f.p.every((p) => p[2] > wall && p[2] < wall + 0.3) && Math.min(...xs) <= door[0] + 0.1 && Math.max(...xs) >= door[0] - 0.1 && Math.min(...ys) < 0.8; });
  assert(hit.some((f) => Math.abs(Math.max(...f.p.map((p) => p[1])) - door[1]) < 0.02), `${id}: 문 자리`);
  console.log(`${id} 통과: 재료 ${Object.keys(all).length}, 세모 ${faces.length * 2}`);
}
