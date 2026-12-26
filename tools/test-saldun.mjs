// 살둔계곡 산책: 저절로 완주되는지, 길이 물·산·나무에 막히지 않는지, 평상에 누워 하늘을 보는 시간. node tools/test-saldun.mjs
import assert from 'node:assert/strict';
import { TRAIL, STOPS, ITEMS, TREES, MEET, REST, SIGN, DECK, EYE, WEST, SKY_FROM, SKY_TO, edgeOf, hillOf, groundY, createWalk, waterAt, nearCamera, gazeOf, lyingAt } from '../src/saldun-rules.js';
import { nearestOn, lengthOf } from '../src/nine-walk.js';

const loop = [...TRAIL, TRAIL[0]], len = lengthOf(loop);
assert(len > 220 && len < 260, `한 바퀴 ${len}`); assert(TREES.length > 150, `나무 ${TREES.length}`);
for (const t of TREES) { assert(nearestOn(loop, t.x, t.z).d > 3, `길을 막음 ${t.x},${t.z}`); assert(nearCamera(t.x, t.z) > 3, '나무가 화면을 막음'); }
// 물은 세 번만 건넌다: 남쪽 다리와 북쪽 징검다리 둘. 나머지 길은 마른 땅이고 발이 땅에 닿는다
let crossings = 0, wet = false;
for (const [x, z] of loop) {
  const e = edgeOf(x, z); assert.equal(hillOf(x, z), 0, `산비탈 ${x},${z}`);
  if (e < 0 && !wet) crossings++; wet = e < 0;
  if (e < 0) assert(z > 28 || z < -34, `길이 물에 잠김 ${x.toFixed(1)},${z.toFixed(1)}`);
  if (e > 1.4) assert(Math.abs(groundY(x, z)) < 0.01, '발이 땅에 닿는다');
}
assert.equal(crossings, 3);
// 평상은 마른 땅에, 길을 막지 않고 놓이고 눈은 그 위에 있다
assert(edgeOf(DECK.x, DECK.z) > 4 && nearestOn(loop, DECK.x, DECK.z).d > DECK.d / 2 - 0.1); assert(Math.hypot(EYE.x - DECK.x, EYE.z - DECK.z) < 0.5 && EYE.y > DECK.h);
assert(nearestOn(WEST, MEET.x, MEET.z).d < 0.5);
assert.equal(STOPS.length, 5); assert.equal(STOPS.filter((s) => s.geo).length, 1);
// 하늘: 눕기 전에는 보지 않고, 8초 넘게 하늘만 보다가, 일어나기 전에 돌아온다
assert.equal(gazeOf(null), 0); assert.equal(gazeOf(0), 0); assert(SKY_TO - SKY_FROM > 8 && SKY_TO - SKY_FROM < 9.5);
for (let t = SKY_FROM; t <= SKY_TO; t += 0.1) { assert(gazeOf(t) > 0.999); assert(lyingAt(t)); } assert(!lyingAt(null));

function stroll(w, tap) {
  const log = [], stands = []; let t = 0, rest = 0, sky = 0, was = false, prev = w.at;
  for (; t < 400 && !w.finished; t += 0.05) {
    if (tap && w.waiting) w.launch();
    for (const e of w.update(0.05)) log.push({ ...e, t });
    if (w.resting) rest += 0.05; else assert.equal(gazeOf(w.act), 0, '걷는 동안에는 하늘에서 돌아와 있다');
    if (gazeOf(w.act) > 0.999) sky += 0.05;
    if (w.standing) { if (!was) stands.push(0); stands[stands.length - 1] += 0.05; }
    was = w.standing; assert(Number.isFinite(w.view));
    if (w.standing) { const o = [SIGN, MEET][stands.length - 1], a = w.at, d = Math.atan2(o.x - a.x, o.z - a.z) - w.view; assert(Math.abs(Math.sin(d)) < 0.23 && Math.cos(d) > 0, '멈춘 곳에서 볼거리를 본다'); }
    const a = w.at; assert(Math.hypot(a.x - prev.x, a.z - prev.z) < 0.2, '순간이동 없음'); prev = a;
  }
  return { log, t, rest, stands, sky };
}
let w = createWalk(); const r = stroll(w, true), stories = r.log.filter((e) => e.type === 'story');
assert.deepEqual(stories.map((e) => e.i), [0, 1, 2, 3, 4], '이야기 다섯이 차례로');
for (let i = 1; i < 5; i++) assert(stories[i].t - stories[i - 1].t > 14.5, `앞 글이 사라진 뒤 다음 글 ${i}`);
assert.equal(r.log.filter((e) => e.type === 'item').length, ITEMS.length); assert.equal(r.log.at(-1).type, 'finish');
[2, 5].forEach((sec, i) => assert(Math.abs(r.stands[i] - sec) < 0.11, `멈춘 시간 ${r.stands}`)); assert.equal(r.stands.length, 2); assert(r.sky > 8 && r.sky < 9.5, `하늘 ${r.sky}`);
// 버튼을 누르지 않아도 저절로 눕고, 음악 한 곡(175초) 안에 끝난다
w = createWalk([0, 1, 2]); const lazy = stroll(w, false);
assert(w.finished && lazy.sky > 8 && lazy.t - r.t < 5.2 && lazy.t < 175, `한 바퀴 ${lazy.t}초`); assert(!lazy.log.some((e) => e.type === 'item'));
// 물소리: 두 물이 만나는 곳 앞에서 가장 크고 평상에서는 잔잔하다
const v = (s) => waterAt(s.x, s.z).v; assert(v(STOPS[2]) > 0.7); assert(v(REST) > 0.1 && v(REST) < v(STOPS[2]));
console.log(`saldun ok (한 바퀴 ${len.toFixed(0)}, ${r.t.toFixed(0)}~${lazy.t.toFixed(0)}초, 하늘 ${r.sky.toFixed(1)}초, 나무 ${TREES.length}, 이야기 ${stories.map((e) => e.t.toFixed(0))}, 물소리 ${v(STOPS[2]).toFixed(2)}/${v(REST).toFixed(2)})`);
