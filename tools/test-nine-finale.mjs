// 9경 완주 장면: 풍경마다 다 드러난 채 5초 이상, 순서와 끝나는 때, 그림·음악 파일이 있는지. node tools/test-nine-finale.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SHOWS, FADE, FIRST, LINES, END, sceneAt, picOf } from '../src/nine-finale.js';

assert.ok(SHOWS - FADE >= 5, '풍경마다 다 드러난 뒤 5초 이상');
assert.equal(sceneAt(0).slide, -1); assert.equal(sceneAt(FIRST).slide, 0);
for (let i = 0; i < 9; i++) assert.equal(sceneAt(FIRST + SHOWS * i + 0.1).slide, i, `${i}번째 풍경`);
assert.ok(FIRST + SHOWS * 9 <= LINES[0][0], '글은 마지막 풍경을 다 본 뒤에');
LINES.forEach(([at], i) => assert.equal(sceneAt(at).lines, i + 1));
assert.ok(END - LINES.at(-1)[0] >= 5 && END <= 90 && sceneAt(END).end && !sceneAt(END - 0.1).end, '마지막 글도 5초 이상, 곡(90초) 안에');
assert.equal(sceneAt(999).slide, 8);
for (const id of ['miyakgol', 'yongso', 'saldun', 'garyeong', 'sutasa', 'sambong', 'garisan', 'geumhak', 'palbong']) assert.ok(fs.statSync(picOf(id)).size < 200000, `${id} 그림`);
assert.ok(fs.statSync('assets/music/finale.mp3').size > 1e6);
console.log('9경 완주 장면 시험 통과');
