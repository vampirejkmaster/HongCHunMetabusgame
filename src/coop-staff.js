// 두촌농협 앞 안내 직원(가상 인물): 가까이 가면 지금 게임 계절에 맞는 작물을 추천한다. THREE 로 그린다.
import * as THREE from 'three';
import { heightAt } from './world.js';
import { recommendLine } from './game-season.js';

export const NEAR_R = 9;

export function createCoopStaff(scene, createCharacter, spot, getSeason) {
  const ch = createCharacter({ shirt: '#3f8f5a', hat: true, scale: 0.97 });
  const y = heightAt(spot.x, spot.z);
  ch.root.position.set(spot.x, y, spot.z);
  ch.root.rotation.y = spot.rot;
  scene.add(ch.root);
  const bubble = document.createElement('div');
  bubble.className = 'speech'; bubble.style.display = 'none';
  document.getElementById('labels').appendChild(bubble);
  const head = new THREE.Vector3(spot.x, y + 1.9, spot.z);
  const v = new THREE.Vector3();
  let wasNear = false;
  return {
    recommend: () => recommendLine(getSeason()),
    update(dt, playerPos) {
      ch.update(dt, 0);
      const near = Math.hypot(playerPos.x - spot.x, playerPos.z - spot.z) < NEAR_R;
      if (near && !wasNear) ch.wave();
      wasNear = near;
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
