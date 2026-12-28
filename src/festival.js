// 🧊 홍천강 꽁꽁축제 낚시터 장면: 얼음판 왼쪽 60%는 바둑판 얼음구멍(낚시), 오른쪽 40%는 맛거리 시장(fest-market.js)이에요.
// 별도 마당(x=1600)에 코드로 그린 모형이에요(실제 축제장과 같지 않아요). 계절과 상관없이 늘 열려요.
// 이웃 낚시꾼 10명은 가상 인물이고, 가끔 "잡았다!" 하고 외쳐요. 마스코트·로고는 쓰지 않았어요.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { makeSign } from './signs.js';
import { buildStall, createFestMarket } from './fest-market.js';
import { FEST_GATE, FEST_GEAR } from './solids.js';

export const FEST = { cx: 1600, cz: 0 };
export const FEST_BOUNDS = { minX: FEST.cx - 29, maxX: FEST.cx + 29, minZ: -22, maxZ: 30 };
const GRID = { cols: 10, rows: 8, step: 3.4, x: -11.7, z: -0.3 };      // 10×8 = 80칸에서 매점 자리 6칸을 빼 74개
export const FEST_HOLES = Array.from({ length: GRID.cols * GRID.rows }, (_, i) => [
  GRID.x + (i % GRID.cols - (GRID.cols - 1) / 2) * GRID.step, GRID.z + (Math.floor(i / GRID.cols) - (GRID.rows - 1) / 2) * GRID.step * 1.15,
]).filter(([x, z]) => Math.abs(x - FEST_GEAR[0]) > 5 || Math.abs(z - FEST_GEAR[1]) > 4);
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

export function createFestival(scene, createCharacter, player, gear) {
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
  for (const [x, z] of FEST_HOLES) {
    const rim = new THREE.Mesh(new THREE.CircleGeometry(0.55, 14), rimM); rim.rotation.x = -Math.PI / 2; rim.position.set(x, 0.015, z);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.38, 14), holeM); hole.rotation.x = -Math.PI / 2; hole.position.set(x, 0.025, z);
    root.add(rim, hole);
    holes.push({ x: FEST.cx + x, z: FEST.cz + z, lx: x, lz: z, npc: -1, i: holes.length });
  }

  // 입구 아치(남쪽)와 매점 천막(북쪽)
  const gate = new THREE.Group(); gate.position.set(FEST_GATE[0], 0, FEST_GATE[1]); root.add(gate);      // 카메라 앞을 가리면 main.js 가 통째로 숨긴다
  const posts = [-1, 1].map((sx) => { const pt = box(0.3, 4.2, 0.3, mat('#6e5232'), sx * 5, 2.1, 0); gate.add(pt); return pt; });
  const bar = box(10.6, 1.1, 0.25, mat('#2f78c0'), 0, 4.3, 0);
  gate.add(bar);
  // 현수막: 축제 포스터(assets/images/festival-poster.jpg)를 원본 비율 그대로 크게 건다. 그림이 없으면 위의 파란 천이 그대로 보여요.
  new THREE.TextureLoader().load('./assets/images/festival-poster.jpg', (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    const w = 12, h = w * tex.image.height / tex.image.width, bottom = 2.6;   // 폭 12m, 높이는 그림 비율대로, 아래는 지나다닐 수 있게 2.6m 위
    for (const side of [0, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      m.position.set(0, bottom + h / 2, side ? -0.16 : 0.16); m.rotation.y = side ? Math.PI : 0;
      gate.add(m);
    }
    gate.remove(bar);
    posts.forEach((pt, i) => { pt.scale.y = (bottom + h) / 4.2; pt.position.y = (bottom + h) / 2; pt.position.x = (i ? 1 : -1) * 6.15; });
  });
  const iceShop = buildStall('#3a7fc0'); iceShop.position.set(FEST_GEAR[0], 0, FEST_GEAR[1]); root.add(iceShop);
  for (let i = 0; i < 4; i++) iceShop.add(box(0.1, 1.3, 0.1, mat('#2f5d50'), -1.5 + i * 0.5, 1.3, 0.3));          // 걸려 있는 낚싯대
  const gearSign = makeSign('매점', { w: 4.4, h: 1.3, bg: '#2f78c0' }); gearSign.position.set(0, 4.1, -0.1); iceShop.add(gearSign);
  addTag('🧊 낚시용품', FEST_GEAR[0], 5.2, FEST_GEAR[1]).hut = iceShop;
  const market = createFestMarket(root, player, createCharacter, gear);
  const shops = { ice: { x: FEST.cx + FEST_GEAR[0], z: FEST.cz + FEST_GEAR[1] + 1.8 } };

  // 낚시꾼 NPC 10명: 모두 두꺼운 패딩을 입고 곁에 난로를 두고 앉아 있다.
  // 가끔 "잘 안나오네…" 하며 일어나 다른 자리로 옮기고, 세 명은 아이들과 함께 와서 오손도손 앉아 있다.
  const FAMILY = { 1: 2, 4: 1, 8: 2 };                         // 낚시꾼 번호 → 함께 온 아이 수
  const KID_LOOKS = [{ shirt: '#e86a8a', hair: '#3a2a1c', hat: false, scale: 0.6, padded: true, hood: '#f2c94c' }, { shirt: '#4fa0d9', hair: '#2b2b2b', hat: false, scale: 0.55, padded: true, hood: '#d9453a' }];
  const KID_TALK = ['아빠~! 빨리 잡아줘~', '추워~ 집에 가자', '우와 얼음이 반짝여요!', '손 시려워… 그래도 재밌다', '아빠 아직이야?', '호호~ 입김 나온다', '나도 한 마리 잡을래!', '코가 얼얼해요', '엄마가 싸준 따뜻한 거 먹고 싶어'];
  const DAD_TALK = ['조금만 기다려~', '아빠가 큰 거 잡아줄게!', '난로 옆에 붙어 있어~'];
  const STUCK = ['잘 안나오네…', '여긴 입질이 없네', '오늘은 꽝인가…'];
  const glowMats = [];
  function makeStove(x, z) {
    const g = new THREE.Group();
    g.add(box(0.52, 0.55, 0.52, mat('#3d3d3d'), 0, 0.28, 0), box(0.12, 0.5, 0.12, mat('#2b2b2b'), 0.15, 0.8, 0.1));
    const gm = new THREE.MeshBasicMaterial({ color: '#ff8a2a' }); glowMats.push(gm);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.2), gm); door.position.set(0, 0.28, 0.27); g.add(door);
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.2, 10), gm); top.rotation.x = -Math.PI / 2; top.position.set(-0.05, 0.57, -0.05); g.add(top);
    g.position.set(x, 0, z); root.add(g); return g;
  }
  const npcs = [], taken = new Set();
  const seatOf = (h, side) => ({ x: h.lx, z: h.lz + 1.2 * side });
  for (let k = 0; k < LOOKS.length; k++) {
    let hi; do { hi = Math.floor(rand() * holes.length); } while (taken.has(hi) || holes[hi].lz > 10);
    taken.add(hi); holes[hi].npc = k;
    const look = { ...LOOKS[k], padded: true, hood: LOOKS[k].hat ? null : ['#c0453a', '#3a6fb0', '#4f9a6a', '#7a5fa0'][k % 4] };
    const h = holes[hi], ch = createCharacter(look);
    const side = k % 2 ? 1 : -1, sp = seatOf(h, side);
    ch.root.position.set(sp.x, 0, sp.z); ch.root.rotation.y = side > 0 ? Math.PI : 0;   // 구멍을 바라보고 앉는다
    ch.sit(true); ch.setTool('rod'); root.add(ch.root);
    const bucket = box(0.7, 0.3, 0.7, mat('#4a90c8'), sp.x + 0.9, 0.15, sp.z); root.add(bucket);      // 양동이
    const stove = makeStove(sp.x - 0.95, sp.z);                                                      // 난로
    const t = addTag('', sp.x, 2.6, sp.z, 'tag player-tag');
    const n = { k, ch, tag: t, next: 4 + rand() * 12, hole: h, side, bucket, stove, state: 'sit', wait: 0, stuck: FAMILY[k] ? Infinity : 25 + rand() * 55, kids: [], tgt: null, dad: !!FAMILY[k] };
    for (let c = 0; c < (FAMILY[k] || 0); c++) {                                                      // 아이들이 아빠 곁에 오손도손
      const kid = createCharacter(KID_LOOKS[c % 2]), kx = sp.x + 1.65 + c * 0.85;
      kid.root.position.set(kx, 0, sp.z + 0.05); kid.root.rotation.y = side > 0 ? Math.PI : 0; kid.sit(true); root.add(kid.root);
      const kt = addTag('', kx, 1.9, sp.z, 'tag player-tag');
      n.kids.push({ ch: kid, tag: kt, next: 3 + rand() * 9 });
    }
    npcs.push(n);
  }
  const v = new THREE.Vector3();
  const free = (h) => h.npc < 0;
  let clock = 0;
  return {
    root, holes, shops, npcs, gate, market, huts: [iceShop],
    get ground() { return ice; },
    spawn: { x: FEST.cx + FEST_GATE[0], z: FEST.cz + 17 },      // 낚시터와 시장 사이 길: 왼쪽에 얼음구멍, 오른쪽에 시장이 보인다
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
      for (const g of glowMats) g.color.setHSL(0.07 + 0.015 * Math.sin(clock * 9), 1, 0.5 + 0.08 * Math.sin(clock * 13));   // 난로 불빛이 일렁여요
      for (const n of npcs) {
        const R = n.ch.root.position;
        if (n.state === 'walk') {
          const dx = n.tgt.x - R.x, dz = n.tgt.z - R.z, d = Math.hypot(dx, dz), step = Math.min(d, 2.3 * dt);
          if (d < 0.05) {
            n.state = 'sit'; R.set(n.tgt.x, 0, n.tgt.z); n.ch.root.rotation.y = n.side > 0 ? Math.PI : 0; n.ch.sit(true);
            n.bucket.position.set(R.x + 0.9, 0.15, R.z); n.stove.position.set(R.x - 0.95, 0, R.z); n.stuck = 30 + Math.random() * 60; n.next = 3;
          } else { R.x += dx / d * step; R.z += dz / d * step; n.ch.root.rotation.y = Math.atan2(dx, dz); n.ch.update(dt, 0.7); n.bucket.position.set(R.x + 0.5, 0.15, R.z); n.stove.position.set(R.x - 0.5, 0, R.z); }
        } else {
          n.ch.update(dt, 0);
          if (n.state === 'sit') {
            n.stuck -= dt;
            if (n.stuck <= 0 && n.hole) {                                // 입질이 없어서 자리를 옮기고 싶어졌다
              n.state = 'say'; n.wait = 2.6; n.tag.text = STUCK[Math.floor(Math.random() * STUCK.length)]; n.tag.until = clock + 2.6;
            }
          } else if (n.state === 'say') {
            n.wait -= dt;
            if (n.wait <= 0) {
              const cands = holes.filter((h) => h.npc < 0 && !h.mine && h.lz <= 10 && Math.hypot(h.lx - n.hole.lx, h.lz - n.hole.lz) > 4);
              if (!cands.length) { n.state = 'sit'; n.stuck = 40; }
              else { const nh = cands[Math.floor(Math.random() * cands.length)]; n.hole.npc = -1; nh.npc = n.k; n.hole = nh; n.tgt = seatOf(nh, n.side); n.ch.sit(false); n.state = 'rise'; n.wait = 0.5; }
            }
          } else if (n.state === 'rise') { n.wait -= dt; if (n.wait <= 0) n.state = 'walk'; }
        }
        n.tag.p.set(FEST.cx + R.x, 2.6, FEST.cz + R.z);
        n.next -= dt;
        if (n.next <= 0 && (n.state === 'sit')) { n.next = 9 + Math.random() * 16; const pool = n.dad ? DAD_TALK : CHEERS; n.tag.text = pool[Math.floor(Math.random() * pool.length)]; n.tag.until = clock + 2.4; n.ch.wave(); }
        for (const kd of n.kids) {
          kd.ch.update(dt, 0); kd.next -= dt;
          if (kd.next <= 0) { kd.next = 6 + Math.random() * 9; kd.tag.text = KID_TALK[Math.floor(Math.random() * KID_TALK.length)]; kd.tag.until = clock + 3.4; kd.ch.wave(); }
        }
      }
    },
    updateLabels(camera, show, near) {
      for (const t of tags) {
        const timed = t.el.classList.contains('player-tag');
        const on = show && (!timed || t.until > clock) && Math.hypot(t.p.x - near.x, t.p.z - near.z) < (timed ? 26 : 45);
        if (t.el.textContent !== t.text) t.el.textContent = t.text;
        v.copy(t.p).project(camera);
        const vis = on && t.text && t.hut?.visible !== false && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
        t.el.style.display = vis ? '' : 'none';
        if (vis) t.el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
      }
    },
  };
}
