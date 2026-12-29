// 🚜 내 개인 농장: 두촌면 지도와 떨어진 별도 맵(x=2600). 밭 10자리(2열×5행) 중 산 밭만 일하고, 나머지는 🔒 잠긴 풀밭이에요.
// 이 파일은 잠긴 자리 그림과 자리 좌표만 맡고, 둘레 그림은 farm-scenery.js, 밭 모양은 farm.js, 밭 수·값은 farm-rules.js 가 정해요.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { FIELD } from './lots.js';
import { PLOT_COUNT } from './farm-rules.js';
import { waterAmount } from './water.js';
import { makeKit, hideTrees } from './fish-river.js';
import { buildFarmScenery } from './farm-scenery.js';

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
  // 둘레는 농장에 처음 들어갈 때 그린다. 품질을 바꾸고 다시 들어오면 새로 그린다
  let content = null, view = null, drawn = null, clock = 0;
  function show(detail = waterAmount()) {
    if (drawn === detail > 0) return;
    if (content) { const keep = new Set(Object.values(makeKit())); root.remove(content); content.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (!o.material) return; if (!o.userData.shared) o.geometry.dispose(); if (!keep.has(o.material)) { o.material.map?.dispose(); o.material.dispose(); } }); }
    drawn = detail > 0; content = new THREE.Group(); content.position.x = MYFARM.x; root.add(content); view = buildFarmScenery(content, detail);
  }
  // 매 장면: 연못 물결, 카메라와 사람 사이의 나무 숨기기
  function update(dt, cam, who) {
    if (!content) return; view.live?.update(clock = (clock + dt) % 3600);
    hideTrees(content.children, { x: cam.x - MYFARM.x, y: cam.y, z: cam.z }, { x: who.x - MYFARM.x, y: who.y, z: who.z });
  }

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
  const BX = MYFARM.x + 8.5, FRONT = MF_BOUNDS.minZ + 3 + 1.8 + 1.6;    // 헛간 문 앞 (문 자리는 비워 둠)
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
    root, locked, setStock, show, update,
    get ground() { return view?.ground; },
    setOwned(n) { locked.forEach((m, i) => { m.visible = i >= n; }); },
  };
}
