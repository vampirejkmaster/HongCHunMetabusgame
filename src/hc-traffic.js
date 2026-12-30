// 홍천읍 군청 앞 도로의 차들. 승용차·경운기·군용트럭이 오가고, 들어올 때는 버스가 서서 사람을 내려 준다.
// 3D 모형(assets/models/car_*.glb, 만드는 법: 저장소 밖 '모델링/탈것')을 받기 전이나 못 받으면 아래의 상자 모형이 보인다.
// 앞쪽은 모델의 +x, 오른쪽은 +z 방향이다. 좌표는 군청 마당(root) 기준.
import * as THREE from 'three';
import { makeMat, loadModel } from './gfx.js';

const mat = (c) => makeMat(c);
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
const TIRE = mat('#2b2b2b');
const wheel = (g, x, z, r = 0.4, w = 0.3) => {
  const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 10), TIRE);
  t.rotation.x = Math.PI / 2; t.position.set(x, r, z); g.add(t);
};

function car(color) {
  const g = new THREE.Group();
  g.add(box(3.6, 0.9, 1.7, mat(color), 0, 0.8, 0));
  g.add(box(1.9, 0.75, 1.5, mat('#a9cbe0'), -0.2, 1.62, 0));
  [-1.1, 1.1].forEach((x) => [-0.85, 0.85].forEach((z) => wheel(g, x, z, 0.36)));
  return g;
}
function bus() {
  const g = new THREE.Group();
  g.add(box(7.4, 2.5, 2.5, mat('#3f8f6b'), 0, 1.55, 0));
  g.add(box(7.42, 0.7, 2.52, mat('#f0e7d0'), 0, 2.0, 0));
  g.add(box(7.44, 0.6, 2.54, mat('#a9cbe0'), 0, 2.05, 0));
  g.add(box(1.0, 1.7, 0.06, mat('#2d4d3c'), 1.8, 1.15, 1.27)); g.add(box(1.0, 1.7, 0.06, mat('#2d4d3c'), 1.8, 1.15, -1.27));   // 문(양쪽)
  [-2.3, 2.3].forEach((x) => [-1.2, 1.2].forEach((z) => wheel(g, x, z, 0.5)));
  return g;
}
function militaryTruck() {
  const g = new THREE.Group();
  const olive = mat('#5a6b3a'), cover = mat('#6f7f48');
  g.add(box(7.2, 0.5, 2.2, mat('#2f3a24'), 0, 0.85, 0));            // 차대
  g.add(box(1.9, 1.7, 2.2, olive, 2.6, 1.85, 0));                   // 운전석
  g.add(box(0.06, 0.7, 1.9, mat('#a9cbe0'), 3.58, 2.1, 0));          // 앞유리
  g.add(box(4.6, 0.25, 2.2, olive, -1.0, 1.2, 0));                  // 짐칸 바닥
  g.add(box(4.5, 1.5, 2.1, cover, -1.0, 2.1, 0));                   // 포장 덮개
  [2.3, -0.3, -2.3].forEach((x) => [-1.05, 1.05].forEach((z) => wheel(g, x, z, 0.55, 0.4)));
  return g;
}
function tiller() {   // 경운기: 앞에 엔진·손잡이, 뒤에 짐수레
  const g = new THREE.Group();
  const red = mat('#c0392b'), steel = mat('#555b60'), wood = mat('#8a6440');
  g.add(box(1.0, 0.8, 0.8, red, 1.9, 1.0, 0));
  g.add(box(0.7, 0.5, 0.6, steel, 2.5, 1.0, 0));
  g.add(box(1.4, 0.12, 0.12, steel, 0.8, 1.7, 0.35)); g.add(box(1.4, 0.12, 0.12, steel, 0.8, 1.7, -0.35));   // 손잡이
  g.add(box(2.2, 0.15, 1.5, wood, -0.7, 0.75, 0));                  // 수레 바닥
  g.add(box(2.2, 0.5, 0.1, wood, -0.7, 1.05, 0.7)); g.add(box(2.2, 0.5, 0.1, wood, -0.7, 1.05, -0.7));
  wheel(g, 1.7, 0.55, 0.5, 0.35); wheel(g, 1.7, -0.55, 0.5, 0.35);
  wheel(g, -1.3, 0.8, 0.4, 0.25); wheel(g, -1.3, -0.8, 0.4, 0.25);
  return g;
}

const ROAD_Z = 23, LANE = 1.7;            // 도로 가운데 z 와 차선 간격(서쪽 가는 차선은 건물 쪽(북쪽))
const X_END = 75;
const BOXES = { car, bus, truck: militaryTruck, tiller };
export const VEHICLE_FILES = Object.fromEntries(Object.keys(BOXES).map((k) => [k, `assets/models/car_${k}.glb`]));
const SPECS = [   // [종류, 속도, 방향(+1 동쪽 / -1 서쪽), 길이, 승용차 색]
  ['car', 9, 1, 3.6, '#d8453b'], ['car', 10, -1, 3.6, '#e8e4d8'], ['car', 8, 1, 3.6, '#3b6fd8'],
  ['car', 9, -1, 3.6, '#f0c63c'], ['truck', 6, 1, 7.2], ['truck', 6.5, -1, 7.2],
  ['tiller', 2.6, -1, 5], ['tiller', 2.4, 1, 5], ['bus', 7, 1, 7.4],
];
const DOOR_OPEN = [0.1, 0.7], DOOR_SHUT = [1.9, 2.5];   // 버스가 선 뒤 문이 열리고 닫히는 때(초). 사람은 0.8초에 내린다
const ramp = (t, [a, b]) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const laneZ = (dir) => ROAD_Z + (dir > 0 ? LANE : -LANE);   // 동쪽(+x)으로 가는 차는 남쪽 차선(우측통행)

export const HC_STOP = { x: 0, z: laneZ(-1) };   // 도착 버스가 서는 자리(서쪽 가는 차선, 오른쪽 문이 군청 마당 쪽)
export const HC_DOOR = { x: 0, z: HC_STOP.z - 2.1 };   // 버스 문 앞 땅 (도로 가장자리 위)

export function createHcTraffic(root) {
  const list = [], models = {};   // models: 받은 3D 모형(종류별 원본)
  let asked = false;
  function dress(v) {   // 상자 모형을 3D 모형으로 바꾼다
    const g = models[v.kind]; if (!g) return;
    const m = g.clone(true); v.m.clear(); v.m.add(m);
    v.axles = m.children.filter((c) => c.name.startsWith('axle')); v.door = m.getObjectByName('door');
    v.axles.forEach((c) => c.traverse((x) => { x.castShadow = false; }));
    if (v.color) { const b = m.getObjectByName('body'); b.material = b.material.clone(); b.material.color.set(v.color); }   // 색은 차체에만
  }
  // 홍천읍으로 떠날 때 부른다. 네 파일을 한 번만 받고, 못 받은 것은 다음에 부를 때 다시 받는다
  async function load() {
    if (asked) return; asked = true;
    await Promise.all(Object.entries(VEHICLE_FILES).map(async ([k, file]) => {
      if (models[k]) return;
      const g = await loadModel(file); if (!g) { asked = false; return; }
      models[k] = g; list.filter((v) => v.kind === k).forEach(dress);
    }));
  }
  const add = (kind, base, dir, len, x, color) => {
    const m = models[kind] ? new THREE.Group() : BOXES[kind](color); m.rotation.y = dir > 0 ? 0 : Math.PI; m.position.set(x, 0, laneZ(dir)); root.add(m);
    const v = { m, kind, color, base, cur: base, dir, len, x, wait: 0, state: 'run', axles: [] };
    dress(v); list.push(v); return v;
  };
  // 처음에는 차선마다 간격을 두고 도로 위에 흩어 놓는다
  const nextX = { 1: -X_END + 6, '-1': X_END - 6 };
  SPECS.forEach(([kind, base, dir, len, color]) => {
    const x = nextX[dir]; nextX[dir] += dir * (len + 20 + Math.random() * 12);
    add(kind, base, dir, len, Math.abs(x) > X_END ? -dir * X_END : x, color);
  });
  let arrival = null;   // { v, onDoor, t }

  const ahead = (v) => {   // 같은 차선에서 바로 앞차까지 거리와 그 차
    let best = null, gap = Infinity;
    for (const o of list) {
      if (o === v || o.dir !== v.dir || o.state === 'off') continue;
      const d = (o.x - v.x) * v.dir - (o.len + v.len) / 2;
      if (d > -1 && d < gap) { gap = d; best = o; }
    }
    return { gap, o: best };
  };

  const drop = (v) => { v.state = 'off'; v.m.visible = false; root.remove(v.m); list.splice(list.indexOf(v), 1); arrival = null; };

  function arrive(onDoor) {
    load();
    if (arrival) drop(arrival.v);   // 지난번 버스가 남아 있으면 치우고 새로 온다
    for (const o of list) {         // 느린 경운기 등에 막히지 않게 버스 앞뒤 차선을 비운다(잠시 뒤 도로 끝에서 다시 나온다)
      if (o.dir === -1 && o.x > -25 && o.x < 40) { o.x = -(X_END + 5); o.m.visible = false; o.wait = 3 + Math.random() * 9; }
    }
    const v = add('bus', 12, -1, 7.4, 24); v.state = 'in';
    arrival = { v, onDoor, t: 0 };
  }

  function update(dt) {
    for (const v of list) {
      if (v.state === 'off') continue;
      if (v.wait > 0) {   // 도로 끝에서 사라진 뒤 잠깐 쉬었다 반대편 끝에서 다시 나온다 (그 자리가 비었을 때만)
        v.wait -= dt;
        if (v.wait <= 0) {
          const x = -v.dir * X_END;
          if (list.some((o) => o !== v && o.dir === v.dir && o.state !== 'off' && Math.abs(o.x - x) < 14)) v.wait = 0.5;
          else { v.x = x; v.m.visible = true; v.cur = v.base; }
        }
        continue;
      }
      let want = v.base;
      if (v.state === 'in') want = Math.min(v.base, 1.5 + Math.max(0, v.x - HC_STOP.x) * 1.1);
      else if (v.state === 'stop') want = 0;
      const { gap, o } = ahead(v);
      if (gap < 5.5) want = 0; else if (gap < 10) want = Math.min(want, o.cur);
      v.cur += Math.max(-14 * dt, Math.min(5 * dt, want - v.cur));   // 부드럽게 가속·감속
      v.x += v.dir * v.cur * dt;
      if (v.state === 'in' && v.x <= HC_STOP.x + 0.05) { v.x = HC_STOP.x; v.cur = 0; v.state = 'stop'; arrival.t = 0; }
      v.m.position.x = v.x;
      for (const c of v.axles) c.rotation.z -= v.cur * dt / c.position.y;   // 바퀴 축의 높이가 곧 반지름
      if (Math.abs(v.x) > X_END + 4) {
        if (v === arrival?.v) drop(v);
        else { v.m.visible = false; v.wait = 3 + Math.random() * 9; }
      }
    }
    if (arrival?.v.state === 'stop') {
      const a = arrival; a.t += dt;
      if (a.v.door) {   // 가운데 문: 살짝 나와서 뒤로 밀린다
        const p = a.v.door.position, k = ramp(a.t, DOOR_OPEN) - ramp(a.t, DOOR_SHUT); a.shut ??= p.clone();
        p.set(a.shut.x - k, a.shut.y, a.shut.z + 0.07 * Math.min(1, k * 5));
      }
      if (a.onDoor && a.t > 0.8) { a.onDoor(HC_DOOR); a.onDoor = null; }   // 문이 열리고 사람이 내린다
      if (a.t > 2.6) a.v.state = 'out';                                     // 내려 주고 다시 앞(서쪽)으로 떠난다
    }
    if (arrival?.v.state === 'out') arrival.v.base = 9;
  }
  return { update, arrive, load };
}
