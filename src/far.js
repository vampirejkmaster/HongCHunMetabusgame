// ⛰️ 9경에서 멀리 보이거나 내려다보이는 숲과 산줄기의 그림. 모양 계산은 far-rules.js
// 해와 상관없이 정해진 빛깔로 보이는 재질(MeshBasicMaterial)에 쓰므로, 밝은 쪽과 그늘을 꼭짓점 색으로 미리 칠해 둔다
import * as THREE from 'three';
import { rangeRows, crownPush } from './far-rules.js';
import { tileTexture } from './texture.js';
import { GAIN, canopyTile } from './texture-rules.js';

const LIGHT = new THREE.Vector3(-0.62, 0.62, 0.48).normalize(), n = new THREE.Vector3(), c = new THREE.Color(), haze = new THREE.Color();
// 잎이 모인 무늬를 입힌 재질의 값
export const leafy = (o = {}) => ({ map: tileTexture(canopyTile), vertexColors: true, ...o, color: new THREE.Color(o.color ?? '#ffffff').multiplyScalar(GAIN) });
const grid = (rows) => {      // 점들의 줄 → 꼭짓점을 나눠 쓰는 그물
  const pos = rows.flatMap((r) => r.flatMap((p) => p.slice(0, 3))), idx = [], w = rows[0].length, g = new THREE.BufferGeometry();
  for (let j = 1; j < rows.length; j++) for (let i = 1; i < w; i++) { const a = (j - 1) * w + i - 1, b = j * w + i - 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
// 산줄기 한 겹. color: 빛깔, mist: 밑동에 낀 옅은 빛깔, shade: 골짜기의 진하기(멀수록 옅게)
export function farRange({ color, mist = color, shade = 1, tile = 9, ...o }) {
  const rows = rangeRows(o), g = grid(rows), N = g.attributes.normal, col = [], uv = [];
  const w = rows[0].length, turns = Math.round(6.2832 * o.d / tile);
  rows.flat().forEach(([x, y, z, t], i) => {
    n.fromBufferAttribute(N, i); const out = Math.hypot(x, z) || 1; if (n.x * x + n.z * z > 0) n.negate();      // 보는 사람 쪽 면
    const side = (n.x * z - n.z * x) / out, k = 1 + shade * (0.62 * side + 0.3 * (n.y - 0.6) + 0.12 * (t - 0.5));      // 산등성이의 한쪽은 밝고 다른 쪽은 그늘
    c.set(color).multiplyScalar(k).lerp(haze.set(mist), 0.5 * (1 - t) ** 1.5); col.push(c.r, c.g, c.b); uv.push(i % w / (w - 1) * turns, y / tile * 1.4);
  });
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}
// 내려다본 땅. rows: [x, y, z, 빛깔] 의 줄
export function farLand(rows, tile = 5) {
  const g = grid(rows), N = g.attributes.normal, col = [], uv = [];
  rows.flat().forEach(([x, , z, q], i) => { n.fromBufferAttribute(N, i); if (n.y < 0) n.negate(); c.set(q).multiplyScalar(0.62 + 0.6 * Math.max(0, n.dot(LIGHT))); col.push(c.r, c.g, c.b); uv.push(x / tile, z / tile); });
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}
// 위에서 본 나무 한 그루: 몽글몽글한 잎 덩이. 위는 밝고 아래는 어둡다. detail: 1 성긴, 2 촘촘한. 돌려 놓으면 빛의 쪽이 어긋나므로 r 없이 쓴다
export function crownGeo(seed, detail) {
  const src = new THREE.IcosahedronGeometry(1, detail), p = src.attributes.position, pos = [], col = [], uv = [], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    if (Math.max(p.getY(i), p.getY(i + 1), p.getY(i + 2)) < -0.2) continue;      // 보이지 않는 아래쪽
    for (let k = 0; k < 3; k++) {
      v.fromBufferAttribute(p, i + k).normalize(); const r = crownPush(v.x, v.y, v.z, seed), l = (0.42 + 0.34 * Math.max(0, v.y) + 0.42 * Math.max(0, v.dot(LIGHT))) * (0.35 + 0.7 * r);
      pos.push(v.x * r, v.y * r, v.z * r); col.push(l * 1.04, l, l * 0.94); uv.push(v.x * 0.4 + v.y * 0.2 + seed * 0.17, v.z * 0.4 - v.y * 0.35);
    }
  }
  src.dispose(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}
