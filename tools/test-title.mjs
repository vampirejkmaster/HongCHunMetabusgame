// 첫 화면 그림 고르기 시험: node tools/test-title.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { titleLayout } from '../src/title.js';
import { farmerPose, farmerSvg, LOOP_SEC, RESTING } from '../src/title-alive.js';
for (const [w, h] of [[1280, 720], [1920, 950], [800, 360], [700, 700]]) assert.deepEqual(titleLayout(w, h), { art: 'wide', slice: false, crop: 0 });
for (const [w, h] of [[768, 1024], [390, 660], [200, 1000]]) assert.deepEqual(titleLayout(w, h), { art: 'tall', slice: false, crop: 0 });   // 그림 전체가 보인다
for (const [w, h] of [[412, 915], [360, 780], [360, 840]]) {
  const r = titleLayout(w, h);
  assert.equal(r.art, 'tall'); assert.equal(r.slice, true);
  assert.ok(r.crop > 0 && r.crop < 150);                                // 제목 글자(x=150부터)는 안 잘린다
  assert.ok(Math.abs((944 - 2 * r.crop) / 1680 - w / h) < 1e-9);        // 화면을 꽉 채운다
}
for (const [w, h] of [[0, 0], [0, 500], [500, 0]]) assert.deepEqual(titleLayout(w, h), { art: 'tall', slice: false, crop: 0 });
// 농부: 숙여 일하다 허리를 펴고, 햇살이 세지고, 끊김 없이 되풀이된다
const at = (t) => farmerPose(t);
assert.equal(at(2).bend, 1); assert.ok(at(8).bend < 0); assert.ok(at(8.5).sun > 0.95 && at(2).sun < 0.4);
for (let t = 0; t < LOOP_SEC; t += 1 / 30) {
  const a = at(t), b = at(t + 1 / 30);
  for (const k of Object.keys(a)) assert.ok(Math.abs(a[k] - b[k]) < 0.25, `${k} ${t}`);          // 되감기는 자리에서도 튀지 않는다
  assert.ok(!/NaN|undefined/.test(farmerSvg(a)));
}
assert.ok(!/NaN|undefined/.test(farmerSvg(RESTING)));
// 로고와 패치 판: 쓰는 그림이 실제로 있다
const pics = [...readFileSync(new URL('../src/title.js', import.meta.url), 'utf8').matchAll(/title-(?:logo|patch)\.webp/g)].map((m) => m[0]);
for (const f of ['title-logo.webp', 'title-patch.webp']) assert.ok(pics.includes(f) && existsSync(new URL(`../assets/images/${f}`, import.meta.url)), f);
console.log('title ok');
