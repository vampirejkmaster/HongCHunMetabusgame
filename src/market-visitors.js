// 시장에 놀러 온 무리: 아이와 함께 나온 부모, 저희끼리 놀러 온 아이들. 5일장과 홍천 시장이 함께 쓴다.
// 정해진 길을 오가며 걷다가, 플레이어 가까이 지나갈 때 홍천 이야기를 한 마디씩 주고받는다(한 번에 한 무리만).
import * as THREE from 'three';
import { FAMILY, KIDS } from './hongcheon-talk.js';
import { makeDeck } from './rest-quotes.js';
import { lineSeconds } from './elder-talk.js';

const nextTalk = { family: makeDeck(FAMILY), kids: makeDeck(KIDS) };      // 두 시장이 함께 써서 다 듣기 전에는 같은 이야기가 안 나온다
const HEAR = 14;                                                          // 이 거리 안의 무리만 말한다
const KID = [
  { shirt: '#f2c94c', hair: '#2f2a26', scale: 0.62 }, { shirt: '#ef7b8a', hair: '#4a2f22', longHair: true, scale: 0.6 },
  { shirt: '#5fb0e0', hair: '#1f1f1f', scale: 0.68 }, { shirt: '#8fd08a', hair: '#3a2a1c', longHair: true, scale: 0.66 },
];
const MOM = { shirt: '#c98bb8', hair: '#3a2a20', longHair: true }, DAD = { shirt: '#4a6fa5', hair: '#1f1f1f' };
// 말하는 순서대로. 가족은 아이가 먼저 말한다
const GROUPS = [
  { kind: 'family', looks: [KID[0], MOM] }, { kind: 'kids', looks: [KID[1], KID[2]] },
  { kind: 'family', looks: [KID[3], DAD, KID[1]] }, { kind: 'kids', looks: [KID[2], KID[3], KID[0]] },
];
const SPOT = [[-0.45, 0], [0.45, 0], [0, -0.95]];                          // 무리 안에서 서는 자리 [옆, 앞뒤]

// lanes: 무리마다 오가는 길 [x1, z1, x2, z2] (root 기준). tag: 장면의 이름표 만들기
export function createVisitors(root, createCharacter, tag, lanes) {
  const groups = GROUPS.map((g, i) => {
    const [x1, z1, x2, z2] = lanes[i], len = Math.hypot(x2 - x1, z2 - z1);
    const people = g.looks.map((look) => { const ch = createCharacter({ hat: false, ...look }); root.add(ch.root); return { ch, top: 2.15 * (look.scale ?? 1) + 0.35 }; });
    return { ...g, people, x1, z1, ux: (x2 - x1) / len, uz: (z2 - z1) / len, len, at: len * (0.2 + i * 0.2), dir: i % 2 ? 1 : -1, speed: g.kind === 'kids' ? 1.25 : 0.85 };
  });
  const bubble = tag('', new THREE.Vector3(), 'tag speech talk');
  let talk = null, left = 1.5;                                             // talk: { g, lines, n }

  // near: 플레이어 자리(root 기준)
  return function update(dt, near) {
    for (const g of groups) {
      const pace = talk?.g === g ? 0.4 : 1;                                // 이야기할 때는 천천히 걷는다
      g.at += g.dir * g.speed * pace * dt;
      if (g.at < 0 || g.at > g.len) { g.dir = -g.dir; g.at = Math.max(0, Math.min(g.len, g.at)); }
      const fx = g.ux * g.dir, fz = g.uz * g.dir;
      g.people.forEach(({ ch }, i) => {
        const [side, back] = SPOT[i];
        ch.root.position.set(g.x1 + g.ux * g.at + fz * side + fx * back, 0, g.z1 + g.uz * g.at - fx * side + fz * back);
        ch.root.rotation.y = Math.atan2(fx, fz);
        ch.update(dt, 0.8 * pace);
      });
    }
    if ((left -= dt) <= 0) {
      if (talk && ++talk.n < talk.lines.length) left = lineSeconds(talk.lines[talk.n]);
      else if (talk) { talk = null; left = 1.5 + Math.random() * 2.5; }
      else {
        const dist = (g) => Math.hypot(g.people[0].ch.root.position.x - near.x, g.people[0].ch.root.position.z - near.z);
        const g = groups.reduce((a, b) => (dist(b) < dist(a) ? b : a));
        if (dist(g) < HEAR) { talk = { g, lines: nextTalk[g.kind](), n: 0 }; left = lineSeconds(talk.lines[0]); } else left = 0.5;
      }
      if (talk) talk.g.people[talk.n % 2].ch.wave();
    }
    bubble.text = talk ? talk.lines[talk.n] : '';
    if (talk) { const who = talk.g.people[talk.n % 2], p = who.ch.root.position; bubble.pos.set(p.x, who.top, p.z); }
  };
}
