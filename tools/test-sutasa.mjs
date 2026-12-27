// 수타사 산책: 저절로 완주되는지, 길이 물·건물·나무에 막히지 않는지, 종과 떠오르는 때가 음악과 맞는지. node tools/test-sutasa.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { TRAIL, STOPS, ITEMS, TREES, HOUSES, SIGN, SWING, BELL, REST, POND, CAMERA_LINE, STRIKE, RISE, UP, DOWN, edgeOf, hillOf, groundY, liftAt, createWalk, waterAt, nearCamera, riseOf, hushOf, ringOf, riseEye, swingShot, SWING_EYE, photoOn, SIT } from '../src/sutasa-rules.js';
import { nearestOn, lengthOf } from '../src/nine-walk.js';

const loop = [...TRAIL, TRAIL[0]], len = lengthOf(loop);
assert(TREES.length > 220, `나무 ${TREES.length}`);
for (const t of TREES) assert(nearestOn(loop, t.x, t.z).d > 2.7 && nearCamera(t.x, t.z) > 2.7 && edgeOf(t.x, t.z) > 2.9, `나무가 막음 ${t.x},${t.z}`);
// 건물 처마까지의 네모에서 떨어진 거리. 길도 화면도 건물에 걸리지 않는다
const gap = (h, x, z, eave) => { const c = Math.cos(h.yaw), s = Math.sin(h.yaw), dx = x - h.x, dz = z - h.z, u = Math.abs(dx * c - dz * s) - h.w / 2 - eave, v = Math.abs(dx * s + dz * c) - h.d / 2 - eave; return Math.max(u, v); };
for (const h of HOUSES) { for (const [x, z] of loop) assert(gap(h, x, z, 0.3) > 0.6, `길이 건물에 막힘 ${x.toFixed(1)},${z.toFixed(1)}`); for (const [x, z] of CAMERA_LINE) assert(gap(h, x, z, 0.9) > 0, `화면이 건물에 걸림 ${x.toFixed(1)},${z.toFixed(1)}`); }
// 물은 두 번만 건넌다: 출렁다리와 돌다리. 다리 위가 아니면 평평한 마른 땅이다
let crossings = 0, wet = false;
for (const [x, z] of loop) {
  const e = edgeOf(x, z); assert(hillOf(x, z) < 0.01, `언덕 ${x},${z}`); assert(Math.hypot(x - POND.x, z - POND.z) > POND.r + 1.2, '연못에 빠짐');
  if (e < 0 && !wet) crossings++; wet = e < 0;
  if (e < 2.8) assert(liftAt(x, z) !== 0, `다리 없이 물가 ${x.toFixed(1)},${z.toFixed(1)}`); else if (!liftAt(x, z)) assert(Math.abs(groundY(x, z)) < 0.01, '발이 땅에 닿는다');
}
assert.equal(crossings, 2); assert.equal(STOPS.length, 5); assert.equal(STOPS.filter((s) => s.geo).length, 1);
// 종: 울린 뒤 음악이 잦아들고, 8초 동안 하늘에 떠 있는다
assert.equal(riseOf(null), 0); assert.equal(hushOf(null), 0); assert.equal(ringOf(1), 0); assert(hushOf(STRIKE) > 0.99 && hushOf(8) > 0.99 && hushOf(UP) === 0);
assert(DOWN - UP > 7.9 && riseOf(UP) > 0.999 && riseOf(DOWN) > 0.999); assert(ringOf(UP) > 50, '빛이 숲까지 번진다');
for (let t = RISE; t < DOWN + 1.8; t += 0.2) { const e = riseEye(t); assert(e.y > groundY(e.x, e.z) + 10); }
// 실제 사진: 떠오른 채 절을 5초 본 뒤에 나오고, 내려와 걷기 시작한 뒤까지 7초 넘게 보인다
assert(!photoOn(null) && !photoOn(UP + 5) && photoOn(UP + 5.3) && photoOn(DOWN) && photoOn(SIT + 3) && !photoOn(SIT + 6)); assert(existsSync(new URL('../assets/nine/sutasa-photo.webp', import.meta.url)), '사진 파일');
assert.equal(swingShot(0), 0); for (const t of [1, 3.5, 6]) assert(swingShot(t) > 0.999, '소를 5초 동안 본다'); assert(swingShot(7) < 0.001 && SWING_EYE.y > 3);

function stroll(w, tap) {
  const log = [], stands = []; let t = 0, was = false, prev = w.at, up = 0, hit = 0, sat = 0;
  for (; t < 400 && !w.finished; t += 0.05) {
    if (w.waiting && !sat) sat = t;
    if (tap && w.waiting) w.launch();
    for (const e of w.update(0.05)) log.push({ ...e, t });
    if (!hit && w.act >= STRIKE) hit = t; if (!up && riseOf(w.act) > 0.5) up = t;
    if (!w.resting) assert(riseOf(w.act) < 0.001, '걷는 동안에는 내려와 있다');
    if (w.standing) { if (!was) stands.push(0); stands[stands.length - 1] += 0.05; }
    was = w.standing; assert(Number.isFinite(w.view));
    const a = w.at; assert(Math.hypot(a.x - prev.x, a.z - prev.z) < 0.2, '순간이동 없음'); prev = a;
  }
  return { log, t, stands, up, hit, sat };
}
let w = createWalk(); const r = stroll(w, true), stories = r.log.filter((e) => e.type === 'story');
w = createWalk([0, 1, 2]); const lazy = stroll(w, false);
console.log(`한 바퀴 ${len.toFixed(0)}, 종 앞 ${r.sat.toFixed(1)}, 이야기 ${stories.map((e) => e.t.toFixed(0))}, 나무 ${TREES.length}\n종 ${lazy.hit.toFixed(1)}초(바로 누르면 ${r.hit.toFixed(1)}), 떠오름 ${lazy.up.toFixed(1)}(${r.up.toFixed(1)}), 완주 ${r.t.toFixed(1)}~${lazy.t.toFixed(1)}초`);
assert.deepEqual(stories.map((e) => e.i), [0, 1, 2, 3, 4], '이야기 다섯이 차례로');
for (let i = 1; i < 5; i++) assert(stories[i].t - stories[i - 1].t > 14.5, `앞 글이 사라진 뒤 다음 글 ${i}`);
assert.equal(r.log.filter((e) => e.type === 'item').length, ITEMS.length); assert.equal(r.log.at(-1).type, 'finish');
[2, 7].forEach((sec, i) => assert(Math.abs(r.stands[i] - sec) < 0.11, `멈춘 시간 ${r.stands}`)); assert.equal(r.stands.length, 2);
// 음악은 117~129.9초에 침묵하고 130초에 펼쳐진다. 한 곡은 174.8초
assert(lazy.hit > 117.5 && lazy.hit < 121, `종 ${lazy.hit}`); assert(Math.abs(lazy.up - 131) < 1.2, `떠오름 ${lazy.up}`); assert(w.finished && lazy.t < 175, `한 바퀴 ${lazy.t}초`);
const v = (o) => waterAt(o.x, o.z).v; assert(v(SWING) > 0.6 && v(REST) < 0.12); assert(Math.hypot(BELL.x - REST.x, BELL.z - REST.z) < 7 && Math.hypot(SIGN.x - TRAIL[0][0], SIGN.z - TRAIL[0][1]) > 5);
console.log('sutasa ok');
