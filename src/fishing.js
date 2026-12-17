// 🎣 낚시 진행: 낚시터 고르기, 매점, 캐스팅·릴링 버튼, 파장, 잡은 화면과 기록 이미지.
import * as THREE from 'three';
import { createRiver, createIce } from './fishing-places.js';
import { SHOPS, METHODS, FISH, ZONES, GOLDEN_POINTS, createAngler, createCast, rollCatch, gradeOfSize, isFestival } from './fishing-rules.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const buzz = (p) => navigator.vibrate?.(p);   // 진동은 안드로이드 등에서만. 화면 흔들림이 함께 알려 줘요

export function createFishing({ scene, camera, renderer, player, farm, wallet, toast, setSheet, onChange, getSeason, goTo, getArea }) {
  const river = createRiver(scene), ice = createIce(scene);
  const angler = createAngler({ wallet });
  let zone = 'middle', cast = null, method = null, holding = false, shown = null;
  const castAt = new THREE.Vector3();
  const place = () => (getArea() === 'ice' ? ice : getArea() === 'river' ? river : null);

  // ---------- 화면: 오른쪽 아래 버튼, HIT 표시 ----------
  const panel = el('div', 'fish-ui hidden');
  const tackle = el('button', 'fish-tackle'); tackle.type = 'button';
  const btn = el('button', 'fish-btn', '🎣'); btn.type = 'button';
  const bar = el('div', 'fish-bar hidden'); bar.innerHTML = '<span>줄 장력</span><i><b></b></i><span>남은 거리</span><i><b></b></i>';
  const [tensionBar, distBar] = bar.querySelectorAll('b');
  const hit = el('div', 'fish-hit hidden', '❗ HIT');
  hit.setAttribute('role', 'alert');
  panel.append(bar, tackle, btn);
  document.body.append(panel, hit);

  // ---------- 낚싯대·낚싯줄·파장 ----------
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.035, 1.8, 6), new THREE.MeshStandardMaterial({ color: '#6b4a2e' }));
  rod.position.set(0.45, 1.25, 0.75); rod.rotation.x = 1.0; rod.visible = false;
  player.root.add(rod);
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#ffffff' }));
  line.frustumCulled = false; line.visible = false;
  scene.add(line);
  const rings = [0, 1, 2].map(() => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }));
    r.rotation.x = -Math.PI / 2; r.visible = false; scene.add(r); return r;
  });
  const held = new THREE.Group();   // 잡아 든 물고기
  player.root.add(held);
  const COLOR = { goldtrout: '#f2c230', mandarin: '#b59a45', catfish: '#4a4438', trout: '#9aa7b0' };
  function fishModel(id, cm) {
    const m = new THREE.MeshStandardMaterial({ color: COLOR[id] ?? '#8fa37a', flatShading: true, metalness: id === 'goldtrout' ? 0.5 : 0.1, roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), m); body.scale.set(1, 0.36, 0.2);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.26, 4), m); tail.position.x = -0.56; tail.rotation.z = -Math.PI / 2; tail.scale.z = 0.3;
    const g = new THREE.Group(); g.add(body, tail); g.scale.setScalar(0.4 + cm / 60);
    return g;
  }

  // ---------- 캐스팅 ----------
  function stop() {
    cast = null; holding = false;
    line.visible = false; rings.forEach((r) => { r.visible = false; });
    bar.classList.add('hidden'); hit.classList.add('hidden'); btn.classList.remove('shake');
  }
  function closeCatch() { shown = null; card.classList.add('hidden'); held.clear(); rod.visible = false; }
  function reset() { stop(); closeCatch(); }
  function chosen() {
    const list = angler.usable(zone);
    if (!list.includes(method)) method = list[0] ?? null;
    return method;
  }
  // at: 던질 곳(강가에서 물을 누른 자리). 없으면 눈앞으로
  function startCast(at) {
    const pl = place(), p = player.root.position;
    if (!pl || cast || shown) return;
    if (!chosen()) { toast('🏪 매점에서 <b>낚싯대와 미끼</b>를 먼저 사 주세요', 2600); return; }
    if (pl === ice) {
      const h = ice.holeNear(p);
      if (!h) { toast('🕳️ 빈 얼음구멍 옆으로 가 주세요', 1800); return; }
      castAt.set(h.x, 0.05, h.z);
    } else {
      if (!river.atBank(p)) { toast('🚫 강가로 가야 캐스팅할 수 있어요', 1800); return; }
      const d = at ? new THREE.Vector3(at.x - p.x, 0, at.z - p.z).clampLength(4, 12) : new THREE.Vector3(0, 0, -8);
      castAt.set(p.x + d.x, 0.05, Math.min(p.z + d.z, river.root.position.z - 1));
    }
    player.root.rotation.y = Math.atan2(castAt.x - p.x, castAt.z - p.z);
    cast = createCast(rollCatch(zone, method), { waitSec: angler.waitSec(zone) });
    player.bow(0.4);
    rod.visible = line.visible = true;
  }
  function press() {
    if (shown) return;
    if (!cast) { startCast(); return; }
    if (cast.phase === 'wait') { stop(); rod.visible = false; toast('줄을 걷었어요', 1000); return; }
    if (cast.hook()) { hit.classList.add('hidden'); if (METHODS[method].use === 'bite') { angler.spend(method); onChange(); } }
    holding = true;
  }
  const release = () => { holding = false; };
  btn.addEventListener('pointerdown', (e) => { btn.setPointerCapture(e.pointerId); press(); });
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  addEventListener('keydown', (e) => { if (e.code === 'Space' && place() && e.target.tagName !== 'INPUT') { e.preventDefault(); if (!e.repeat) press(); } });
  addEventListener('keyup', (e) => { if (e.code === 'Space') release(); });
  addEventListener('blur', release);
  tackle.addEventListener('click', () => {
    tackle.blur();
    if (cast) return;
    const list = angler.usable(zone);
    if (!list.length) { openShop(); return; }
    method = list[(list.indexOf(chosen()) + 1) % list.length];
  });

  // ---------- 매점 ----------
  const shopBody = document.getElementById('fishshop-body');
  function renderShop() {
    shopBody.replaceChildren(...SHOPS[zone === 'ice' ? 'ice' : 'river'].map((it) => {
      const row = el('div', 'trow');
      const have = it.once && angler.count(it.id);
      const info = el('div');
      info.append(el('b', '', `${it.name}${it.n > 1 ? ` ${it.n}개` : ''}`),
        el('small', '', `${it.price}P · ${it.buffSec ? `${it.buffSec}초 동안 입질이 빨라져요` : it.desc ?? `가진 것 ${angler.count(it.id)}개`}`));
      const btns = el('div', 'btns'), b = el('button', '', have ? '보유' : '사기'); b.type = 'button'; b.disabled = !!have;
      b.onclick = () => { toast(angler.buy(it.id).msg, 1800); onChange(); renderShop(); };
      btns.append(b); row.append(el('span', 'emoji', it.emoji), info, btns);
      return row;
    }));
  }
  const openShop = () => setSheet('fishshop');

  // ---------- 낚시터 고르기 ----------
  const chooser = document.getElementById('fishgo-body');
  let picking = 'root';
  function renderChooser() {
    const fest = isFestival(getSeason(), location.search);
    const button = (text, fn) => { const b = el('button', 'primary', text); b.type = 'button'; b.onclick = fn; return b; };
    if (fest && picking === 'root') {
      chooser.replaceChildren(el('p', 'hint', '❄️ 지금은 꽁꽁축제 기간이라 꽁꽁낚시터가 열렸어요'),
        button('🏞️ 홍천강', () => { picking = 'river'; renderChooser(); }), button('🧊 꽁꽁축제 가기', () => enter('ice')));
    } else {
      chooser.replaceChildren(el('p', 'hint', '홍천강 어디에서 낚시할까요?'),
        ...['upper', 'middle', 'lower'].map((z) => button(ZONES[z].name, () => enter(z))));
    }
  }
  function openChooser() { picking = 'root'; renderChooser(); setSheet('fishgo'); }
  function enter(z) {
    reset(); zone = z;
    if (z !== 'ice') river.setZone(z);
    goTo(z === 'ice' ? 'ice' : 'river', (z === 'ice' ? ice : river).spawn, ZONES[z].name);
    toast(z === 'ice' ? '🧊 얼음구멍 옆에서 🎣 를 눌러요. 매점은 남쪽 빨간 천막이에요'
      : '🎣 매점에서 장비를 사고, 강가에서 강물을 눌러 캐스팅해요', 4200);
  }

  // ---------- 잡은 화면 ----------
  const card = el('div', 'fish-catch hidden');
  card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', '잡은 물고기');
  const title = el('b'), sub = el('p', 'hint');
  const rec = el('button', 'primary', '📸 어종 기록하기'); rec.type = 'button';
  const ok = el('button', 'primary plain', '확인'); ok.type = 'button';
  card.append(title, sub, rec, ok);
  document.body.append(card);
  ok.addEventListener('click', closeCatch);
  rec.addEventListener('click', () => {
    renderer.render(scene, camera);                       // 지금 모습을 바로 그려서 그대로 담는다
    const src = renderer.domElement, c = el('canvas');
    c.width = 900; c.height = 1100;
    const g = c.getContext('2d'), side = Math.min(src.width, src.height);
    g.fillStyle = '#f3eee3'; g.fillRect(0, 0, 900, 1100);
    g.drawImage(src, (src.width - side) / 2, (src.height - side) / 2, side, side, 30, 30, 840, 840);
    g.fillStyle = '#3b3a33'; g.textAlign = 'center';
    g.font = 'bold 60px sans-serif'; g.fillText(`${FISH[shown.id].name} ${shown.cm}cm`, 450, 960);
    g.font = '32px sans-serif'; g.fillText(`${ZONES[shown.zone].name} · ${new Date().toLocaleDateString('ko-KR')}`, 450, 1020);
    g.font = '26px sans-serif'; g.fillText('홍천 한 달 살이', 450, 1065);
    const a = el('a'); a.download = `홍천낚시_${FISH[shown.id].name}_${shown.cm}cm.png`; a.href = c.toDataURL('image/png'); a.click();
    toast('🖼️ 기록 이미지를 저장했어요', 2000);
  });
  function landed() {
    const fish = cast.fish, best = angler.land(fish);
    farm.addItem(fish.id, gradeOfSize(fish.id, fish.cm), 1);
    stop(); onChange(); buzz([80, 40, 80]);
    shown = { ...fish, zone };
    const model = fishModel(fish.id, fish.cm);
    model.position.set(0, 0.85, 0.7);
    held.add(model);
    const gold = fish.id === 'goldtrout';
    title.textContent = `${gold ? '🏆' : '🎉'} ${FISH[fish.id].name} ${fish.cm}cm`;
    sub.textContent = (gold ? `아주 귀한 물고기예요! +${GOLDEN_POINTS}P · ` : '') + (best ? '새 최고 기록이에요!' : `내 최고 기록 ${angler.records[fish.id]}cm`) + ' · 창고에 넣었어요';
    rec.classList.toggle('hidden', !best);
    card.classList.remove('hidden');
    ok.focus();
    goTo.pose();
  }

  // ---------- 매 프레임 ----------
  let t = 0, nextBuzz = 0;
  const tip = new THREE.Vector3(), lure = new THREE.Vector3();
  function update(dt, active) {
    const pl = active ? place() : null;
    panel.classList.toggle('hidden', !pl || !!shown);
    if (!pl) { if (cast || shown || rod.visible) reset(); return; }
    if (pl === ice) ice.update(dt);
    t += dt;
    const m = chosen();
    const label = m ? `${METHODS[m].name} ×${angler.count(METHODS[m].bait)}` : '🏪 장비 사기';
    if (tackle.textContent !== label) tackle.textContent = label;
    const face = !cast ? '🎣' : cast.phase === 'wait' ? '↩️ 걷기' : cast.phase === 'bite' ? '❗ 챔질' : '🌀 릴링';
    if (btn.textContent !== face) {
      btn.textContent = face;
      btn.setAttribute('aria-label', !cast ? '캐스팅' : cast.phase === 'reel' ? '릴링 (누르고 있기)' : face);
    }
    if (!cast) return;
    const before = cast.phase, ph = cast.update(dt, holding);
    if (ph === 'bite' && before === 'wait') { hit.classList.remove('hidden'); btn.classList.add('shake'); buzz([120, 60, 120]); }
    if (ph === 'caught') { landed(); return; }
    if (ph === 'missed' || ph === 'lost') {
      const use = METHODS[method].use;
      if ((use === 'lose' && ph === 'lost') || (use === 'bite' && ph === 'missed')) angler.spend(method);
      toast(ph === 'missed' ? '💨 챔질이 늦었어요' : '💥 놓쳤어요! 장력이 높으면 잠깐 손을 떼세요', 2400);
      stop(); rod.visible = false; onChange(); return;
    }
    const s = cast.strength, reeling = ph === 'reel';
    bar.classList.toggle('hidden', !reeling);
    if (reeling) {
      tensionBar.style.width = `${Math.min(100, cast.tension * 100)}%`; tensionBar.classList.toggle('danger', cast.tension > 0.75);
      distBar.style.width = `${Math.max(0, Math.min(100, cast.dist * 100))}%`;
      btn.classList.toggle('shake', cast.surge > 0.3);
      if (t > nextBuzz && cast.surge > 0.3) { buzz(Math.round(30 + s * 90)); nextBuzz = t + 0.5; }
    }
    // 물고기가 끌려오는 자리 (얼음구멍은 그 자리에서 파장만)
    const p = player.root.position;
    lure.copy(castAt);
    if (reeling && pl === river) {
      const k = Math.min(1, cast.dist);
      lure.x = p.x + (castAt.x - p.x) * k + Math.sin(t * 5) * (0.15 + s * 0.8);
      lure.z = Math.min(p.z + (castAt.z - p.z) * k, river.root.position.z - 0.3);
    }
    player.root.updateMatrixWorld();
    tip.set(0, 0.9, 0); rod.localToWorld(tip);
    line.geometry.setFromPoints([tip, lure]);
    const power = ph === 'wait' ? 0.25 : ph === 'bite' ? 0.7 : 0.45 + s * 1.3;   // 큰 물고기일수록 파장이 크고 진하다
    rings.forEach((r, i) => {
      const k = (t * (0.6 + power) + i / 3) % 1;
      r.visible = true; r.position.set(lure.x, 0.06, lure.z);
      r.scale.setScalar(pl === ice ? Math.min(0.32, 0.1 + k * 0.25 * (1 + s)) : 0.2 + k * (0.6 + power * 1.4));
      r.material.opacity = (1 - k) * Math.min(1, 0.35 + power * 0.5);
    });
  }

  // 낚시터에서 땅·물을 눌렀을 때. 처리했으면 true
  function tap(raycaster, walk) {
    const pl = place(), p = player.root.position;
    if (!pl) return false;
    if (shown) return true;
    const h = raycaster.intersectObjects(pl === ice ? [ice.ground] : [river.water, river.ground])[0];
    if (!h) return true;
    if (pl === river && h.object === river.water) {
      if (river.atBank(p)) startCast(h.point);
      else toast('🚫 강가로 가야 캐스팅할 수 있어요', 1800);
      return true;
    }
    if (cast) { stop(); rod.visible = false; }
    if (pl === ice) {
      const hole = ice.holes.find((o) => Math.hypot(h.point.x - o.x, h.point.z - o.z) < 1);
      if (hole) { if (hole.taken) toast('다른 분이 낚시 중인 구멍이에요', 1500); else walk(hole.x, hole.z + 1); return true; }
    }
    walk(h.point.x, h.point.z);
    return true;
  }

  return {
    angler, river, ice, tap, update, openChooser, openShop, renderShop, stop, reset,
    get busy() { return !!(cast && cast.phase === 'reel') || !!shown; },
    get casting() { return cast; },
    get catching() { return shown; },
    updateLabels(cam, show) { river.updateLabels(cam, show && getArea() === 'river'); ice.updateLabels(cam, show && getArea() === 'ice'); },
  };
}
