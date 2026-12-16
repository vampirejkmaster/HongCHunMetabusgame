// node tools/test-rest-quotes.mjs : 글이 한 바퀴 동안 안 겹치고, 바퀴가 바뀔 때 연달아 나오지 않는지
import assert from 'node:assert/strict';
import { QUOTES, makeDeck } from '../src/rest-quotes.js';
assert.equal(new Set(QUOTES).size, 20);
const next = makeDeck(QUOTES);
let prev;
for (let round = 0; round < 200; round++) {
  const seen = new Set();
  for (let i = 0; i < QUOTES.length; i++) { const q = next(); assert.notEqual(q, prev); seen.add(q); prev = q; }
  assert.equal(seen.size, QUOTES.length);
}
console.log('rest quotes ok');
