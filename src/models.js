// 📦 GLB 모델 끼워 넣기. 코드로 만든 도형을 먼저 보여 주고, 모델을 읽으면 바꿔 끼워요. 못 읽으면 도형 그대로.
// 압축(Draco·Meshopt) 없이 내보내요. 압축을 쓰려면 디코더 설정이 필요해요.
const MODELS = {
  tacklebox: 'assets/models/tacklebox.glb',
  // fishshop: 'assets/models/fishshop.glb',
};
// 불러오는 도구(vendor/loaders/GLTFLoader.js, vendor/utils/BufferGeometryUtils.js)를 넣으면 true 로 바꿔요
const LOADER_READY = false;

const cache = new Map();   // 같은 파일은 한 번만 읽어요(실패도 기억해서 다시 시도하지 않아요)
const load = (url) => {
  if (!cache.has(url)) cache.set(url, import('../vendor/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader().loadAsync(url)));
  return cache.get(url);
};

// 장면에서 뺀 물체의 GPU 메모리 해제
export function disposeTree(root) {
  root.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material].flat()) { m?.map?.dispose(); m?.dispose(); }
  });
}

// 결과: 'shape'(도형 그대로) | 'model' | 'error'
export async function useModel(name, holder) {
  if (!LOADER_READY || !MODELS[name]) return 'shape';
  try {
    const model = (await load(MODELS[name])).scene.clone(true);
    model.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
    disposeTree(holder); holder.clear(); holder.add(model);
    return 'model';
  } catch (e) { console.warn(`모델 ${name} 을(를) 못 읽었어요`, e); return 'error'; }
}
