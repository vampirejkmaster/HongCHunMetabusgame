// node tools/test-spots.mjs : 행동 버튼이 뜰 가게 고르기
import assert from 'node:assert/strict';
import { spotAt } from '../src/spots.js';

let open = false;
const S = [
  { id: 'coop', label: '🛒', area: 'duchon', x: 0, z: 0, r: 2 },
  { id: 'terminal', label: '🚌', area: 'duchon', get x() { return 3; }, z: 0, r: 2 },
  { id: 'door', area: 'duchon', x: 10, z: 0, r: 2 },
  { id: 'food', label: '🍢', area: 'bazaar', x: 0, z: 0, r: 2, active: () => open },
];
const at = (area, x, z = 0) => spotAt(S, area, { x, z })?.id ?? null;
assert.equal(at('duchon', 0), 'coop');
assert.equal(at('duchon', 1.4), 'coop', '둘 다 닿으면 가까운 곳'); assert.equal(at('duchon', 1.6), 'terminal');
assert.equal(at('duchon', -2), null, '닿는 거리 밖');
assert.equal(at('duchon', 10), null, '문은 버튼이 없다');
assert.equal(at('gmarket', 0), null, '다른 맵');
assert.equal(at('bazaar', 0), null, '닫힌 노점'); open = true; assert.equal(at('bazaar', 0), 'food');
console.log('가게 버튼 시험 통과');
