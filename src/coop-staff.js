// 두촌농협 앞 안내 직원(가상 인물): 가까이 가면 지금 게임 계절에 맞는 작물을 추천한다. THREE 로 그린다.
import * as THREE from 'three';
import { heightAt } from './world.js';
import { recommendLine } from './game-season.js';
import { loadModel } from './gfx.js';
import { assetUrl } from './gfx-rules.js';

export const NEAR_R = 9;

export function createCoopStaff(scene, createCharacter, spot, getSeason) {
  const ch = createCharacter({ shirt: '#3f8f5a', hat: true, scale: 0.97 });
  const y = heightAt(spot.x, spot.z);
  ch.root.position.set(spot.x, y, spot.z);
  ch.root.rotation.y = spot.rot;
  scene.add(ch.root);
  // AI로 만든 농부 모델(GLB)이 있으면 코드 모형 대신 보여준다. 없거나 실패하면 코드 모형 그대로. NPC 전용(플레이어·접속자는 그대로)
  let glb = null, glbT = 0;
  loadModel(assetUrl('hongchunFarmer-lite.glb'), null).then((m) => {
    if (!m || !m.children.length) return;
    const box = new THREE.Box3().setFromObject(m), h = box.max.y - box.min.y;
    if (!(h > 0.05)) return;
    m.scale.setScalar(1.7 / h);
    m.position.set(spot.x, y - box.min.y * (1.7 / h), spot.z);
    m.rotation.y = spot.rot;
    scene.add(m); ch.root.visible = false; glb = m;
  });
  const bubble = document.createElement('div');
  bubble.className = 'speech'; bubble.style.display = 'none';
  document.getElementById('labels').appendChild(bubble);
  const head = new THREE.Vector3(spot.x, y + 1.9, spot.z);
  const v = new THREE.Vector3();
  let wasNear = false;
  return {
    get model() { return glb; },
    recommend: () => recommendLine(getSeason()),
    update(dt, playerPos) {
      ch.update(dt, 0);
      if (glb) { glbT += dt; glb.rotation.y = spot.rot + Math.sin(glbT * 0.8) * 0.06; }   // 가만히 서서 살짝 몸을 흔들어요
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
