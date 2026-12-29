// 🏞️ 홍천강 낚시터 장면(하류·중류·상류): 별도 마당(x=1200)에 강과 둑을 코드로 그린다. 실제 지형이 아니라 분위기만 본뜬 모형이에요.
// 강은 가운데 선을 따라 굽이치는 띠 모양이고 inWater(x, z)로 물인지 안다. 땅은 평평(높이 0), 물은 살짝 낮게 흐른다.
import * as THREE from 'three';
import { covers } from './fishing-rules.js';
import { makeSign } from './signs.js';
import { makeMat, instanced } from './gfx.js';
import { riffleAt, poolAt, ZONE } from './sogari-den-rules.js';
import { REACH, X0, X1, midOf, halfOf, edgeOf, layout, riverGrid, bedDepth, CHEST, solidsIn } from './fish-river-rules.js';
import { stonyAt } from './lure-rules.js';
import { SCENE, EDGE, farMid, barAt, extendGrid, scenery, blockers } from './river-scenery-rules.js';
import { buildScenery } from './river-scenery.js';
import { waterAmount, flowWater } from './water.js';
import { boulder, rockNormal } from './rock.js';
import { fractalTree } from './tree.js';
import { SEEDS, random } from './tree-rules.js';
import { textured, groundUv } from './texture.js';
import { groundTile, pathTile, woodTile, tileNoise } from './texture-rules.js';

export const FR = { cx: 1200, cz: 0 };
export const FR_BOUNDS = { minX: FR.cx - 78, maxX: FR.cx + 78, minZ: -52, maxZ: 64 };
const mat = makeMat;
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };

// 품질 '보통'·'높음'의 재질과 모형. 낚시터에 처음 들어갈 때 한 번만 만들어 세 구간이 함께 쓴다
let kit = null;
export function makeKit() {
  if (kit) return kit;
  const grain = { normalMap: rockNormal(), vertexColors: true }, leafy = (c) => makeMat(c, { vertexColors: true, side: THREE.DoubleSide }), tree = (kind, seeds) => seeds.map((n) => fractalTree(kind, n, 2));
  return kit = {
    soil: textured(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), groundTile),
    shore: textured(makeMat('#c2ae82', { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), pathTile),
    rock: makeMat('#9a978c', grain), bark: makeMat('#6b503a', grain), pine: leafy('#3f6b45'), round: leafy('#6f9a45'), wood: textured(makeMat('#d9c59a'), woodTile), plank: textured(makeMat('#9a7448'), woodTile),
    pines: tree('pine', SEEDS.pine), rounds: tree('round', SEEDS.round.slice(0, 2)),
  };
}

// 나무 심기: 한 그루씩 숨길 수 있게 원래 모습을 적어 두고, 숨기기 전에 범위를 재서 화면 밖이면 그리지 않게 한다 (내 농장도 쓴다)
const woods = (m, trees) => { m.userData.trees = trees; m.userData.full = m.instanceMatrix.array.slice(); m.computeBoundingSphere(); return m; };
export function plantTrees(g, bark, models, leaf, list, wide, high, sink) {
  const shared = (m) => { m.userData.shared = true; return m; };
  models.forEach((m, i) => { const mine = list.filter((_, n) => n % models.length === i), own = mine.map((t) => ({ x: t.x, y: -sink * t.k, z: t.z, s: [t.k * wide, t.k * high, t.k * wide], r: t.r })); if (own.length) g.add(woods(shared(instanced(m.wood, bark, own)), mine), woods(shared(instanced(m.leaf, leaf, own)), mine)); });
}
// 카메라 c 와 사람 w 사이의 나무를 숨긴다
export function hideTrees(children, c, w) {
  for (const m of children) {
    const { trees, full } = m.userData; if (!trees) continue;
    const hid = m.userData.hid ??= trees.map(() => false); let changed = false;
    trees.forEach((t, i) => {
      const hide = Math.hypot(t.x - c.x, t.z - c.z) < 3 * t.k || covers(c, w, t, 1.7 * t.k, 6 * t.k); if (hide === hid[i]) return;
      hid[i] = hide; changed = true; const a = m.instanceMatrix.array; for (let q = 0; q < 16; q++) a[i * 16 + q] = hide && q < 12 ? 0 : full[i * 16 + q];
    });
    if (changed) m.instanceMatrix.needsUpdate = true;
  }
}

export function createFishRiver(scene) {
  const root = new THREE.Group(); root.position.set(FR.cx, 0, FR.cz); scene.add(root);
  let reach = 'mid', R = REACH.mid, content = null, waterTex = null, live = null;
  const labelsEl = document.getElementById('labels');
  let tags = [], clock = 0;
  const zc = (lx) => midOf(R, lx), hwAt = (lx) => halfOf(R, lx);
  const inWaterLocal = (lx, lz, pad = 0) => edgeOf(R, lx, lz) < pad;
  const inWater = (x, z, pad = 0) => inWaterLocal(x - FR.cx, z - FR.cz, pad);

  function clearContent() {
    if (!content) return;
    root.remove(content);
    // 세 구간이 함께 쓰는 재질과 나무 모형(kit)만 남기고 모두 치운다
    const keep = new Set(Object.values(kit ?? {})); live = waterTex = null;
    content.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (!o.material) return; if (!o.userData.shared) o.geometry.dispose(); if (!keep.has(o.material)) { o.material.map?.dispose(); o.material.dispose(); } });
    tags.forEach((t) => t.el.remove()); tags = [];
    content = null;
  }
  function addTag(text, lx, y, lz, hut) {
    const el = document.createElement('div'); el.className = 'tag sign'; el.textContent = text; el.style.display = 'none'; labelsEl.appendChild(el);
    tags.push({ el, p: new THREE.Vector3(FR.cx + lx, y, FR.cz + lz), hut });
  }

  // detail: 그래픽 품질에 맞춘 세밀함. 0 이면 간단한 그림
  let drawn = '';
  function show(id, detail = waterAmount()) {
    const next = REACH[id] ? id : 'mid', key = `${next} ${detail > 0}`; if (key === drawn) return;      // 같은 구간을 다시 찾으면 그려 둔 것을 그대로 쓴다
    clearContent(); drawn = key;
    reach = next; R = REACH[reach];
    const g = new THREE.Group(); content = g; root.add(g);
    const at = layout(reach); spots = at.spots; rocks = at.rocks; solids = [...solidsIn(at), ...(detail && SCENE[reach] ? blockers(scenery(reach)) : [])].map((o) => ({ x: FR.cx + o.x, z: FR.cz + o.z, r: o.r }));
    if (detail) buildFine(g, at); else buildPlain(g, at);
    // 남쪽 둑 낚시 자리: 낚시터 매점(오두막)과 안내판
    const hx = -14, hz = zc(hx) + hwAt(hx) + 7;
    const hut = new THREE.Group();
    hut.add(box(4, 2.4, 3, detail ? kit.wood : mat('#d9c59a'), 0, 1.2, 0), box(4.8, 0.25, 3.8, mat('#7a4f3a'), 0, 2.5, 0.2), box(1.2, 1.6, 0.08, mat('#6e5232'), -0.8, 0.8, 1.52), box(1.3, 0.9, 0.08, mat('#a9cbe0'), 0.9, 1.4, 1.52));
    for (const sx of [-1, 1]) hut.add(box(0.1, 2.4, 0.1, mat('#6e5232'), sx * 2.3, 1.2, 2.2));
    hut.add(box(4.8, 0.12, 1.6, mat('#e0a83a'), 0, 2.4, 2.2));
    hut.add(box(1.8, 0.8, 0.6, detail ? kit.plank : mat('#9a7448'), 0, 0.4, 2.1));      // 계산대
    const sign = makeSign('민물전문낚시점', { w: 5, h: 1.2, bg: '#2f6f4f' }); sign.position.set(0, 3.6, 0.5); hut.add(sign);
    for (const sx of [-2.2, 2.2]) hut.add(box(0.12, 1.2, 0.12, mat('#6e5232'), sx, 3.05, 0.5));          // 간판 받침대
    hut.position.set(hx, 0, hz); g.add(hut); huts = [hut];
    addTag(`🎣 ${R.name} 매점`, hx, 5.4, hz, hut);
    // 물자리 이름표: 소·상목·여울·하목. 쏘가리를 가리지 않게 물가 쪽에 단다
    at.spots.filter((d, i) => d.zone === 'pool' || at.spots.findIndex((o) => o.zone === d.zone) === i).forEach((d) => addTag(ZONE[d.zone], d.x - 3, 0.5, zc(d.x - 3) + 0.74 * hwAt(d.x - 3)));
    shop = { x: FR.cx + hx, z: FR.cz + hz + 3.4 };
    spawn = { x: FR.cx - 8, z: FR.cz + zc(-8) + hwAt(-8) + 3.5 };
  }
  let huts = [], spots = [], rocks = [], solids = [], shop = { x: FR.cx, z: FR.cz + 12 }, spawn = { x: FR.cx, z: FR.cz + 12 };
  const bankMid = (x) => (SCENE[reach] ? farMid(reach, x) : zc(x)), bar = (x, s) => (SCENE[reach] ? barAt(reach, x, s) : 0);
  // 띠 모양: 물가 선을 따라 z 가 from(x) 에서 to(x) 까지
  function strip(from, to, y) {
    const end = SCENE[reach] ? EDGE.water : X1, N = Math.round(end * 1.27), pos = [], uv = [], idx = [];      // 둘레를 꾸민 강은 산굽이까지 잇는다
    for (let i = 0; i <= N; i++) { const x = end * (2 * i / N - 1); pos.push(x, y, from(x), x, y, to(x)); uv.push(0, x / 6, 1, x / 6); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
  }
  const stone = (o) => ({ x: o.x, y: o.wet ? 0.1 : 0.2, z: o.z, s: [o.k, o.k * 0.85, o.k], r: o.r });
  // 간단한 그림 (품질 '낮음', 그리고 게임을 켤 때)
  function buildPlain(g, at) {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(190, 200), mat(R.grass)); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 6); ground.receiveShadow = true; ground.userData.ground = true; g.add(ground);
    const cv = document.createElement('canvas'), rand = random(29); cv.width = cv.height = 128;
    const c2 = cv.getContext('2d'); c2.fillStyle = R.water; c2.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 26; i++) { c2.strokeStyle = `rgba(255,255,255,${0.15 + 0.2 * rand()})`; c2.lineWidth = 2; const y = rand() * 128, x = rand() * 128; c2.beginPath(); c2.moveTo(x, y); c2.quadraticCurveTo(x + 14, y - 5, x + 30, y); c2.stroke(); }
    waterTex = new THREE.CanvasTexture(cv); waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping; waterTex.colorSpace = THREE.SRGBColorSpace;
    const wg = strip((x) => bankMid(x) - hwAt(x), (x) => bankMid(x) + hwAt(x), 0.03), uv = wg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (i >> 1) * 0.5, i % 2);
    const tint = []; for (let i = 0; i < uv.count; i++) { const x = wg.attributes.position.getX(i), f = riffleAt(reach, x), d = poolAt(reach, x); tint.push(1 + 0.3 * f - 0.4 * d, 1 + 0.22 * f - 0.28 * d, 1 + 0.18 * f - 0.18 * d); } wg.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));      // 여울은 밝고 소는 짙다
    const water = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ map: waterTex, vertexColors: true, roughness: 0.25, transparent: true, opacity: 0.93 })); water.userData.water = true; g.add(water);
    for (const s of [-1, 1]) g.add(new THREE.Mesh(strip((x) => bankMid(x) + s * hwAt(x), (x) => bankMid(x) + s * (hwAt(x) + 1.2 + bar(x, s)), 0.02), mat('#b8a57a', { side: THREE.DoubleSide })));
    g.add(instanced(new THREE.DodecahedronGeometry(1, 0), mat('#9a978c'), at.rocks.map(stone)));
    g.add(instanced(new THREE.BoxGeometry(1, 0.02, 0.07), mat('#eef6f6'), at.rocks.filter((o) => o.wet && riffleAt(reach, o.x) > 0.3).flatMap((o) => [-1, 0, 1].map((n) => ({ x: o.x + o.k + 0.7 + 0.5 * Math.abs(n), y: 0.05, z: o.z + n * (o.k * 0.6 + 0.12), s: [0.8 + o.k, 1, 1], r: -0.12 * n })))));      // 여울의 흰 물살
    g.add(instanced(new THREE.BoxGeometry(0.08, 1, 0.08), mat('#b9c07a'), at.reeds.map((o) => ({ x: o.x, y: 0.6, z: o.z, s: [1, o.h, 1], r: o.r }))));
    g.add(woods(instanced(new THREE.BoxGeometry(0.3, 1.2, 0.3), mat('#6b4a2e'), at.trees.map((t) => ({ x: t.x, y: 0.6 * t.k, z: t.z, s: [t.k, t.k, t.k], r: t.r }))), at.trees));
    g.add(woods(instanced(new THREE.ConeGeometry(1, 1.5, 7), mat('#3f6b45'), at.trees.flatMap((t) => [0, 1, 2].map((n) => ({ x: t.x, y: (1.6 + n * 0.8) * t.k, z: t.z, s: [(1.3 - n * 0.3) * t.k, t.k, (1.3 - n * 0.3) * t.k], r: t.r })))), at.trees.flatMap((t) => [t, t, t])));
    buildScenery(g, reach);
  }
  // 9경과 같은 그림: 돌을 돌아 흐르는 물, 결이 있는 바위, 가지가 갈라지는 나무, 풀결과 자갈밭
  function buildFine(g, at) {
    const K = makeKit();
    const land = groundUv(new THREE.PlaneGeometry(190, 200, 76, 80).rotateX(-Math.PI / 2), 5), p = land.attributes.position, col = [], patch = tileNoise(61, 9, 9), grass = new THREE.Color(R.grass), dry = new THREE.Color('#a8a066'), dirt = new THREE.Color('#a08c62'), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) + 6, e = edgeOf(R, x, z); c.copy(grass).lerp(dry, 0.75 * Math.max(0, patch(x / 95, z / 95) - 0.35)).lerp(dirt, 0.6 * Math.max(0, 1 - Math.max(0, e) / 6)); col.push(c.r, c.g, c.b); }
    land.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const ground = new THREE.Mesh(land, K.soil); ground.position.set(0, 0, 6); ground.receiveShadow = true; ground.userData.ground = true; g.add(ground);
    live = flowWater({ grid: SCENE[reach] ? extendGrid(reach, riverGrid(reach, at.rocks)) : riverGrid(reach, at.rocks), y: 0.03, speed: 0.35 + R.flow * 1.3, shallow: R.water, deep: R.deep, rand: random(53) }); live.mesh.userData.water = true; g.add(live.mesh);
    for (const s of [-1, 1]) { const m = new THREE.Mesh(strip((x) => bankMid(x) + s * (hwAt(x) - 1), (x) => bankMid(x) + s * (hwAt(x) + 2.6 + bar(x, s)), 0.045), K.shore); m.receiveShadow = true; g.add(m); }
    const big = at.rocks.filter((o) => o.k > 0.75), small = at.rocks.filter((o) => o.k <= 0.75);
    g.add(instanced(boulder(3), K.rock, big.map(stone)), instanced(boulder(1), K.rock, [...small.map(stone), ...at.gravel.map((o) => ({ x: o.x, y: 0.05 + o.k * 0.2, z: o.z, s: [o.k * 1.3, o.k * 0.7, o.k], r: o.r }))]));
    g.add(instanced(new THREE.ConeGeometry(0.035, 1, 3), mat('#a9b56a'), at.reeds.flatMap((o) => [0, 1, 2, 3, 4].map((n) => ({ x: o.x + 0.22 * Math.sin(o.r + n * 1.26), y: o.h * (0.42 - n * 0.03), z: o.z + 0.22 * Math.cos(o.r + n * 1.26), s: [1, o.h * (1 - n * 0.1), 1], r: o.r + n })))));
    const plant = (...a) => plantTrees(g, K.bark, ...a);
    plant(K.pines, K.pine, at.trees.filter((t) => !t.round), 0.85, 0.62, 1.5); plant(K.rounds, K.round, at.trees.filter((t) => t.round), 0.6, 0.6, 0.7);
    buildScenery(g, reach, K, plant);
  }
  show('mid', 0);      // 게임을 켤 때는 간단히. 들어갈 때 품질에 맞춰 다시 그린다

  const v = new THREE.Vector3();
  return {
    root, show, inWater,
    get huts() { return huts; },
    get reach() { return reach; }, get name() { return R.name; },
    get shop() { return shop; }, get spawn() { return spawn; }, get spots() { return spots; }, get solids() { return solids; },
    get ground() { return content?.children.find((c) => c.userData.ground); },
    get water() { return content?.children.find((c) => c.userData.water); },
    // 걸을 수 있는 곳: 둑 안쪽, 물 밖
    // 웨이더를 신으면(wade) 강을 건너 어디든 걷는다
    walkable: (x, z, wade = false) => x > FR_BOUNDS.minX && x < FR_BOUNDS.maxX && z > FR_BOUNDS.minZ && z < FR_BOUNDS.maxZ && (wade || !inWater(x, z, 0.5)),
    sink: (x, z) => Math.min(CHEST, bedDepth(reach, x - FR.cx, z - FR.cz)),      // 서 있으면 몸이 잠기는 깊이
    depth: (x, z) => bedDepth(reach, x - FR.cx, z - FR.cz),                      // 물의 깊이(m)
    stony: (x, z) => stonyAt(reach, x - FR.cx, z - FR.cz, rocks),                // 바닥이 돌이나 자갈인가
    bankZ: (x, z) => { const lx = x - FR.cx, mid = zc(lx); return FR.cz + mid + (z - FR.cz >= mid ? 1 : -1) * (hwAt(lx) + 0.61); },      // 가까운 쪽 물가의 z
    // 물가인지: 물까지 2.2 안
    atShore: (x, z) => inWater(x, z, 2.2),
    update(dt) { if (waterTex) waterTex.offset.x -= dt * 0.04 * (1 + R.flow * 3); if (live) live.update(clock = (clock + dt) % 3600); },
    // 건너편 숲을 걸을 때 카메라와 사람 사이의 나무를 숨긴다
    clearTrees(cam, who) {
      const c = { x: cam.x - FR.cx, y: cam.y, z: cam.z - FR.cz }, w = { x: who.x - FR.cx, y: who.y, z: who.z - FR.cz };
      hideTrees(content?.children ?? [], c, w);
    },
    updateLabels(camera, show) {
      for (const t of tags) {
        v.copy(t.p).project(camera);
        const vis = show && t.hut?.visible !== false && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
        t.el.style.display = vis ? '' : 'none';
        if (vis) t.el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
      }
    },
  };
}
