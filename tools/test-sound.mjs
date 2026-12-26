// node tools/test-sound.mjs : 곳마다 맞는 음악이 골라지고 소리 파일이 모두 있는지
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { EFFECTS, SONGS, songFor } from '../src/sound.js';
const want = { duchon: 'main', myfarm: 'main', hongcheon: 'main', gunchung: 'main', chulleong: 'main', bazaar: 'market', gmarket: 'market', fishing: 'river', festival: 'river', miyakgol: null, yongso: null, saldun: null, garyeong: null, sutasa: null, sambong: null, garisan: null, geumhak: null, palbong: null };
for (const [area, song] of Object.entries(want)) assert.equal(songFor(area), song, area);
// 두촌치킨 앞: 가까우면 장터 음악, 경계에서 자꾸 바뀌지 않는다
assert.equal(songFor('duchon', 11, 'main'), 'market'); assert.equal(songFor('duchon', 14, 'main'), 'main'); assert.equal(songFor('duchon', 14, 'market'), 'market'); assert.equal(songFor('duchon', 17, 'market'), 'main');
assert.equal(songFor('myfarm', 0), 'main');
for (const s of [...Object.values(SONGS), ...Object.values(EFFECTS)]) assert.ok(existsSync(new URL('../' + s.url, import.meta.url)), s.url);
for (const e of Object.values(EFFECTS)) assert.ok(e.duck <= 1 && e.vol > 0);
assert.ok(EFFECTS.till.vol < 0.2 && EFFECTS.till.duck === 1, '밭 가는 소리는 음악보다 작게');
console.log('sound ok');
