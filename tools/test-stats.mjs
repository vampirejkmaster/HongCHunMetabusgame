// node tools/test-stats.mjs : 접속자 수를 바르게 세는지, 관리자 비밀번호를 바르게 견주는지
import assert from 'node:assert/strict';
import { record, report, kstDay, DAY_MAX } from '../server/src/stats.js';
import { checkPassword } from '../server/src/admin.js';
import { visitUrl } from '../src/visit.js';

const store = () => { const m = new Map(); return { m, get: (k) => structuredClone(m.get(k)), put: (k, v) => m.set(k, structuredClone(v)), delete: (k) => m.delete(k),
  list: ({ prefix = '', end, reverse, limit = Infinity }) => { const a = [...m].filter(([k]) => k.startsWith(prefix) && (!end || k < end)).sort(([x], [y]) => (x < y ? -1 : 1)); return (reverse ? a.reverse() : a).slice(0, limit); } }; };
const T = Date.UTC(2026, 11, 28, 14, 50), H = 3600000, D = 24 * H;      // 한국 시간 23:50
assert.equal(kstDay(T), '2026-12-28'); assert.equal(kstDay(T + 20 * 60000), '2026-12-29', '날짜는 한국 시간 0시에 바뀐다');

const kv = store(), see = (at, day) => report(kv, at, day);
assert.deepEqual([see(T).today.v, see(T).total, see(T).log.length], [0, 0, 0]);
record(kv, 'aaaa11', 'open', T); record(kv, 'aaaa11', 'open', T + 1000); record(kv, 'bbbb22', 'back', T + 2000);
let r = see(T); assert.deepEqual([r.today.v, r.today.n, r.total], [2, 1, 2], '같은 기기는 하루에 한 번, 놀던 기기는 처음이 아니다');
assert.deepEqual(r.log.map((x) => [x.dev, x.fresh]), [['bbbb', false], ['aaaa', true]], '늦게 온 것이 위');
record(kv, 'aaaa11', 'open', T + H); record(kv, 'aaaa11', 'quest', T + H); record(kv, 'aaaa11', 'done', T + H); record(kv, 'aaaa11', 'done', T + H); record(kv, 'aaaa11', 'sale', T + 3 * D);
r = see(T + H); assert.deepEqual([r.today.v, r.today.n, r.total], [1, 0, 2], '다음 날 다시 온 것은 총 수를 늘리지 않는다');
assert.deepEqual(r.days.map((d) => [d.day, d.quest, d.done, d.sale]), [['2026-12-29', 0, 0, 0], ['2026-12-28', 1, 1, 1]], '한 일은 처음 온 날에 한 번만');
record(kv, 'bbbb22', 'sale', T); record(kv, 'cccc33', 'done', T); record(kv, 'cccc33', '<b>', T); record(kv, 'cccc33', 'toString', T);
assert.deepEqual([see(T).days.at(-1).sale, see(T).total], [1, 2], '놀던 기기, 모르는 기기, 모르는 낱말은 세지 않는다');
assert.equal(see(T + H, '2026-12-28').log.length, 2); assert.equal(see(T, "x' OR 1").logDay, '2026-12-28');
record(kv, 'dddd44', 'open', T + 95 * D); assert.equal(see(T, '2026-12-28').log.length, 0, '90일 지난 로그는 지운다'); assert.equal(see(T).days.length, 3, '날짜별 수는 남는다');
const full = store(); for (let i = 0; i < DAY_MAX + 5; i++) record(full, 'x' + i, 'open', T); assert.equal(report(full, T).total, DAY_MAX);

const lock = store(), PW = 'test-only-비밀번호-1234', go = (p, real = PW, ip = 'a', at = 0) => checkPassword(lock, p, real, ip, at);
assert.equal(await go(PW), 0); assert.equal(await go('x'), 401); assert.equal(await go(undefined), 401);
for (const real of [undefined, '', 'short']) assert.equal(await checkPassword(lock, real, real, 'a', 0), 503, '비밀번호가 없거나 짧으면 아무도 못 연다');
const many = await Promise.all(Array.from({ length: 30 }, () => go('x', PW, 'b'))); assert.equal(many.filter((x) => x === 401).length, 10, '한꺼번에 보내도 10번까지만 견준다');
assert.equal(await go(PW, PW, 'b'), 429); assert.equal(await go(PW, PW, 'a'), 0, '다른 곳은 막지 않는다'); assert.equal(await go(PW, PW, 'b', 700000), 0, '10분 뒤 풀린다'); assert.equal(lock.m.size, 0, '지난 기록은 남지 않는다');
assert.equal(visitUrl('wss://a.b'), 'https://a.b/visit'); assert.equal(visitUrl('ws://localhost:1'), 'http://localhost:1/visit'); assert.equal(visitUrl(''), '');
console.log('접속자 기록 시험 통과');
