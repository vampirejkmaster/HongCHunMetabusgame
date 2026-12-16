// 이웃의 밭: 접속 중인 이웃이 알려 준 밭 모습(칸마다 단계+작물 크기)을 내 화면에 그린다. 보기만 하고 건드릴 수는 없다.
import * as THREE from 'three';
import { buildCrop } from './farm.js';
import { parseLook } from './farm-rules.js';
import { heightAt } from './world.js';
import { LOTS, PLOT_OFFSETS } from './lots.js';

const mat = (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.9 });
const SOIL = { wild: mat('#c4a374'), cleared: mat('#c4a374'), composting: mat('#6d6a38'), composted: mat('#2b1d14') };
const BLACK = mat('#17171b'), ROCK = mat('#9a9589'), WEED = mat('#4f8a34');
const soilGeo = new THREE.BoxGeometry(2.05, 0.3, 1.6);
const mulchGeo = new THREE.BoxGeometry(1.95, 0.05, 1.5);
const rockGeo = new THREE.DodecahedronGeometry(0.22, 0);
const weedGeo = new THREE.ConeGeometry(0.18, 0.5, 5);
// 단계마다 뜨는 작은 글자
const NOTE = { wild: '🪨 돌밭', cleared: '', composting: '', composted: '', mulching: '', mulched: '', planting: '🌱', growing: '🌿', ripe: '🌽 수확 철' };

export function createNeighborFarms(scene) {
  const farms = new Map();          // 이웃 id → { slot, plots:[...], look }
  const labelsEl = document.getElementById('labels');

  function build(slot) {
    const lot = LOTS[slot];
    return PLOT_OFFSETS.map((o) => {
      const x = lot.x + o.x, z = lot.z + o.z, y = heightAt(x, z) + 0.25;
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const soil = new THREE.Mesh(soilGeo, SOIL.wild); soil.position.y = -0.15; soil.receiveShadow = true;
      const mulch = new THREE.Mesh(mulchGeo, BLACK); mulch.position.y = 0.03; mulch.receiveShadow = true;
      const rock = new THREE.Mesh(rockGeo, ROCK); rock.position.set(-0.7, 0.12, -0.4);
      const rock2 = rock.clone(); rock2.position.set(0.5, 0.12, 0.3);
      const weed = new THREE.Mesh(weedGeo, WEED); weed.position.set(0.1, 0.25, -0.35);
      [rock, rock2, weed].forEach((m) => { m.castShadow = true; });
      g.add(soil, mulch, rock, rock2, weed);
      scene.add(g);
      const label = document.createElement('div'); label.className = 'tag'; label.style.display = 'none';
      labelsEl.appendChild(label);
      return { x, y, z, g, soil, mulch, wild: [rock, rock2, weed], crop: null, stage: -2, label };
    });
  }
  function setCrop(v, stage) {
    if (v.stage === stage) return;
    if (v.crop) { v.g.remove(v.crop); v.crop.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); v.crop = null; }
    v.stage = stage;
    if (stage >= 0) { v.crop = buildCrop(stage); v.g.add(v.crop); }
  }
  function drop(id) {
    const f = farms.get(id); if (!f) return;
    for (const v of f.plots) { setCrop(v, -1); scene.remove(v.g); v.label.remove(); }
    farms.delete(id);
  }
  function set(id, slot, look) {
    if (!Number.isInteger(slot) || slot < 0 || slot >= LOTS.length) return;
    let f = farms.get(id);
    if (f && f.slot !== slot) { drop(id); f = null; }
    if (!f) { f = { slot, plots: build(slot) }; farms.set(id, f); }
    parseLook(look).forEach((s, i) => {
      const v = f.plots[i];
      v.soil.material = SOIL[s.phase] || SOIL.wild;
      const covered = ['mulching', 'mulched', 'planting', 'growing', 'ripe'].includes(s.phase);
      v.mulch.visible = covered;
      v.wild.forEach((m) => { m.visible = s.phase === 'wild'; });
      setCrop(v, s.stage);
      v.note = NOTE[s.phase] || '';
    });
  }

  const v3 = new THREE.Vector3();
  function updateLabels(camera, show, near) {
    for (const f of farms.values()) for (const v of f.plots) {
      v3.set(v.x, v.y + (v.stage >= 3 ? 2.1 : 0.9), v.z).project(camera);
      const vis = show && !!v.note && Math.hypot(v.x - near.x, v.z - near.z) < 7 && v3.z < 1 && Math.abs(v3.x) < 1.2 && Math.abs(v3.y) < 1.2;
      if (v.label.textContent !== (v.note || '')) v.label.textContent = v.note || '';
      v.label.style.display = vis ? '' : 'none';
      if (vis) v.label.style.transform = `translate(-50%, -100%) translate(${(v3.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v3.y * 0.5 + 0.5) * window.innerHeight}px)`;
    }
  }
  return { set, drop, updateLabels, has: (id) => farms.has(id) };
}
