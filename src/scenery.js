// 🏞️ 버스 창밖과 쉬는 의자에서 보이는 홍천 풍경: 산줄기·강·논밭·나무·집. 모두 코드로 만든 모양이다(실제 지도 자료를 쓰지 않는다)
// 앉은 사람은 -z 쪽을 본다. 버스에서는 land 를 왼쪽(-x)으로 밀어 지나가게 한다
import * as THREE from 'three';
import { fractalTree } from './tree.js';
import { SEEDS, random } from './tree-rules.js';
import { mixed, dotTexture } from './seat-view.js';

const mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true, ...o });
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
// list: [x, y, z, 가로, 높이, 세로, 돌림, 빛깔]. 같은 모양을 한 번에 그린다
export function many(geo, material, list) {
  const m = new THREE.InstancedMesh(geo, material, list.length); m.frustumCulled = false;
  list.forEach(([x, y, z, w = 1, h = w, d = w, r = 0, color], i) => { m.setMatrixAt(i, M4.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, r), S.set(w, h, d))); if (color) m.setColorAt(i, C.set(color)); });
  return m;
}
// 산줄기 한 겹: 앞자락에서 등성이로 올라가는 각진 비탈
export function ridge({ x0, x1, z, deep, high, color, seed, step = 7 }) {
  const n = Math.ceil((x1 - x0) / step), rand = random(seed * 97 + 5), pos = [], col = [], idx = [], rows = [0, 0.34, 0.66, 0.9, 1];
  rows.forEach((up, j) => {
    for (let i = 0; i <= n; i++) {
      const x = x0 + i * step, u = x / 26 + seed * 2.3, peak = high * (0.62 + 0.26 * Math.sin(u) + 0.14 * Math.sin(u * 2.3 + 1.7) + 0.08 * Math.sin(u * 5.1));
      pos.push(x + (rand() - 0.5) * step * 0.7, j ? peak * up * (0.86 + rand() * 0.26) : 0, z - deep * j / 4 + (rand() - 0.5) * 3);
      C.set(color).multiplyScalar(0.84 + 0.2 * up + rand() * 0.12); col.push(C.r, C.g, C.b);
      if (j && i) { const a = (j - 1) * (n + 1) + i - 1, b = j * (n + 1) + i - 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, mat('#ffffff', { vertexColors: true }));
}
// 나무. list: [x, z, 크기, 돌림]. pine 이 아니면 잎이 둥근 나무이고 bare 는 잎이 진 겨울 가지
export function trees(list, { pine = false, bare = false, trunk, crowns, y = 0 }) {
  const out = [], seeds = pine ? SEEDS.pine : SEEDS.round.slice(0, 2);
  seeds.forEach((seed, k) => {
    const at = list.filter((_, i) => i % seeds.length === k).map(([x, z, s, r], i) => [x, y, z, s, s, s, r, crowns[(i + k) % crowns.length]]); if (!at.length) return;
    const t = fractalTree(pine ? 'pine' : 'round', seed, 2);
    out.push(many(t.wood, mat(trunk), at.map((a) => a.slice(0, 7))));
    if (bare) t.leaf.dispose(); else out.push(many(t.leaf, mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), at));
  });
  return out;
}
export function box(w, h, d, color, x, y, z, o) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, o)); m.position.set(x, y, z); return m; }
export function flat(x0, x1, z0, z1, y, color, o) { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), mat(color, o)); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); return m; }
// 맞배지붕. 용마루는 x 방향
export function gable(w, h, d, color, x, y, z) {
  const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]), g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2);
  const m = new THREE.Mesh(g, mat(color)); m.position.set(x, y, z); return m;
}
// 하늘에 날리는 것. kind: petal·leaf·snow·rain·fly(반딧불). box: 날리는 칸 [x, y, z 의 처음과 끝]. drift: 1초에 옆으로 밀리는 거리
export function airborne(kind, colors, n, [x0, x1, y0, y1, z0, z1], drift) {
  const rand = random(31), rain = kind === 'rain', fly = kind === 'fly', seedOf = Array.from({ length: n }, () => [rand(), rand(), rand(), rand()]), k = rain ? 2 : 1;
  const pos = new Float32Array(n * 3 * k), col = new Float32Array(n * 3 * k), g = new THREE.BufferGeometry(), W = x1 - x0, H = y1 - y0, fall = rain ? 15 : fly ? 0 : kind === 'snow' ? 1.1 : 0.8;
  seedOf.forEach((_, i) => { C.set(colors[i % colors.length]); for (let j = 0; j < k; j++) C.toArray(col, (i * k + j) * 3); });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const o = { vertexColors: true, transparent: true, depthWrite: false, fog: false };
  const mesh = rain ? new THREE.LineSegments(g, new THREE.LineBasicMaterial({ ...o, opacity: 0.55 })) : new THREE.Points(g, new THREE.PointsMaterial({ ...o, map: dotTexture(fly ? 0.1 : 0.7), size: fly ? 0.3 : kind === 'snow' ? 0.13 : 0.17 }));
  mesh.frustumCulled = false; const wrap = (v, m) => ((v % m) + m) % m;
  function update(t) {
    seedOf.forEach(([a, b, c, d], i) => {
      const x = x0 + wrap(a * W + drift * (0.7 + 0.6 * d) * t + Math.sin(t * 1.3 + i) * (rain ? 0 : 0.35), W), y = y0 + wrap(b * H - fall * (0.75 + 0.5 * d) * t + (fly ? Math.sin(t * 0.7 + i * 2) * 0.4 : 0), H), z = z0 + c * (z1 - z0), q = i * 3 * k;
      pos[q] = x; pos[q + 1] = y; pos[q + 2] = z; if (rain) { pos[q + 3] = x - drift * 0.03; pos[q + 4] = y + 0.45; pos[q + 5] = z; }
    });
    g.attributes.position.needsUpdate = true; if (fly) mesh.material.opacity = 0.6 + 0.4 * Math.sin(t * 1.4);
  }
  update(0); return { mesh, update };
}

// 버스 길가의 들판. L: 계절의 빛깔. x0~x1 까지 심고, skip(x, z) 인 곳에는 나무·집·논밭·전봇대를 두지 않는다. low: 품질 낮음
export function countryside(L, { x0, x1, low, tint = (q) => q, skip = () => false }) {
  const g = new THREE.Group(), rand = random(7), free = (l) => l.filter(([x, z]) => !skip(x, z)), row = (gap, f) => { const l = []; for (let x = x0; x < x1; x += gap) l.push(f(x + (rand() - 0.5) * gap * 0.7)); return l; };
  const far = { x0: x0 - 130, x1: x1 + 130 };
  g.add(flat(far.x0, far.x1, -170, -1.4, 0, tint(L.bank)), flat(far.x0, far.x1, -5.6, -1.4, 0.02, tint('#7d7c78')));
  g.add(ridge({ ...far, z: -112, deep: 45, high: 29, color: tint(L.ridge[0]), seed: 3 }), ridge({ ...far, z: -84, deep: 34, high: 17, color: tint(L.ridge[1]), seed: 1 }), ridge({ ...far, z: -60, deep: 26, high: 8.5, color: tint(L.ridge[2]), seed: 5 }));
  // 강과 윤슬
  g.add(flat(far.x0, far.x1, -56, -42, 0.05, tint(L.river[1]), { roughness: 0.35 }), many(new THREE.BoxGeometry(1, 0.02, 0.12), new THREE.MeshBasicMaterial({ color: tint(L.river[0]) }), row(1.4, (x) => [x, 0.08, -43 - rand() * 12, 1 + rand() * 2.4, 1, 1])));
  // 논밭: 두둑으로 나뉜 칸과 줄지어 선 작물
  const plots = [], rows = []; for (let x = x0; x < x1; x += 11) for (const z of [-16, -24.5, -33]) { if (skip(x, z)) continue; const color = tint(L.field[Math.floor(rand() * L.field.length)]); plots.push([x, 0.04, z, 10, 0.12, 7.6, 0, color]); if (!low && rand() < 0.7) for (let k = -3; k <= 3; k++) rows.push([x, 0.2, z + k, 9.4, 0.34, 0.42, 0, mixed(color, L.bank, 0.35)]); }
  g.add(many(new THREE.BoxGeometry(1, 1, 1), mat('#ffffff'), plots)); if (rows.length) g.add(many(new THREE.BoxGeometry(1, 1, 1), mat('#ffffff'), rows));
  // 길가의 가로수, 들판의 나무, 산자락의 숲
  const o = { trunk: tint(L.trunk), crowns: L.crowns.map(tint), y: 0 };
  g.add(...trees(free(row(13, (x) => [x, -9.5 - rand() * 1.5, 0.62 + rand() * 0.16, rand() * 6])), { ...o, bare: L.bare }));
  g.add(...trees(free([...row(low ? 17 : 9, (x) => [x, -39 - rand() * 2, 0.7 + rand() * 0.3, rand() * 6]), ...row(low ? 9 : 5, (x) => [x, -59 - rand() * 6, 0.75 + rand() * 0.4, rand() * 6])]), { ...o, crowns: L.woods.map(tint), pine: L.pine }));
  // 전봇대와 전깃줄, 농가
  const poles = free(row(18, (x) => [x])).map(([x]) => x);
  g.add(many(new THREE.BoxGeometry(0.2, 7, 0.2), mat(tint('#8b8378')), poles.map((x) => [x, 3.5, -7.4])), many(new THREE.BoxGeometry(0.12, 0.12, 1.7), mat(tint('#6f675d')), poles.map((x) => [x, 6.5, -7.4])));
  for (const z of [-8.1, -6.7]) { const w = flat(x0, x1, -0.02, 0.02, 0, '#4c4a47'); w.rotation.x = Math.PI / 2; w.position.set((x0 + x1) / 2, 6.6, z); w.material.side = THREE.DoubleSide; g.add(w); }
  free(row(31, (x) => [x, -27 - rand() * 5, rand()])).forEach(([x, z, k]) => {
    g.add(box(5.4, 2.4, 3.6, tint('#efe4cc'), x, 1.2, z), gable(6.4, 1.7, 4.8, tint(L.snowy ? '#eef3f7' : ['#b5583e', '#4f6f80', '#7a5a45'][Math.floor(k * 3)]), x, 2.4, z), box(0.9, 1.5, 0.1, tint('#7a5538'), x - 0.8, 0.75, z + 1.82), box(1.1, 0.8, 0.1, tint('#86aebd'), x + 1.1, 1.35, z + 1.82));
  });
  return g;
}
