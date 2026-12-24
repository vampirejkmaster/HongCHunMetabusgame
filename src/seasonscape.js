// 계절 풍경: 봄 꽃잎, 가을 단풍(나뭇잎·땅·산 색이 변하고 낙엽이 떨어짐), 겨울 눈 쌓임(눈이 오는 동안 땅·나무 위에 조금씩 쌓이고, 그치면 서서히 녹음).
// 계절은 weather.js 가 오늘 날짜로 정하고, 눈·비는 지금 날씨를 따라간다. 주소 끝에 ?season=autumn ?weather=snow 로 미리 볼 수 있어요.
import * as THREE from 'three';

const SNOW = new THREE.Color('#f4f7fa');
// 땅(풀밭·들판)과 산자락이 계절마다 섞이는 색과 정도 [색, 정도]
const GROUND_TINT = {
  spring: { low: ['#a8cf6e', 0.3], hill: ['#78a85c', 0.25] },
  summer: { low: ['#7fae4a', 0.18], hill: ['#4f7a3a', 0.1] },
  autumn: { low: ['#c58a35', 0.5], hill: ['#b4532a', 0.55] },
  winter: { low: ['#a79f8a', 0.35], hill: ['#6d6a58', 0.3] },
};
// 둥근 나무 세 벌의 색
const ROUND = {
  spring: ['#f2b8cc', '#b7da86', '#f7dbe4'],
  summer: ['#6f9a45', '#5f8f3c', '#7aa84c'],
  autumn: ['#d9822b', '#c4452d', '#e2b233'],
  winter: ['#9a8f7a', '#8c836f', '#a39a86'],
};
const PINE_BASE = ['#2f5a35', '#3c6b3c', '#4a7a3f'];
const FALL = {                     // 떨어지는 것: 계절, 색들
  spring: ['#f7c6d6', '#fde4ec', '#ffffff'],
  autumn: ['#d9822b', '#c4452d', '#e2b233', '#a9552a'],
};

function leafTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(16, 16, 12, 7, 0.6, 0, Math.PI * 2); g.fill();
  return new THREE.CanvasTexture(c);
}

// world: buildWorld 결과, hc: createHongcheon 결과, weather: createWeather 결과, camera
export function createSeasonscape({ scene, camera, world, hc, weather }) {
  const season = weather.season;
  const col = (hex) => new THREE.Color(hex);
  const tmp = new THREE.Color(), tmp2 = new THREE.Color();

  // ---- 땅 색: 처음 색을 기억해 두고 계절·눈에 맞춰 다시 칠한다 ----
  const geo = world.ground.geometry;
  const colorAttr = geo.attributes.color, posAttr = geo.attributes.position;
  const n = colorAttr.count;
  const base = new Float32Array(colorAttr.array);
  const hillF = new Float32Array(n);
  for (let i = 0; i < n; i++) hillF[i] = Math.min(1, Math.max(0, (posAttr.getY(i) - 2.5) / 7));
  const gt = GROUND_TINT[season];
  const lowC = col(gt.low[0]), hillC = col(gt.hill[0]);

  // 재질 색 바꾸기용: 처음 색 기억
  const remember = (m) => ({ m, base: m.color.clone() });
  const pines = world.pineLeafMats.map(remember);
  const rounds = world.roundLeafMats.map(remember);
  const hcTree = remember(hc.treeMat), hcGround = remember(hc.groundMat), hcHill = remember(hc.hillMat);

  let cover = 0, applied = -1;

  function apply() {
    // 땅
    const arr = colorAttr.array;
    for (let i = 0; i < n; i++) {
      tmp.setRGB(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]);
      const hf = hillF[i];
      tmp.lerp(lowC, gt.low[1] * (1 - hf)).lerp(hillC, gt.hill[1] * hf);
      if (cover > 0) tmp.lerp(SNOW, cover * 0.9);
      arr[i * 3] = tmp.r; arr[i * 3 + 1] = tmp.g; arr[i * 3 + 2] = tmp.b;
    }
    colorAttr.needsUpdate = true;
    // 둥근 나무: 계절 색, 겨울엔 눈
    rounds.forEach((r, i) => { r.m.color.set(ROUND[season][i]); if (cover > 0) r.m.color.lerp(SNOW, cover * 0.85); });
    // 소나무: 가을엔 한 벌이 낙엽송처럼 노랗게, 눈이 오면 하얗게 덮임
    pines.forEach((p, i) => {
      p.m.color.copy(p.base);
      if (season === 'autumn' && i === 0) p.m.color.lerp(col('#c9a032'), 0.85);
      if (season === 'spring') p.m.color.lerp(col('#7fb35a'), 0.2);
      if (cover > 0) p.m.color.lerp(SNOW, cover * 0.7);
    });
    // 홍천읍 군청 마당의 풀·산·나무
    const hcLook = {
      spring: ['#a9d27a', '#5f8a55', 0], summer: ['#8fb36a', '#4e7050', 0], autumn: ['#c2a468', '#9a5a2e', 0.4], winter: ['#a9a595', '#6d7566', 0],
    }[season];
    hcGround.m.color.set(hcLook[0]); hcHill.m.color.set(hcLook[1]);
    hcTree.m.color.copy(hcTree.base); if (hcLook[2]) hcTree.m.color.lerp(col('#b8932d'), hcLook[2]);
    if (cover > 0) { hcGround.m.color.lerp(SNOW, cover * 0.9); hcHill.m.color.lerp(SNOW, cover * 0.8); hcTree.m.color.lerp(SNOW, cover * 0.7); }
    applied = cover;
  }

  // ---- 낙엽·꽃잎 ----
  const fall = FALL[season];
  const N = 240, BOX = { w: 44, h: 16, d: 44 };
  const fPos = new Float32Array(N * 3), fCol = new Float32Array(N * 3);
  let pts = null;
  if (fall) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
    const rnd = (a) => (Math.random() - 0.5) * a;
    for (let i = 0; i < N; i++) {
      fPos[i * 3] = rnd(BOX.w); fPos[i * 3 + 1] = Math.random() * BOX.h; fPos[i * 3 + 2] = rnd(BOX.d);
      tmp2.set(fall[i % fall.length]); fCol[i * 3] = tmp2.r; fCol[i * 3 + 1] = tmp2.g; fCol[i * 3 + 2] = tmp2.b;
    }
    pts = new THREE.Points(g, new THREE.PointsMaterial({ map: leafTexture(), size: 0.5, vertexColors: true, transparent: true, depthWrite: false }));
    pts.frustumCulled = false; pts.visible = false;
    scene.add(pts);
  }

  cover = weather.kind === 'snow' ? 0.4 : season === 'winter' ? 0.7 : 0;
  apply();

  function update(dt, hide = false) {
    const kind = weather.kind;
    // 눈 쌓임: 눈이 오면 천천히 늘고(약 30초에 가득), 그치면 겨울엔 어느 정도 남고 다른 계절엔 녹는다
    const target = kind === 'snow' ? 1 : season === 'winter' ? 0.7 : 0;
    const rate = kind === 'snow' ? 0.03 : 0.08;
    cover += Math.max(-rate * dt, Math.min(rate * dt, target - cover));
    if (Math.abs(cover - applied) > 0.015 || (cover === 0 && applied !== 0) || (cover === target && applied !== cover)) apply();

    if (!pts) return;
    pts.visible = !hide && kind !== 'rain' && kind !== 'snow';
    if (!pts.visible) return;
    const t = performance.now() / 1000;
    for (let i = 0; i < N; i++) {
      let y = fPos[i * 3 + 1] - 1.2 * dt;
      if (y < 0) { y += BOX.h; fPos[i * 3] = (Math.random() - 0.5) * BOX.w; fPos[i * 3 + 2] = (Math.random() - 0.5) * BOX.d; }
      fPos[i * 3 + 1] = y;
      fPos[i * 3] += Math.sin(t * 0.9 + i) * 0.9 * dt;
      fPos[i * 3 + 2] += Math.cos(t * 0.7 + i * 1.3) * 0.6 * dt;
    }
    pts.geometry.attributes.position.needsUpdate = true;
    pts.position.set(camera.position.x, camera.position.y - 7, camera.position.z);
  }
  return { update, get cover() { return cover; }, season };
}
