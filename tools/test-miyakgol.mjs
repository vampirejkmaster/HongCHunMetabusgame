// 미약골 산책: 저절로 한 바퀴를 걸어 완주되는지, 배를 안 눌러도 이어지는지, 길을 막는 나무가 없는지. node tools/test-miyakgol.mjs
import assert from 'node:assert/strict';
import { TRAIL, STREAM, STOPS, ITEMS, TREES, CANDLE, FALLS, BRIDGE, createWalk, waterAt, SIGN, VIEW_SEC, VIEW_EYE, viewShot, CUTS, FALLS_SEC, FALLS_EYE, fallsShot } from '../src/miyak-rules.js';
import { nearestOn, lengthOf, cleanRecord, pointAt, canGaze } from '../src/nine-walk.js';

const loop = [...TRAIL, TRAIL[0]], LOOP = lengthOf(loop);
assert(LOOP > 220 && LOOP < 270, `한 바퀴 ${LOOP}`); assert(TREES.length > 120, `나무 ${TREES.length}`);
for (const t of [...TREES, CANDLE, FALLS]) assert(nearestOn(loop, t.x, t.z).d > (t.r ?? 0) + 2, `길을 막음 ${t.x},${t.z}`);
assert(BRIDGE.d < 0.6, '다리는 산책로와 물길이 만나는 곳');
for (const [x, z] of TRAIL) if (Math.hypot(x - BRIDGE.x, z - BRIDGE.z) > 6) assert(nearestOn(STREAM, x, z).d > 2.5, `길이 물에 잠김 ${x},${z}`);
assert.equal(STOPS.filter((s) => s.geo).length, 1);

// 끝까지 걸어 본다. tap: 샘 앞에서 배 띄우기를 누르는지
function stroll(w, tap) {
  const log = []; let t = 0, rest = 0, prev = w.at;
  for (; t < 400 && !w.finished; t += 0.05) {
    if (tap && w.waiting) w.launch();
    for (const e of w.update(0.05)) log.push({ ...e, t });
    if (w.resting) rest += 0.05;
    const a = w.at; assert(Math.hypot(a.x - prev.x, a.z - prev.z) < 0.2, '순간이동 없음'); prev = a;
  }
  return { log, t, rest };
}
let w = createWalk(), r = stroll(w, true);
const stories = r.log.filter((e) => e.type === 'story');
assert.deepEqual(stories.map((e) => e.i), [0, 1, 2, 3, 4], '이야기 다섯이 차례로');
for (let i = 1; i < 5; i++) assert(stories[i].t - stories[i - 1].t > 14.5, `앞 글이 사라진 뒤 다음 글 ${i}`);
assert.equal(r.log.filter((e) => e.type === 'item').length, ITEMS.length); assert.equal(r.log.at(-1).type, 'finish');
assert(r.t > 120 && r.t < 200, `한 바퀴 ${r.t}초`); assert(r.rest > 4 && r.rest < 7, `앉은 시간 ${r.rest}`);
assert(w.act > 80, '배도 다리까지 내려온다'); assert.equal(w.update(1).length, 0, '끝난 뒤에는 멈춘다');
// 배를 누르지 않아도 저절로 띄우고 완주한다. 이미 모은 조각은 다시 안 나온다
w = createWalk([0, 1, 2]); const lazy = stroll(w, false);
assert(w.finished && w.act > 80); assert(lazy.rest > 9 && lazy.rest < 11 && lazy.t < 173.9); assert(!lazy.log.some((e) => e.type === 'item'));
// 간판 앞 2초, 촛대바위 앞 VIEW_SEC 초를 서 있고 그쪽을 본다. 배를 띄운 뒤에는 끝까지 배가 화면 가운데 가까이 있다
{
  const v = createWalk(), stands = [], off = (o, a) => { const d = Math.atan2(o.x - a.x, o.z - a.z) - v.view; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); };
  for (let was = false; !v.finished; was = v.standing) {
    if (v.waiting) v.launch(); v.update(0.05);
    if (v.standing) { if (!was) stands.push(0); stands[stands.length - 1] += 0.05; assert(off([SIGN, CANDLE][stands.length - 1], v.at) < 0.01, '멈춘 곳에서 볼거리를 본다'); }
    if (v.act !== null && !v.resting) assert(off(pointAt(STREAM, v.act), v.at) < 0.2, '배가 화면 안에');
  }
  assert.equal(stands.length, 2); assert(Math.abs(stands[0] - 2) < 0.11 && Math.abs(stands[1] - VIEW_SEC) < 0.11, `멈춘 시간 ${stands}`);
}
// 촛대바위: 밑동부터 꼭대기(8.8)까지 화면에 다 든 채로 5초 넘게 머문다
{
  const d = Math.hypot(CANDLE.x - VIEW_EYE.x, CANDLE.z - VIEW_EYE.z), half = VIEW_EYE.fov * Math.PI / 360, top = Math.atan2(8.8 - VIEW_EYE.y, d), foot = Math.atan2(-VIEW_EYE.y, d); let full = 0;
  for (let t = 0; t <= VIEW_SEC; t += 0.05) { const { k, pitch } = viewShot(t); if (k > 0.999 && pitch + half > top + 0.05 && pitch - half < foot && pitch > 0.199) full += 0.05; }
  assert(full >= 5, `바위가 다 보이는 시간 ${full}`); assert(viewShot(VIEW_SEC).k < 0.001); for (const t of TREES) assert(Math.hypot(t.x - VIEW_EYE.x, t.z - VIEW_EYE.z) > 3, '나무가 화면을 막음');
}
// 가만히 바라보기: 멈춘 동안은 자리·장면·기다리는 시간이 그대로이고, 다시 누르면 이어서 걷는다. 완주까지의 길이는 멈춘 만큼만 늘어난다
{
  const v = createWalk(), shot = () => (v.stood?.i === 1 ? viewShot(v.stood.t) : null), go = (ok) => { for (let i = 0; i < 9000 && !ok(); i++) v.update(0.05); assert(ok()); };
  const still = () => { const a = JSON.stringify([v.at, v.act, v.stood, v.waiting]); v.hold(true); for (let i = 0; i < 600; i++) assert.equal(v.update(0.05).length, 0); assert.equal(JSON.stringify([v.at, v.act, v.stood, v.waiting]), a, '멈춘 동안 그대로'); };
  assert(!canGaze(v, null)); go(() => v.stood?.i === 0); assert(!canGaze(v, shot()), '간판 앞에서는 버튼이 없다');
  go(() => v.stood?.i === 1); assert(!canGaze(v, shot()), '화면이 옮겨 가는 동안은 없다'); go(() => v.stood.t > 2); assert(canGaze(v, shot())); assert(!canGaze(v, shot(), 0.5), '눈을 감은 동안은 없다');
  still(); assert(canGaze(v, { k: 0.5 }, 0.5), '멈춘 동안 버튼이 늘 남아 있다'); v.hold(false); go(() => !v.standing); assert(!canGaze(v, shot()));
  go(() => v.waiting); assert(canGaze(v, null)); still(); v.launch(); assert(!v.held && v.act !== null, '할 일을 누르면 멈춤이 풀린다'); go(() => v.finished); assert(!canGaze(v, null));
}
// 명소만 보기: 1분 남짓에 완주하고, 다 덮였을 때만 건너뛰며, 도장·조각은 똑같이 받는다. 폭포 앞에서도 5초 넘게 본다
for (const tap of [true, false]) {
  const v = createWalk([], true), log = [], stood = [0, 0, 0]; let t = 0, prev = v.at, full = 0, cuts = 0;
  for (; !v.finished && t < 200; t += 0.05) {
    if (tap && v.waiting) v.launch();
    const veil = v.veil, out = v.update(0.05), a = v.at; for (const e of out) log.push({ ...e, t });
    assert(v.veil >= 0 && v.veil <= 1);
    if (out.some((e) => e.type === 'cut')) { cuts++; assert(veil === 1 && v.veil === 1, '다 덮였을 때만 옮긴다'); if (cuts === 3) assert(nearestOn(STREAM, a.x, a.z).s + 7 - v.act < 0.1, '배도 따라와 있다'); }
    else assert(Math.hypot(a.x - prev.x, a.z - prev.z) < 0.2, '그 밖에는 순간이동 없음');
    if (v.stood) { stood[v.stood.i] += 0.05; assert.equal(v.veil, 0, '멈춰 보는 동안에는 덮지 않는다'); if (v.stood.i === 2 && fallsShot(v.stood.t) > 0.999) full += 0.05; }
    if (v.resting) assert.equal(v.veil, 0);
    prev = a;
  }
  assert.equal(cuts, CUTS.length); assert(t > 50 && t < 75, `명소만 보기 ${t}초`); if (!tap) console.log(`명소만 보기 ${t.toFixed(0)}초`);
  assert.deepEqual(log.filter((e) => e.type === 'story').map((e) => e.i), [0, 2, 3, 4]); assert.deepEqual(log.filter((e) => e.type === 'item').map((e) => e.i).sort(), [0, 1, 2]); assert.equal(log.at(-1).type, 'finish');
  const gone = [...log.filter((e) => e.type === 'cut' || e.type === 'finish')], told = log.filter((e) => e.type === 'story');
  for (const s of told) assert(gone.find((e) => e.t > s.t).t - s.t > 8, `글을 읽을 시간 ${s.i}`);
  assert(Math.abs(stood[1] - VIEW_SEC) < 0.11 && Math.abs(stood[2] - FALLS_SEC) < 0.11, `${stood}`); assert(full >= 5, `폭포가 다 보이는 시간 ${full}`);
}
assert.equal(createWalk([]).veil, 0); for (const t of TREES) assert(Math.hypot(t.x - FALLS_EYE.x, t.z - FALLS_EYE.z) > 3, '나무가 폭포를 막음');
// 물소리는 샘 앞에서 가장 크고 숲길에서는 없다
assert.equal(waterAt(2, -38).v, 1); assert.equal(waterAt(-43, 3).v, 0); assert.equal(waterAt(-24, -31).v, 0); assert(waterAt(38, -8).v > 0.15 && waterAt(38, -8).v < 0.4);
assert.deepEqual(cleanRecord(undefined), { done: false, items: [] }); assert.deepEqual(cleanRecord({ done: 1, items: [2, 9, 'x', 0] }), { done: false, items: [0, 2] });
console.log(`miyakgol ok (한 바퀴 ${LOOP.toFixed(0)}, ${r.t.toFixed(0)}초, 나무 ${TREES.length})`);
