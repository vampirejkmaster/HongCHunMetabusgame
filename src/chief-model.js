// 면마다 한 분씩 있는 이장(가상 인물) 모형: 농부와 같은 몸·뼈대이고 동작은 서 있기·손 흔들기·고개 숙이기 셋
// 모형 만드는 법: 저장소 밖 '모델링/이장' 폴더. 내 면 이장의 파일만 받고, 못 받으면 코드로 만든 캐릭터가 대신 선다
import * as THREE from 'three';
import { createCharacter } from './character.js';
import { loadGltf, disposeModel } from './gfx.js';

export const CHIEF_FILES = {
  duchon: 'assets/models/chief_duchon.glb',
  hwachon: 'assets/models/chief_hwachon.glb',
  nam: 'assets/models/chief_nam.glb',
};
const BODY = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3);      // 손을 흔들고 숙일 때까지 몸 전체가 들어가는 둘레(모형 크기 기준)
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
  let mixer = null, clips = null, faces = {}, now = null, spare = null, gone = false;

  loadGltf(CHIEF_FILES[region]).then((g) => {
    if (gone) { disposeModel(g.scene); return; }
    const model = g.scene; model.scale.setScalar(SIZE);
    model.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.boundingSphere = BODY; }      // 화면 밖이거나 다른 장면이면 그리지 않는다
      if (o.name.startsWith('Face')) faces[o.name.slice(4)] = o;
    });
    mixer = new THREE.AnimationMixer(model);
    clips = new Map(g.animations.map((c) => [c.name, mixer.clipAction(c)]));
    for (const id of ['Wave', 'Bow']) { const a = clips.get(id); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
    mixer.addEventListener('finished', (e) => { if (e.action === now) play('Idle'); });
    now = clips.get('Idle').play(); showFace('Basic'); mixer.update(0);
    root.add(model);
  }).catch(() => {
    if (gone) return;
    mixer = null; root.clear();
    spare = createCharacter(STAND_IN[region]); root.add(spare.root);
  });

  function showFace(f) { for (const [k, o] of Object.entries(faces)) o.visible = k === f; }
  function play(name) {
    const a = clips.get(name);
    a.reset().play();
    if (now !== a) a.crossFadeFrom(now, 0.18, false);
    now = a; showFace(name === 'Wave' ? 'Happy' : 'Basic');
  }
  return {
    root,
    update(dt) { mixer?.update(dt); spare?.update(dt, 0); },
    wave() { if (mixer) play('Wave'); else spare?.wave(); },
    bow() { if (mixer) play('Bow'); else spare?.bow(2.2); },
    get ready() { return !!mixer; },
    dispose() { gone = true; mixer?.stopAllAction(); mixer = spare = null; root.removeFromParent(); disposeModel(root); root.clear(); },
  };
}
