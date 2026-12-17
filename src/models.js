// 📦 GLB 모델 끼워 넣기. 목록에 파일을 적으면 코드로 만든 도형 대신 그 모델이 보여요. 없거나 못 읽으면 도형 그대로.
// 불러오는 도구(vendor/loaders/GLTFLoader.js)는 첫 모델을 넣을 때 함께 넣어요.
const MODELS = {
  // fishshop: 'assets/models/fishshop.glb',
};

export async function useModel(name, holder) {
  const url = MODELS[name];
  if (!url) return;
  try {
    const { GLTFLoader } = await import('../vendor/loaders/GLTFLoader.js');
    const { scene } = await new GLTFLoader().loadAsync(url);
    scene.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
    holder.clear();
    holder.add(scene);
  } catch (e) { console.warn(`모델 ${name} 을(를) 못 읽었어요`, e); }
}
