// 👋 마을의 이장. 첫 퀘스트 동안은 마을 가운데 서 있고, 그 뒤에는 마을을 한 바퀴씩 돈다. 말과 길은 chief-talk.js, 모형은 chief-model.js. 이장이 없는 면에는 아무도 서지 않는다
import * as THREE from 'three';
import { heightAt } from './world.js';
import { createChief as createModel } from './chief-model.js';
import { CHIEF_AT, LAP_SEC, TALK_R, WALKS, hasChief, nextLine, walkAt } from './chief-talk.js';

const SAY_SEC = 6, WAIT_SEC = 10, BLOCK_SEC = 3;      // 말풍선이 떠 있는 시간 / 이야기한 뒤 서 있는 시간 / 앞에 사람이 있으면 기다리는 시간(그 뒤에는 지나간다)

export function createChief(scene) {
  const at = { ...CHIEF_AT }, v = new THREE.Vector3();
  const bubble = document.createElement('div');
  bubble.className = 'speech'; bubble.style.display = 'none'; bubble.style.wordBreak = 'keep-all';
  document.getElementById('labels').appendChild(bubble);
  let id = null, body = null, last = '', left = 0, hi = false;      // hi: 모형이 오면 손을 흔든다
  let walks = false, mine = 0, seen = 0, wait = 0, front = 0, doing = null;      // mine: 이장이 따라가는 시각. 멈추면 늦어지고, 다시 걸으면 조금 빨리 걸어 지금 시각을 따라잡는다
  return {
    get here() { return id !== null; },
    get at() { return at; },
    get walks() { return walks; },
    get root() { return body?.root; },
    get ready() { return !!body?.ready; },
    get said() { return left > 0 ? last : ''; },
    // 내 면이 정해지면 바로 부른다. 버스를 타는 동안 모형을 받아 둔다
    setRegion(region) {
      const next = hasChief(region) ? region : null;
      if (next === id) return;
      body?.dispose(); body = null; id = next; left = 0; last = ''; hi = false; wait = 0; doing = null; at.rot = null;
      if (!id) return;
      body = createModel(id);
      scene.add(body.root);
    },
    wave() { hi = true; },
    talk() { last = nextLine(id, last); left = SAY_SEC; wait = WAIT_SEC; hi = true; },
    // stay: 첫 퀘스트 중이라 제자리에 선다      me: 같은 마을에 있는 내 자리(다른 곳이면 null)      called: 내가 이장을 눌러 걸어가는 중
    update(dt, stay, me, called) {
      left = Math.max(0, left - dt);
      if (!id) return;
      const now = Date.now() / 1000, real = now - seen; seen = now;
      const dx = me ? me.x - at.x : 0, dz = me ? me.z - at.z : 0, d = me ? Math.hypot(dx, dz) : Infinity;
      wait = d > TALK_R ? 0 : Math.max(0, wait - dt);
      const talking = called || wait > 0;
      let speed = 0, turn = CHIEF_AT.rot, act = null;
      walks = !stay && WALKS.includes(id);
      if (!walks) Object.assign(at, CHIEF_AT);
      else {
        const old = walkAt(mine);
        front = !old.act && d < 1 && dx * Math.sin(old.rot) + dz * Math.cos(old.rot) > d * 0.5 ? front + dt : 0;
        if (!me || real < 0 || real > 5) mine = now;                                             // 안 보고 있던 동안의 일은 건너뛴다
        else if (!talking && !(front > 0 && front < BLOCK_SEC)) { speed = now - mine > 0.2 ? 1.5 : 1; mine = Math.min(now, mine + real * speed); }
        if (now - mine > LAP_SEC) mine += LAP_SEC;
        const p = walkAt(mine); at.x = p.x; at.z = p.z; turn = p.rot;
        if (p.act) speed = 0;
        if (!talking) act = p.act;
      }
      if (talking && me) turn = Math.atan2(dx, dz);
      at.rot = at.rot === null ? turn : at.rot + Math.atan2(Math.sin(turn - at.rot), Math.cos(turn - at.rot)) * Math.min(1, dt * 6);
      body.root.position.set(at.x, heightAt(at.x, at.z), at.z); body.root.rotation.y = at.rot;
      if (act !== doing) { doing = act; if (act) body[act]?.(); }
      body.walk?.(speed);
      if (hi && body.root.children.length) { hi = false; body.wave(); }
      body.update(dt);
    },
    updateLabels(camera, show) {
      if (bubble.textContent !== last) bubble.textContent = last;
      v.set(at.x, heightAt(at.x, at.z) + 2.1, at.z).project(camera);
      const vis = show && left > 0 && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      bubble.style.display = vis ? '' : 'none';
      if (vis) bubble.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px)`;
    },
  };
}
