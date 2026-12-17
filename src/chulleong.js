// 두촌면 철정리 장면(새 지역). 두촌면 땅·홍천읍과 멀리(x=800) 떨어진 별도 마당에 지어 둔다.
// 아직 '어느 건물이 어떤 가게인지' 정해지지 않아서, 가게로 쓸 만한 건물(후보)만 번호를 붙여 세워 두었다.
// 사용자가 번호로 철정상회·에덴슈퍼·철정터미널·뚜레한우를 고르면 그 건물만 이름표와 모양을 바꾼다.
// 땅은 평지로 두었다(철정리 높낮이와 도로·하천 데이터는 아직 없음).
import * as THREE from 'three';
import { CANDIDATES } from './chulleong-data.js';

export const CL = { cx: 800, cz: 0 };
export const CL_BOUNDS = { minX: CL.cx - 66, maxX: CL.cx + 66, minZ: CL.cz - 66, maxZ: CL.cz + 66 };
export const CL_SPAWN = { x: CL.cx + 15, z: CL.cz - 36 };   // 가게 후보가 모인 곳 바로 남쪽

const mat = (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.9 });
const USE_COLOR = { '1종근생': '#e7c88f', '2종근생': '#e0b07a', '근생': '#e7c88f', 판매: '#d99a8b', 운수: '#8fb3d9', 숙박: '#b9a6d9', 문화집회: '#a9d6b4', 교육: '#9ec5e8', 공공: '#9ec5e8', 종교: '#d8d0c0', 노유자: '#f0c4d0', 업무: '#c8c8c8' };
const NAMED_COLOR = '#e8735a';
const HEIGHT = { 숙박: 2.8, 교육: 2.6, 판매: 2, 종교: 2.4 };   // 1칸=10m라 실제 높이를 그대로 쓰면 너무 낮아 보여 대략 3배로 키웠다

export function createChulleong(scene) {
  const root = new THREE.Group();
  root.position.set(CL.cx, 0, CL.cz);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), mat('#9fb37a'));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  const labelsEl = document.getElementById('labels');
  const tags = [];
  CANDIDATES.forEach((b, i) => {
    const pts = [];
    for (let k = 0; k < b.p.length; k += 2) pts.push(new THREE.Vector2(b.p[k] / 10, -b.p[k + 1] / 10));
    const h = HEIGHT[b.use] || 1.7;
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: h, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);                     // 모양의 y를 땅의 -z로, 높이를 위(y)로
    const m = new THREE.Mesh(geo, mat(b.name ? NAMED_COLOR : USE_COLOR[b.use] || '#e0b07a'));
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    let cx = 0, cz = 0;
    for (let k = 0; k < b.p.length; k += 2) { cx += b.p[k] / 10; cz += b.p[k + 1] / 10; }
    cx /= b.p.length / 2; cz /= b.p.length / 2;
    const el = document.createElement('div');
    el.className = 'tag sign';
    labelsEl.appendChild(el);
    tags.push({ el, n: i + 1, b, pos: new THREE.Vector3(CL.cx + cx, h + 0.8, CL.cz + cz) });
  });
  scene.add(root);

  const v = new THREE.Vector3();
  function updateLabels(camera, show, playerPos) {
    for (const t of tags) {
      v.copy(t.pos).project(camera);
      const vis = show && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      t.el.style.display = vis ? '' : 'none';
      if (!vis) continue;
      const near = playerPos && Math.hypot(playerPos.x - t.pos.x, playerPos.z - t.pos.z) < 14;
      t.el.textContent = t.b.name ? `🏪 ${t.b.name}${near ? ` · 지번 ${t.b.no}` : ''}` : near ? `#${t.n} · ${t.b.use} · 지번 ${t.b.no} · ${t.b.area}㎡` : `#${t.n}`;
      t.el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
    }
  }
  return { root, ground, count: tags.length, candidates: tags.map((t) => ({ n: t.n, ...t.b })), updateLabels };
}
