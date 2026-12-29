// 🌽 3D 작물: 밭 한 칸의 열두 포기를 한 번에 그린다. 모형 만드는 법: 저장소 밖 '모델링/작물' 폴더
// 모형이 없는 작물이거나 아직 못 받았으면 farm.js 의 옛 모양(buildCrop)이 보인다
import * as THREE from 'three';
import { loadGltf } from './gfx.js';
import { STAGE_LOOK } from './farm-rules.js';

export const CROP_FILES = { corn: 'assets/models/crop_corn.glb' };
const RETRY = 30000, ready = new Map(), loading = new Set();
// 심은 작물만 뒤에서 한 번 받아 모든 밭이 나눠 쓴다. { looks: 다섯 모습의 { geometry, h: 키 }, material }. 아직 없으면 undefined
export function cropModel(id) {
  if (CROP_FILES[id] && !ready.has(id) && !loading.has(id)) {
    loading.add(id);
    loadGltf(CROP_FILES[id]).then(({ scene }) => {
      const looks = [0, 1, 2, 3, 4].map((i) => { const { geometry } = scene.getObjectByName(`${id}_${i}`); geometry.computeBoundingBox(); return { geometry, h: geometry.boundingBox.max.y }; });
      ready.set(id, { looks, material: scene.getObjectByName(`${id}_0`).material }); loading.delete(id);
    }).catch(() => setTimeout(() => loading.delete(id), RETRY));      // 옛 모양으로 두고 조금 뒤 다시 받아 본다
  }
  return ready.get(id);
}

const o3 = new THREE.Object3D(), vary = (i, k) => (Math.sin(i * 12.9 + k * 78.2) * 43758.5) % 1;      // 포기마다 조금씩 다르게 (-1~1)
// 밭 한 칸의 작물. spots: 포기 자리 [x, z], y: 두둑 높이, old(stage, id): 옛 모양
export function createCropView(spots, y, old) {
  const group = new THREE.Group(); let key = '', mesh = null, size = 0;
  function clear() {
    if (mesh) mesh.dispose(); else group.traverse((m) => m.geometry?.dispose());      // 3D 모형의 모양은 모든 밭이 나눠 쓰므로 남긴다
    group.clear(); mesh = null; size = 0;
  }
  // stage 가 -1 이면 비운다. look: { look 0~4, k 다 자란 키에 견준 비율 }
  function show(id, stage, { look, k } = STAGE_LOOK[stage] ?? {}) {
    const m = stage < 0 ? undefined : cropModel(id), want = stage < 0 ? '' : m ? `${id} ${look}` : `${id} old ${stage}`;
    if (want !== key) {
      clear(); key = want;
      if (m) { mesh = new THREE.InstancedMesh(m.looks[look].geometry, m.material, spots.length); mesh.castShadow = true; group.add(mesh); } else if (want) group.add(old(stage, id));
    }
    if (!mesh) return;
    const s = look === 0 ? 1 : Math.round(k * 100) / 100 * m.looks[4].h / m.looks[look].h;
    if (s === size) return;
    size = s;
    spots.forEach(([x, z], i) => { o3.position.set(x + vary(i, 1) * 0.08, y, z); o3.rotation.y = vary(i, 2) * 0.4; o3.scale.setScalar(s * (1 + vary(i, 3) * 0.08)); o3.updateMatrix(); mesh.setMatrixAt(i, o3.matrix); });
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
  }
  return { group, show };
}
