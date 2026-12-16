// 내 밭 6칸의 모양과 화면 글자. 규칙·시간·저장 형식은 farm-rules.js 에 있다.
import * as THREE from 'three';
import * as R from './farm-rules.js';
import { heightAt } from './world.js';
import { LOTS, PLOT_OFFSETS } from './lots.js';

export { CROPS } from './farm-rules.js';

const mat = (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.9 });
const M = {
  seed: mat('#e8d9a0'), leaf: mat('#5f9a3c'), leaf2: mat('#7cb34a'),
  stalk: mat('#6f9f3f'), husk: mat('#8fbf55'), cob: mat('#f2c335'),
  rock: mat('#9a9589'), weed: mat('#4f8a34'), mulch: mat('#17171b'),
};
const SOIL = new THREE.Color('#c4a374');      // 처음 땅: 연한 갈색
const COMPOST = ['#f4f1e8', '#5c9a3c', '#2b1d14'].map((c) => new THREE.Color(c));   // 흰색 → 초록 → 흑갈색
const SPOTS = [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]];
const ITEM_SPOTS = { rocks: [[-0.7, -0.4], [0.2, 0.45], [0.7, -0.15]], weeds: [[-0.6, 0.4], [0, -0.35], [0.65, 0.45]] };

// 단계 0 씨앗, 1 새싹, 2 자라는 중, 3 수확 가능
export function buildCrop(stage) {
  const g = new THREE.Group();
  SPOTS.forEach(([x, z], i) => {
    const s = new THREE.Group();
    s.position.set(x, 0, z);
    if (stage === 0) {
      const seed = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), M.seed);
      seed.scale.y = 0.6; seed.position.y = 0.05;
      s.add(seed);
    } else if (stage === 1) {
      const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.4, 5), M.leaf2);
      sprout.position.y = 0.2;
      s.add(sprout);
    } else {
      const h = stage === 2 ? 0.9 : 1.55;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, h, 6), M.stalk);
      stalk.position.y = h / 2;
      s.add(stalk);
      [0.4, 0.65, 0.9].forEach((k, n) => {
        if (k * h / 0.9 > h - 0.1) return;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 0.14), n % 2 ? M.leaf : M.leaf2);
        const dir = n % 2 ? -1 : 1;
        leaf.position.set(0.25 * dir, h * k / 0.9 * (stage === 3 ? 0.85 : 1), 0);
        leaf.rotation.z = 0.55 * dir;
        leaf.rotation.y = i * 0.7;
        s.add(leaf);
      });
      if (stage === 3) {
        const husk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.42, 7), M.husk);
        husk.position.set(0.14, 0.95, 0);
        husk.rotation.z = -0.35;
        const cob = new THREE.Mesh(new THREE.SphereGeometry(0.095, 7, 6), M.cob);
        cob.position.set(0.05, 1.2, 0);
        s.add(husk, cob);
      }
    }
    g.add(s);
  });
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return g;
}

export function createFarm(scene, onChange) {
  let state = R.newFarm();
  const labelsEl = document.getElementById('labels');
  const now = () => Date.now() / 1000;   // 실제 시간 기준: 창을 닫아도 계속 진행된다

  const meshes = [];                     // 눌러 볼 수 있는 것: 흙, 돌, 잡초, 멀칭
  const views = state.plots.map((_, i) => {
    const soil = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.3, 1.6), mat(SOIL));
    soil.receiveShadow = true;
    soil.userData.plot = i;
    const mulch = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.05, 1.5), M.mulch);
    mulch.userData.plot = i;
    mulch.receiveShadow = true;
    const items = {};
    for (const kind of ['rocks', 'weeds']) {
      items[kind] = ITEM_SPOTS[kind].map(([x, z]) => {
        const m = kind === 'rocks'
          ? new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), M.rock)
          : new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.5, 5), M.weed);
        m.userData = { plot: i, kind, dx: x, dz: z, dy: kind === 'rocks' ? 0.12 : 0.25 };
        m.castShadow = true;
        return m;
      });
    }
    scene.add(soil, mulch, ...items.rocks, ...items.weeds);
    meshes.push(soil, mulch, ...items.rocks, ...items.weeds);
    const label = document.createElement('div');
    label.className = 'tag';
    label.style.display = 'none';
    labelsEl.appendChild(label);
    return { i, x: 0, y: 0, z: 0, soil, mulch, items, label, crop: null, stage: -1 };
  });

  // 집터가 정해지거나 바뀌면 밭을 통째로 옮긴다 (밭 상태는 칸 번호로 들고 있어서 그대로)
  function setLot(slot) {
    const lot = LOTS[slot];
    views.forEach((v, i) => {
      v.x = lot.x + PLOT_OFFSETS[i].x; v.z = lot.z + PLOT_OFFSETS[i].z;
      v.y = heightAt(v.x, v.z) + 0.25;
      v.soil.position.set(v.x, v.y - 0.15, v.z);
      v.mulch.position.set(v.x, v.y + 0.03, v.z);
      for (const m of [...v.items.rocks, ...v.items.weeds]) m.position.set(v.x + m.userData.dx, v.y + m.userData.dy, v.z + m.userData.dz);
      if (v.crop) v.crop.position.set(v.x, v.y, v.z);
    });
  }

  function setCrop(v, stage) {
    if (v.stage === stage) return;
    if (v.crop) {
      scene.remove(v.crop);
      v.crop.traverse((m) => { if (m.isMesh) m.geometry.dispose(); });   // 재질(M)은 함께 쓰므로 남긴다
      v.crop = null;
    }
    v.stage = stage;
    if (stage < 0) return;
    v.crop = buildCrop(stage);
    v.crop.position.set(v.x, v.y, v.z);
    scene.add(v.crop);
  }

  const LABEL = {
    wild: (p) => `돌 ${p.rocks} · 풀 ${p.weeds}`,
    cleared: () => '💩 퇴비 필요',
    composting: (p, t) => `⏳ 퇴비 ${Math.ceil(R.remainOf(p, t))}초`,
    composted: () => '⬛ 멀칭 필요',
    mulching: (p, t) => `⏳ 멀칭 ${Math.ceil(R.remainOf(p, t))}초`,
    mulched: () => '🌱 심기 가능',
    planting: (p, t) => `💧${p.crop.water}/${R.WATER_MAX} · ${Math.ceil(R.remainOf(p, t))}초`,
    growing: (p, t) => `⏳ ${Math.ceil(R.remainOf(p, t))}초`,
    ripe: () => '🌽 수확!',
  };

  function update() {
    const t = now();
    for (const v of views) {
      const p = state.plots[v.i];
      const ph = R.phaseOf(p, t);
      for (const kind of ['rocks', 'weeds']) v.items[kind].forEach((m, k) => { m.visible = k < p[kind]; });
      if (p.compost === null) v.soil.material.color.copy(SOIL);
      else {
        const k = Math.min(1, (t - p.compost) / R.COMPOST_SEC) * 2;   // 0~2
        const a = k < 1 ? 0 : 1;
        v.soil.material.color.lerpColors(COMPOST[a], COMPOST[a + 1], k - a);
      }
      v.mulch.visible = p.mulch !== null;
      setCrop(v, R.cropStage(p, t));
      const text = LABEL[ph](p, t);
      if (v.label.textContent !== text) v.label.textContent = text;
      v.label.classList.toggle('ripe', ph === 'ripe');
    }
  }

  const v3 = new THREE.Vector3();
  // 가까이 있는 칸의 글자만 띄운다 (6칸이 겹쳐 보이지 않게)
  function updateLabels(camera, show, near) {
    for (const v of views) {
      v3.set(v.x, v.y + (v.stage >= 3 ? 2.1 : 0.9), v.z).project(camera);
      const vis = show && Math.hypot(v.x - near.x, v.z - near.z) < 7 && v3.z < 1 && Math.abs(v3.x) < 1.2 && Math.abs(v3.y) < 1.2;
      v.label.style.display = vis ? '' : 'none';
      if (vis) v.label.style.transform = `translate(-50%, -100%) translate(${(v3.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v3.y * 0.5 + 0.5) * window.innerHeight}px)`;
    }
  }

  // 동작은 규칙에 맡기고, 성공하면 저장·화면 갱신을 알린다
  const act = (fn) => (...args) => { const r = fn(...args); if (r) onChange(); return r; };

  return {
    get state() { return state; },
    plots: views, meshes, setLot, update, updateLabels,
    phase: (i) => R.phaseOf(state.plots[i], now()),
    clearSeconds: () => R.clearSeconds(state),
    clearOne: act((i, kind) => R.clearOne(state, i, kind)),
    spreadCompost: act((i) => R.spreadCompost(state, i, now())),
    layMulch: act((i) => R.layMulch(state, i, now())),
    plant: act((i, id, weather) => R.plant(state, i, id, now(), weather)),
    water: act((i) => R.water(state, i, now())),
    harvest: act((i) => R.harvest(state, i, now())),
    stock: (crop) => R.stock(state, crop),
    addStock: (crop, n) => R.addStock(state, crop, n),
    takeStock: (crop, n) => R.takeStock(state, crop, n),
    snapshot: () => R.snapshot(state),
    restore(snap) { state = R.restore(snap, now()); },
  };
}
