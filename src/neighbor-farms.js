// 이웃의 밭: 접속 중인 이웃이 알려 준 밭 모습(밭 단계+작물 크기)을 내 화면에 그린다. 보기만 하고 건드릴 수는 없다.
import * as THREE from 'three';
import { buildCrop, buildField } from './farm.js';
import { parseLook, parseBest, CROPS } from './farm-rules.js';
import { LAND_GRADES } from './estate-rules.js';
import { heightAt } from './world.js';
import { LOTS, PLOT_OFFSETS } from './lots.js';

// 단계마다 뜨는 작은 글자
const NOTE = { wild: '🌿 돌밭', cleared: '', composting: '', composted: '', mulching: '', mulched: '', planting: '🌱', growing: '🌿', ripe: '🧺 수확 철' };

export function createNeighborFarms(scene) {
  const farms = new Map();          // 이웃 id → { slot, plots:[...], look }
  const labelsEl = document.getElementById('labels');

  function build(slot) {
    const lot = LOTS[slot];
    return PLOT_OFFSETS.map((o) => {
      const x = lot.x + o.x, z = lot.z + o.z, y = heightAt(x, z) + 0.25;
      const field = buildField();
      field.group.position.set(x, y, z);
      scene.add(field.group);
      const label = document.createElement('div'); label.className = 'tag'; label.style.display = 'none';
      labelsEl.appendChild(label);
      return { x, y, z, g: field.group, field, crop: null, stage: -2, label };
    });
  }
  function setCrop(v, stage, id = 'corn') {
    if (v.stage === stage && v.cropId === id) return;
    if (v.crop) { v.g.remove(v.crop); v.crop.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); v.crop = null; }
    v.stage = stage; v.cropId = id;
    if (stage >= 0) { v.crop = buildCrop(stage, id); v.g.add(v.crop); }
  }
  function drop(id) {
    const f = farms.get(id); if (!f) return;
    for (const v of f.plots) { setCrop(v, -1); scene.remove(v.g); v.field.meshes[0].material.dispose(); v.label.remove(); }
    farms.delete(id);
  }
  function set(id, slot, look) {
    if (!Number.isInteger(slot) || slot < 0 || slot >= LOTS.length) return;
    let f = farms.get(id);
    if (f && f.slot !== slot) { drop(id); f = null; }
    if (!f) { f = { slot, plots: build(slot) }; farms.set(id, f); }
    parseLook(look).forEach((s, i) => {
      const v = f.plots[i];
      const covered = ['mulching', 'mulched', 'planting', 'growing', 'ripe'].includes(s.phase);
      v.field.look(s.phase === 'wild', covered, slot);
      const dug = { composting: 0.5, composted: 1 }[s.phase];
      v.field.paint(dug ?? (s.phase === 'cleared' ? 'tilled' : null), covered);
      setCrop(v, s.stage, s.crop);
      v.note = NOTE[s.phase] || '';
      if (i === 0) {   // 집 앞 밭 이름표: 가장 많이 자란 작물의 진행률과 땅 등급
        const b = parseBest(look);
        if (b) v.note = `${CROPS[b.id].emoji} ${b.pct}% · ${LAND_GRADES[b.lv] ?? LAND_GRADES[0]}`;
      }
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
