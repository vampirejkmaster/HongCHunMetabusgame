// 👋 마을의 이장. 첫 퀘스트 동안은 마을 가운데 서 있고, 그 뒤에는 마을을 한 바퀴씩 돈다. 말과 길은 chief-talk.js, 모형은 chief-model.js. 이장이 없는 면에는 아무도 서지 않는다
import * as THREE from 'three';
import { heightAt } from './world.js';
import { LOTS, LOT_HALF } from './lots.js';
import { solidsOf, blocked } from './solids.js';
import { createChief as createModel } from './chief-model.js';
import { CHIEF_AT, LAP_SEC, TALK_R, WALKS, hasChief, nextLine, walkAt } from './chief-talk.js';

const ASIDE = 0.9, SAY_SEC = 6, WAIT_SEC = 10, MOVES = ['stretch', 'twist'];      // 사람에게서 떨어져 지나가는 너비 / 말풍선이 떠 있는 시간 / 이야기한 뒤 서 있는 시간 / 멈춘 곳에서 하는 운동

const outside = (x, z) => !LOTS.some((l) => Math.abs(x - l.x) < LOT_HALF.w + 0.35 && Math.abs(z - l.z) < LOT_HALF.d + 0.35);

// nature: 나무와 바위 자리(world.js)
export function createChief(scene, nature) {
  const walls = solidsOf('duchon', { nature }), open = (x, z) => outside(x, z) && !blocked(walls, x, z);
  const at = { ...CHIEF_AT }, v = new THREE.Vector3();
  const bubble = document.createElement('div');
  bubble.className = 'speech'; bubble.style.display = 'none'; bubble.style.wordBreak = 'keep-all';
  document.getElementById('labels').appendChild(bubble);
  let id = null, body = null, last = '', left = 0, hi = false;      // hi: 모형이 오면 손을 흔든다
  let walks = false, mine = 0, seen = 0, wait = 0, moves = 0, ox = 0, oz = 0;      // moves: 멈춘 곳에서 한 운동 수. ox·oz: 사람을 비켜 길에서 벗어난 만큼. mine: 이장이 따라가는 시각. 멈추면 늦어지고, 다시 걸으면 조금 빨리 걸어 지금 시각을 따라잡는다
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
      body?.dispose(); body = null; id = next; left = 0; last = ''; hi = false; wait = 0; moves = 0; ox = oz = 0; at.rot = null;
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
      let speed = 0, turn = CHIEF_AT.rot, rest = false;
      walks = !stay && WALKS.includes(id);
      if (!walks) Object.assign(at, CHIEF_AT);
      else {
        const old = walkAt(mine);
        if (!me || real < 0 || real > 5) mine = now;                                             // 안 보고 있던 동안의 일은 건너뛴다
        else if (!talking) { speed = !old.rest && now - mine > 0.2 ? 1.5 : 1; mine = Math.min(now, mine + real * speed); }
        if (now - mine > LAP_SEC) mine += LAP_SEC;
        const p = walkAt(mine); turn = p.rot;
        rest = p.rest; if (rest) speed = 0;
        if (!me) ox = oz = 0;
        else if (speed) {                                                                       // 길에 사람이 서 있으면 옆으로 비켜 돌아간다
          const sin = Math.sin(p.rot), cos = Math.cos(p.rot), mx = me.x - p.x, mz = me.z - p.z, ahead = mx * sin + mz * cos, side = mx * cos - mz * sin;
          const free = (go) => [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].every((s) => open(p.x + sin * s + cos * go, p.z + cos * s - sin * go));
          const [a, b] = side < -0.01 ? [side + ASIDE, side - ASIDE] : [side - ASIDE, side + ASIDE];
          const go = !(ahead > -0.8 && ahead < 2.2 && Math.abs(side) < ASIDE) ? 0 : free(a) ? a : free(b) ? b : 0;      // 양쪽이 다 집터나 건물이면 그냥 지나간다
          const vx = go * cos - ox, vz = -go * sin - oz, v = Math.hypot(vx, vz), k = v ? Math.min(1, 0.7 * speed * dt / v) : 0;
          ox += vx * k; oz += vz * k; if (dt && k) turn = Math.atan2(sin * speed + vx * k / dt, cos * speed + vz * k / dt);
        }
        at.x = p.x + ox; at.z = p.z + oz;
      }
      if (walks && talking && me) turn = Math.atan2(dx, dz);
      const off = at.rot === null ? 0 : Math.atan2(Math.sin(turn - at.rot), Math.cos(turn - at.rot)); at.rot = at.rot === null ? turn : at.rot + off * Math.min(1, dt * 6);
      body.root.position.set(at.x, heightAt(at.x, at.z), at.z); body.root.rotation.y = at.rot;
      body.walk(speed);
      if (!rest) moves = 0;
      else if (!talking && !body.exercising && Math.abs(off) < 0.8 && moves < MOVES.length) body[MOVES[moves++]]();      // 거의 돌아서면 바로 시작한다(늦으면 손에 든 물건이 잠깐 나타났다 사라진다)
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
