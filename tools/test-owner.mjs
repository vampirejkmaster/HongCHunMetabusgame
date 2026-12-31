// 홍천치킨 주인장의 말과 자리: node tools/test-owner.mjs
import assert from 'node:assert/strict';
import { HELLO, OWNER_AT, OWNER_R, TOPICS, ownerLine } from '../src/owner-talk.js';
import { CHICKEN_AT, CHICKEN_SEAT, CHICKEN_TABLES, solidsOf, blocked } from '../src/solids.js';
import { ONCE } from '../src/growth-rules.js';

const all = [HELLO, ...Object.values(TOPICS).flatMap((t) => t.lines)];
assert.equal(new Set(all).size, all.length);
for (const t of all) { assert.ok(t.length <= 40, t); assert.doesNotMatch(t, /두촌|원산지|년째|텃밭/); }      // 옛 이름은 실제 가게다. 실제 가게 이야기로 들리는 말을 막는다
for (const [id, { lines }] of Object.entries(TOPICS)) for (const last of [undefined, ...lines]) for (const r of [0, 0.5, 0.999]) { const t = ownerLine(id, last, 'clear', () => r); assert.ok(lines.includes(t) && t !== last); }
for (const sky of ['rain', 'snow']) for (const last of [undefined, ...TOPICS.news.lines]) for (const r of [0, 0.5, 0.999]) assert.doesNotMatch(ownerLine('news', last, sky, () => r), /바람이 참 좋네요/);
assert.match(ownerLine('news', undefined, 'clear', () => 0), /바람이 참 좋네요/);
assert.ok(ONCE.owner);

// 주인장 자리만 막히고, 가게 문까지 양옆으로 지나갈 수 있고, 곁에 갈 자리가 있고, 테이블마다 앉기 버튼(2칸)과 겹치지 않는다
const walls = solidsOf('duchon', { nature: [] });
assert.ok(blocked(walls, OWNER_AT.x, OWNER_AT.z));
const sin = Math.sin(CHICKEN_AT.rot), cos = Math.cos(CHICKEN_AT.rot);
assert.ok(!blocked(walls, OWNER_AT.x + sin * 1.5, OWNER_AT.z + cos * 1.5));
for (const side of [-1.2, 1.2]) for (const front of [3.5, 4, 5, 6, 7]) assert.ok(!blocked(walls, CHICKEN_AT.x + side * cos + front * sin, CHICKEN_AT.z - side * sin + front * cos), `옆 ${side} 앞 ${front}`);
for (const [x, z] of CHICKEN_TABLES) {
  const k = z + CHICKEN_SEAT, wx = CHICKEN_AT.x + x * cos + k * sin, wz = CHICKEN_AT.z - x * sin + k * cos;
  for (const d of [0, 1, 1.8]) assert.ok(Math.hypot(wx - OWNER_AT.x - sin * d, wz - OWNER_AT.z - cos * d) > 2, `${x},${z} 앞 ${d}`);
}
assert.ok(OWNER_R > 1.5);
console.log('주인장 시험 통과');
