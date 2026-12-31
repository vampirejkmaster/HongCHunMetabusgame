// node tools/test-enter.mjs : 로딩화면의 시간 셈과 안내 글
import assert from 'node:assert/strict';
import { enterStep, tips, NEWS, ENTER_MS, ENTER_MAX_MS, DRAWN } from '../src/enter-rules.js';
import { CROPS, cropsInSeason } from '../src/farm-rules.js';
import { gameSeason, WEEK_MS } from '../src/game-season.js';

const at = (ms, o = {}) => enterStep({ ms, all: 4, done: 4, drawn: DRAWN, was: 0, ...o });
assert.equal(at(ENTER_MS - 1).over, false); assert.deepEqual(at(ENTER_MS), { bar: 1, over: true }, '준비가 됐으면 1.5초');
assert.equal(at(ENTER_MS, { done: 3 }).over, false); assert.equal(at(ENTER_MS, { drawn: 0 }).over, false, '받기만 하고 그리지 않았으면 더 기다린다');
assert.deepEqual(at(ENTER_MAX_MS, { done: 0, drawn: 0 }), { bar: 1, over: true }, '하나도 못 받아도 3초면 넘어간다');
assert.deepEqual(at(ENTER_MS, { all: 0, done: 0 }), { bar: 1, over: true }, '불러올 것이 없을 때');
assert(at(2000, { done: 1, drawn: 0 }).bar < 0.2, '막대는 불러온 만큼만');
{ let was = 0; for (const [ms, all, done, drawn] of [[200, 2, 2, 2], [600, 2, 2, 2], [700, 9, 2, 2], [900, 9, 5, 0], [1600, 9, 9, 1], [1700, 9, 9, 2]]) { const s = enterStep({ ms, all, done, drawn, was }); assert(s.bar >= was && s.bar <= 1); was = s.bar; } assert.equal(was, 1); }

// 안내 글은 게임의 값과 같아야 한다
const kst = (s) => Date.parse(`${s}+09:00`), has = (ms, t) => assert(tips(ms).some((x) => x.includes(t)), `${t}\n${tips(ms).join('\n')}`);
for (let w = 0; w < 4; w++) { const ms = kst('2026-12-31T12:00:00') + w * WEEK_MS; for (const id of cropsInSeason(gameSeason(ms))) assert(tips(ms)[0].includes(CROPS[id].name)); for (const t of tips(ms)) assert(!/undefined|NaN|null/.test(t) && t.length <= 50, t); }
has(kst('2026-12-31T12:00:00'), '5일장은 2일 뒤 저녁 6시'); has(kst('2027-01-01T23:59:00'), '1일 뒤'); has(kst('2027-01-02T00:01:00'), '오늘 저녁 6시'); has(kst('2027-01-02T18:10:00'), '지금 5일장이'); has(kst('2027-01-02T18:31:00'), '5일 뒤');
assert.equal(typeof NEWS, 'string');
console.log('로딩화면 시험 통과');
