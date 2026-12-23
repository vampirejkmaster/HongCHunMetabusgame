// 미약골 산책: 한 바퀴를 실제로 걸어 완주되는지, 배가 기다리는지, 길이 막히지 않는지. node tools/test-miyakgol.mjs
import assert from 'node:assert/strict';
import { MK, MK_BOUNDS, TRAIL, STREAM, STOPS, ITEMS, TREES, BRIDGE, SPRING, MK_SOLIDS, nearestOn, pointAt, lengthOf, cleanRecord, createWalk, viewYaw } from '../src/miyak-rules.js';
import { solidsOf, blocked, step } from '../src/solids.js';

const LOOP = lengthOf([...TRAIL, TRAIL[0]]), closed = [...TRAIL, TRAIL[0]];
assert(LOOP > 220 && LOOP < 270, `한 바퀴 ${LOOP}`);
for (const [x, z] of TRAIL) assert(x + MK.x > MK_BOUNDS.minX + 2 && x + MK.x < MK_BOUNDS.maxX - 2 && z > MK_BOUNDS.minZ + 2 && z < MK_BOUNDS.maxZ - 2, '산책로는 갈 수 있는 땅 안');
const solids = solidsOf('miyakgol'); assert.equal(solids.length, MK_SOLIDS.length); assert(TREES.length > 120, `나무 ${TREES.length}`);
for (const [x, z] of closed) assert(!blocked(solids, MK.x + x, MK.z + z), `산책로가 막힘 ${x},${z}`);
for (const o of [...STOPS, ...ITEMS]) { assert(!blocked(solids, MK.x + o.x, MK.z + o.z)); assert(nearestOn(closed, o.x, o.z).d < 4.5, '이야기와 조각은 산책로 곁'); }
assert(BRIDGE.d < 0.6, '다리는 산책로와 물길이 만나는 곳');
assert.equal(STOPS.filter((s) => s.geo).length, 1);
// 산책로와 물길은 다리에서만 만난다
for (const [x, z] of TRAIL) if (Math.hypot(x - BRIDGE.x, z - BRIDGE.z) > 6) assert(nearestOn(STREAM, x, z).d > 2.5, `길이 물에 잠김 ${x},${z}`);

const SPEED = 5, dt = 0.05;
function stroll(w, { launch = true, dir = 1, laps = 1, only = null } = {}) {
  const log = []; let p = { x: MK.x + TRAIL[0][0], z: TRAIL[0][1] };
  for (let s = 0; s <= LOOP * laps + 3; s += SPEED * dt) {
    const t = pointAt(closed, (((dir * s) % LOOP) + LOOP) % LOOP), [x, z] = step(solids, p.x, p.z, MK.x + t.x, t.z);
    assert(Math.hypot(x - MK.x - t.x, z - t.z) < 0.5, '걷다가 막힘'); p = { x, z };
    if (launch && w.canLaunch(t.x, t.z)) w.launch();
    log.push(...w.update(dt, t.x, t.z));
  }
  return log;
}
let w = createWalk(), log = stroll(w);
assert.deepEqual(log.filter((e) => e.type === 'story').map((e) => e.i), [0, 1, 2, 3, 4], '한 바퀴에 이야기 다섯이 차례로');
assert.equal(log.filter((e) => e.type === 'item').length, 3); assert.equal(log.filter((e) => e.type === 'finish').length, 1); assert(!log.some((e) => e.type === 'hint'));
assert.equal(log.at(-1).type, 'finish');
assert.equal(stroll(w).length, 0, '한 번 더 돌아도 다시 주지 않는다');
// 배를 안 띄우면 완주되지 않고 알려 준다. 나중에 띄우면 완주된다
w = createWalk([0, 1, 2]); log = stroll(w, { launch: false });
assert(!w.finished && !w.read.has(4)); assert(log.some((e) => e.type === 'hint' && e.hint === 'boat')); assert(!log.some((e) => e.type === 'item'), '모은 조각은 다시 안 나온다');
stroll(w); assert(w.finished);
// 거꾸로 돌아도 두 바퀴 안에 완주
w = createWalk(); stroll(w, { dir: -1, laps: 2 }); assert(w.finished);
// 화면은 걷는 쪽 산책로를 바라보고, 볼거리 앞에서는 그것을 바라본다
assert(Math.sin(viewYaw(-14, 35, -1, 0)) < -0.8 && Math.sin(viewYaw(-14, 35, 1, 0)) > 0.8); assert.equal(viewYaw(0, 0, 1, 0), null);
assert(Math.abs(viewYaw(2, -38, 1, 0)) < 0.01, '샘은 남쪽');
// 배는 내가 멈추면 기다린다
w = createWalk(); w.launch(); for (let i = 0; i < 400; i++) w.update(dt, SPRING.x, SPRING.z); assert(w.boat < 9, `배 ${w.boat}`);
const b = w.boat; for (let i = 0; i < 100; i++) w.update(dt, -43, 3); assert.equal(w.boat, b);
assert.deepEqual(cleanRecord(undefined), { done: false, items: [] }); assert.deepEqual(cleanRecord({ done: 1, items: [2, 9, 'x', 0] }), { done: false, items: [0, 2] });
console.log(`miyakgol ok (한 바퀴 ${LOOP.toFixed(0)}, 걸어서 ${(LOOP / SPEED).toFixed(0)}초, 나무 ${TREES.length})`);
