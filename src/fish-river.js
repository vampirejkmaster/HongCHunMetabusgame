// 🏞️ 홍천강 낚시터 장면(하류·중류·상류): 별도 마당(x=1200)에 강과 둑을 코드로 그린다. 실제 지형이 아니라 분위기만 본뜬 모형이에요.
// 강은 가운데 선을 따라 굽이치는 띠 모양이고 inWater(x, z)로 물인지 안다. 땅은 평평(높이 0), 물은 살짝 낮게 흐른다.
import * as THREE from 'three';
import { toy as mat } from './graphics.js';
import { useModel, disposeTree } from './models.js';

export const FR = { cx: 1200, cz: 0 };
export const FR_BOUNDS = { minX: FR.cx - 58, maxX: FR.cx + 58, minZ: -52, maxZ: 64 };
// 구간마다 강 모양과 분위기
const REACH = {
  down: { name: '홍천강 하류', A: 6, k: 0.05, hw: 22, grass: '#8fae6a', water: '#6fb3b8', flow: 0.15, rocks: 5, reeds: 60, pines: 10 },
  mid: { name: '홍천강 중류', A: 7, k: 0.07, hw: 17, grass: '#7fa05a', water: '#5fa7bf', flow: 0.4, rocks: 16, reeds: 30, pines: 24 },
  up: { name: '홍천강 상류', A: 5, k: 0.11, hw: 12, grass: '#6f9450', water: '#58a3c9', flow: 0.9, rocks: 34, reeds: 10, pines: 50 },
};
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

export function createFishRiver(scene) {
  const root = new THREE.Group(); root.position.set(FR.cx, 0, FR.cz); scene.add(root);
  let reach = 'mid', R = REACH.mid, content = null, waterTex = null;
  const labelsEl = document.getElementById('labels');
  let tags = [];
  const zc = (lx) => R.A * Math.sin(R.k * lx);
  const hwAt = (lx) => R.hw * (1 + 0.18 * Math.sin(lx * 0.13 + 1));
  const inWaterLocal = (lx, lz, pad = 0) => Math.abs(lz - zc(lx)) < hwAt(lx) + pad;
  const inWater = (x, z, pad = 0) => inWaterLocal(x - FR.cx, z - FR.cz, pad);
  const wadeable = (x, z) => Math.abs(z - FR.cz - zc(x - FR.cx)) < hwAt(x - FR.cx) * 0.62;

  function clearContent() {
    if (!content) return;
    root.remove(content);
    disposeTree(content);
    tags.forEach((t) => t.el.remove()); tags = [];
    content = null;
  }
  function addTag(text, lx, y, lz) {
    const el = document.createElement('div'); el.className = 'tag sign'; el.textContent = text; el.style.display = 'none'; labelsEl.appendChild(el);
    tags.push({ el, p: new THREE.Vector3(FR.cx + lx, y, FR.cz + lz) });
  }

  function show(id) {
    clearContent();
    reach = REACH[id] ? id : 'mid'; R = REACH[reach];
    const g = new THREE.Group(); content = g; root.add(g);
    const rand = seeded(11 + reach.length * 7 + reach.charCodeAt(0));
    // 땅
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(190, 200), mat(R.grass)); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 6); ground.receiveShadow = true; ground.userData.ground = true; g.add(ground);
    // 물: 가운데 선을 따라 만든 띠
    const N = 120, X0 = -95, X1 = 95, pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const x = X0 + ((X1 - X0) * i) / N, c = zc(x), h = hwAt(x);
      pos.push(x, 0.03, c - h, x, 0.03, c + h); uv.push(i * 0.5, 0, i * 0.5, 1);
      if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); wg.setIndex(idx); wg.computeVertexNormals();
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const c2 = cv.getContext('2d'); c2.fillStyle = R.water; c2.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 26; i++) { c2.strokeStyle = `rgba(255,255,255,${0.15 + 0.2 * rand()})`; c2.lineWidth = 2; const y = rand() * 128, x = rand() * 128; c2.beginPath(); c2.moveTo(x, y); c2.quadraticCurveTo(x + 14, y - 5, x + 30, y); c2.stroke(); }
    waterTex = new THREE.CanvasTexture(cv); waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping; waterTex.colorSpace = THREE.SRGBColorSpace;
    const water = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.25, transparent: true, opacity: 0.93 })); water.userData.water = true; g.add(water);
    // 둑(물가 흙띠)
    for (const side of [-1, 1]) {
      const bp = [], bi = [];
      for (let i = 0; i <= N; i++) { const x = X0 + ((X1 - X0) * i) / N, e = zc(x) + side * hwAt(x); bp.push(x, 0.02, e, x, 0.02, e + side * 1.2); if (i < N) bi.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setIndex(bi); bg.computeVertexNormals();
      const bm = new THREE.Mesh(bg, mat('#b8a57a', { side: THREE.DoubleSide })); g.add(bm);
    }
    // 돌: 물속과 물가
    const rockM = mat('#9a978c');
    for (let i = 0; i < R.rocks; i++) {
      const x = X0 + 10 + rand() * (X1 - X0 - 20), inRiv = rand() < 0.65;
      const z = inRiv ? zc(x) + (rand() - 0.5) * 2 * (hwAt(x) - 0.8) : zc(x) + (rand() < 0.5 ? -1 : 1) * (hwAt(x) + 1.5 + rand() * 3);
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4 + rand() * 0.8, 0), rockM); r.position.set(x, inRiv ? 0.1 : 0.2, z); r.rotation.set(rand(), rand(), rand()); r.castShadow = true; g.add(r);
    }
    // 갈대(풀 다발), 소나무
    const reedM = mat('#b9c07a');
    for (let i = 0; i < R.reeds; i++) {
      const x = X0 + 5 + rand() * (X1 - X0 - 10), side = rand() < 0.5 ? -1 : 1, z = zc(x) + side * (hwAt(x) + 0.5 + rand() * 1.8);
      const t = box(0.08, 1 + rand() * 0.8, 0.08, reedM, x, 0.6, z); t.rotation.z = (rand() - 0.5) * 0.3; g.add(t);
    }
    const leaf = mat('#3f6b45'), trunk = mat('#6b4a2e');
    for (let i = 0; i < R.pines + 20; i++) {
      const x = X0 + 5 + rand() * (X1 - X0 - 10), far = i >= R.pines;
      const z = far ? -8 - rand() * 12 : zc(x) - hwAt(x) - 4 - rand() * 18;           // 북쪽 건너편과 먼 숲
      const s = 1 + rand() * 1.2, p = new THREE.Group();
      p.add(box(0.3 * s, 1.2 * s, 0.3 * s, trunk, 0, 0.6 * s, 0));
      for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry((1.3 - k * 0.3) * s, 1.5 * s, 7), leaf); c.position.y = (1.6 + k * 0.8) * s; c.castShadow = true; p.add(c); }
      p.position.set(x, 0, z); g.add(p);
    }
    // 남쪽 둑 낚시 자리: 낚시터 매점(오두막)과 안내판
    const hx = -14, hz = zc(hx) + hwAt(hx) + 7;
    const hut = new THREE.Group();
    hut.add(box(4, 2.4, 3, mat('#d9c59a'), 0, 1.2, 0), box(4.8, 0.25, 3.8, mat('#7a4f3a'), 0, 2.5, 0.2), box(1.2, 1.6, 0.08, mat('#6e5232'), -0.8, 0.8, 1.52), box(1.3, 0.9, 0.08, mat('#a9cbe0'), 0.9, 1.4, 1.52));
    for (const sx of [-1, 1]) hut.add(box(0.1, 2.4, 0.1, mat('#6e5232'), sx * 2.3, 1.2, 2.2));
    hut.add(box(4.8, 0.12, 1.6, mat('#e0a83a'), 0, 2.4, 2.2));
    hut.add(box(1.8, 0.8, 0.6, mat('#9a7448'), 0, 0.4, 2.1));      // 계산대
    hut.position.set(hx, 0, hz); g.add(hut); useModel('fishshop', hut);
    addTag(`🎣 ${R.name} 매점`, hx, 4.2, hz);
    addTag(`🏞️ ${R.name}`, hx + 8, 3.4, hz - 2);
    for (const sx of [0, 1.8]) g.add(box(0.12, 1.5, 0.12, mat('#6e5232'), hx + 8 + sx - 0.9, 0.75, hz - 2));
    shop = { x: FR.cx + hx, z: FR.cz + hz + 3.4 };
    spawn = { x: FR.cx - 8, z: FR.cz + zc(-8) + hwAt(-8) + 3.5 };
    // 태클박스: GLB 샘플 배치 자리(낚시 자리 옆). 모델을 못 읽으면 이 상자가 대신 보여요
    const tackle = new THREE.Group(); tackle.position.set(-6.6, 0, zc(-6.6) + hwAt(-6.6) + 3.2);
    tackle.add(box(0.6, 0.26, 0.34, mat('#3f8256'), 0, 0.13, 0), box(0.62, 0.08, 0.36, mat('#549a6c'), 0, 0.3, 0), box(0.24, 0.04, 0.06, mat('#333333'), 0, 0.4, 0));
    g.add(tackle); useModel('tacklebox', tackle);
  }
  let shop = { x: FR.cx, z: FR.cz + 12 }, spawn = { x: FR.cx, z: FR.cz + 12 };
  show('mid');

  const v = new THREE.Vector3();
  return {
    root, show, inWater,
    get reach() { return reach; }, get name() { return R.name; },
    get shop() { return shop; }, get spawn() { return spawn; },
    get ground() { return content?.children.find((c) => c.userData.ground); },
    get water() { return content?.children.find((c) => c.userData.water); },
    // 걸을 수 있는 곳: 둑 안쪽, 물 밖
    // 웨이더를 신으면(wade) 가장자리 얕은 물(강폭의 62%)까지 들어갈 수 있어요
    walkable: (x, z, wade = false) => x > FR_BOUNDS.minX && x < FR_BOUNDS.maxX && z > FR_BOUNDS.minZ && z < FR_BOUNDS.maxZ && (!inWater(x, z, 0.5) || (wade && wadeable(x, z))),
    wadeable: (x, z) => wadeable(x, z),
    // 물가인지: 물까지 2.2 안
    atShore: (x, z) => inWater(x, z, 2.2),
    update(dt) { if (waterTex) waterTex.offset.x -= dt * 0.04 * (1 + R.flow * 3); },
    updateLabels(camera, show) {
      for (const t of tags) {
        v.copy(t.p).project(camera);
        const vis = show && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
        t.el.style.display = vis ? '' : 'none';
        if (vis) t.el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
      }
    },
  };
}
