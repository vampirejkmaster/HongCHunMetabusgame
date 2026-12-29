// 🐟 잡은 물고기를 들어 보이는 장면의 계산. THREE·화면을 쓰지 않는다 (시험: node tools/test-fish-show.mjs)
export const FISH_FILES = Object.fromEntries(['sogari', 'kkeokji', 'pirami', 'galgyeoni', 'kkuri', 'megi', 'moraemuji', 'ayu', 'shiri', 'trout', 'ginseng', 'goldginseng']
  .map((id) => [id, `assets/models/fish_${id}.glb`]));      // 어종마다 3D 모형 하나. 모형을 아직 못 받았으면 바로 카드가 나온다
export const SHOW_SEC = 3.4, SKIP_AFTER = 0.8, PHOTO_AT = 1.9;               // 장면 길이, 누르면 넘어가기 시작하는 때(릴을 누르던 손이 바로 넘기지 않게), 인증샷을 찍는 때
const ease = (k) => { const s = Math.min(1, Math.max(0, k)); return s * s * (3 - 2 * s); };

export const showLength = (cm) => 0.28 + cm / 100 * 1.1;                    // 게임 속 길이(m). 작은 고기도 휴대폰에서 보이게 조금 크게
export const smallOf = (cm) => 1 - ease((cm - 8) / 32);                       // 작은 고기일수록 1. 화면이 더 다가가고 손 쪽을 본다
export const zoomAt = (t) => ease(t / 0.7);                                  // 화면이 다가간 정도 0~1
// 팔딱임: 세게 두 번 몰아치고 사이에 숨을 고른다. bend: 몸통 마디 셋의 휘는 각, twist: 몸을 비트는 각, swing: 손에서 흔들리는 각. power 0~1
export function flapAt(t, power) {
  const burst = Math.exp(-(((t - 0.95) / 0.42) ** 2)) + Math.exp(-(((t - 2.55) / 0.48) ** 2)), k = (0.16 + 0.84 * Math.min(1, burst)) * (0.6 + 0.4 * power), w = t * 21;
  return { bend: [0.2, 0.4, 0.55].map((a, i) => a * k * Math.sin(w - i * 0.75)), twist: 0.3 + 0.5 * k * Math.sin(w * 0.5), swing: 0.16 * k * Math.sin(w * 0.5 + 1) };
}
// 잡은 순간: 0.1초 멈췄다가 0.4초 동안 느리게 흐른다. real: 실제로 흐른 초, calm: 동작 줄이기
export const showPace = (real, calm) => (calm ? 1 : real < 0.1 ? 0 : real < 0.5 ? 0.35 : 1);
// 물에서 손까지, 농부의 모자를 넘어 뛰어오른다. 뛰는 동안 길게 늘어나고, 손에 닿으면 통통 튀며 제 모양이 된다
export const LEAP = 0.5;
export const leapAt = (t) => { const k = Math.min(1, t / LEAP); return { k: ease(k), up: 1.9 * Math.sin(Math.PI * k) }; };
export const stretchAt = (t) => (t < LEAP ? 1 + 0.3 * Math.sin(Math.PI * t / LEAP) : 1 - 0.22 * Math.exp(-6 * (t - LEAP)) * Math.sin(22 * (t - LEAP)));
// 장면의 끝: 시간이 다 됐거나, 눌러서 넘겼을 때
export const showOver = (t, skip) => t >= SHOW_SEC || (skip && t >= SKIP_AFTER);
