// node tools/test-fishing.mjs
import assert from 'node:assert/strict';
import * as F from '../src/fishing-rules.js';
import { ITEMS } from '../src/items.js';

for (const id of Object.keys(F.FISH)) assert.equal(ITEMS[id]?.name, F.FISH[id].name, id);
assert(F.isFestival('winter'));
assert(F.isFestival('summer'), '개발 중에는 늘 열림');
assert(!F.isFestival('summer', '', false));
assert(F.isFestival('summer', '?festival=1', false));
assert.equal(F.rollCatch('ice', 'spoon', () => 0).id, 'goldtrout');
assert.equal(F.rollCatch('ice', 'spoon', () => 0.5).id, 'trout');
assert(F.ZONES.upper.gyeonji.includes(F.rollCatch('upper', 'worm', () => 0.3).id));

// 살살 감으면(장력 보며) 가장 큰 것도 잡히고, 계속 감기만 하면 큰 것은 줄이 끊어진다
function play(cm, hold) {
  const c = F.createCast({ id: 'catfish', cm }, { waitSec: 1 });
  assert.equal(c.hook(), false);
  while (c.phase === 'wait') c.update(0.05, false);
  assert(c.hook());
  for (let i = 0; i < 4000 && c.phase === 'reel'; i++) c.update(0.05, hold(c));
  return c.phase;
}
for (const cm of [8, 40, 80]) assert.equal(play(cm, (c) => c.tension < 0.75), 'caught', `${cm}cm`);
assert.equal(play(80, () => true), 'lost');
assert.equal(play(8, () => true), 'caught');
const miss = F.createCast({ id: 'chub', cm: 10 }, { waitSec: 0.1 });
miss.update(0.2); miss.update(3);
assert.equal(miss.phase, 'missed');

const wallet = { points: 100 };
const a = F.createAngler({ wallet, now: () => 0 });
assert.deepEqual(a.usable('upper'), []);
assert(a.buy('gyeonjiRod').ok && a.buy('worm').ok);
assert.equal(a.buy('gyeonjiRod').ok, false);
assert.equal(wallet.points, 75);
assert.deepEqual(a.usable('upper'), ['worm']);
assert.deepEqual(a.usable('ice'), []);
a.spend('worm');
assert.equal(a.count('worm'), 9);
assert.deepEqual(a.land({ id: 'chub', cm: 10 }), { best: true, isNew: true, biggest: true });
assert.deepEqual(a.land({ id: 'chub', cm: 9 }), { best: false, isNew: false, biggest: false });
assert(a.land({ id: 'goldtrout', cm: 60 }).best);
const chummed = F.createCast({ id: 'chub', cm: 10 }, { waitSec: 8 });
assert.equal(a.useChum(chummed), false, '떡밥이 없으면 안 됨');
assert(a.buy('paste').ok);
assert(a.useChum(chummed));
assert.equal(a.useChum(chummed), false);
assert.equal(chummed.t, 4);
assert.equal(a.count('paste'), 9);
wallet.points += 4;
assert.equal(wallet.points, 1075);
const b = F.createAngler({ wallet });
b.restore(a.snapshot());
assert.equal(b.count('worm'), 9);
assert.equal(b.records.chub, 10);
b.restore({ owned: { minnow: -3 }, records: { chub: 'x' } });
assert.equal(b.count('minnow'), 0);
console.log('fishing OK');
