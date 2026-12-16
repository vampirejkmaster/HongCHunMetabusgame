// 재배 규칙: 보유 작물, 심기, 자라는 단계, 수확
import * as THREE from 'three';

// 작물 설정. stages = 단계별로 걸리는 시간(초).
// 지금은 테스트용으로 짧게 (총 15초). 나중에 실제 재배 시간으로 늘리면 된다.
export const CROPS = {
  corn: { name: '옥수수', emoji: '🌽', stages: [4, 5, 6], yield: 2, basePrice: 10 }, // basePrice = 장터 기본 시세(포인트)
};
export const totalSeconds = (id) => CROPS[id].stages.reduce((a, b) => a + b, 0);

// 테스트용 보유 작물 (상점이 아직 없어서 처음부터 들고 시작)
const START_INVENTORY = { corn: 5 };

const mat = (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.9 });
const M = {
  seed: mat('#5a3d22'), leaf: mat('#5f9a3c'), leaf2: mat('#7cb34a'),
  stalk: mat('#6f9f3f'), husk: mat('#8fbf55'), cob: mat('#f2c335'),
};
const SPOTS = [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]];

// 단계 0 씨앗, 1 새싹, 2 자라는 중, 3 수확 가능
function buildCrop(stage) {
  const g = new THREE.Group();
  SPOTS.forEach(([x, z], i) => {
    const s = new THREE.Group();
    s.position.set(x, 0, z);
    if (stage === 0) {
      const seed = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), M.seed);
      seed.scale.y = 0.6; seed.position.y = 0.03;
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

export function createFarm(scene, world, onChange) {
  const { plots, plotMeshes, farm: zone } = world;
  const inventory = { ...START_INVENTORY };
  const harvested = {};
  const labelsEl = document.getElementById('labels');
  const now = () => performance.now() / 1000;

  // 농지 안에 있는지 (울타리 둘레 1.5m 여유)
  const inFarm = (x, z) =>
    x > zone.minX - 1.5 && x < zone.maxX + 1.5 && z > zone.minZ - 1.5 && z < zone.maxZ + 1.5;

  function stageOf(plot) {
    const c = plot.crop;
    const st = CROPS[c.id].stages;
    const e = now() - c.t0;
    if (e < st[0]) return { stage: 0, remain: totalSeconds(c.id) - e };
    if (e < st[0] + st[1]) return { stage: 1, remain: totalSeconds(c.id) - e };
    if (e < totalSeconds(c.id)) return { stage: 2, remain: totalSeconds(c.id) - e };
    return { stage: 3, remain: 0 };
  }

  function setVisual(plot, stage) {
    if (plot.visual) { scene.remove(plot.visual); plot.visual = null; }
    plot.stage = stage;
    if (stage < 0) return;
    plot.visual = buildCrop(stage);
    plot.visual.position.set(plot.x, plot.y, plot.z);
    scene.add(plot.visual);
  }

  function makeLabel(text, cls = '') {
    const el = document.createElement('div');
    el.className = 'tag ' + cls;
    el.textContent = text;
    labelsEl.appendChild(el);
    return el;
  }
  const sign = makeLabel('🚜 농지', 'sign');
  const signPos = new THREE.Vector3(-6.2, world.plots[0].y + 3.6, 15);

  function nearestEmpty(x, z) {
    let best = null, bd = Infinity;
    for (const p of plots) {
      if (p.crop) continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  function plant(plot, id) {
    if (plot.crop || (inventory[id] || 0) <= 0) return false;
    inventory[id]--;
    plot.crop = { id, t0: now() };
    setVisual(plot, 0);
    plot.label = makeLabel('', '');
    onChange();
    return true;
  }

  function harvest(plot) {
    if (!plot.crop || stageOf(plot).stage < 3) return 0;
    const id = plot.crop.id;
    const n = CROPS[id].yield;
    harvested[id] = (harvested[id] || 0) + n;
    plot.crop = null;
    setVisual(plot, -1);
    plot.label.remove(); plot.label = null;
    onChange();
    return n;
  }

  function status(plot) { return plot.crop ? stageOf(plot) : null; }

  // 매 프레임: 자라는 단계가 바뀌면 모양 교체
  function update() {
    for (const p of plots) {
      if (!p.crop) continue;
      const { stage, remain } = stageOf(p);
      if (stage !== p.stage) setVisual(p, stage);
      p.label.textContent = stage === 3 ? '🌽 수확!' : `⏳ ${Math.ceil(remain)}초`;
      p.label.classList.toggle('ripe', stage === 3);
    }
  }

  const v = new THREE.Vector3();
  function place(el, pos, camera, show) {
    v.copy(pos).project(camera);
    const visible = show && v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2;
    el.style.display = visible ? '' : 'none';
    if (visible) el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
  }
  const lp = new THREE.Vector3();
  function updateLabels(camera, show) {
    place(sign, signPos, camera, show);
    for (const p of plots) {
      if (!p.label) continue;
      lp.set(p.x, p.y + (p.stage >= 3 ? 2.1 : 1.3), p.z);
      place(p.label, lp, camera, show);
    }
  }

  return { inventory, harvested, plots, plotMeshes, inFarm, nearestEmpty, plant, harvest, status, update, updateLabels };
}
