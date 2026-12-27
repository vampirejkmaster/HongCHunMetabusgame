// 코드로 그린 무늬: 늘 같은지, 이어 붙인 자리가 티 나지 않는지, 바탕색의 밝기를 바꾸지 않는지. node tools/test-texture.mjs
import assert from 'node:assert/strict';
import { GAIN, sandTile, groundTile, pathTile, woodTile, plasterTile, roofTile, tileNoise } from '../src/texture-rules.js';
import { CLIFF, cliffStain, soilAt, TRAIL } from '../src/garyeong-rules.js';

const f = tileNoise(3, 5, 7); for (let i = 0; i < 50; i++) { const u = i / 50; assert(Math.abs(f(0, u) - f(1, u)) < 1e-9 && Math.abs(f(u, 0) - f(u, 1)) < 1e-9, '양 끝이 이어진다'); }
const linear = (b) => { const v = b / 255; return GAIN * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); };
for (const [name, tile] of Object.entries({ 모래: sandTile, 바닥: groundTile, 길: pathTile, 나뭇결: woodTile, 회벽: plasterTile })) {
  const { w, h, data } = tile(); assert.equal(data.length, w * h * 4); assert.deepEqual(data, tile().data, '늘 같은 무늬');
  let sum = 0; for (let i = 0; i < data.length; i += 4) sum += linear(data[i + 1]); const mean = sum / (w * h); assert(mean > 0.85 && mean < 1.1, `${name} 평균 밝기 ${mean}`);
  // 이어지는 줄의 차이가 안쪽 이웃 줄의 차이보다 유난히 크지 않다
  const gap = (a, b) => { let n = 0; for (let x = 0; x < w; x++) n += Math.abs(data[(a * w + x) * 4 + 1] - data[(b * w + x) * 4 + 1]); return n / w; }; let inner = 0; for (let y = 1; y < h; y++) inner += gap(y - 1, y) / (h - 1);
  assert(gap(h - 1, 0) < inner * 1.8, `${name} 이음매 ${gap(h - 1, 0)} / ${inner}`); console.log(`${name} ${w}x${h}, 평균 밝기 ${mean.toFixed(2)}`);
}
const tiles = roofTile(); assert.deepEqual(tiles.data, roofTile().data); assert.equal(tiles.data.length, tiles.w * tiles.h * 4);
const p = pathTile(); for (let y = 0; y < p.h; y++) { assert(p.data[(y * p.w) * 4 + 3] < 40, '길 가장자리는 풀밭으로 사라진다'); assert(p.data[(y * p.w + p.w / 2) * 4 + 3] === 255, '길 가운데는 비치지 않는다'); }
let wet = 0, far = 0; for (let y = 1; y < 32; y += 0.5) { wet += cliffStain(4, y, CLIFF.z - 17).wet; far += cliffStain(14, y, CLIFF.z - 11).wet; } assert(wet > 8 && far === 0, `젖은 자국은 폭포 곁에만 ${wet} ${far}`);
for (const [x, z] of TRAIL) { const s = soilAt(x, z); assert(s >= 0.5 && s <= 1, `길가는 흙 ${s}`); }
console.log('무늬 시험 통과');
