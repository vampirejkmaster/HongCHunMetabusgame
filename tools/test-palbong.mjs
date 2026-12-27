// 팔봉산 산책: 저절로 완주되는지, 봉우리 여덟이 다 보이고 가려지지 않는지, 봉우리 깨우기가 맞는지, 하늘이 열리는 때와 해돋이가 음악과 맞는지. node tools/test-palbong.mjs
import assert from 'node:assert/strict';
import { TRAIL, STOPS, ITEMS, TREES, PEAKS, SIGN, REST, CAVE, VIEW, TUNNEL, NOTES, SHOTS, SHORE_EYE, REST_EYE, MIRROR_EYE, SHORE_SEC, CAVE_SEC, VIEW_SEC, MIRROR_SEC, OUTSIDE, IN, LIGHT, EACH, DAWN, RISEN, OUT, SIT, WATER_Y, cutShore, edgeOf, groundY, liftAt, trailD, nearCamera, clearOf, createWalk, waterAt, lookOf, lampsBy, dayOf, peakAt, squeeze } from '../src/palbong-rules.js';
import { nearestOn, lengthOf, pointAt, canGaze } from '../src/nine-walk.js';

const loop = [...TRAIL, TRAIL[0]], len = lengthOf(loop);
assert(TREES.length > 200, `나무 ${TREES.length}`);
for (const t of TREES) assert(nearestOn(loop, t.x, t.z).d > 2.6 && nearCamera(t.x, t.z) > 2.7 && edgeOf(t.x, t.z) > 2.3 && clearOf(t.x, t.z, groundY(t.x, t.z) + 7.6 * t.k), `나무가 막음 ${t.x},${t.z}`);
let steep = 0, wet = 0; for (let s = 0; s < len - 1; s += 0.5) { const a = pointAt(loop, s), b = pointAt(loop, s + 0.5); steep = Math.max(steep, 2 * Math.abs(liftAt(a.x, a.z) - liftAt(b.x, b.z))); if (edgeOf(a.x, a.z) < 0) wet += 0.5; assert(liftAt(a.x, a.z) > 0.8, '물에 잠기지 않는다'); }
assert(steep < 0.4, `비탈 ${steep}`); assert(wet > 15 && wet < 26, `다리 길이 ${wet}`);
// 굴 안의 길은 굴 벽에 닿지 않는다
for (let s = 0; s < len; s += 0.5) { const p = pointAt(loop, s); if (p.x < -18 && p.z < TUNNEL.from && p.z > TUNNEL.to) assert(Math.abs(p.x - TUNNEL.x) < TUNNEL.half * squeeze(p.z) - 0.7, `굴 벽에 닿음 ${p.x.toFixed(1)},${p.z.toFixed(1)}`); }
assert(CAVE.z < TUNNEL.from && CAVE.z > TUNNEL.to && trailD(SIGN.x, SIGN.z) > 4 && edgeOf(REST.x, REST.z) > 3);
assert.equal(PEAKS.length, 8); assert.equal(Math.max(...PEAKS.map((p) => p.top)), PEAKS[1].top, '2봉이 가장 높다'); for (let i = 1; i < 8; i++) assert(PEAKS[i].x - PEAKS[i - 1].x > PEAKS[i].r * 2, '봉우리가 하나씩 떨어져 있다');
assert.equal(STOPS.length, 6); assert.equal(STOPS.filter((s) => s.geo).length, 1);
// 능선을 보는 세 자리에서 땅이 봉우리 윗부분을 가리지 않는다
for (const e of [SHORE_EYE, REST_EYE, MIRROR_EYE]) for (const p of PEAKS) for (let k = 0.03; k < 0.93; k += 0.03) assert(groundY(e.x + (p.x - e.x) * k, e.z + (p.z - e.z) * k) < e.y + (p.top - 9 - e.y) * k, '땅이 봉우리를 가림');
for (const [i, sec] of [[1, SHORE_SEC], [3, VIEW_SEC], [4, MIRROR_SEC]]) {
  let full = 0; for (let t = 0; t <= sec; t += 0.05) if (SHOTS[i](t).k > 0.999) full += 0.05;
  assert(full > 5, `자리 ${i} 다 드러난 시간 ${full.toFixed(1)}`); assert(SHOTS[i](0).k < 0.001 && SHOTS[i](sec).k < 0.001); const e = SHOTS[i](4).eye; assert(e.y > Math.max(0, groundY(e.x, e.z)) + 0.2);
}
assert(CAVE_SEC - 1.4 - (OUTSIDE + 0.4) > 4.99, '굴을 나와 하늘을 5초 본다'); assert(SHOTS[2](2).eye.z > TUNNEL.to + 2 && SHOTS[2](OUTSIDE).eye.z < TUNNEL.to - 1);
// 봉우리 깨우기: 여덟이 하나씩 켜지고, 해가 다 뜬 모습을 5초 넘게 본다
assert.equal(lampsBy(null), 0); assert.equal(lampsBy(LIGHT - 0.1), 0); assert.equal(lampsBy(LIGHT), 1); assert.equal(lampsBy(LIGHT + 7 * EACH), 8); assert.equal(lampsBy(99), 8); assert(LIGHT > IN && LIGHT + 7 * EACH < DAWN);
assert(dayOf(null) === 0 && dayOf(DAWN) === 0 && dayOf(RISEN) === 1 && OUT - RISEN > 5 && lookOf(OUT) > 0.999 && SIT > OUT);
assert.equal(NOTES.length, 8); for (const f of NOTES) assert([5, 7, 9, 0, 2].includes((((Math.round(12 * Math.log2(f / 440)) + 9) % 12) + 12) % 12), '바장조의 다섯 음');
const row = (i) => [30 + i * 48, 200]; assert.equal(peakAt(row, 32, 230, 50), 0); assert.equal(peakAt(row, 175, 190, 50), 3); assert.equal(peakAt(row, 200, 500, 50), -1);

function stroll(w, tap) {
  const log = [], stands = [], gaze = new Set(); let t = 0, was = false, prev = w.at, open = 0, sun = 0;
  for (; t < 400 && !w.finished; t += 0.05) {
    if (tap && w.waiting) w.launch();
    for (const ev of w.update(0.05)) log.push({ ...ev, t });
    const s = w.stood; if (!open && s?.i === 2 && s.t >= OUTSIDE) open = t; if (!sun && w.act >= RISEN) sun = t; if (!w.resting) assert(lookOf(w.act) < 0.45 || w.act < 1.1, '걷기 시작할 때는 화면이 돌아오고 있다');
    const shot = s && SHOTS[s.i] ? SHOTS[s.i](s.t) : w.act === null ? null : { k: lookOf(w.act) }; if (canGaze(w, shot)) gaze.add(s ? s.i : 'sand');
    if (w.standing) { if (!was) stands.push(0); stands[stands.length - 1] += 0.05; } was = w.standing;
    assert(Number.isFinite(w.view)); const p = w.at; assert(Math.hypot(p.x - prev.x, p.z - prev.z) < 0.2, '순간이동 없음'); prev = p;
  }
  return { log, t, stands, open, sun, gaze };
}
const r = stroll(createWalk(), true), w = createWalk([0, 1, 2]), lazy = stroll(w, false), stories = r.log.filter((ev) => ev.type === 'story');
console.log(`한 바퀴 ${len.toFixed(0)}, 이야기 ${stories.map((ev) => ev.t.toFixed(0))}, 나무 ${TREES.length}, 비탈 ${steep.toFixed(2)}\n하늘이 열림 ${lazy.open.toFixed(1)}초, 해가 다 뜸 ${lazy.sun.toFixed(1)}초(바로 누르면 ${r.sun.toFixed(1)}), 완주 ${r.t.toFixed(1)}~${lazy.t.toFixed(1)}초`);
assert.deepEqual(stories.map((ev) => ev.i), [0, 1, 2, 3, 4, 5], '이야기 여섯이 차례로');
for (let i = 1; i < 6; i++) assert(stories[i].t - stories[i - 1].t > 14.5, `앞 글이 사라진 뒤 다음 글 ${i}`);
assert.equal(r.log.filter((ev) => ev.type === 'item').length, ITEMS.length); assert.equal(r.log.at(-1).type, 'finish');
[2, SHORE_SEC, CAVE_SEC, VIEW_SEC, MIRROR_SEC].forEach((sec, i) => assert(Math.abs(r.stands[i] - sec) < 0.11, `멈춘 시간 ${r.stands}`)); assert.equal(r.stands.length, 5); assert.deepEqual([...lazy.gaze], [1, 2, 3, 'sand', 4], '명소마다 바라보기 버튼');
// 음악은 42초에 처음 커지고, 95~122초에 고요했다가 126초에 활짝 트이며 174초쯤 끝난다. 화면은 음악보다 1초 남짓 늦게 시작한다
assert(lazy.open > 41 && lazy.open < 44.5, `하늘 ${lazy.open}`); assert(lazy.sun > 123.5 && lazy.sun < 126.5, `해돋이 ${lazy.sun}`); assert(w.finished && lazy.t < 173, `한 바퀴 ${lazy.t}초`);
const v = (o) => waterAt(o.x, o.z).v; assert(v(REST) > 0.1 && v(VIEW) < v(REST) && waterAt(10, 0).v > 0.45);
// 물가 자르기: 물 쪽은 남지 않고, 자른 끝은 물 높이에 맞닿으며, 마른 세모는 그대로다
{
  const tri = [0, 1, 0, 2, 1, 0, 0, 1, 2], c = Array(9).fill(0.5), wet = cutShore(tri, c, [-1, -1, -0.5]), dry = cutShore(tri, c, [1, 2, 3]), one = cutShore(tri, c, [1, -1, -1]), two = cutShore(tri, c, [1, 1, -1]);
  assert.equal(wet.pos.length, 0); assert.deepEqual(dry.pos, tri); assert.equal(one.far.length, 3); assert.equal(two.far.length, 6);
  for (const o of [one, two]) o.far.forEach((e, i) => { assert(e >= 0.12); if (e < 0.13) assert(Math.abs(o.pos[i * 3 + 1] - WATER_Y) < 0.05, '물가 끝이 물에 맞닿는다'); });
}
console.log('palbong ok');
