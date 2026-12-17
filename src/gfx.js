// 🎨 그래픽 공용 도구: 재질·그림자 켜기·그래픽 품질·외부 모델(GLB) 불러오기. 규칙 값은 gfx-rules.js.
import * as THREE from 'three';
import { MATERIAL, QUALITY, pickQuality, isQuality } from './gfx-rules.js';

// 모형 색 하나를 부드러운 단색 재질로. 거칠기를 높게 두어 번쩍이지 않아요
export const makeMat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, ...MATERIAL, ...o });

// 모형 묶음에 그림자 켜기: 기본은 그림자를 만들기만, 바닥·지형은 받기도 한다
export function enableShadows(root, { cast = true, receive = false } = {}) {
  root.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = receive; } });
  return root;
}

// 모서리를 살짝 둥글린 상자(장난감 느낌). 아주 얇은 판은 그대로 둬요
export function softBox(w, h, d) {
  const r = Math.min(0.08, Math.min(w, h, d) * 0.25);
  if (r < 0.02) return new THREE.BoxGeometry(w, h, d);
  const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, half = [w / 2, h / 2, d / 2];
  const v = new THREE.Vector3(), core = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    for (let k = 0; k < 3; k++) {
      const a = v.getComponent(k), H = half[k];
      const moved = Math.abs(a) < H * 0.5 ? Math.sign(a) * (H - r) : a;   // 안쪽 분할선을 모서리 가까이로
      v.setComponent(k, moved); core.setComponent(k, THREE.MathUtils.clamp(moved, r - H, H - r));
    }
    v.sub(core).setLength(r).add(core);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// 장면의 모든 모형에 그림자를 켜요. 새로 생긴 것만 손대요. 바닥 평면·투명한 것은 받기만 해요
export function shadeScene(scene) {
  scene.traverse((m) => {
    if (!m.isMesh || m.userData.shaded) return;
    m.userData.shaded = true;
    const x = [m.material].flat()[0];
    if (!x?.isMeshStandardMaterial) return;
    m.receiveShadow = true;
    if (!x.transparent && m.geometry.type !== 'PlaneGeometry') m.castShadow = true;
  });
}

// ---- 그래픽 품질 ----
const KEY = 'hc.quality';
export function currentQuality() {
  const q = new URLSearchParams(location.search).get('quality');
  if (isQuality(q)) return q;
  try { const s = localStorage.getItem(KEY); if (isQuality(s)) return s; } catch { /* 저장소를 못 쓰면 기기에 맞춰 고름 */ }
  return pickQuality({ mobile: /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent), cores: navigator.hardwareConcurrency || 4, dpr: window.devicePixelRatio || 1 });
}
export function saveQuality(q) { try { localStorage.setItem(KEY, q); } catch { /* 무시 */ } }
// 화면 배율·그림자 해상도·그림자 범위에 품질을 적용한다. sun: 그림자를 만드는 DirectionalLight
export function applyQuality(renderer, sun, level) {
  const Q = QUALITY[level] ?? QUALITY.mid;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Q.pixelRatio));
  const s = sun.shadow;
  if (s.mapSize.x !== Q.shadowMap) { s.mapSize.set(Q.shadowMap, Q.shadowMap); if (s.map) { s.map.dispose(); s.map = null; } }
  Object.assign(s.camera, { left: -Q.shadowRange, right: Q.shadowRange, top: Q.shadowRange, bottom: -Q.shadowRange });
  s.camera.updateProjectionMatrix();
  return Q;
}

// ---- 외부 모델(GLB) ----
// 불러오기에 실패하거나 파일이 없으면 fallback()(지금처럼 코드로 만든 모형)을 대신 써요. 한 번 받은 모델은 복제해서 재사용.
const cache = new Map();
export async function loadModel(url, fallback) {
  try {
    if (!cache.has(url)) {
      cache.set(url, loadGltf(url).then((g) => {
        if (!g.scene.children.length) throw new Error('빈 모델');
        g.scene.traverse((m) => { if (m.isMesh && m.material) { const ms = Array.isArray(m.material) ? m.material : [m.material]; for (const x of ms) { x.roughness = Math.max(x.roughness ?? 1, 0.8); x.metalness = 0; } } });
        return enableShadows(g.scene);
      }));
    }
    return (await cache.get(url)).clone(true);
  } catch (e) {
    cache.delete(url);
    return fallback ? fallback() : null;
  }
}
// 압축(Meshopt)된 GLB도 풀 수 있게 디코더를 연결한 로더. (Draco 는 디코더 파일이 따로 필요해 쓰지 않아요)
async function loadGltf(url) {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('../vendor/jsm/loaders/GLTFLoader.js'), import('../vendor/jsm/libs/meshopt_decoder.module.js')]);
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  return loader.loadAsync(url);
}
// 메모리 해제: 모형 안의 모양·재질·그림을 모두 정리 (불러온 모델의 원본 캐시는 복제본과 모양을 나눠 쓰므로 복제본만 치울 땐 shared 를 켜요)
export function disposeModel(root, { shared = false } = {}) {
  root.traverse((m) => {
    if (!m.isMesh) return;
    if (!shared) m.geometry?.dispose();
    for (const x of Array.isArray(m.material) ? m.material : [m.material]) { if (!x) continue; if (!shared) { for (const k of Object.keys(x)) if (x[k]?.isTexture) x[k].dispose(); x.dispose(); } }
  });
}
