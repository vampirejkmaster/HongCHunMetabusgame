// node tools/test-fish-show.mjs : 3D 물고기 모형 파일과 들어 보이는 장면의 시간 규칙
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FISH_FILES, SHOW_SEC, SKIP_AFTER, PHOTO_AT, showLength, zoomAt, smallOf, flapAt, showOver, showPace, LEAP, leapAt, stretchAt } from '../src/fish-show-rules.js';
import { SPECIES } from '../src/fish-data.js';

assert.deepEqual(Object.keys(FISH_FILES).sort(), Object.keys(SPECIES).sort(), '모든 어종에 모형이 있다');
for (const [id, file] of Object.entries(FISH_FILES)) {
  assert.ok(SPECIES[id], id);
  const b = readFileSync(new URL('../' + file, import.meta.url)), g = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))), acc = (i) => g.accessors[i];
  assert.ok(b.length < 400e3, `${id} 400KB 이하: ${b.length}`);
  const prims = g.meshes.flatMap((m) => m.primitives), tris = prims.reduce((n, p) => n + acc(p.indices).count / 3, 0);
  assert.ok(tris > 2500 && tris <= 6000, `${id} 세모 ${tris}`);
  assert.deepEqual(g.skins[0].joints.map((i) => g.nodes[i].name).sort(), ['spine0', 'spine1', 'spine2', 'spine3'], '휘는 마디');
  const { min, max } = acc(prims[0].attributes.POSITION); assert.ok(max[0] < 0.02 && min[0] < -0.95 && min[0] > -1.05, '입 끝 0, 꼬리 끝 -1');
  assert.ok(prims[0].attributes.TEXCOORD_0 !== undefined && g.materials[0].normalTexture && g.materials[0].doubleSided, 'UV, 비늘결, 양면 지느러미');
}
assert.ok(SKIP_AFTER < PHOTO_AT && PHOTO_AT < SHOW_SEC);
assert.ok(!showOver(0.3, true) && showOver(SKIP_AFTER, true) && !showOver(SHOW_SEC - 0.01, false) && showOver(SHOW_SEC, false), '눌러서 넘기기와 끝');
assert.equal(zoomAt(0), 0); assert.equal(zoomAt(1), 1);
assert.ok(showLength(SPECIES.sogari.max) > showLength(SPECIES.sogari.min) * 1.5 && showLength(SPECIES.sogari.max) < 1.2, '크기가 다르게 보이고 땅에 끌리지 않는다');
assert.ok(smallOf(SPECIES.shiri.min) === 1 && smallOf(SPECIES.kkuri.max) === 0 && showLength(SPECIES.goldginseng.max) < 1.4, '작은 고기는 가까이, 가장 큰 고기도 땅에 끌리지 않는다');
const most = (p) => { let m = 0; for (let t = 0; t < SHOW_SEC; t += 1 / 60) m = Math.max(m, Math.abs(flapAt(t, p).bend[2])); return m; };
assert.ok(most(1) > most(0) * 1.3 && most(1) < 0.7, '힘센 고기가 더 세게 팔딱인다');
// 잡은 순간: 멈췄다가 느리게 흐르고, 물에서 시작해 손에서 끝난다. 사진을 찍을 때는 제 모양이다
assert.deepEqual([0.05, 0.3, 0.6].map((t) => showPace(t, false)), [0, 0.35, 1]); assert.equal(showPace(0.05, true), 1);
assert.ok(leapAt(0).k === 0 && leapAt(0).up === 0 && leapAt(LEAP).k === 1 && leapAt(LEAP).up < 1e-9 && leapAt(LEAP / 2).up > 0.5);
for (let t = 0; t < SHOW_SEC; t += 0.01) { assert.ok(stretchAt(t) > 0.8 && stretchAt(t) < 1.31); assert.ok(Math.abs(stretchAt(t + 0.001) - stretchAt(t)) < 0.02); } assert.ok(Math.abs(stretchAt(PHOTO_AT) - 1) < 0.01);
console.log('물고기 장면 시험 통과');
