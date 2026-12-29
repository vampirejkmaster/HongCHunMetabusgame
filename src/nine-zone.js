// 🍃 홍천 9경 산책의 공통 화면: 이야기 글, 도장 카드, 빛나는 고리와 자연 조각. 갈 때 그리고(show) 떠나면 지운다(hide)
// 구역마다 다른 땅과 볼거리는 zone.build 가 그린다 (miyakgol.js, yongso.js, saldun.js, garyeong.js, sutasa.js, sambong.js, garisan.js, geumhak.js, palbong.js)
import * as THREE from 'three';
import { disposeModel, instanced } from './gfx.js';
import { NINE_REWARD, canGaze } from './nine-walk.js';

// zone: { name, at 가운데 자리, stops, items, createWalk, liftAt(x, z) 걷는 높이, again 다시 완주했을 때의 글, short 명소만 보기 { tells 그때 나오는 이야기 수, time 걸리는 시간 }, photo 실제 사진이 있으면 { src, name, credit 출처, on(walk) 보이는 때 }, build(kit) → 매 프레임 부를 함수(dt, time, walk) }
// getRecord() → { done, items } · onItem(i) · onFinish() → 처음 완주면 true · onHome() · onBook(): 수첩을 연다 · onHold(켬): 바라보기 버튼으로 멈추거나 다시 걸을 때 · finaleReady(): 아홉 곳을 다 걷고 완주 장면을 아직 안 봤는지 · onFinale(): 완주 장면을 튼다
export function createNineZone({ zone, scene, season, toast, getRecord, onItem, onFinish, onHome, onBook, onHold, finaleReady, onFinale }) {
  const { name, at, stops, items } = zone;
  const panel = document.createElement('div'); panel.className = 'nine-story hidden'; panel.setAttribute('role', 'status');
  panel.innerHTML = '<small></small><p></p>';
  const card = document.createElement('div'); card.className = 'nine-card hidden'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-label', `${name} 산책을 마쳤어요`);
  card.innerHTML = `<div class="nine-box"><div class="nine-stamp" aria-hidden="true">홍천 9경<b>${name}</b></div><h2>${name} 산책을 마쳤어요</h2><p class="nine-gain"></p><p class="nine-items"></p>`
    + '<button type="button" class="nine-end hidden" data-go="finale">✨ 완주 장면 보기</button><div class="catch-btns"><button type="button" class="primary" data-go="stay"></button><button type="button" data-go="book">📖 수첩에서 다음 곳</button><button type="button" data-go="home">마을로 돌아가기</button></div><small>실제로 가실 때는 홍천군 안내를 먼저 확인해 주세요.</small></div>';
  const lids = document.createElement('div'); lids.className = 'nine-lids hidden'; lids.setAttribute('aria-hidden', 'true');      // 눈꺼풀: zone.shut 이 있는 곳에서 눈을 감고 뜬다
  const veil = document.createElement('div'); veil.className = 'nine-veil hidden'; veil.setAttribute('aria-hidden', 'true');      // 명소만 보기에서 길을 건너뛸 때 덮는 안개
  const gaze = document.createElement('button'); gaze.type = 'button'; gaze.className = 'nine-gaze hidden';
  gaze.addEventListener('click', () => walk.hold(!walk.held));
  document.body.append(panel, gaze, lids, veil, card);
  new ResizeObserver(() => document.body.style.setProperty('--story-h', `${panel.offsetHeight}px`)).observe(panel);      // 알림이 위로 옮긴 이야기 글 바로 아래에 오게
  // 클립에 꽂힌 실제 사진. 누르면 걷기를 멈추고 크게, 다시 누르거나 다시 걸으면 작게
  const photo = zone.photo && document.createElement('button'); let big = false;
  if (photo) {
    photo.type = 'button'; photo.className = 'nine-photo';
    photo.innerHTML = `<svg viewBox="0 0 20 48" aria-hidden="true"><path d="M5 14v22a5 5 0 0 0 10 0V9a3.5 3.5 0 0 0-7 0v24a1.6 1.6 0 0 0 3.2 0V14"/></svg><img alt="${zone.photo.name} 실제 사진"><span>${zone.photo.name}<small>${zone.photo.credit}</small></span>`;
    photo.addEventListener('click', () => { big = !big; walk.hold(big); });
    document.body.append(photo);
  }
  function showPhoto() {
    if (!photo) return; const img = photo.querySelector('img');
    if (!walk.held) big = false;
    photo.classList.toggle('on', img.naturalWidth > 0 && zone.photo.on(walk)); photo.classList.toggle('big', big); photo.setAttribute('aria-expanded', big);      // 못 받았으면 나오지 않는다
  }
  const closeCard = () => card.classList.add('hidden');
  card.querySelector('[data-go="stay"]').addEventListener('click', () => { closeCard(); short = false; restart(); });
  card.querySelector('[data-go="home"]').addEventListener('click', () => { closeCard(); onHome(); });
  card.querySelector('[data-go="book"]').addEventListener('click', () => onBook());      // 수첩을 그냥 닫으면 이 카드로 돌아온다

  const endBtn = card.querySelector('[data-go="finale"]');
  endBtn.addEventListener('click', () => { endBtn.classList.add('hidden'); onFinale(); });

  let g = null, walk = null, animate = null, rings = [], gems = [], time = 0, held = false, short = false;

  const add = (geo, mat, x, y, z, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; g.add(m); return m; };
  const many = (geo, mat, list, shadow) => { g.add(instanced(geo, mat, list, shadow)); };
  // 선을 따라 깐 띠 (길·물). half, y 는 숫자 또는 점 [x, z] 마다 다른 값을 주는 함수
  function ribbon(line, half, y, mat) {
    const pos = [], uv = [], idx = [], hw = typeof half === 'function' ? half : () => half, hy = typeof y === 'function' ? y : () => y; let s = 0;
    line.forEach((p, i) => {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      if (i) s += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]);
      const w = hw(p), h = hy(p), nx = -dz / l * w, nz = dx / l * w;
      pos.push(p[0] - nx, h, p[1] - nz, p[0] + nx, h, p[1] + nz); uv.push(0, s / 6, 1, s / 6);
      if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    mat.side = THREE.DoubleSide;
    return add(geo, mat, 0, 0, 0, false);
  }
  function flowTexture(rand, color = '#7fbcc6') {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256;
    const x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 34; i++) { x.strokeStyle = `rgba(255,255,255,${0.2 + 0.3 * rand()})`; x.lineWidth = 1 + rand() * 2; const a = 4 + rand() * 56, b = rand() * 230; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 5, b + 12, a, b + 26); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  function build() {
    let s = 23; const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    g = new THREE.Group(); g.position.set(at.x, 0, at.z); scene.add(g);
    animate = zone.build({ g, season, rand, add, many, ribbon, flowTexture });
    // 이야기 자리(빛나는 고리)와 자연 조각
    rings = stops.map((o) => { const m = add(new THREE.RingGeometry(1, 1.35, 32), new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.7, depthWrite: false }), o.x, zone.liftAt(o.x, o.z) + 0.12, o.z, false); m.rotation.x = -Math.PI / 2; return m; });
    gems = items.map((o) => { const m = add(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: '#ffe98a' }), o.x, 0, o.z, false); m.userData.y = zone.liftAt(o.x, o.z) + 0.9; return m; });
  }
  function say(i) {
    const p = panel.querySelector('p');
    panel.querySelector('small').textContent = `${name} 이야기 ${short ? `${walk.read.size}/${zone.short.tells}` : `${i + 1}/${stops.length}`}`;
    p.textContent = stops[i].text; p.classList.toggle('geo', !!stops[i].geo);
    panel.classList.remove('hidden', 'on'); void panel.offsetWidth; panel.classList.add('on');      // 천천히 다시 나타나게
  }
  function finish() {
    const first = onFinish(), got = [...walk.have].sort();
    card.querySelector('.nine-gain').innerHTML = first ? `홍천 9경 ${name} 도장을 받았어요 · <b>+${NINE_REWARD}P</b>` : zone.again;
    card.querySelector('.nine-items').textContent = `자연 조각 ${got.length}/${items.length}` + (got.length ? ' · ' + got.map((i) => `${items[i].emoji} ${items[i].name}`).join(', ') : '');
    card.querySelector('.primary').textContent = short ? '천천히 한 바퀴 걷기' : '한 바퀴 더 걷기';
    const ready = finaleReady(); endBtn.classList.toggle('hidden', !ready);
    card.classList.remove('hidden'); (ready ? endBtn : card.querySelector('.primary')).focus({ preventScroll: true });
  }
  function hide() {
    if (!g) return;
    scene.remove(g); disposeModel(g);
    g = walk = animate = null; rings = []; gems = [];
    for (const el of [panel, lids, veil, gaze]) el.classList.add('hidden'); photo?.classList.remove('on', 'big'); closeCard();
  }
  function showGaze(shut) {
    if (walk.held !== held) { held = walk.held; onHold(held); }
    gaze.classList.toggle('hidden', !canGaze(walk, zone.shot?.(walk), shut));
    gaze.classList.toggle('on', held); gaze.textContent = held ? '🚶 다시 걷기' : '👀 가만히 바라보기';
  }
  function restart() { held = false; walk = zone.createWalk(getRecord().items, short); gems.forEach((m, i) => { m.visible = !walk.have.has(i); }); panel.classList.add('hidden'); }
  return {
    hide, closeCard,
    show(only = false) { hide(); short = only; time = 0;      // only: 명소만 보기
      if (photo) photo.querySelector('img').src = zone.photo.src;      // 갈 때 미리 받아 둔다
      build(); restart(); },
    get walk() { return walk; },
    update(dt) {
      if (!g) return;
      time += dt;
      for (const e of walk.update(dt)) {
        if (e.type === 'story') say(e.i);
        else if (e.type === 'item') { const o = items[e.i]; gems[e.i].visible = false; onItem(e.i); toast(`${o.emoji} 자연 조각을 담았어요 · <b>${o.name}</b> (${walk.have.size}/${items.length})`, 2600); }
        else if (e.type === 'cut') panel.classList.add('hidden');
        else finish();
      }
      rings.forEach((m, i) => { m.visible = !walk.read.has(i); m.material.opacity = 0.5 + 0.3 * Math.sin(time * 2); });
      gems.forEach((m, i) => { m.rotation.y = time * 1.2; m.position.y = m.userData.y + 0.12 * Math.sin(time * 2 + i); });
      const shut = zone.shut?.(walk) ?? 0; lids.classList.toggle('hidden', !shut); if (shut) lids.style.setProperty('--shut', shut);
      veil.classList.toggle('hidden', !walk.veil); veil.style.opacity = walk.veil; if (walk.veil) veil.style.background = zone.mood.sky;      // 팔봉산은 새벽에서 아침으로 하늘빛이 바뀐다
      showGaze(shut); showPhoto();
      animate(dt, time, walk);
    },
  };
}
