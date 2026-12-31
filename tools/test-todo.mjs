// node tools/test-todo.mjs : 첫 퀘스트 뒤 "다음 할 일"의 순서와 이미 한 일 알아보기
import assert from 'node:assert/strict';
import { TODOS, doneNow, donePast, cleanTodo, nextTodo } from '../src/todo-rules.js';
import { newFarm } from '../src/farm-rules.js';
import { SPECIES } from '../src/fish-data.js';

const f = newFarm(), s = { plots: f.plots, owned: f.owned ?? 2, records: {}, nine: undefined, sold: false };
assert.deepEqual(doneNow(s), [], '새 농장은 아무것도 안 한 상태');
f.plots[0].crop = { id: 'corn' }; assert.deepEqual(doneNow(s), [], '첫 밭은 튜토리얼에서 이미 했다');
f.plots[1].crop = { id: 'corn' }; assert.deepEqual(doneNow(s), ['plant']);
f.plots[1].crop = null; f.plots[2].hv = 3; assert.deepEqual(doneNow(s), [], '산 밭에 남은 점수로는 심은 것이 되지 않는다'); assert.deepEqual(donePast(s), ['plant']);
s.records.pirami = { cm: 9 }; assert.ok(!doneNow(s).includes('trout')); s.records.trout = { cm: 30 }; assert.ok(SPECIES.trout && SPECIES.ginseng && SPECIES.goldginseng); assert.ok(doneNow(s).includes('trout'));
{ const r = { ...s, records: { sogari: { cm: 30 } } }; assert.ok(doneNow(r).includes('river') && !doneNow(r).includes('trout')); } assert.ok(doneNow(s).includes('river'), '피라미도 강 물고기'); delete s.records.pirami; assert.ok(!doneNow(s).includes('river'), '송어는 강 물고기가 아니다');
s.nine = { finale: true, sutasa: { items: [1] } }; assert.ok(!doneNow(s).includes('nine')); s.nine.sutasa.done = true; assert.ok(doneNow(s).includes('nine'));
s.sold = true; assert.ok(!doneNow(s).includes('paid'), '돈이 온 것만으로는 알 수 없다: 밭이 팔린 돈일 수도 있다'); s.owned = 3; assert.deepEqual(new Set(donePast(s)), new Set(['plant', 'trout', 'nine', 'list', 'paid', 'land']));

const order = []; let done = []; for (let t; (t = nextTodo(done));) { order.push(t.id); done = [...done, t.id]; assert.ok(order.length <= TODOS.length); }
assert.deepEqual(order, TODOS.map((t) => t.id)); assert.equal(nextTodo(done), null);
assert.equal(nextTodo(['list', 'plant', 'nine', 'paid']).id, 'trout'); assert.equal(nextTodo(['list', 'plant', 'nine', 'paid', 'land', 'river']).id, 'trout', '물고기를 잡기 전에는 팔라고 하지 않는다');
assert.deepEqual(cleanTodo(['nine', 'x', 'nine', 3]), ['nine']); assert.deepEqual(cleanTodo('list'), []);
console.log('다음 할 일 시험 통과');
