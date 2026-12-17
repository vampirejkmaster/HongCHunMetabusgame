// node tools/test-snacks.mjs : 장터 간식 값과 혜택
import assert from 'node:assert/strict';
import { SNACKS, SPEED_BONUS, createSnacks } from '../src/snacks.js';
let t = 1000;
const wallet = { points: 10 };
const s = createSnacks({ wallet, now: () => t });
assert.equal(s.speedMul(), 1);
const eomuk = s.buy('eomuk');
assert(eomuk.ok); assert.equal(wallet.points, 7); assert.equal(s.speedMul(), SPEED_BONUS);
t += 89000; assert.equal(s.speedMul(), SPEED_BONUS, '90초 안'); t += 2000; assert.equal(s.speedMul(), 1, '90초 뒤 끝');
assert(s.buy('corn').ok); assert.equal(s.speedMul(), 1, '찐옥수수는 걸음과 무관');
assert.equal(s.useWaterSave(), true); assert.equal(s.useWaterSave(), false, '한 번만');
wallet.points = 9; assert.equal(s.buy('memil').ok, true); assert.equal(wallet.points, 4);
const before = wallet.points; assert.equal(s.buy('memil').ok, false, '포인트 부족'); assert.equal(wallet.points, before);
assert.equal(s.buy('없는것').ok, false);
for (let i = 0; i < 5; i++) { wallet.points = 99; s.buy('corn'); } assert(s.buffs.waterSaves <= 3, '물 혜택은 쌓아도 3번까지');
s.restore({ eomuk: 5, corn: -3, memil: 'x' }); assert.deepEqual([s.eaten.eomuk, s.eaten.corn, s.eaten.memil], [5, 0, 0]);
for (const it of SNACKS) assert(it.price >= 1 && it.price <= 10 && (it.speedSec > 0 || it.waterSaves > 0));
console.log('snacks OK');
