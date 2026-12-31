// 🧺 수확 장면: 왼쪽 작은 창에서 농부가 땀 흘리며 거두고 들어 올린다. 시간과 셈은 harvest-rules.js
// 물속 창(underwater.js)처럼 큰 화면 구석에 먼저 그린 뒤 작은 캔버스로 옮긴다. 그래서 update 는 큰 화면을 그리기 전에 불러야 한다
import * as THREE from 'three';
import { createFarmer } from './farmer.js';
import { cropModel } from './crop-model.js';
import { buildCrop, CROPS } from './farm.js';
import { GRADES } from './farm-rules.js';
import { waterAmount } from './water.js';
import { addHarvest, stepHarvest, totalOf, gradeText, pulled, LIFT_AT, PICKS } from './harvest-rules.js';

const W = 176, H = 176, SPOTS = [[-0.95, 0.15], [-0.62, 0.62], [-1.15, 0.75]], RIPE = 3;
const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
// 거둔 작물 한 개: [모양, 색, 크기 x·y·z, 꼭지 색]
const ONE = {
  corn: ['ear', '#f2bf3a', 0.075, 0.21, 0.075, '#7fae4a'], potato: ['ball', '#b98a56', 0.15, 0.11, 0.12], cabbage: ['ball', '#a9cf72', 0.19, 0.17, 0.19, '#5f9440'], cucumber: ['ball', '#4f8f3c', 0.06, 0.2, 0.06, '#e6c84a'],
  pumpkin: ['ball', '#e5862d', 0.2, 0.15, 0.2, '#5f7a35'], carrot: ['cone', '#ec7f2c', 0.08, 0.2, 0.08, '#5f9440'], garlic: ['ball', '#f1eadb', 0.12, 0.11, 0.12, '#d8cba8'],
  spinach: ['ball', '#3f8a3a', 0.16, 0.12, 0.16, '#6aa84f'], greenonion: ['cone', '#e9efd9', 0.05, 0.26, 0.05, '#4f9a45'],
};
function produce(id, m) {
  if (m?.pick) { const o = new THREE.Mesh(m.pick, m.material), g = new THREE.Group(); o.userData.shared = true; g.add(o); return g; }
  const [kind, color, x, y, z, top] = ONE[id] ?? ONE.potato, g = new THREE.Group();
  const body = new THREE.Mesh(kind === 'cone' ? new THREE.ConeGeometry(1, 2, 9).rotateX(Math.PI) : new THREE.SphereGeometry(1, 10, 8), mat(color)); body.scale.set(x, y, z); g.add(body);
  if (kind === 'ear') { const husk = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), mat(top)); husk.scale.set(x * 1.25, y * 0.7, z * 1.25); husk.position.y = -y * 0.5; g.add(husk); }      // 옥수수 껍질
  else if (top) { const t = new THREE.Mesh(new THREE.ConeGeometry(x * 0.75, y * 0.8, 6), mat(top)); t.position.y = y; g.add(t); }
  return g;
}
const free = (o) => o.traverse((m) => { if (m.isMesh && !m.userData.shared) { m.geometry.dispose(); m.material.dispose(); } });

// look(): { who, band } 지금 내 캐릭터의 모습
export function createHarvestView(el, renderer, look, calm) {
  const canvas = el.querySelector('canvas'), ctx = canvas.getContext('2d'), nameEl = el.querySelector('b'), gradeEl = el.querySelector('small'), dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr; canvas.height = H * dpr;
  let S = null, now = null, crop = '', warmed = '', lifted = false, skip = false; const p = new THREE.Vector3();

  function build() {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, W / H, 0.5, 20); scene.background = new THREE.Color('#bfe3ee');
    camera.position.set(0, 1.75, 6.3); camera.lookAt(-0.1, 1.16, 0);
    const sun = new THREE.DirectionalLight('#fff3d6', 2.4); sun.position.set(2, 4, 4); scene.add(new THREE.HemisphereLight('#ffffff', '#7c8a55', 1.7), sun);
    const flat = (geo, color, x, y, z) => { const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); scene.add(m); return m; };
    flat(new THREE.CircleGeometry(9, 24).rotateX(-Math.PI / 2), '#8fbd55', 0, 0, 0);
    flat(new THREE.BoxGeometry(1.5, 0.12, 1.5), '#6d4a31', -0.95, 0.03, 0.45);                                  // 작물이 서 있던 흙
    for (const [y, w] of [[0.09, 0.62], [0.25, 0.68]]) for (const s of [-1, 1]) { flat(new THREE.BoxGeometry(w, 0.13, 0.04), '#b98550', 0.78, y, 0.65 + s * 0.22); flat(new THREE.BoxGeometry(0.04, 0.13, 0.44), '#a87443', 0.78 + s * w / 2, y, 0.65); }      // 나무 상자
    const farmer = createFarmer(look().who), plants = new THREE.Group(), picked = new THREE.Group(), held = new THREE.Group();
    farmer.root.rotation.y = -0.45; scene.add(farmer.root, plants, picked, held);
    return { scene, camera, farmer, plants, picked, held };
  }
  // 이 작물의 포기 셋, 상자에 담길 것 셋, 손에 들 것 하나
  function dress(id) {
    const m = cropModel(id), key = `${id} ${!!m}`; if (key === crop) return key; crop = key;
    free(S.plants); free(S.picked); free(S.held); S.plants.clear(); S.picked.clear(); S.held.clear();
    let old = null; if (!m) { old = buildCrop(RIPE, id); old.children.slice(3).forEach((o) => { free(o); o.removeFromParent(); }); }
    SPOTS.forEach(([x, z], i) => {
      const o = m ? new THREE.Mesh(m.looks[4].geometry, m.material) : old.children[0]; o.userData.shared = !!m; o.rotation.y = i * 1.9; o.position.set(x, 0.09, z); S.plants.add(o);
      const one = produce(id, m); one.position.set(0.61 + i * 0.17, 0.36, 0.62 + (i % 2) * 0.12); one.rotation.z = 0.5 - i * 0.5; S.picked.add(one);
    });
    S.held.add(produce(id, m)); S.held.scale.setScalar(1.4); return key;
  }
  function pose(t) {
    S.plants.children.forEach((o, i) => { const k = pulled(t, i); o.visible = k < 1; o.rotation.z = -0.9 * k; o.scale.setScalar(1 - 0.75 * k); S.picked.children[i].visible = t >= PICKS[i] + 0.35; });
    S.held.visible = t >= LIFT_AT; if (S.held.visible) { S.farmer.leftHand(S.held.position); S.held.position.x += 0.1; S.held.position.y += 0.34; }
  }
  // 얼굴 옆으로 튀는 땀방울. 들어 올리면 잦아든다
  function sweat(t, low) {
    const head = S.farmer.root.getObjectByName('head'); if (!head) return;
    head.getWorldPosition(p); p.y += 0.2; p.project(S.camera);
    const x = (p.x + 1) * W / 2, y = (1 - p.y) * H / 2, n = low || t >= LIFT_AT ? 2 : 6;
    ctx.lineWidth = 1; ctx.strokeStyle = '#4f9fc4'; ctx.fillStyle = '#d3f3ff';
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, k = calm ? 0.35 : (t * 1.15 + i / n) % 1, r = 3.4 - 1.2 * k;
      const dx = x + side * (13 + 17 * k), dy = y - 4 - 16 * k + 40 * k * k + (i % 3) * 4;
      ctx.globalAlpha = Math.min(1, 3 * (1 - k)); ctx.beginPath(); ctx.moveTo(dx - side * r * 0.6, dy - r * 2.1); ctx.quadraticCurveTo(dx + r * 1.4, dy, dx, dy + r); ctx.quadraticCurveTo(dx - r * 1.4, dy, dx - side * r * 0.6, dy - r * 2.1); ctx.fill(); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function draw() {
    const w = window.innerWidth, high = window.innerHeight, k = Math.min(1, w / W, high / H), big = renderer.domElement, pr = renderer.getPixelRatio();
    renderer.setRenderTarget(null); renderer.setViewport(0, 0, W * k, H * k); renderer.setScissor(0, 0, W * k, H * k); renderer.setScissorTest(true);
    renderer.render(S.scene, S.camera);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, w, high); renderer.setScissor(0, 0, w, high);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.drawImage(big, 0, big.height - H * k * pr, W * k * pr, H * k * pr, 0, 0, W, H);
  }
  function close() { if (!now) return; now = null; S.farmer.present(false); el.classList.add('hidden'); }
  function label() { nameEl.textContent = `${CROPS[now.crop].emoji} ${CROPS[now.crop].name} ${totalOf(now)}개`; gradeEl.textContent = gradeText(now, GRADES); }

  return {
    // 거둔 상자를 보여 준다. 농부 모형을 아직 못 받았으면 띄우지 않는다(알림 글은 그대로 뜬다)
    show(box) {
      if (!S?.farmer.ready) return;
      const next = addHarvest(now, box); if (!next || next === now) return;
      const fresh = next.t === 0; now = next; label();
      if (!fresh) return;
      lifted = false; el.classList.remove('hidden', 'lift'); dress(now.crop); S.farmer.present(false); S.farmer.act('Harvest', { rate: 1.1 });
    },
    // on: 내 농장을 걷는 중이고 열린 창이 없다. planted: 심어 둔 작물 하나. 그 작물로 미리 한 번 그려 두어 첫 수확 때 멈칫하지 않게 한다
    update(dt, on, planted) {
      if (!on) { close(); return; }
      S ??= build(); const { who, band } = look(); S.farmer.setWho(who); if (band) S.farmer.wearBand();
      if (!now) {
        if (planted && S.farmer.ready && warmed !== `${planted} ${!!cropModel(planted)}`) { warmed = dress(planted); S.farmer.update(0, 0); pose(0); S.held.visible = true; draw(); }
        return;
      }
      const next = stepHarvest(now, dt); if (!next) { close(); return; } now = next;
      if (!lifted && now.t >= LIFT_AT) { lifted = true; S.farmer.act('Catch', { rate: 1.3, from: 0.5 }); S.farmer.present(true); el.classList.add('lift'); }
      dress(now.crop); S.farmer.update(dt, 0); S.farmer.root.updateMatrixWorld(true); pose(now.t);
      const low = waterAmount() === 0; if (low && (skip = !skip)) return;      // 품질 낮음에서는 두 번에 한 번만 그린다
      draw(); sweat(now.t, low);
    },
    get open() { return !!now; },
  };
}
