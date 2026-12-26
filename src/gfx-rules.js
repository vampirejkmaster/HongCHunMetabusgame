// 🎨 그래픽 기준(THREE·DOM 없음): 색 팔레트와 그래픽 품질 단계. 규칙은 문서 "그래픽 디자인 뼈대"를 따른다.
import { isNightHour } from './game-time.js';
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

// 빛 효과(src/lights.js). on: 늘 켜 두는 기본 효과, auto: 때와 곳에 따라 저절로 켜지고 꺼지는 것. 직접 누르면 그 값이 먼저다
export const LIGHTS = [
  { id: 'shadow', icon: '🌳', name: '그림자', note: '햇빛을 가린 자리에 또렷한 그늘', on: true },
  { id: 'rim', icon: '🌅', name: '가장자리 빛', note: '사람과 나무의 해 쪽 테두리가 반짝', on: true },
  { id: 'vignette', icon: '🔲', name: '비네트', note: '화면 가장자리를 살짝 어둡게', on: true },
  { id: 'grade', icon: '🎨', name: '색보정', note: '따뜻하고 진한 색감', on: true },
  { id: 'motes', icon: '✨', name: '빛 입자', note: '자동: 밤에 반딧불이 켜져요', auto: true },
  { id: 'rays', icon: '🌤️', name: '빛줄기', note: '자동: 아침 6~8시와 9경에 맞춰 켜져요', auto: true },
  { id: 'fog', icon: '🌫️', name: '안개', note: '자동: 안개 낀 날과 9경에 맞춰 켜져요', auto: true },
  { id: 'bloom', icon: '💡', name: '번지는 빛', note: '밝은 곳이 은은하게 번짐' },
];
export const RAYS_FROM = 6, RAYS_TO = 8;         // 빛줄기가 켜지는 게임 시각
// 높이 안개. y: 안개가 고이는 바닥의 높이, thin: 위로 갈수록 옅어지는 정도(1m마다), power: 바닥에서의 짙기. 9경은 구역 파일의 mist 가 먼저다
export const MIST = { y: 0, thin: 0.2, power: 0.05 };
// 저장해 둔 값에서 직접 켜고 끈 것만 읽는다. 없거나 깨진 항목은 자동(기본)
export function readLights(saved) {
  let s = {}; try { s = JSON.parse(saved) ?? {}; } catch { /* 깨진 저장은 기본값으로 */ }
  return Object.fromEntries(LIGHTS.filter((l) => typeof s[l.id] === 'boolean').map((l) => [l.id, s[l.id]]));
}
// 지금 켤 것. picked: 직접 고른 값, hour: 게임 시각, nine: 9경에 있으면 그곳의 { fog, rays, motes }(9경은 게임 시각과 상관없이 곳마다 늘 같은 때), foggy: 안개 낀 날의 바깥인가
export function lightsNow(picked, hour, nine = null, foggy = false) {
  const auto = { motes: nine ? !!nine.motes : isNightHour(hour), rays: nine ? nine.rays : hour >= RAYS_FROM && hour < RAYS_TO, fog: nine ? !!nine.fog : foggy };
  return Object.fromEntries(LIGHTS.map((l) => [l.id, picked[l.id] ?? (l.auto ? auto[l.id] : !!l.on)]));
}

// ---- 외부 모델(GLB) 자리 배치 규칙 (THREE 없음) ----
// 모델 파일은 원점·바닥 기준으로 정리돼 있다고 보고, 여기서는 놓을 자리·방향·크기만 다룬다.
export const ASSET_FOLDER = './assets/models/';
export function assetUrl(file) { return ASSET_FOLDER + String(file).replace(/^\/+/, ''); }
// 자리 하나를 안전한 값으로: 빠진 값은 기본값, 크기는 0.05~20 사이
export function normalizePlacement(p = {}) {
  const n = (v, d) => (Number.isFinite(v) ? v : d);
  return { x: n(p.x, 0), y: n(p.y, 0), z: n(p.z, 0), ry: n(p.ry, 0), s: Math.min(20, Math.max(0.05, n(p.s, 1))) };
}
