// 🚿 스프링쿨러: 삼발이와 도는 황동 머리, 머리가 향한 쪽으로 포물선을 그리며 떨어지는 물방울. 다섯 개를 한 번에 그린다
// 모형 만드는 법: 저장소 밖 '모델링/작물' 폴더. 못 받으면 예전의 간단한 모습이 보인다
import * as THREE from 'three';
import { loadGltf, makeMat } from './gfx.js';
import { waterAmount } from './water.js';

export const SPRINKLER_FILE = 'assets/models/sprinkler.glb';
const DROPS = 110, TURN = 1.6, FALL = 0.95, TOP = 1.24, OUT = 0.2, G = 9.8;      // 물방울 수, 머리가 도는 빠르기(라디안/초), 떨어지기까지(초), 물 나오는 높이와 거리(m)

// spots: [{ x, z }]. update(on, t): on 은 자리마다 켜졌는지, t 는 초
export function createSprinklers(scene, spots) {
  const group = new THREE.Group(), n = spots.length, per = Math.round(DROPS * Math.max(0.25, waterAmount())), o3 = new THREE.Object3D(); group.visible = false; scene.add(group);
  let base = null, head = null, asked = false;
  const metal = makeMat('#8d949c'), blue = makeMat('#2f6fb0');
  const old = spots.map(({ x, z }) => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.1, 6), blue), b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), metal); a.position.y = 0.55; b.position.y = 1.15; g.position.set(x, 0, z); g.add(a, b); group.add(g); return g; });
  function load() {
    asked = true;
    loadGltf(SPRINKLER_FILE).then(({ scene: s }) => {
      const make = (name) => { const m = s.getObjectByName(name), im = new THREE.InstancedMesh(m.geometry, m.material, n); im.castShadow = true; im.frustumCulled = false; im.userData.y = m.position.y; group.add(im); return im; };
      base = make('base'); head = make('head'); for (const g of old) { g.removeFromParent(); g.children.forEach((m) => m.geometry.dispose()); }
    }).catch(() => { /* 간단한 모습으로 둔다 */ });
  }
  // 물방울마다 태어난 때의 머리 방향으로 날아간다. 자리는 시간만으로 정해져 따로 기억할 것이 없다
  const pos = new Float32Array(n * per * 3), geo = new THREE.BufferGeometry(), seed = Array.from({ length: per }, (_, i) => [i / per, (i * 0.618) % 1, (i * 0.414) % 1]);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  const mid = spots.reduce((v, s) => v.add(new THREE.Vector3(s.x / n, 0.6, s.z / n)), new THREE.Vector3()); geo.boundingSphere = new THREE.Sphere(mid, 6 + Math.max(...spots.map((s) => Math.hypot(s.x - mid.x, s.z - mid.z))));
  const N = 16, round = new THREE.DataTexture(new Uint8Array(N * N * 4).map((_, i) => { const q = i >> 2, r = Math.hypot(q % N - 7.5, (q >> 4) - 7.5) / 8; return i % 4 < 3 ? 255 : 255 * Math.max(0, Math.min(1, (1 - r) * 2.5)); }), N, N); round.needsUpdate = true;      // 동그란 물방울
  const drops = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#e6f6ff', map: round, size: 0.1, transparent: true, opacity: 0.9, depthWrite: false })); group.add(drops);
  const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return {
    group,
    update(on, time) {
      const some = on.some(Boolean); group.visible = some; if (!some) return;
      if (!asked) load();
      const t = still ? 0 : time % 3600; let p = 0;
      spots.forEach(({ x, z }, k) => {
        const turn = t * TURN + k * 1.3;
        old[k].visible = on[k];
        for (const im of [base, head]) if (im) { o3.position.set(x, im.userData.y, z); o3.rotation.y = im === head ? -turn : 0; o3.scale.setScalar(on[k] ? 1 : 0); o3.updateMatrix(); im.setMatrixAt(k, o3.matrix); im.instanceMatrix.needsUpdate = true; }
        if (!on[k]) return;
        for (const [a, b, c] of seed) {
          const age = ((t / FALL + a) % 1) * FALL, way = turn - age * TURN + (b - 0.5) * 0.35, far = OUT + (1.6 + 3.2 * c) * age, up = G * FALL / 2 - TOP / FALL;      // FALL 초 뒤에 땅에 닿는 위로의 빠르기
          pos[p++] = x + Math.cos(way) * far; pos[p++] = TOP + up * age - G / 2 * age * age; pos[p++] = z + Math.sin(way) * far;
        }
      });
      geo.setDrawRange(0, p / 3); geo.attributes.position.needsUpdate = true;
    },
  };
}
