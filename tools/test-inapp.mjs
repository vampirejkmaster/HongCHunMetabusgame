// 앱 안 브라우저 구분과 외부로 여는 주소 시험: node tools/test-inapp.mjs
import assert from 'node:assert/strict';
import { inAppKind, externalUrl } from '../src/inapp.js';
const AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N; wv) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148';
const href = 'https://a.github.io/game/?intro=1&x=2#top';
assert.equal(inAppKind(AND), null);
assert.equal(inAppKind(IOS + ' Safari/604.1'), null);
assert.equal(inAppKind(IOS + ' Instagram 300.0'), 'meta');
assert.equal(inAppKind(AND + ' [FB_IAB/FB4A;FBAV/440.0;]'), 'meta');
assert.equal(inAppKind(AND + ' KAKAOTALK 10.4.5'), 'kakao');
const intent = externalUrl(AND + ' Instagram 300.0', href);
assert.ok(intent.startsWith('intent://a.github.io/game/?intro=1&x=2#Intent;') && intent.endsWith(';scheme=https;end'));
assert.equal(externalUrl(IOS + ' Instagram 300.0', href), null);
assert.equal(externalUrl(IOS + ' KAKAOTALK 10.4.5', href), 'kakaotalk://web/openExternal?url=' + encodeURIComponent('https://a.github.io/game/?intro=1&x=2'));
console.log('inapp ok');
