// 🪨 9경의 바위: 빚은 절벽과 바위 모양(디스플레이스먼트), 잔 결의 빛과 그늘(노멀맵). 계산은 rock-rules.js
import * as THREE from 'three';
import { noise, carve } from './rock-rules.js';

const toGeometry = ({ pos, col, uv }) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
};
// geo(색이 있는 세모 그물)를 빚은 새 그물로. n: 한 변을 나누는 수
export function carved(geo, n, push, tile) {
  const g = geo.index ? geo.toNonIndexed() : geo, out = toGeometry(carve({ pos: g.attributes.position.array, col: g.attributes.color?.array }, n, push, tile)); geo.dispose(); return out;
}
// 바위 한 덩이: 크기 1. n 이 1이면 모양은 그대로 두고 무늬 자리만 만든다
export function boulder(n) {
  return carved(new THREE.DodecahedronGeometry(1, 0), n, n < 2 ? () => [0, 0, 0, 1] : (x, y, z) => {
    const h = 0.75 * (noise(x * 1.7 + 9, y * 1.7 + 9, z * 1.7 + 9) - 0.5) - 0.3 * Math.max(0, 1 - Math.abs(noise(x * 1.3, y * 1.3 + 4, z * 1.3) - 0.5) / 0.07), r = Math.hypot(x, y, z); return [x / r * h * 0.4, y / r * h * 0.4, z / r * h * 0.4, 1 + 0.5 * h];
  }, 1.4);
}
// 돌의 잔 결 (이어 붙여도 티가 안 난다)
let normal = null;      // 한 번만 만들어 함께 쓴다
export function rockNormal() {
  if (normal) return normal;
  const N = 256, H = new Float32Array(N * N), data = new Uint8Array(N * N * 4);
  // 원통 두 개를 도는 대신, 가장자리에서 반대쪽 무늬로 서서히 넘어가게 해 이음매를 없앤다
  const grain = (u, v) => { const line = Math.abs(noise(u * 5, v * 9, 3) - 0.5); return 0.5 * noise(u * 7, v * 12, 1) + 0.3 * noise(u * 19, v * 27, 2) + 0.12 * noise(u * 45, v * 45, 5) - 0.35 * Math.max(0, 1 - line / 0.05); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, a = Math.max(0, (u - 0.75) * 4), b = Math.max(0, (v - 0.75) * 4), row = (q) => grain(u, q) * (1 - a) + (a ? grain(u - 1, q) * a : 0); H[y * N + x] = row(v) * (1 - b) + (b ? row(v - 1) * b : 0); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const h = (i, j) => H[((y + j + N) % N) * N + (x + i + N) % N], dx = (h(-1, 0) - h(1, 0)) * 6, dy = (h(0, -1) - h(0, 1)) * 6, k = 127.5 / Math.hypot(dx, dy, 1);
    data.set([127.5 + dx * k, 127.5 + dy * k, 127.5 + k, 255], (y * N + x) * 4);
  }
  const t = new THREE.DataTexture(data, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return normal = t;
}
