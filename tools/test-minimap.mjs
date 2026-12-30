// 작은 지도 아래 이름표: node tools/test-minimap.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, n) => s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : n(s, c);`));
globalThis.location = { search: '?quality=low' };
const { placeName } = await import('../src/minimap.js');

const homes = [{ key: 'me', x: 1, z: 35 }, { key: 'n1', x: 13.5, z: 18 }], names = new Set();
for (let x = -48; x <= 48; x++) for (let z = -48; z <= 48; z++) names.add(placeName(x, z, homes));
assert.ok(![...names].some((n) => n.includes('자은리')));      // 세 면이 같은 지도를 쓰므로 한 면의 마을 이름은 쓰지 않는다
for (const n of ['', '우리 집', '이웃집', '두촌농협 앞', '냇가', '산자락', '들판']) assert.ok(names.has(n), n || '이름 없음');
assert.equal(placeName(16, 5), '');                            // 마을 한가운데
console.log('minimap ok');
