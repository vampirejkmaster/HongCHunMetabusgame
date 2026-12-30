// 버스를 타고 이동할 때 5초 동안 보여 주는 장면: 창가 자리에 앉은 내 농부의 뒷모습과 창밖으로 지나가는 홍천 풍경(3D, scenery.js).
// 지금 계절(봄·여름·가을·겨울)과 날씨(맑음·흐림·안개·비·눈)에 맞는 풍경이 나오고, "바로 이동" 버튼으로 건너뛸 수 있어요.
import * as THREE from 'three';
import { currentQuality } from './gfx.js';
import { openSeat, mixed, skyOf } from './seat-view.js';
import { townModel } from './house.js';
import { countryside, airborne, box, flat, many } from './scenery.js';

const DURATION = 5000;
const INTRO_DURATION = 6500, INTRO_TEXT = [0.3, 0.82];      // 인트로에서 글이 바뀌는 때(전체를 1로)
const SPEED = 9, INTRO_SPEED = 15;      // 버스가 1초에 가는 거리

// 계절별 풍경. ridge: 먼 산→가까운 산, crowns: 가로수, woods: 숲, field: 논밭
const LOOK = {
  spring: { sky: ['#9fd0ea', '#f4f9e8'], ridge: ['#a9c4b4', '#8fb884', '#6da263'], river: ['#e4f4f6', '#7fb3c9'], bank: '#86b765', trunk: '#6a5038', crowns: ['#f2b8cc', '#f7d3de', '#f0a9c2'], woods: ['#9ccb74', '#b7da86', '#7fb865'], field: ['#a6c877', '#8f7350', '#b9d48a'], fall: ['petal', ['#f7c6d6', '#fde4ec', '#ffffff']], cap: '꽃이 피는 산과 천천히 흐르는 홍천강' },
  summer: { sky: ['#6fbdea', '#e9f6ee'], ridge: ['#8fb7a4', '#5f9a5c', '#3f8048'], river: ['#d8f0f4', '#4f97b8'], bank: '#6aa84f', trunk: '#5a4630', crowns: ['#5f9f45', '#4f8f42', '#74b04f'], woods: ['#4f8f45', '#3f7a3a', '#5f9f4f'], field: ['#7fbf52', '#6fb048', '#95c95f'], fall: null, cap: '푸르른 산과 시원하게 흐르는 홍천강' },
  autumn: { sky: ['#8cc0dc', '#fff0d2'], ridge: ['#c4a88c', '#c58a4f', '#a8623a'], river: ['#f8e6c4', '#6fa0b4'], bank: '#b09a55', trunk: '#5a4230', crowns: ['#e08a30', '#c94f30', '#e6b83a'], woods: ['#d9822b', '#c4452d', '#e2b233'], field: ['#e2b84a', '#d9a83c', '#c99a48'], fall: ['leaf', ['#d9822b', '#c4452d', '#e2b233']], cap: '단풍 든 산과 고요한 홍천강' },
  winter: { sky: ['#b4cbdd', '#f4f7fa'], ridge: ['#cdd8e2', '#b9c8d4', '#a3b5c2'], river: ['#ffffff', '#93b6c8'], bank: '#eef3f6', trunk: '#6a584a', crowns: ['#ffffff'], woods: ['#5a7a62', '#6f8f7a', '#4c6c58'], field: ['#f7fafc', '#e6edf2', '#dde6ec'], fall: ['snow', ['#ffffff']], bare: true, pine: true, snowy: true, cap: '눈 덮인 산과 고요한 홍천강' },
};
// 인트로 전용: 계절·날씨와 상관없이 늘 맑고 경쾌한 여행 풍경
LOOK.intro = { ...LOOK.summer, sky: ['#5fb8ee', '#e6f6ff'], cap: '푸른 산과 반짝이는 홍천강' };
const CAP_BY_KIND = { rain: '빗소리 속의 산과 홍천강', snow: '소복소복 눈 내리는 산과 홍천강', fog: '안개 낀 고요한 산과 홍천강' };
// 날씨를 풍경 색에 섞는다
const tintOf = (kind) => { const m = { rain: ['#8f9ca4', 0.45], cloud: ['#9aa8b0', 0.22], fog: ['#e2e6e7', 0.35], snow: ['#f4f7fa', 0.35] }[kind]; return (q) => (m ? mixed(q, ...m) : q); };

// 인트로에서 지나온 거리: 도착이 가까워지면 점점 느려져 터미널 앞에 멈춘다
const SLOW_AT = INTRO_DURATION / 1000 * 0.62;
export function rideDistance(t, intro) {
  if (!intro) return t * SPEED;
  const all = INTRO_DURATION / 1000, d = Math.min(all, Math.max(0, t)) - SLOW_AT;
  return INTRO_SPEED * (d <= 0 ? t : SLOW_AT + d - d * d / (2 * (all - SLOW_AT)));
}
const STOP = rideDistance(INTRO_DURATION / 1000, true);
// 동작 줄이기: 풍경이 흐르지 않고, 인트로만 글이 바뀔 때 도시 → 들판 → 터미널로 한 번씩 바뀐다
const stillAt = (t, intro) => (!intro || t < INTRO_TEXT[0] * INTRO_DURATION / 1000 ? 0 : t < INTRO_TEXT[1] * INTRO_DURATION / 1000 ? STOP * 0.62 : STOP);

// 버스 안: 창이 있는 벽, 천장과 손잡이, 창을 보는 자리
function cabin() {
  const g = new THREE.Group(), wall = '#efe3c9', trim = '#b98a58', seat = '#4d8a86', dark = '#3f7370', Z = -1.35;
  g.add(box(16, 0.85, 0.16, wall, 0, 0.325, Z), box(16, 0.09, 0.3, trim, 0, 0.78, Z + 0.06), box(16, 0.7, 0.16, wall, 0, 3.75, Z), box(16, 0.08, 0.2, trim, 0, 3.42, Z + 0.03));
  g.add(many(new THREE.BoxGeometry(0.16, 2.7, 0.16), new THREE.MeshStandardMaterial({ color: wall, roughness: 0.9 }), [-7.75, -4.65, -1.55, 1.55, 4.65, 7.75].map((x) => [x, 2.1, Z])));
  g.add(box(16, 0.12, 9, '#f6ecd6', 0, 4.1, 2.4, { emissive: '#a89c84' }), box(16, 0.1, 9, '#8a7a68', 0, -0.05, 2.4));
  // 유리에 비친 빛
  const glint = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.1, depthWrite: false });
  for (const [x, w] of [[-0.75, 0.3], [-0.38, 0.1], [2.3, 0.24], [-3.2, 0.24]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.56), glint); m.position.set(x, 2.1, Z + 0.02); m.geometry.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0.35, 0, 0, 0)); g.add(m); }
  // 손잡이 봉과 고리
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 16, 8).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c9ccd2', roughness: 0.4 })); rail.position.set(0, 3.7, -0.45); g.add(rail);
  const straps = [-3.3, -2.2, -1.05, -0.1, 0.85, 1.8, 2.9].map((x) => { const s = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 14), new THREE.MeshStandardMaterial({ color: '#f3c14b', roughness: 0.6 })); s.position.set(x, 3.7, -0.45); s.add(box(0.05, 0.3, 0.02, '#6b5a48', 0, -0.15, 0)); ring.position.y = -0.39; s.add(ring); g.add(s); return s; });
  // 창을 보는 자리: 방석, 등받이, 머리맡 덮개
  for (const x of [-3.75, -2.5, -1.25, 0, 1.25, 2.5, 3.75]) g.add(box(1.12, 0.18, 0.95, seat, x, 0.44, 0.02), box(1.12, 0.42, 0.14, seat, x, 0.66, 0.5), box(0.94, 0.26, 0.03, dark, x, 0.64, 0.585), box(1.12, 0.07, 0.18, trim, x, 0.9, 0.5), box(0.9, 0.35, 0.6, '#6f6456', x, 0.18, 0.05));
  return { g, straps };
}
// 글자가 적힌 판
function board(text, w, h, x, y, z, back = '#fff6e0', ink = '#4a3520') {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w); const c = cv.getContext('2d'); c.fillStyle = back; c.fillRect(0, 0, 512, cv.height); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `700 ${Math.min(cv.height * 0.66, 470 / text.length)}px sans-serif`; c.fillText(text, 256, cv.height * 0.54);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map })); m.position.set(x, y, z); return m;
}
// 홍천터미널(인트로): 마을에 있는 터미널과 같은 모형(town-rules.js). 좌우를 뒤집어 대합실이 농부에 가려지지 않게 한다
function terminal(x) {
  const g = new THREE.Group(), hall = townModel('terminal', false); hall.scale.x = -1; g.add(hall);
  g.add(flat(-9, 7, -3, 8.5, 0.05, '#b9b4a8'), box(13, 0.14, 4.6, '#cfc8b8', -2.4, 0.07, 0.9), box(13, 0.16, 0.16, '#efe9da', -2.4, 0.09, 3.2));      // 앞마당, 한 단 높은 승강장
  for (const q of [-7.4, -4.4, -1.4, 1.6, 4.6]) g.add(flat(q - 0.07, q + 0.07, 3.7, 6.6, 0.07, '#f4efe2'));      // 버스가 서는 칸
  g.add(box(3.2, 0.56, 0.1, '#6e5232', 0, 2.3, 1.64), board('홍천터미널', 3.06, 0.43, 0, 2.3, 1.7), box(1.7, 0.42, 0.08, '#2f7d74', -4.75, 2.72, 1.62), board('타는 곳', 1.5, 0.34, -4.75, 2.72, 1.67, '#2f7d74', '#ffffff'));
  g.add(box(0.09, 2.3, 0.09, '#5b6670', 2.9, 1.15, 2.7), box(0.86, 0.62, 0.07, '#2f7d74', 2.9, 2.2, 2.7), board('버스', 0.74, 0.4, 2.9, 2.22, 2.75, '#2f7d74', '#ffffff'));      // 정류장 표지
  for (const q of [-7.6, 2.2]) { g.add(box(1, 0.4, 0.5, '#8a6240', q, 0.34, 2.2)); for (const k of [-0.28, 0, 0.28]) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), new THREE.MeshStandardMaterial({ color: k ? '#e98a9c' : '#6fae4f', flatShading: true })); f.position.set(q + k, 0.66, 2.2); g.add(f); } }      // 꽃 화분
  g.scale.setScalar(1.45); g.position.set(x, 0, -19.5); return g;
}
// 떠나온 도시(인트로): 촘촘한 창과 옥상, 가게 차양, 가로등과 신호등
function city(x0, x1) {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = '#ffffff'; c.fillRect(0, 0, 64, 64);
  for (const [q, x, y, w, h] of [['#d4d2cc', 10, 12, 44, 40], ['#5f7482', 14, 16, 17, 32], ['#6d8493', 34, 16, 17, 32], ['#93a9b5', 14, 16, 17, 9], ['#c6c3bb', 7, 52, 50, 5]]) { c.fillStyle = q; c.fillRect(x, y, w, h); }
  const g = new THREE.Group(), one = new THREE.BoxGeometry(1, 1, 1), paint = () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }), tall = [[], [], []], tops = [], tanks = [], shops = [], awnings = [], H = [9.6, 14.4, 19.2], W = 6.2, D = 6;
  for (const [z, gap, off] of [[-17, 7, 0], [-28, 7.4, 3]]) for (let x = x0 + off, i = 0; x < x1; x += gap, i++) {
    const k = (i * 2 + (z < -20 ? 2 : 0)) % 3, wall = ['#b3aca2', '#98a0a8', '#b59a88', '#a5a9a2', '#8c939c'][(i * 3 + k) % 5]; tall[k].push([x, H[k] / 2 + 2.6, z, W, H[k], D, 0, wall]);
    tops.push([x, H[k] + 2.75, z, W + 0.4, 0.34, D + 0.4, 0, '#7f8388'], [x, 2.6, z, W + 0.3, 0.26, D + 0.3, 0, '#d8d3c8']); tanks.push([x - 1.4, H[k] + 3.5, z, 1.5, 1.2, 1.5, 0, '#c2b27a'], [x + 1.5, H[k] + 3.3, z, 1.2, 0.8, 1.6, 0, '#9aa0a5']);
    if (z > -20) { shops.push([x, 1.3, z, W, 2.6, D, 0, '#6d6a68'], [x - 1.5, 1.2, z + D / 2, 2.4, 1.7, 0.1, 0, '#8fb0bd'], [x + 1.5, 1.2, z + D / 2, 2.4, 1.7, 0.1, 0, '#8fb0bd']); awnings.push([x, 2.32, z + D / 2 + 0.45, W - 0.5, 0.16, 1, 0, ['#b5584a', '#4f7f8f', '#c79a48', '#6f8a5a'][i % 4]]); }
  }
  tall.forEach((l, k) => { if (!l.length) return; const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(3, H[k] / 2.4); map.anisotropy = 4; const m = paint(); m.map = map; g.add(many(one, m, l)); });
  const lamps = []; for (let x = x0 + 4; x < x1; x += 11) lamps.push([x, 2.6, -8, 0.13, 5.2, 0.13, 0, '#5c646b'], [x + 0.7, 5.15, -8, 1.5, 0.1, 0.12, 0, '#5c646b'], [x + 1.35, 5.05, -8, 0.6, 0.1, 0.26, 0, '#fff0c0']);
  const light = 11; lamps.push([light, 2.4, -7.6, 0.15, 4.8, 0.15, 0, '#4c5359'], [light, 4.5, -7.5, 1.7, 0.56, 0.3, 0, '#33383c']); ['#d8503f', '#e8b53a', '#4fb070'].forEach((q, i) => lamps.push([light - 0.52 + i * 0.52, 4.5, -7.33, 0.34, 0.34, 0.08, 0, q]));
  g.add(...[tops, tanks, shops, awnings, lamps].map((l) => many(one, paint(), l)), flat(x0 - 60, x1 + 3, -60, -5.6, 0.2, '#a19f9a')); return g;
}

function buildRide(season, kind, intro, calm) {
  const L = LOOK[season], tint = tintOf(kind), low = currentQuality() === 'low', scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 1, 0.3, 260), GROUND = -1.1;
  scene.background = skyOf(L.sky.map(tint)); scene.fog = kind === 'fog' ? new THREE.Fog(tint(L.sky[1]), 10, 95) : new THREE.Fog(tint(L.sky[1]), 60, 330);
  const dim = { rain: 0.72, cloud: 0.86, fog: 0.9 }[kind] ?? 1, sun = new THREE.DirectionalLight('#fff1d2', 2 * dim); sun.position.set(-5, 8, 6); scene.add(new THREE.HemisphereLight('#ffffff', '#9a9070', 1.75 * dim), sun);
  const far = intro ? STOP : SPEED * DURATION / 1000, land = countryside(L, { x0: -50, x1: far + 55, low, tint, skip: (x, z = 0) => intro && (x < 34 || (z > -36 && Math.abs(x - STOP) < 16)) });
  const hall = intro && terminal(STOP); if (intro) land.add(city(-45, 30), hall);
  land.position.y = GROUND; scene.add(land);
  const { g, straps } = cabin(), seat = new THREE.Group(); seat.rotation.y = Math.PI; g.add(seat); scene.add(g);
  const fall = kind === 'rain' ? ['rain', ['#dcebf5']] : kind === 'snow' ? ['snow', ['#ffffff']] : kind === 'fog' ? null : L.fall;
  const air = fall && airborne(...fall, fall[0] === 'rain' ? 220 : 90, [-13, 13, -1.2, 7, -15, -2.2], fall[0] === 'rain' ? -7 : -5); if (air) scene.add(air.mesh);
  const eye = new THREE.Vector3();
  return {
    scene, camera, seat,
    // 세운 화면은 농부 뒤에 바짝, 눕힌 화면은 창이 여럿 보이게
    fit(a) { const tall = a < 0.8; if (intro) hall.position.x = STOP + (tall ? 0.4 : -2);      // 눕힌 화면에서는 창기둥이 간판을 가리지 않게 조금 왼쪽
      camera.fov = tall ? 50 : a < 1.3 ? 44 : 38; eye.set(tall ? 0.3 : 0.9, 2.05, tall ? 4 : 4.9); },
    update(t) {
      const m = calm ? 0 : t; land.position.x = -(calm ? stillAt(t, intro) : rideDistance(t, intro)); if (air) air.update(m);
      camera.position.copy(eye); camera.position.y += Math.sin(m * 7.3) * 0.006 + Math.sin(m * 2.1) * 0.01; camera.lookAt(eye.x, 1.75, -6);
      straps.forEach((s, i) => { s.rotation.z = Math.sin(m * 2.6 + i * 0.5) * 0.07; });
    },
  };
}

export function playBusRide(fromName, toName, env = {}) {
  const intro = !!env.intro;
  const season = intro ? 'intro' : (LOOK[env.season] ? env.season : 'autumn');
  const kind = intro ? 'clear' : (env.kind || 'clear');
  const DUR = intro ? INTRO_DURATION : DURATION;      // 처음 접속할 때의 인트로: 끝에 홍천터미널에 서행하며 도착
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;      // 동작 줄이기: 풍경이 흐르지 않는다

  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'busride';
    wrap.style.opacity = '0';
    const cap = document.createElement('div');
    cap.className = 'busride-cap';
    cap.innerHTML = '<b></b><span></span>';
    cap.querySelector('b').textContent = intro ? '답답한 도시를 떠나는 중' : `${fromName} → ${toName}`;
    cap.querySelector('span').textContent = intro ? '홍천행 버스' : (CAP_BY_KIND[kind] || LOOK[season].cap);
    const skip = document.createElement('button');
    skip.type = 'button'; skip.className = 'busride-skip'; skip.textContent = intro ? '건너뛰기 ⏩' : '⏩ 바로 이동';
    wrap.append(cap, skip);
    document.body.append(wrap);
    const start = performance.now(), close = openSeat(wrap, () => buildRide(season, kind, intro, calm), () => (performance.now() - start) / 1000);
    let done = false, fresh = false, arrived = false, raf, timer;
    const say = (b, span) => { cap.querySelector('b').textContent = b; cap.querySelector('span').textContent = span; };

    function tick(now) {
      const p = Math.min(1, Math.max(0, now - start) / DUR);
      if (intro && !fresh && p > INTRO_TEXT[0]) { fresh = true; say('시원한 바람 부는 홍천으로', LOOK.intro.cap); }
      if (intro && !arrived && p > INTRO_TEXT[1]) { arrived = true; say('홍천터미널', '도착했어요'); }
      // 들어오고 나가는 페이드
      wrap.style.opacity = String(Math.max(0, Math.min(1, p / 0.08, (1 - p) / 0.1)));
      cap.style.opacity = String(Math.max(0, Math.min(1, (p - 0.1) / 0.12, (0.92 - p) / 0.08)));
      if (p < 1 && !done) raf = requestAnimationFrame(tick); else finish();
    }
    function finish() {
      if (done) return; done = true; cancelAnimationFrame(raf); clearTimeout(timer);
      close(); wrap.remove(); resolve();
    }
    skip.addEventListener('click', (e) => { e.stopPropagation(); finish(); });
    raf = requestAnimationFrame(tick); timer = setTimeout(finish, DUR);      // 느린 기기에서 화면이 밀려도 제시간에 도착한다
  });
}
