// 🎣 낚시터 장면 두 곳: 홍천강 강가(상류·중류·하류)와 꽁꽁낚시터(얼음판 바둑판 구멍). 모양은 모두 임시 저폴리 모형.
import * as THREE from 'three';
import { createCharacter } from './character.js';

export const RIVER = { cx: -800, cz: 0 };
export const ICE = { cx: 0, cz: 800 };
const mat = (c, o) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.9, ...o });
const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
const plane = (w, d, m, x, y, z) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; return p; };

function stall(x, z, roof) {
  const g = new THREE.Group();
  g.add(box(3.4, 1, 1.2, mat('#8a6440'), 0, 0.5, 0), box(4, 0.2, 2.4, mat(roof), 0, 2.6, -0.2));
  for (const px of [-1.8, 1.8]) g.add(box(0.12, 2.6, 0.12, mat('#cfcfcf'), px, 1.3, -1));
  g.position.set(x, 0, z);
  return g;
}
function makeTag(text) {
  const el = document.createElement('div');
  el.className = 'tag sign'; el.textContent = text; el.style.display = 'none';
  document.getElementById('labels').appendChild(el);
  return el;
}
const v = new THREE.Vector3();
function tagAt(el, camera, pos, show) {
  v.copy(pos).project(camera);
  const vis = show && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
  el.style.display = vis ? '' : 'none';
  if (vis) el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
}

// ---------- 홍천강: z<cz 는 물, z>cz 는 자갈밭 ----------
const LOOK = {
  upper: { water: '#4f97a8', rocks: 70, size: 0.9, trees: 60 },
  middle: { water: '#4a86a0', rocks: 30, size: 0.6, trees: 35 },
  lower: { water: '#54788c', rocks: 10, size: 0.4, trees: 15 },
};
export function createRiver(scene) {
  const root = new THREE.Group();
  root.position.set(RIVER.cx, 0, RIVER.cz);
  const water = plane(160, 60, mat('#4a86a0', { roughness: 0.3 }), 0, 0.02, -30);
  const ground = plane(160, 40, mat('#b9ad8c'), 0, 0, 20);
  root.add(water, ground, plane(160, 30, mat('#7f9a52'), 0, -0.01, 45), plane(160, 30, mat('#4e6b3c'), 0, 0.01, -75));
  root.add(stall(9, 9, '#3f8f6b'));
  const deco = new THREE.Group(); root.add(deco);
  function setZone(zone) {
    const L = LOOK[zone];
    water.material.color.set(L.water);
    deco.clear();
    let s = zone.length * 977;
    const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    const stone = mat('#9a9589'), leaf = mat('#3c6b3c');
    for (let i = 0; i < L.rocks; i++) {
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(L.size * (0.3 + rand()), 0), stone);
      const bank = i % 2 === 0;
      r.position.set((rand() - 0.5) * 70, 0.05, bank ? -0.3 - rand() * 1.2 : -15 - rand() * 14);
      r.rotation.set(rand(), rand(), rand()); r.castShadow = true; deco.add(r);
    }
    for (let i = 0; i < L.trees * 2; i++) {
      const t = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4 + rand() * 2, 7), leaf);
      t.position.set((rand() - 0.5) * 120, 2, i % 2 ? -62 - rand() * 14 : 32 + rand() * 14); deco.add(t);
    }
  }
  setZone('middle');
  scene.add(root);
  const shopTag = makeTag('🏪 낚시터 매점'), pos = new THREE.Vector3(RIVER.cx + 9, 3.4, RIVER.cz + 9);
  return {
    root, ground, water, setZone,
    bounds: { minX: RIVER.cx - 30, maxX: RIVER.cx + 30, minZ: RIVER.cz + 0.6, maxZ: RIVER.cz + 22 },
    spawn: { x: RIVER.cx, z: RIVER.cz + 7 }, shop: { x: RIVER.cx + 9, z: RIVER.cz + 10.6 },
    atBank: (p) => p.z - RIVER.cz < 3,
    updateLabels: (camera, show) => tagAt(shopTag, camera, pos, show),
  };
}

// ---------- 꽁꽁낚시터: 바둑판 얼음구멍 ----------
const COLS = 8, ROWS = 7, GAP = 4;
export function createIce(scene) {
  const root = new THREE.Group();
  root.position.set(ICE.cx, 0, ICE.cz);
  const ground = plane(60, 60, mat('#dfe9ef', { roughness: 0.5 }), 0, 0, 0);
  root.add(ground, plane(200, 200, mat('#f7f9fb'), 0, -0.05, 0));
  const rim = new THREE.TorusGeometry(0.34, 0.07, 6, 16), dark = new THREE.CircleGeometry(0.32, 16);
  const rimMat = mat('#ffffff'), holeMat = mat('#1f4a5c');
  const holes = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const x = (c - (COLS - 1) / 2) * GAP, z = (r - (ROWS - 1) / 2) * GAP - 3;
    const h = new THREE.Mesh(dark, holeMat); h.rotation.x = -Math.PI / 2; h.position.set(x, 0.015, z);
    const o = new THREE.Mesh(rim, rimMat); o.rotation.x = -Math.PI / 2; o.position.set(x, 0.02, z);
    root.add(h, o);
    holes.push({ x: ICE.cx + x, z: ICE.cz + z, taken: false });
  }
  // 울타리와 색색 현수막, 눈 둑, 흰 천막, 눈사람
  const banner = ['#e8c94a', '#4a8fd1', '#57a86a', '#d9684a', '#9a6fc0'].map((c) => mat(c));
  const fence = mat('#8d9aa5');
  for (let i = 0; i < 20; i++) {
    const x = -28.5 + i * 3;
    root.add(box(2.9, 0.9, 0.15, banner[i % 5], x, 0.9, -23));
    for (const side of [-24, 24]) root.add(box(0.15, 0.9, 2.9, fence, side, 0.6, x));
  }
  for (const side of [-28, 28]) root.add(box(4, 1.6, 60, rimMat, side, 0.5, 0));
  for (const x of [-14, 0, 14]) {
    const t = new THREE.Mesh(new THREE.ConeGeometry(3, 2.4, 4), rimMat);
    t.position.set(x, 3.2, -28); t.rotation.y = Math.PI / 4;
    root.add(t, box(4, 2, 4, rimMat, x, 1, -28));
  }
  for (const [y, r] of [[1.2, 1.3], [3, 0.9], [4.3, 0.6]]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), rimMat); b.position.set(21, y, -26); root.add(b); }
  root.add(stall(-9, 14, '#d9534a'));
  scene.add(root);

  // 낚시하는 사람 10명: 구멍 남쪽에 앉아 구멍을 본다
  const spots = [1, 6, 11, 18, 21, 30, 33, 40, 47, 52];
  const shirts = ['#2f3b55', '#c23b3b', '#2b2b30', '#d8b23a', '#3d7a9e', '#e8e4da', '#6a4a7a', '#44664a', '#b0603a', '#566070'];
  const npcs = spots.map((hi, i) => {
    const h = holes[hi]; h.taken = true;
    const n = createCharacter({ shirt: shirts[i], hat: false, hair: '#2b221c', scale: 0.9 });
    n.root.position.set(h.x - ICE.cx, 0, h.z - ICE.cz + 1);
    n.root.rotation.y = Math.PI;
    n.sit(true);
    root.add(n.root, box(0.5, 0.3, 0.5, mat('#d9534a'), h.x - ICE.cx, 0.15, h.z - ICE.cz + 1.05));
    return n;
  });
  const tags = [['🏪 축제 매점', new THREE.Vector3(ICE.cx - 9, 3.4, ICE.cz + 14)], ['❄️ 홍천강 꽁꽁낚시터', new THREE.Vector3(ICE.cx, 3, ICE.cz - 23)]].map(([t, pos]) => [makeTag(t), pos]);
  return {
    root, ground, holes, npcs,
    bounds: { minX: ICE.cx - 22, maxX: ICE.cx + 22, minZ: ICE.cz - 20, maxZ: ICE.cz + 22 },
    spawn: { x: ICE.cx + 2, z: ICE.cz + 13 }, shop: { x: ICE.cx - 9, z: ICE.cz + 15.6 },
    // 손 닿는 거리의 빈 구멍
    holeNear: (p) => holes.find((h) => !h.taken && Math.hypot(p.x - h.x, p.z - h.z) < 1.6),
    update: (dt) => npcs.forEach((n) => n.update(dt, 0)),
    updateLabels: (camera, show) => tags.forEach(([el, pos]) => tagAt(el, camera, pos, show)),
  };
}
