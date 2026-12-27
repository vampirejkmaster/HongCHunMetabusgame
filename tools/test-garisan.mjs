// 가리산 산책: 저절로 완주되는지, 오르막이 너무 가파르지 않은지, 명소를 5초 넘게 보는지, 정상이 트이는 때가 음악과 맞는지. node tools/test-garisan.mjs
import assert from 'node:assert/strict';
import { TRAIL, STOPS, ITEMS, TREES, SIGN, VIEW, WELL, REST, FOOT, CRAGS, FALLS, SPRING, STONE, SHOTS, LAKE_Y, IN, TURN, TURNED, OUT, SIT, RANGE_YAW, LAKE_YAW, RANGES, FOREST, crestOf, edgeOf, groundY, liftAt, trailD, nearCamera, openTo, clearOf, createWalk, waterAt, lookOf, panOf, lookEye } from '../src/garisan-rules.js';
import { nearestOn, lengthOf, pointAt, canGaze } from '../src/nine-walk.js';

const loop = [...TRAIL, TRAIL[0]], len = lengthOf(loop);
assert(TREES.length > 220, `나무 ${TREES.length}`);
for (const t of TREES) assert(nearestOn(loop, t.x, t.z).d > 2.7 && nearCamera(t.x, t.z) > 2.7 && edgeOf(t.x, t.z) > 1.5 && clearOf(t.x, t.z, groundY(t.x, t.z) + 9.4 * t.k), `나무가 막음 ${t.x},${t.z}`);
// 길: 마르고, 정상까지 10 넘게 오르며, 걷기 힘들 만큼 가파르지 않다
let steep = 0; for (let s = 0; s < len - 1; s++) { const a = pointAt(loop, s), b = pointAt(loop, s + 1); steep = Math.max(steep, Math.abs(liftAt(a.x, a.z) - liftAt(b.x, b.z))); assert(edgeOf(a.x, a.z) > 2.5, '마른 길'); }
assert(steep < 0.28, `비탈 ${steep}`); assert(groundY(REST.x, REST.z) - groundY(TRAIL[0][0], TRAIL[0][1]) > 10); for (const [x, z] of loop) assert(groundY(x, z) <= groundY(REST.x, REST.z) + 0.1, '정상이 길에서 가장 높다');
for (const c of CRAGS) assert(trailD(c.x, c.z) > c.r + 3 && nearCamera(c.x, c.z) > c.r + 3 && c.top - groundY(c.x, c.z) > 8, '봉우리에 부딪히지 않는다');
assert(trailD(SPRING.x, SPRING.z) > 2.5 && trailD(STONE.x, STONE.z) > 2 && trailD(FALLS.x, FALLS.z) > 7 && Math.hypot(SIGN.x - TRAIL[0][0], SIGN.z - TRAIL[0][1]) > 5 && openTo(FOOT.x, FOOT.z) < 0.01);
assert.equal(STOPS.length, 6); assert.equal(STOPS.filter((s) => s.geo).length, 1);
// 명소마다 다 드러난 채 5초 넘게 본다. 눈은 땅속으로 들어가지 않는다
for (const [i, sec] of [[1, 10], [2, 8.4], [3, 8.4]]) {
  let full = 0; for (let t = 0; t <= sec; t += 0.05) if (SHOTS[i](t).k > 0.999) full += 0.05;
  assert(full > 5, `자리 ${i} 다 드러난 시간 ${full.toFixed(1)}`); assert(SHOTS[i](0).k < 0.001 && SHOTS[i](sec).k < 0.001); const e = SHOTS[i](4).eye; assert(e.y > groundY(e.x, e.z) + 1);
}
// 정상: 산줄기를 5초, 옆으로 돌아 호수를 5초 넘게. 앞의 땅이 호수를 가리지 않는다
assert.equal(lookOf(null), 0); assert(TURN - IN > 5 && OUT - TURNED > 5 && lookOf(IN) > 0.999 && lookOf(OUT) > 0.999 && panOf(TURN) === 0 && panOf(TURNED) === 1 && SIT > OUT);
const e = lookEye(TURNED); assert(Math.abs(lookEye(IN).yaw - RANGE_YAW) < 1e-9 && Math.abs(e.yaw - LAKE_YAW) < 1e-9);
for (let k = 0.04; k < 0.9; k += 0.03) { const d = 170 * k, x = e.x + Math.sin(e.yaw) * d, z = e.z + Math.cos(e.yaw) * d; assert(groundY(x, z) < e.y + (LAKE_Y - e.y) * k, `땅이 호수를 가림 ${d.toFixed()}`); }

function stroll(w, tap) {
  const log = [], stands = []; let t = 0, was = false, prev = w.at, open = 0, gaze = new Set();
  for (; t < 400 && !w.finished; t += 0.05) {
    if (tap && w.waiting) w.launch();
    for (const ev of w.update(0.05)) log.push({ ...ev, t });
    if (!open && w.act >= IN) open = t; if (!w.resting) assert(lookOf(w.act) < 0.12 || w.act < 1.1, '걷기 시작할 때는 화면이 거의 돌아와 있다');
    const s = w.stood, shot = s && SHOTS[s.i] ? SHOTS[s.i](s.t) : w.act === null ? null : { k: lookOf(w.act) }; if (canGaze(w, shot)) gaze.add(s ? s.i : 'top');
    if (w.standing) { if (!was) stands.push(0); stands[stands.length - 1] += 0.05; } was = w.standing;
    assert(Number.isFinite(w.view)); const a = w.at; assert(Math.hypot(a.x - prev.x, a.z - prev.z) < 0.2, '순간이동 없음'); prev = a;
  }
  return { log, t, stands, open, gaze };
}
const r = stroll(createWalk(), true), w = createWalk([0, 1, 2]), lazy = stroll(w, false), stories = r.log.filter((ev) => ev.type === 'story');
console.log(`한 바퀴 ${len.toFixed(0)}, 이야기 ${stories.map((ev) => ev.t.toFixed(0))}, 나무 ${TREES.length}, 비탈 ${steep.toFixed(2)}\n정상이 트임 ${lazy.open.toFixed(1)}초(바로 누르면 ${r.open.toFixed(1)}), 완주 ${r.t.toFixed(1)}~${lazy.t.toFixed(1)}초`);
assert.deepEqual(stories.map((ev) => ev.i), [0, 1, 2, 3, 4, 5], '이야기 여섯이 차례로');
for (let i = 1; i < 6; i++) assert(stories[i].t - stories[i - 1].t > 14.5, `앞 글이 사라진 뒤 다음 글 ${i}`);
assert.equal(r.log.filter((ev) => ev.type === 'item').length, ITEMS.length); assert.equal(r.log.at(-1).type, 'finish');
[2, 10, 8.4, 8.4].forEach((sec, i) => assert(Math.abs(r.stands[i] - sec) < 0.11, `멈춘 시간 ${r.stands}`)); assert.equal(r.stands.length, 4); assert.deepEqual([...lazy.gaze], [1, 2, 'top', 3], '명소마다 바라보기 버튼');
// 음악은 102초에 활짝 트이고 125초까지 넓게 이어지며 166초쯤 잦아든다. 한 곡은 168.4초
assert(lazy.open > 100 && lazy.open < 102.5, `트임 ${lazy.open}`); assert(w.finished && lazy.t < 168, `한 바퀴 ${lazy.t}초`);
const v = (o) => waterAt(o.x, o.z).v; assert(v(FOOT) > 0.25 && v(WELL) > 0.1 && v(WELL) < v(FOOT) && v(VIEW) < 0.05 && v(REST) < 0.05);
// 정상에서 보는 먼 풍경: 가까운 세 산줄기는 호수 쪽에서 물 아래로 낮아지고, 호숫가 숲은 물 밖에 서서 호수로 가는 눈길을 막지 않는다
for (const o of RANGES.slice(0, 3)) for (let az = -0.6; az <= -0.3; az += 0.05) assert(crestOf(o, az) < LAKE_Y + 4, `산이 호수를 가림 ${o.R} ${az}`);
assert(FOREST.length > 300, `숲 ${FOREST.length}`); const eye = lookEye(TURNED);
for (const t of FOREST) { assert(t.y >= LAKE_Y && t.z > -134, `숲이 물에 잠김 ${t.x},${t.z}`); assert(t.y + t.k * 1.5 < eye.y - 0.3 * Math.hypot(t.x - eye.x, t.z - eye.z), `숲이 호수를 가림 ${t.x},${t.z}`); }
console.log('garisan ok');
