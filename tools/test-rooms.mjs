// node tools/test-rooms.mjs — 서버 방 이름 결정 시험
import assert from 'node:assert/strict';
import { roomFor, VILLAGES } from '../src/rooms.js';
import { REGIONS } from '../src/regions.js';
for (const r of REGIONS.filter((x) => x.myeon)) { assert(VILLAGES.includes(r.id), r.id + ' 는 서버 방 목록에 있어야 해요'); assert.equal(roomFor('duchon', r.id), 'v-' + r.id); }
assert.equal(roomFor('duchon', 'nowhere'), 'v-duchon', '모르는 면은 두촌면');
assert.equal(roomFor('hongcheon', 'nam'), 'hongcheon');
for (const a of ['bazaar', 'gmarket', 'gunchung']) assert.equal(roomFor(a, 'nam'), 'market');
for (const a of ['fishing', 'festival']) assert.equal(roomFor(a, 'nam'), a);
assert.equal(roomFor('myfarm', 'nam'), null);
assert.equal(roomFor('chulleong', 'duchon'), null);
assert.equal(roomFor('miyakgol', 'nam'), null); assert.equal(roomFor('yongso'), null); assert.equal(roomFor('saldun'), null); assert.equal(roomFor('garyeong'), null); assert.equal(roomFor('sutasa'), null); assert.equal(roomFor('sambong'), null); assert.equal(roomFor('garisan'), null); assert.equal(roomFor('geumhak'), null); assert.equal(roomFor('palbong'), null);
console.log('rooms OK');
