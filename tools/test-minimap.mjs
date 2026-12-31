// 작은 지도 아래 이름표: node tools/test-minimap.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, n) => s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : n(s, c);`));
globalThis.location = { search: '?quality=low' };
const { placeName } = await import('../src/minimap.js');
const { PLACES } = await import('../src/places.js');
const { buildingName } = await import('../src/place-names.js');

const homes = [{ key: 'me', x: -2.5, z: 33.2 }, { key: 'n1', x: 9.1, z: 17 }], names = new Set(), duchon = (id) => buildingName('두촌면', id);
for (let x = -26; x <= 34; x++) for (let z = -6; z <= 54; z++) names.add(placeName(x, z, homes, duchon));
assert.ok(![...names].some((n) => n.includes('자은리')));      // 세 면이 같은 지도를 쓰므로 한 면의 마을 이름은 쓰지 않는다
for (const n of ['', '우리 집', '이웃집', '두촌농협 앞', '냇가', '산자락', '들판']) assert.ok(names.has(n), n || '이름 없음');
assert.equal(placeName(0, 18, homes, duchon), '');                            // 마을 한가운데
// 건물 앞 이름은 내 면을 따라간다
for (const [face, want] of [['두촌면', ['두촌농협', '두촌버스터미널']], ['화촌면', ['화촌농협', '화촌버스터미널']], ['남면', ['남면농협', '남면버스터미널']]])
  assert.deepEqual(PLACES.map((p) => placeName(p.x, p.z, [], (id) => buildingName(face, id))), want.map((n) => `${n} 앞`));
console.log('minimap ok');
