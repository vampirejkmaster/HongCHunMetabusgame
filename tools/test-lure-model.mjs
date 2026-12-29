// 루어 모형 파일과 색 목록: node tools/test-lure-model.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newSwim, stepSwim } from '../src/lure-rules.js';
import { LURE_SIZE, CAST_SIZE, LURE_LOW, FLOOR_Y, lengthOf } from '../src/underwater-rules.js';
import { LURE_COLORS, lureColor, lureFile } from '../src/lure-colors.js';
const PARTS = { minnow: ['body', 'lip', 'rings', 'hook_front', 'hook_rear'], jighead: ['worm', 'tail', 'jig', 'jighook'] };
assert.equal(lureColor('minnow', '없는색'), 'tiger'); assert.equal(lureColor('jighead'), 'brown');
for (const [id, colors] of Object.entries(LURE_COLORS)) {
  assert.equal(colors.length, 3); assert.equal(new Set(colors.map((c) => c.id)).size, 3);
  for (const c of colors) {
    const b = readFileSync(lureFile(id, c.id)), g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))), what = `${id} ${c.id}`;
    assert.ok(b.length < 200000, `${what} 파일 ${b.length}B`);
    const node = (n) => g.nodes.find((o) => o.name === n), box = (n) => g.accessors[g.meshes[node(n).mesh].primitives[0].attributes.POSITION];
    for (const n of PARTS[id]) assert.ok(node(n), `${what}: ${n} 이(가) 없다`);
    const tris = g.nodes.reduce((a, n) => a + (n.mesh === undefined ? 0 : g.meshes[n.mesh].primitives.reduce((k, p) => k + g.accessors[p.indices].count / 3, 0)), 0); assert.ok(tris <= 2000, `${what} 세모 ${tris}`);
    const all = PARTS[id].map((n) => [box(n).min[0] + (node(n).translation?.[0] ?? 0), box(n).max[0] + (node(n).translation?.[0] ?? 0)]), long = Math.max(...all.map((a) => a[1])) - Math.min(...all.map((a) => a[0]));
    assert.ok(long > 0.55 && long < 0.74, `${what} 길이 ${long}: 예전 미노우 0.74m 보다 작아야 한다`);
    const low = Math.min(...PARTS[id].map((n) => box(n).min[1] + (node(n).translation?.[1] ?? 0)));
    assert.ok(long * LURE_SIZE[id] < lengthOf(0) && long * LURE_SIZE.held < lengthOf(5) && long * CAST_SIZE[id] < 0.95, `${what}: 물고기보다 커 보이지 않는다`);
    assert.ok(LURE_LOW + low * LURE_SIZE[id] > FLOOR_Y + 0.02, `${what}: 바닥에 닿아도 모래에 묻히지 않는다`);
    if (id === 'minnow') {
      assert.ok(box('lip').max[0] > box('body').max[0], '입술판이 +x(앞)에 있다');
      for (const [n, side] of [['hook_front', 1], ['hook_rear', -1]]) { const [x, y] = node(n).translation; assert.ok(x * side > 0 && y + box(n).min[1] < box('body').min[1], `${n} 이(가) 몸 아래에 매달린다`); }
    } else assert.ok(box('jig').max[0] > box('worm').max[0] - 0.01 && box('tail').min[0] < box('worm').min[0], '납 머리가 앞, 꼬리가 뒤');
    console.log(`  ${what}: 세모 ${tris}, ${b.length}B, ${long.toFixed(2)}m`);
  }
}
// 헤엄: 감을 때와 가라앉을 때가 다르고, 물고기가 물면 멈춘다
const swim = (v, sec = 2) => { const s = newSwim(); let mode; for (let i = 0; i < sec * 60; i++) mode = stepSwim(s, { d: 0.2, bed: 0.4, ...v }, 1 / 60); return { ...s, mode }; };
for (const lure of ['minnow', 'jighead']) { assert.equal(swim({ lure, reeling: true }).mode, 'reel'); assert.equal(swim({ lure }).mode, 'fall'); assert.equal(swim({ lure, d: 0.39 }).mode, 'rest'); assert.equal(swim({ lure, reeling: true, state: 'fight' }).mode, 'rest'); }
assert.ok(swim({ lure: 'jighead', reeling: true }).flap > swim({ lure: 'jighead' }).flap && swim({ lure: 'jighead' }).flap > 0.5, '꼬리는 감을 때 더, 가라앉을 때도 펄럭인다');
assert.ok(swim({ lure: 'minnow', reeling: true }).roll > 0.4 && swim({ lure: 'minnow', reeling: true }).trail < -0.5, '미노우는 기우뚱하고 훅이 뒤로 눕는다');
assert.ok(swim({ lure: 'minnow', reeling: true, d: 0.39 }).roll < 0.15, '바닥을 끌 때는 몸이 덜 흔들린다');
assert.ok(swim({ lure: 'minnow', reeling: true, down: true }).roll > 0.4, '얕은 물에서도 뜨면 바로 헤엄친다');
console.log('루어 모형 시험 통과');
