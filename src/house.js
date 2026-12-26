// 🏠 규칙으로 짓는 건물: house-rules.js 의 설계를 재료마다 한 덩어리 모형으로 만든다. 새 건물은 설계(spec)와 색만 바꿔 쓴다
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { houseFaces } from './house-rules.js';
import { textured } from './texture.js';
import { woodTile, plasterTile, roofTile } from './texture-rules.js';

// colors: 재료 이름마다 색. 재질은 여러 채가 나눠 쓰므로 한 번만 만든다
export function houseMats(colors) {
  const tile = { wall: plasterTile, stone: plasterTile, wood: woodTile, door: woodTile, frame: woodTile, roof: roofTile };
  return Object.fromEntries(Object.entries(colors).map(([k, c]) => [k, tile[k] ? textured(makeMat(c), tile[k]()) : makeMat(c)]));
}
export function houseModel(spec, mats) {
  const g = new THREE.Group();
  for (const [name, faces] of Object.entries(houseFaces(spec))) {
    const pos = [], uv = []; for (const f of faces) for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...f.p[i]); uv.push(...f.uv[i]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, mats[name]));
  }
  return g;
}
