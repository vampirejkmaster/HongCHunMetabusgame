// 🎨 그래픽 뼈대: 재질·조명·그림자의 기본값은 여기서만 바꿔요 (규칙: docs/graphics.md)
import * as THREE from 'three';

// 점토 장난감 느낌: 각진 면 + 거친 표면(반사 거의 없음)
export const toy = (color, o = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, metalness: 0, ...o });

const SUN = new THREE.Vector3(20, 30, 12);   // 해가 있는 방향(바라보는 곳 기준)

export function createLights(scene) {
  const hemi = new THREE.HemisphereLight('#eef3f5', '#6d6a48', 1.3);
  const sun = new THREE.DirectionalLight('#fff4dd', 1.6);
  sun.castShadow = true;
  const size = matchMedia('(pointer: coarse)').matches ? 1024 : 2048;   // 휴대폰은 그림자 해상도를 낮춰요
  sun.shadow.mapSize.set(size, size);
  Object.assign(sun.shadow.camera, { near: 1, far: 80 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;             // 면에 생기는 줄무늬 방지
  sun.position.copy(SUN);
  scene.add(hemi, sun, sun.target);
  return { hemi, sun };
}

// 해와 그림자 범위가 캐릭터를 따라가요. 가까이 볼수록 범위를 좁혀 그림자가 또렷해져요.
export function followSun(sun, p, camDist) {
  sun.position.copy(p).add(SUN);
  sun.target.position.copy(p);
  const r = Math.round(Math.min(30, Math.max(14, camDist * 1.2))), c = sun.shadow.camera;
  if (c.right !== r) { c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); }
}
