// 🍃 홍천 9경 · 미약골(시범) 장면과 화면 글: 갈 때 그리고(show) 떠나면 지운다(hide). 자리와 진행 규칙은 miyak-rules.js
// 실제 지형이 아니라 샘에서 시작하는 작은 물길의 분위기만 본뜬 모형이다.
import * as THREE from 'three';
import { makeMat, disposeModel } from './gfx.js';
import { makeSign } from './signs.js';
import { MK, MK_REWARD, TRAIL, STREAM, STREAM_HALF, SPRING, CANDLE, FALLS, SIGN, BRIDGE, STOPS, ITEMS, TREES, nearestOn, pointAt, createWalk } from './miyak-rules.js';

export const MK_SPAWN = { x: MK.x + STOPS[0].x, z: MK.z + STOPS[0].z };
// 이른 아침 옅은 안개 (weather.setMood)
export const MK_MOOD = { sky: '#dbe6e3', light: 1.35, hemi: 1.35, fogNear: 28, fogFar: 105, text: '🌫️ 이른 아침 · 옅은 안개' };
const LEAF = { spring: ['#6f9a58', '#a9cf7c', '#5f8f55'], summer: ['#3f7048', '#5f9448', '#4d8050'], autumn: ['#5b7a45', '#d08a34', '#c05a35'], winter: ['#55705c', '#98917c', '#7d8a78'] };

// getRecord() → { done, items } · onItem(i) · onFinish() → 처음 완주면 true · onHome()
export function createMiyakgol({ scene, season, toast, getRecord, onItem, onFinish, onHome, getMusic, isMuted }) {
  const panel = document.createElement('div'); panel.id = 'nine-story'; panel.className = 'hidden'; panel.setAttribute('role', 'status');
  panel.innerHTML = '<small></small><p></p>';
  const card = document.createElement('div'); card.id = 'nine-card'; card.className = 'hidden'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'nine-title');
  card.innerHTML = '<div class="nine-box"><div class="nine-stamp" aria-hidden="true">홍천 9경<b>미약골</b></div><h2 id="nine-title">미약골 산책을 마쳤어요</h2><p class="nine-gain"></p><p class="nine-items"></p>'
    + '<div class="catch-btns"><button type="button" class="primary" data-go="stay">한 바퀴 더 걷기</button><button type="button" data-go="home">마을로 돌아가기</button></div><small>실제로 가실 때는 홍천군 안내를 먼저 확인해 주세요.</small></div>';
  document.body.append(panel, card);
  const closeCard = () => card.classList.add('hidden');
  card.querySelector('[data-go="stay"]').addEventListener('click', () => { closeCard(); restart(); });
  card.querySelector('[data-go="home"]').addEventListener('click', () => { closeCard(); onHome(); });

  const labelsEl = document.getElementById('labels');
  let g = null, walk = null, water = null, falls = null, boat = null, rings = [], gems = [], tags = [], time = 0;
  let voices = null, talk = null, queue = [];        // 녹음한 나레이션(undefined: 불러오는 중, null: 없음), 지금 읽는 이야기, 기다리는 이야기
  const v = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);

  const add = (geo, mat, x, y, z, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; g.add(m); return m; };
  // 같은 모형 여러 개를 한 번에: list 는 { x, y, z, s: [가로, 높이, 세로], r: 돌린 각도 }
  function many(geo, mat, list, shadow = true) {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((o, i) => im.setMatrixAt(i, m4.compose(v.set(o.x, o.y, o.z), q.setFromAxisAngle(up, o.r ?? 0), new THREE.Vector3(...o.s))));
    im.castShadow = shadow; im.receiveShadow = true; g.add(im);
  }
  // 선을 따라 깐 띠 (길·물)
  function ribbon(line, half, y, mat) {
    const pos = [], uv = [], idx = []; let s = 0;
    line.forEach((p, i) => {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      if (i) s += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]);
      const nx = -dz / l * half, nz = dx / l * half;
      pos.push(p[0] - nx, y, p[1] - nz, p[0] + nx, y, p[1] + nz); uv.push(0, s / 6, 1, s / 6);
      if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    mat.side = THREE.DoubleSide;
    return add(geo, mat, 0, 0, 0, false);
  }
  function flowTexture(rand) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256;
    const x = c.getContext('2d'); x.fillStyle = '#7fbcc6'; x.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 34; i++) { x.strokeStyle = `rgba(255,255,255,${0.2 + 0.3 * rand()})`; x.lineWidth = 1 + rand() * 2; const a = 4 + rand() * 56, b = rand() * 230; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 5, b + 12, a, b + 26); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function tag(text, x, y, z, far = 34) {
    const el = document.createElement('div'); el.className = 'tag sign'; el.textContent = text; el.style.display = 'none'; labelsEl.appendChild(el);
    const t = { el, p: new THREE.Vector3(MK.x + x, y, MK.z + z), far }; tags.push(t); return t;
  }

  function build() {
    let s = 23; const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    g = new THREE.Group(); g.position.set(MK.x, 0, MK.z); scene.add(g);
    const leaf = LEAF[season] ?? LEAF.summer, rock = makeMat('#8f938c'), moss = makeMat('#6f8a55'), wood = makeMat('#8a6240');
    const ground = add(new THREE.PlaneGeometry(300, 300), makeMat({ spring: '#8aa867', summer: '#6f9155', autumn: '#a08f58', winter: '#a3a48f' }[season] ?? '#6f9155'), 0, 0, 0, false); ground.rotation.x = -Math.PI / 2;
    ribbon([...TRAIL, TRAIL[0]], 1.25, 0.03, makeMat('#c9b186'));
    const flow = flowTexture(rand);
    ribbon(STREAM, STREAM_HALF + 0.45, 0.045, makeMat('#94917f'));
    water = ribbon(STREAM, STREAM_HALF, 0.07, new THREE.MeshStandardMaterial({ map: flow, roughness: 0.25 }));
    // 샘: 돌로 둘러싼 맑은 웅덩이
    const pool = add(new THREE.CircleGeometry(2.3, 24), new THREE.MeshStandardMaterial({ color: '#9fd8dc', roughness: 0.15 }), SPRING.x, 0.09, SPRING.z, false); pool.rotation.x = -Math.PI / 2;
    // 촛대바위
    [[1.7, 1.9, 2.6, 0], [1.3, 1.6, 2.6, 2.4], [1.15, 1.25, 2.4, 4.8], [0.7, 1.1, 1.8, 7]].forEach(([a, b, h, y], i) => { add(new THREE.CylinderGeometry(a, b, h, 7), rock, CANDLE.x + (i % 2) * 0.2, y + h / 2, CANDLE.z).rotation.y = i * 0.7; });
    // 암석폭포: 물길 옆 바위에서 물이 떨어져 합쳐진다
    const sp = pointAt(STREAM, nearestOn(STREAM, FALLS.x, FALLS.z).s), dir = Math.atan2(sp.x - FALLS.x, sp.z - FALLS.z), fx = Math.sin(dir), fz = Math.cos(dir);
    [[2.3, 0, 0, 1.6], [1.7, -0.3, 0.9, 3.1], [1.5, 0.2, -1, 2.7]].forEach(([r, f, w, y]) => { const m = add(new THREE.DodecahedronGeometry(r, 0), rock, FALLS.x + fx * f + fz * w, y, FALLS.z + fz * f - fx * w); m.scale.y = 1.15; });
    falls = new THREE.MeshStandardMaterial({ map: flow.clone(), roughness: 0.2, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    const sheet = add(new THREE.PlaneGeometry(1.5, 4), falls, FALLS.x + fx * 2.35, 1.9, FALLS.z + fz * 2.35, false); sheet.rotation.set(-0.16, dir, 0, 'YXZ');
    // 다리
    const br = new THREE.Group(); br.position.set(BRIDGE.x, 0, BRIDGE.z); br.rotation.y = BRIDGE.yaw; g.add(br);
    const plank = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; br.add(m); };
    for (let i = -4; i <= 4; i++) plank(3, 0.12, 0.62, 0, 0.1, i * 0.68);
    for (const x of [-1.5, 1.5]) { plank(0.1, 0.1, 6.2, x, 0.85, 0); for (const z of [-3, 0, 3]) plank(0.14, 0.9, 0.14, x, 0.45, z); }
    // 숲
    const cone = new THREE.ConeGeometry(1, 1, 7), pines = TREES.filter((t) => t.pine), rounds = TREES.filter((t) => !t.pine);
    many(new THREE.CylinderGeometry(0.7, 1, 1, 6), makeMat('#6b4f38'), TREES.map((t) => ({ x: t.x, y: 1.1 * t.k, z: t.z, s: [0.26 * t.k, 2.2 * t.k, 0.26 * t.k] })));
    many(cone, makeMat(leaf[0]), pines.flatMap((t) => [[1.75, 2.4, 2.6], [1.35, 2.1, 3.9], [0.9, 1.8, 5.1]].map(([r, h, y]) => ({ x: t.x, y: y * t.k, z: t.z, s: [r * t.k, h * t.k, r * t.k], r: t.x }))));
    [1, 2].forEach((c) => many(new THREE.IcosahedronGeometry(1, 1), makeMat(leaf[c]), rounds.filter((_, i) => i % 2 === c - 1).map((t) => ({ x: t.x, y: 3.5 * t.k, z: t.z, s: [1.8 * t.k, 1.9 * t.k, 1.8 * t.k], r: t.z }))));
    // 둘러선 산
    many(cone.clone(), makeMat(leaf[2]), Array.from({ length: 26 }, (_, i) => { const a = i / 26 * Math.PI * 2, d = 100 + rand() * 16, h = 34 + rand() * 26; return { x: Math.cos(a) * d, y: h / 2 - 1, z: Math.sin(a) * d, s: [28, h, 28], r: a }; }), false);
    // 물가 돌과 이끼 낀 돌, 고사리
    const stones = [], ferns = [];
    for (let i = 0; i < 90; i++) { const p = pointAt(STREAM, rand() * 84), side = rand() < 0.5 ? -1 : 1, d = STREAM_HALF + rand() * 0.9, k = 0.25 + rand() * 0.5; stones.push({ x: p.x + Math.cos(p.yaw) * d * side, y: k * 0.3, z: p.z - Math.sin(p.yaw) * d * side, s: [k, k * 0.7, k], r: rand() * 3 }); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; if (Math.abs(a - 0.6) > 0.5) stones.push({ x: SPRING.x + Math.cos(a) * 2.5, y: 0.2, z: SPRING.z + Math.sin(a) * 2.5, s: [0.6, 0.5, 0.6], r: a }); }
    const dry = stones.filter((o) => Math.hypot(o.x - BRIDGE.x, o.z - BRIDGE.z) > 4);
    many(new THREE.DodecahedronGeometry(1, 0), rock, dry.filter((_, i) => i % 3)); many(new THREE.DodecahedronGeometry(1, 0), moss, dry.filter((_, i) => i % 3 === 0));
    for (let i = 0; i < 160; i++) { const t = TRAIL[Math.floor(rand() * TRAIL.length)], a = rand() * 6.28, d = 2 + rand() * 3, x = t[0] + Math.cos(a) * d, z = t[1] + Math.sin(a) * d; if (nearestOn(TRAIL, x, z).d > 1.7 && nearestOn(STREAM, x, z).d > 2.6) ferns.push({ x, y: 0.22, z, s: [0.32, 0.5, 0.32], r: a }); }
    many(new THREE.ConeGeometry(1, 1, 5), moss, ferns, false);
    // 입구 간판
    const sign = makeSign('미약골 · 홍천강의 시작', { w: 5.4, h: 1.1, bg: '#4a6b52' }); sign.position.set(SIGN.x, 2.3, SIGN.z); sign.rotation.y = Math.PI / 2 + 0.1; g.add(sign);
    add(new THREE.CylinderGeometry(0.12, 0.14, 2.2, 6), wood, SIGN.x - 0.15, 1, SIGN.z);
    tag('💧 홍천강이 시작되는 샘', SPRING.x, 1.6, SPRING.z); tag('촛대바위', CANDLE.x, 9.6, CANDLE.z); tag('암석폭포', FALLS.x, 5.6, FALLS.z, 24);
    // 이야기 자리(빛나는 고리)와 자연 조각
    rings = STOPS.map((o) => { const m = add(new THREE.RingGeometry(1, 1.35, 32), new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.7, depthWrite: false }), o.x, 0.12, o.z, false); m.rotation.x = -Math.PI / 2; return m; });
    gems = ITEMS.map((o) => add(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: '#ffe98a' }), o.x, 0.9, o.z, false));
    // 나뭇잎 배
    boat = new THREE.Group(); boat.visible = false; g.add(boat);
    const hull = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), makeMat('#8fbf3f', { side: THREE.DoubleSide })); hull.scale.set(0.55, 0.35, 1.25); hull.position.y = 0.26; hull.castShadow = true;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.6, 5), wood); stem.position.set(0, 0.35, -0.95); stem.rotation.x = -0.9;
    boat.add(hull, stem); boat.userData.tag = tag('🍃 내 나뭇잎 배', 0, 1.2, 0, 60);
  }

  function loadVoices() {
    if (voices) return;
    voices = STOPS.map(() => undefined);
    STOPS.forEach(async (_, i) => {
      try {
        const r = await fetch(`./assets/voice/miyakgol/${i + 1}.mp3`); if (!r.ok) throw 0;
        voices[i] = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await r.arrayBuffer());
      } catch { voices[i] = null; }                   // 목소리를 못 불러오면 글만 보여 준다
    });
  }
  // 이야기를 하나씩 읽는다. 앞 목소리가 끝나야 다음 글이 나오고, 소리가 끊겼다 돌아오면 멈춘 데부터 잇는다
  function narrate(dt) {
    if (!talk) { if (!queue.length) return; talk = { i: queue.shift(), t: 0, wait: 0, music: null }; say(talk.i); }
    const buf = talk.wait < 5 ? voices[talk.i] : null, music = getMusic();
    if (buf === undefined) { talk.wait += dt; return; }
    if (buf && music && talk.music !== music) { talk.music = music; talk.stop = music.speak?.(buf, talk.t); }
    if (music || isMuted()) talk.t += dt;
    if (talk.t > (buf?.duration ?? 8)) talk = null;
  }
  function hush() { talk?.stop?.(); talk = null; queue = []; }

  function say(i) {
    const p = panel.querySelector('p');
    panel.querySelector('small').textContent = `미약골 이야기 ${i + 1}/${STOPS.length}`;
    p.textContent = STOPS[i].text; p.classList.toggle('geo', !!STOPS[i].geo);
    panel.classList.remove('hidden', 'on'); void panel.offsetWidth; panel.classList.add('on');      // 천천히 다시 나타나게
  }
  function finish() {
    const first = onFinish(), items = [...walk.have].sort();
    card.querySelector('.nine-gain').innerHTML = first ? `홍천 9경 첫 도장을 받았어요 · <b>+${MK_REWARD}P</b>` : '다시 걸어 주셔서 반가워요. 샘은 오늘도 흐르고 있어요.';
    card.querySelector('.nine-items').textContent = `자연 조각 ${items.length}/${ITEMS.length}` + (items.length ? ' · ' + items.map((i) => `${ITEMS[i].emoji} ${ITEMS[i].name}`).join(', ') : '');
    card.classList.remove('hidden'); card.querySelector('.primary').focus({ preventScroll: true });
  }

  function hide() {
    if (!g) return;
    hush(); scene.remove(g); g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); disposeModel(g);
    tags.forEach((t) => t.el.remove()); tags = [];
    g = walk = water = falls = boat = null; rings = []; gems = [];
    panel.classList.add('hidden'); closeCard();
  }
  function restart() { hush(); walk = createWalk(getRecord().items); gems.forEach((m, i) => { m.visible = !walk.have.has(i); }); panel.classList.add('hidden'); }
  return {
    hide,
    show() { hide(); time = 0; loadVoices(); build(); restart(); },
    get walk() { return walk; },
    get cardOpen() { return !card.classList.contains('hidden'); },
    // 다리 위에서는 널빤지 높이만큼 올라선다
    lift: (x, z) => 0.16 * Math.min(1, Math.max(0, (3.6 - Math.hypot(x - MK.x - BRIDGE.x, z - MK.z - BRIDGE.z)) / 0.5)),
    update(dt) {
      if (!g) return;
      time += dt;
      water.material.map.offset.y -= dt * 0.16; falls.map.offset.y += dt * 0.9;
      for (const e of walk.update(dt)) {
        if (e.type === 'story') queue.push(e.i);
        else if (e.type === 'item') { const o = ITEMS[e.i]; gems[e.i].visible = false; onItem(e.i); toast(`${o.emoji} 자연 조각을 담았어요 · <b>${o.name}</b> (${walk.have.size}/${ITEMS.length})`, 2600); }
        else finish();
      }
      narrate(dt);
      rings.forEach((m, i) => { m.visible = !walk.read.has(i); m.material.opacity = 0.5 + 0.3 * Math.sin(time * 2); });
      gems.forEach((m, i) => { m.rotation.y = time * 1.2; m.position.y = 0.9 + 0.12 * Math.sin(time * 2 + i); });
      boat.visible = walk.boat !== null;
      if (boat.visible) {
        const b = pointAt(STREAM, walk.boat); boat.position.set(b.x, 0.06 + 0.03 * Math.sin(time * 3), b.z);
        boat.rotation.set(0, b.yaw + 0.12 * Math.sin(time * 1.3), 0.06 * Math.sin(time * 2)); boat.userData.tag.p.set(MK.x + b.x, 1.2, MK.z + b.z);
      }
    },
    updateLabels(camera, on, p) {
      for (const t of tags) {
        v.copy(t.p).project(camera);
        const vis = on && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && t.p.distanceTo(p) < t.far && (t !== boat?.userData.tag || boat.visible);
        t.el.style.display = vis ? '' : 'none';
        if (vis) t.el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
      }
    },
  };
}
