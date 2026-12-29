// 🚜 내 농장 둘레의 그림: 산, 길, 나무, 울타리와 대문, 헛간, 장독대, 허수아비, 연못. 자리 계산은 farm-scenery-rules.js, 나무와 산은 홍천강 낚시터와 함께 쓴다
import * as THREE from 'three';
import { makeMat, instanced } from './gfx.js';
import { textured, groundUv } from './texture.js';
import { woodTile, tileNoise } from './texture-rules.js';
import { boulder } from './rock.js';
import { crownGeo } from './far.js';
import { flowWater } from './water.js';
import { random } from './tree-rules.js';
import { makeSign } from './signs.js';
import { makeKit, plantTrees } from './fish-river.js';
import { hillsMesh, forest, joined, leaves } from './river-scenery.js';
import { YARD, LAND, POND, BARN, JARS, SCARECROW, RINGS, ringRows, hillAt, roadX, pondR, pondGrid, scenery } from './farm-scenery-rules.js';

const GRASS = '#8dbb62';
const box = (w, h, d, x = 0, y = 0, z = 0, rz = 0) => new THREE.BoxGeometry(w, h, d).rotateZ(rz).translate(x, y, z);
const tube = (a, b, h, n, x = 0, y = 0, z = 0) => new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z);
const tint = (geo, color) => { const c = new THREE.Color(color), n = geo.attributes.position.count; geo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3)); return geo; };
// 가운데 선 [x, y, z] 을 따라 가는 띠
function strip(line, wide) {
  const pos = [], uv = [], idx = []; let len = 0;
  line.forEach(([x, y, z], i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], k = wide / 2 / Math.hypot(b[0] - a[0], b[2] - a[2]), dx = (b[2] - a[2]) * k, dz = -(b[0] - a[0]) * k; if (i) len += Math.hypot(x - line[i - 1][0], z - line[i - 1][2]);
    pos.push(x - dx, y, z - dz, x + dx, y, z + dz); uv.push(0, len / 6, 1, len / 6); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// 헛간: 두 번 꺾인 지붕, 널벽, 엑스자 덧댄 두 짝 문, 다락 창. 한가운데가 (0, 0, 0), 앞은 +z
function barn(wood) {
  const { w, d } = BARN, h = w / 2, line = [[-h, 2.3], [-h * 0.72, 3.65], [0, 4.45], [h * 0.72, 3.65], [h, 2.3]], shape = new THREE.Shape([[-h, 0], ...line, [h, 0]].map(([x, y]) => new THREE.Vector2(x, y))), f = d / 2, g = new THREE.Group();
  const wall = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }).translate(0, 0, -f), uv = wall.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) / 2.4, uv.getX(i) / 1.3);      // 널을 세로로
  const roof = line.slice(1).map(([x, y], i) => { const [px, py] = line[i], len = Math.hypot(x - px, y - py) + 0.3, a = Math.atan2(y - py, x - px); return [box(len, 0.13, d + 0.7, (x + px) / 2 - Math.sin(a) * 0.08, (y + py) / 2 + Math.cos(a) * 0.08, 0, a), i === 0 || i === 3 ? 0.88 : 1]; });
  const cross = (x) => [-1, 1].map((s) => box(1.32, 0.09, 0.05, x, 0.98, f + 0.1, s * 1.1)), door = [-0.62, 0.62].flatMap((x) => [box(1.16, 0.1, 0.05, x, 0.24, f + 0.1), box(1.16, 0.1, 0.05, x, 1.72, f + 0.1), box(0.09, 1.55, 0.05, x - 0.54, 0.98, f + 0.1), box(0.09, 1.55, 0.05, x + 0.54, 0.98, f + 0.1), ...cross(x)]);
  const trim = [...door, box(2.7, 0.13, 0.08, 0, 1.98, f + 0.08), ...[-1, 1].flatMap((s) => [box(0.14, 2.3, 0.14, s * (h - 0.03), 1.15, f), box(0.14, 2.3, 0.14, s * (h - 0.03), 1.15, -f)]), box(0.94, 0.09, 0.08, 0, 2.62, f + 0.05), box(0.94, 0.09, 0.08, 0, 3.42, f + 0.05), box(0.09, 0.85, 0.08, -0.43, 3.02, f + 0.05), box(0.09, 0.85, 0.08, 0.43, 3.02, f + 0.05), box(0.05, 0.75, 0.06, 0, 3.02, f + 0.05)];
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); };
  add(joined([[wall, 1]]), wood('#a94f3b')); add(joined(roof), wood('#6a5a52')); add(joined(trim.map((t) => [t, 1])), makeMat('#eadfc6', { vertexColors: true }));
  add(joined([[tint(box(2.46, 1.7, 0.06, 0, 0.98, f + 0.04), '#8a3f30'), 1], [tint(box(0.84, 0.76, 0.05, 0, 3.02, f + 0.02), '#33241c'), 1], [tint(box(w + 0.2, 0.26, d + 0.2, 0, 0.13, 0), '#8f8c84'), 1]]), makeMat('#ffffff', { vertexColors: true }));
  return g;
}
function scarecrow() {
  const straw = '#d9b667', cloth = '#4f78b3', hand = (s) => [0, 1, 2, 3].map((i) => tint(new THREE.ConeGeometry(0.03, 0.32, 3).rotateZ(-s * (1.57 + (i - 1.5) * 0.28)).translate(s * 0.93, 1.5 + (i - 1.5) * 0.05, 0), straw));
  const parts = [tint(tube(0.05, 0.06, 2, 6, 0, 1, 0), '#7a5634'), tint(box(1.7, 0.07, 0.07, 0, 1.5, 0), '#7a5634'), tint(tube(0.24, 0.36, 0.85, 8, 0, 1.2, 0), cloth), ...[-1, 1].map((s) => tint(new THREE.CylinderGeometry(0.1, 0.15, 0.55, 7).rotateZ(s * 1.57).translate(s * 0.48, 1.5, 0), cloth)), ...hand(1), ...hand(-1), ...[0, 1, 2, 3, 4, 5, 6].map((i) => tint(new THREE.ConeGeometry(0.035, 0.3, 3).rotateX(Math.PI).translate(Math.sin(i * 0.9) * 0.28, 0.68, Math.cos(i * 0.9) * 0.28), straw)),
    tint(box(0.2, 0.2, 0.03, 0.1, 1.12, 0.31), '#e3b04b'), tint(tube(0.17, 0.2, 0.12, 8, 0, 1.66, 0), '#c8493c'), tint(new THREE.SphereGeometry(0.25, 10, 8).translate(0, 1.92, 0), '#ecd6a4'), tint(tube(0.52, 0.55, 0.05, 12, 0, 2.07, 0), '#d0a553'), tint(tube(0.17, 0.27, 0.28, 10, 0, 2.23, 0), '#d0a553'), tint(tube(0.275, 0.28, 0.07, 10, 0, 2.13, 0), '#c8493c'), ...[-1, 1].map((s) => tint(new THREE.SphereGeometry(0.03, 5, 4).translate(s * 0.09, 1.95, 0.23), '#3a2a20')), tint(box(0.13, 0.02, 0.02, 0, 1.83, 0.235), '#3a2a20')];
  return joined(parts.map((p) => [p, 1]));
}
const jar = () => joined([[new THREE.LatheGeometry([[0.001, 0], [0.27, 0], [0.4, 0.28], [0.43, 0.5], [0.36, 0.74], [0.27, 0.82], [0.3, 0.86]].map(([x, y]) => new THREE.Vector2(x, y)), 9), 1], [new THREE.LatheGeometry([[0.34, 0.85], [0.33, 0.91], [0.1, 0.97], [0.09, 1.03], [0.001, 1.04]].map(([x, y]) => new THREE.Vector2(x, y)), 9), 0.8]]);
const PETALS = ['#f6cb45', '#f0808f', '#ffffff', '#b98fe6'];

// g: 담을 곳, detail: 그래픽 품질에 맞춘 세밀함(0 이면 간단한 그림) → { ground: 누르면 걸어가는 땅, live: 연못 물 }
export function buildFarmScenery(g, detail) {
  const at = scenery(), K = detail ? makeKit() : null, wood = (c) => { const m = makeMat(c, { vertexColors: true }); return K ? textured(m, woodTile) : m; };
  const many = (geo, m, list, shadow = true) => g.add(instanced(geo, m, list, shadow)), mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.receiveShadow = true; g.add(o); return o; };
  // 땅: 풀밭에 마른 자리가 얼룩진다. 산은 땅에 이어 솟는다
  const land = groundUv(new THREE.PlaneGeometry(LAND.w, LAND.d, K ? 24 : 1, K ? 28 : 1).rotateX(-Math.PI / 2), 5);
  if (K) { const p = land.attributes.position, col = [], patch = tileNoise(61, 9, 9), grass = new THREE.Color(GRASS), dry = new THREE.Color('#a8a066'), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { c.copy(grass).lerp(dry, 0.75 * Math.max(0, patch(p.getX(i) / 60 + 0.5, p.getZ(i) / 60 + 0.5) - 0.35)); col.push(c.r, c.g, c.b); } land.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); }
  const ground = mesh(land, K?.soil ?? makeMat(GRASS), 0, 0, LAND.z);
  g.add(hillsMesh(ringRows(K ? 128 : 80), RINGS, GRASS, K?.soil, 70)); forest(g, at.hills, K, LAND.z, 8);
  // 길: 밭 사이에서 대문을 지나 산 사이로, 그리고 헛간 앞으로
  const dirt = K?.shore ?? makeMat('#c2ae82', { side: THREE.DoubleSide }), wide = K ? 1 : 0.75, road = [];
  for (let z = -18; z <= 92; z += 2) road.push([z < 15 ? 0 : roadX(z), 0.035 + hillAt(roadX(z), z) + (z > 44 ? 0.12 : 0), z]);
  mesh(strip(road, 3 * wide), dirt); mesh(strip([[0, 0.04, -17.8], [3, 0.04, -17.9], [6, 0.04, -18], [8.6, 0.04, -18.1], [10.4, 0.04, -18.2]], 2.6 * wide), dirt);
  // 나무·덤불·바위·꽃·풀
  if (K) { plantTrees(g, K.bark, K.pines, K.pine, at.trees.filter((t) => !t.round), 0.85, 0.62, 1.5); plantTrees(g, K.bark, K.rounds, K.round, at.trees.filter((t) => t.round), 0.6, 0.6, 0.7); }
  else {
    const pine = at.trees.filter((t) => !t.round), round = at.trees.filter((t) => t.round), top = joined([[new THREE.ConeGeometry(1.7, 2.6, 7).translate(0, 2.5, 0), 0.9], [new THREE.ConeGeometry(1.2, 2.2, 7).translate(0, 4.2, 0), 1.1]]);
    plantTrees(g, makeMat('#7a5634', { vertexColors: true }), [{ wood: joined([[tube(0.18, 0.28, 1.6, 6, 0, 0.8, 0), 1]]), leaf: top }], makeMat('#4c7d52', { vertexColors: true }), pine, 1, 1, 0);
    plantTrees(g, makeMat('#7a5634', { vertexColors: true }), [{ wood: joined([[tube(0.16, 0.26, 2, 6, 0, 1, 0), 1]]), leaf: joined([[new THREE.IcosahedronGeometry(1.5, 0).translate(0, 2.9, 0), 1]]) }], makeMat('#6b9a52', { vertexColors: true }), round, 1, 1, 0);
    for (const m of g.children) m.userData.shared = false;      // 이 나무 모양은 여기서만 쓰니 농장을 다시 그릴 때 함께 치운다
  }
  many(K ? crownGeo(8, 1) : new THREE.IcosahedronGeometry(1, 0), K ? leaves('#8fb868') : makeMat('#6aa650'), at.bushes.flatMap((o) => (K ? [[0, 0, 1], [0.85, 0.4, 0.72]] : [[0, 0, 1]]).map(([dx, dz, q]) => ({ x: o.x + dx * o.k, y: 0.3 * o.k * q, z: o.z + dz * o.k, s: [o.k * q, o.k * q * 0.95, o.k * q] }))), !K);      // 땅에 붙은 덤불이라 그림자는 티가 안 난다
  const stone = (o) => ({ x: o.x, y: o.k * 0.25, z: o.z, s: [o.k, o.k * 0.75, o.k], r: o.r }), rock = K?.rock ?? makeMat('#9a978c');
  const big = at.rocks.filter((o) => o.k > 0.6), small = [...at.rocks.filter((o) => o.k <= 0.6), ...at.shore]; many(K ? boulder(2) : new THREE.DodecahedronGeometry(1, 0), rock, big.map(stone)); many(K ? boulder(1) : new THREE.DodecahedronGeometry(1, 0), rock, small.map(stone));
  PETALS.forEach((c, n) => { const own = at.flowers.filter((o) => o.c === n); many(joined([[tint(tube(0.018, 0.022, 0.36, 3, 0, 0.18, 0), '#5f8f45'), 1], [tint(new THREE.ConeGeometry(0.13, 0.09, 6, 1, true).rotateX(Math.PI).translate(0, 0.39, 0), c), 1], [tint(new THREE.ConeGeometry(0.05, 0.05, 5).translate(0, 0.41, 0), n === 0 ? '#a8691f' : '#f2c033'), 1]]), makeMat('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), own.map((o) => ({ x: o.x, y: 0, z: o.z, s: [o.k, o.k, o.k], r: o.r })), false); });
  if (K) many(joined([[0, 0.1, 0.34], [2.1, 0.28, 0.27], [4.2, 0.24, 0.3]].map(([a, lean, h], i) => [new THREE.ConeGeometry(0.035, h * 1.3, 3, 1, true).translate(0, h * 0.6, 0).rotateX(lean).rotateY(a), 0.85 + i * 0.12])), makeMat('#86ad55', { vertexColors: true }), at.tufts.map((o) => ({ x: o.x, y: 0, z: o.z, s: [o.k, o.k, o.k], r: o.r })), false);
  // 울타리와 대문
  const { x: X, north: N, south: S } = YARD, posts = [], rails = [];
  for (let x = -X; x <= X; x += 2) { posts.push([x, N]); if (Math.abs(x) > 2.1) posts.push([x, S]); }
  for (let z = N + 2; z < S; z += 2) posts.push([-X, z], [X, z]);
  for (const y of [0.48, 0.9]) rails.push([0, y, N, X * 2, 0.06], [-X, y, (N + S) / 2, 0.06, S - N], [X, y, (N + S) / 2, 0.06, S - N], [-(X + 2) / 2, y, S, X - 2, 0.06], [(X + 2) / 2, y, S, X - 2, 0.06]);
  many(joined([[new THREE.CylinderGeometry(0.1, 0.125, 1.2, 6, 1, true).translate(0, 0.6, 0), 1], [new THREE.ConeGeometry(0.1, 0.1, 6, 1, true).translate(0, 1.25, 0), 1.15]]), wood('#9a7650'), posts.map(([x, z], i) => ({ x, y: 0, z, s: [1, 0.95 + 0.1 * (i * 0.37 % 1), 1], r: i })));
  many(joined([[box(1, 0.12, 1), 1]]), wood('#a98459'), rails.map(([x, y, z, w, d]) => ({ x, y, z, s: [w, 1, d] })));
  const gate = mesh(joined([...[-2, 2].map((x) => [tube(0.15, 0.19, 3, 8, x, 1.5, 0), 1]), [new THREE.CylinderGeometry(0.12, 0.12, 5, 8).rotateZ(Math.PI / 2).translate(0, 2.95, 0), 1.1], ...[-1.4, 1.4].map((x) => [box(0.05, 0.3, 0.05, x, 2.72, 0), 0.7])]), wood('#8a6a48'), 0, 0, S); gate.castShadow = true;
  const sign = makeSign('나의 농장', { w: 3.2, h: 0.62, bg: '#6b4a30', edge: '#e9d9b0' }); sign.position.set(0, 2.32, S); g.add(sign);
  // 헛간, 장독대, 허수아비
  const shed = barn(wood); shed.position.set(BARN.x, 0, BARN.z); g.add(shed);
  many(jar(), makeMat('#7a4a30', { vertexColors: true, flatShading: false, roughness: 0.45 }), [[-0.75, -0.45, 1.15], [0.2, -0.5, 1.25], [1.05, -0.4, 1], [-0.95, 0.4, 0.8], [-0.2, 0.42, 0.72], [0.5, 0.4, 0.62], [1.1, 0.42, 0.7]].map(([x, z, k], i) => ({ x: JARS.x + x, y: 0.2, z: JARS.z + z, s: [k, k, k], r: i })));
  many(joined([[box(1, 0.2, 1, 0, 0.1, 0), 1]]), rock, [[-0.75, -0.42, 1.02, 0.86], [0.28, -0.42, 0.98, 0.86], [1.15, -0.42, 0.72, 0.86], [-0.85, 0.46, 0.8, 0.84], [-0.02, 0.46, 0.8, 0.84], [0.97, 0.46, 1.1, 0.84]].map(([x, z, w, d]) => ({ x: JARS.x + x, y: 0, z: JARS.z + z, s: [w, 1, d] })));
  const crow = mesh(scarecrow(), makeMat('#ffffff', { vertexColors: true }), SCARECROW.x, 0, SCARECROW.z); crow.castShadow = true; crow.rotation.y = -0.5;
  // 연못: 물가의 돌, 물풀, 연잎과 연꽃
  const rim = Array.from({ length: 33 }, (_, i) => { const a = i / 32 * Math.PI * 2, r = pondR(a); return [POND.x + Math.sin(a) * r, 0.03, POND.z + Math.cos(a) * r]; }); mesh(strip(rim, 1.1 * wide), dirt);
  let live = null; const water = pondGrid();
  if (K) { live = flowWater({ grid: water, y: 0.06, speed: 0.5, shallow: '#7fc0b4', deep: '#3c8a96', rand: random(53) }); g.add(live.mesh); }
  else { const geo = new THREE.BufferGeometry(), pos = []; for (let i = 0; i < water.pos.length; i += 2) pos.push(water.pos[i], 0, water.pos[i + 1]); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(water.index); geo.computeVertexNormals(); mesh(geo, makeMat('#6fb4d6', { roughness: 0.25 }), 0, 0.06, 0); }
  many(new THREE.CircleGeometry(1, 9, 0.3, 5.7).rotateX(-Math.PI / 2), makeMat('#5f9a4c', { side: THREE.DoubleSide }), at.pads.map((o) => ({ x: o.x, y: 0.09, z: o.z, s: [o.k, 1, o.k], r: o.r })), false);
  many(joined([0, 1, 2, 3, 4, 5].map((i) => [new THREE.ConeGeometry(0.05, 0.2, 4).translate(0, 0.1, 0).rotateX(0.6).rotateY(i * 1.05), 0.9 + 0.05 * (i % 3)])), makeMat('#f3a9bd', { vertexColors: true }), at.pads.filter((o) => o.bloom).map((o) => ({ x: o.x, y: 0.1, z: o.z, s: [1, 1, 1], r: o.r })), false);
  many(new THREE.ConeGeometry(0.03, 1, 3), makeMat('#9ab05e'), at.reeds.flatMap((o) => [0, 1, 2].map((n) => ({ x: o.x + 0.14 * Math.sin(o.r + n * 2.1), y: o.h * (0.42 - n * 0.03), z: o.z + 0.14 * Math.cos(o.r + n * 2.1), s: [1, o.h * (1 - n * 0.14), 1], r: o.r + n }))), false);
  return { ground, live };
}
