// 화촌면 구성포리 장면(새 지역). 두촌면 땅·홍천읍·철정리와 멀리(x=3400) 떨어진 별도 마당에 지어 둔다.
// 원칙: 건물은 다 세우지 않고 이름 있는 중요한 곳(HW_LANDMARKS)만 세운다. 도로·하천은 실제 모양(구운 자료)을 입힌다.
// 땅은 평지(화촌면 높낮이는 아직 없음). 다른 면을 더할 때도 같은 틀: 땅 + 도로·하천 + 명소 몇 곳.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { HW_LANDMARKS } from './hwachon-data.js';
import { HW_ROADS, HW_RIVERS } from './hwachon-roads-data.js';
import { buildRoadsOverlay } from './roads.js';

export const HW = { cx: 3400, cz: 0 };
export const HW_BOUNDS = { minX: HW.cx - 66, maxX: HW.cx + 66, minZ: HW.cz - 66, maxZ: HW.cz + 66 };
export const HW_SPAWN = { x: HW.cx - 24, z: HW.cz + 6 };   // 구성포보건진료소 바로 남쪽 길가

const ICON = (use) => (use.includes('교육') ? '🏫' : use.includes('근린생활') ? '⚕️' : use.includes('종교') ? '⛪' : use.includes('운동') ? '🏟️' : '🏠');
const COLOR = (use) => (use.includes('교육') ? '#e9c98a' : use.includes('근린생활') ? '#f1e6d0' : use.includes('종교') ? '#d8cbb0' : '#e0b07a');

export function createHwachon(scene) {
  const root = new THREE.Group();
  root.position.set(HW.cx, 0, HW.cz);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), makeMat('#9fb37a'));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);
  const overlay = buildRoadsOverlay(scene, () => 0, { roads: HW_ROADS, rivers: HW_RIVERS });
  scene.remove(overlay); root.add(overlay);

  const labelsEl = document.getElementById('labels');
  const tags = [];
  const addTag = (text, x, y, z) => {
    const el = document.createElement('div');
    el.className = 'tag sign';
    el.textContent = text;
    labelsEl.appendChild(el);
    tags.push({ el, pos: new THREE.Vector3(HW.cx + x, y, HW.cz + z) });
  };

  // 건물 모양은 실제 윤곽, 높이는 용도에 맞춰 대략(1칸=10m라 실제보다 약 3배 키움)
  HW_LANDMARKS.forEach((b) => {
    const pts = [];
    let cx = 0, cz = 0;
    for (let k = 0; k < b.p.length; k += 2) { pts.push(new THREE.Vector2(b.p[k] / 10, -b.p[k + 1] / 10)); cx += b.p[k] / 10; cz += b.p[k + 1] / 10; }
    cx /= b.p.length / 2; cz /= b.p.length / 2;
    const h = b.use.includes('교육') ? 2.4 : 1.8;
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: h, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, makeMat(COLOR(b.use)));
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    addTag(`${ICON(b.use)} ${b.name}`, cx, h + 1.6, cz);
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
  return { root, ground, updateLabels };
}
