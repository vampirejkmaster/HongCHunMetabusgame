// 🧩 외부 모델(GLB) 자리 배치: 목록(ASSETS)에 이름·파일·대체 모형을 적어 두면, 파일이 있으면 모델을, 없으면 코드로 만든 모형을 보여요.
// 모델 파일은 assets/models/ 에 넣고, 원점(0,0,0)·바닥 기준·스케일 적용 상태로 내보내는 것을 기준으로 해요.
import * as THREE from 'three';
import { makeMat, loadModel, disposeModel } from './gfx.js';
import { assetUrl, normalizePlacement } from './gfx-rules.js';

// 대체 모형: GLB가 없거나 불러오는 동안 보이는 단순 모형. (파일을 넣으면 자동으로 교체)
const box = (w, h, d, color, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makeMat(color)); m.position.set(x, y + h / 2, z); return m; };
export const ASSETS = {
  tacklebox: { file: 'tacklebox.glb', fallback: () => { const g = new THREE.Group(); g.add(box(0.7, 0.35, 0.4, '#d9534f'), box(0.74, 0.08, 0.44, '#b03a37', 0, 0.35)); return g; } },
  cooler:    { file: 'cooler.glb',    fallback: () => { const g = new THREE.Group(); g.add(box(0.8, 0.45, 0.5, '#4f8fd0'), box(0.84, 0.08, 0.54, '#f4f1e8', 0, 0.45)); return g; } },
  bucket:    { file: 'bucket.glb',    fallback: () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.4, 10), makeMat('#e8b04a')); m.position.y = 0.2; const g = new THREE.Group(); g.add(m); return g; } },
};

// 불러오는 중 상태: 'loading' → 'ready' | 'fallback'
export const assetState = { loading: 0, ready: 0, fallback: 0 };
const missing = new Set();      // 파일이 없던 것은 게임을 다시 열 때까지 또 찾지 않는다

// parent 에 자리 잡고 모형을 놓는다. 대체 모형을 곧바로 놓고, GLB가 오면 바꿔 끼워요(메모리는 dispose 로 정리).
export function placeAsset(parent, id, placement, groundH = () => 0) {
  const def = ASSETS[id];
  if (!def) throw new Error('모르는 모델: ' + id);
  const p = normalizePlacement(placement);
  const holder = new THREE.Group();
  holder.position.set(p.x, groundH(p.x, p.z) + p.y, p.z);
  holder.rotation.y = p.ry; holder.scale.setScalar(p.s);
  holder.userData.assetState = 'loading';
  const fb = def.fallback();
  holder.add(fb);
  parent.add(holder);
  if (missing.has(id)) { holder.userData.assetState = 'fallback'; return holder; }
  assetState.loading++;
  loadModel(assetUrl(def.file), null).then((m) => {
    assetState.loading--;
    if (m && m.children.length) { holder.remove(fb); disposeModel(fb); holder.add(m); holder.userData.assetState = 'ready'; assetState.ready++; }
    else { missing.add(id); holder.userData.assetState = 'fallback'; assetState.fallback++; }
  });
  return holder;
}

// 놓았던 모형을 치우고 메모리를 돌려줘요
export function removeAsset(holder) { holder.parent?.remove(holder); disposeModel(holder, { shared: holder.userData.assetState === 'ready' }); }
