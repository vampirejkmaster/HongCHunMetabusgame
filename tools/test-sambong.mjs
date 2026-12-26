// 삼봉약수 산책: 저절로 완주되는지, 길이 물·나무에 막히지 않는지, 봉우리가 드러나고 샘을 들여다보는 때가 음악과 맞는지. node tools/test-sambong.mjs
import assert from 'node:assert/strict';
import { TRAIL, STOPS, ITEMS, TREES, SIGN, VIEW, REST, SPRING, HOLES, PEAKS, IN, OUT, SIT, edgeOf, hillOf, groundY, createWalk, waterAt, nearCamera, inGap, peakOf, viewShot, viewEye, lookOf, fizzOf, mirrorOf, LOOK_EYE } from '../src/sambong-rules.js';
import { nearestOn, lengthOf } from '../src/nine-walk.js';

const loop = [...TRAIL, TRAIL[0]], len = lengthOf(loop);
assert(TREES.length > 220, `나무 ${TREES.length}`); for (const k of ['fir', 'larch', 'maple']) assert(TREES.filter((t) => t.kind === k).length > 50, k);
for (const t of TREES) assert(nearestOn(loop, t.x, t.z).d > 2.7 && nearCamera(t.x, t.z) > 2.7 && edgeOf(t.x, t.z) > 1.9 && !inGap(t.x, t.z), `나무가 막음 ${t.x},${t.z}`);
for (const [x, z] of loop) { assert(edgeOf(x, z) > 2.2 && hillOf(x, z) < 0.01 && Math.abs(groundY(x, z)) < 0.01, `마르고 평평한 길 ${x},${z}`); assert(Math.hypot(x - SPRING.x, z - SPRING.z) > SPRING.r + 1.2, '샘을 밟지 않는다'); }
assert(edgeOf(SPRING.x, SPRING.z) > 3); for (const h of HOLES) assert(Math.hypot(h.x - SPRING.x, h.z - SPRING.z) < SPRING.r - 0.3);
assert.equal(STOPS.length, 5); assert.equal(STOPS.filter((s) => s.geo).length, 1);
// 세 봉우리: 왼쪽부터 하나씩 드러나고, 떠나기 전에 모두 보인다. 앞의 언덕에 가리지 않는다
assert(PEAKS[0].h > PEAKS[1].h && PEAKS[1].h > PEAKS[2].h && PEAKS[0].x < PEAKS[1].x && PEAKS[1].x < PEAKS[2].x);
for (let i = 0; i < 3; i++) { assert.equal(peakOf(i, 0), 0); assert(peakOf(i, 3.95) > 0.99, `봉우리 ${i}`); if (i) assert(peakOf(i - 1, 0.5 + i * 0.85) > peakOf(i, 0.5 + i * 0.85) + 0.2, '하나씩'); }
const eye = viewEye(2); for (const p of PEAKS) for (let k = 0.05; k < 0.7; k += 0.05) { const x = eye.x + (p.x - eye.x) * k, z = eye.z + (p.z - eye.z) * k; assert(groundY(x, z) < eye.y + (p.h * 0.6 - eye.y) * k, `언덕이 봉우리를 가림 ${x.toFixed()},${z.toFixed()}`); }
assert.equal(viewShot(0), 0); for (const t of [3, 5.5, 8]) assert(viewShot(t) > 0.999 && [0, 1, 2].every((i) => peakOf(i, t) > 0.999), `세 봉우리를 5초 동안 본다 ${t}`); assert(viewShot(8.8) < 0.001);
// 샘: 8초 동안 들여다보고, 거품이 잦아든 뒤 산이 비친다
assert.equal(lookOf(null), 0); assert.equal(mirrorOf(null), 0); assert(OUT - IN > 9.9 && mirrorOf(9.4) > 0.999 && mirrorOf(14.4) > 0.999 && lookOf(IN) > 0.999 && lookOf(OUT) > 0.999 && LOOK_EYE.y > SPRING.y + 1);
assert(fizzOf(5) > 0.99 && mirrorOf(5) === 0 && fizzOf(10) < 0.2 && mirrorOf(10) > 0.99);

function stroll(w, tap) {
  const log = [], stands = []; let t = 0, was = false, prev = w.at, look = 0, sat = 0, open = 0;
  for (; t < 400 && !w.finished; t += 0.05) {
    if (w.waiting && !sat) sat = t;
    if (tap && w.waiting) w.launch();
    for (const e of w.update(0.05)) log.push({ ...e, t });
    if (!look && w.act >= IN) look = t; if (!open && w.stood?.i === 1) open = t;
    if (!w.resting) assert(lookOf(w.act) < 0.001, '걷는 동안에는 화면이 돌아와 있다');
    if (w.standing) { if (!was) stands.push(0); stands[stands.length - 1] += 0.05; }
    was = w.standing; assert(Number.isFinite(w.view));
    const a = w.at; assert(Math.hypot(a.x - prev.x, a.z - prev.z) < 0.2, '순간이동 없음'); prev = a;
  }
  return { log, t, stands, look, sat, open };
}
let w = createWalk(); const r = stroll(w, true), stories = r.log.filter((e) => e.type === 'story');
w = createWalk([0, 1, 2]); const lazy = stroll(w, false);
console.log(`한 바퀴 ${len.toFixed(0)}, 샘 앞 ${r.sat.toFixed(1)}, 이야기 ${stories.map((e) => e.t.toFixed(0))}, 나무 ${TREES.length}\n봉우리 ${lazy.open.toFixed(1)}초, 들여다봄 ${lazy.look.toFixed(1)}(바로 누르면 ${r.look.toFixed(1)}), 완주 ${r.t.toFixed(1)}~${lazy.t.toFixed(1)}초`);
assert.deepEqual(stories.map((e) => e.i), [0, 1, 2, 3, 4], '이야기 다섯이 차례로');
for (let i = 1; i < 5; i++) assert(stories[i].t - stories[i - 1].t > 14.5, `앞 글이 사라진 뒤 다음 글 ${i}`);
assert.equal(r.log.filter((e) => e.type === 'item').length, ITEMS.length); assert.equal(r.log.at(-1).type, 'finish');
[2, 8.8].forEach((sec, i) => assert(Math.abs(r.stands[i] - sec) < 0.11, `멈춘 시간 ${r.stands}`)); assert.equal(r.stands.length, 2);
// 음악은 80초에 활짝 열리고 115~135초에 고요해지며 165초쯤 잦아든다. 한 곡은 170.4초
assert(lazy.open > 77 && lazy.open < 81, `봉우리 ${lazy.open}`); assert(lazy.look > 116 && lazy.look + OUT - IN < 135, `들여다봄 ${lazy.look}`); assert(w.finished && lazy.t < 168, `한 바퀴 ${lazy.t}초`); assert(SIT > OUT - 1 + 1.8);
const v = (o) => waterAt(o.x, o.z).v; assert(v({ x: 18.8, z: 26.5 }) > 0.4 && v(VIEW) < 0.1 && v(REST) < v({ x: 18.8, z: 26.5 })); assert(Math.hypot(SPRING.x - REST.x, SPRING.z - REST.z) < 4 && Math.hypot(SIGN.x - TRAIL[0][0], SIGN.z - TRAIL[0][1]) > 5);
console.log('sambong ok');
