// 용소계곡 산책: 저절로 완주되는지, 길이 물에 잠기거나 바위벽·나무에 막히지 않는지, 멈춤과 물소리. node tools/test-yongso.mjs
import assert from 'node:assert/strict';
import { TRAIL, STOPS, ITEMS, TREES, TOWER, RAPID, POOL, REST, SIGN, edgeOf, wallOf, pathY, groundY, createWalk, waterAt, nearCamera, gorgeOf, GORGE_Z, LOOK_AT, LOOK_SEC, LOOK_EYE, riverX, lookUp, TOWER_EYE } from '../src/yongso-rules.js';
import { nearestOn, lengthOf } from '../src/nine-walk.js';

const loop = [...TRAIL, TRAIL[0]], len = lengthOf(loop);
assert(len > 210 && len < 275, `한 바퀴 ${len}`); assert(TREES.length > 150, `나무 ${TREES.length}`);
for (const t of [...TREES, TOWER]) assert(nearestOn(loop, t.x, t.z).d > (t.r ?? 0) + 2, `길을 막음 ${t.x},${t.z}`);
loop.forEach(([x, z], i) => {
  const e = edgeOf(x, z), cross = z > 38 || z < -47;
  assert(e < wallOf(z) - 2, `벽 속 ${x},${z}`);
  if (!cross) assert(e > -0.3, `길이 물에 잠김 ${x.toFixed(1)},${z.toFixed(1)} ${e.toFixed(2)}`);
  if (!cross && e > 1.7) assert(Math.abs(groundY(x, z) - pathY(x, z)) < 0.01, '발이 땅에 닿는다');
  if (i) { const [a, b] = loop[i - 1]; assert(Math.abs(pathY(x, z) - pathY(a, b)) < 0.35 * Math.hypot(x - a, z - b) + 0.01, `가파름 ${z}`); }
});
for (const t of TREES) assert(nearCamera(t.x, t.z) > 3, '나무가 화면을 막음');
assert.equal(STOPS.length, 5); assert.equal(STOPS.filter((s) => s.geo).length, 1);

function stroll(w, tap) {
  const log = [], stands = []; let t = 0, rest = 0, was = false, prev = w.at;
  for (; t < 400 && !w.finished; t += 0.05) {
    if (tap && w.waiting) w.launch();
    for (const e of w.update(0.05)) log.push({ ...e, t });
    if (w.resting) rest += 0.05;
    if (w.standing) { if (!was) stands.push(0); stands[stands.length - 1] += 0.05; }
    was = w.standing; assert(Number.isFinite(w.view));
    if (w.standing) { const o = [SIGN, RAPID, { x: riverX(GORGE_Z - 12), z: GORGE_Z - 12 }, POOL, TOWER][stands.length - 1], a = w.at, d = Math.atan2(o.x - a.x, o.z - a.z) - w.view; assert(Math.abs(Math.sin(d)) < (stands.length === 3 ? 0.5 : 0.23) && Math.cos(d) > 0, `멈춘 곳에서 볼거리를 본다 ${stands.length} ${d.toFixed(2)}`); }
    const a = w.at, cx = a.x - Math.sin(w.view) * 6.4, cz = a.z - Math.cos(w.view) * 6.4; assert(Math.abs(a.z - GORGE_Z) > 20 || edgeOf(cx, cz) < wallOf(cz) - 0.3, `화면이 바위벽 속 ${a.x.toFixed(1)},${a.z.toFixed(1)}`); assert(Math.hypot(a.x - prev.x, a.z - prev.z) < 0.2, '순간이동 없음'); prev = a;
  }
  return { log, t, rest, stands };
}
let w = createWalk(); const r = stroll(w, true), stories = r.log.filter((e) => e.type === 'story');
assert.deepEqual(stories.map((e) => e.i), [0, 1, 2, 3, 4], '이야기 다섯이 차례로');
for (let i = 1; i < 5; i++) assert(stories[i].t - stories[i - 1].t > 14.5, `앞 글이 사라진 뒤 다음 글 ${i}`);
assert.equal(r.log.filter((e) => e.type === 'item').length, ITEMS.length); assert.equal(r.log.at(-1).type, 'finish');
[2, 5, LOOK_SEC, 5, 5].forEach((sec, i) => assert(Math.abs(r.stands[i] - sec) < 0.11, `멈춘 시간 ${r.stands}`)); assert.equal(r.stands.length, 5);
assert(r.rest > 8 && r.rest < 10);
// 버튼을 누르지 않아도 저절로 발을 담그고, 음악 한 곡(164.4초) 안에 끝난다
w = createWalk([0, 1, 2]); const lazy = stroll(w, false);
assert(w.finished && lazy.t < 164, `한 바퀴 ${lazy.t}초`); assert(!lazy.log.some((e) => e.type === 'item'));
// 협곡: 벽이 좁고 높으며, 5초 동안 물가에서 하늘까지 올려다보고 제자리로 돌아온다
assert(wallOf(GORGE_Z) < 6.5 && wallOf(30) > 10); { const x = riverX(GORGE_Z) + 2.7 + wallOf(GORGE_Z) + 3; assert(groundY(x, GORGE_Z) > 17); } assert(gorgeOf(REST.z) < 0.45);
{ const e = TOWER_EYE, d = Math.hypot(TOWER.x - e.x, TOWER.z - e.z), up = (groundY(TOWER.x, TOWER.z) + 4.02 - e.y) / d; assert(0.5 - up / Math.tan(e.fov * Math.PI / 360) / 2 > 0.24, '석탑 꼭대기가 위쪽 이야기 글에 가린다'); }
assert.equal(lookUp(0).k, 0); assert(lookUp(LOOK_SEC).k < 0.001); let full = 0, up = -1; for (let t = 0; t <= LOOK_SEC; t += 0.05) { const o = lookUp(t); if (o.k > 0.999) full += 0.05; assert(o.pitch >= up); up = o.pitch; }
assert(full > 4.8 && full < 5.6, `올려다보는 시간 ${full}`); assert(lookUp(1.5).pitch < 0.1 && up > 1); assert(edgeOf(LOOK_EYE.x, LOOK_EYE.z) < -2 && LOOK_AT === 2);
// 물소리: 여울에서 가장 크고 소에서 가장 잦아든다
const v = (s) => waterAt(s.x, s.z).v; assert(v(STOPS[1]) > 0.9); assert(v(STOPS[2]) < 0.25); assert(v(REST) > 0.2 && v(REST) < 0.7);
console.log(`yongso ok (한 바퀴 ${len.toFixed(0)}, ${r.t.toFixed(0)}~${lazy.t.toFixed(0)}초, 나무 ${TREES.length}, 이야기 ${stories.map((e) => e.t.toFixed(0))})`);
