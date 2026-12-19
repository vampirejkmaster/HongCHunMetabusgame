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
// 밭 가운데 좌표 (왼쪽 열 → 오른쪽 열, 입구(남쪽)에서 가까운 앞쪽부터 채우도록 남→북 순서)
export const FIELD_SLOTS = Array.from({ length: PLOT_COUNT }, (_, i) => ({
  x: MYFARM.x + (i % 2 ? 1 : -1) * (FIELD.w / 2 + 1.1),
  z: 9 - Math.floor(i / 2) * (FIELD.d + 1.9) - 1.8,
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


  // 🌳 주변 꾸미기: 울타리 밖 나무숲·들꽃·바위, 울타리 안 가장자리 꽃밭·허수아비·장독대·헛간·연못(눈에 보이기만 하고 걷는 데 방해 안 됨)
  let seed = 20261219; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const trunk = mat('#7a5634'), leafA = mat('#4f8f45'), leafB = mat('#3f7a3c'), leafC = mat('#6aa650');
  const put = (geo, m, x, y, z, rot = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = rot; o.castShadow = true; root.add(o); return o; };
  const tree = (x, z, k) => {
    const h = 1.6 + k * 1.4; put(new THREE.CylinderGeometry(0.22, 0.3, h, 6), trunk, x, h / 2, z);
    const m = k > 0.55 ? leafA : leafB;
    put(new THREE.ConeGeometry(1.5 + k, 2.6 + k * 1.6, 7), m, x, h + 1.1, z); put(new THREE.ConeGeometry(1.1 + k * 0.7, 2.1 + k, 7), m, x, h + 2.4 + k * 0.6, z);
  };
  const bush = (x, z, k) => put(new THREE.IcosahedronGeometry(0.6 + k * 0.5, 0), k > 0.5 ? leafC : leafA, x, 0.4, z, rnd() * 6);
  const rock = (x, z, k) => put(new THREE.DodecahedronGeometry(0.5 + k * 0.7, 0), mat('#9a9a94'), x, 0.3, z, rnd() * 6);
  const flower = (x, z) => { const c = ['#f4c542', '#ef7b8a', '#ffffff', '#b58be0'][Math.floor(rnd() * 4)]; put(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 4), leafB, x, 0.2, z); put(new THREE.SphereGeometry(0.13, 6, 5), mat(c), x, 0.45, z); };
  // 울타리 밖: 한 바퀴 둘러 나무·덤불·바위를 흩뿌려요(대문 앞 길은 비워 둠)
  const out = (x, z) => !(z > maxZ - 6 && Math.abs(x - MYFARM.x) < 6);
  for (let i = 0; i < 70; i++) {
    const x = MYFARM.x + (rnd() * 2 - 1) * 38, z = (rnd() * 2 - 1) * 38 - 4;
    if (x > minX - 2.5 && x < maxX + 2.5 && z > minZ - 2.5 && z < maxZ + 2.5) continue;
    if (!out(x, z)) continue;
    const k = rnd(); if (k < 0.55) tree(x, z, rnd()); else if (k < 0.8) bush(x, z, rnd()); else rock(x, z, rnd());
  }
  for (let i = 0; i < 60; i++) { const x = MYFARM.x + (rnd() * 2 - 1) * 30, z = (rnd() * 2 - 1) * 30; if (x > minX - 0.5 && x < maxX + 0.5 && z > minZ - 0.5 && z < maxZ + 0.5) continue; flower(x, z); }
  // 울타리 안 가장자리: 양옆 꽃밭과 덤불, 북쪽 헛간·장독대·허수아비
  for (let i = 0; i < 46; i++) { const side = i % 2 ? 1 : -1, x = MYFARM.x + side * (9.4 + rnd() * 2.8), z = minZ + 1 + rnd() * (maxZ - minZ - 4); if (rnd() < 0.7) flower(x, z); else bush(x, z, rnd() * 0.6); }
  for (let i = 0; i < 10; i++) bush(MYFARM.x + (rnd() * 2 - 1) * 11.5, minZ + 0.9 + rnd() * 0.6, rnd() * 0.5);
  // 헛간
  { const bx = MYFARM.x + 8.5, bz = minZ + 3;
    put(new THREE.BoxGeometry(5, 2.8, 3.6), mat('#b5533c'), bx, 1.4, bz);
    const roof = put(new THREE.CylinderGeometry(0.01, 3.2, 1.6, 4), mat('#6b4a36'), bx, 3.6, bz, Math.PI / 4); roof.scale.set(1, 1, 0.72);
    put(new THREE.BoxGeometry(1.4, 2.0, 0.1), mat('#e9d9b0'), bx, 1.0, bz + 1.85); }
  // 장독대
  for (let i = 0; i < 4; i++) { const jx = MYFARM.x - 9.5 + (i % 2) * 1.1, jz = minZ + 2 + Math.floor(i / 2) * 1.1; put(new THREE.CylinderGeometry(0.4, 0.34, 0.7, 8), mat('#8a5a3c'), jx, 0.35, jz); put(new THREE.CylinderGeometry(0.28, 0.4, 0.14, 8), mat('#6f452c'), jx, 0.77, jz); }
  // 허수아비: 밭 사이 빈 곳이 아니라 오른쪽 가장자리
  { const sx = MYFARM.x + 10.6, sz = 1;
    put(new THREE.CylinderGeometry(0.06, 0.06, 2, 5), wood, sx, 1, sz); put(new THREE.BoxGeometry(1.6, 0.08, 0.08), wood, sx, 1.5, sz);
    put(new THREE.SphereGeometry(0.28, 8, 6), mat('#e8c98a'), sx, 2.1, sz); put(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 10), mat('#c9a455'), sx, 2.35, sz); put(new THREE.CylinderGeometry(0.26, 0.3, 0.3, 8), mat('#c9a455'), sx, 2.5, sz);
    put(new THREE.BoxGeometry(0.9, 0.9, 0.3), mat('#5b7fb5'), sx, 1.2, sz); }
  // 작은 연못
  { const px = MYFARM.x - 10.2, pz = 5;
    const pond = new THREE.Mesh(new THREE.CircleGeometry(2.2, 20), mat('#6fb4d6')); pond.rotation.x = -Math.PI / 2; pond.position.set(px, 0.03, pz); root.add(pond);
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; rock(px + Math.cos(a) * 2.4, pz + Math.sin(a) * 2.4, 0.15); } }
  // 의자 겸 평상 옆 나무 그늘 한 그루씩 (대문 양옆)
  tree(MYFARM.x - 11.2, maxZ - 2.5, 0.5); tree(MYFARM.x + 11.2, maxZ - 2.5, 0.4);

  // 잠긴 자리: 눌러 보면 부동산 안내가 나오도록 눌릴 수 있는 풀밭 판
  const locked = FIELD_SLOTS.map((s, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(FIELD.w, 0.12, FIELD.d), mat('#6f9a4a'));
    m.position.set(s.x, 0.06, s.z); m.receiveShadow = true; m.userData.locked = i;
    root.add(m);
    return m;
  });
  // 📦 헛간 앞 적재: 퇴비는 포대, 멀칭 비닐은 비닐통으로 개수만큼 쌓아요(쓰면 줄어듦). 너무 많으면 화면엔 최대 개수까지만
  const stock = new THREE.Group(); root.add(stock);
  const bagMat = mat('#d8c9a0'), bagTie = mat('#7a5a38'), canMat = mat('#2d2d33'), canLid = mat('#4a4a55');
  const BX = MYFARM.x + 8.5, FRONT = minZ + 3 + 1.8 + 1.6;    // 헛간 문 앞 (문 자리는 비워 둠)
  const MAX_BAGS = 60, MAX_CANS = 36;
  let stockKey = '';
  function setStock(compost, mulch) {
    const key = `${compost}:${mulch}`;
    if (key === stockKey) return;
    stockKey = key;
    for (const o of stock.children) o.geometry?.dispose();
    stock.clear();
    const add = (geo, m, x, y, z, rot = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = rot; o.castShadow = true; stock.add(o); };
    const bag = new THREE.BoxGeometry(0.5, 0.2, 0.34), tie = new THREE.BoxGeometry(0.12, 0.05, 0.36);
    for (let i = 0; i < Math.min(compost, MAX_BAGS); i++) {          // 포대: 가로 3 × 세로 2 칸씩 층층이, 층마다 방향을 엇갈려요
      const layer = Math.floor(i / 6), c = i % 6, col = c % 3, row = Math.floor(c / 3);
      const x = BX - 2.4 + col * 0.52, z = FRONT + row * 0.4, y = 0.11 + layer * 0.21;
      add(bag, bagMat, x, y, z, layer % 2 ? 0.08 : -0.06); add(tie, bagTie, x, y + 0.12, z);
    }
    const can = new THREE.CylinderGeometry(0.22, 0.22, 0.5, 10), lid = new THREE.CylinderGeometry(0.19, 0.19, 0.05, 10);
    for (let i = 0; i < Math.min(mulch, MAX_CANS); i++) {            // 비닐통: 가로 3 × 세로 2 칸씩 위로 쌓아요
      const layer = Math.floor(i / 6), c = i % 6, col = c % 3, row = Math.floor(c / 3);
      const x = BX + 1.3 + col * 0.5, z = FRONT + row * 0.5, y = 0.25 + layer * 0.5;
      add(can, canMat, x, y, z); add(lid, canLid, x, y + 0.27, z);
    }
  }

  scene.add(root);
  return {
    root, ground, locked, setStock,
    setOwned(n) { locked.forEach((m, i) => { m.visible = i >= n; }); },
  };
}
