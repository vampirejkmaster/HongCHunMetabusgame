// 🛒 일반 시장: 5일장이 서지 않는 날 🧺 장터 버튼이 데려가는 곳(x=2400). 서울 등 도시에서 흔한 지붕 덮인 재래시장 골목 분위기예요.
// 5일장 마당(bazaar.js)과 같은 거래 장부·창을 쓰고, 좌판 5곳에 올라온 물건이 놓여 보여요. 모든 건물은 코드로 그린 모형이에요.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { ITEMS } from './items.js';

export const GMARKET = { x: 2400, z: 0 };
export const GM_BOUNDS = { minX: GMARKET.x - 15, maxX: GMARKET.x + 15, minZ: -8, maxZ: 16 };
export const GM_SPAWN = { x: GMARKET.x, z: 13.5 };           // 입구(남쪽)
const SELLERS = 5, CROP_COLOR = { corn: '#f2c94c', potato: '#b88a5a', cabbage: '#8fc46a', cucumber: '#4f9a3a', pumpkin: '#e8872b', carrot: '#ee7d2a', garlic: '#efe8d8' };
const SHUTTER = ['#3f7fbf', '#d9534f', '#4f9a6a', '#e0a83a', '#8a6bc9', '#4fb59a'];
const SHIRTS = ['#4f8fd9', '#9a6bd9', '#d9a84a', '#4fb59a', '#d96b8f', '#7a8a96', '#c8554a'];
const SHOUTS = ['어서 오세요~ 싸게 드려요!', '오늘 들어온 거예요, 싱싱해요!', '사장님, 이거 얼마예요?', '덤으로 하나 더 드릴게요', '떨이예요 떨이!', '카드도 돼요~'];
const mat = makeMat;
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };

// 철제 아케이드 지붕: 기둥 + 반투명 지붕 + 철골
function addArcade(root) {
  const steel = mat('#8d9299'), roof = new THREE.MeshStandardMaterial({ color: '#d8e6ec', transparent: true, opacity: 0.55, roughness: 0.6 });
  for (let i = 0; i < 6; i++) {
    const z = -6 + i * 4.4;
    for (const sx of [-5.6, 5.6]) root.add(box(0.18, 5, 0.18, steel, sx, 2.5, z));
    const l = box(6.6, 0.12, 0.12, steel, -2.6, 5.4, z), r = box(6.6, 0.12, 0.12, steel, 2.6, 5.4, z);
    l.rotation.z = -0.28; r.rotation.z = 0.28; root.add(l, r);
  }
  for (const s of [-1, 1]) { const p = box(6.6, 0.06, 26, roof, s * 2.6, 5.4, 4); p.rotation.z = -s * 0.28; root.add(p); }
}
// 줄지은 가게 (바라보는 쪽이 +x 또는 -x): 셔터·간판·벽
function addShops(root) {
  const names = ['반찬', '과일', '정육', '떡집', '분식', '건어물', '옷가게', '신발', '잡화', '튀김'];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z = -5 + i * 4.4, g = new THREE.Group();
      g.add(box(0.6, 4.2, 4.2, mat('#d9d2c4'), 0, 2.1, 0));
      g.add(box(0.1, 2.6, 3.4, mat(SHUTTER[(i + (side > 0 ? 3 : 0)) % SHUTTER.length]), -side * 0.35, 1.5, 0));
      g.add(box(0.2, 0.7, 3.6, mat('#f4efe2'), -side * 0.4, 3.3, 0));
      g.add(box(1.0, 0.5, 3.3, mat('#d9534f'), -side * 0.75, 3.0, 0).rotateZ(-side * 0.35));   // 차양
      g.position.set(side * 8.2, 0, z); root.add(g);
      const t = tag(`${names[(i * 2 + (side > 0 ? 1 : 0)) % names.length]}`, new THREE.Vector3(side * 7.4, 3.9, z)); t.always = true;
    }
  }
}
let tag = null;

export function createGMarket(scene, createCharacter) {
  const root = new THREE.Group(); root.position.set(GMARKET.x, 0, GMARKET.z);
  const labelsEl = document.getElementById('labels'), tags = [];
  tag = (text, pos, cls = 'tag sign') => { const el = document.createElement('div'); el.className = cls; el.textContent = text; el.style.display = 'none'; labelsEl.appendChild(el); const t = { el, pos, always: false, text }; tags.push(t); return t; };
  const flat = (w, d, color, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color, { roughness: 1, metalness: 0 })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; root.add(m); return m; };
  const ground = flat(140, 120, '#8f9296', 0);             // 바깥 아스팔트
  flat(11.4, 28, '#b9b4a8', 0.02).position.z = 4;            // 시장 골목 바닥(보도블록)
  addArcade(root); addShops(root);

  // 사무소(거래소): 골목 입구 왼쪽 컨테이너 부스
  const ox = -4.2, oz = 11;
  const office = new THREE.Group(); office.add(box(2.4, 2.4, 1.8, mat('#e8e2d0'), 0, 1.2, 0), box(2.6, 0.2, 2.0, mat('#3f7fbf'), 0, 2.5, 0), box(1.2, 0.8, 0.06, mat('#a9cbe0'), 0, 1.5, 0.92));
  office.position.set(ox, 0, oz); root.add(office);
  tag('🛒 시장 거래소', new THREE.Vector3(ox, 3.5, oz));

  // 입구 아치 간판
  for (const sx of [-1, 1]) root.add(box(0.3, 5.6, 0.3, mat('#b8453d'), sx * 5.6, 2.8, 15.5));
  root.add(box(11.6, 1.3, 0.3, mat('#b8453d'), 0, 5.6, 15.5), box(10, 0.9, 0.34, mat('#f4efe2'), 0, 5.6, 15.5));
  const gate = tag('🛒 홍천 시장 · 오늘도 열렸어요', new THREE.Vector3(0, 6.6, 15.5)); gate.always = true;
  // 매달린 알전구 줄
  for (let z = -6; z <= 14; z += 5) for (let i = 0; i < 9; i++) root.add(box(0.14, 0.18, 0.14, mat(i % 2 ? '#ffd86b' : '#ffeaa8', { emissive: '#ffd86b', emissiveIntensity: 0.6 }), -5 + i * 1.25, 4.5 - Math.abs(i - 4) * 0.03, z));

  // 좌판 5곳(골목 양쪽 노상 판매대 + 파라솔), 상인
  const vendors = [], sellers = [];
  const pos = [[-3.6, 8], [3.6, 5.2], [-3.6, 2.4], [3.6, -0.4], [-3.6, -3.2]];
  pos.slice(0, SELLERS).forEach(([lx, lz], i) => {
    const st = new THREE.Group(), face = lx < 0 ? Math.PI / 2 : -Math.PI / 2;
    st.add(box(3.2, 0.8, 1.3, mat('#9a7448'), 0, 0.4, 0), box(3.3, 0.06, 1.4, mat('#4f9a6a'), 0, 0.83, 0));
    const goods = new THREE.Group(); st.add(goods);
    for (const sx of [-1.5, 1.5]) st.add(box(0.08, 2.3, 0.08, mat('#6e5232'), sx, 1.15, -0.6));
    st.add(box(3.6, 0.08, 1.9, mat(SHUTTER[i % SHUTTER.length]), 0, 2.3, -0.1));
    st.position.set(lx, 0, lz); st.rotation.y = face; root.add(st);
    const ch = createCharacter({ shirt: SHIRTS[i % SHIRTS.length], hat: i % 2 === 0, hair: '#3a332c' });
    ch.root.position.set(lx + (lx < 0 ? -1.0 : 1.0), 0, lz); ch.root.rotation.y = face; root.add(ch.root); vendors.push(ch);
    const t = tag('', new THREE.Vector3(lx, 3.2, lz)); t.stall = true;
    sellers.push({ goods, tag: t, sig: '' });
  });
  // 오가는 손님 (골목을 따라 위아래로)
  const shoppers = [0, 3, 6, 9, 12, -2].map((z0, i) => {
    const ch = createCharacter({ shirt: SHIRTS[(i + 2) % SHIRTS.length], hat: i % 3 === 0, hair: i % 3 ? '#2f2a26' : null });
    ch.root.position.set(-1 + (i % 3), 0, z0); root.add(ch.root); return { ch, dir: i % 2 ? 1 : -1, speed: 0.8 + (i % 3) * 0.3 };
  });
  const shouts = [0, 2, 4].map((i, k) => { const p = vendors[i].root.position; return { t: tag('', new THREE.Vector3(p.x, 2.7, p.z), 'tag speech'), ch: vendors[i], next: 0.5 + k * 1.5, until: 0 }; });

  scene.add(root);
  root.traverse((m) => { if (m.isMesh && m !== ground) m.castShadow = true; });
  let clock = 0;
  function update(dt) {
    clock += dt;
    for (const ch of vendors) ch.update(dt, 0);
    for (const s of shoppers) {
      const p = s.ch.root.position; p.z += s.dir * s.speed * dt;
      if (p.z > 13 || p.z < -6) { s.dir = -s.dir; p.z = Math.max(-6, Math.min(13, p.z)); }
      s.ch.root.rotation.y = s.dir > 0 ? 0 : Math.PI; s.ch.update(dt, 0.8);
    }
    for (const s of shouts) {
      if ((s.next -= dt) <= 0) { s.next = 5 + Math.random() * 6; s.until = clock + 2.6; s.t.text = SHOUTS[Math.floor(Math.random() * SHOUTS.length)]; s.ch.wave(); }
      else if (s.until < clock) s.t.text = '';
    }
  }
  function setStalls(listings) {
    const by = new Map();
    for (const l of listings) { const k = l.mine ? '나' : l.seller; if (!by.has(k)) by.set(k, []); by.get(k).push(l); }
    const keys = [...by.keys()].sort((a, b) => (a === '나' ? -1 : b === '나' ? 1 : a.localeCompare(b, 'ko')));
    sellers.forEach((s, i) => {
      const who = keys[i], mine = who === '나', rest = i === SELLERS - 1 ? keys.length - SELLERS : 0, ls = who ? by.get(who) : [];
      const sig = JSON.stringify([who, ls.map((l) => [l.id, l.grade, l.qty, l.price]), rest]);
      if (sig === s.sig) return; s.sig = sig; s.goods.clear();
      ls.slice(0, 5).forEach((l, j) => {
        const x = -1.2 + j * 0.62, h = 0.06 + Math.min(l.qty, 30) * 0.012;
        s.goods.add(box(0.54, 0.22, 0.5, mat('#6e5232'), x, 0.95, 0.1), box(0.48, h, 0.44, mat(CROP_COLOR[l.id] || '#c9b27c'), x, 1.06 + h / 2, 0.1));
      });
      s.tag.text = !who ? '' : `${mine ? '⭐ 내 좌판' : `🛒 ${who}`} · ${ls.map((l) => `${ITEMS[l.id]?.emoji ?? '📦'}${l.qty}`).join(' ')}${rest > 0 ? ` (외 ${rest}명)` : ''}`;
    });
  }
  const v = new THREE.Vector3();
  function updateLabels(camera, show, near) {
    for (const t of tags) {
      const p = v.set(GMARKET.x + t.pos.x, t.pos.y, GMARKET.z + t.pos.z);
      const dist = Math.hypot(p.x - near.x, p.z - near.z), wanted = show && dist < (t.always ? 16 : 14);
      if (t.el.textContent !== t.text) t.el.textContent = t.text;
      p.project(camera);
      const vis = wanted && t.text && p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1;
      t.el.style.display = vis ? '' : 'none';
      if (vis) t.el.style.transform = `translate(-50%, -100%) translate(${(p.x * 0.5 + 0.5) * window.innerWidth}px, ${(-p.y * 0.5 + 0.5) * window.innerHeight}px)`;
    }
  }
  return { setStalls, updateLabels, update, ground, office: { x: GMARKET.x + ox, z: GMARKET.z + oz + 1.6 } };
}
