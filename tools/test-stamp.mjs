// node tools/test-stamp.mjs : 30일 도장의 하루 3칸, 다음 날로 넘기기, 선물 한 번씩, 망가진 저장
import assert from 'node:assert/strict';
import { CELLS, PRIZES, newStamp, readStamp, mark, flush, reaped, caught, arrived, countOf, leftToday, progress, nineCell, span } from '../src/stamp-rules.js';
import { SPOTS } from '../src/fish-data.js';
import { CROPS } from '../src/farm-rules.js';

const DAY = 86400000, T = Date.UTC(2027, 0, 5, 3), ids = CELLS.map((c) => c.id);
assert.equal(ids.length, 30); assert.equal(new Set(ids).size, 30);

// 하루 3칸, 넘친 것은 한국 자정이 지나면 찍힌다
let s = newStamp(); ids.slice(0, 5).forEach((id) => assert.ok(mark(s, id)));
assert.deepEqual(flush(s, T).cells, ids.slice(0, 3)); assert.equal(leftToday(s, T), 0); assert.deepEqual(s.wait, ids.slice(3, 5));
assert.equal(mark(s, ids[0]), false); assert.equal(mark(s, ids[3]), false, '기다리는 칸은 또 넣지 않는다'); assert.equal(mark(s, 'constructor'), false);
assert.deepEqual(flush(s, Date.UTC(2027, 0, 5, 14, 59)).cells, [], '한국 23시 59분'); assert.deepEqual(flush(s, Date.UTC(2027, 0, 5, 15)).cells, ids.slice(3, 5), '한국 자정');
assert.equal(leftToday(s, T + 9 * DAY), 3, '며칠 쉬어도 그대로'); assert.equal(countOf(s), 5);

// 30칸: 선물은 10·20·30칸에서 한 번씩. 찍을 때마다 저장하고 다시 읽어도, 날짜를 앞뒤로 돌려도 두 번 받지 않는다
s = newStamp(); const got = []; let t = T, turns = 0;
for (const id of ids) { mark(s, id); got.push(...flush(s, t).prizes.map((p) => p.at)); s = readStamp(JSON.parse(JSON.stringify(s))); t += turns++ % 2 ? -3 * DAY : 5 * DAY; }
for (let i = 0; i < 20 && s.wait.length; i++) got.push(...flush(s, t += DAY).prizes.map((p) => p.at));
assert.equal(countOf(s), 30); assert.deepEqual(got, PRIZES.map((p) => p.at)); assert.ok(new Date(span(s)[0]) <= new Date(span(s)[1]));
{ const b = JSON.parse(JSON.stringify(s)); delete b.done.till; const r = readStamp(b); mark(r, 'till'); assert.deepEqual(flush(r, t + DAY).prizes, [], '칸이 하나 사라졌다 돌아와도 선물은 없다'); }
{ const r = readStamp({ done: Object.fromEntries(ids.slice(0, 10).map((id) => [id, 20000])) }); mark(r, ids[10]); assert.deepEqual(flush(r, T).prizes, [], 'top 이 없는 저장도 다시 주지 않는다'); }

// 망가진 저장
for (const bad of [null, 3, 'x', [], { done: 5, wait: 'till', n: -4, day: 'a', crops: {}, picked: NaN }]) assert.deepEqual(readStamp(bad), newStamp());
{ const r = readStamp({ done: { till: 20000, zzz: 1, plant: 'x' }, wait: ['till', 'reap', 'reap', 'no', null], n: 99, top: 99, crops: ['corn', 'zz'], fish: ['sogari', 'sogari'], spots: ['ice', 'up'], picked: -5 });
  assert.deepEqual([r.done, r.wait, r.n, r.top, r.crops, r.fish, r.spots, r.picked], [{ till: 20000 }, ['reap'], 3, 30, ['corn'], ['sogari'], ['up'], 0]); }

// 여러 번 해야 하는 칸
s = newStamp(); const crops = Object.keys(CROPS);
reaped(s, { crop: crops[0], grade: 1, qty: 12 }); assert.deepEqual(s.wait, ['reap']); reaped(s, { crop: crops[0], grade: 2, qty: 12 }); assert.ok(s.wait.includes('good') && !s.wait.includes('crops'));
reaped(s, { crop: crops[1], grade: 0, qty: 12 }); assert.equal(progress(s, 'crops'), '2/3'); reaped(s, { crop: crops[2], grade: 0, qty: 63 }); assert.ok(s.wait.includes('crops') && !s.wait.includes('hundred')); reaped(s, { crop: crops[2], grade: 0, qty: 1 }); assert.ok(s.wait.includes('hundred'));
s = newStamp(); caught(s, { id: 'trout', cm: 30, place: 'ice' }); assert.deepEqual(s.wait, ['trout'], '30cm 는 넘은 것이 아니다'); caught(s, { id: 'sogari', cm: 30.1, place: 'mid' }); assert.deepEqual(s.wait, ['trout', 'river', 'sogari', 'big']);
s = newStamp(); caught(s, { id: 'trout', cm: 20, place: 'mid' }); assert.deepEqual(s.wait, ['river'], '강에서 잡은 것은 얼음 송어가 아니다');
s = newStamp(); for (const id of Object.keys(SPOTS.down.w)) caught(s, { id, cm: 9, place: 'down' }); assert.ok(s.wait.includes('kinds'), '하류만으로 다섯 종류가 된다'); assert.ok(Object.keys(SPOTS.mid.w).length >= 5);
s = newStamp(); ['down', 'down', 'up', 'ice'].forEach((p) => arrived(s, p)); assert.deepEqual(s.wait, []); arrived(s, 'mid'); assert.deepEqual(s.wait, ['spots']);
assert.deepEqual(['sutasa', 'garisan', 'miyakgol'].map(nineCell), ['temple', 'hill', 'water']);
console.log('30일 도장 시험 통과');
