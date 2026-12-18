// 🚜 내 개인 농장: 두촌면 지도와 떨어진 별도 맵(x=2600). 밭 10자리(2열×5행) 중 산 밭만 일하고, 나머지는 🔒 잠긴 풀밭이에요.
// 이 파일은 땅·울타리·잠긴 자리 그림과 자리 좌표만 맡고, 밭 모양은 farm.js, 밭 수·값은 farm-rules.js 가 정해요.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { FIELD } from './lots.js';
import { PLOT_COUNT } from './farm-rules.js';

export const MYFARM = { x: 2600, z: 0 };
export const MF_BOUNDS = { minX: MYFARM.x - 13, maxX: MYFARM.x + 13, minZ: -24, maxZ: 15 };
export const MF_SPAWN = { x: MYFARM.x, z: 11 };
export const MF_EXIT = { x: MYFARM.x, z: 13.5 };           // 두촌면으로 나가는 대문 자리
// 밭 가운데 좌표 (왼쪽 열 → 오른쪽 열, 위에서 아래로가 아니라 가까운 쪽부터 채우도록 북→남 순서)
export const FIELD_SLOTS = Array.from({ length: PLOT_COUNT }, (_, i) => ({
  x: MYFARM.x + (i % 2 ? 1 : -1) * (FIELD.w / 2 + 1.1),
  z: -20 + Math.floor(i / 2) * (FIELD.d + 1.9) + 1.8,
}));

const mat = makeMat;
export function createMyFarm(scene) {
  const root = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat('#8dbb62'));
  ground.rotation.x = -Math.PI / 2; ground.position.set(MYFARM.x, 0, 0); ground.receiveShadow = true;
  root.add(ground);
  const wood = mat('#8a6a42');
  const post = (x, z) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.1, 0.22), wood); p.position.set(x, 0.55, z); p.castShadow = true; root.add(p); };
  const rail = (x, z, w, d) => { const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), wood); r.position.set(x, 0.8, z); root.add(r); };
  const { minX, maxX, minZ, maxZ } = MF_BOUNDS;
  for (let x = minX; x <= maxX; x += 2) { post(x, minZ); if (Math.abs(x - MYFARM.x) > 2.1) post(x, maxZ); }
  for (let z = minZ; z <= maxZ; z += 2) { post(minX, z); post(maxX, z); }
  rail(MYFARM.x, minZ, maxX - minX, 0.08); rail(minX, 0, 0.08, maxZ - minZ); rail(maxX, 0, 0.08, maxZ - minZ);
  rail(MYFARM.x - 7.5, maxZ, 11, 0.08); rail(MYFARM.x + 7.5, maxZ, 11, 0.08);
  // 대문 기둥과 푯말
  for (const dx of [-2, 2]) { const g = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.2, 0.3), wood); g.position.set(MYFARM.x + dx, 1.1, maxZ); g.castShadow = true; root.add(g); }
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.6, 0.12), mat('#e9d9b0')); sign.position.set(MYFARM.x, 2.2, maxZ); root.add(sign);

  // 잠긴 자리: 눌러 보면 부동산 안내가 나오도록 눌릴 수 있는 풀밭 판
  const locked = FIELD_SLOTS.map((s, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(FIELD.w, 0.12, FIELD.d), mat('#6f9a4a'));
    m.position.set(s.x, 0.06, s.z); m.receiveShadow = true; m.userData.locked = i;
    root.add(m);
    return m;
  });
  scene.add(root);
  return {
    root, ground, locked,
    setOwned(n) { locked.forEach((m, i) => { m.visible = i >= n; }); },
  };
}
