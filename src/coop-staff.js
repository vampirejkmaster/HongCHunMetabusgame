// 두촌농협 앞 안내 직원과 터미널의 버스 기사(둘 다 가상 인물). 가까이 가면 직원은 손을 흔들고 지금 게임 계절에 맞는 작물을 추천하고, 기사는 거수경례를 한다
// 모형은 농부와 같은 몸·뼈대다. 만드는 법: 저장소 밖 '모델링/마을건물과사람' 폴더. 못 받으면 코드로 만든 캐릭터가 대신 선다
import * as THREE from 'three';
import { heightAt } from './world.js';
import { recommendLine } from './game-season.js';
import { loadGltf } from './gfx.js';

export const NEAR_R = 9;
export const STAFF_FILES = { staff: 'assets/models/coop_staff.glb', driver: 'assets/models/bus_driver.glb', owner: 'assets/models/chicken_owner.glb' };
const BODY = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3), SIZE = 1.17, FAR = 60;      // chief-model.js 와 같은 둘레와 크기 · 이보다 멀면 움직임을 셈하지 않는다

// 제자리에 서 있는 사람(홍천치킨 주인장도 쓴다: src/owner.js). greet: 차례로 한 번씩 할 동작
export function person(scene, file, spot, standIn) {
  const root = new THREE.Group(), faces = {}; let mixer = null, clips = null, now = null, queue = [];
  root.position.set(spot.x, heightAt(spot.x, spot.z), spot.z); root.rotation.y = spot.rot; scene.add(root);
  let spare = null;
  function play(name) {
    const a = clips.get(name), was = now; now = a.reset().play(); if (was && was !== a) a.crossFadeFrom(was, 0.2, false);
    for (const [k, o] of Object.entries(faces)) o.visible = k === (name === 'Idle' ? 'FaceBasic' : 'FaceHappy');
  }
  loadGltf(file).then((g) => {
    g.scene.scale.setScalar(SIZE);
    g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.boundingSphere = BODY; } if (o.name.startsWith('Face')) faces[o.name] = o; });
    mixer = new THREE.AnimationMixer(g.scene); clips = new Map(g.animations.map((c) => [c.name, mixer.clipAction(c)]));
    for (const [k, a] of clips) if (k !== 'Idle') { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
    mixer.addEventListener('finished', (e) => { if (e.action === now) play(queue.shift() ?? 'Idle'); });
    play(queue.shift() ?? 'Idle'); mixer.update(0); root.add(g.scene);
  }).catch(() => { mixer = null; root.clear(); spare = standIn(); root.add(spare.root); });
  return {
    root,
    get ready() { return !!mixer; },
    greet(...names) { queue = names; if (mixer) play(queue.shift()); else spare?.wave(); },
    update(dt) { mixer?.update(dt); spare?.update(dt, 0); },
  };
}

export function createCoopStaff(scene, createCharacter, spot, getSeason, driverSpot) {
  const crowd = [
    { spot, r: NEAR_R, hello: ['Wave', 'Talk'], body: person(scene, STAFF_FILES.staff, spot, () => createCharacter({ shirt: '#3f8f5a', hat: true, scale: 0.97 })) },
    { spot: driverSpot, r: 6, hello: ['Salute'], body: person(scene, STAFF_FILES.driver, driverSpot, () => createCharacter({ shirt: '#8fb3cf', hat: true, scale: 0.97 })) },
  ];
  const bubble = document.createElement('div');
  bubble.className = 'speech'; bubble.style.display = 'none';
  document.getElementById('labels').appendChild(bubble);
  const head = new THREE.Vector3(spot.x, heightAt(spot.x, spot.z) + 2.15, spot.z);
  const v = new THREE.Vector3();
  return {
    get model() { return crowd[0].body.ready ? crowd[0].body.root : null; },
    recommend: () => recommendLine(getSeason()),
    update(dt, playerPos) {
      for (const p of crowd) {
        const d = Math.hypot(playerPos.x - p.spot.x, playerPos.z - p.spot.z), near = d < p.r;
        if (near && !p.near) p.body.greet(...p.hello);
        p.near = near; if (d < FAR) p.body.update(dt);
      }
    },
    updateLabels(camera, show, playerPos) {
      const near = show && Math.hypot(playerPos.x - spot.x, playerPos.z - spot.z) < NEAR_R;
      const text = near ? `🧑‍🌾 농협 직원: ${recommendLine(getSeason())}` : '';
      if (bubble.textContent !== text) bubble.textContent = text;
      v.copy(head).project(camera);
      const vis = near && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      bubble.style.display = vis ? '' : 'none';
      if (vis) bubble.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
    },
  };
}
