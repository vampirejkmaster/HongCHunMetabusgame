// 🎨 코드로 그리는 무늬(프로시저럴 텍스처)의 계산: 숲 바닥, 흙길, 나뭇결, 회벽, 기와. THREE·화면을 쓰지 않는다 (시험: node tools/test-texture.mjs)
// 돌려주는 값은 { w, h, data(RGBA) }. 색은 바탕색에 곱하는 배율이고, 1.3배까지 담으려고 GAIN 으로 나눠 둔다(재질 색에서 다시 곱한다)
import { random } from './tree-rules.js';

export const GAIN = 1.3;
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// 가로 fx 칸, 세로 fy 칸마다 되풀이되어 이어 붙여도 티가 안 나는 부드러운 무작위 값 0~1
export function tileNoise(seed, fx, fy) {
  const rand = random(seed), g = Array.from({ length: fx * fy }, rand), s = (t) => t * t * (3 - 2 * t);
  return (u, v) => { const x = (u - Math.floor(u)) * fx, y = (v - Math.floor(v)) * fy, i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j), at = (p, q) => g[(q % fy) * fx + p % fx]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; };
}
const srgb = (x) => { const v = Math.min(1, Math.max(0, x / GAIN)); return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); };
export function canvas(w, h, paint) {
  const px = new Float32Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.set(paint((x + 0.5) / w, (y + 0.5) / h), (y * w + x) * 4);
  return {
    // 점 하나를 c 배율 쪽으로 k 만큼 물들인다. 가장자리를 넘으면 반대쪽에 찍는다
    dot(x, y, c, k) { const i = (((Math.round(y) % h) + h) % h * w + ((Math.round(x) % w) + w) % w) * 4; for (let q = 0; q < 3; q++) px[i + q] += (c[q] - px[i + q]) * k; },
    out() { const data = new Uint8Array(w * h * 4); for (let i = 0; i < data.length; i += 4) { for (let q = 0; q < 3; q++) data[i + q] = srgb(px[i + q]); data[i + 3] = Math.round(255 * px[i + 3]); } return { w, h, data }; },
  };
}
function speck(c, x, y, rx, ry, turn, color, k) { const R = Math.ceil(Math.max(rx, ry)), cs = Math.cos(turn), sn = Math.sin(turn); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = ((i * cs + j * sn) / rx) ** 2 + ((j * cs - i * sn) / ry) ** 2; if (d <= 1) c.dot(x + i, y + j, color.map((q) => q * (1.08 - 0.2 * d)), k); } }

// 숲 바닥: 얼룩진 흙과 풀잎, 드문드문 떨어진 낙엽
export function groundTile(N = 256) {
  const rand = random(71), a = tileNoise(3, 5, 5), b = tileNoise(4, 14, 14), d = tileNoise(5, 48, 48);
  const c = canvas(N, N, (u, v) => { const k = 0.66 + 0.32 * a(u, v) + 0.26 * b(u, v) + 0.14 * d(u, v); return [k * 1.01, k, k * 0.95, 1]; });
  for (let i = 0; i < N * 9; i++) { const x = rand() * N, y = rand() * N, t = rand() * 6.283, l = 3 + rand() * 6, light = rand() < 0.55; for (let s = 0; s < l; s++) c.dot(x + Math.cos(t) * s, y + Math.sin(t) * s, light ? [1.18, 1.3, 0.95] : [0.52, 0.64, 0.5], 0.75 * (1 - s / l * 0.6)); }
  for (let i = 0; i < N / 5; i++) speck(c, rand() * N, rand() * N, 2 + rand() * 2, 1.2 + rand(), rand() * 3, [[1.3, 0.92, 0.6], [1.15, 0.74, 0.5], [1.3, 1.08, 0.62]][Math.floor(rand() * 3)], 0.72);
  return c.out();
}
// 흙길: u 는 길의 폭(0~1), v 는 길이. 가운데는 밟혀 밝고, 양 가장자리는 들쭉날쭉 풀밭으로 사라진다(투명도)
export function pathTile(w = 128, h = 256) {
  const rand = random(37), a = tileNoise(8, 3, 9), b = tileNoise(9, 16, 48), e = tileNoise(10, 7, 26);
  const c = canvas(w, h, (u, v) => { const side = Math.min(u, 1 - u) * 2, k = 0.76 + 0.2 * a(u, v) + 0.18 * b(u, v) + 0.12 * ramp(0.25, 0.8, side); return [k, k * 0.985, k * 0.95, ramp(0.06, 0.34, side + (e(u, v) - 0.5) * 0.3)]; });
  for (let i = 0; i < 130; i++) { const g = 0.72 + rand() * 0.5; speck(c, rand() * w, rand() * h, 0.9 + rand() * 2, 0.9 + rand() * 1.3, rand() * 3, [g, g * 1.02, g * 1.08], 0.75); }
  return c.out();
}
// 나뭇결: u 쪽으로 긴 결과 옹이
export function woodTile(w = 256, h = 64) {
  const knots = [[0.22, 0.35], [0.7, 0.7]], a = tileNoise(21, 4, 6), b = tileNoise(22, 5, 30), f = tileNoise(23, 10, 60);
  return canvas(w, h, (u, v) => {
    let bend = 0, dark = 0; for (const [x, y] of knots) { const r = Math.hypot((u - x) * 7, (v - y) * 2.2); bend += 0.16 * (v - y) * Math.exp(-r * r * 2); dark = Math.max(dark, 1 - ramp(0.1, 0.3, r)); }
    const y = v - bend, k = (0.78 + 0.16 * a(u, y) + 0.3 * b(u, y) + 0.12 * f(u, y)) * (1 - 0.45 * dark); return [k, k * 0.98, k * 0.94, 1];
  }).out();
}
// 회벽: 은은한 얼룩과 흙손 자국, 잔 티
export function plasterTile(N = 128) {
  const rand = random(53), a = tileNoise(31, 3, 3), b = tileNoise(32, 9, 14), d = tileNoise(33, 40, 40);
  const c = canvas(N, N, (u, v) => { const k = 0.84 + 0.14 * a(u, v) + 0.1 * b(u, v) + 0.08 * d(u, v); return [k, k * 0.995, k * 0.98, 1]; });
  for (let i = 0; i < 70; i++) { const g = 0.74 + rand() * 0.2; speck(c, rand() * N, rand() * N, 0.8 + rand() * 1.4, 0.8 + rand(), rand() * 3, [g, g, g], 0.5); }
  return c.out();
}
// 기와 한 줄: u 는 처마를 따라(한 장에 둥근 기와 둘), v 는 아래(0)에서 위(1). 위쪽은 윗줄에 덮여 어둡다
export function roofTile(N = 64) {
  const a = tileNoise(41, 4, 3), d = tileNoise(42, 24, 24);
  return canvas(N, N, (u, v) => { const q = (u * 2) % 1, round = Math.sin(Math.PI * q) ** 0.6, k = (0.62 + 0.5 * round) * (1.06 - 0.3 * ramp(0.55, 1, v)) * (0.9 + 0.12 * a(u, v) + 0.12 * d(u, v)); return [k, k, k * 1.02, 1]; }).out();
}
// 보도블록: 가로 4장, 세로 8줄을 반 장씩 어긋나게. 장마다 밝기가 다르고 틈은 어둡다
export function paveTile(N = 256) {
  const rand = random(97), tone = Array.from({ length: 32 }, () => 0.86 + rand() * 0.24), a = tileNoise(51, 5, 5), d = tileNoise(52, 60, 60);
  return canvas(N, N, (u, v) => {
    const row = Math.floor(v * 8), x = u * 4 + (row % 2) * 0.5, i = Math.floor(x) % 4, fx = x - Math.floor(x), fy = v * 8 - row, gap = Math.min(ramp(0.01, 0.06, Math.min(fx, 1 - fx)), ramp(0.02, 0.11, Math.min(fy, 1 - fy)));
    const k = (tone[row * 4 + i] + 0.1 * (a(u, v) - 0.5) + 0.1 * (d(u, v) - 0.5)) * (0.6 + 0.4 * gap); return [k, k * 0.99, k * 0.97, 1];
  }).out();
}
// 멀리서 본 숲: 크고 작은 잎 덩이가 밝고 어둡게 모여 있다
export function canopyTile(N = 128) {
  const rand = random(83), a = tileNoise(61, 6, 6), b = tileNoise(62, 17, 17), d = tileNoise(63, 44, 44);
  const c = canvas(N, N, (u, v) => { const k = 0.5 + 0.36 * a(u, v) + 0.42 * b(u, v) + 0.2 * d(u, v); return [k, k, k * 0.96, 1]; });
  for (let i = 0; i < 260; i++) { const g = rand() < 0.5 ? 1.22 : 0.62; speck(c, rand() * N, rand() * N, 1 + rand() * 1.8, 1 + rand() * 1.2, rand() * 3, [g, g, g * 0.92], 0.4); }
  return c.out();
}
// 내려다본 강물: u 는 강의 폭, v 는 흐르는 쪽. 가운데는 하늘빛이 밝고, 잔물결 사이로 노을빛이 반짝인다. 물가는 짙다
export function riverTile(w = 128, h = 256) {
  const a = tileNoise(64, 3, 5), b = tileNoise(65, 7, 26), d = tileNoise(66, 18, 74);
  return canvas(w, h, (u, v) => {
    const mid = ramp(0, 0.42, Math.min(u, 1 - u)), k = 0.66 + 0.24 * mid + 0.2 * (a(u, v) - 0.5) + 0.26 * (b(u, v) - 0.5), wink = ramp(0.6, 0.8, 0.55 * d(u, v) + 0.45 * b(u, v)) * mid;
    return [k * 0.98 + 0.62 * wink, k + 0.36 * wink, k * 1.03 + 0.1 * wink, 1];
  }).out();
}
// 강가 모래톱: 안쪽은 젖어 짙고, 바깥은 들쭉날쭉 풀밭으로 사라진다(투명도)
export function shoreTile(w = 128, h = 256) {
  const a = tileNoise(67, 5, 9), b = tileNoise(68, 26, 60), e = tileNoise(69, 4, 14);
  return canvas(w, h, (u, v) => { const side = Math.min(u, 1 - u) * 2, k = (0.86 + 0.16 * a(u, v) + 0.16 * b(u, v)) * (1 - 0.3 * ramp(0.36, 0.5, side)); return [k, k * 0.99, k * 0.96, ramp(0.05, 0.26, side + (e(u, v) - 0.5) * 0.24) * ramp(0, 0.12, side)]; }).out();
}
// 진달래 무더기: 다섯 꽃잎의 작은 꽃이 겹겹이 붙어 있다. 꽃 사이는 그늘지고 꽃 가운데는 짙다
export function blossomTile(N = 128) {
  const rand = random(97), a = tileNoise(74, 9, 9), c = canvas(N, N, (u, v) => { const k = 0.6 + 0.2 * a(u, v); return [k, k * 0.92, k * 0.95, 1]; });
  for (let i = 0; i < 64; i++) {
    const x = rand() * N, y = rand() * N, r = 5 + rand() * 2.5, turn = rand() * 6.28, k = 0.86 + rand() * 0.34;
    for (let j = 0; j < 5; j++) { const t = turn + j * 1.2566; speck(c, x + Math.cos(t) * r * 0.62, y + Math.sin(t) * r * 0.62, r * 0.6, r * 0.42, t, [k, k, k], 0.9); }
    speck(c, x, y, r * 0.26, r * 0.26, 0, [0.72, 0.5, 0.56], 0.85);
  }
  return c.out();
}
