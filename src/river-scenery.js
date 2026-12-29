// ⛰️ 홍천강 낚시터 둘레의 그림: 산, 산굽이로 돌아 나가는 강, 바위벼랑, 덤불, 자갈밭, 갈대. 자리 계산은 river-scenery-rules.js
import * as THREE from 'three';
import { makeMat, instanced } from './gfx.js';
import { textured } from './texture.js';
import { canopyTile } from './texture-rules.js';
import { boulder } from './rock.js';
import { crownGeo } from './far.js';
import { noise } from './rock-rules.js';
import { REACH } from './fish-river-rules.js';
import { SCENE, RINGS, ringRows, scenery } from './river-scenery-rules.js';

// 땅과 이어지는 산. soil: 땅과 같은 재질(높은 품질), 없으면 간단한 색
function hillsMesh(id, soil) {
  const rows = ringRows(id, soil ? 200 : 120), w = rows[0].length, pos = [], col = [], uv = [], idx = [], turns = 150, grass = new THREE.Color(REACH[id].grass), wood = new THREE.Color('#4f7a4a'), top = new THREE.Color('#5f8a58'), c = new THREE.Color(), geo = new THREE.BufferGeometry();
  rows.forEach((row, j) => row.forEach(([x, y, z], i) => {
    pos.push(x, y, z); uv.push(i / (w - 1) * turns, (RINGS[j] + 0.9 * y) / 5); c.copy(grass).lerp(wood, Math.min(1, y / 7)).lerp(top, Math.min(1, Math.max(0, y - 12) / 20)).multiplyScalar(y > 0.5 ? 0.82 + 0.36 * noise(x * 0.12 + 50, y * 0.12, z * 0.12 + 50) : 1); col.push(c.r, c.g, c.b);
    if (j && i) { const a = (j - 1) * w + i - 1, b = j * w + i - 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }));
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  return new THREE.Mesh(geo, soil ?? makeMat('#ffffff', { vertexColors: true }));
}
// g: 담을 곳, K: 높은 품질의 재질(없으면 '낮음'), plant·woods: fish-river.js 의 나무 심기(카메라를 가리면 숨는다)
export function buildScenery(g, id, K, plant) {
  if (!SCENE[id]) return;
  const at = scenery(id), far = (geo, mat, list) => { if (list.length) g.add(instanced(geo, mat, list, false)); };
  g.add(hillsMesh(id, K?.soil));
  const pines = at.hills.filter((t) => t.pine), rounds = at.hills.filter((t) => !t.pine);
  far(new THREE.ConeGeometry(1, 1, 6), makeMat('#41704a'), pines.flatMap((t) => [[1.9, 3.4, 2.4], [1.25, 2.9, 4.4]].map(([r, h, y]) => ({ x: t.x, y: t.y + (y - 0.9) * t.k, z: t.z, s: [r * t.k, h * t.k, r * t.k], r: t.r }))));
  const leaves = (c) => textured(makeMat(c, { vertexColors: true }), canopyTile);      // 잎이 모인 무늬
  far(K ? crownGeo(3, 1) : new THREE.IcosahedronGeometry(1, 0), K ? leaves('#7fae60') : makeMat('#6b9a52'), rounds.map((t) => ({ x: t.x, y: t.y + 1.7 * t.k, z: t.z, s: [2.1 * t.k, 2.3 * t.k, 2.1 * t.k] })));
  if (!K) return;
  far(boulder(3), K.rock, at.crags.map((o) => ({ x: o.x, y: o.s[1] * 0.3, z: o.z, s: o.s, r: o.r })));
  far(crownGeo(8, 2), leaves('#8fb868'), at.bushes.flatMap((o) => [[0, 0, 1], [0.9, 0.35, 0.72], [-0.6, 0.75, 0.6]].map(([dx, dz, q]) => ({ x: o.x + dx * o.k, y: 0.3 * o.k * q, z: o.z + dz * o.k, s: [o.k * q, o.k * q * 0.95, o.k * q] }))));      // 크고 작은 세 덩이가 한 무더기
  far(new THREE.DodecahedronGeometry(1, 0), makeMat('#aaa598'), at.pebbles.map((o) => ({ x: o.x, y: 0.05 + o.k * 0.2, z: o.z, s: [o.k * 1.3, o.k * 0.65, o.k], r: o.r })));
  far(new THREE.ConeGeometry(0.035, 1, 3), makeMat('#b3b96c'), at.reeds.flatMap((o) => [0, 1, 2].map((n) => ({ x: o.x + 0.2 * Math.sin(o.r + n * 2.1), y: o.h * (0.42 - n * 0.03), z: o.z + 0.2 * Math.cos(o.r + n * 2.1), s: [1, o.h * (1 - n * 0.12), 1], r: o.r + n }))));
  plant(K.pines, K.pine, at.south.filter((t) => !t.round), 0.85, 0.62, 1.5); plant(K.rounds, K.round, at.south.filter((t) => t.round), 0.6, 0.6, 0.7);
}
