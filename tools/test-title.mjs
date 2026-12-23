// 첫 화면 그림 고르기 시험: node tools/test-title.mjs
import assert from 'node:assert/strict';
import { titleLayout } from '../src/title.js';
for (const [w, h] of [[1280, 720], [1920, 950], [800, 360], [700, 700]]) assert.deepEqual(titleLayout(w, h), { art: 'wide', slice: false, crop: 0 });
for (const [w, h] of [[768, 1024], [390, 660], [200, 1000]]) assert.deepEqual(titleLayout(w, h), { art: 'tall', slice: false, crop: 0 });   // 그림 전체가 보인다
for (const [w, h] of [[412, 915], [360, 780], [360, 840]]) {
  const r = titleLayout(w, h);
  assert.equal(r.art, 'tall'); assert.equal(r.slice, true);
  assert.ok(r.crop > 0 && r.crop < 150);                                // 제목 글자(x=150부터)는 안 잘린다
  assert.ok(Math.abs((944 - 2 * r.crop) / 1680 - w / h) < 1e-9);        // 화면을 꽉 채운다
}
for (const [w, h] of [[0, 0], [0, 500], [500, 0]]) assert.deepEqual(titleLayout(w, h), { art: 'tall', slice: false, crop: 0 });
console.log('title ok');
