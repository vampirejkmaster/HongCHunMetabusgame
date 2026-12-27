// 물 흐름 지도: 물길을 따라 흐르는지, 가운데가 빠른지, 바위를 뚫지 않고 돌아가는지, 폭포 밑에서 퍼지는지. node tools/test-water.mjs
import assert from 'node:assert/strict';
import { makeFlow, joinFlow, flowGrid } from '../src/water-rules.js';
import { STREAM, HALF, POOL, FALLS, edgeOf } from '../src/garyeong-rules.js';

const line = [[0, 0], [0, 40]], at = makeFlow({ line, half: 2 }), v = (o) => Math.hypot(o.vx, o.vz);
assert(at(0, 20).vz > 0.95 && Math.abs(at(0, 20).vx) < 1e-9, '물길을 따라 흐른다');
assert(v(at(1.8, 20)) < v(at(0, 20)) * 0.5, '물가는 느리다'); assert(at(0, 20).deep > at(1.8, 20).deep, '가운데가 깊다');

const rock = { x: 0, z: 20, r: 0.6 }, by = makeFlow({ line, half: 2, rocks: [rock] });
for (let a = 0; a < 6.28; a += 0.3) { const [nx, nz] = [Math.sin(a), Math.cos(a)], o = by(rock.x + nx * rock.r, rock.z + nz * rock.r); assert(Math.abs(o.vx * nx + o.vz * nz) < 0.02, '바위 속으로 흐르지 않는다'); }
assert(by(0.9, 19.2).vx > 0.05 && by(-0.9, 19.2).vx < -0.05, '바위 앞에서 양옆으로 갈라진다');
assert(by(0, 21).foam > 0.4 && by(0, 21).foam > by(0, 15).foam + 0.3, '바위 뒤에 흰 물결');

const opt = { line: STREAM, half: HALF, pool: POOL, fall: FALLS, rocks: [] }, pool = makeFlow(opt);
for (const [dx, dz] of [[2, 1.5], [-2, 1.5], [0, 3]]) { const o = pool(FALLS.x + dx, FALLS.z + dz); assert(o.vx * dx + o.vz * dz > 0, '폭포 밑에서 바깥으로 퍼진다'); }
assert(pool(FALLS.x, FALLS.z + 1).foam > 0.8 && pool(0, -26).foam < 0.4, '거품은 폭포 가까이에');
const t0 = performance.now(), grid = flowGrid(opt), n = grid.pos.length / 2;
assert(n > 1500 && n < 9000, `점 ${n}`); assert.equal(grid.flow.length, n * 4); assert(grid.flow.every(Number.isFinite)); assert(Math.max(...grid.index) === n - 1);
for (let i = 0; i < n; i++) { assert(Math.hypot(grid.flow[i * 4], grid.flow[i * 4 + 1]) <= 1.71); assert(edgeOf(grid.pos[i * 2], grid.pos[i * 2 + 1]) < 2, '물 밖으로 번지지 않는다'); }
// 다른 구역: 물이 물길 밖으로 번지지 않고, 폭이 자리마다 달라도(용소·살둔) 물길을 다 덮는다
const [Y, SA, SU, SB, GA, MK] = await Promise.all(['yongso', 'saldun', 'sutasa', 'sambong', 'garisan', 'miyak'].map((f) => import(`../src/${f}-rules.js`)));
const west = makeFlow({ line: SA.WEST, half: (_, z) => SA.westHalf(z) }), east = makeFlow({ line: SA.EAST, half: SA.EAST_HALF }), meet = joinFlow(west, east);
for (const [name, o, edge] of [
  ['용소', { line: Y.RIVER, half: (_, z) => Y.halfOf(z), wide: 6.6 }, (x, z) => (Math.abs(z) < 75 ? Y.edgeOf(x, z) : 0)],
  ['살둔', { lines: [SA.WEST, SA.EAST], wide: 3.3, at: meet }, SA.edgeOf], ['수타사', { line: SU.STREAM, half: SU.HALF, pool: SU.POOL }, SU.edgeOf], ['삼봉', { line: SB.STREAM, half: SB.HALF }, SB.edgeOf],
  ['가리산', { line: GA.STREAM, half: GA.HALF, pool: GA.POOL, fall: GA.FALLS }, GA.edgeOf], ['미약골', { line: MK.STREAM, half: MK.STREAM_HALF, pool: { ...MK.SPRING, r: 2.3 } }, null],
]) {
  const t1 = performance.now(), g = flowGrid(o), n = g.pos.length / 2, seen = new Set(); assert(n > 300 && n < 20000, `${name} 점 ${n}`); assert(g.flow.every(Number.isFinite), name); console.log(`${name} 점 ${n}개, ${Math.round(performance.now() - t1)}ms`);
  for (let i = 0; i < n; i++) { seen.add(Math.round(g.pos[i * 2] / 0.45) + ',' + Math.round(g.pos[i * 2 + 1] / 0.45)); if (edge) assert(edge(g.pos[i * 2], g.pos[i * 2 + 1]) < 2, `${name}: 물 밖으로 번지지 않는다`); }
  for (const line of o.lines ?? [o.line]) for (const [x, z] of line) assert(seen.has(Math.round(x / 0.45) + ',' + Math.round(z / 0.45)), `${name}: 물길이 끊겼다`);
}
assert(Math.max(...Y.RIVER.map(([, z]) => Y.halfOf(z))) <= 6.6 && Math.max(...SA.WEST.map(([, z]) => SA.westHalf(z))) <= 3.3, 'wide 가 가장 넓은 반폭보다 크다');
assert(meet(SA.MEET.x, SA.MEET.z).foam < 0.1 && meet(SA.MEET.x, SA.MEET.z).vz > 0.5, '두 물이 만나는 곳에 물가 거품이 남지 않고 아래로 흐른다');
console.log(`물 흐름 시험 통과: 점 ${n}개, ${Math.round(performance.now() - t0)}ms`);
