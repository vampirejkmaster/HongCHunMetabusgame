// 화촌면 구성포리 장면(새 지역). 두촌면 땅·홍천읍·철정리와 멀리(x=3400) 떨어진 별도 마당에 지어 둔다.
// 실제 지도 자료는 쓰지 않는다: 평평한 땅 + 길 한 줄 + 명소를 일렬로 세운다(간판이 정면에서 보이게).
// 다른 면을 더할 때도 같은 틀: 아래 SPOTS 목록에 이름·아이콘·색만 더하면 된다.
import * as THREE from 'three';
import { makeMat } from './gfx.js';

export const HW = { cx: 3400, cz: 0 };
export const HW_BOUNDS = { minX: HW.cx - 40, maxX: HW.cx + 40, minZ: HW.cz - 20, maxZ: HW.cz + 24 };
export const HW_SPAWN = { x: HW.cx, z: HW.cz + 14 };   // 길 앞에서 건물 줄을 정면으로 본다 (카메라는 남쪽에서 북쪽을 봄)

// 왼쪽부터 차례로. h 는 건물 높이
const SPOTS = [
  { icon: '🏫', name: '화성분교', color: '#e9c98a', h: 3 },
  { icon: '⚕️', name: '구성포보건진료소', color: '#f1e6d0', h: 2.2 },
  { icon: '⚕️', name: '보건진료소', color: '#f1e6d0', h: 2.2 },
];
const GAP = 15, ROW_Z = -8, W = 10, D = 8, ROAD_Z = 2;

export function createHwachon(scene) {
  const root = new THREE.Group();
  root.position.set(HW.cx, 0, HW.cz);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 100), makeMat('#9fb37a'));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(160, 5), makeMat('#8a8d92'));   // 길 한 줄
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.03, ROAD_Z);
  root.add(road);

  const labelsEl = document.getElementById('labels');
  const tags = [];
  SPOTS.forEach((s, i) => {
    const x = (i - (SPOTS.length - 1) / 2) * GAP;
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, s.h, D), makeMat(s.color));
    body.position.set(x, s.h / 2, ROW_Z);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 1, 0.6, D + 1), makeMat('#a5543f'));
    roof.position.set(x, s.h + 0.3, ROW_Z);
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 0.2), makeMat('#7a5230'));
    door.position.set(x, 0.9, ROW_Z + D / 2 + 0.1);
    for (const m of [body, roof, door]) { m.castShadow = m.receiveShadow = true; root.add(m); }
    const el = document.createElement('div');
    el.className = 'tag sign';
    el.textContent = `${s.icon} ${s.name}`;
    labelsEl.appendChild(el);
    tags.push({ el, pos: new THREE.Vector3(HW.cx + x, s.h + 2, HW.cz + ROW_Z + D / 2) });
  });

  scene.add(root);

  const v = new THREE.Vector3();
  function updateLabels(camera, show) {
    for (const t of tags) {
      v.copy(t.pos).project(camera);
      const vis = show && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      t.el.style.display = vis ? '' : 'none';
      if (vis) t.el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
    }
  }
  return { root, ground, updateLabels, SPOTS };
}
