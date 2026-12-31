// 홍천치킨 주인장의 말과 자리: node tools/test-owner.mjs
import assert from 'node:assert/strict';
import { HELLO, OWNER_AT, OWNER_R, TOPICS, ownerLine } from '../src/owner-talk.js';
import { CHICKEN_AT, CHICKEN_SEAT, CHICKEN_TABLES, solidsOf, blocked } from '../src/solids.js';
import { ONCE } from '../src/growth-rules.js';

const all = [HELLO, ...Object.values(TOPICS).flatMap((t) => t.lines)];
assert.equal(new Set(all).size, all.length);
for (const t of all) { assert.ok(t.length <= 40, t); assert.doesNotMatch(t, /두촌|원산지|년째|텃밭/); }      // 옛 이름은 실제 가게다. 실제 가게 이야기로 들리는 말을 막는다
for (const [id, { lines }] of Object.entries(TOPICS)) for (const last of [undefined, ...lines]) for (const r of [0, 0.5, 0.999]) { const t = ownerLine(id, last, () => r); assert.ok(lines.includes(t) && t !== last); }
assert.ok(ONCE.owner);

// 막힌 곳(건물·자전거·꽃·테이블)에 서지 않고, 곁에 갈 자리가 있고, 테이블마다 앉기 버튼(2칸)과 겹치지 않는다
const walls = solidsOf('duchon', { nature: [] });
assert.ok(!blocked(walls, OWNER_AT.x, OWNER_AT.z));
const sin = Math.sin(CHICKEN_AT.rot), cos = Math.cos(CHICKEN_AT.rot);
assert.ok(!blocked(walls, OWNER_AT.x + sin * 1.5, OWNER_AT.z + cos * 1.5));
for (const [x, z] of CHICKEN_TABLES) {
  const k = z + CHICKEN_SEAT, wx = CHICKEN_AT.x + x * cos + k * sin, wz = CHICKEN_AT.z - x * sin + k * cos;
  for (const d of [0, 1, 1.8]) assert.ok(Math.hypot(wx - OWNER_AT.x - sin * d, wz - OWNER_AT.z - cos * d) > 2, `${x},${z} 앞 ${d}`);
}
assert.ok(OWNER_R > 1.5);
console.log('주인장 시험 통과');
