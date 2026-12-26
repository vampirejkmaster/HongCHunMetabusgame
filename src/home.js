// 집 한 채: 집, 명패, 쉬는 의자, 선풍기, (내 집이면) 수확 박스. 내 집과 접속 중인 이웃 집을 같이 다룬다.
import * as THREE from 'three';
import { makeMat, currentQuality } from './gfx.js';
import { houseModel, houseMats, houseLook } from './house.js';
import { MY_HOUSE } from './house-rules.js';
import { heightAt } from './world.js';
import { LOTS, HOME_SPOTS } from './lots.js';

const mat = (c) => makeMat(c);
const M = {
  wall: mat('#efe6d2'), roof: mat('#5a7f9e'), door: mat('#7a5534'), glass: mat('#a9cbe0'),
  wood: mat('#a47c4f'), fan: mat('#dfe6ea'), blade: mat('#7ab6e0'), cloth: mat('#c9b99a'),
  box: mat('#c49a62'), tape: mat('#8a6440'),
};
const box = (w, h, d, m, x = 0, y = 0, z = 0) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  return b;
};
const MAX_BOXES_SHOWN = 12;
let HM = null;      // 규칙으로 지은 집의 재질. 처음 지을 때 한 번만 만든다

// 선풍기는 여름에만 쓴다. 다른 계절에는 천으로 싸 둔 모습
function buildFan(summer) {
  const g = new THREE.Group();
  g.add(box(0.5, 0.08, 0.4, M.fan, 0, 0.04, 0), box(0.08, 0.8, 0.08, M.fan, 0, 0.45, 0));
  if (summer) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 6, 18), M.fan);
    ring.position.y = 1.05;
    g.add(ring, box(0.6, 0.12, 0.05, M.blade, 0, 1.05, 0), box(0.12, 0.6, 0.05, M.blade, 0, 1.05, 0));
  } else {
    const cover = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 8), M.cloth);
    cover.position.y = 0.85;
    g.add(cover);
  }
  return g;
}

// 집 몸체. 그래픽 품질 '낮음'은 상자와 고깔로 된 간단한 집
function buildBody() {
  if (currentQuality() !== 'low') return houseModel(MY_HOUSE, HM ??= houseMats({ wall: '#efe6d2', stone: '#a39d90', wood: '#8a6240', door: '#7a5534', glass: '#a9cbe0', frame: '#6e5232', roof: '#5a7f9e', ridge: '#48687f' }));
  const g = new THREE.Group(), roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.4, 4), M.roof);
  roof.position.y = 2.6; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.85);
  g.add(box(3.2, 1.9, 2.6, M.wall, 0, 0.95, 0), roof, box(0.7, 1.3, 0.1, M.door, 0.6, 0.65, 1.31), box(0.7, 0.6, 0.1, M.glass, -0.7, 1.1, 1.31));
  return g;
}

function buildHouse(season) {
  const g = new THREE.Group();
  const at = (obj, spot) => { obj.position.set(spot.x, 0, spot.z); g.add(obj); };

  const house = buildBody();
  house.add(box(0.12, 1.2, 0.12, M.wood, 1.5, 0.6, 1.9), box(0.8, 0.35, 0.08, M.wood, 1.5, 1.2, 1.9));   // 입구 명패 기둥
  at(house, HOME_SPOTS.house);

  const chair = new THREE.Group();   // 쉬는 의자
  chair.add(box(0.8, 0.1, 0.7, M.wood, 0, 0.45, 0), box(0.8, 0.7, 0.1, M.wood, 0, 0.82, -0.32));
  for (const x of [-0.34, 0.34]) for (const z of [-0.28, 0.28]) chair.add(box(0.08, 0.45, 0.08, M.door, x, 0.22, z));
  at(chair, HOME_SPOTS.chair);
  at(buildFan(season === 'summer'), HOME_SPOTS.fan);

  g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  return g;
}

export function createHomes(scene, season) {
  const labelsEl = document.getElementById('labels');
  const homes = new Map();           // key('me' 또는 이웃 id) → { slot, group, tag }
  const boxes = new THREE.Group();
  scene.add(boxes);
  let boxKey = '';

  function remove(key) {
    const h = homes.get(key); if (!h) return;
    scene.remove(h.group); h.tag.remove();
    h.group.traverse((m) => { if (m.isMesh) m.geometry.dispose(); });
    homes.delete(key);
  }
  function set(key, slot, name) {
    let h = homes.get(key);
    if (!h || h.slot !== slot) {
      remove(key);
      const lot = LOTS[slot];
      const group = buildHouse(season);
      group.position.set(lot.x, heightAt(lot.x, lot.z), lot.z);
      scene.add(group);
      const tag = document.createElement('div');
      tag.className = 'tag sign'; tag.style.display = 'none';
      labelsEl.appendChild(tag);
      h = { slot, group, tag };
      homes.set(key, h);
    }
    h.tag.textContent = `🏠 ${name}`;
    h.mine = key === 'me';                     // 이름표는 우리 집만 띄워요
  }

  // 밤이면 창문에 불이 켜지고(약 2초에 걸쳐), 땅에 눈이 쌓인 만큼 지붕에도 쌓인다. 간단한 집('낮음')에는 없다
  let light = null;
  function setLook(night, snow, dt) {
    if (!HM) return;
    light = light === null ? +night : Math.min(1, Math.max(0, light + (night ? dt : -dt) / 2)); houseLook(HM, light, snow);
  }

  // 내 집 안 자리(의자·박스 등)의 월드 좌표
  function spot(name) {
    const h = homes.get('me'); if (!h) return null;
    const lot = LOTS[h.slot], s = HOME_SPOTS[name];
    return { x: lot.x + s.x, z: lot.z + s.z };
  }

  // 수확 박스: 밭 하나 수확할 때마다 하나씩 집 옆에 쌓인다
  function setBoxes(count) {
    const mine = homes.get('me'); if (!mine) return;
    const key = `${mine.slot}:${count}`;
    if (key === boxKey) return;
    boxKey = key;
    for (const m of boxes.children) m.traverse((o) => o.geometry?.dispose());
    boxes.clear();
    const p = spot('boxes'), y = heightAt(p.x, p.z);
    for (let i = 0; i < Math.min(count, MAX_BOXES_SHOWN); i++) {
      const g = new THREE.Group();
      g.add(box(0.6, 0.42, 0.55, M.box, 0, 0.21, 0), box(0.12, 0.43, 0.56, M.tape, 0, 0.21, 0));
      g.position.set(p.x, y + Math.floor(i / 6) * 0.44, p.z - 1.6 + (i % 6) * 0.65);
      g.traverse((m) => { m.castShadow = true; });
      boxes.add(g);
    }
  }

  const v = new THREE.Vector3();
  function place(el, x, y, z, camera, show) {
    v.set(x, y, z).project(camera);
    const vis = show && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
    el.style.display = vis ? '' : 'none';
    if (vis) el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
  }
  function updateLabels(camera, show) {
    for (const h of homes.values()) {
      const p = h.group.position;
      place(h.tag, p.x + HOME_SPOTS.house.x + 1.5, p.y + 1.9, p.z + HOME_SPOTS.house.z + 1.9, camera, show && h.mine && camera.position.distanceTo(p) < 45);
    }
  }

  return {
    set, remove, spot, setBoxes, setLook, updateLabels,
    list: () => [...homes].map(([key, h]) => ({ key, x: LOTS[h.slot].x, z: LOTS[h.slot].z })),
  };
}
