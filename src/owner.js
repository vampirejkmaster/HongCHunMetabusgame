// 🍗 홍천치킨 주인장: 머리 위 말풍선과 이야기 고르는 상자. 말과 자리는 owner-talk.js. 모형과 동작은 coop-staff.js 의 person
import * as THREE from 'three';
import { heightAt } from './world.js';
import { person, STAFF_FILES } from './coop-staff.js';
import { HELLO, OWNER_AT, OWNER_R, TOPICS, ownerLine } from './owner-talk.js';

const SAY_SEC = 6, HEAD = 2.45, HAIL_R = 6;      // HAIL_R: 이 안으로 다가오면 한 번 손을 흔든다

// sky(): 지금 날씨      onHeard(): 이야기를 하나 들었을 때
export function createOwner(scene, createCharacter, sky, onHeard) {
  const body = person(scene, STAFF_FILES.owner, OWNER_AT, () => createCharacter({ shirt: '#c8372d', hat: true, scale: 0.97 })), { root } = body, v = new THREE.Vector3(), y = heightAt(OWNER_AT.x, OWNER_AT.z);
  const bubble = document.createElement('div');
  bubble.className = 'speech'; bubble.style.display = 'none'; bubble.style.wordBreak = 'keep-all'; bubble.style.zIndex = 5;      // 바로 앞에 선 내 이름표보다 위
  document.getElementById('labels').appendChild(bubble);
  const box = document.createElement('div'), last = {};
  box.className = 'escape-box hidden'; box.innerHTML = '<b>무슨 이야기를 들을까요?</b>';
  let said = '', left = 0, hailed = false, turn = OWNER_AT.rot;
  const say = (text) => { said = text; left = SAY_SEC; body.greet('Talk'); }, close = () => box.classList.add('hidden');
  const add = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', () => { close(); fn(); }); box.appendChild(b); };
  for (const [id, { label }] of Object.entries(TOPICS)) add(label, () => { say(last[id] = ownerLine(id, last[id], sky())); onHeard(); });
  add('👋 다음에 올게요', () => { left = 0; });
  document.body.appendChild(box);
  return {
    root,
    get asking() { return !box.classList.contains('hidden'); },
    dist: (p) => Math.hypot(p.x - OWNER_AT.x, p.z - OWNER_AT.z),
    talk() { say(HELLO); box.classList.remove('hidden'); },
    // me: 같은 마을에 서 있는 내 자리(다른 곳이거나 창을 열었으면 null). 떠나면 상자를 닫는다. here: 이 마을에 있는지
    update(dt, me, here) {
      if (here) body.update(dt);
      if (me) { const by = this.dist(me) < HAIL_R; if (by && !hailed && !left) body.greet('Wave'); hailed = by; }
      const near = !!me && this.dist(me) < OWNER_R + 0.6;
      if (this.asking) { if (near) left = SAY_SEC; else { close(); left = 0; } }      // 고르는 동안에는 첫마디가 사라지지 않는다
      left = Math.max(0, left - dt);
      if (left > 0 && near) turn = Math.atan2(me.x - OWNER_AT.x, me.z - OWNER_AT.z); else if (!near) turn = OWNER_AT.rot;
      root.rotation.y += Math.atan2(Math.sin(turn - root.rotation.y), Math.cos(turn - root.rotation.y)) * Math.min(1, dt * 6);
    },
    updateLabels(camera, show) {
      if (bubble.textContent !== said) bubble.textContent = said;
      v.set(OWNER_AT.x, y + HEAD, OWNER_AT.z).project(camera);
      const vis = show && left > 0 && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      bubble.style.display = vis ? '' : 'none';
      if (!vis) return;
      const half = bubble.offsetWidth / 2 + 8, x = Math.min(innerWidth - half, Math.max(half, (v.x * 0.5 + 0.5) * innerWidth));      // 좁은 화면에서 글이 잘리지 않게 안쪽으로
      bubble.style.transform = `translate(-50%, -100%) translate(${x}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px)`;
    },
  };
}
