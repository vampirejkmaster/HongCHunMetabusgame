// 🧊 홍천강 꽁꽁축제 낚시터 장면: 얼음 위에 바둑판처럼 얼음구멍이 뚫려 있고, 구멍마다 낚시를 할 수 있어요.
// 별도 마당(x=1600)에 코드로 그린 모형이에요(실제 축제장과 같지 않아요). 겨울(게임 계절)에만 열려요.
// 이웃 낚시꾼 10명은 가상 인물이고, 가끔 "잡았다!" 하고 외쳐요. 마스코트·로고는 쓰지 않았어요.
import * as THREE from 'three';
import { makeMat } from './gfx.js';

export const FEST = { cx: 1600, cz: 0 };
export const FEST_BOUNDS = { minX: FEST.cx - 29, maxX: FEST.cx + 29, minZ: -22, maxZ: 30 };
export const GRID = { cols: 12, rows: 7, step: 3.4 };           // 구멍 12×7 = 84개
const mat = makeMat;
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const LOOKS = [
  { shirt: '#c0453a', hat: false, hair: '#2b2b2b' }, { shirt: '#3a6fb0', hat: false, hair: '#6b4a2e' }, { shirt: '#4f9a6a', hat: true },
  { shirt: '#d9a84a', hat: false, hair: '#b8b8bc', scale: 0.95 }, { shirt: '#7a5fa0', hat: false, hair: '#2b2b2b', scale: 0.9 },
  { shirt: '#c97a9a', hat: false, hair: '#4a2f1d' }, { shirt: '#5a8a9a', hat: true }, { shirt: '#9a6a3a', hat: false, hair: '#d9d9dc', beard: '#ececec' },
  { shirt: '#6a6a72', hat: false, hair: '#1f1f1f' }, { shirt: '#d96a3a', hat: false, hair: '#8a5a2a', scale: 0.88 },
];
const CHEERS = ['🐟 잡았다!', '🐟 앗, 입질이다!', '🎉 한 마리!', '😆 큰 놈이에요!', '🧊 오늘 잘 물어요'];

export function createFestival(scene, createCharacter) {
  const root = new THREE.Group(); root.position.set(FEST.cx, 0, FEST.cz); scene.add(root);
  const rand = seeded(2026);
  const labelsEl = document.getElementById('labels');
  const tags = [];
  const addTag = (text, lx, y, lz, cls = 'tag sign') => {
    const el = document.createElement('div'); el.className = cls; el.textContent = text; el.style.display = 'none'; labelsEl.appendChild(el);
    const t = { el, p: new THREE.Vector3(FEST.cx + lx, y, FEST.cz + lz), text, until: 0 }; tags.push(t); return t;
  };

  // 얼음판과 눈 둑
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(64, 44), mat('#dcecf5')); ice.rotation.x = -Math.PI / 2; ice.position.set(0, 0, 4); ice.receiveShadow = true; ice.userData.ground = true; root.add(ice);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(200, 160), mat('#f4f7fa')); outside.rotation.x = -Math.PI / 2; outside.position.set(0, -0.05, 4); root.add(outside);
  const snow = mat('#ffffff');
  for (let i = 0; i < 40; i++) {
    const a = rand() * Math.PI * 2, x = Math.cos(a) * (34 + rand() * 6), z = 4 + Math.sin(a) * (26 + rand() * 5);
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.6 + rand() * 2.2, 8, 6), snow); m.scale.y = 0.5; m.position.set(x, 0, z); root.add(m);
  }
  // 얼음 가장자리 울타리(파란 띠)
  for (const [w, d, x, z] of [[64, 0.25, 0, -18], [64, 0.25, 0, 26], [0.25, 44, -32, 4], [0.25, 44, 32, 4]]) root.add(box(w, 0.7, d, mat('#4a90c8'), x, 0.35, z));

  // 얼음구멍 바둑판
  const holes = [];
  const holeM = mat('#2a4a63'), rimM = mat('#bcd8ea');
  for (let r = 0; r < GRID.rows; r++) for (let c = 0; c < GRID.cols; c++) {
    const x = (c - (GRID.cols - 1) / 2) * GRID.step, z = (r - (GRID.rows - 1) / 2) * GRID.step * 1.15 - 2;
    const rim = new THREE.Mesh(new THREE.CircleGeometry(0.55, 14), rimM); rim.rotation.x = -Math.PI / 2; rim.position.set(x, 0.015, z);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.38, 14), holeM); hole.rotation.x = -Math.PI / 2; hole.position.set(x, 0.025, z);
    root.add(rim, hole);
    holes.push({ x: FEST.cx + x, z: FEST.cz + z, lx: x, lz: z, npc: -1, i: holes.length });
  }

  // 입구 아치(남쪽)와 매점 천막(북쪽)
  const archZ = 25;
  const posts = [-1, 1].map((sx) => { const pt = box(0.3, 4.2, 0.3, mat('#6e5232'), sx * 5, 2.1, archZ); root.add(pt); return pt; });
  const bar = box(10.6, 1.1, 0.25, mat('#2f78c0'), 0, 4.3, archZ);
  root.add(bar);
  // 현수막: 축제 포스터(assets/images/festival-poster.jpg)를 원본 비율 그대로 크게 건다. 그림이 없으면 위의 파란 천이 그대로 보여요.
  new THREE.TextureLoader().load('./assets/images/festival-poster.jpg', (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    const w = 12, h = w * tex.image.height / tex.image.width, bottom = 2.6;   // 폭 12m, 높이는 그림 비율대로, 아래는 지나다닐 수 있게 2.6m 위
    for (const side of [0, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      m.position.set(0, bottom + h / 2, archZ + (side ? -0.16 : 0.16)); m.rotation.y = side ? Math.PI : 0;
      root.add(m);
    }
    root.remove(bar);
    posts.forEach((pt, i) => { pt.scale.y = (bottom + h) / 4.2; pt.position.y = (bottom + h) / 2; pt.position.x = (i ? 1 : -1) * 6.15; });
  });
  function stall(color, x, z) {
    const g = new THREE.Group();
    g.add(box(4, 0.9, 1.6, mat('#9a7448'), 0, 0.45, 0), box(4.1, 0.06, 1.7, mat('#f4efe2'), 0, 0.93, 0));
    for (const sx of [-2, 2]) { g.add(box(0.1, 2.9, 0.1, mat('#6e5232'), sx, 1.45, -0.8)); g.add(box(0.1, 2.4, 0.1, mat('#6e5232'), sx, 1.2, 0.9)); }
    for (let i = 0; i < 8; i++) { const s = box(0.52, 0.07, 2.4, mat(i % 2 ? '#f7f3ea' : color), -1.82 + i * 0.52, 2.65, 0.05); s.rotation.x = 0.2; g.add(s); }
    g.add(box(4.1, 1.6, 0.06, mat(color), 0, 1.8, -0.88));
    g.position.set(x, 0, z); root.add(g); return g;
  }
  const iceShop = stall('#3a7fc0', -9, -13), foodShop = stall('#d9534f', 9, -13);
  for (let i = 0; i < 4; i++) iceShop.add(box(0.1, 1.3, 0.1, mat('#2f5d50'), -1.5 + i * 0.5, 1.3, 0.3));          // 걸려 있는 낚싯대
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.45, 0.4, 10), mat('#8d9299')); pot.position.set(-0.8, 1.1, 0.1); foodShop.add(pot);
  const grill = box(1.4, 0.15, 0.7, mat('#3d3d3d'), 0.9, 1.0, 0.1); foodShop.add(grill);
  for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.17, 6, 5), mat('#d9a07a')); f.scale.set(1.8, 0.7, 0.8); f.position.set(0.5 + i * 0.4, 1.12, 0.1); foodShop.add(f); }   // 구이
  addTag('🧊 낚시용품', -9, 3.6, -13); addTag('🍢 먹거리', 9, 3.6, -13);
  const shops = { ice: { x: FEST.cx - 9, z: FEST.cz - 11.2 }, food: { x: FEST.cx + 9, z: FEST.cz - 11.2 } };

  // 낚시꾼 NPC 10명: 구멍 곁에 앉아 있다
  const npcs = [];
  const taken = new Set();
  for (let k = 0; k < LOOKS.length; k++) {
    let hi; do { hi = Math.floor(rand() * holes.length); } while (taken.has(hi) || holes[hi].lz > 6 || Math.abs(holes[hi].lz) < 0.01 && false);
    taken.add(hi); holes[hi].npc = k;
    const h = holes[hi], ch = createCharacter(LOOKS[k]);
    const side = k % 2 ? 1 : -1;
    ch.root.position.set(h.lx, 0, h.lz + 1.2 * side); ch.root.rotation.y = side > 0 ? Math.PI : 0;   // 구멍을 바라보고 앉는다
    ch.sit(true); ch.setTool('rod'); root.add(ch.root);
    root.add(box(0.7, 0.3, 0.7, mat('#4a90c8'), h.lx + 0.9, 0.15, h.lz + 1.2 * side));      // 양동이
    const t = addTag('', h.lx, 2.6, h.lz + 1.2 * side, 'tag player-tag');
    npcs.push({ ch, tag: t, next: 4 + rand() * 12 });
  }
  const v = new THREE.Vector3();
  const free = (h) => h.npc < 0;
  let clock = 0;
  return {
    root, holes, shops, npcs,
    get ground() { return ice; },
    spawn: { x: FEST.cx, z: FEST.cz + 21 },
    walkable: (x, z) => x > FEST_BOUNDS.minX && x < FEST_BOUNDS.maxX && z > FEST_BOUNDS.minZ && z < FEST_BOUNDS.maxZ,
    // 가장 가까운 빈 구멍(내 자리에서 maxD 안). 없으면 null
    // NPC 낚시꾼이 한마디 한다(황금 송어 소식 같은 것)
    shout(k, text) { const n = npcs[k]; if (!n) return; n.tag.text = text; n.tag.until = clock + 4.5; n.ch.wave(); },
    nearestHole(x, z, maxD = 3.2) {
      let best = null, bd = maxD;
      for (const h of holes) { if (!free(h)) continue; const d = Math.hypot(h.x - x, h.z - z); if (d < bd) { bd = d; best = h; } }
      return best;
    },
    update(dt) {
      clock += dt;
      for (const n of npcs) {
        n.ch.update(dt, 0);
        n.next -= dt;
        if (n.next <= 0) { n.next = 9 + Math.random() * 16; n.tag.text = CHEERS[Math.floor(Math.random() * CHEERS.length)]; n.tag.until = clock + 2.4; n.ch.wave(); }
      }
    },
    updateLabels(camera, show, near) {
      for (const t of tags) {
        const timed = t.el.classList.contains('player-tag');
        const on = show && (!timed || t.until > clock) && Math.hypot(t.p.x - near.x, t.p.z - near.z) < (timed ? 26 : 45);
        if (t.el.textContent !== t.text) t.el.textContent = t.text;
        v.copy(t.p).project(camera);
        const vis = on && t.text && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
        t.el.style.display = vis ? '' : 'none';
        if (vis) t.el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
      }
    },
  };
}
