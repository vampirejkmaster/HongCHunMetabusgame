// 시장 손님들의 홍천 이야기가 규칙을 지키는지: node tools/test-hongcheon-talk.mjs
import assert from 'node:assert/strict';
import { FAMILY, KIDS } from '../src/hongcheon-talk.js';
import { makeDeck } from '../src/rest-quotes.js';
const BANNED = /선거|대통령|국회|정당|여당|야당|투표|후보|탄핵|시위|혐오/;
const all = [...FAMILY, ...KIDS], lines = all.flat();
assert.equal(all.length, 100, `대화 ${all.length}개`);
for (const t of all) assert(t.length === 2 || t.length === 3, t[0]);
for (const l of lines) { assert(l.length >= 4 && l.length <= 34, `${l.length}자: ${l}`); assert(!BANNED.test(l), l); assert(!/[<>]/.test(l)); }
assert.equal(new Set(lines).size, lines.length, '겹치는 말 없음');
const next = makeDeck(FAMILY); assert.equal(new Set(FAMILY.map(() => next())).size, FAMILY.length, '한 바퀴 도는 동안 같은 이야기가 안 나온다');
console.log(`hongcheon talk ok (${FAMILY.length}+${KIDS.length}, 가장 긴 말 ${Math.max(...lines.map((l) => l.length))}자)`);
