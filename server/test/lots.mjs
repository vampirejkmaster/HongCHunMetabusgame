// node server/test/lots.mjs
import assert from 'node:assert/strict';
import { assignLot, LOT_COUNT, EXPIRE_MS } from '../src/lots.js';
const rec = new Map();
const join = (pid, prefer, now = 1, online = new Set()) => {
  const r = assignLot(rec, pid, prefer, now, online);
  r.evict.forEach((id) => rec.delete(id));
  if (r.slot !== null) rec.set(pid, { slot: r.slot, seen: now });
  return r.slot;
};
assert.equal(join('a', 3), 3);
assert.notEqual(join('b', 3), 3, '겹치면 다른 자리');
assert.equal(join('a', 7), 3, '다시 와도 같은 자리');
for (let i = 2; i < LOT_COUNT; i++) join('p' + i, i, 100 + i);
assert.equal(new Set([...rec.values()].map((r) => r.slot)).size, LOT_COUNT, '전부 다른 자리');
const oldest = rec.get('a').seen;
assert.equal(oldest, 1);
const got = join('new', -1, 500, new Set(['a']));
assert.notEqual(got, null);
assert(rec.has('a'), '접속 중인 사람 자리는 안 뺏음');
assert.equal(rec.size, LOT_COUNT);
join('later', -1, EXPIRE_MS + 1000);
assert.equal(rec.size, 1, '30일 지난 자리는 회수');
console.log('lots OK');
