// 두촌면 중심 마을(자은리)의 명소 3곳.
// 세 곳 모두 실제로 자은리 자은로 일대에 모여 있다(주소 기준).
// 위치는 실제 위도·경도를 게임 좌표로 바꾼 값이다 (농협 37.868521, 128.020933 = 게임 29, 8 / 1칸 = 10m, x = 29 + Δ경도×8800, z = 8 − Δ위도×11100).
//   두촌초등학교 37.8682252, 128.0170532 → (-5, 11.3)   두촌버스터미널 37.869291, 128.021048 → (30, -0.5)
// 모형이 실제보다 커서 건물끼리 겹치지 않도록 방향만 고쳤다 (터미널은 농협 앞마당을 피해 북쪽을 본다).
import * as THREE from 'three';
import { makeMat, currentQuality, loadModel, enableShadows } from './gfx.js';
import { townModel } from './house.js';
import { createTownArt } from './town-art.js';
import { heightAt } from './world.js';
import { buildingName } from './place-names.js';

export const PLACES = [
  { id: 'school', name: '두촌초등학교', emoji: '🏫', x: -5, z: 11.3, rot: 0.15 },
  // 농협(z=14)·터미널(z=23)·두촌부동산(estate.js, z=33)이 시냇물 서쪽에 같은 x=27 으로 세로로 늘어서고, 모두 서쪽(유저 밭·집터 쪽)을 본다
  { id: 'coop', name: '두촌농협', emoji: '🏪', x: 27, z: 14, rot: -Math.PI / 2 },
  { id: 'terminal', name: '두촌버스터미널', emoji: '🚌', x: 27, z: 23, rot: -Math.PI / 2 },
];

const mat = (c) => makeMat(c), rich = () => currentQuality() !== 'low';      // 품질 '낮음'은 상자로 된 간단한 건물, 그 위는 규칙으로 지은 건물(town-rules.js)
const box = (w, h, d, m, x = 0, y = 0, z = 0) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  return b;
};

function windowsRow(g, n, w, y, z, m) {
  for (let i = 0; i < n; i++) g.add(box(0.9, 0.7, 0.08, m, -w / 2 + (i + 0.5) * (w / n), y, z));
}

// 학교: 2층 긴 교사 + 운동장 + 국기 게양대 + 축구 골대
function buildSchool() {
  const g = new THREE.Group();
  const wall = mat('#f1ead8'), roof = mat('#c8664a'), glass = mat('#a9cbe0');
  if (rich()) g.add(townModel('school'));
  else {
    g.add(box(10, 4.4, 3.4, wall, 0, 2.2, 0));
    g.add(box(10.4, 0.35, 3.8, roof, 0, 4.55, 0));
    windowsRow(g, 6, 10, 1.4, 1.72, glass);
    windowsRow(g, 6, 10, 3.2, 1.72, glass);
    g.add(box(1.4, 1.8, 0.1, mat('#7a5534'), 0, 0.9, 1.73));
  }
  // 운동장(흙) + 골대
  g.add(box(10, 0.06, 7, mat('#cdb78f'), 0, 0.03, 6));
  const white = mat('#ffffff');
  [-4.6, 4.6].forEach((x) => {
    g.add(box(0.1, 1.2, 0.1, white, x, 0.6, 5));
    g.add(box(0.1, 1.2, 0.1, white, x, 0.6, 7));
    g.add(box(0.1, 0.1, 2.1, white, x, 1.2, 6));
  });
  // 국기 게양대
  g.add(box(0.1, 5, 0.1, mat('#cfcfcf'), 5.6, 2.5, 2.6));
  g.add(box(0.9, 0.6, 0.03, white, 6.05, 4.6, 2.6));
  return g;
}

// 농협: 단층 건물 + 넓은 처마 + 앞 주차 공간 + 쌓인 포대. art: 간판과 유리 속 그림(town-art.js, 낮음이면 없음)
function buildCoop(art) {
  const g = new THREE.Group();
  if (art) g.add(townModel('coop'), art.models.coop);
  else {
    const sack = mat('#e2d8b8');
    g.add(box(7, 3, 4, mat('#efe7d3'), 0, 1.5, 0));
    g.add(box(7.6, 0.3, 5.2, mat('#2f6b4a'), 0, 3.15, 0.4));
    g.add(box(4.5, 1.6, 0.08, mat('#a9cbe0'), -0.6, 1.1, 2.02));
    g.add(box(1.2, 2, 0.08, mat('#8aa8b8'), 2.3, 1, 2.02));
    g.add(box(4.4, 0.7, 0.1, mat('#2c6e49'), 0, 2.55, 2.06));   // 간판 자리(글자는 화면 이름표로)
    [[-3, 2.6], [-2.4, 2.6], [-2.7, 3.2]].forEach(([x, z], i) => g.add(box(0.55, 0.3, 0.8, sack, x, 0.18 + (i === 2 ? 0.3 : 0), z)));
  }
  g.add(box(7, 0.05, 3, mat('#9d9a90'), 0, 0.03, 3.6));         // 앞마당
  return g;
}

// 버스터미널: 작은 대합실 + 지붕 있는 승강장 + 시골 버스 한 대
function buildTerminal(art) {
  const g = new THREE.Group();
  const wall = mat('#efe7d3'), roof = mat('#2b7f86');
  if (art) { const t = townModel('terminal'); t.add(art.models.terminal); t.position.x = -2; g.add(t); }
  else {
    g.add(box(4, 2.6, 3, wall, -2, 1.3, 0));
    g.add(box(4.4, 0.25, 3.4, roof, -2, 2.72, 0));
    g.add(box(1.6, 1.1, 0.08, mat('#a9cbe0'), -2.4, 1.4, 1.52));
    g.add(box(1.1, 1.9, 0.08, mat('#8a6440'), -1.1, 0.95, 1.52));              // 출입문
    g.add(box(1.5, 0.45, 0.1, mat('#1f5d66'), -2.4, 2.2, 1.56));                // 매표소 표지판 자리(글자는 화면 이름표)
    // 승강장 지붕
    const post = mat('#8d8d8d');
    [[1, 1.4], [4.5, 1.4]].forEach(([x, z]) => g.add(box(0.15, 2.4, 0.15, post, x, 1.2, z)));
    g.add(box(4.2, 0.12, 2.2, roof, 2.75, 2.45, 0.6));
    g.add(box(3, 0.4, 0.5, mat('#8a6440'), 2.75, 0.25, -0.1)); // 대기 의자
  }
  // 버스: 군청 앞 버스와 같은 모형(hc-traffic.js)을 조금 줄여 세운다. 낮음이거나 못 받으면 상자로 된 버스
  const bus = new THREE.Group();
  bus.add(box(5.6, 2, 2.1, mat('#3f8f6b'), 0, 1.2, 0));
  bus.add(box(5.62, 0.6, 2.12, mat('#f0e7d0'), 0, 1.55, 0));
  bus.add(box(5.64, 0.5, 2.14, mat('#a9cbe0'), 0, 1.6, 0));
  const tire = mat('#2b2b2b');
  [[-1.8, 1.05], [1.8, 1.05], [-1.8, -1.05], [1.8, -1.05]].forEach(([x, z]) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 10), tire);
    t.rotation.x = Math.PI / 2; t.position.set(x, 0.4, z); bus.add(t);
  });
  bus.position.set(3.05, 0, 3.72);
  if (art) loadModel('assets/models/car_bus.glb', () => enableShadows(bus)).then((m) => { if (m !== bus) { m.scale.setScalar(0.8); m.rotation.y = Math.PI; m.position.set(3.05, 0.05, 3.72); } g.add(m); });
  else g.add(bus);
  g.add(box(10, 0.05, 6.5, mat('#9d9a90'), 1.5, 0.03, 2));       // 아스팔트 마당
  const line = mat('#e9e5d8'); for (const [x, z, w, d] of [[3.05, 4.95, 6.5, 0.09], [-0.2, 3.7, 0.09, 2.6], [6.3, 3.7, 0.09, 2.6]]) g.add(box(w, 0.02, d, line, x, 0.065, z));      // 버스 칸
  return g;
}

const BUILDERS = { school: buildSchool, coop: buildCoop, terminal: buildTerminal };

export function createPlaces(scene) {
  const labelsEl = document.getElementById('labels');
  const entrances = {}, art = rich() ? createTownArt() : null;
  const items = PLACES.map((p) => {
    const g = BUILDERS[p.id](art);
    g.position.set(p.x, heightAt(p.x, p.z) - 0.05, p.z);
    g.rotation.y = p.rot;
    g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    scene.add(g);
    g.updateMatrixWorld(true);
    if (p.id === 'terminal') { const e = g.localToWorld(new THREE.Vector3(-1.1, 0, 2.6)); entrances.terminal = { x: e.x, z: e.z }; }
    if (p.id === 'terminal') { const e = g.localToWorld(new THREE.Vector3(-0.55, 0, 3.9)); entrances.busDriver = { x: e.x, z: e.z, rot: p.rot + 0.15 }; }   // 버스 기사 자리(버스 앞, 길 쪽을 본다)
    if (p.id === 'coop') { const e = g.localToWorld(new THREE.Vector3(2.3, 0, 3.6)); entrances.coop = { x: e.x, z: e.z }; }   // 출입문 앞
    if (p.id === 'coop') { const e = g.localToWorld(new THREE.Vector3(0.6, 0, 4.4)); entrances.coopStaff = { x: e.x, z: e.z, rot: p.rot }; }   // 안내 직원 자리(출입문 옆, 길 쪽을 본다)
    const el = document.createElement('div');
    el.className = 'tag sign';
    el.textContent = `${p.emoji} ${p.name}`;   // 면 이름이 정해지면 setFace 가 바꿔요
    labelsEl.appendChild(el);
    return { ...p, el, pos: new THREE.Vector3(p.x, heightAt(p.x, p.z) + 6, p.z) };
  });

  const v = new THREE.Vector3();
  function updateLabels(camera, show) {
    for (const it of items) {
      v.copy(it.pos).project(camera);
      const dist = camera.position.distanceTo(it.pos);
      const visible = show && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && dist < 60;
      it.el.style.display = visible ? '' : 'none';
      if (visible) it.el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
    }
  }
  // 내가 있는 면 이름을 앞에 붙여 건물 이름표를 바꾼다 (예: 화촌면 → 화촌초등학교)
  function setFace(regionName) {
    for (const it of items) { it.name = buildingName(regionName, it.id); it.el.textContent = `${it.emoji} ${it.name}`; }
    art?.setNames(Object.fromEntries(['coop', 'terminal'].map((id) => [id, buildingName(regionName, id)])));
  }
  return { updateLabels, entrances, setFace };
}
