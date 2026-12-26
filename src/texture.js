// 🎨 코드로 그린 무늬를 재질에 입힌다. 무늬 계산은 texture-rules.js (그림 파일을 쓰지 않는다)
import * as THREE from 'three';
import { GAIN } from './texture-rules.js';

export function tileTexture({ w, h, data }) {
  const t = new THREE.DataTexture(data, w, h); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// 재질에 무늬를 곱한다. 바탕색은 그대로 두고 밝기만 되돌린다
export function textured(mat, tile) { mat.map = tileTexture(tile); mat.color.multiplyScalar(GAIN); return mat; }
// 위에서 비춘 무늬 자리 (땅). size: 무늬 한 장의 크기(m)
export function groundUv(geo, size) { const p = geo.attributes.position, uv = []; for (let i = 0; i < p.count; i++) uv.push(p.getX(i) / size, p.getZ(i) / size); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return geo; }
// 꼭짓점마다 색을 다시 칠한다. paint(color, x, y, z) 가 color 를 바꾼다
export function repaint(geo, paint) {
  const p = geo.attributes.position, c = geo.attributes.color, color = new THREE.Color();
  for (let i = 0; i < p.count; i++) { color.fromBufferAttribute(c, i); paint(color, p.getX(i), p.getY(i), p.getZ(i)); c.setXYZ(i, color.r, color.g, color.b); }
  return geo;
}
