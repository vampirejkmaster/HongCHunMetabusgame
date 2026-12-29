// 🪝 루어의 3D 모양: 미노우와 그럽웜을 꿴 지그헤드. 앞은 +x. 게임 화면(fishing.js)과 물속 창(underwater.js)이 함께 쓴다. 모형 만드는 법: 저장소 밖 '모델링/루어'
// 색 바꾸기: setLureColor('minnow', 'silver') 한 번이면 두 화면이 함께 바뀐다. 색 목록은 lure-colors.js
import * as THREE from 'three';
import { loadGltf } from './gfx.js';
import { lureColor, lureFile } from './lure-colors.js';

const RETRY = 30000, models = new Map(), picked = {};
function model(file) {
  if (!models.has(file)) models.set(file, loadGltf(file).then((g) => { bendTail(g.scene); return g.scene; }).catch((e) => { models.delete(file); throw e; }));
  return models.get(file);
}
// 그럽웜의 말린 꼬리: 꼬리 끝(펼친 그림의 오른쪽)으로 갈수록 크게 몸통 축을 돌며 펄럭인다
const flap = { uFlap: { value: 0 }, uPhase: { value: 0 } };
function bendTail(scene) {
  const tail = scene.getObjectByName('tail'); if (!tail) return;
  tail.material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, flap);
    sh.vertexShader = 'uniform float uFlap; uniform float uPhase;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float along = clamp((uv.x * 1024. - 264.) / 755., 0., 1.), turn = uFlap * smoothstep(0., .5, along) * sin(uPhase - along * 2.5), up = transformed.y + .034;
      transformed.y = -.034 + up * cos(turn) + uFlap * .035 * along * sin(uPhase - along * 4.); transformed.z += up * sin(turn);`);
  };
}
// 물속 창의 루어 하나를 헤엄치게 한다. s: lure-rules.js 의 stepSwim 이 고친 값, nose: 머리의 기울기
export function poseLure(group, s, nose) {
  group.rotation.set(s.roll * Math.sin(s.phase), s.yaw * Math.sin(s.phase + 0.8), nose); flap.uFlap.value = s.flap; flap.uPhase.value = s.phase;
  for (const n of ['hook_front', 'hook_rear']) { const h = group.getObjectByName(n); if (h) h.rotation.set(-1.4 * s.roll * Math.sin(s.phase - 0.9), 0, s.trail + 0.3 * s.roll * Math.sin(s.phase * 2)); }      // 몸보다 조금 늦게 따라 흔들린다
}
// 화면에 그려질 때 고른 색의 모형을 한 번 받아 나눠 쓴다. 받는 동안과 못 받았을 때는 지금 모양 그대로이고, 못 받으면 조금 뒤 다시 받아 본다
function dress(group, id) {
  let shown = null, waiting = false;
  const check = () => {
    const want = lureColor(id, picked[id]); if (want === shown || waiting) return; waiting = true;
    model(lureFile(id, want)).then((scene) => { const m = scene.clone(); m.children[0].onBeforeRender = check; group.clear(); group.add(m); shown = want; waiting = false; }).catch(() => setTimeout(() => { waiting = false; }, RETRY));
  };
  group.children[0].onBeforeRender = check;
}
export function setLureColor(id, color) { picked[id] = lureColor(id, color); }

export function makeLures() {
  const bit = (geo, color, x, sx, sy, sz) => { const b = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.4 })); b.position.x = x; b.scale.set(sx, sy, sz); return b; };
  const ball = new THREE.SphereGeometry(1, 10, 8), fin = new THREE.ConeGeometry(1, 1, 4).rotateZ(-Math.PI / 2), lures = { minnow: new THREE.Group(), jighead: new THREE.Group() };
  lures.minnow.add(bit(ball, '#dfe6ea', 0, 0.3, 0.09, 0.08), bit(ball, '#d9453a', 0.2, 0.12, 0.085, 0.075), bit(fin, '#8fa3ad', -0.34, 0.16, 0.12, 0.03));
  lures.jighead.add(bit(ball, '#3c4046', 0.2, 0.1, 0.1, 0.1), bit(ball, '#a8c84a', 0, 0.22, 0.07, 0.07), bit(fin, '#c6e06a', -0.3, 0.26, 0.05, 0.1));
  for (const id in lures) dress(lures[id], id);
  return lures;
}
