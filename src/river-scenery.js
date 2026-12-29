// ⛰️ 홍천강 낚시터 둘레의 그림: 산, 산굽이로 돌아 나가는 강, 바위벼랑, 덤불, 자갈밭, 갈대. 자리 계산은 river-scenery-rules.js
import * as THREE from 'three';
import { makeMat, instanced } from './gfx.js';
import { textured } from './texture.js';
import { canopyTile } from './texture-rules.js';
import { boulder } from './rock.js';
import { crownGeo } from './far.js';
import { noise } from './rock-rules.js';
import { random } from './tree-rules.js';
import { REACH } from './fish-river-rules.js';
import { SCENE, RINGS, ringRows, scenery } from './river-scenery-rules.js';

// 땅과 이어지는 산. soil: 땅과 같은 재질(높은 품질), 없으면 간단한 색
export function hillsMesh(rows, rings, green, soil, turns = 150) {
  const w = rows[0].length, pos = [], col = [], uv = [], idx = [], grass = new THREE.Color(green), wood = new THREE.Color('#4f7a4a'), top = new THREE.Color('#5f8a58'), c = new THREE.Color(), geo = new THREE.BufferGeometry();
  rows.forEach((row, j) => row.forEach(([x, y, z], i) => {
    pos.push(x, y, z); uv.push(i / (w - 1) * turns, (rings[j] + 0.9 * y) / 5); c.copy(grass).lerp(wood, Math.min(1, y / 7)).lerp(top, Math.min(1, Math.max(0, y - 12) / 20)).multiplyScalar(y > 0.5 ? 0.82 + 0.36 * noise(x * 0.12 + 50, y * 0.12, z * 0.12 + 50) : 1); col.push(c.r, c.g, c.b);
    if (j && i) { const a = (j - 1) * w + i - 1, b = j * w + i - 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }));
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  return new THREE.Mesh(geo, soil ?? makeMat('#ffffff', { vertexColors: true }));
}
// 둥근 잎 덩이가 각져 보이지 않게 부드러운 빛을 준다
export const soft = (geo) => { const p = geo.attributes.position, n = []; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i).normalize(); n.push(v.x, v.y, v.z); } geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return geo; };
// 여러 모양을 한 벌로. parts: [모양, 밝기]
export function joined(parts) {
  const out = { position: [], normal: [], uv: [], color: [] };
  for (const [src, light] of parts) { const s = src.index ? src.toNonIndexed() : src, n = s.attributes.position.count; for (const k of ['position', 'normal', 'uv']) out[k].push(...s.attributes[k].array); for (let i = 0; i < n; i++) out.color.push(...(s.attributes.color ? [0, 1, 2].map((q) => s.attributes.color.array[i * 3 + q] * light) : [light, light, light])); }
  const geo = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(out)) geo.setAttribute(k, new THREE.Float32BufferAttribute(v, k === 'uv' ? 2 : 3)); return geo;
}
const trunk = (r, h) => joined([[new THREE.CylinderGeometry(r * 0.6, r, h, 7).translate(0, h / 2, 0), 1]]);
// 산의 소나무: 위로 갈수록 좁고 밝은 단. tiers: [반지름, 높이, 가운데 높이]
const pineGeo = (tiers) => joined(tiers.map(([r, h, y], i) => [new THREE.ConeGeometry(r, h, 6).rotateY(i * 1.3).translate(0, y, 0), 0.72 + 0.42 * i / (tiers.length - 1)]));
// 버드나무: 둥근 머리에서 가는 가지가 치렁치렁 늘어진다
function willowTree() {
  const rand = random(41), lobes = [[0, 5.3, 0, 1.5]], strands = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + rand() * 0.5; lobes.push([Math.sin(a) * 1.35, 4.5 + rand() * 0.5, Math.cos(a) * 1.35, 1.05 + rand() * 0.3]); }
  // 가지는 잎 덩이 속에서 시작해 바깥일수록 길게 늘어진다
  for (let i = 0; i < 120; i++) { const a = rand() * Math.PI * 2, d = 0.9 + 1.5 * Math.sqrt(rand()), h = 1.5 + d * 0.6 + rand() * 0.9, top = 5.5 - d * 0.42; strands.push([new THREE.ConeGeometry(0.17, h, 4, 1, true).rotateX(Math.PI).rotateY(rand() * 3).translate(Math.sin(a) * d, top - h / 2, Math.cos(a) * d), 0.62 + rand() * 0.45]); }
  return { wood: trunk(0.42, 4.6), leaf: joined([...lobes.map(([x, y, z, r], i) => [soft(crownGeo(i + 2, 1)).scale(r, r * 0.85, r).translate(x, y, z), 0.9 + rand() * 0.2]), ...strands]) };
}
// 미루나무: 위로 길쭉하다
const poplarTree = () => ({ wood: trunk(0.3, 3), leaf: joined([[soft(crownGeo(9, 2)).scale(1.15, 3.6, 1.15).translate(0, 5.4, 0), 1], [soft(crownGeo(2, 1)).scale(0.9, 2, 0.9).translate(0.35, 3.6, 0.2), 0.88]]) });
export const leaves = (c, flat = true) => textured(makeMat(c, { vertexColors: true, flatShading: flat }), canopyTile);      // 잎이 모인 무늬
// 산의 나무. cz: 가운데 z, parts: 몇 방향으로 나눠 담는지(짝수)
export function forest(g, hills, K, cz = 6, parts = 4) {
  const far = (geo, mat, list) => { if (list.length) g.add(instanced(geo, mat, list, false)); };
  // 산의 나무는 네 방향으로 나눠 담는다: 등 뒤의 것은 그리지 않는다
  const ring = (geo, mat, list) => { for (let q = 0; q < parts; q++) far(geo, mat, list.filter((o) => Math.floor((Math.atan2(o.x, o.z - cz) / Math.PI + 1) * parts / 2) % parts === q)); };
  const pines = hills.filter((t) => t.pine), rounds = hills.filter((t) => !t.pine);
  ring(pineGeo(K ? [[1.75, 2.3, 0.9], [1.4, 2.1, 2.3], [1.02, 1.9, 3.6], [0.62, 1.7, 4.8]] : [[1.75, 3.2, 1.2], [1.15, 3, 3.6]]), makeMat('#4c7d52', { vertexColors: true }), pines.map((t) => ({ x: t.x, y: t.y, z: t.z, s: [t.k, t.k, t.k], r: t.r })));
  const lump = (t, n) => { const q = n ? 0.72 : 1, a = t.r; return { x: t.x + n * 1.5 * t.k * Math.sin(a), y: t.y + (0.9 - n * 0.3) * t.k, z: t.z + n * 1.5 * t.k * Math.cos(a), s: [2 * q * t.k, 2.2 * q * t.k, 2 * q * t.k] }; };
  ring(K ? soft(crownGeo(3, 1)) : new THREE.IcosahedronGeometry(1, 0), K ? leaves('#7fae60', false) : makeMat('#6b9a52'), rounds.flatMap((t) => (K ? [lump(t, 0), lump(t, 1)] : [lump(t, 0)])));
}
// g: 담을 곳, K: 높은 품질의 재질(없으면 '낮음'), plant·woods: fish-river.js 의 나무 심기(카메라를 가리면 숨는다)
export function buildScenery(g, id, K, plant) {
  if (!SCENE[id]) return;
  const at = scenery(id), S = SCENE[id], far = (geo, mat, list) => { if (list.length) g.add(instanced(geo, mat, list, false)); };
  g.add(hillsMesh(ringRows(id, K?.soil ? 200 : 120), RINGS, REACH[id].grass, K?.soil)); forest(g, at.hills, K);
  if (!K) return;
  far(boulder(3), K.rock, at.crags.map((o) => ({ x: o.x, y: o.s[1] * 0.3, z: o.z, s: o.s, r: o.r })));
  far(crownGeo(8, 1), leaves('#8fb868'), at.bushes.flatMap((o) => [[0, 0, 1], [0.9, 0.35, 0.72], [-0.6, 0.75, 0.6]].map(([dx, dz, q]) => ({ x: o.x + dx * o.k, y: 0.3 * o.k * q, z: o.z + dz * o.k, s: [o.k * q, o.k * q * 0.95, o.k * q] }))));      // 크고 작은 세 덩이가 한 무더기
  far(new THREE.IcosahedronGeometry(1, 0), makeMat('#aaa598'), at.pebbles.map((o) => ({ x: o.x, y: 0.05 + o.k * 0.2, z: o.z, s: [o.k * 1.3, o.k * 0.65, o.k], r: o.r })));
  far(new THREE.ConeGeometry(0.035, 1, 3), makeMat('#b3b96c'), at.reeds.flatMap((o) => [0, 1, 2].map((n) => ({ x: o.x + 0.2 * Math.sin(o.r + n * 2.1), y: o.h * (0.42 - n * 0.03), z: o.z + 0.2 * Math.cos(o.r + n * 2.1), s: [1, o.h * (1 - n * 0.12), 1], r: o.r + n }))));
  if (S.plumes) far(new THREE.SphereGeometry(1, 4, 3).scale(0.05, 0.27, 0.05).rotateX(0.25), makeMat('#efe6cf', { emissive: '#5d5644' }), at.reeds.map((o) => ({ x: o.x + 0.2 * Math.sin(o.r), y: o.h * 0.95, z: o.z + 0.2 * Math.cos(o.r), s: [1, 1, 1], r: o.r })));      // 물억새 이삭
  if (at.willows.length) plant([willowTree()], leaves('#9dbb5c', false), at.willows, 1, 1, 0.1);
  if (at.poplars.length) plant([poplarTree()], leaves('#86ad58', false), at.poplars, 1, 1, 0.1);
  if (at.mossy.length) { const moss = K.rock.clone(); moss.color.set('#7f9068'); const m = instanced(boulder(3), moss, at.mossy.map((o) => ({ x: o.x, y: 0.35 * o.k, z: o.z, s: [o.k * 1.1, o.k * 0.95, o.k], r: o.r }))); g.add(m); }
  plant(K.pines, K.pine, at.south.filter((t) => !t.round), 0.85, 0.62, 1.5); plant(K.rounds, K.round, at.south.filter((t) => t.round), 0.6, 0.6, 0.7);
}
