// 농부(나와 이웃): 블렌더로 만든 모형과 동작 25가지. 모형이 오기 전이나 못 불러왔을 때는 전에 쓰던 캐릭터가 대신한다
// 모형 만드는 법: 저장소 밖 '모델링/농부' 폴더. 남녀는 뼈·동작 이름이 같아 파일만 바꾸면 된다
import * as THREE from 'three';
import { createCharacter, eatPose, EAT_SEC, BITES } from './character.js';
import { loadGltf } from './gfx.js';

const FILES = { man: 'assets/models/farmer.glb', woman: 'assets/models/farmer_woman.glb' };
const SIZE = 1.17;                    // 모형 1.71m → 게임 속 키 2.0
const HOLD_AT = 1.4;                  // 'Catch' 동작에서 왼손을 치켜든 때(초)
const LIE_UP = 0.47;                  // 의자·평상에 누웠을 때 등이 놓이는 높이
// 인사 단추의 네 가지. 순서는 서버로 보내는 번호이므로 바꾸지 않는다
export const EMOTES = [
  { id: 'basic', name: '기본', clip: 'Wave', face: 'Basic', say: '👋 안녕하세요!' },
  { id: 'happy', name: '행복', clip: 'Happy', face: 'Happy', say: '😄 정말 신나요!' },
  { id: 'surprise', name: '놀람', clip: 'Surprise', face: 'Surprise', say: '😮 깜짝이야!' },
  { id: 'sad', name: '슬픔', clip: 'Sad', face: 'Sad', say: '😢 조금 슬퍼요…' },
];
const SIT = { chair: 'Sit', floor: 'SitFloor', edge: 'SitEdge', lie: 'Lie' };

const cache = new Map();
function load(who) {
  if (!cache.has(who)) cache.set(who, loadGltf(FILES[who]).then((g) => {
    g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    return g;
  }).catch((e) => { cache.delete(who); throw e; }));
  return cache.get(who);
}
// 뼈대가 있는 모형 복제: 모양과 그림은 나눠 쓰고 뼈만 새로 만든다
export function cloneRig(src) {
  const out = src.clone(true), from = [], to = [];
  src.traverse((o) => from.push(o)); out.traverse((o) => to.push(o));
  const twin = new Map(from.map((o, i) => [o, to[i]]));
  from.forEach((o, i) => { if (o.isSkinnedMesh) to[i].bind(new THREE.Skeleton(o.skeleton.bones.map((b) => twin.get(b)), o.skeleton.boneInverses), o.bindMatrix); });
  return out;
}

// 삽·쇠스랑·괭이: 블렌더로 만든 모형(저장소 밖 '모델링/도구' 폴더). 못 불러오면 아래의 간단한 모양을 그대로 쓴다
let farmTools;
const loadTools = () => farmTools ??= loadGltf('assets/models/tools.glb').then((g) => {
  g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.userData.shared = true; } });
  return g.scene;
}).catch((e) => { farmTools = null; throw e; });
// 손에 드는 것: y = 자루가 뻗는 쪽, z = 손가락 쪽 (모형 크기 기준)
const paint = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
let toolMats;
// 홍천 9경을 모두 걸은 사람이 밀짚모자에 두르는 물빛 띠. 머리뼈 기준 자리이고, 모자가 뒤로 기운 만큼 함께 기울인다
function buildBand() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#3fb8c9', roughness: 0.45, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.157, 0.052, 20, 1, true), m); ring.position.y = 0.032; g.add(ring);
  for (const s of [-1, 1]) { const tail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.008, 0.13), m); tail.position.set(s * 0.024, 0.024, -0.21); tail.rotation.set(-0.15, -s * 0.2, 0); g.add(tail); }      // 뒤로 늘어진 끈
  g.position.set(0, 0.258, -0.007); g.rotation.x = -0.239; return g;
}
function buildTools() {
  toolMats ??= { wood: paint('#8a6440'), iron: paint('#9aa3ab'), dark: paint('#3b3b3b'), pole: paint('#2f5d50'), can: paint('#4f8f86') };
  const { wood, iron, dark, pole, can } = toolMats, part = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; return b; };
  const group = (...p) => { const g = new THREE.Group(); g.add(...p); g.visible = false; return g; };
  // 낚싯대는 다섯 마디. 물고기가 당기면 끝으로 갈수록 휜다
  const tip = new THREE.Object3D(), joints = Array.from({ length: 5 }, (_, i) => { const g = new THREE.Group(); g.position.y = i ? 0.33 : 0.105; g.add(part(0.03 - i * 0.003, 0.335, 0.03 - i * 0.003, pole, 0, 0.165, 0)); return g; });
  joints.reduce((a, b) => { a.add(b); return b; }); joints[4].add(tip); tip.position.y = 0.325;
  return { tip, joints, tools: {
    hoe: group(part(0.035, 1.22, 0.035, wood, 0, 0.19, 0), part(0.2, 0.05, 0.17, iron, 0, 0.785, 0.065)),
    shovel: group(part(0.035, 0.92, 0.035, wood, 0, 0.06, 0), part(0.18, 0.28, 0.03, iron, 0, 0.64, 0)),
    fork: group(part(0.035, 0.92, 0.035, wood, 0, 0.06, 0), part(0.22, 0.035, 0.035, iron, 0, 0.53, 0), ...[-0.095, 0, 0.095].map((x) => part(0.026, 0.25, 0.026, iron, x, 0.66, 0))),
    rod: group(part(0.03, 0.34, 0.03, dark, 0, -0.05, 0), joints[0], part(0.05, 0.05, 0.05, iron, 0, 0, 0.045)),
    can: group(part(0.03, 0.14, 0.03, can, 0, 0, 0), part(0.16, 0.18, 0.19, can, 0, 0, 0.125), part(0.03, 0.22, 0.03, can, 0, 0.19, 0.1)),
  } };
}

export function createFarmer(who = 'man') {
  const old = createCharacter(), { root } = old;                 // 대신 서 있는 캐릭터. 자리(root)는 끝까지 같이 쓴다
  const oldBody = root.children[0];
  let model = null, mixer = null, clips = null, grip = null, left = null, kit = null, faces = {}, waders = null, now = null, gone = false;
  let sitting = false, mode = 'chair', tool = null, tilling = false, held = null, eatKind = null, eatT = 0, wade = false, shirt = null, band = null, hold = false, stage = null;
  let shot = null, face = 'Basic', faceT = 0, lift = 0, showing = false;          // shot: 한 번만 하는 동작 { name, left }
  const q = new THREE.Quaternion(), r = new THREE.Quaternion(), tilt = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);

  function wear() { const want = who; load(want).then((g) => {
    if (gone || want !== who) return;
    if (model) undress();
    model = cloneRig(g.scene); model.scale.setScalar(SIZE);
    clips = new Map(g.animations.map((c) => [c.name, c])); mixer = new THREE.AnimationMixer(model);
    model.traverse((o) => { if (o.name.startsWith('Face')) faces[o.name.slice(4)] = o; if (o.name === 'Waders') waders = o; });
    grip = model.getObjectByName('gripR'); left = model.getObjectByName('gripL'); kit = buildTools(); for (const t of Object.values(kit.tools)) grip.add(t);
    const mine = kit;
    loadTools().then((src) => {
      if (gone || mine !== kit) return;
      for (const id of ['hoe', 'fork', 'shovel']) { const t = kit.tools[id]; t.children.forEach((o) => o.geometry.dispose()); t.clear(); t.add(src.getObjectByName(id).clone()); }
    }).catch(() => { /* 간단한 모양으로 계속한다 */ });
    if (held) hang(held);
    if (band) hangBand();
    paintShirt(); showFace(); showTool(); waders.visible = wade;
    oldBody.visible = false; root.add(model); update(0, 0);
  }).catch(() => { /* 지금 모습 그대로 계속한다 */ }); }
  wear();
  // 입고 있던 모형을 벗는다. 나눠 쓰는 모양·그림은 남기고 이 사람 것만 지운다. 손에 든 것(held)과 띠는 새 모형이 이어받는다
  function undress() {
    mixer.stopAllAction(); if (held) grip.remove(held); band?.removeFromParent();
    root.remove(model); freeModel(); now = null; shot = null; faces = {}; bent = 0;
  }
  function freeModel() {
    model?.traverse((o) => { if (o.isSkinnedMesh) { o.skeleton.dispose(); if (o.material.userData.mine) o.material.dispose(); } });
    if (kit) for (const t of Object.values(kit.tools)) t.traverse((o) => { if (!o.userData.shared) o.geometry?.dispose(); });
  }

  function paintShirt() { if (shirt) model.traverse((o) => { if (o.isMesh && o.material.name === 'Shirt') { o.material = o.material.clone(); o.material.color.set(shirt); o.material.userData.mine = true; } }); }
  function showFace() { for (const [k, o] of Object.entries(faces)) o.visible = k === face; }
  function setFace(f, sec) { face = f; faceT = sec; showFace(); }
  function showTool() { if (!kit) return; const id = shot?.name === 'Water' ? 'can' : tool; for (const [k, o] of Object.entries(kit.tools)) o.visible = k === id; kit.tools.rod.scale.y = sitting ? 0.42 : 1; }   // 얼음 구멍 앞에서는 짧은 대
  let bent = 0; const pullTo = new THREE.Vector3(), bendAxis = new THREE.Vector3(1, 0, 0);
  function hangBand() { band.scale.setScalar(who === 'woman' ? 0.92 : 1); model.getObjectByName('head').add(band); }      // 여성은 모자가 조금 작다
  function hang(o) { o.position.set(0, 0, 0); o.scale.setScalar(1 / SIZE); grip.add(o); }

  function play(name, { once = false, rate = 1, fade = 0.18 } = {}) {
    const a = mixer.clipAction(clips.get(name)); a.timeScale = rate;
    if (now === a) return a;
    a.reset().setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat).play(); a.clampWhenFinished = once; a.timeScale = rate;
    if (now) a.crossFadeFrom(now, fade, false);
    now = a; return a;
  }
  // 한 번만 하는 동작. from: 앞부분을 건너뛰는 초
  function act(name, { rate = 1, from = 0 } = {}) {
    if (!mixer || sitting) return;
    const T = clips.get(name).duration; shot = { name, left: (T - from) / rate };
    if (now === mixer.clipAction(clips.get(name))) now = null;
    play(name, { once: true, rate }).time = from; showTool();
  }
  const base = (speed) => eatKind === 'beer' ? 'DrinkBeer' : eatKind ? 'EatChicken' : sitting ? (tool === 'rod' ? 'IceFish' : SIT[mode]) : hold ? 'BowHold' : tilling ? (tool === 'hoe' || tool === 'fork' ? 'Till' : 'Dig') : speed > 0.08 ? 'Walk' : tool === 'rod' ? (stage ? 'Reel' : 'RodIdle') : 'Idle';

  function update(dt, speed) {
    if (eatKind && (eatT += dt) >= EAT_SEC[eatKind]) eat(null);
    if (!model) { old.update(dt, speed); return; }
    if (sitting) speed = 0;
    const pause = showing && shot?.name === 'Catch' && now.time >= HOLD_AT; if (pause) { speed = 0; now.paused = true; }      // 물고기를 치켜든 채 멈춘다
    if (shot && !pause && ((shot.left -= dt) <= 0 || speed > 0.25 || sitting)) { shot = null; showTool(); }     // 걷기 시작하면 하던 동작을 멈춘다
    if (faceT > 0 && (faceT -= dt) <= 0) { face = 'Basic'; showFace(); }
    if (!shot) { const b = base(speed); play(b, { rate: b === 'Walk' ? Math.max(0.45, speed) * 1.1 : eatKind === 'beer' ? 3 / EAT_SEC.beer : eatKind ? 2.2 * BITES / EAT_SEC.chicken : 1, fade: b === 'Lie' ? 0.9 : 0.2 }); }
    lift += ((sitting && mode === 'lie' ? LIE_UP : 0) - lift) * Math.min(1, dt * 3); model.position.y = lift;
    mixer.update(dt);
    if (held) {      // 손이 돌아도 잔은 똑바로, 마실 때만 기운다
      const { lift: k, sip } = eatPose(eatKind, eatT); model.updateWorldMatrix(true, true);
      held.quaternion.copy(grip.getWorldQuaternion(q)).invert().multiply(root.getWorldQuaternion(r)).multiply(tilt.setFromAxisAngle(X, eatKind === 'beer' ? -1.15 * sip : -0.75 * k));
    }
  }
  function eat(kind, prop = null) {
    if (!model) { old.eat(kind, prop); }
    else if (held) grip.remove(held);
    eatKind = kind; eatT = 0; held = kind ? prop : null;
    if (held && model) hang(held);
  }
  function emote(i = 0) {
    const e = EMOTES[i] ?? EMOTES[0];
    if (!model) { old.wave(); return; }
    act(e.clip); setFace(e.face, clips.get(e.clip).duration + 0.4);
  }
  return {
    root, update, eat, emote, act,
    wave() { emote(0); },
    // 남녀 바꾸기(군청에서 주민등록할 때)
    setWho(w) { if (w !== who) { who = w; wear(); } },
    // 낚시: 'cast'(던지기)와 'catch'(잡았다)는 한 번만, 'reel'·'fight'(물고기와 당기기)는 이어지는 동안, null 은 기다리기
    fish(s) { if (s === 'cast') act('Cast', { from: 0.5 }); else if (s === 'catch') { act('Catch'); setFace('Happy', 2.6); } else { if (s === 'fight' && stage !== 'fight') act('Hook'); stage = s; } },
    // k: 휘는 정도 0~1, to: 고기가 있는 자리
    bendRod(k, to) {
      if (!kit || !model) return; bent += (k - bent) * 0.3; if (bent < 0.004) { if (bent) { bent = 0; for (const j of kit.joints) j.quaternion.identity(); } return; }
      if (k) { const d = kit.tools.rod.worldToLocal(pullTo.copy(to)); bendAxis.set(d.z, 0, -d.x).normalize(); }
      kit.joints.forEach((j, i) => j.quaternion.setFromAxisAngle(bendAxis, bent * (sitting ? 0.4 : 1) * (0.06 + 0.07 * i)));
    },
    till(on) { tilling = !!on; old.till(on); },
    rodTip(out) { return model ? kit.tip.getWorldPosition(out) : old.rodTip(out); },
    setWaders(on) { wade = !!on; old.setWaders(on); if (waders) waders.visible = wade; },
    setTool(id) { if (tool === id) return; tool = id; old.setTool(id); showTool(); },
    sit(on, m = 'chair') { sitting = !!on; if (SIT[m]) mode = m; old.sit(on, m); showTool(); },
    get sitting() { return sitting; },
    get eating() { return eatKind ? eatT : -1; },
    bow(sec = 1.6) { if (model) act('Bow', { rate: 2.2 / Math.max(1.4, sec) }); else old.bow(sec); },
    holdBow(on) { hold = !!on; old.holdBow(on); },
    setShirt(c) { shirt = c; old.root.traverse((o) => { if (o.isMesh && o.material.color?.getHexString() === 'd9774a') { o.material = o.material.clone(); o.material.color.set(c); } }); if (model) paintShirt(); },
    wearBand() { if (band) return; band = buildBand(); if (model) hangBand(); },
    get ready() { return !!model; },
    // 잡은 물고기 들어 보이기: 켜 둔 동안 'Catch' 의 치켜든 자세에 머문다. leftHand: 왼손 자리
    present(on) { showing = on; if (on) setFace('Happy', 4); else if (now) now.paused = false; },
    leftHand(out) { return left.getWorldPosition(out); },
    // 이웃이 나갈 때: 나눠 쓰는 모양·그림은 남기고 이 사람 것만 지운다
    dispose() {
      gone = true; mixer?.stopAllAction(); if (model) root.remove(model);
      root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
      freeModel();
    },
  };
}
