// 🛒 시장 가게의 진열 상품 모형과 공터 좌판 배정. 모두 도형으로 그린 모형이에요 (그림 파일 없음).
// 가게 진열대 하나는 가로 약 3 · 깊이 약 1.1 이고, 손님 쪽이 +z 예요.
import * as THREE from 'three';
import { makeMat } from './gfx.js';

const mat = makeMat;
const mesh = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); return o; };
const box = (w, h, d, c, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat(c), x, y, z);
const ball = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = mesh(new THREE.SphereGeometry(r, 10, 8), mat(c), x, y, z); o.scale.set(sx, sy, sz); return o; };
const tub = (r, h, c, x, y, z) => mesh(new THREE.CylinderGeometry(r, r * 0.9, h, 12), mat(c), x, y, z);
const table = (c = '#9a7448') => box(3, 0.8, 1.1, c, 0, 0.4, 0);
const fish = (c, x, z, ry = 0, s = 1) => { const f = new THREE.Group(); f.add(ball(0.16 * s, c, 0, 0, 0, 1.7, 0.7, 0.55), box(0.14 * s, 0.2 * s, 0.03, c, -0.3 * s, 0, 0), ball(0.025 * s, '#222', 0.2 * s, 0.04 * s, 0.07 * s)); f.position.set(x, 0.92, z); f.rotation.y = ry; return f; };

const BUILD = {
  수산물(g) { g.add(box(2.8, 0.14, 0.95, '#cfe6f2', 0, 0.87, 0)); [['#9fb4c4', -1.0, -0.2], ['#e58a4a', -0.5, 0.2], ['#9fb4c4', 0, -0.2], ['#c9d6df', 0.5, 0.2], ['#e58a4a', 1.0, -0.2], ['#9fb4c4', -0.8, 0.28], ['#c9d6df', 0.9, 0.28]].forEach(([c, x, z], i) => g.add(fish(c, x, z, i % 2 ? 0.3 : -0.2))); g.add(ball(0.2, '#c8554a', 0.1, 0.98, 0.3, 1.3, 0.5, 1)); },
  과일(g) { [['#d9534f', -1], ['#f0902b', 0], ['#e6c93a', 1]].forEach(([c, x]) => { g.add(box(0.8, 0.22, 0.8, '#7a5a3a', x, 0.9, 0)); for (let i = 0; i < 6; i++) g.add(ball(0.16, c, x - 0.25 + (i % 3) * 0.25, 1.12 + (i > 2 ? 0.14 : 0), (i > 2 ? 0.1 : -0.12), 1, 1, 1)); }); g.add(ball(0.3, '#4f9a3a', 1.2, 1.2, 0.35, 1.2, 1, 1)); },
  정육(g) { for (let i = 0; i < 5; i++) g.add(box(0.45, 0.16, 0.3, i % 2 ? '#e7a0a0' : '#c24a4a', -1.0 + i * 0.5, 0.9 + (i % 2) * 0.02, i % 2 ? 0.15 : -0.15)); g.add(box(2.9, 0.06, 0.06, '#8d9299', 0, 1.9, -0.4)); [-0.9, 0, 0.9].forEach((x) => g.add(box(0.28, 0.5, 0.2, '#b83c3c', x, 1.6, -0.4))); },
  떡집(g) { [['#ffffff', -1], ['#f4b6c2', -0.4], ['#a9d18e', 0.2]].forEach(([c, x]) => { g.add(box(0.5, 0.18, 0.5, c, x, 0.92, 0), box(0.46, 0.18, 0.46, c, x, 1.1, 0)); }); g.add(tub(0.4, 0.5, '#8d9299', 1.0, 1.05, 0), tub(0.3, 0.12, '#cfd3d6', 1.0, 1.36, 0)); },
  분식(g) { g.add(tub(0.5, 0.35, '#8d9299', -0.7, 0.98, 0)); for (let i = 0; i < 7; i++) g.add(box(0.35, 0.12, 0.12, '#e8552b', -0.9 + (i % 4) * 0.2, 1.18, -0.15 + (i > 3 ? 0.25 : 0))); [0.4, 0.8, 1.2].forEach((x) => { g.add(box(0.5, 0.05, 0.4, '#fff7e6', x, 0.86, 0.2)); g.add(box(0.06, 0.06, 0.3, '#caa66a', x, 0.95, 0.2)); g.add(ball(0.09, '#c98a4a', x, 0.98, 0.2)); }); },
  건어물(g) { g.add(box(2.9, 0.06, 0.06, '#6e5232', 0, 2.0, -0.35)); for (let i = 0; i < 9; i++) g.add(box(0.12, 0.7 - (i % 3) * 0.1, 0.04, i % 2 ? '#c9a86a' : '#a98a55', -1.2 + i * 0.3, 1.6 - (i % 3) * 0.05, -0.35)); [-0.8, 0.1, 1.0].forEach((x, i) => { g.add(tub(0.34, 0.2, '#b9955a', x, 0.9, 0.1)); g.add(ball(0.3, ['#d8b86a', '#c9a86a', '#8a5a3a'][i], x, 1.02, 0.1, 1, 0.45, 1)); }); },
  옷가게(g) { g.add(box(3, 0.06, 0.06, '#8d9299', 0, 1.9, -0.2)); ['#d9534f', '#3f7fbf', '#e0a83a', '#4f9a6a', '#9a6bd9', '#f4efe2'].forEach((c, i) => g.add(box(0.36, 0.7, 0.08, c, -1.2 + i * 0.48, 1.5, -0.2))); g.add(box(1.0, 0.18, 0.6, '#3f7fbf', -0.8, 0.9, 0.2), box(0.9, 0.18, 0.6, '#e8e2d0', 0.7, 0.9, 0.2)); },
  신발(g) { [0, 1].forEach((t) => ['#222', '#d9534f', '#3f7fbf', '#e8e2d0', '#4f9a6a'].forEach((c, i) => { const s = new THREE.Group(); s.add(box(0.36, 0.1, 0.16, '#f4efe2', 0, 0, 0), box(0.3, 0.1, 0.15, c, -0.02, 0.09, 0)); s.position.set(-1.1 + i * 0.55, 0.9 + t * 0.55, t ? -0.3 : 0.1); g.add(s); })); g.add(box(2.9, 0.05, 0.5, '#6e5232', 0, 1.42, -0.3)); },
  잡화(g) { g.add(box(0.7, 0.5, 0.6, '#b98a5a', -1.0, 1.05, 0), box(0.6, 0.4, 0.5, '#6aa0c8', -0.9, 1.5, 0)); g.add(tub(0.3, 0.5, '#d9534f', 0, 1.05, 0.1), tub(0.25, 0.4, '#e0a83a', 0.6, 1.0, 0.1)); g.add(box(0.7, 0.35, 0.5, '#4f9a6a', 1.2, 1.0, 0), box(0.5, 0.3, 0.4, '#f4efe2', 1.2, 1.32, 0)); },
  튀김(g) { g.add(box(2.2, 0.1, 0.8, '#8d9299', -0.2, 0.9, 0)); for (let i = 0; i < 10; i++) g.add(ball(0.17, i % 3 ? '#d99a2b' : '#b06a24', -1.1 + (i % 5) * 0.4, 1.05 + (i > 4 ? 0.12 : 0), (i > 4 ? 0.1 : -0.15), 1.5, 0.8, 0.9)); g.add(tub(0.4, 0.3, '#3a332c', 1.15, 0.95, 0)); },
  반찬(g) { ['#d9534f', '#4f9a3a', '#e8872b', '#7a4f3a', '#efe8d8', '#c24a4a', '#6aa04a', '#e0a83a'].forEach((c, i) => { const x = -1.15 + (i % 4) * 0.77, z = i > 3 ? -0.2 : 0.22; g.add(tub(0.33, 0.2, '#f4efe2', x, 0.9, z)); g.add(tub(0.29, 0.06, c, x, 1.02, z)); }); },
  채소(g) { [['#8fc46a', -1], ['#e8872b', -0.3], ['#4f9a3a', 0.4], ['#efe8d8', 1.1]].forEach(([c, x], i) => { g.add(box(0.6, 0.26, 0.7, '#7a5a3a', x, 0.93, 0)); for (let j = 0; j < 4; j++) g.add(ball(0.17, c, x - 0.2 + (j % 2) * 0.4, 1.17, -0.2 + (j > 1 ? 0.4 : 0), 1, i === 1 ? 1.5 : 1, 1)); }); },
};
export const SHOP_KINDS = Object.keys(BUILD);

// kind 에 맞는 진열대 (책상 + 상품). 모르는 kind 는 잡화
export function shopProps(kind) {
  const g = new THREE.Group();
  g.add(table());
  (BUILD[kind] || BUILD.잡화)(g);
  return g;
}

// 좌판에 올릴 상품 하나(내놓은 작물·물고기)의 모양. kind 'fish' 는 물고기, 나머지는 색 상자
export function goodsMesh(l, item, cropColor, h) {
  if (item?.kind === 'fish') { const f = fish('#9fb4c4', 0, 0, 0.3, 1.1); f.position.y = 0; return f; }
  return box(0.48, h, 0.44, cropColor[l.id] || '#c9b27c', 0, 0, 0);
}
