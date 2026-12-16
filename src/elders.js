// 평상 어르신 5분(할아버지 3, 할머니 2): 두촌면 가운데 길가 평상에 둘러앉아 이야기를 나눈다. 모두 게임 속 가상 인물이다.
// 가까이 가면 공손히 두 손을 모으고, "안녕하세요 어르신" 인사를 하기 전에는 평상 가까이로 지나갈 수 없다(둘레는 얼마든지 돌아갈 수 있다).
import * as THREE from 'three';
import { heightAt } from './world.js';
import { CHATS, STORIES, HELLO_REPLIES, RELEASE_REPLY, lineSeconds } from './elder-talk.js';

export const ELDER_CENTER = { x: -5, z: 3.4 };   // 가운데 흙길 남쪽 옆 (길 위가 아니라 옆에 둔다)
export const GATE_R = 4.4;                       // 인사 전에는 이 안으로 들어갈 수 없다
export const NEAR_R = 5.4;                       // 여기까지 오면 손을 모으고 인사 버튼이 뜬다
const PLAT = { w: 4.8, d: 3.4, h: 0.4 };

const mat = (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.9 });
const WOOD = mat('#b08a58'), WOOD_D = mat('#7a5a34');

// 말하는 사람 번호별 모습과 자리 (평상 가운데 쟁반을 사이에 두고 마주 앉는다)
const PEOPLE = [
  { look: { shirt: '#7a8f6a', hat: true }, x: -1.5, row: 0 },
  { look: { shirt: '#8a6f58', hat: false, hair: '#d9d9dc', beard: '#ececec' }, x: 0, row: 0 },
  { look: { shirt: '#5f7a8f', hat: false, hair: '#b8b8bc' }, x: 1.5, row: 0 },
  { look: { shirt: '#b5578f', hat: false, hair: '#cfcfd4', scale: 0.93 }, x: -0.8, row: 1 },
  { look: { shirt: '#4f9a8a', hat: false, hair: '#a9a9b0', scale: 0.93 }, x: 0.8, row: 1 },
];

export function createElders(scene, createCharacter) {
  const { x: cx, z: cz } = ELDER_CENTER;
  const y0 = heightAt(cx, cz);
  const root = new THREE.Group();
  root.position.set(cx, y0, cz);
  scene.add(root);

  // 평상: 네모난 나무 마루 + 다리 + 가운데 쟁반(과일·차)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(PLAT.w, 0.12, PLAT.d), WOOD);
  deck.position.y = PLAT.h - 0.06;
  root.add(deck);
  for (let i = -3; i <= 3; i++) {
    const gap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.125, PLAT.d), WOOD_D);   // 널빤지 틈
    gap.position.set(i * 0.62, PLAT.h - 0.06, 0);
    root.add(gap);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, PLAT.h - 0.1, 0.2), WOOD_D);
    leg.position.set(sx * (PLAT.w / 2 - 0.2), (PLAT.h - 0.1) / 2, sz * (PLAT.d / 2 - 0.2));
    root.add(leg);
  }
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 12), mat('#8a6440'));
  tray.position.y = PLAT.h + 0.02;
  root.add(tray);
  [['#d9542f', -0.12, 0.05], ['#e7b93a', 0.1, -0.08], ['#8dbb4f', 0.12, 0.12]].forEach(([c, x, z]) => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat(c));
    f.position.set(x, PLAT.h + 0.1, z);
    root.add(f);
  });
  root.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });

  // 어르신들
  const folks = PEOPLE.map((pe) => {
    const ch = createCharacter(pe.look);
    const z = pe.row === 0 ? -1.0 : 1.0;
    ch.root.position.set(cx + pe.x, y0 + PLAT.h, cz + z);
    ch.root.rotation.y = pe.row === 0 ? 0 : Math.PI;        // 마주 보고 앉는다
    ch.sit(true, 'floor');
    scene.add(ch.root);
    const bubble = document.createElement('div');
    bubble.className = 'speech'; bubble.style.display = 'none';
    document.getElementById('labels').appendChild(bubble);
    return { ch, bubble, say: '', until: 0, head: new THREE.Vector3(cx + pe.x, y0 + PLAT.h + 1.75, cz + z) };
  });
  const sign = document.createElement('div');
  sign.className = 'tag sign'; sign.style.display = 'none'; sign.textContent = '🪵 마을 평상';
  document.getElementById('labels').appendChild(sign);

  // 이야기 돌리기: 한 묶음을 한 줄씩 말하고, 잠깐 쉰 뒤 다른 이야기
  let chat = null, line = 0, timer = 2, last = -1, clock = 0, story = false, first = -1;
  const say = (who, text, sec) => { const f = folks[who]; f.say = text; f.until = clock + sec; };
  function nextChat() {
    const list = story ? STORIES : CHATS;
    let n; do { n = Math.floor(Math.random() * list.length); } while (n === last && list.length > 1);
    if (story && first >= 0) { n = first; first = -1; }
    last = n; chat = list[n]; line = 0;
  }
  function tick(dt) {
    clock += dt; timer -= dt;
    if (timer > 0) return;
    if (!chat) nextChat();
    const [who, text] = chat[line];
    const sec = lineSeconds(text);
    say(who, text, sec);
    timer = sec + 0.6;
    if (++line >= chat.length) { chat = null; timer += story ? 0.8 : 6 + Math.random() * 6; }
  }

  let greeted = false;
  const v = new THREE.Vector3();
  return {
    center: ELDER_CENTER,
    get greeted() { return greeted; },
    reset() { greeted = false; story = false; },
    // 붙잡혔을 때: 쉬지 않고 이야기를 들려준다 / 풀려나면 한 분이 배웅한다
    shout(text) { say(0, text, 3.2); },
    startStory(firstIdx = -1) { first = firstIdx; story = true; chat = null; timer = 0.5; last = -1; },
    endStory() {
      story = false; chat = null;
      const [who, text] = RELEASE_REPLY[Math.floor(Math.random() * RELEASE_REPLY.length)];
      say(who, text, 4); timer = 6;
    },
    distance: (x, z) => Math.hypot(x - cx, z - cz),
    // 인사하면 어르신 한 분이 답한다
    greet() {
      greeted = true;
      const [who, text] = HELLO_REPLIES[Math.floor(Math.random() * HELLO_REPLIES.length)];
      say(who, text, 3.6);
      timer = Math.max(timer, 4.4);
      folks[who].ch.wave();
    },
    update(dt, near) {
      if (near) tick(dt);
      for (const f of folks) f.ch.update(dt, 0);
    },
    updateLabels(camera, show, playerPos) {
      const close = show && camera.position.distanceTo(root.position) < 40;
      for (const f of folks) {
        const text = clock < f.until ? f.say : '';
        if (f.bubble.textContent !== text) f.bubble.textContent = text;
        v.copy(f.head).project(camera);
        const vis = close && !!text && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
        f.bubble.style.display = vis ? '' : 'none';
        if (vis) f.bubble.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
      }
      v.set(cx, y0 + 2.6, cz).project(camera);
      const vis = close && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      sign.style.display = vis ? '' : 'none';
      if (vis) sign.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
    },
  };
}
