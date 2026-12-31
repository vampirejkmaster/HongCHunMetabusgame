// 홍천치킨: 주문, 먹는 동작 시간, 테이블 자리: node tools/test-chicken.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, n) => s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : n(s, c);`));
const { MENU, order } = await import('../src/chicken.js');
const { EAT_SEC, eatPose } = await import('../src/character.js');
const { CHICKEN_AT, CHICKEN_SEAT, CHICKEN_TABLES, blocked, route, solidsOf } = await import('../src/solids.js');

assert.deepEqual(MENU.map((m) => [m.id, m.price]), [['fried', 15], ['yangnyeom', 17], ['beer', 5]]);
// 고르고 주문해야만 포인트가 나간다. 모자라거나 없는 메뉴면 그대로
const w = { points: 20 }, eaten = { fried: 0, yangnyeom: 0, beer: 0 };
assert.equal(order(w, eaten, null).ok, false); assert.equal(order(w, eaten, 'toString').ok, false); assert.equal(w.points, 20);
assert.equal(order(w, eaten, 'fried').ok, true); assert.equal(w.points, 5);
assert.equal(order(w, eaten, 'yangnyeom').ok, false); assert.equal(w.points, 5);
assert.equal(order(w, eaten, 'beer').ok, true); assert.equal(w.points, 0); assert.deepEqual(eaten, { fried: 1, yangnyeom: 0, beer: 1 });
// 동작: 손은 아래에서 시작해 입까지 올라갔다가 끝날 때 내려와 있다. 잔은 입에 닿은 동안에만 기운다
for (const [k, sec] of Object.entries(EAT_SEC)) {
  let top = 0; for (let t = 0; t <= sec; t += 0.02) { const p = eatPose(k, t); assert(p.lift >= 0 && p.lift <= 1); if (p.sip > 0.02) assert(p.lift > 0.85); top = Math.max(top, p.lift); }
  assert(top > 0.99); assert(eatPose(k, 0).lift < 0.01 && eatPose(k, sec).lift < 0.01);
}
// 테이블 넷: 가게 문 앞(주인장과 문 사이)에서 걸어갈 수 있고, 앉은 자리에서 일어나 나올 수 있다
assert.equal(CHICKEN_TABLES.length, 4);
const solids = solidsOf('duchon'), sin = Math.sin(CHICKEN_AT.rot), cos = Math.cos(CHICKEN_AT.rot), world = ([x, z]) => ({ x: CHICKEN_AT.x + x * cos + z * sin, z: CHICKEN_AT.z - x * sin + z * cos }), ok = () => true;
const door = world([-0.3, 3.6]); assert(!blocked(solids, door.x, door.z), '문 앞');
for (const [x, z] of CHICKEN_TABLES) {
  const side = world([x + (x < 0 ? 1.2 : -1.2), z]), seat = world([x, z + CHICKEN_SEAT]);
  for (const [from, to] of [[door, side], [seat, door]]) { const e = route(solids, from, to, ok).at(-1); assert(Math.hypot(e.x - to.x, e.z - to.z) < 0.3, `테이블 ${x},${z}`); }
}
console.log('chicken ok');
