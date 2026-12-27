// 🌾 금학산에서 내려다보이는 노일마을: 강이 감싼 땅의 논밭·마당·고샅길 무늬, 건너 숲의 언덕. THREE·화면을 쓰지 않는다 (시험: node tools/test-far.mjs)
import { canvas, tileNoise } from './texture-rules.js';
import { FLOOR_Y, toDisc, bankOf, lobeOf, groundY } from './geumhak-rules.js';

const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (i, j) => { let h = Math.imul(i + 91, 374761393) ^ Math.imul(j + 47, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const rgb = (hex) => [1, 3, 5].map((k) => { const v = parseInt(hex.slice(k, k + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });

// 숲이 앉은 언덕의 높이. 강가에서 멀수록 높고, 앞산 비탈에 닿으면 낮아진다
export function woodHill(x, z, bank = bankOf(...toDisc(x, z))) {      // bank 를 이미 쟀으면 넘긴다. 강까지의 거리는 재는 데 오래 걸린다
  const lobe = lobeOf(...toDisc(x, z)); if (lobe === 'village') return 0;
  return (lobe ? 5 * Math.min(1, Math.max(0, bank - 0.17) / 0.25) : Math.min(16, Math.max(0, bank - 0.2) * 9)) * ramp(FLOOR_Y - 1, FLOOR_Y - 5, groundY(x, z));
}

// 논밭 그림이 덮는 네모 (구역 안 좌표)
export const NOIL = { x: -7, z: -115, w: 44, d: 90 };
// 밭 한 뙈기: 비스듬한 줄마다 길이가 다른 논과 밭이 이어지고 사이에 논둑이 있다 → 종류(0~1), 논둑까지의 거리, 이랑 방향의 자리
const CS = Math.cos(0.42), SN = Math.sin(0.42), DEEP = 2.7;
export function plotAt(x, z) {
  const p = x * CS + z * SN, q = z * CS - x * SN, j = Math.floor(q / DEEP), w = 3 + 2.2 * hash(j, 5), s = (p + 7 * hash(j, 9)) / w, i = Math.floor(s), fy = q - j * DEEP, fx = (s - i) * w;
  return { kind: hash(i, j), edge: Math.min(fx, w - fx, fy, DEEP - fy), furrow: hash(j, i) < 0.5 ? p : q };
}
const RICE = rgb('#dcb04e'), RICE2 = rgb('#c79b3f'), GREEN = rgb('#7f9650'), SOIL = rgb('#9a7448'), STRAW = rgb('#cdb27a'), DIKE = rgb('#6f7440'), YARD = rgb('#d9c197'), LANE = rgb('#d6bd8d');
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// 집들을 가까운 것끼리 잇는 고샅길
export function lanes(homes) {
  const left = homes.slice(1), joined = homes.slice(0, 1), out = [];
  while (left.length) { let best = null; for (const a of joined) left.forEach((b, i) => { const d = Math.hypot(a.x - b.x, a.z - b.z); if (!best || d < best.d) best = { a, i, d }; }); const [b] = left.splice(best.i, 1); joined.push(b); out.push([best.a, b].map((h) => [h.x, h.z + 1.7])); }
  return out;
}
export function noilTile(homes, w = 256, h = 512) {
  const ways = lanes(homes), a = tileNoise(71, 9, 18), b = tileNoise(72, 60, 120), GX = 45, GZ = 91, bank = new Float32Array(GX * GZ), at = (i, j) => [NOIL.x + (i / (GX - 1) - 0.5) * NOIL.w, NOIL.z + (j / (GZ - 1) - 0.5) * NOIL.d];
  // 강에서 떨어진 거리는 1m 마다 한 번만 재고 사이는 이어 쓴다. 마을 쪽이 아닌 곳은 0
  for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) { const [u, v] = toDisc(...at(i, j)); bank[j * GX + i] = lobeOf(u, v) === 'village' ? bankOf(u, v) : 0; }
  const off = (x, z, [[ax, az], [bx, bz]]) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
  return canvas(w, h, (s, t) => {
    const x = NOIL.x + (s - 0.5) * NOIL.w, z = NOIL.z + (t - 0.5) * NOIL.d, gx = s * (GX - 1), gz = t * (GZ - 1), i = Math.min(GX - 2, Math.floor(gx)), j = Math.min(GZ - 2, Math.floor(gz)), fx = gx - i, fz = gz - j, k = j * GX + i;
    const near = (bank[k] * (1 - fx) + bank[k + 1] * fx) * (1 - fz) + (bank[k + GX] * (1 - fx) + bank[k + GX + 1] * fx) * fz, alpha = ramp(0.12, 0.17, near); if (!alpha) return [...YARD, 0];
    const { kind, edge, furrow } = plotAt(x, z), row = 0.5 + 0.5 * Math.sin(furrow * 6.2832 / 0.42), n = b(s, t);
    let c = kind < 0.46 ? mix(RICE, RICE2, 0.6 * n + 0.25 * row) : kind < 0.68 ? mix(SOIL, GREEN, 0.25 + 0.75 * row) : kind < 0.84 ? mix(SOIL, RICE2, 0.35 * row) : mix(STRAW, SOIL, 0.45 * row * n);
    c = mix(c, DIKE, 0.85 * (1 - ramp(0.1, 0.24, edge)));
    let way = 9, home = 9; for (const o of ways) way = Math.min(way, off(x, z, o)); for (const o of homes) home = Math.min(home, Math.max(Math.abs(x - o.x) * 0.9, Math.abs(z - o.z - 0.5)));
    c = mix(c, LANE, 1 - ramp(0.24, 0.42, way)); if (home < 2.3) c = home > 2.05 ? mix(DIKE, SOIL, 0.6) : YARD; if (way < 0.4 && home > 1.9) c = LANE;      // 마당과 둘레의 돌담, 담을 튼 고샅길
    const lum = 0.8 + 0.22 * a(s, t) + 0.18 * n; return [...c.map((q) => q * lum), alpha];
  }).out();
}
