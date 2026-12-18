// node tools/test-game-time.mjs : 게임 시간 (실제 48분 = 게임 하루)
import assert from 'node:assert/strict';
import { gameHourOf, isNightHour, clockText, GAME_EPOCH_MS, GAME_DAY_MS } from '../src/game-time.js';
const E = GAME_EPOCH_MS, MIN = 60000;
assert.equal(gameHourOf(E), 0);
assert.equal(gameHourOf(E + 2 * MIN), 1);          // 실제 2분 = 게임 1시간
assert.equal(gameHourOf(E + 24 * MIN), 12);
assert.equal(gameHourOf(E + 48 * MIN), 0);         // 48분 뒤 하루가 돈다
assert.equal(gameHourOf(E + GAME_DAY_MS * 7 + 38 * MIN), 19);
assert.ok(gameHourOf(E - MIN) > 23.4 && gameHourOf(E - MIN) < 24);
for (const [h, n] of [[0, true], [5.9, true], [6, false], [12, false], [18.9, false], [19, true], [23.9, true]]) assert.equal(isNightHour(h), n, `${h}시`);
assert.equal(clockText(0), '🕐 오전 12:00');
assert.equal(clockText(15.34), '🕐 오후 3:20');
assert.equal(clockText(12), '🕐 오후 12:00');
console.log('game-time OK');
