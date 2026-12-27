// 🌳 9경의 프랙탈 나무: 가지와 잎의 모양을 만든다. 갈라지는 규칙은 tree-rules.js. 한 그루를 만들어 여러 자리에 나눠 쓴다(InstancedMesh)
import * as THREE from 'three';
import { broadleaf, conifer, random } from './tree-rules.js';

const toGeometry = (pos, col, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };
// 가지: 갈수록 가늘어지는 각진 기둥. 굵은 줄기만 면이 많다
function wood(branches) {
  const pos = [], col = [], uv = [], up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), v = new THREE.Vector3();
  for (const { a, b, ra, rb, level } of branches) {
    const n = level < 1 ? 7 : level < 2 ? 5 : 3, A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B); q.setFromUnitVectors(up, B.clone().sub(A).normalize());
    const at = (o, r, i) => { v.set(Math.cos(i / n * 6.2832) * r, 0, -Math.sin(i / n * 6.2832) * r).applyQuaternion(q).add(o); return [v.x, v.y, v.z]; }, flare = level ? 1 : 1.35;
    for (let i = 0; i < n; i++) {
      const p = [at(A, ra * flare, i), at(A, ra * flare, i + 1), at(B, rb, i), at(B, rb, i + 1)], t = [[i, 0], [i + 1, 0], [i, len], [i + 1, len]];
      for (const k of [0, 1, 2, 2, 1, 3]) { pos.push(...p[k]); uv.push(t[k][0] * 0.55, t[k][1] * 0.16); const c = 1 + 0.12 * level; col.push(c, c, c); }
    }
  }
  return toGeometry(pos, col, uv);
}
// 잎 뭉치(활엽수): 찌그러진 각진 덩어리. 아래쪽은 그늘져 어둡다. flat: 위아래로 눌린 정도, wide: 옆으로 퍼진 정도
function clumps(leaves, rand, flat = 0.72, wide = 1) {
  const pos = [], col = [], uv = [], ball = new THREE.IcosahedronGeometry(1, 0).attributes.position, bumps = new Map();
  for (const { p, s } of leaves) {
    bumps.clear(); const tone = 0.9 + rand() * 0.22, turn = rand() * 6.283, c = Math.cos(turn), d = Math.sin(turn);
    for (let i = 0; i < ball.count; i++) {
      const [x, y, z] = [ball.getX(i), ball.getY(i), ball.getZ(i)], key = [x, y, z].map((o) => o.toFixed(3)).join(); if (!bumps.has(key)) bumps.set(key, 0.78 + rand() * 0.44); const r = s * bumps.get(key), light = tone * (0.86 + 0.2 * y);
      pos.push(p[0] + (x * c + z * d) * r * wide, p[1] + y * r * flat, p[2] + (z * c - x * d) * r * wide); col.push(light, light, light); uv.push(0, 0);
    }
  }
  return toGeometry(pos, col, uv);
}
// 바늘잎(침엽수): 가지 하나가 축 둘레의 작은 잎 가지로 갈라지고, 그 잎 가지도 큰 것과 같은 모양이다. 끝으로 갈수록 짧고 밝다
function sprays(leaves, detail, rand) {
  const pos = [], col = [], uv = [], up = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3(), pairs = detail > 2 ? 3 : 1;
  const blade = (o, dir, len, wide, light) => {      // 가운데가 솟은 마름모꼴 잎 가지
    S.crossVectors(dir, up); if (S.lengthSq() < 1e-4) S.set(1, 0, 0); S.normalize(); N.crossVectors(S, dir).normalize();
    const tip = o.clone().addScaledVector(dir, len), mid = o.clone().addScaledVector(dir, len * 0.4), ridge = mid.clone().addScaledVector(N, wide * 0.42), l = mid.clone().addScaledVector(S, -wide).addScaledVector(N, -wide * 0.25), r = mid.clone().addScaledVector(S, wide).addScaledVector(N, -wide * 0.25);
    for (const [t, k] of [[[o, ridge, l], 0.86], [[l, ridge, tip], 1.02], [[o, r, ridge], 0.92], [[ridge, r, tip], 1.08]]) for (const e of t) { pos.push(e.x, e.y, e.z); const c = light * k * (e === tip ? 1.12 : 1); col.push(c, c, c); uv.push(0, 0); }
  };
  for (const { p, d, s } of leaves) {
    D.set(...d); const O = new THREE.Vector3(...p), light = 0.86 + rand() * 0.2, side = new THREE.Vector3().crossVectors(D, up); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); const main = D.clone();
    blade(O, main, s, s * (pairs > 1 ? 0.2 : 0.36), light);
    if (pairs > 1) for (let i = 0; i < pairs; i++) for (const q of [-1, 1]) { const f = 0.22 + 0.24 * i, dir = main.clone().multiplyScalar(0.72).addScaledVector(side, q * 0.72).normalize(); blade(O.clone().addScaledVector(main, s * f), dir, s * 0.52 * (1.05 - f), s * 0.13 * (1.15 - f * 0.6), light * (0.94 + 0.1 * i)); }
  }
  return toGeometry(pos, col, uv);
}
// → { wood, leaf } 모양 둘. kind: pine 침엽수, round 활엽수, cloud 납작한 솔잎 구름이 얹힌 소나무. levels: 3 이면 가까이서 볼 나무, 2 면 멀리 있는 나무
export function fractalTree(kind, seed, levels) {
  const t = (kind === 'pine' ? conifer : broadleaf)(seed, levels), rand = random(seed + 77);
  return { wood: wood(t.branches), leaf: kind === 'pine' ? sprays(t.leaves, levels, rand) : kind === 'cloud' ? clumps(t.leaves, rand, 0.36, 1.2) : clumps(t.leaves, rand) };
}
