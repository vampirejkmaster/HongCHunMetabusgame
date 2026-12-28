// 명소만 보기: 아홉 곳 모두 짧게 걷고, 도장·조각은 똑같이 받고, 들르는 명소에서는 전체 산책과 똑같이 머무는지. node tools/test-nine-short.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { lengthOf } from '../src/nine-walk.js';

// 구역마다 [멈춰 서는 차례 번호들, 나오는 이야기들]
const PLAN = { miyakgol: [[0, 1, 2], [0, 2, 3, 4]], yongso: [[0, 2, 4], [0, 3, 4]], saldun: [[0, 1], [0, 2, 3, 4]], garyeong: [[0, 1], [0, 3]], sutasa: [[0, 1], [0, 2, 3]], sambong: [[0, 1], [0, 2, 3]], garisan: [[0, 1, 3], [0, 2, 4, 5]], geumhak: [[0, 3], [0, 3, 4, 5]], palbong: [[0, 4], [0, 4, 5]] };
// 한 바퀴: 선 자리마다 머문 초, 앉아 있던 초, 일어난 일
function run(w, tap) {
  const r = { t: 0, stood: {}, rest: 0, log: [] }; let prev = w.at, cutAt = -9, saw = 0;
  for (; !w.finished && r.t < 400; r.t += 0.05) {
    if (tap && w.waiting) w.launch();
    const before = w.veil, out = w.update(0.05), a = w.at, cut = out.some((e) => e.type === 'cut'); for (const e of out) r.log.push({ ...e, t: r.t });
    if (cut) assert(before === 1 && w.veil === 1, '다 덮였을 때만 옮긴다'); else assert(Math.hypot(a.x - prev.x, a.z - prev.z) < 0.2, '그 밖에는 순간이동 없음');
    if (cut) { cutAt = r.t; saw = w.view; } else if (r.t - cutAt < 0.8) assert(Math.cos(w.view - saw) > 0.9, `안개가 걷히는 동안 화면이 갑자기 돈다 ${r.t.toFixed(0)}초`);
    if (w.stood) { r.stood[w.stood.i] = (r.stood[w.stood.i] ?? 0) + 0.05; assert.equal(w.veil, 0, '멈춰 보는 동안에는 덮지 않는다'); }
    if (w.resting) { r.rest += 0.05; assert.equal(w.veil, 0, '할 일을 하는 동안에는 덮지 않는다'); }
    prev = a;
  }
  return r;
}
for (const [id, [stops, tells]] of Object.entries(PLAN)) {
  const { createWalk, CUTS, TRAIL } = await import(`../src/${id === 'miyakgol' ? 'miyak' : id}-rules.js`), loop = [...TRAIL, TRAIL[0]], len = lengthOf(loop);
  const [, n, m, s] = readFileSync(new URL(`../src/${id}.js`, import.meta.url), 'utf8').match(/short: \{ tells: (\d+), time: '약 (\d)분(?: (\d+)초)?' \}/) ?? assert.fail(`${id}: short 가 없다`);
  CUTS.forEach(([a, b], i) => assert(a < b && b < len && a > (CUTS[i - 1]?.[1] ?? 0), `${id} 건너뛰는 길 ${i}`));
  for (const tap of [true, false]) {
    const r = run(createWalk([], true), tap), full = run(createWalk([]), tap), of = (type) => r.log.filter((e) => e.type === type), told = of('story');
    assert.equal(of('cut').length, CUTS.length, id); assert.equal(r.log.at(-1).type, 'finish', id); assert(r.t < full.t * 0.55, `${id} ${r.t}초`);
    assert.deepEqual(Object.keys(r.stood).map(Number), stops, `${id} 멈춘 자리`); assert.deepEqual(told.map((e) => e.i), tells, `${id} 이야기`); assert.equal(tells.length, +n, `${id} tells`);
    assert.deepEqual(of('item').map((e) => e.i).sort(), [0, 1, 2], `${id} 조각`);
    for (const i of stops) if (full.stood[i]) assert(Math.abs(r.stood[i] - full.stood[i]) < 0.11, `${id} 자리 ${i} 머무는 시간`);
    assert(Math.abs(r.rest - full.rest) < 0.11, `${id} 할 일 시간`);
    for (const e of told) { const next = r.log.find((o) => o.t > e.t && o.type !== 'item'); assert(next.t - e.t > 8, `${id} 글을 읽을 시간 ${e.i}: ${(next.t - e.t).toFixed(1)}초`); }
    if (!tap) { assert(Math.abs(r.t - (m * 60 + +(s ?? 0))) <= 8, `${id} 수첩에 적은 시간과 다름 ${r.t.toFixed(0)}초`); console.log(`${id} ${r.t.toFixed(0)}초 (전체 ${full.t.toFixed(0)}초)`); }
  }
}
// 가리산·팔봉산의 실제 사진: 두 산책 모두 풍경을 5초 넘게 본 뒤 한 번만 이어서 나오고, 안개나 다음 볼거리와 겹치지 않는다
for (const [id, stop] of [['garisan', 1], ['palbong', null]]) {
  const Z = await import(`../src/${id}-rules.js`), on = stop === null ? (w) => Z.photoOn(w.act) : Z.photoOn;
  for (const short of [false, true]) for (const tap of [true, false]) {
    const w = Z.createWalk([], short); let full = 0, sec = 0, times = 0, was = false;
    for (let t = 0; !w.finished && t < 400; t += 0.05) {
      if (tap && w.waiting) w.launch(); w.update(0.05); const now = on(w), s = w.stood;
      if (stop === null ? w.act >= Z.RISEN && w.act < Z.OUT : s?.i === stop && Z.SHOTS[stop](s.t).k > 0.999) full += now || times ? 0 : 0.05;
      if (now) { sec += 0.05; if (!was) times++; assert.equal(w.veil, 0, `${id} 사진이 안개와 겹친다`); assert(!s || s.i === stop, `${id} 다음 볼거리와 겹친다`); }
      was = now;
    }
    assert.equal(times, 1, `${id} 사진이 나온 횟수`); assert(full > 5 && sec > 6 && sec < 12, `${id} 풍경 ${full.toFixed(1)}초, 사진 ${sec.toFixed(1)}초`); if (!tap) console.log(`${id} 사진 ${sec.toFixed(1)}초${short ? ' (명소만 보기)' : ''}`);
  }
  assert(existsSync(new URL(`../assets/nine/${id}-photo.webp`, import.meta.url)), `${id} 사진 파일`);
}
console.log('명소만 보기 시험 통과');
