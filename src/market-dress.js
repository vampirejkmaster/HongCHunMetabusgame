// 🎪 장터 꾸미기: 5일장·홍천 시장에 9경과 같은 결을 입힌다(다져진 땅, 보도블록, 나뭇결, 늘어진 천막, 농산물 더미, 둘레 나무). 계산은 market-dress-rules.js
// 품질 '보통'·'높음'으로 처음 들어갈 때 한 번만 만든다. '낮음'이면 상자로 된 간단한 모습으로 되돌린다
import * as THREE from 'three';
import { makeMat, instanced, currentQuality } from './gfx.js';
import { textured, groundUv } from './texture.js';
import { groundTile, plasterTile, woodTile, roofTile, paveTile } from './texture-rules.js';
import { rockNormal } from './rock.js';
import { fractalTree } from './tree.js';
import { SEEDS } from './tree-rules.js';
import { LAND, grassAt, around, awning, heap, cropShape } from './market-dress-rules.js';

const WOODS = ['9a7448', '6e5232', '7a5a3a'], WALLS = ['d8c9a3', 'd9d2c4', 'e8e2d0'], mats = new Map();
const once = (key, make) => { if (!mats.has(key)) mats.set(key, make()); return mats.get(key); };
const fineOf = (hex) => (WOODS.includes(hex) ? once(hex, () => textured(makeMat('#' + hex), woodTile)) : WALLS.includes(hex) ? once(hex, () => textured(makeMat('#' + hex), plasterTile)) : null);
const cloth = () => once('cloth', () => makeMat('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: 1 }));
const ball = () => once('ball', () => new THREE.SphereGeometry(1, 7, 5));

// 상자에 담긴 농산물 더미들을 한 번에: list 는 { id, n(개수), x, y, z }
export function heaps(list, color) {
  const g = new THREE.Group(), by = new Map();
  list.forEach((o, k) => { const s = cropShape(o.id); if (!by.has(o.id)) by.set(o.id, []); for (const [x, y, z, r] of heap(o.n, k)) by.get(o.id).push({ x: o.x + x, y: o.y + y, z: o.z + z, s, r }); });
  for (const [id, spots] of by) g.add(instanced(ball(), once('crop ' + id, () => makeMat(color[id] ?? '#c9b27c', { flatShading: false })), spots));
  return g;
}
export function awningMesh(shape, color, light = '#f7f3ea') {
  const a = awning(shape), geo = new THREE.BufferGeometry(), cs = [new THREE.Color(color), new THREE.Color(light)];
  geo.setAttribute('position', new THREE.Float32BufferAttribute(a.pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(a.tone.flatMap((t) => cs[t].toArray()), 3)); geo.setIndex(a.index); geo.computeVertexNormals();
  return new THREE.Mesh(geo, cloth());
}
// 보도블록 바닥
export const paved = (color, w, d, z, y = 0.02) => { const geo = groundUv(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), 1.8), m = new THREE.Mesh(geo, once('pave ' + color, () => textured(makeMat(color, { roughness: 1 }), paveTile))); m.position.set(0, y, z); return m; };
// 기와 처마: 길이 len, 앞(+z)으로 내려온다
export function tiledEave(len, deep, drop) {
  const slope = Math.hypot(deep, drop), geo = new THREE.PlaneGeometry(len, slope), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len / 0.6, uv.getY(i) * slope / 0.45);
  const m = new THREE.Mesh(geo, once('roof', () => textured(makeMat('#59616b', { side: THREE.DoubleSide }), roofTile))); m.rotation.x = Math.atan2(drop, deep) - Math.PI / 2; return m;
}

// id: LAND 의 장터, plain: '낮음'에서만 보일 것들, build(g): 그 장터에만 있는 꾸밈을 더한다 → 들어갈 때마다 부르는 함수
export function createDress(root, id, plain, build) {
  let fine = null, on = false;
  // 상자 모형의 나무와 벽에 결을 입히거나 되돌린다
  const paint = (obj) => obj.traverse((m) => {
    if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || !m.material.color) return;
    if (!on) { if (m.userData.plainMat) m.material = m.userData.plainMat; return; }
    const f = m.userData.plainMat ? null : fineOf(m.material.color.getHexString()); if (f) m.userData.plainMat = m.material; if (m.userData.plainMat) m.material = fineOf(m.userData.plainMat.color.getHexString());
  });
  function make() {
    const g = new THREE.Group(), L = LAND[id], [w, d] = L.size, land = groundUv(new THREE.PlaneGeometry(w, d, 106, 100).rotateX(-Math.PI / 2), 5), p = land.attributes.position, col = [], a = new THREE.Color(L.inside), b = new THREE.Color(L.outside), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { c.copy(a).lerp(b, grassAt(id, p.getX(i), p.getZ(i))); col.push(c.r, c.g, c.b); }
    land.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.add(new THREE.Mesh(land, textured(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), groundTile)));
    build(g); g.traverse((m) => { if (m.isMesh) { m.castShadow = m.geometry !== land; m.receiveShadow = true; } });
    const { trees, tufts } = around(id), bark = makeMat('#6b503a', { normalMap: rockNormal(), vertexColors: true }), leafy = (color) => makeMat(color, { vertexColors: true, side: THREE.DoubleSide });
    const plant = (kind, seeds, leaf, list, wide, high, sink) => seeds.forEach((seed, i) => { const own = list.filter((_, n) => n % seeds.length === i).map((t) => ({ x: t.x, y: -sink * t.k, z: t.z, s: [t.k * wide, t.k * high, t.k * wide], r: t.r })), m = fractalTree(kind, seed, 2); g.add(instanced(m.wood, bark, own, false), instanced(m.leaf, leaf, own, false)); });
    plant('pine', SEEDS.pine, leafy('#3f6b45'), trees.filter((t) => !t.round), 0.85, 0.62, 1.5); plant('round', SEEDS.round.slice(0, 2), leafy('#6f9a45'), trees.filter((t) => t.round), 0.6, 0.6, 0.7);
    g.add(instanced(new THREE.ConeGeometry(0.03, 1, 3), makeMat('#8aa552'), tufts.flatMap((o) => [0, 1, 2, 3].map((n) => ({ x: o.x + 0.1 * Math.sin(o.r + n * 1.6), y: o.h * 0.45, z: o.z + 0.1 * Math.cos(o.r + n * 1.6), s: [1, o.h * (1 - n * 0.12), 1], r: o.r + n }))), false));
    return g;
  }
  return {
    get on() { return on; }, paint,
    enter() {
      const want = currentQuality() !== 'low'; if (want === on) return; on = want;
      if (on && !fine) root.add(fine = make());
      if (fine) fine.visible = on;
      for (const m of plain) m.visible = !on;
      paint(root);
    },
  };
}
