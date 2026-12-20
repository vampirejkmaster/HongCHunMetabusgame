// 구운 화촌면 자료 확인: 땅(±68칸 = ±680) 안의 정수 좌표, 도로·하천이 비어 있지 않고 건물은 중요한 곳만(12동 이하).
import assert from 'node:assert/strict';
import { HW_ROADS, HW_RIVERS } from '../src/hwachon-roads-data.js';
import { HWACHON, HW_LANDMARKS } from '../src/hwachon-data.js';

const okPts = (a) => a.length >= 6 && a.length % 2 === 0 && a.every((v) => Number.isInteger(v) && Math.abs(v) <= 680);
for (const list of [HW_ROADS, HW_RIVERS]) {
  assert.ok(list.length > 0);
  for (const p of list) { assert.ok(okPts(p.o)); p.h.forEach((h) => assert.ok(okPts(h))); }
}
assert.ok(HW_LANDMARKS.length > 0 && HW_LANDMARKS.length <= 12, '건물은 중요한 곳만 담는다');
for (const b of HW_LANDMARKS) { assert.ok(b.name && okPts(b.p)); }
assert.ok(HWACHON.lon > 127.8 && HWACHON.lon < 128.1 && HWACHON.lat > 37.7 && HWACHON.lat < 37.9);
console.log('hwachon ok', HW_LANDMARKS.map((b) => b.name).join(','));
