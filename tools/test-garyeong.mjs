// 가령폭포 산책: 저절로 완주되는지, 길이 물·언덕·나무에 막히지 않는지, 눈 뜨는 때가 음악과 맞는지. node tools/test-garyeong.mjs
import assert from 'node:assert/strict';
import { TRAIL, STOPS, ITEMS, TREES, FALLS, SIGN, VIEW, REST, CLIFF, OPEN, edgeOf, hillOf, groundY, cliffTop, createWalk, waterAt, nearCamera, shutOf, lookUp, viewShot, LOOK_EYE, VIEW_EYE } from '../src/garyeong-rules.js';
import { nearestOn, lengthOf } from '../src/nine-walk.js';

const loop = [...TRAIL, TRAIL[0]], len = lengthOf(loop);
assert(len > 240 && len < 265, `한 바퀴 ${len}`); assert(TREES.length > 220, `나무 ${TREES.length}`);
for (const t of TREES) assert(nearestOn(loop, t.x, t.z).d > 2.6 && nearCamera(t.x, t.z) > 2.6 && edgeOf(t.x, t.z) > 1.5, `나무가 막음 ${t.x},${t.z}`);
// 물은 두 번만 건넌다: 남쪽 다리와 폭포 앞 징검다리. 나머지 길은 평평한 마른 땅이다
let crossings = 0, wet = false;
for (const [x, z] of loop) {
  const e = edgeOf(x, z); assert(hillOf(x, z) < 0.01, `언덕 ${x},${z}`);
  if (e < 0 && !wet) crossings++; wet = e < 0;
  if (e < 0) assert(z > 28 || z < -18, `길이 물에 잠김 ${x.toFixed(1)},${z.toFixed(1)}`);
  if (e > 1.4) assert(Math.abs(groundY(x, z)) < 0.01, '발이 땅에 닿는다');
}
assert.equal(crossings, 2);
assert(cliffTop(0) > 30 && groundY(4, CLIFF.z - CLIFF.r - 6) > 30, '폭포 절벽이 높다');
for (const e of [LOOK_EYE, VIEW_EYE]) assert(e.y > groundY(e.x, e.z) + 0.2, '눈이 땅 위에 있다');
assert.equal(STOPS.length, 5); assert.equal(STOPS.filter((s) => s.geo).length, 1);
// 눈: 감은 채 6초, 화면은 깜깜할 때만 옮겨지고, 눈을 뜬 뒤 8초 넘게 위로만 올려다본다
assert.equal(shutOf(null), 0); assert.equal(shutOf(1), 0); let dark = 0, look = 0, up = -1;
for (let t = 1; t < 20; t += 0.05) { const k = shutOf(t), o = lookUp(t); if (k > 0.999) dark += 0.05; if (t < 10 && o.k > 0 && o.k < 1) assert(k > 0.999); if (k < 0.5 && o.k > 0.999) look += 0.05; assert(o.pitch >= up); up = o.pitch; }
assert(dark > 5.9 && dark < 6.3, `깜깜한 시간 ${dark}`); assert(look > 8 && look < 9.5, `올려다보는 시간 ${look}`); assert(up > 0.9);
assert.equal(viewShot(0), 0); for (const t of [1.2, 3.7, 6.2]) assert(viewShot(t) > 0.999, '폭포를 5초 동안 본다'); assert(viewShot(7.4) < 0.001);

function stroll(w, tap) {
  const log = [], stands = []; let t = 0, was = false, prev = w.at, open = 0, sat = 0;
  for (; t < 400 && !w.finished; t += 0.05) {
    if (w.waiting && !sat) sat = t;
    if (tap && w.waiting) w.launch();
    for (const e of w.update(0.05)) log.push({ ...e, t });
    if (!open && w.act >= OPEN + 0.75) open = t;
    if (!w.resting) assert(lookUp(w.act).k < 0.001 && shutOf(w.act) === 0, '걷는 동안에는 눈을 뜨고 돌아와 있다');
    if (w.standing) { if (!was) stands.push(0); stands[stands.length - 1] += 0.05; }
    was = w.standing; assert(Number.isFinite(w.view));
    if (w.standing) { const o = [SIGN, FALLS][stands.length - 1], a = w.at, d = Math.atan2(o.x - a.x, o.z - a.z) - w.view; assert(Math.abs(Math.sin(d)) < 0.23 && Math.cos(d) > 0, '멈춘 곳에서 볼거리를 본다'); }
    const a = w.at; assert(Math.hypot(a.x - prev.x, a.z - prev.z) < 0.2, '순간이동 없음'); prev = a;
  }
  return { log, t, stands, open, sat };
}
let w = createWalk(); const r = stroll(w, true), stories = r.log.filter((e) => e.type === 'story');
console.log(`한 바퀴 ${len.toFixed(0)}, 앉음 ${r.sat.toFixed(0)}, 이야기 ${stories.map((e) => e.t.toFixed(0))}, 나무 ${TREES.length}`);
assert.deepEqual(stories.map((e) => e.i), [0, 1, 2, 3, 4], '이야기 다섯이 차례로');
for (let i = 1; i < 5; i++) assert(stories[i].t - stories[i - 1].t > 14.5, `앞 글이 사라진 뒤 다음 글 ${i}`);
assert.equal(r.log.filter((e) => e.type === 'item').length, ITEMS.length); assert.equal(r.log.at(-1).type, 'finish');
[2, 7.4].forEach((sec, i) => assert(Math.abs(r.stands[i] - sec) < 0.11, `멈춘 시간 ${r.stands}`)); assert.equal(r.stands.length, 2);
// 버튼을 누르지 않으면 음악이 터지는 130초에 눈을 뜨고, 음악 한 곡(171.6초)과 거의 함께 끝난다
w = createWalk([0, 1, 2]); const lazy = stroll(w, false);
console.log(`눈 뜨는 때 ${lazy.open.toFixed(1)}초(바로 누르면 ${r.open.toFixed(1)}), 완주 ${r.t.toFixed(0)}~${lazy.t.toFixed(0)}초`);
assert(Math.abs(lazy.open - 130) < 1, `눈 뜨는 때 ${lazy.open}`); assert(w.finished && lazy.t < 171.6, `한 바퀴 ${lazy.t}초`); assert(!lazy.log.some((e) => e.type === 'item'));
// 물소리: 이야기를 따라갈수록 커지고 돌아오며 작아진다
const v = STOPS.map((s) => waterAt(s.x, s.z).v); assert(v[0] < 0.25 && v[1] > 0.12 && v[2] > v[1] && v[3] > 0.7 && v[4] < v[3], `물소리 ${v}`); assert(waterAt(REST.x, REST.z).v > 0.95);
assert(Math.hypot(VIEW.x - FALLS.x, VIEW.z - FALLS.z) < 26);
console.log(`garyeong ok (물소리 ${v.map((x) => x.toFixed(2))})`);
