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
      cache.set(url, import('../vendor/jsm/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader().loadAsync(url)).then((g) => {
        g.scene.traverse((m) => { if (m.isMesh && m.material) { const ms = Array.isArray(m.material) ? m.material : [m.material]; for (const x of ms) { x.roughness = Math.max(x.roughness ?? 1, 0.8); x.metalness = 0; } } });
        return enableShadows(g.scene);
      }));
    }
    return (await cache.get(url)).clone(true);
  } catch (e) {
    cache.delete(url);
    return fallback ? fallback() : new THREE.Group();
  }
}
