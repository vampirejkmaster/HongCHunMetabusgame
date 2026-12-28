// 🍢 꽁꽁축제 맛거리 시장: 얼음판 오른쪽 40%. 먹거리(FOODS) 하나가 가게 하나이고, 가게 앞 테이블에 앉아 두촌치킨처럼 주문해 먹는다.
// 가게·음식은 겨울 축제 먹거리 일반을 본뜬 가상의 모형이에요. 자리는 solids.js 의 FEST_STALLS·FEST_TABLES.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/jsm/utils/BufferGeometryUtils.js';
import { makeMat } from './gfx.js';
import { makeSign } from './signs.js';
import { FOODS } from './fish-gear.js';
import { buildTable, buildPlate, buildMug, createDining } from './chicken.js';
import { FEST_SIGN, FEST_SPLIT, FEST_STALLS, FEST_TABLES } from './solids.js';

const mat = makeMat;
const mesh = (geo, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(geo, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
const box = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
const COLORS = ['#d9534f', '#e08a3c', '#3f8f6b', '#c9973a', '#8a5fa8', '#c2453a', '#d9a520'];

// 줄무늬 천막 좌판. counter: 판매대 깊이, front: 판매대 가운데의 앞뒤 자리
export function buildStall(color, counter = 1.6, front = 0) {
  const g = new THREE.Group();
  g.add(box(4, 0.9, counter, mat('#9a7448'), 0, 0.45, front), box(4.1, 0.06, counter + 0.1, mat('#f4efe2'), 0, 0.93, front));
  for (const sx of [-2, 2]) g.add(box(0.1, 2.9, 0.1, mat('#6e5232'), sx, 1.45, -0.8), box(0.1, 2.4, 0.1, mat('#6e5232'), sx, 1.2, 0.9));
  for (let i = 0; i < 8; i++) { const s = box(0.52, 0.07, 2.4, mat(i % 2 ? '#f7f3ea' : color), -1.82 + i * 0.52, 2.65, 0.05); s.rotation.x = 0.2; g.add(s); }
  g.add(box(4.1, 1.6, 0.06, mat(color), 0, 1.8, -0.88));
  for (const sx of [-2, 2]) g.add(box(0.1, 1.5, 0.1, mat('#6e5232'), sx, 3.5, -0.8));   // 간판 받침대
  return g;
}

// 똑같은 모형 여러 개를 부품마다 한 번에 그린다(휴대폰이 덜 힘들게)
function many(template, places) {
  const out = new THREE.Group(), m4 = new THREE.Matrix4();
  for (const b of template.children) {
    b.updateMatrix();
    const im = new THREE.InstancedMesh(b.geometry, b.material, places.length);
    places.forEach(([x, z], i) => im.setMatrixAt(i, m4.makeTranslation(x, 0, z).multiply(b.matrix)));
    im.castShadow = im.receiveShadow = true; out.add(im);
  }
  return out;
}

// 움직이지 않는 모형을 색까지 담아 한 덩어리로 합친다(그림이 있거나 비치는 것은 그대로 둔다)
function bake(g) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(), geos = [], out = new THREE.Group(), keep = [];
  g.traverseVisible((m) => {
    if (!m.isMesh) return;
    if (m.material.map || m.material.transparent) { keep.push(m); return; }
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(), n = geo.attributes.position.count, { r, g: gr, b } = m.material.color;
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    geo.applyMatrix4(m.matrixWorld.clone().premultiply(inv));
    geo.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => [r, gr, b][i % 3]), 3)); geos.push(geo);
  });
  for (const m of keep) { const at = m.matrixWorld.clone().premultiply(inv); out.add(m); at.decompose(m.position, m.quaternion, m.scale); }
  out.add(mesh(mergeGeometries(geos), mat('#ffffff', { vertexColors: true })));
  out.position.copy(g.position); geos.forEach((x) => x.dispose());
  return out;
}

const ball = (sx, sy, sz, color, y) => { const m = mesh(new THREE.SphereGeometry(0.1, 8, 6), mat(color), 0, y, 0); m.scale.set(sx, sy, sz); return m; };
const slab = (w, h, d, color, y) => box(w, h, d, mat(color), 0, y, 0);
// 손에 들고 먹는 한 조각: 원점이 쥐는 자리, 위쪽이 음식. [음식, 막대(꼬치·젓가락) 색]
const BITE = {
  troutgrill: () => [ball(0.75, 1.7, 0.4, '#c07a3a', 0.24), '#d9b98a'],
  troutsashimi: () => [slab(0.12, 0.2, 0.04, '#f08a62', 0.24), '#8a5a34'],
  eomuk: () => [slab(0.14, 0.26, 0.06, '#dcae6c', 0.24), '#d9b98a'],
  hotteok: () => { const m = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 14), mat('#c98a3a'), 0, 0.12, 0); m.rotation.x = Math.PI / 2; return [m, null]; },
  bungeoppang: () => [ball(1, 1.5, 0.55, '#c8893c', 0.13), null],
  ramyeon: () => [ball(0.6, 1.3, 0.6, '#f2cf6a', 0.24), '#8a5a34'],
};
export const DRINKS = ['yuja'];
export function buildBite(id) {
  const g = new THREE.Group(), [food, stick] = BITE[id]();
  food.name = 'meat'; g.add(food);
  if (stick) g.add(box(0.025, 0.36, 0.025, mat(stick), 0, 0.08, 0));
  if (id === 'troutgrill' || id === 'bungeoppang') { const tail = box(0.13, 0.05, 0.03, mat(id === 'troutgrill' ? '#9a5f2a' : '#b0752e'), 0, -1, 0); tail.position.y = -0.1; food.add(tail); }   // 꼬리
  return g;
}
export function buildDish(id) {
  const g = buildPlate(id, buildBite, false), whole = id === 'hotteok' || id === 'bungeoppang';
  if (id !== 'ramyeon') {      // 접시에 눕혀 놓는다: 꼬치는 나란히, 호떡과 붕어빵은 두 줄로
    g.userData.legs.forEach((l, i) => { l.rotation.set(Math.PI / 2, 0, 0); l.scale.setScalar(whole ? 0.85 : 1); l.position.set(...(whole ? [i % 2 ? 0.13 : -0.13, 0.09, i < 2 ? -0.25 : 0.03] : [-0.18 + i * 0.12, 0.1, -0.18])); });
    return g;
  }
  g.add(mesh(new THREE.CylinderGeometry(0.27, 0.19, 0.26, 16), mat('#d2342c'), 0, 0.15, 0), mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 16), mat('#d98a3a'), 0, 0.28, 0));      // 컵과 국물
  g.userData.legs.forEach((l) => { l.position.y = 0.3; l.scale.setScalar(0.7); });
  return g;
}
const buildCup = () => buildMug('#f0b02c', '#ffe08a');

export function createFestMarket(root, player, createCharacter, gear) {
  const g = new THREE.Group(); root.add(g);
  // 시장 바닥: 눈을 다져 깔개를 깐 색. 낚시하는 얼음과 한눈에 갈린다
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(32 - FEST_SPLIT, 44), mat('#e6d3b0')); floor.rotation.x = -Math.PI / 2; floor.position.set((32 + FEST_SPLIT) / 2, 0.012, 4); floor.receiveShadow = true; g.add(floor);
  g.add(many(buildTable(), FEST_TABLES.map((t) => [t.x, t.z])));
  const stalls = FOODS.map((f, i) => {
    const s = buildStall(COLORS[i], 0.8, 0.4); s.position.set(FEST_STALLS[i][0], 0, FEST_STALLS[i][1]);
    const sign = makeSign(f.name, { w: 4, h: 1.2, bg: COLORS[i] }); sign.position.set(0, 4, -0.6); s.add(sign);
    for (const dx of [-1.2, 0, 1.2]) { const d = DRINKS.includes(f.id) ? buildCup() : buildDish(f.id); d.position.set(dx, DRINKS.includes(f.id) ? 1.15 : 0.96, 0.45); d.scale.setScalar(1.4); s.add(d); }      // 판매대에 놓인 음식
    const seller = createCharacter({ shirt: COLORS[(i + 3) % COLORS.length], hat: false, hair: i % 2 ? '#4a4038' : '#2b2b2b', padded: true });
    seller.root.position.set(i % 2 ? 0.6 : -0.6, 0, -0.4); s.add(seller.root); seller.update(0.016, 0);
    const shop = bake(s); g.add(shop); return shop;
  });
  // 먹거리 매점이 있던 자리의 큰 간판
  const [sx, sz] = FEST_SIGN, sign = new THREE.Group(); sign.position.set(sx, 0, sz); g.add(sign);
  const board = makeSign('꽁꽁축제 맛거리 매장', { w: 9, h: 2.2, bg: '#c2453a' }); board.position.y = 4.6; sign.add(board);
  for (const x of [-4, 4]) sign.add(box(0.3, 5.6, 0.3, mat('#6e5232'), x, 2.8, -0.25));

  const sets = FEST_TABLES.map((t) => { const o = new THREE.Group(); o.position.set(t.x, 0, t.z); g.add(o); return o; });      // 접시를 올려 둘 자리
  const dining = createDining(sets, player, { facing: 0, plate: buildDish, piece: buildBite, mug: buildCup, drinks: DRINKS, cheers: '호로록~ 몸이 사르르 녹아요!' });
  const shopOf = (i) => { const f = FOODS[FEST_TABLES[i].stall]; return { title: `${f.emoji} ${f.name} 가게`, menu: [f], eaten: gear.eaten, order: gear.eat }; };
  return Object.assign(dining, { shopOf, stalls });
}
