// 그래픽 기준 시험: 노드로 gfx-rules.js(THREE 없음)만 확인
import assert from 'node:assert/strict';
import { assetUrl, normalizePlacement, PALETTE, QUALITY, QUALITY_ORDER, pickQuality, nextQuality, isQuality, LIGHTS, readLights, lightsNow } from '../src/gfx-rules.js';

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
// 빛 효과: 기본 넷은 늘, 밤에는 빛 입자, 6~8시에는 빛줄기, 9경은 곳마다. 직접 고른 값이 먼저, 깨진 저장은 기본값
assert.equal(new Set(LIGHTS.map((l) => l.id)).size, 8);
const base = ['shadow', 'rim', 'vignette', 'grade'], lit = (h, nine, picked = {}) => LIGHTS.filter((l) => lightsNow(picked, h, nine)[l.id]).map((l) => l.id);
for (const h of [8, 12, 18.9]) assert.deepEqual(lit(h), base);
for (const h of [19, 23, 0, 5.9]) assert.deepEqual(lit(h), [...base, 'motes']);
for (const h of [6, 7.9]) assert.deepEqual(lit(h), [...base, 'rays']);
for (const h of [7, 12, 22]) { assert.deepEqual(lit(h, { fog: true, rays: true }), [...base, 'rays', 'fog']); assert.deepEqual(lit(h, { fog: false, rays: true }), [...base, 'rays']); assert.deepEqual(lit(h, { fog: false, rays: false, motes: true }), [...base, 'motes']); }
// 안개: 안개 낀 날의 바깥에서 저절로 켜지고, 9경은 날씨와 상관없이 그곳의 값, 직접 끈 것이 먼저
assert.equal(lightsNow({}, 12, null, true).fog, true); assert.equal(lightsNow({}, 12, { fog: false, rays: true }, true).fog, false); assert.equal(lightsNow({ fog: false }, 12, null, true).fog, false);
assert.deepEqual(lit(7, null, { rays: false, rim: false, bloom: true }), ['shadow', 'vignette', 'grade', 'bloom']);
assert.deepEqual(readLights('{"fog":false,"rim":"x","이상":true}'), { fog: false });
for (const bad of [null, '', '{깨짐', 'null']) assert.deepEqual(readLights(bad), {});
console.log('gfx OK');
