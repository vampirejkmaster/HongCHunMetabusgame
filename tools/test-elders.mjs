// node tools/test-elders.mjs : 어르신 대화가 규칙(길이·정치 낱말 없음·말하는 사람 번호)을 지키는지
import assert from 'node:assert/strict';
import { CHATS, STORIES, HELLO_REPLIES, lineSeconds, caughtSeconds, CAUGHT_MIN, CAUGHT_MAX } from '../src/elder-talk.js';
const BANNED = /선거|대통령|국회|정당|여당|야당|투표|후보|민주당|국민의힘|탄핵|시위|혐오/;
assert(CHATS.length >= 8 && STORIES.length >= 3);
for (const chat of [...CHATS, ...STORIES]) {
  assert(chat.length >= 3 && chat.length <= 8);
  for (const [who, text] of chat) {
    assert(Number.isInteger(who) && who >= 0 && who <= 4);
    assert(typeof text === 'string' && text.length > 5 && text.length <= 60, text);
    assert(!BANNED.test(text), text);
    assert(!/\d/.test(text), '숫자 없음: ' + text);
    assert(lineSeconds(text) >= 2.6 && lineSeconds(text) <= 6.5);
  }
}
for (const [who, text] of HELLO_REPLIES) assert(who >= 0 && who <= 4 && text.length <= 40);
assert.equal(caughtSeconds(0), CAUGHT_MIN);
assert.equal(caughtSeconds(0.999999), CAUGHT_MAX);
console.log('elder talk ok');
