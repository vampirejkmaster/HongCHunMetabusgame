// 꽁꽁축제: 왼쪽 낚시 구멍과 오른쪽 맛거리 시장의 자리, 음식 모형: node tools/test-fest-market.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, n) => s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : n(s, c);`));
const { FEST, FEST_BOUNDS, FEST_HOLES, FEST_SPAWN } = await import('../src/festival.js');
const { DRINKS, buildBite, buildDish } = await import('../src/fest-market.js');
const { FOODS } = await import('../src/fish-gear.js');
const { covers } = await import('../src/fishing-rules.js');
const { BITES } = await import('../src/character.js');
const { CHICKEN_SEAT, FEST_GEAR, FEST_SPLIT, FEST_STALLS, FEST_TABLES, blocked, route, solidsOf } = await import('../src/solids.js');

const solids = solidsOf('festival'), at = (x, z) => ({ x: FEST.cx + x, z: FEST.cz + z });
const ok = (x, z) => x >= FEST_BOUNDS.minX && x <= FEST_BOUNDS.maxX && z >= FEST_BOUNDS.minZ && z <= FEST_BOUNDS.maxZ;
const spawn = at(...FEST_SPAWN); assert(!blocked(solids, spawn.x, spawn.z), '시작하는 자리');
const reach = (from, to, what) => { const e = route(solids, from, to, ok).at(-1); assert(Math.hypot(e.x - to.x, e.z - to.z) < 0.3, what); };

// 구멍은 30개이고 서로 5m 넘게 떨어져 있다. 모두 왼쪽에 있고, 앉는 자리가 막히지 않는다
assert.equal(FEST_HOLES.length, 30);
FEST_HOLES.forEach(([x, z], i) => FEST_HOLES.forEach(([a, b], j) => assert(i === j || Math.hypot(x - a, z - b) > 5)));
for (const [x, z] of FEST_HOLES) { const s = at(x, z + 1.2); assert(x < FEST_SPLIT && ok(s.x, s.z) && !blocked(solids, s.x, s.z), `구멍 ${x},${z}`); reach(spawn, s, `구멍 ${x},${z}`); }
reach(spawn, at(FEST_GEAR[0], FEST_GEAR[1] + 1.8), '낚시용품 매점');
// 음식 하나에 가게 하나, 가게마다 테이블. 모두 오른쪽에 있고 걸어가서 앉았다가 나올 수 있다
assert.equal(FEST_STALLS.length, FOODS.length);
FEST_STALLS.forEach(([x], i) => assert(x - 2.05 > FEST_SPLIT && FEST_TABLES.some((t) => t.stall === i)));
for (const t of FEST_TABLES) {
  assert(t.x - 0.55 > FEST_SPLIT);
  reach(spawn, at(t.x, t.z + 1.8), `테이블 ${t.x},${t.z}`); reach(at(t.x, t.z + CHICKEN_SEAT), spawn, `의자 ${t.x},${t.z}`);
  for (const [x, z] of FEST_HOLES) assert(Math.hypot(t.x - x, t.z - z) > 3.6, '테이블 옆에서 낚시 자리 버튼이 뜨지 않게');
}
// 씹는 음식에는 손에 들 조각과 접시의 조각이 있다
for (const f of FOODS.filter((x) => !DRINKS.includes(x.id))) {
  assert(buildBite(f.id).getObjectByName('meat')); const legs = buildDish(f.id).userData.legs; assert(legs.length === BITES && legs.every((l) => l.getObjectByName('meat')));
}
assert(DRINKS.every((id) => FOODS.some((f) => f.id === id)));
// 바로 앞 가게는 사람을 가리고, 옆이나 뒤에 있는 가게와 멀리 낮게 보이는 가게는 아니다
const cam = { x: 0, y: 10.5, z: 17 }, who = { x: 0, y: 0, z: 0 };
assert(covers(cam, who, { x: 1, z: 3 })); assert(!covers(cam, who, { x: 5, z: 3 })); assert(!covers(cam, who, { x: 0, z: -3 })); assert(!covers(cam, who, { x: 0, z: 9 }));
console.log('fest-market ok');
