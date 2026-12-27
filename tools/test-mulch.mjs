// 망가진 멀칭 모양 확인: 동물마다 구멍이 나 있고, 땅 밑으로 꺼지거나 밭 밖으로 나가지 않는다. node tools/test-mulch.mjs
import assert from 'node:assert/strict';
import { tornMulch, RIDGES, RIDGE_H } from '../src/mulch-rules.js';
import { PESTS } from '../src/farm-rules.js';
import { FIELD } from '../src/lots.js';

const full = 72 * 12 * 2 * RIDGES.length, len = FIELD.w - 0.3;
for (const kind of Object.keys(PESTS)) {
  const { pos, index, holes } = tornMulch(kind, len), gone = 1 - (index.length / 3 - 28) / full;
  assert.ok(pos.every(Number.isFinite) && Math.max(...index) < pos.length / 3, `${kind}: 잘못된 값`);
  for (let i = 0; i < pos.length; i += 3) assert.ok(Math.abs(pos[i]) <= FIELD.w / 2 && pos[i + 1] > 0 && pos[i + 1] < RIDGE_H + 0.1 && Math.abs(pos[i + 2]) <= FIELD.d / 2, `${kind}: 밭을 벗어남`);
  assert.ok(gone > 0.05 && gone < 0.4, `${kind}: 구멍 넓이 ${gone}`);
  for (const z of RIDGES) assert.ok(holes.some((h) => h.z === z), `${kind}: 구멍 없는 이랑`);
  assert.deepEqual(tornMulch(kind, len).pos, pos);      // 늘 같은 모양
  console.log(`${kind} 통과: 구멍 ${Math.round(gone * 100)}%, 세모 ${index.length / 3}`);
}
