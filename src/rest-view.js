// 🌇 쉬는 의자의 3D 풍경: 마당 끝 나무 의자에 앉은 내 농부의 뒷모습과 산들바람 부는 노을. 글과 끝내기는 rest.js
import * as THREE from 'three';
import { currentQuality } from './gfx.js';
import { skyOf, dotTexture } from './seat-view.js';
import { ridge, trees, many, flat, box, airborne } from './scenery.js';
import { random } from './tree-rules.js';

const LOW = -5;      // 마당은 언덕 위라서 강이 아래로 내려다보인다
const plain = (color, o) => new THREE.MeshBasicMaterial({ color, ...o });
// 의자에 앉아 보는 쪽(-z)에 깔리는 것. L: rest.js 의 계절 빛깔, calm: 동작 줄이기
export function buildRest(L, season, calm) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(48, 1, 0.3, 300), rand = random(19), low = currentQuality() === 'low', far = { x0: -170, x1: 170 }, winter = season === 'winter';
  scene.background = skyOf([...L.sky, L.sky[2]]); scene.fog = new THREE.Fog(L.sky[2], 45, 300);
  const sun = new THREE.DirectionalLight('#ffb27a', 2.6), back = new THREE.DirectionalLight('#ffd9b8', 0.9); sun.position.set(7, 5, -9); back.position.set(-4, 6, 8);
  scene.add(new THREE.HemisphereLight('#ffe3cf', '#8a6a70', 1.5), sun, back);
  // 해와 둘레의 빛
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), plain('#ffe2a8', { map: dotTexture(0), transparent: true, opacity: 0.75, depthWrite: false, fog: false })), disc = new THREE.Mesh(new THREE.CircleGeometry(8, 40), plain('#fff3cf', { fog: false }));
  glow.position.set(0, 0, -190); disc.position.set(0, 0, -189); scene.add(glow, disc);
  // 천천히 흐르는 구름
  const clouds = new THREE.Group(), puff = new THREE.IcosahedronGeometry(1, 1); clouds.add(many(puff, plain(L.sky[1], { fog: false, transparent: true, opacity: 0.75 }), Array.from({ length: 21 }, (_, i) => { const at = Math.floor(i / 3), k = i % 3 - 1; return [-120 + at * 40 + k * 9 + rand() * 5, 40 + (at * 17) % 44 + (k ? 0 : 1.6), -180, 9 + rand() * 4, 1.7 + rand() * 1.1, 2]; }))); scene.add(clouds);
  // 산줄기, 강과 노을빛 윤슬, 강가의 나무
  const hills = [ridge({ ...far, z: -120, deep: 40, high: 19, color: L.ridge[0], seed: 3 }), ridge({ ...far, z: -88, deep: 30, high: 13, color: L.ridge[1], seed: 1 }), ridge({ ...far, z: -62, deep: 24, high: 7, color: L.ridge[2], seed: 5 })]; hills.forEach((m) => { m.position.y = LOW; }); scene.add(...hills);
  scene.add(flat(far.x0, far.x1, -170, -5, LOW, L.ground), flat(far.x0, far.x1, -48, -20, LOW + 0.05, L.river, { emissive: L.river, emissiveIntensity: 0.35 }));
  const glints = many(new THREE.BoxGeometry(1, 0.02, 0.16), plain('#fff3d2', { transparent: true, opacity: 0.85 }), Array.from({ length: 46 }, () => { const z = -21 - rand() * 26; return [(rand() - 0.5) * 9, LOW + 0.1, z, 0.8 + rand() * 2.6]; })); scene.add(glints);
  const n = low ? 14 : 26, shore = Array.from({ length: n }, (_, i) => [-62 + 124 * i / n + rand() * 3, -52 - rand() * 5, 0.6 + rand() * 0.35, rand() * 6]);
  scene.add(...trees(shore, { trunk: '#4a3628', crowns: L.woods, pine: winter, y: LOW }));
  // 마당 언덕과 울타리, 곁에 선 나무
  const yard = new THREE.Mesh(new THREE.CylinderGeometry(17, 24, 5, 22), new THREE.MeshStandardMaterial({ color: L.ground, roughness: 0.95, flatShading: true })); yard.position.set(0, -2.5, 9.5); scene.add(yard);
  const post = new THREE.MeshStandardMaterial({ color: '#7a5534', roughness: 0.9 }), posts = Array.from({ length: 13 }, (_, i) => [-9.6 + i * 1.6, 0.36, -4.4]);
  scene.add(many(new THREE.BoxGeometry(0.13, 0.95, 0.13), post, posts), many(new THREE.BoxGeometry(19.4, 0.09, 0.07), post, [[0, 0.3, -4.4], [0, 0.66, -4.4]]));
  scene.add(...trees([[-3.7, -3, 0.62, 1]], { trunk: '#4a3628', crowns: L.woods, bare: winter, y: 0 }));
  // 바람에 눕는 풀: 네 무리가 조금씩 다르게 흔들린다
  const blade = new THREE.ConeGeometry(0.022, 1, 3).translate(0, 0.5, 0), tuft = new THREE.MeshStandardMaterial({ color: L.grass, roughness: 0.9 }), grass = [0, 1, 2, 3].map((k) => {
    const m = many(blade, tuft, Array.from({ length: low ? 60 : 190 }, () => { const near = rand() < 0.3; return [(rand() - 0.5) * (near ? 7 : 15), 0, near ? 1.4 + rand() * 1.2 : -3.9 + rand() * 3.2, 1, 0.1 + rand() * 0.17, 1]; })); m.matrixAutoUpdate = false; scene.add(m); return m;
  });
  // 집 의자와 같은 나무 의자. 등받이는 살로 되어 있어 농부의 등이 보인다
  const seat = new THREE.Group(), chair = new THREE.Group(); seat.rotation.y = Math.PI; chair.add(seat, box(0.86, 0.09, 0.78, '#9a6a3c', 0, 0.44, 0.02));
  for (const x of [-0.38, 0.38]) { chair.add(box(0.08, 0.92, 0.08, '#6e4a2a', x, 0.46, 0.42), box(0.08, 0.44, 0.08, '#6e4a2a', x, 0.22, -0.3)); }
  chair.add(box(0.84, 0.1, 0.05, '#9a6a3c', 0, 0.66, 0.42), box(0.9, 0.1, 0.07, '#8a5c34', 0, 0.89, 0.42)); scene.add(chair);
  const fly = season === 'summer', air = airborne({ spring: 'petal', summer: 'fly', autumn: 'leaf', winter: 'snow' }[season] ?? 'leaf', L.fall, winter ? 130 : fly ? 34 : 46, fly ? [-7, 7, 0.2, 2.6, -9, -0.6] : [-9, 9, -1, 7, -12, 1.8], fly ? 0.12 : 0.9); scene.add(air.mesh);
  const eye = new THREE.Vector3();
  return {
    scene, camera, seat,
    // 해는 농부 오른쪽 산등성이 위에, 글 상자에 가려지지 않는 자리에 온다
    fit(a) { const tall = a < 0.8; camera.fov = tall ? 50 : a < 1.3 ? 44 : 36; eye.set(tall ? 0.42 : 1.1, 1.95, tall ? 4.5 : 4.6); const x = eye.x + (tall ? 22 : a < 1.3 ? 45 : 100); disc.position.x = glow.position.x = x; disc.position.y = glow.position.y = tall ? 20 : 17; glints.position.x = eye.x + (x - eye.x) * 0.18; },
    update(time) {
      const t = calm ? 0 : time; camera.position.copy(eye); camera.lookAt(eye.x, 1.75, -6);
      clouds.position.x = Math.sin(t * 0.012) * 40; glints.material.opacity = 0.72 + 0.2 * Math.sin(t * 1.1); air.update(t);
      grass.forEach((m, k) => m.matrix.makeShear(0, 0, 0.22 + 0.3 * Math.sin(t * 1.3 + k * 0.9), 0, 0, 0));
    },
  };
}
