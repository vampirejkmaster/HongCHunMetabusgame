// node tools/test-game-season.mjs
import assert from 'node:assert/strict';
import { gameSeason, daysLeft, recommendLine, EPOCH_MS, WEEK_MS } from '../src/game-season.js';
assert.equal(gameSeason(EPOCH_MS), 'winter');
assert.equal(gameSeason(EPOCH_MS + WEEK_MS - 1), 'winter');
assert.equal(gameSeason(EPOCH_MS + WEEK_MS), 'spring');
assert.equal(gameSeason(EPOCH_MS + 2 * WEEK_MS), 'summer');
assert.equal(gameSeason(EPOCH_MS + 3 * WEEK_MS), 'autumn');
assert.equal(gameSeason(EPOCH_MS + 4 * WEEK_MS), 'winter');
assert.equal(gameSeason(EPOCH_MS - 1), 'autumn', '기준일 이전도 순환');
assert.equal(daysLeft(EPOCH_MS), 7);
assert.equal(daysLeft(EPOCH_MS + WEEK_MS - 1000), 1);
assert(recommendLine('winter').includes('마늘'));
assert(recommendLine('spring').includes('오이') && recommendLine('summer').includes('옥수수'));
console.log('ok');
