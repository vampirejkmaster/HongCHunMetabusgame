// 👋 마을 가운데 서 있는 이장. 말과 자리는 chief-talk.js, 모형은 chief-model.js. 이장이 없는 면에는 아무도 서지 않는다
import * as THREE from 'three';
import { heightAt } from './world.js';
import { createChief as createModel } from './chief-model.js';
import { CHIEF_AT, hasChief, nextLine } from './chief-talk.js';

const SAY_SEC = 6;

export function createChief(scene) {
  const y = heightAt(CHIEF_AT.x, CHIEF_AT.z), head = new THREE.Vector3(CHIEF_AT.x, y + 2.1, CHIEF_AT.z), v = new THREE.Vector3();
  const bubble = document.createElement('div');
  bubble.className = 'speech'; bubble.style.display = 'none'; bubble.style.wordBreak = 'keep-all';
  document.getElementById('labels').appendChild(bubble);
  let id = null, body = null, last = '', left = 0, hi = false;      // hi: 모형이 오면 손을 흔든다
  return {
    get here() { return id !== null; },
    get root() { return body?.root; },
    get ready() { return !!body?.ready; },
    get said() { return left > 0 ? last : ''; },
    // 내 면이 정해지면 바로 부른다. 버스를 타는 동안 모형을 받아 둔다
    setRegion(region) {
      const next = hasChief(region) ? region : null;
      if (next === id) return;
      body?.dispose(); body = null; id = next; left = 0; last = ''; hi = false;
      if (!id) return;
      body = createModel(id);
      body.root.position.set(CHIEF_AT.x, y, CHIEF_AT.z); body.root.rotation.y = CHIEF_AT.rot;
      scene.add(body.root);
    },
    wave() { hi = true; },
    talk() { last = nextLine(id, last); left = SAY_SEC; hi = true; },
    update(dt) {
      left = Math.max(0, left - dt);
      if (hi && body?.root.children.length) { hi = false; body.wave(); }
      body?.update(dt);
    },
    updateLabels(camera, show) {
      if (bubble.textContent !== last) bubble.textContent = last;
      v.copy(head).project(camera);
      const vis = show && left > 0 && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      bubble.style.display = vis ? '' : 'none';
      if (vis) bubble.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px)`;
    },
  };
}
