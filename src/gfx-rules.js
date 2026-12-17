// 🎨 그래픽 기준(THREE·DOM 없음): 색 팔레트와 그래픽 품질 단계. 규칙은 문서 "그래픽 디자인 뼈대"를 따른다.
// 팔레트: 새 모형을 만들 때 가까운 색을 여기서 골라 쓰면 화면이 한 톤으로 모여요(기존 모형의 색은 그대로 둬요).
export const PALETTE = {
  grass: '#8fae6a', grassDark: '#6f9450', water: '#5fa7bf', waterDeep: '#58a3c9', sand: '#d9c59a',
  wood: '#9a7448', woodDark: '#6e5232', roof: '#7a4f3a', stone: '#9a9a90', pine: '#2f5a3a',
  skin: '#f0c9a0', cream: '#f4efe4', ink: '#2c2a28', accent: '#4f7a3a', warn: '#d9453a', gold: '#e0a83a',
};
// 재질 기본값: 부드러운 플라스틱·점토 느낌(거칠기 높게, 반짝임 없음)
export const MATERIAL = { roughness: 0.9, metalness: 0 };

// 그래픽 품질. pixelRatio: 화면 배율 상한, shadowMap: 그림자 해상도, shadowRange: 그림자가 그려지는 반경
export const QUALITY = {
  low: { name: '낮음', pixelRatio: 1.25, shadowMap: 1024, shadowRange: 18 },
  mid: { name: '보통', pixelRatio: 1.5, shadowMap: 1536, shadowRange: 22 },
  high: { name: '높음', pixelRatio: 2, shadowMap: 2048, shadowRange: 25 },
};
export const QUALITY_ORDER = ['low', 'mid', 'high'];
// 처음 접속했을 때 기기에 맞춰 고르는 값: 휴대폰·코어 적은 기기는 낮음/보통, 그 밖엔 높음
export function pickQuality({ mobile = false, cores = 4, dpr = 1 } = {}) {
  if (cores <= 2) return 'low';
  if (mobile) return cores >= 8 && dpr >= 2.5 ? 'mid' : 'low';
  return cores >= 6 ? 'high' : 'mid';
}
export const nextQuality = (q) => QUALITY_ORDER[(QUALITY_ORDER.indexOf(q) + 1) % QUALITY_ORDER.length];
export const isQuality = (q) => Object.prototype.hasOwnProperty.call(QUALITY, q);

// ---- 외부 모델(GLB) 자리 배치 규칙 (THREE 없음) ----
// 모델 파일은 원점·바닥 기준으로 정리돼 있다고 보고, 여기서는 놓을 자리·방향·크기만 다룬다.
export const ASSET_FOLDER = './assets/models/';
export function assetUrl(file) { return ASSET_FOLDER + String(file).replace(/^\/+/, ''); }
// 자리 하나를 안전한 값으로: 빠진 값은 기본값, 크기는 0.05~20 사이
export function normalizePlacement(p = {}) {
  const n = (v, d) => (Number.isFinite(v) ? v : d);
  return { x: n(p.x, 0), y: n(p.y, 0), z: n(p.z, 0), ry: n(p.ry, 0), s: Math.min(20, Math.max(0.05, n(p.s, 1))) };
}
