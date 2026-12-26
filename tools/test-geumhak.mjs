// 금학산 산책: 저절로 완주되는지, 정상에서 강이 동그란 태극으로 보이는지, 명소를 5초 넘게 보는지, 트이는 때와 불빛이 음악과 맞는지. node tools/test-geumhak.mjs
import assert from 'node:assert/strict';
import { TRAIL, STOPS, ITEMS, TREES, FRAME, SIGN, STONE, REST, RIVER, RIVER_Y, FLOW, VILLAGE, EYE, GAP_EYE, ROCK_EYE, DUSK_EYE, SHOTS, IN, DRAWN, TILT, TILTED, OUT, SIT, DUSK_SEC, LAMPED, GLOW, GLOWED, groundY, liftAt, trailD, nearCamera, clearOf, toLand, toDisc, bankOf, lobeOf, createWalk, waterAt, lookOf, lookEye, drawOf, tiltOf, duskOf } from '../src/geumhak-rules.js';
import { nearestOn, lengthOf, pointAt, canGaze } from '../src/nine-walk.js';

const loop = [...TRAIL, TRAIL[0]], len = lengthOf(loop);
assert(TREES.length > 200, `나무 ${TREES.length}`);
for (const t of TREES) assert(nearestOn(loop, t.x, t.z).d > 2.5 && nearCamera(t.x, t.z) > 2.5, `나무가 막음 ${t.x},${t.z}`);
for (const t of TREES.slice(FRAME.length)) assert(clearOf(t.x, t.z, groundY(t.x, t.z) + 9 * t.k), '나무가 강을 가림');
let steep = 0; for (let s = 0; s < len - 1; s++) { const a = pointAt(loop, s), b = pointAt(loop, s + 1); steep = Math.max(steep, Math.abs(liftAt(a.x, a.z) - liftAt(b.x, b.z))); }
assert(steep < 0.3, `비탈 ${steep}`); assert(groundY(REST.x, REST.z) - groundY(...TRAIL[0]) > 7); for (const [x, z] of loop) assert(groundY(x, z) <= groundY(REST.x, REST.z) + 0.1, '정상이 길에서 가장 높다');
assert(trailD(STONE.x, STONE.z) > 2 && Math.hypot(SIGN.x - TRAIL[0][0], SIGN.z - TRAIL[0][1]) > 5 && trailD(SIGN.x, SIGN.z) > 4);
assert.equal(STOPS.length, 6); assert.equal(STOPS.filter((s) => s.geo).length, 1);
// 태극: 반 바퀴 돌려도 같은 모양이고, 두 쪽의 넓이가 같으며, 마을은 물에 잠기지 않는다
for (const [u, v] of [[0.3, -0.7], [-0.8, 0.2]]) { const [a, b] = toDisc(...toLand(u, v)); assert(Math.abs(a - u) < 1e-9 && Math.abs(b - v) < 1e-9); }
for (const [u, v] of FLOW) if (Math.hypot(u, v) < 1.02) assert(bankOf(-u, -v) < 0.03, `태극이 어긋남 ${u},${v}`);
let a = 0, b = 0; for (let u = -1; u < 1; u += 0.05) for (let v = -1; v < 1; v += 0.05) { const l = lobeOf(u + 0.025, v + 0.025); if (l === 'village') a++; else if (l) b++; } assert(Math.abs(a - b) < 0.03 * a);
assert(bankOf(...toDisc(...VILLAGE)) > 0.3); assert.equal(lobeOf(...toDisc(...VILLAGE)), 'village');
// 어느 자리에서도 앞의 땅이 강을 가리지 않는다
for (const e of [EYE, GAP_EYE, ROCK_EYE, DUSK_EYE]) for (const [x, z] of RIVER.slice(20, -15)) for (let k = 0.02; k < 0.97; k += 0.02) assert(groundY(e.x + (x - e.x) * k, e.z + (z - e.z) * k) < e.y + (RIVER_Y - e.y) * k, `땅이 강을 가림 ${x.toFixed()},${z.toFixed()}`);
for (const [i, sec] of [[1, 8.6], [2, 9.2], [3, DUSK_SEC]]) {
  let full = 0; for (let t = 0; t <= sec; t += 0.05) if (SHOTS[i](t).k > 0.999) full += 0.05;
  assert(full > 5, `자리 ${i} 다 드러난 시간 ${full.toFixed(1)}`); assert(SHOTS[i](0).k < 0.001 && SHOTS[i](sec).k < 0.001); const e = SHOTS[i](4).eye; assert(e.y > groundY(e.x, e.z) + 1);
}
// 정상: 다 그린 태극을 5초 넘게, 노을을 5초 넘게
assert.equal(lookOf(null), 0); assert.equal(drawOf(null), 0); assert(TILT - DRAWN > 5 && OUT - TILTED > 5 && lookOf(IN) > 0.999 && lookOf(OUT) > 0.999 && drawOf(IN) < 0.05 && drawOf(DRAWN) === 1 && tiltOf(TILT) === 0 && tiltOf(TILTED) === 1 && SIT > OUT);
assert(lookEye(TILT).pitch === EYE.pitch && lookEye(TILTED).pitch > -0.3); assert(DUSK_SEC - 1.6 - LAMPED > 5 && GLOWED < DUSK_SEC - 1.6);

function stroll(w, tap) {
  const log = [], stands = [], gaze = new Set(); let t = 0, was = false, prev = w.at, open = 0, glow = 0, dusk = 0;
  for (; t < 400 && !w.finished; t += 0.05) {
    if (tap && w.waiting) w.launch();
    for (const ev of w.update(0.05)) log.push({ ...ev, t });
    if (!open && w.act >= IN) open = t; if (!w.resting) assert(lookOf(w.act) < 0.12 || w.act < 1.1, '걷기 시작할 때는 화면이 거의 돌아와 있다');
    const s = w.stood, shot = s && SHOTS[s.i] ? SHOTS[s.i](s.t) : w.act === null ? null : { k: lookOf(w.act) }; if (canGaze(w, shot)) gaze.add(s ? s.i : 'top'); if (!glow && s?.i === 3 && s.t >= GLOW) glow = t;
    if (w.standing) { if (!was) stands.push(0); stands[stands.length - 1] += 0.05; } was = w.standing;
    const d = duskOf(w); assert(d >= dusk, '날은 저물기만 한다'); dusk = d;
    assert(Number.isFinite(w.view)); const p = w.at; assert(Math.hypot(p.x - prev.x, p.z - prev.z) < 0.2, '순간이동 없음'); prev = p;
  }
  assert.equal(dusk, 1); return { log, t, stands, open, glow, gaze };
}
const r = stroll(createWalk(), true), w = createWalk([0, 1, 2]), lazy = stroll(w, false), stories = r.log.filter((ev) => ev.type === 'story');
console.log(`한 바퀴 ${len.toFixed(0)}, 이야기 ${stories.map((ev) => ev.t.toFixed(0))}, 나무 ${TREES.length}, 비탈 ${steep.toFixed(2)}\n태극이 열림 ${lazy.open.toFixed(1)}초(바로 누르면 ${r.open.toFixed(1)}), 강둑 불빛 ${lazy.glow.toFixed(1)}초, 완주 ${r.t.toFixed(1)}~${lazy.t.toFixed(1)}초`);
assert.deepEqual(stories.map((ev) => ev.i), [0, 1, 2, 3, 4, 5], '이야기 여섯이 차례로');
for (let i = 1; i < 6; i++) assert(stories[i].t - stories[i - 1].t > 14.5, `앞 글이 사라진 뒤 다음 글 ${i} ${stories[i].t - stories[i - 1].t}`);
assert.equal(r.log.filter((ev) => ev.type === 'item').length, ITEMS.length); assert.equal(r.log.at(-1).type, 'finish');
[2, 8.6, 9.2, DUSK_SEC].forEach((sec, i) => assert(Math.abs(r.stands[i] - sec) < 0.11, `멈춘 시간 ${r.stands}`)); assert.equal(r.stands.length, 4); assert.deepEqual([...lazy.gaze], [1, 2, 'top', 3], '명소마다 바라보기 버튼');
// 음악은 104초에 트이고, 129~143초에 고요했다가 144초에 다시 차오르며 174초쯤 끝난다
assert(lazy.open > 103 && lazy.open < 106, `트임 ${lazy.open}`); assert(lazy.glow > 143.5 && lazy.glow < 146, `불빛 ${lazy.glow}`); assert(w.finished && lazy.t < 174, `한 바퀴 ${lazy.t}초`);
assert(waterAt(...TRAIL[0]).v === 0 && waterAt(REST.x, REST.z).v > 0.05);
console.log('geumhak ok');
