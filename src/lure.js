// 🪝 루어의 3D 모양: 미노우(은빛 작은 물고기)와 그럽웜(머리가 둥근 연둣빛 벌레). 앞은 +x. 게임 화면(fishing.js)과 물속 창(underwater.js)이 함께 쓴다
import * as THREE from 'three';

export function makeLures() {
  const bit = (geo, color, x, sx, sy, sz) => { const b = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.4 })); b.position.x = x; b.scale.set(sx, sy, sz); return b; };
  const ball = new THREE.SphereGeometry(1, 10, 8), fin = new THREE.ConeGeometry(1, 1, 4).rotateZ(-Math.PI / 2), lures = { minnow: new THREE.Group(), jighead: new THREE.Group() };
  lures.minnow.add(bit(ball, '#dfe6ea', 0, 0.3, 0.09, 0.08), bit(ball, '#d9453a', 0.2, 0.12, 0.085, 0.075), bit(fin, '#8fa3ad', -0.34, 0.16, 0.12, 0.03));
  lures.jighead.add(bit(ball, '#3c4046', 0.2, 0.1, 0.1, 0.1), bit(ball, '#a8c84a', 0, 0.22, 0.07, 0.07), bit(fin, '#c6e06a', -0.3, 0.26, 0.05, 0.1));
  return lures;
}
