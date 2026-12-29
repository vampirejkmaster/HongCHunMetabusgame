// 🎧 릴 소리의 계산: 드랙(줄이 풀리는 딸깍임), 감는 소리, 히트, 물 튀는 소리를 숫자로 만든다. THREE·화면·소리 장치를 쓰지 않는다 (시험: node tools/test-reel-sound.mjs)
// 드랙은 실제 스피닝 릴의 소리를 재서 얻은 특징으로 새로 만든 것이다(녹음을 쓰지 않는다): 딸깍 사이 22~38ms, 2ms 만에 솟고 5ms 안에 사라짐, 7.6·9.4·13kHz 의 금속음
const TAU = Math.PI * 2;
const tones = (sr, sec, list, rise) => Float32Array.from({ length: Math.round(sr * sec) }, (_, i) => { const t = i / sr; return Math.min(1, t / rise) * list.reduce((s, [hz, vol, fade, ph = 0]) => s + vol * Math.sin(TAU * hz * t + ph) * Math.exp(-t / fade), 0); });
const level = (d, peak = 0.9) => { const m = d.reduce((a, v) => Math.max(a, Math.abs(v)), 1e-9); return d.map((v) => v * peak / m); };

// 드랙 딸깍 한 번. 높은 소리를 잘 못 내는 휴대폰 스피커에서도 들리게 3~5kHz 와 낮은 몸통 소리를 조금 섞는다
export function dragClick(sr, rand) {
  const v = () => 1 + (rand() - 0.5) * 0.03, ph = () => rand() * TAU;
  return level(tones(sr, 0.03, [[7650 * v(), 1, 0.0019, ph()], [9400 * v(), 0.75, 0.0021, ph()], [13000 * v(), 0.6, 0.0016, ph()], [4700 * v(), 0.35, 0.0024, ph()], [3100 * v(), 0.25, 0.0028, ph()], [300, 0.1, 0.008]], 0.0012));
}
export const DRAG_FROM = 0.3;                                                          // 이보다 약하게 당기면 드랙이 풀리지 않는다(작은 고기)
export const dragPower = (pull) => Math.min(1, Math.max(0, (pull - DRAG_FROM) / (1 - DRAG_FROM)));
export const dragGap = (power, rand) => (1 / (26 + 21 * power)) * (1 + (rand() - 0.5) * 0.24);      // 딸깍 사이(초): 1초에 26~47번
// 감는 소리: 드랙보다 낮고 작다
export const reelTick = (sr, rand) => level(tones(sr, 0.03, [[2300 * (1 + rand() * 0.04), 1, 0.003], [3700, 0.5, 0.002], [620, 0.4, 0.007]], 0.0008));
export const REEL_GAP = 0.062;
// 거른 잡음. soft: 클수록 부드러운 소리, fade: 사라지는 시간
function hiss(sr, sec, rand, soft, fade, rise) { let a = 0, b = 0; return Float32Array.from({ length: Math.round(sr * sec) }, (_, i) => { const t = i / sr; a += ((rand() * 2 - 1) - a) / soft; b += (a - b) / 40; return (a - b) * Math.min(1, t / rise) * Math.exp(-t / fade); }); }
// 물이 튀는 소리: 첨벙 하고 방울이 뒤따른다
export function splashWave(sr, rand) {
  const d = level(hiss(sr, 0.7, rand, 3.5, 0.13, 0.008), 0.8);
  for (let n = 0; n < 9; n++) { const at = Math.round(sr * (0.08 + rand() * 0.45)), f = 500 + rand() * 1100, v = 0.05 + rand() * 0.09; for (let i = 0; i < sr * 0.05 && at + i < d.length; i++) { const t = i / sr; d[at + i] += v * Math.sin(TAU * f * (1 + t * 5) * t) * Math.exp(-t / 0.014) * Math.min(1, t / 0.002); } }
  return level(d);
}
// 히트: 대가 확 휘는 '훅' 소리와 낮은 '쿵'
export function hitWave(sr, rand) { const air = level(hiss(sr, 0.4, rand, 5, 0.05, 0.02), 0.45), boom = tones(sr, 0.4, [[150, 0.8, 0.07], [92, 0.7, 0.1], [1900, 0.3, 0.004]], 0.002); return level(boom.map((v, i) => v + (air[i] ?? 0))); }
// 루어가 바닥에 닿는 '톡'
export const thudWave = (sr, rand) => { const grit = level(hiss(sr, 0.16, rand, 2.2, 0.03, 0.002), 0.35); return level(tones(sr, 0.16, [[210, 1, 0.028], [128, 0.7, 0.045], [1500, 0.25, 0.004]], 0.001).map((v, i) => v + (grit[i] ?? 0))); };
// 저킹: 대가 짧게 공기를 가르는 소리
export const jerkWave = (sr, rand) => level(hiss(sr, 0.16, rand, 4, 0.035, 0.02));
// 경고음: 줄이 위험하면 높은 '삑', 느슨하면 낮은 '뚜'
export const tightBeep = (sr) => level(tones(sr, 0.14, [[1480, 1, 0.03], [2960, 0.3, 0.02]], 0.004));
export const looseBeep = (sr) => level(tones(sr, 0.2, [[520, 1, 0.045], [1040, 0.4, 0.03]], 0.006));
export const BEEP_GAP = 0.32;
// 잡았다: 도·미·솔·도 로 올라가는 짧은 종소리
export function winWave(sr) {
  const d = new Float32Array(Math.round(sr * 0.75));
  [523, 659, 784, 1047].forEach((hz, n) => { const at = Math.round(sr * 0.08 * n); tones(sr, 0.5, [[hz, 1, 0.13], [hz * 2, 0.35, 0.08], [hz * 3, 0.12, 0.04]], 0.004).forEach((v, i) => { if (at + i < d.length) d[at + i] += v; }); });
  return level(d);
}
// 줄이 끊어지는 '탁'
export const snapWave = (sr, rand) => { const air = hiss(sr, 0.18, rand, 1.4, 0.012, 0.0005); return level(tones(sr, 0.18, [[1250, 0.8, 0.02], [2600, 0.6, 0.012], [410, 0.5, 0.04]], 0.0005).map((v, i) => v + air[i])); };
