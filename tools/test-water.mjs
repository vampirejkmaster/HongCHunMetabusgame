// 물 흐름 지도: 물길을 따라 흐르는지, 가운데가 빠른지, 바위를 뚫지 않고 돌아가는지, 폭포 밑에서 퍼지는지. node tools/test-water.mjs
import assert from 'node:assert/strict';
import { makeFlow, flowGrid } from '../src/water-rules.js';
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
console.log(`물 흐름 시험 통과: 점 ${n}개, ${Math.round(performance.now() - t0)}ms`);
