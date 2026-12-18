// node server/test/channels.mjs
import assert from 'node:assert/strict';
import { pickChannel, inBazaar, CHANNEL_MAX, MAX_CHANNELS } from '../src/channels.js';
assert.equal(CHANNEL_MAX, 10);
assert.equal(pickChannel(new Map(), NaN), 1, '빈 방은 1채널');
assert.equal(pickChannel(new Map([[1, 9]]), NaN), 1, '9명이면 아직 1채널');
assert.equal(pickChannel(new Map([[1, 10]]), NaN), 2, '11번째는 2채널');
assert.equal(pickChannel(new Map([[1, 10], [2, 10]]), NaN), 3);
assert.equal(pickChannel(new Map([[1, 4], [2, 3]]), 2), 2, '지난번 채널에 자리가 있으면 그 채널');
assert.equal(pickChannel(new Map([[1, 4], [2, 10]]), 2), 1, '지난번 채널이 찼으면 앞 채널');
assert.equal(pickChannel(new Map([[1, 4]]), 99), 1, '이상한 번호는 무시');
assert.equal(pickChannel(new Map(Array.from({ length: MAX_CHANNELS }, (_, i) => [i + 1, 10])), NaN), null, '모든 채널이 차면 null');
assert.equal(inBazaar(2000), true); assert.equal(inBazaar(2600), false, '내 농장은 5일장이 아니다'); assert.equal(inBazaar(30), false);
console.log('channels OK');
