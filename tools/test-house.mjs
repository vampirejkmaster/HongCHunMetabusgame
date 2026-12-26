// 규칙으로 짓는 집: 겉 크기와 문·창문 자리가 그대로인지, 면이 모두 바깥을 보는지. node tools/test-house.mjs
import assert from 'node:assert/strict';
import { MY_HOUSE, houseFaces, shadeAt } from '../src/house-rules.js';
import { solidsOf } from '../src/solids.js';
import { HOME_SPOTS } from '../src/lots.js';

const all = houseFaces(MY_HOUSE), faces = Object.values(all).flat(), pts = faces.flatMap((f) => f.p); let tri = faces.length * 2;
assert(pts.flat().every(Number.isFinite) && faces.every((f) => f.uv.flat().every(Number.isFinite))); assert.deepEqual(all, houseFaces(MY_HOUSE), '늘 같은 집');
const far = (k, list = pts) => Math.max(...list.map((p) => Math.abs(p[k]))), low = pts.filter((p) => p[1] < 1.8);
assert(far(0) <= 1.95 && far(2) <= 1.7, `처마 끝 ${far(0)} ${far(2)}`); assert(Math.max(...pts.map((p) => p[1])) <= 3.35, '높이는 전과 같다'); assert(Math.min(...pts.map((p) => p[1])) >= 0, '땅에 묻히지 않는다');
// 사람 키 아래에서 막히는 자리 밖으로 나온 것은 몸 두께보다 작다(디딤돌은 밟고 지나가는 높이)
const { house } = HOME_SPOTS, solid = solidsOf('duchon', { homes: [{ key: 'me', x: 0, z: 0 }] }).find((o) => Math.abs(o.x - house.x) < 1e-9 && Math.abs(o.z - house.z) < 1e-9); assert(solid && solid.hw >= 1.6 && solid.hd >= 1.3);
assert(far(0, low) - 1.6 < 0.2 && far(2, low.filter((p) => p[1] > 0.11)) - 1.3 < 0.2, '벽에서 튀어나온 것이 얇다');
// 문과 창문은 전에 있던 자리 (앞벽 z = 1.3)
const box = (m, x) => all[m].flatMap((f) => f.p).filter((p) => p[2] > 1.29 && Math.sign(p[0]) === Math.sign(x)); const door = box('door', 1), glass = box('glass', -1), mid = (l) => (Math.min(...l.map((p) => p[0])) + Math.max(...l.map((p) => p[0]))) / 2;
assert(Math.abs(mid(door) - 0.6) < 0.01 && Math.abs(mid(glass) + 0.7) < 0.01 && Math.abs(Math.max(...door.map((p) => p[1])) - 1.3) < 0.01);
// 지붕 면은 위나 바깥을 본다
for (const { p } of all.roof) { const u = p[1].map((v, i) => v - p[0][i]), v = p[3].map((q, i) => q - p[0][i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; assert(n[1] > -1e-9 && n[0] * p[0][0] + n[2] * p[0][2] + n[1] > 0, '지붕이 뒤집히지 않는다'); }
// 그늘: 처마 밑이 가장 어둡고, 벽 가운데는 거의 그대로, 지붕은 칠하지 않는다
const H = MY_HOUSE.h; assert(shadeAt(H, H - 0.01) < 0.55 && shadeAt(H, 1) > 0.97 && shadeAt(H, 0) < 0.75 && shadeAt(H, H) === 1);
assert(faces.every((f) => f.c.length === 4 && f.c.every((v) => v > 0.3 && v <= 1)) && all.roof.every((f) => f.c.every((v) => v === 1))); assert(new Set(all.wall.flatMap((f) => f.p.map((p) => p[1].toFixed(2)))).size >= 5, '벽을 나눠 그늘이 번진다');
assert(tri < 2500, `세모 ${tri}`); console.log(`집 시험 통과: 재료 ${Object.keys(all).length}, 세모 ${tri}, 높이 ${Math.max(...pts.map((p) => p[1])).toFixed(2)}`);
