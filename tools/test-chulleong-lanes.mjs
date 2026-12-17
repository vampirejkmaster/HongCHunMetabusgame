// 구운 철정리 선 데이터 확인: 비어 있지 않고, 땅(±68칸 = ±680) 안의 정수 좌표 쌍이어야 해요.
import assert from 'node:assert/strict';
import { CL_LANES, CL_STREAMS } from '../src/chulleong-lanes-data.js';

for (const lines of [CL_LANES, CL_STREAMS]) {
  assert.ok(lines.length > 0);
  for (const l of lines) {
    assert.ok(l.length >= 4 && l.length % 2 === 0);
    assert.ok(l.every((v) => Number.isInteger(v) && Math.abs(v) <= 680));
  }
}
console.log('chulleong lanes ok');
