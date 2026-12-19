// 🏛️ 홍천군청 실내(별도 맵 x=2900): 사무실 책상 6개. 6곳 중 3곳(① 민원 ② 5일장 좌판 신청 ③ 주소지 이전)만 직원이 앉아 있고 나머지 3곳은 "직원 채용 중"이에요.
// ③ 주소지 이전 창구(입주 신청)는 gunchung-ui.js 의 'move' 화면이에요.
// 군청 현관에 다가가면 저절로 들어오고(main.js 자리 감지), 아래쪽 출입문 앞으로 걸어가면 저절로 나가요. 모두 코드로 그린 모형이고 직원은 가상 인물이에요.
import * as THREE from 'three';
import { makeMat } from './gfx.js';

export const GC = { x: 2900, z: 0 };
export const GC_BOUNDS = { minX: GC.x - 11, maxX: GC.x + 11, minZ: 1.5, maxZ: 16.4 };
export const GC_SPAWN = { x: GC.x, z: 13.2 };
export const GC_DOOR = { x: GC.x, z: 15.7 };                       // 여기까지 걸어가면 밖으로 나가요
// 책상 6곳 (앞줄 3, 뒷줄 3). open: 직원이 있는 창구
export const DESKS = [
  { id: 'civil', open: true, x: -7, z: 4.6, label: '📮 ① 민원', staff: { shirt: '#2f3a52', hair: '#2a2420' } },
  { id: 'stall', open: true, x: 0, z: 4.6, label: '🪧 ② 5일장 좌판 신청', staff: { shirt: '#3b3f4a', hair: '#4a2f22', longHair: true } },
  { id: 'move', open: true, x: 7, z: 4.6, label: '🏠 ③ 주소지 이전', staff: { shirt: '#3a5a48', hair: '#2a2420' } },
  { id: 'd4', open: false, x: -7, z: 9.6, label: '💼 ④ 직원 채용 중' },
  { id: 'd5', open: false, x: 0, z: 9.6, label: '💼 ⑤ 직원 채용 중' },
  { id: 'd6', open: false, x: 7, z: 9.6, label: '💼 ⑥ 직원 채용 중' },
].map((d) => ({ ...d, wx: GC.x + d.x, wz: GC.z + d.z, front: { x: GC.x + d.x, z: GC.z + d.z + 2.3 } }));

const mat = (c, o = {}) => makeMat(c, { roughness: 1, metalness: 0, ...o });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };

function buildDesk(open) {
  const g = new THREE.Group();
  g.add(box(3.4, 0.95, 1.4, mat('#a67c4e'), 0, 0.475, 0));                     // 책상(앞쪽 +z가 민원인 쪽)
  g.add(box(3.5, 0.06, 1.5, mat('#e8dfc9'), 0, 0.98, 0));
  g.add(box(0.7, 0.45, 0.06, mat('#33383f'), -0.9, 1.25, -0.2));              // 모니터
  g.add(box(0.1, 0.25, 0.1, mat('#33383f'), -0.9, 1.1, -0.2));
  g.add(box(0.5, 0.04, 0.35, mat('#f4f4f0'), 0.8, 1.02, 0.1));                // 서류
  g.add(box(0.7, 0.5, 0.7, mat('#4a5568'), 0, 0.3, -1.3));                    // 의자(책상 안쪽)
  g.add(box(0.7, 0.6, 0.1, mat('#4a5568'), 0, 0.85, -1.62));
  if (!open) g.add(box(1.2, 0.5, 0.06, mat('#e0a83a'), 0.5, 1.28, 0.55));     // "채용 중" 팻말(글자는 화면 이름표)
  return g;
}

export function createGunchung(scene, createCharacter) {
  const root = new THREE.Group(); root.position.set(GC.x, 0, GC.z);
  const labelsEl = document.getElementById('labels'), tags = [];
  const tag = (text, pos, cls = 'tag sign') => { const el = document.createElement('div'); el.className = cls; el.textContent = text; el.style.display = 'none'; labelsEl.appendChild(el); const t = { el, pos, text }; tags.push(t); return t; };
  const flat = (w, d, color, y, x = 0, z = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color)); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; root.add(m); return m; };
  const ground = flat(120, 100, '#8a8f93', 0);
  flat(24, 17, '#cdbf9f', 0.02, 0, 8.4);                                       // 실내 바닥
  flat(6, 14, '#8f3d3d', 0.03, 0, 8.6);                                        // 가운데 붉은 카펫
  // 벽: 안쪽(북), 양옆. 앞쪽(남)은 카메라가 보는 쪽이라 문틀만 세운다
  root.add(box(24.6, 5, 0.4, mat('#efe9da'), 0, 2.5, 0.8));
  for (const sx of [-1, 1]) root.add(box(0.4, 5, 17, mat('#e6dfce'), sx * 12.2, 2.5, 8.6));
  for (const sx of [-8, -2.5, 2.5, 8]) root.add(box(2.6, 1.8, 0.1, mat('#a9cbe0'), sx, 3, 1.05));   // 창문
  root.add(box(26, 0.3, 0.5, mat('#b9b5aa'), 0, 0.15, 0.7));
  const frame = mat('#6e5232');
  root.add(box(0.4, 4, 0.4, frame, -2, 2, 16.6), box(0.4, 4, 0.4, frame, 2, 2, 16.6), box(4.4, 0.4, 0.4, frame, 0, 4.1, 16.6));
  tag('🚪 나가는 문', new THREE.Vector3(0, 4.8, 16.6)).always = true;
  tag('🏛️ 홍천군청 민원실', new THREE.Vector3(0, 5.4, 1.4)).always = true;
  // 책상과 직원
  const staff = [];
  for (const d of DESKS) {
    const g = buildDesk(d.open); g.position.set(d.x, 0, d.z); root.add(g);
    tag(d.label, new THREE.Vector3(d.x, 2.6, d.z - 0.4)).always = true;
    if (d.open) {
      const ch = createCharacter({ hat: false, suit: true, ...d.staff });
      ch.root.position.set(d.x, 0, d.z - 1.35); ch.root.rotation.y = 0; root.add(ch.root); staff.push(ch);
    }
  }
  scene.add(root);
  root.traverse((m) => { if (m.isMesh && m !== ground) m.castShadow = true; });
  const v = new THREE.Vector3();
  function updateLabels(camera, show, near) {
    for (const t of tags) {
      const p = v.set(GC.x + t.pos.x, t.pos.y, GC.z + t.pos.z);
      const wanted = show && Math.hypot(p.x - near.x, p.z - near.z) < 22;
      if (t.el.textContent !== t.text) t.el.textContent = t.text;
      p.project(camera);
      const vis = wanted && p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1;
      t.el.style.display = vis ? '' : 'none';
      if (vis) t.el.style.transform = `translate(-50%, -100%) translate(${(p.x * 0.5 + 0.5) * window.innerWidth}px, ${(-p.y * 0.5 + 0.5) * window.innerHeight}px)`;
    }
  }
  const update = (dt) => { for (const c of staff) c.update(dt, 0); };
  return { ground, update, updateLabels };
}
