// 면마다 한 분씩 있는 이장(가상 인물) 모형: 농부와 같은 몸·뼈대이고 동작은 서 있기·손 흔들기·고개 숙이기·걷기·기지개·허리 돌리기
// 모형 만드는 법: 저장소 밖 '모델링/이장걷기' 폴더. 내 면 이장의 파일만 받고, 못 받으면 코드로 만든 캐릭터가 대신 선다
import * as THREE from 'three';
import { createCharacter } from './character.js';
import { loadGltf, disposeModel } from './gfx.js';

export const CHIEF_FILES = {
  duchon: 'assets/models/chief_duchon.glb',
  hwachon: 'assets/models/chief_hwachon.glb',
  nam: 'assets/models/chief_nam.glb',
};
const BODY = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3);      // 손을 흔들고 숙일 때까지 몸 전체가 들어가는 둘레(모형 크기 기준)
export const CHIEF_WALK = 1;           // 걷기 동작을 제 빠르기로 틀 때 1초에 가는 칸
export const CHIEF_SEC = { stretch: 3.6, twist: 4.8 };      // 운동 한 번의 길이(초)
const EMPTY = ['Walk', 'Stretch', 'Twist'], HOLD_AFTER = 0.25;      // 빈손으로 하는 동작 · 끝나고 물건을 다시 들 때까지(초). 운동과 걷기 사이에 물건이 깜빡이지 않는다
const SIZE = 1.17;                    // farmer.js 의 SIZE 와 같다
// 모형을 못 받았을 때 대신 설 캐릭터의 옷
const STAND_IN = {
  duchon: { shirt: '#74492c', hat: true },
  hwachon: { shirt: '#8f3650', hat: false, hair: '#4b332b', scale: 0.95 },
  nam: { shirt: '#86aec6', hat: false, hair: '#25211f' },
};

// 이장이 없는 면이면 null. root 의 자리와 방향은 부르는 쪽이 정한다(rotation.y 0 = 남쪽을 본다)
export function createChief(region) {
  if (!Object.hasOwn(CHIEF_FILES, region)) return null;
  const root = new THREE.Group();
  let mixer = null, clips = null, faces = {}, now = null, spare = null, gone = false, held = null;
  let walking = 0, left = 0, sport = null, stood = HOLD_AFTER;      // walking: 1초에 가는 칸 · left: 운동이 끝날 때까지 남은 초 · stood: 물건을 드는 동작으로 바뀐 뒤 지난 초

  loadGltf(CHIEF_FILES[region]).then((g) => {
    if (gone) { disposeModel(g.scene); return; }
    const model = g.scene; model.scale.setScalar(SIZE);
    model.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.boundingSphere = BODY; }      // 화면 밖이거나 다른 장면이면 그리지 않는다
      if (o.name.startsWith('Face')) faces[o.name.slice(4)] = o;
      if (o.name === 'Held') held = o;
    });
    mixer = new THREE.AnimationMixer(model);
    clips = new Map(g.animations.map((c) => [c.name, mixer.clipAction(c)]));
    for (const id of ['Wave', 'Bow', 'Stretch', 'Twist']) { const a = clips.get(id); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
    mixer.addEventListener('finished', (e) => { if (e.action === now) play(walking ? 'Walk' : 'Idle'); });
    pace(); now = clips.get(walking ? 'Walk' : 'Idle').play(); showFace('Basic'); if (held) held.visible = !walking; mixer.update(0);
    root.add(model);
  }).catch(() => {
    if (gone) return;
    mixer = null; root.clear();
    spare = createCharacter(STAND_IN[region]); root.add(spare.root);
  });

  const pace = () => { if (walking) clips.get('Walk').timeScale = walking / CHIEF_WALK; };      // 발이 미끄러지지 않게 걷는 빠르기에 맞춘다
  function showFace(f) { for (const [k, o] of Object.entries(faces)) o.visible = k === f; }
  function play(name) {
    const a = clips.get(name);
    a.reset().play();
    if (now !== a) a.crossFadeFrom(now, 0.18, false);
    now = a; showFace(name === 'Wave' ? 'Happy' : 'Basic');
    if (EMPTY.includes(name)) { if (held) held.visible = false; stood = 0; }
  }
  function exercise(id, name) { walking = 0; sport = id; left = CHIEF_SEC[id]; if (mixer) play(name); else if (id === 'stretch') spare?.wave(); }
  return {
    root,
    update(dt) {
      left = Math.max(0, left - dt); mixer?.update(dt);
      if (held && !held.visible && !EMPTY.includes(now.getClip().name) && (stood += dt) >= HOLD_AFTER) held.visible = true;
      if (!spare) return;
      const turn = sport === 'twist' && left > 0 ? left / CHIEF_SEC.twist * Math.PI * 4 : 0;
      spare.update(dt, 0.6 * walking); spare.root.rotation.set(Math.sin(turn) * 0.12, 0, (1 - Math.cos(turn)) * 0.06);
    },
    // 손 흔들기와 고개 숙이기는 물건을 든 채로 한다. 하던 운동은 그만두고, 걷던 중이면 끝난 뒤 다시 걷는다
    wave() { left = 0; if (mixer) play('Wave'); else spare?.wave(); },
    bow() { left = 0; if (mixer) play('Bow'); else spare?.bow(2.2); },
    // 지금 걷는 빠르기(1초에 가는 칸). 0 이면 선다. 자리는 부르는 쪽이 옮긴다. 매 프레임 불러도 된다
    walk(speed) {
      const was = walking; walking = Math.max(0, Number(speed) || 0);
      if (mixer) pace();
      if (!walking === !was) return;
      if (walking) left = 0;
      if (mixer && (walking || now === clips.get('Walk'))) play(walking ? 'Walk' : 'Idle');
    },
    // 제자리 운동 한 번. 걷던 중이면 멈춰 서고, 끝나면 서 있는다. 하는 동안 exercising 이 true 다(모형이 아직 안 왔어도 같다)
    stretch() { exercise('stretch', 'Stretch'); },
    twist() { exercise('twist', 'Twist'); },
    get exercising() { return left > 0; },
    get ready() { return !!mixer; },
    dispose() { gone = true; mixer?.stopAllAction(); mixer = spare = null; root.removeFromParent(); disposeModel(root); root.clear(); },
  };
}
