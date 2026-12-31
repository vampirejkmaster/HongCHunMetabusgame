// 🛒 홍천 시장: 5일장이 서지 않는 날 🧺 장터 버튼이 데려가는 곳(x=2400). 모든 면 사람이 모이는 천장 없는 노천 시장이에요.
// 골목 양쪽 가게(수산물·과일·정육…)에는 가게에 맞는 상품이 진열돼 있고, 골목 어귀에는 입구 간판과 거래소·시세 안내가 있어요. 버스에서 내리는 공터 남쪽은 앞이 트이게 비워 둬요.
// 거래소에서 물건을 내놓으면 공터에 그 사람의 좌판이 생겨요. 5일장 마당(bazaar.js)과 같은 거래 장부·창을 써요. 모든 건물은 코드로 그린 모형이에요.
import * as THREE from 'three';
import { makeMat, disposeModel } from './gfx.js';
import { ITEMS } from './items.js';
import { shopProps, goodsMesh } from './market-props.js';
import { poolStalls } from './stall-pool.js';
import { buildPriceBoard } from './price-board.js';
import { createVisitors } from './market-visitors.js';
import { PLAZA } from './solids.js';
import { townModel } from './house.js';
import { createDress, awningMesh, heaps, paved, tiledEave } from './market-dress.js';

export const GMARKET = { x: 2400, z: 0 };
export const GM_BOUNDS = { minX: GMARKET.x - 17, maxX: GMARKET.x + 17, minZ: -22, maxZ: 38.5 };
export const GM_SPAWN = { x: GMARKET.x, z: 35.5 };           // 입구(남쪽)
const SELLERS = 12, CROP_COLOR = { corn: '#f2c94c', potato: '#b88a5a', cabbage: '#8fc46a', cucumber: '#4f9a3a', pumpkin: '#e8872b', carrot: '#ee7d2a', garlic: '#efe8d8', spinach: '#3f8a3a', greenonion: '#a9cf7a' };
const SHUTTER = ['#3f7fbf', '#d9534f', '#4f9a6a', '#e0a83a', '#8a6bc9', '#4fb59a'];
const SHIRTS = ['#4f8fd9', '#9a6bd9', '#d9a84a', '#4fb59a', '#d96b8f', '#7a8a96', '#c8554a'];
const SHOUTS = ['어서 오세요~ 싸게 드려요!', '오늘 들어온 거예요, 싱싱해요!', '사장님, 이거 얼마예요?', '덤으로 하나 더 드릴게요', '떨이예요 떨이!', '카드도 돼요~'];
// 골목 양쪽 가게: 왼쪽 줄(-x)과 오른쪽 줄(+x), 북쪽부터
const SHOPS = { '-1': ['수산물', '과일', '정육', '떡집', '분식', '건어물', '반찬', '튀김'], 1: ['채소', '옷가게', '신발', '잡화', '과일', '수산물', '떡집', '분식'] };
const SHOP_Z = (i) => -19.4 + i * 4.4;
const mat = makeMat;
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };

export function createGMarket(scene, createCharacter) {
  const root = new THREE.Group(); root.position.set(GMARKET.x, 0, GMARKET.z);
  const labelsEl = document.getElementById('labels'), tags = [];
  const tag = (text, pos, cls = 'tag sign') => { const el = document.createElement('div'); el.className = cls; el.textContent = text; el.style.display = 'none'; labelsEl.appendChild(el); const t = { el, pos, always: false, text }; tags.push(t); return t; };
  const flat = (w, d, color, y, z = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color, { roughness: 1, metalness: 0 })); m.rotation.x = -Math.PI / 2; m.position.set(0, y, z); m.receiveShadow = m.userData.plain = true; root.add(m); return m; };
  const ground = flat(140, 140, '#8f9296', 0, 8);             // 바깥 아스팔트
  flat(11.4, 36, '#b9b4a8', 0.02, -4.5);                     // 시장 골목 바닥(보도블록)
  flat(34, 22, '#cfc7b4', 0.02, 25);                         // 입구 앞 공터

  // 줄지은 가게 (천장 없이 벽·셔터·간판·차양) + 가게에 맞는 진열 상품
  const shades = [];
  for (const side of [-1, 1]) {
    SHOPS[side].forEach((name, i) => {
      const z = SHOP_Z(i), g = new THREE.Group();
      g.add(box(0.6, 4.2, 4.2, mat('#d9d2c4'), 0, 2.1, 0));
      g.add(box(0.1, 2.6, 3.4, mat(SHUTTER[(i + (side > 0 ? 3 : 0)) % SHUTTER.length]), -side * 0.35, 1.5, 0));
      g.add(box(0.2, 0.7, 3.6, mat('#f4efe2'), -side * 0.4, 3.3, 0));
      g.add(box(1.0, 0.5, 3.3, mat('#d9534f'), -side * 0.75, 3.0, 0).rotateZ(-side * 0.35));   // 차양
      g.children.at(-1).userData.plain = true; shades.push([side, z, SHUTTER[(i + (side > 0 ? 3 : 0)) % SHUTTER.length]]);
      g.position.set(side * 8.2, 0, z); root.add(g);
      const d = shopProps(name); d.position.set(side * 6.9, 0, z); d.rotation.y = -side * Math.PI / 2; d.scale.setScalar(1.15); root.add(d);
      tag(name, new THREE.Vector3(side * 7.4, 3.9, z)).always = true;
    });
  }

  // 사무소(거래소): 골목 어귀 왼쪽 컨테이너 부스
  const ox = -7.4, oz = 15;
  const office = new THREE.Group(); office.add(box(2.4, 2.4, 1.8, mat('#e8e2d0'), 0, 1.2, 0), box(2.6, 0.2, 2.0, mat('#3f7fbf'), 0, 2.5, 0), box(1.2, 0.8, 0.06, mat('#a9cbe0'), 0, 1.5, 0.92));
  office.position.set(ox, 0, oz); root.add(office); for (const m of office.children) m.userData.plain = true;      // 품질 '보통'·'높음'에서는 규칙으로 지은 건물(town-rules.js)이 대신 선다
  tag('🛒 시장 거래소', new THREE.Vector3(ox, 3.5, oz)).far = true;
  // 거래소 앞의 중년 장인. 가까이 가면 손을 흔들며 말을 건다
  const master = createCharacter({ shirt: '#4a5a52', hat: false, hair: '#8f8a82', scale: 1.05, artisan: true }), MASTER = [ox + 1.65, oz + 0.8];
  master.root.position.set(MASTER[0], 0, MASTER[1]); root.add(master.root);
  const greet = tag('', new THREE.Vector3(MASTER[0], 2.6, MASTER[1]), 'tag speech talk');

  // 시세 게시판과 안내원: 골목 어귀 오른쪽
  const board = buildPriceBoard(createCharacter, 'general', 7.6, 14.6); root.add(board.group);
  tag('📋 시세 안내', board.tagPos).far = true;

  // 입구 아치 간판: 골목이 시작되는 자리
  const gz = 14;
  for (const sx of [-1, 1]) root.add(box(0.3, 5.6, 0.3, mat('#b8453d'), sx * 5.6, 2.8, gz));
  const beam = new THREE.Group(); beam.add(box(11.6, 1.3, 0.3, mat('#b8453d'), 0, 5.6, gz), box(10, 0.9, 0.34, mat('#f4efe2'), 0, 5.6, gz)); root.add(beam);
  const GATE = '🛒 홍천 시장 · 오늘도 열렸어요', gate = tag(GATE, new THREE.Vector3(0, 6.6, gz)); gate.far = true;

  // 공터 좌판 12곳: 거래소에서 물건을 내놓은 사람마다 하나씩 생기고, 다 팔리면 사라져요
  const vendors = [], sellers = [];
  PLAZA.slice(0, SELLERS).forEach(([lx, lz], i) => {
    const st = new THREE.Group();
    st.add(box(3.2, 0.8, 1.3, mat('#9a7448'), 0, 0.4, 0), box(3.3, 0.06, 1.4, mat('#4f9a6a'), 0, 0.83, 0));
    const goods = new THREE.Group(); st.add(goods);
    for (const sx of [-1.5, 1.5]) st.add(box(0.08, 2.3, 0.08, mat('#6e5232'), sx, 1.15, -0.6));
    const top = box(3.6, 0.08, 1.9, mat(SHUTTER[i % SHUTTER.length]), 0, 2.3, -0.1); top.userData.plain = true; st.add(top);
    st.position.set(lx, 0, lz); st.visible = false; root.add(st);
    const ch = createCharacter({ shirt: SHIRTS[i % SHIRTS.length], hat: i % 2 === 0, hair: '#3a332c' });
    ch.root.position.set(lx, 0, lz - 1.0); ch.root.visible = false; root.add(ch.root); vendors.push(ch);
    const t = tag('', new THREE.Vector3(lx, 3.2, lz)); t.stall = true;
    sellers.push({ st, goods, tag: t, sig: '', vendor: ch });
  });
  // 오가는 손님 (골목과 공터 가운데 길을 따라 위아래로)
  const shoppers = [0, 3, 6, 9, 12, -2, -10, -16, 20, 26, 31].map((z0, i) => {
    const ch = createCharacter({ shirt: SHIRTS[(i + 2) % SHIRTS.length], hat: i % 3 === 0, hair: i % 3 ? '#2f2a26' : null });
    ch.root.position.set(-1 + (i % 3), 0, z0); root.add(ch.root); return { ch, dir: i % 2 ? 1 : -1, speed: 0.8 + (i % 3) * 0.3 };
  });
  const visitors = createVisitors(root, createCharacter, tag, [[-0.9, 31, -0.9, -4], [4.2, 13, 4.2, -19], [0.9, 31, 0.9, 6], [-4.2, -19, -4.2, 13]]);   // 가족과 아이들
  const shouts = [0, 1, 2, 3].map((i, k) => { const p = vendors[i].root.position; return { t: tag('', new THREE.Vector3(p.x, 2.7, p.z), 'tag speech'), ch: vendors[i], next: 0.5 + k * 1.5, until: 0 }; });

  scene.add(root);
  root.traverse((m) => { if (m.isMesh && m !== ground) m.castShadow = true; });
  // 품질 '보통'·'높음'의 모습: 보도블록, 줄무늬 차양, 가게 지붕의 기와 처마, 좌판 천막
  const plain = []; root.traverse((m) => { if (m.userData.plain) plain.push(m); });
  const covers = [], dress = createDress(root, 'gmarket', plain, (g) => {
    const booth = townModel('gmoffice', false); booth.position.set(ox, 0, oz); g.add(booth);
    g.add(paved('#c4bdae', 11.4, 36, -4.5), paved('#d2c6ae', 34, 22, 25));
    for (const [side, z, color] of shades) { const a = awningMesh({ w: 3.7, back: [2.95, 0], front: [2.55, 1.35], stripes: 9 }, color); a.position.set(side * 7.9, 0, z); a.rotation.y = -side * Math.PI / 2; g.add(a); }
    for (const side of [-1, 1]) for (const [turn, deep] of [[-side, 1.1], [side, 0.8]]) { const e = tiledEave(35.4, deep, 0.5), h = new THREE.Group(); e.position.set(0, 4.45, deep / 2); h.add(e); h.position.set(side * 8.2, 0, -4); h.rotation.y = turn * Math.PI / 2; g.add(h); }
  });
  let clock = 0;
  function update(dt, near) {
    clock += dt;
    visitors(dt, { x: near.x - GMARKET.x, z: near.z - GMARKET.z });
    for (const ch of vendors) if (ch.root.visible) ch.update(dt, 0);
    board.update(dt); master.update(dt, 0);
    beam.visible = near.z - GMARKET.z > gz; gate.text = beam.visible ? GATE : '';      // 골목 안에서는 간판이 뒤따르는 카메라와 캐릭터 사이를 가리므로 숨긴다
    const close = Math.hypot(near.x - GMARKET.x - MASTER[0], near.z - GMARKET.z - MASTER[1]) < 6;
    if (close && !greet.text) master.wave();
    greet.text = close ? '어서 오시게. 내 눈은 못 속이지, 좋은 물건은 제값 쳐 주겠네!' : '';
    for (const s of shoppers) {
      const p = s.ch.root.position; p.z += s.dir * s.speed * dt;
      if (p.z > 33 || p.z < -19) { s.dir = -s.dir; p.z = Math.max(-19, Math.min(33, p.z)); }
      s.ch.root.rotation.y = s.dir > 0 ? 0 : Math.PI; s.ch.update(dt, 0.8);
    }
    for (const s of shouts) {
      if (!s.ch.root.visible) { s.t.text = ''; continue; }
      if ((s.next -= dt) <= 0) { s.next = 5 + Math.random() * 6; s.until = clock + 2.6; s.t.text = SHOUTS[Math.floor(Math.random() * SHOUTS.length)]; s.ch.wave(); }
      else if (s.until < clock) s.t.text = '';
    }
  }
  function setStalls(listings) {
    const { slots, rest } = poolStalls(listings, SELLERS);
    sellers.forEach((s, i) => {
      const sl = slots[i], who = sl?.who, mine = !!sl?.mine, ls = sl ? sl.ls : [], more = i === SELLERS - 1 ? rest : 0;
      const sig = JSON.stringify([who, ls.map((l) => [l.id, l.grade, l.qty, l.price]), more]);
      if (sig === s.sig) return; s.sig = sig; disposeModel(s.goods); s.goods.clear();
      s.st.visible = s.vendor.root.visible = !!who;
      ls.slice(0, 5).forEach((l, j) => {
        const x = -1.2 + j * 0.62, h = 0.06 + Math.min(l.qty, 30) * 0.012;
        const crate = box(0.54, 0.22, 0.5, mat('#6e5232'), x, 0.95, 0.1), g = goodsMesh(l, ITEMS[l.id], CROP_COLOR, h);
        if (dress.on && g.isMesh) { g.geometry.dispose(); g.material.dispose(); s.goods.add(crate, heaps([{ id: l.id, n: Math.min(l.qty, 30) / 2, x, y: 1.08, z: 0.1 }], CROP_COLOR)); return; }
        g.position.set(x, 1.06 + (g.isMesh ? h / 2 : 0.05), 0.1); g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
        s.goods.add(crate, g);
      });
      dress.paint(s.goods);
      s.tag.text = !who ? '' : `${mine ? '⭐ 내 좌판' : `🛒 ${who}`} · ${ls.map((l) => `${ITEMS[l.id]?.emoji ?? '📦'}${l.qty}`).join(' ')}${more > 0 ? ` (외 ${more}명)` : ''}`;
    });
  }
  const v = new THREE.Vector3();
  function updateLabels(camera, show, near) {
    for (const t of tags) {
      const p = v.set(GMARKET.x + t.pos.x, t.pos.y, GMARKET.z + t.pos.z);
      const dist = Math.hypot(p.x - near.x, p.z - near.z), wanted = show && dist < (t.far ? 26 : t.always ? 16 : 14);
      if (t.el.textContent !== t.text) t.el.textContent = t.text;
      p.project(camera);
      const vis = wanted && t.text && p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1;
      t.el.style.display = vis ? '' : 'none';
      if (vis) t.el.style.transform = `translate(-50%, -100%) translate(${(p.x * 0.5 + 0.5) * window.innerWidth}px, ${(-p.y * 0.5 + 0.5) * window.innerHeight}px)`;
    }
  }
  function enter() {
    const was = dress.on; dress.enter(); if (was === dress.on) return;
    if (dress.on && !covers.length) sellers.forEach((s, i) => { const a = awningMesh({ w: 3.7, back: [2.42, -1.05], front: [2.14, 0.9] }, SHUTTER[i % SHUTTER.length]); a.castShadow = a.receiveShadow = true; s.st.add(a); covers.push(a); });
    for (const a of covers) a.visible = dress.on;
    for (const s of sellers) s.sig = '';      // 품질이 바뀌었으면 좌판 물건도 다시 놓는다
  }
  return { enter, setStalls, updateLabels, update, ground, get stalls() { return sellers.map((s) => s.st.visible); }, board: { group: board.group, x: GMARKET.x + board.front.x, z: GMARKET.z + board.front.z }, office: { x: GMARKET.x + ox, z: GMARKET.z + oz + 1.6 } };
}
