// 그래픽 기준 시험: 노드로 gfx-rules.js(THREE 없음)만 확인
import assert from 'node:assert/strict';
import { assetUrl, normalizePlacement, PALETTE, QUALITY, QUALITY_ORDER, pickQuality, nextQuality, isQuality, LIGHTS, pickLights } from '../src/gfx-rules.js';

assert.deepEqual(QUALITY_ORDER, ['low', 'mid', 'high']);
for (const q of QUALITY_ORDER) { assert.ok(isQuality(q)); assert.ok(QUALITY[q].pixelRatio <= 2 && QUALITY[q].shadowMap >= 1024); }
assert.ok(QUALITY.low.shadowMap < QUALITY.mid.shadowMap && QUALITY.mid.shadowMap < QUALITY.high.shadowMap);
assert.ok(!isQuality('toString') && !isQuality('ultra') && !isQuality(null));
assert.equal(nextQuality('low'), 'mid'); assert.equal(nextQuality('mid'), 'high'); assert.equal(nextQuality('high'), 'low');
assert.equal(pickQuality({ mobile: true, cores: 4, dpr: 3 }), 'low');
assert.equal(pickQuality({ mobile: true, cores: 8, dpr: 3 }), 'mid');
assert.equal(pickQuality({ mobile: false, cores: 12 }), 'high');
assert.equal(pickQuality({ mobile: false, cores: 4 }), 'mid');
assert.equal(pickQuality({ cores: 2 }), 'low');
for (const c of Object.values(PALETTE)) assert.match(c, /^#[0-9a-f]{6}$/);
assert.equal(assetUrl('a.glb'), './assets/models/a.glb'); assert.equal(assetUrl('/a.glb'), './assets/models/a.glb');
assert.deepEqual(normalizePlacement(), { x: 0, y: 0, z: 0, ry: 0, s: 1 });
assert.equal(normalizePlacement({ s: 100 }).s, 20); assert.equal(normalizePlacement({ s: 0 }).s, 0.05); assert.equal(normalizePlacement({ x: NaN }).x, 0);
// 빛 효과: 8가지, 저장한 값이 먼저, 깨진 저장은 기본값
assert.equal(new Set(LIGHTS.map((l) => l.id)).size, 8);
assert.ok(Object.values(pickLights(null, 'mid')).every((v) => v === true));
assert.deepEqual(LIGHTS.filter((l) => pickLights('', 'low')[l.id]).map((l) => l.id), ['shadow', 'motes']);
assert.equal(pickLights('{"fog":false,"rim":"x"}', 'high').fog, false); assert.equal(pickLights('{"fog":false,"rim":"x"}', 'high').rim, true);
assert.equal(pickLights('{"bloom":true}', 'low').bloom, true); assert.equal(pickLights('{깨짐', 'high').rays, true);
console.log('gfx OK');
