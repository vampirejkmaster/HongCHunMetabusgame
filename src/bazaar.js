// 🧺 5일장 장터 마당: 두촌면 마을 가운데 길가에 장이 서는 마당. 장이 열리면 천막과 좌판이 펼쳐지고, 닫히면 사무소와 안내판만 남아요.
// 좌판 5곳에는 지금 장터에 올라온 물건(내 것 포함)이 실제로 놓여 보이고, 먹거리 노점 4곳에서는 포인트로 간식을 사 먹어요.
// 이 파일은 그림과 자리만 맡고, 장 시간·물건 목록·값은 market.js / snacks.js 가 정해요. 모든 건물은 코드로 그린 모형이에요.
import * as THREE from 'three';
import { heightAt } from './world.js';
import { ITEMS } from './items.js';
import { SNACKS } from './snacks.js';

export const BAZAAR = { x: 16, z: -1, w: 24, d: 13 };          // 마당 가운데와 크기
export const SELLER_STALLS = 5;
const ROW_Z = 3.9, STEP = 4.3;
const CROP_COLOR = { corn: '#f2c94c', potato: '#b88a5a', cabbage: '#8fc46a', cucumber: '#4f9a3a', pumpkin: '#e8872b', carrot: '#ee7d2a', garlic: '#efe8d8' };
const AWNING = ['#d9534f', '#3f7fbf', '#e0a83a', '#4f9a6a', '#9a6bd9'];

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.9, ...o });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
const WOOD = mat('#9a7448'), WOOD_D = mat('#6e5232'), CLOTH = mat('#f4efe2'), POT = mat('#8d9299');

// 천막 좌판 하나 (바라보는 쪽이 +z)
function buildStall(color, backCloth = true) {
  const g = new THREE.Group();
  g.add(box(3.4, 0.8, 1.3, WOOD, 0, 0.4, 0.2));
  g.add(box(3.5, 0.06, 1.4, CLOTH, 0, 0.83, 0.2));
  for (const sx of [-1.8, 1.8]) { g.add(box(0.1, 2.7, 0.1, WOOD_D, sx, 1.35, -0.75)); g.add(box(0.1, 2.2, 0.1, WOOD_D, sx, 1.1, 1.05)); }
  const strip = [mat(color), mat('#f7f3ea')];
  for (let i = 0; i < 7; i++) {
    const s = box(0.52, 0.07, 2.2, strip[i % 2], -1.56 + i * 0.52, 2.5, 0.15);
    s.rotation.x = 0.22; g.add(s);
  }
  if (backCloth) g.add(box(3.7, 1.5, 0.06, mat(color, { roughness: 1 }), 0, 1.65, -0.78));   // 물건 좌판은 뒤가 트여 있어 어느 쪽에서 봐도 물건이 보여요
  return g;
}

// 먹거리 노점 위에 놓이는 것 (모양만 흉내)
function snackProps(id) {
  const g = new THREE.Group();
  if (id === 'eomuk') {                                  // 어묵 국물 솥 + 꼬치
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.5, 0.45, 10), POT); pot.position.set(0, 1.08, 0.2);
    const soup = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 10), mat('#d9a35c')); soup.position.set(0, 1.3, 0.2);
    g.add(pot, soup);
    for (let i = 0; i < 7; i++) { const s = box(0.04, 0.55, 0.04, mat('#e9dcb6'), Math.cos(i) * 0.3, 1.5, 0.2 + Math.sin(i) * 0.3); s.rotation.z = Math.cos(i) * 0.15; g.add(s, box(0.12, 0.16, 0.05, mat('#f0e7d2'), s.position.x, 1.55, s.position.z)); }
  } else if (id === 'hotteok') {                         // 철판 위 호떡
    g.add(box(1.4, 0.1, 0.9, mat('#3d3d3d'), 0, 0.92, 0.2));
    for (let i = 0; i < 5; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 10), mat(i % 2 ? '#b9772f' : '#c98b3f')); d.position.set(-0.5 + i * 0.25, 1.0, 0.2 + (i % 2) * 0.2 - 0.1); g.add(d); }
  } else if (id === 'corn') {                            // 찜통 + 찐옥수수
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.55, 0.7, 10), mat('#7f8a93')); pot.position.set(-0.6, 1.2, 0.2);
    g.add(pot);
    for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 6), mat('#f2c94c')); c.rotation.z = Math.PI / 2; c.position.set(0.5 + (i % 2) * 0.1, 0.95 + Math.floor(i / 2) * 0.16, 0.1 + (i % 2) * 0.12); g.add(c); }
  } else {                                               // 메밀전병: 접시 위 말린 전병
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 10), mat('#efe9dc')); plate.position.set(0, 0.92, 0.2); g.add(plate);
    for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.45, 7), mat(i % 2 ? '#7b6a55' : '#8d7a60')); r.rotation.z = Math.PI / 2; r.rotation.y = i * 0.5; r.position.set(Math.cos(i * 1.1) * 0.25, 1.02, 0.2 + Math.sin(i * 1.1) * 0.2); g.add(r); }
  }
  return g;
}

// 사무소(거래소): 닫혀 있어도 늘 서 있는 작은 오두막
function buildOffice() {
  const g = new THREE.Group();
  g.add(box(3.2, 2.2, 2.2, mat('#d8c9a3'), 0, 1.1, 0));
  const roof = box(3.8, 0.2, 2.8, mat('#7a4f3a'), 0, 2.3, 0); roof.rotation.x = 0.05; g.add(roof);
  g.add(box(1.2, 1.5, 0.08, mat('#6e5232'), -0.6, 0.75, 1.12));
  g.add(box(0.9, 0.8, 0.08, mat('#a9cbe0'), 0.85, 1.2, 1.12));
  g.add(box(0.12, 2.6, 0.12, WOOD_D, 2.1, 1.3, 1.2), box(1.5, 0.9, 0.06, mat('#3b5b46'), 2.1, 2.2, 1.2));   // 칠판 간판
  return g;
}

function groundPad() {
  const { w, d } = BAZAAR;
  const geo = new THREE.PlaneGeometry(w, d, 24, 12); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, heightAt(BAZAAR.x + p.getX(i), BAZAAR.z + p.getZ(i)) + 0.05 - heightAt(BAZAAR.x, BAZAAR.z));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat('#cdb88f')); m.receiveShadow = true;
  return m;
}

export function createBazaar(scene, { onChange } = {}) {
  const root = new THREE.Group();
  root.position.set(BAZAAR.x, heightAt(BAZAAR.x, BAZAAR.z), BAZAAR.z);
  root.add(groundPad());
  const stallsGroup = new THREE.Group(); root.add(stallsGroup);          // 장이 서는 동안만 보임
  const labelsEl = document.getElementById('labels');
  const tags = [];
  function tag(text, pos, cls = 'tag sign') {
    const el = document.createElement('div'); el.className = cls; el.textContent = text; el.style.display = 'none'; labelsEl.appendChild(el);
    const t = { el, pos, always: false, stall: true, text }; tags.push(t); return t;
  }
  const place = (obj, lx, lz, ry) => { obj.position.set(lx, heightAt(BAZAAR.x + lx, BAZAAR.z + lz) - root.position.y - 0.02, lz); obj.rotation.y = ry; return obj; };
  const world = (lx, lz) => ({ x: BAZAAR.x + lx, z: BAZAAR.z + lz });

  // 사무소: 서쪽 끝, 남쪽을 바라봄
  const office = place(buildOffice(), -BAZAAR.w / 2 + 1.7, -2.2, 0); root.add(office);
  const officeFront = world(-BAZAAR.w / 2 + 1.7, -0.2);
  const officeTag = tag('🧺 5일장 거래소', new THREE.Vector3(-BAZAAR.w / 2 + 1.7, 3.4, -2.2)); officeTag.stall = false;

  // 북쪽 줄: 먹거리 4곳 (사무소와 겹치지 않게 동쪽으로), 남쪽 줄: 물건 파는 좌판 5곳
  const food = SNACKS.map((s, i) => {
    const lx = -BAZAAR.w / 2 + 5.6 + i * STEP, lz = -ROW_Z + 0.4;
    const st = buildStall(AWNING[i % AWNING.length]); place(st, lx, lz, 0);
    const props = snackProps(s.id); st.add(props);
    stallsGroup.add(st);
    tag(`${s.emoji} ${s.name} ${s.price}P`, new THREE.Vector3(lx, 3.2, lz));
    return { snack: s, ...world(lx, lz + 1.9) };
  });
  const sellers = Array.from({ length: SELLER_STALLS }, (_, i) => {
    const lx = -BAZAAR.w / 2 + 6.6 + i * STEP, lz = ROW_Z - 0.4;
    const st = buildStall(AWNING[(i + 2) % AWNING.length], false); place(st, lx, lz, Math.PI);
    const goods = new THREE.Group(); st.add(goods);
    stallsGroup.add(st);
    const t = tag('', new THREE.Vector3(lx, 3.2, lz));
    return { st, goods, tag: t, sig: '' };
  });

  // 입구 안내판 (늘 보임)
  const gate = tag('🧺 두촌 5일장', new THREE.Vector3(0, 4.2, ROW_Z + 3.2), 'tag sign'); gate.stall = false; gate.always = true;
  for (const sx of [-1, 1]) root.add(place(box(0.14, 3, 0.14, WOOD_D, 0, 1.5, 0), sx * 2.2, ROW_Z + 3.2, 0));
  const banner = place(box(4.7, 0.5, 0.08, mat('#e8a23a'), 0, 3.1, 0), 0, ROW_Z + 3.2, 0); root.add(banner);

  scene.add(root);
  root.traverse((m) => { if (m.isMesh) { m.castShadow = true; } });
  let open = false;

  function setOpen(v, closedText = '') {
    if (v !== open) { open = v; stallsGroup.visible = v; }
    gate.text = v ? '🧺 두촌 5일장 · 장이 섰어요!' : `🧺 두촌 5일장 · ${closedText || '장이 닫혔어요'}`;
    stallsGroup.visible = open;
  }

  // 올라온 물건을 판매자별 좌판에 놓는다. listings: [{seller, mine, id, grade, qty, price}]
  function setStalls(listings) {
    const by = new Map();
    for (const l of listings) { const k = l.mine ? '나' : l.seller; if (!by.has(k)) by.set(k, []); by.get(k).push(l); }
    const keys = [...by.keys()].sort((a, b) => (a === '나' ? -1 : b === '나' ? 1 : a.localeCompare(b, 'ko')));
    sellers.forEach((s, i) => {
      const who = keys[i], mine = who === '나', rest = i === SELLER_STALLS - 1 ? keys.length - SELLER_STALLS : 0;
      const ls = who ? by.get(who) : [];
      const sig = JSON.stringify([who, ls.map((l) => [l.id, l.grade, l.qty, l.price]), rest]);
      if (sig === s.sig) return; s.sig = sig;
      s.goods.clear();
      ls.slice(0, 5).forEach((l, j) => {
        const x = -1.4 + j * 0.7;
        s.goods.add(box(0.6, 0.28, 0.5, WOOD_D, x, 1.0, 0.2));
        s.goods.add(box(0.54, 0.06 + Math.min(l.qty, 30) * 0.012, 0.44, mat(CROP_COLOR[l.id] || '#c9b27c'), x, 1.14 + Math.min(l.qty, 30) * 0.006, 0.2));
      });
      s.tag.text = !who ? ''
        : `${mine ? '⭐ 내 좌판' : `🧺 ${who}`} · ${ls.map((l) => `${ITEMS[l.id]?.emoji ?? '📦'}${l.qty}`).join(' ')}${rest > 0 ? ` (외 ${rest}명)` : ''}`;
      s.empty = !who;
    });
    onChange?.();
  }

  const v = new THREE.Vector3();
  function updateLabels(camera, show, near) {
    for (const t of tags) {
      const p = v.set(BAZAAR.x + t.pos.x, root.position.y + t.pos.y, BAZAAR.z + t.pos.z);
      const dist = Math.hypot(p.x - near.x, p.z - near.z);
      const wanted = show && (t.stall ? open : true) && dist < (t.always ? 38 : 11);
      const text = t.text;
      if (t.el.textContent !== text) t.el.textContent = text;
      p.project(camera);
      const vis = wanted && text && p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1;
      t.el.style.display = vis ? '' : 'none';
      if (vis) t.el.style.transform = `translate(-50%, -100%) translate(${(p.x * 0.5 + 0.5) * window.innerWidth}px, ${(-p.y * 0.5 + 0.5) * window.innerHeight}px)`;
    }
  }
  const inside = (x, z, margin = 0) => Math.abs(x - BAZAAR.x) < BAZAAR.w / 2 + margin && Math.abs(z - BAZAAR.z) < BAZAAR.d / 2 + margin;
  return {
    setOpen, setStalls, updateLabels, inside,
    get open() { return open; },
    gate: world(0, ROW_Z + 3.2 + 1.5),
    office: officeFront,
    food,                                  // [{snack, x, z}]
  };
}
