// node tools/test-rest-music.mjs : 시각마다 정해진 곡이 골라지는지
import assert from 'node:assert/strict';
import { TRACKS, trackFor } from '../src/rest-music.js';
const want = { 0: 'evening', 4: 'evening', 5: 'morning', 10: 'morning', 11: 'afternoon', 17: 'afternoon', 18: 'evening', 23: 'evening' };
for (const [hour, key] of Object.entries(want)) assert.equal(trackFor(+hour), key, hour);
for (const key of Object.values(want)) assert(TRACKS[key].beat > 0 && TRACKS[key].bed && TRACKS[key].step);
console.log('rest music ok');
