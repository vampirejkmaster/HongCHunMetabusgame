// 9경 수첩: 도장과 자연 조각을 바르게 세는지, 망가진 저장 값에도 넘치지 않는지. node tools/test-nine-book.mjs
import assert from 'node:assert/strict';
import { countOf } from '../src/nine-book.js';
import { cleanRecord } from '../src/nine-walk.js';

const zones = Array.from({ length: 9 }, (_, i) => ({ id: `z${i}`, items: [{}, {}, {}] }));
const count = (nine) => countOf(zones, (id) => cleanRecord(nine?.[id]));
assert.deepEqual(count(undefined), { done: 0, of: 9, items: 0, all: 27, gold: false }, '처음에는 비어 있다');
assert.deepEqual(count({ z0: { done: true, items: [0, 2] }, z4: { items: [1] } }), { done: 1, of: 9, items: 3, all: 27, gold: false });
assert.deepEqual(count({ z0: { done: 'yes', items: [0, 0, 7, 'x'] }, 없는곳: { done: true, items: [0, 1, 2] } }), { done: 0, of: 9, items: 1, all: 27, gold: false }, '잘못된 값은 세지 않는다');
assert.equal(count(Object.fromEntries(zones.map((z) => [z.id, { items: [0, 1, 2] }]))).gold, true, '27개를 모으면 금빛');
console.log('9경 수첩 시험 통과');
