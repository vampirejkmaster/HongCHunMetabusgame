// 🐟 잡은 물고기를 왼손에 들어 보이는 장면: 3D 물고기가 팔딱거린다. 모형 만드는 법: 저장소 밖 '모델링/물고기' 폴더
import * as THREE from 'three';
import { loadGltf } from './gfx.js';
import { FISH_FILES, showLength, flapAt, leapAt, stretchAt } from './fish-show-rules.js';

const ready = new Map(), loading = new Set();
// 입질이 왔을 때 그 어종만 뒤에서 한 번 받아 두고 계속 다시 쓴다
export function loadFish(id) {
  if (!FISH_FILES[id] || ready.has(id) || loading.has(id)) return;
  loading.add(id);
  loadGltf(FISH_FILES[id]).then(({ scene }) => {
    const hang = new THREE.Group(); hang.add(scene); hang.updateMatrixWorld(true);
    scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; const m = o.material; m.emissive.set('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = 0.16; } });
    // 스스로 조금 빛나게 해서 밤에도 무늬가 보인다. 마디마다 옆으로 휘는 축(등 쪽)을 뼈 기준으로 바꿔 둔다
    const bones = [1, 2, 3].map((i) => { const b = scene.getObjectByName(`spine${i}`); return { b, rest: b.quaternion.clone(), axis: new THREE.Vector3(0, 1, 0).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert()) }; });
    scene.position.set(0.045, 0.07, 0); hang.rotation.order = 'YZX';      // 아래턱을 잡은 손이 원점에 오게
    ready.set(id, { hang, bones });
  }).catch(() => { /* 모형 없이 카드만 보여 준다 */ }).finally(() => loading.delete(id));
}

// 받아 둔 모형의 겉면 { geometry, material }. 아직 없으면 undefined
export const fishModel = (id) => ready.get(id)?.hang.getObjectByProperty('isMesh', true);

const turn = new THREE.Quaternion(), hand = new THREE.Vector3(), spot = new THREE.Vector3();
// 시작하지 못하면(모형이 아직 없음) null
export function startFishShow(player, { id, cm, from }, power) {
  const fish = ready.get(id); if (!fish || !player.ready) return null;
  const { hang, bones } = fish; const long = showLength(cm); player.present(true); player.root.add(hang);
  return {
    update(t) {
      const f = flapAt(t, power), { k, up } = leapAt(t), s = stretchAt(t);
      spot.lerpVectors(from, player.leftHand(hand), k); spot.y += up;
      hang.position.copy(player.root.worldToLocal(spot)); hang.scale.set(long * s, long / Math.sqrt(s), long / Math.sqrt(s));      // 늘어난 만큼 가늘어진다
      hang.rotation.set(0, Math.PI + f.twist, Math.PI / 2 + f.swing);      // 머리는 위, 등은 바깥쪽
      bones.forEach(({ b, rest, axis }, i) => b.quaternion.copy(rest).multiply(turn.setFromAxisAngle(axis, f.bend[i])));
    },
    end() { hang.removeFromParent(); player.present(false); },
  };
}
