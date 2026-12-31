// 🎣 낚시 진행: 던지기 → 입질 기다리기 → 입질(HIT) → 릴링 줄다리기 → 잡기. 규칙은 fishing-rules.js, 어종은 fish-data.js,
// 여기서는 화면(찌·물결·줄·물고기 그림자)과 버튼·진동만 맡는다. 강과 얼음구멍 모두 같은 흐름을 쓴다.
import * as THREE from 'three';
import { SPECIES, METHODS, BAITS, rollCatch, strengthOf, gradeOfSize, GOLD_REWARD, hookChance, biteWindowOf, FIERCE, ROCKY, sizeOf } from './fish-data.js';
import { dragPower, BEEP_GAP } from './reel-sound-rules.js';
import { floatAt, CAST_SIZE } from './underwater-rules.js';
import { GEAR } from './fish-gear.js';
import { CAST_ICON, REEL_ICON } from './reel-icons.js';
import { makeLures, setLureColor } from './lure.js';
import { colorName } from './lure-colors.js';
import { JERK, SNAG, SHALLOW, newDive, startHop, dartOf, sideOf, stepDive, sinking, snagChance } from './lure-rules.js';
import { LURED, luredStage, luredAt } from './sogari-den-rules.js';
import { createCast, castPhase, createFight, stepFight, isSurging, isWarning, vibeMs, stepRun, zoneOf, slackLeft, hitStop, punchAt, kickAt, nodAt, closeIn, isTrembling, DRAG_STOP, lungeAt, turnsSide, DIG } from './fishing-rules.js';

const $ = (id) => document.getElementById(id);

export function createFishing({ scene, getPlayer, rodTip, gear, toast, lair = null, getWhere = () => '', isWater = () => true, reelSound = null, onBite, onCatch, onSnap, onCast, getNight = () => 0, isWading = () => false, getBoost = () => 1, getEasy = () => false, getHold = () => false, getGold = () => false, getRight = () => [1, 0], getBed = () => 1, isStony = () => false }) {
  const chumBtn = $('fish-chum'), pullBtn = $('fish-pull'), jerkBtn = $('fish-jerk');
  const powerBar = $('fish-power'), powerFill = $('fish-power-i'), hud = $('fish-hud'), btn = $('fish-btn'), gauge = $('fish-gauge'), tens = $('fish-tens'), zones = [...gauge.querySelectorAll('.zones span')], distText = $('fish-dist'), headBar = $('fish-head'), headDot = headBar.querySelector('i'), msg = $('fish-msg'), hit = $('fish-hit');
  let fl = null;                    // 던지는 중: { u: 0~1, dur, sx, sy, sz } — 릴에서 줄이 풀려 나가며 날아가요
  let depth = 0;                    // 꽁꽁낚시: 미끼를 내린 깊이 0~100(찌는 물 위에 떠 있다)
  let place = null;                 // { id, kind: 'river'|'ice', aim(x,z) → { ok, x, z, msg } }
  let state = 'idle', charge = null, cast = null, fight = null, roll = null, method = null, color = null, bait = null, tx = 0, tz = 0, t = 0, reeling = false, hunt = null, head = 0, side = 1, beepAt = 0, freeze = 0, jolt = 0, slamT = 0, wasPull = false, wasSurge = false, vibeAt = 0, pressT = 0, burst = 0, lastDist = -1, hitT = 9, lungeT = 9, lungeP = 0, boomT = 9, boomS = 0, close = 0;      // hitT·lungeT·boomT: 히트, 드랙, 고리가 시작된 뒤 흐른 초. close: 화면이 천천히 다가간 정도
  let dive = null, stuck = 0, freed = false, jerkAt = -9, thud = 0, turnT = 0, turnSay = '';      // turnT: 머리를 돌렸다는 글이 남은 시간. 강에서 루어가 가라앉은 상태(lure-rules.js), 돌에 걸려 있는 남은 시간과 그 결과, 바닥에 닿은 울림 0~1
  const still = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; let sway = 0;      // sway: 저킹으로 옆으로 꺾인 정도 -1~1(보이는 것만)
  const hop = () => (state === 'wait' && dive ? dive.hop : 0), aim = () => sideOf(hop()) * (JERK.side[method] ?? 0) * (still ? 0.35 : 1);      // 저킹 도중에 물면 거기서 멈춘다
  const lunge = () => (state === 'fight' ? lungeP * lungeAt(lungeT) : 0), kick = () => (state === 'fight' ? Math.max(kickAt(hitT, fight.s), 0.5 * lunge()) : 0);
  const pop = (x, z, s) => { boomT = 0; boomS = s; boom.position.set(x, water + 0.03, z); };

  // ---- 장면 물건 ----
  const HOLE = 0.36;                // 얼음구멍 안에서만 퍼지는 파장의 반지름
  const water = 0.06, group = new THREE.Group(); group.visible = false; scene.add(group);
  const bobber = new THREE.Group();
  bobber.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: '#e8e4d8' })));
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshStandardMaterial({ color: '#d9453a' })); top.position.y = 0.12; bobber.add(top);
  group.add(bobber);
  const lures = makeLures();
  for (const [id, g] of Object.entries(lures)) { g.visible = false; g.scale.setScalar(CAST_SIZE[id]); group.add(g); }
  const LN = 24;
  const lineGeo = new THREE.BufferGeometry().setFromPoints(Array.from({ length: LN + 1 }, () => new THREE.Vector3()));
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: '#f4f4f4' })); line.frustumCulled = false; group.add(line);
  const rings = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; group.add(m); return m; });
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.5, 14), new THREE.MeshBasicMaterial({ color: '#1f3b4d', transparent: true, opacity: 0.4, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.visible = false; group.add(shadow);
  const boom = new THREE.Mesh(rings[0].geometry, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); boom.rotation.x = -Math.PI / 2; boom.visible = false; scene.add(boom);      // 히트와 캐치 때 한 번 퍼지는 고리. 낚싯줄이 사라진 뒤에도 남게 따로 둔다
  // 물보라: 튀어 올랐다 떨어지는 물방울
  const DROPS = 60, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85 }), DROPS), drop = Array.from({ length: DROPS }, () => ({ x: 0, y: -1, z: 0, vx: 0, vy: 0, vz: 0, r: 0 })), dm = new THREE.Matrix4(), WATER = new THREE.Color('#f2fbff'), GOLD = new THREE.Color('#ffd23f'); let nextDrop = 0;
  drop.forEach((_, i) => drops.setColorAt(i, WATER)); drops.frustumCulled = false; scene.add(drops);
  // gold: 금빛 물방울이 섞이는 정도 0~1
  function splash(x, z, power, gold = 0) {
    for (let n = Math.round(8 + 22 * power); n > 0; n--) { const a = Math.random() * 6.28, v = (0.6 + Math.random() * 1.6) * (0.6 + power); const i = nextDrop++ % DROPS; drops.setColorAt(i, Math.random() < gold ? GOLD : WATER); Object.assign(drop[i], { x, y: water, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (2 + Math.random() * 3) * (0.6 + 0.6 * power), r: 0.03 + Math.random() * 0.05 * (0.6 + Math.min(0.5, power)) }); }
    drops.instanceColor.needsUpdate = true; ringT += 0.6; reelSound?.splash(Math.min(1, power));
  }
  function stepDrops(dt) {
    drop.forEach((d, i) => { if (d.y >= water) { d.vy -= 9.8 * dt; d.r *= Math.max(0, 1 - 2 * dt); d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; } const r = d.y >= water ? d.r : 0; drops.setMatrixAt(i, dm.makeScale(r, r, r).setPosition(d.x, d.y, d.z)); });
    drops.instanceMatrix.needsUpdate = true;
  }
  const isIce = () => place?.kind === 'ice', held = () => reeling && (!isIce() || t - pressT > 0.25);      // 얼음낚시에서 툭툭에 속아 짧게 누른 것은 세지 않는다
  let ringT = 0; const run = { x: 0, z: 0 }, ice = { x: 0, y: 0 };

  let popped = '', offAt = null;      // 마지막에 톡 커진 글과, 그 글이 사라진 때
  function setMsg(text, cls = '') {
    msg.textContent = text; msg.className = cls;
    const key = cls === 'hot' ? text.replace(/[\d.]+/g, '') : '';      // 남은 초만 바뀔 때는 다시 튀지 않는다
    if (!key) { offAt ??= t; return; }
    const again = key === popped && (offAt === null || Math.abs(t - offAt) < 1);      // 느슨함의 경계에서 깜빡일 때 거듭 튀지 않게
    popped = key; offAt = null;
    if (!again && isLow() && !matchMedia('(prefers-reduced-motion: reduce)').matches) msg.animate({ scale: [1, 1.12, 1] }, { duration: 280, easing: 'ease-out' });
  }
  const isLow = () => !!dive && innerHeight >= innerWidth;      // 강의 세로 화면 루어낚시. 안내 글이 물속 창 바로 위에 있다(style.css 의 .fish-low)
  function showHud() { hud.classList.toggle('hidden', !place); }
  function setPower(p) { if (powerBar.classList.contains('vert')) powerFill.style.height = `${Math.round(p * 100)}%`; else powerFill.style.width = `${Math.round(p * 100)}%`; }
  function setBtn(icon, label, cls = '') { btn.innerHTML = `${icon}<small>${label}</small>`; btn.className = cls; }
  function vibrate(p) { try { navigator.vibrate?.(p); } catch { /* 지원하지 않는 기기 */ } }
  function ripple(strength, at = 0.5) { ringT += at; }

  function reset(keepMsg) {
    reelSound?.update({});
    state = 'idle'; fl = null; charge = null; powerBar.classList.add('hidden'); cast = null; fight = null; roll = null; reeling = false; if (hunt) lair.end(hunt.won); hunt = dive = near = null; falling = fell = false; stuck = thud = 0; jerkBtn.classList.add('hidden'); freeze = slamT = run.x = run.z = 0; hitT = lungeT = boomT = 9; wasPull = false; hit.classList.remove('slam'); drop.forEach((d) => { d.y = -1; }); stepDrops(0); boom.visible = false;
    group.visible = false; shadow.visible = false; chumBtn.classList.add('hidden'); pullBtn.classList.add('hidden'); hit.classList.add('hidden'); gauge.classList.add('hidden');
    btn.classList.remove('hot');
    if (place?.kind === 'ice') setBtn(CAST_ICON, '미끼 내리기'); else setBtn(CAST_ICON, '캐스팅');
    if (!keepMsg) setMsg('');
  }
  function syncSide() {
    const waiting = state === 'wait' || state === 'bite';
    pullBtn.classList.toggle('hidden', !waiting); pullBtn.classList.toggle('big', !!dive); pullBtn.querySelector('small').textContent = dive ? '회수' : '거두기';
    jerkBtn.classList.toggle('hidden', !(waiting && dive));
    chumBtn.classList.toggle('hidden', !(waiting && place?.kind === 'river' && gear.owned.chum > 0));
    chumBtn.querySelector('small').textContent = `떡밥 ${gear.owned.chum}`;
  }
  function chum() {
    if (state !== 'wait' || place?.kind !== 'river') return false;
    if (cast.chummed) { toast('🍚 이미 떡밥을 뿌렸어요', 1400); return false; }
    if (gear.owned.chum <= 0) { toast('🍚 떡밥이 없어요. 낚시터 매점에서 사요', 2000); return false; }
    gear.owned.chum--; cast.chummed = true;
    cast.biteAt = cast.t + Math.max(0.5, (cast.biteAt - cast.t) / 2);
    ringT += 1; setMsg('🍚 떡밥을 뿌렸어요! 물고기가 모여들어요'); onSnap?.(false);
    return true;
  }
  function retract() {
    if ((state !== 'wait' && state !== 'bite') || stuck > 0) return false;
    reset(); toast('🪢 줄을 거뒀어요', 1200); return true;
  }
  // 저킹: 대를 두 번 채서 루어를 좌우로 꺾으며 당겨 온다. 입질 시계는 건드리지 않는다. 입질이 왔을 때 누르면 챔질
  function jerk() {
    if (state === 'bite') { hook(); return true; }
    if (!dive || state !== 'wait' || (fl && fl.u < 1) || stuck > 0 || t - jerkAt < JERK.gap) return false;
    jerkAt = t; startHop(dive); cast.pulled = true; ringT += 0.3; vibrate([18, JERK.sec * 500 - 18, 24]); reelSound?.jerk(); tempt(); return true;
  }
  // 저킹에 가까운 쏘가리가 이끌린다. 물지 않을 쏘가리는 한 번 왔다가 돌아가면 이번에는 다시 오지 않는다
  let pace = 1;      // 입질 시계의 지금 빠르기
  const toBite = () => (cast.biteAt - cast.t) / pace;
  function tempt() {
    if (!hunt || hunt.left > 0 || hunt.gone) return;
    if (hunt.lured) { hunt.lured.calm = 0; return; }
    if (toBite() < LURED.least + (hunt.sogari ? 0 : LURED.clear)) return;
    const i = lair.lure(tx, tz); if (i >= 0) hunt.lured = { i, stage: 0, gone: 0, calm: 0 };
  }
  // 가라앉는 루어를 보고 이번에 물 고기가 다가온다. 정해진 입질까지 남은 시간을 접근·관찰·호기심으로 나눠 보여 줄 뿐이다
  let near = null, falling = false, fell = false;      // near: { stage, gone }, falling: 가라앉는 중, fell: 이번 입질이 폴링 바이트
  function stepNear(dt, sink) {
    if (sink && !falling && hunt.sogari) tempt();      // 쏘가리는 가라앉기 시작한 루어에도 이끌린다
    falling = sink;
    if (hunt.lured || hunt.left > 0) { near = null; return; }
    if (!near && sink && toBite() < LURED.notice && toBite() > 0.8) { near = { stage: 0, gone: 0 }; onBite?.(roll.id); }      // 모형을 미리 받는다
    if (near) { near.gone += dt; near.stage = luredStage(near.stage, near.gone, Math.max(0, toBite())); }
  }
  const LOOK = ['🐟 물고기가 다가와요', '👀 물고기가 루어를 지켜봐요', '❗ 곧 물어요! 준비!'];
  const SAY = ['🐟 쏘가리가 다가와요', '👀 쏘가리가 루어를 지켜봐요', '❗ 쏘가리가 관심을 보여요! 준비!'];      // 구경만 하고 돌아가기도 해서 곧 문다고 하지 않는다
  function stepLured(dt) {
    const l = hunt.lured; if (!l) return; l.gone += dt; l.calm += dt;
    const left = hunt.sogari ? toBite() : Math.min(LURED.visit - l.gone, toBite() - LURED.clear);      // 다른 고기가 물 때는 그 전에 돌아가, 쏘가리가 문 것으로 헷갈리지 않게
    if (left <= 0 && !hunt.sogari) { lair.leave(l.i); hunt.lured = null; hunt.gone = true; toast('🐟 쏘가리가 구경만 하고 돌아갔어요', 1600); return; }
    l.stage = luredStage(l.stage, l.gone, Math.max(0, left));
    if (l.calm > LURED.bored && l.stage < 2) { lair.leave(l.i); hunt.lured = null; toast('🐟 쏘가리가 흥미를 잃었어요. 저킹해 보세요', 1600); return; }
    if (!lair.stage(l.i, l.stage)) hunt.lured = null;      // 놀라 달아났다. 알림은 이미 나온다
  }
  // 돌에 걸렸다. 결과는 걸리는 순간 정해, 자리를 떠서 피할 수 없다
  function snag() {
    stuck = SNAG.sec; freed = Math.random() < SNAG.free; burst = 0; if (!freed) { gear.loseLure(method, color); onSnap?.(true); }
    setMsg('⚠️ 돌에 걸렸어요! 당기는 중…', 'hot'); vibrate([50, 40, 50]); reelSound?.thud(1); thud = 1;
  }
  function unsnag() {
    if (freed) { startHop(dive); lastDist = -1; toast('😮 휴, 돌에서 빠져나왔어요', 1800); return; }
    const m = method; reset(); toast('루어가 돌에 걸려서 나오지못했어요', 3000); lostLure(m);
  }
  // 루어를 잃은 뒤 다음에 할 일은 위쪽 글로 알려 준다
  function lostLure(m) {
    const name = METHODS[m].short, next = gear.ready('river'), was = colorName(m, color), left = gear.colors[m][color];
    setMsg(left > 0 ? `${was} ${name}가 ${left}개 남았어요` : gear.owned[m] > 0 ? `${was} 색이 떨어져 ${colorName(m, gear.color[m])} 색으로 바꿔요` : next.ok ? `${name}를 다 썼어요. 다음은 ${METHODS[next.method].short}로 던져요` : `${name}를 다 썼어요. 매점에서 사 주세요 (${GEAR[m].price}P)`, 'bad');
  }
  jerkBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); jerk(); });
  chumBtn.addEventListener('click', chum);
  pullBtn.addEventListener('click', retract);
  function setPlace(p) { place = p; reset(); showHud(); }

  // ---- 던지기 ----
  function castTo(x, z, d = 1) {
    if (!place || state !== 'idle') return false;
    const ok = gear.ready(place.kind === 'ice' ? 'ice' : 'river');
    if (!ok.ok) { toast(`🎣 ${ok.msg}`, 2600); return false; }
    method = ok.method; color = gear.color[method];      // 색은 던질 때 정해진다. 기다리는 동안 다른 색을 골라도 물속의 루어는 그대로다
    bait = gear.useBait(method);
    tx = x; tz = z; onCast?.(x, z); depth = Math.round(d * 100);
    cast = createCast(METHODS[method].biteSec, bait ? BAITS[bait]?.bite ?? 1 : 1);
    state = 'wait'; t = 0;
    const lure = !!lures[method]; if (lure) setLureColor(method, color); bobber.visible = !lure; for (const k in lures) lures[k].visible = k === method;
    // 루어는 던질 때 무엇이 물지 미리 정한다(확률은 같다). 쏘가리면 그 옆을 지날 때 튀어나와 문다
    if (lure && lair) { roll = rollCatch(place.id, method, bait, undefined, { wade: isWading() }); hunt = { sogari: roll.id === 'sogari', met: new Set(), left: -1, won: false }; }
    dive = lure ? newDive() : null; stuck = 0; jerkAt = -9;
    group.visible = true; bobber.position.set(x, water, z);
    burst = 0; lastDist = -1;
    fl = null;
    if (place.kind !== 'ice') { rodTip(tip); fl = { u: 0, dur: Math.min(1.5, 0.55 + Math.hypot(x - tip.x, z - tip.z) * 0.035), sx: tip.x, sy: tip.y, sz: tip.z, splash: false }; }
    if (place.kind === 'ice') {
      setBtn(REEL_ICON, '감기'); setMsg('찌가 톡톡 흔들려도 아직! 쑥 들어가면 누르세요');
      powerBar.classList.add('vert'); powerBar.classList.remove('hidden'); setPower(depth / 100);
    }
    else { setBtn(REEL_ICON, '릴링'); setMsg(dive ? '릴링은 띄우기, 저킹은 좌우로 꺾기' : '톡 누르면 짧게, 꾹 누르면 계속 감아요'); }
    if (!isLow()) toast(`🎣 ${METHODS[method].name}${bait ? ` · ${bait === 'icebait' ? '송어 미끼' : BAITS[bait].name}` : ''}로 던졌어요${place.kind === 'ice' ? ' · 누르고 있으면 미끼가 올라와요' : ''}`, place.kind === 'ice' ? 2600 : 1800);
    return true;
  }
  // 버튼: 던지기 / 감기
  function release() {
    const c = charge; charge = null; powerBar.classList.add('hidden'); setMsg('');
    const a = place?.aim?.(c.p); if (a) { if (a.ok) castTo(a.x, a.z, c.p); else toast(a.msg, 2400); }
  }
  function press(down) {
    reeling = down;
    if (state === 'idle') {
      if (down && !charge) {
        const ice = place?.kind === 'ice';
        if (place && !ice) { const ok = gear.ready('river'); if (!ok.ok) { toast(`🎣 ${ok.msg}`, 2600); return; } }      // 강에서 멀리 있어도 없는 장비부터 알려 준다
        if (ice) { const a = place.aim?.(1); if (a && !a.ok) { toast(a.msg, 2600); return; } }
        charge = { p: 0, dir: 1, ice };
        powerBar.classList.toggle('vert', ice); powerBar.querySelector('span').textContent = ice ? '미끼 깊이' : '던지는 힘'; powerBar.classList.remove('hidden'); setPower(0);
        setMsg(ice ? '손을 떼면 그 깊이에서 멈춰요' : '손을 떼면 던져요! 길수록 멀리');
      } else if (!down && charge) release();
      return;
    }
    if (!down) return;
    if (state === 'wait') {
      pressT = t; if (place.kind === 'ice') return;               // 누르고 있는 동안 update 에서 미끼가 올라와요
      burst = 1.4; return;                  // 톡: 짧게 감기 / 꾹: update 에서 계속 감기
    }
    if (state === 'bite') hook();
  }
  function hook() {
    roll ??= rollCatch(place.id, method, bait === 'icebait' ? null : bait, undefined, { wade: isWading(), gold: place.kind === 'ice' && getGold() });
    if (!getEasy() && Math.random() > hookChance(roll.id)) { reset(); toast('🐟 입질은 했는데 바늘에 안 걸렸어요… 다시 던져 보세요', 2400); vibrate([20, 30, 20]); return; }
    const easy = getEasy();
    fight = createFight(strengthOf(roll.id, roll.cm, { ice: place.kind === 'ice', easy }), Math.random, easy, easy ? {} : { big: FIERCE[roll.id] ? sizeOf(roll.id, roll.cm) : 0, rock: !!dive && ROCKY.includes(roll.id) });
    [fight.lo, fight.hi - fight.lo, 1 - fight.hi].forEach((w, i) => { zones[i].style.width = `${(w * 100).toFixed(1)}%`; });
    turnT = 0; headBar.classList.toggle('hidden', !fight.rock);
    state = 'fight'; side = -side;
    // 손맛: 모두 잠깐 멈추고(main.js 가 frozen 을 본다), 글자가 꽂히고, 물이 튀고, 큰 고기는 곧바로 차고 나간다
    hit.textContent = '히트!'; hit.classList.remove('hidden'); hit.classList.add('slam'); slamT = 0.6; freeze = hitStop(fight.s); hitT = 0; jolt = 0.6 + 0.4 * fight.s; pop(tx, tz, fight.s);
    reelSound?.hit(0.4 + 0.6 * fight.s); splash(tx, tz, 0.35 + 0.65 * fight.s);
    gauge.classList.remove('hidden'); powerBar.classList.add('hidden');
    shadow.visible = hunt?.left !== 0; shadow.scale.setScalar(isIce() ? 0.42 : 0.5 + roll.cm / 40);
    setMsg(fight.rock ? '⚠️ 돌틈으로 가요! 감아서 머리를 돌리세요' : '걸렸다! 꾹 눌러 감으세요!', fight.rock ? 'hot' : '');
    setBtn(REEL_ICON, dive ? '감기' : '회수', 'hot reeling'); vibrate([35, 40, 70]);
  }

  function finish(kind) {
    const r = roll, m = method, s = fight?.s ?? 0, at = bobber.position.clone(), low = isLow(); if (hunt) hunt.won = kind === 'win' && hunt.left === 0;      // low: 알림에 까닭이 나오니 같은 말을 글로 또 쓰지 않는다
    reset(true);
    if (kind === 'win') {
      // 해냈다: 큰 물보라와 성공음. 처음이거나 기록을 넘긴 고기는 금빛 물방울이 섞이고, 황금 인삼 송어는 온통 금빛이다
      const gold = r.id === 'goldginseng', best = gear.record(r.id, r.cm).isNew;
      splash(at.x, at.z, 0.8 + 0.6 * s, gold ? 1 : best ? 0.4 : 0); pop(at.x, at.z, 0.2); reelSound?.win(gold || best); vibrate([60, 40, 140]);
      setMsg(''); onCatch({ from: at,  id: r.id, cm: r.cm, grade: gradeOfSize(r.id, r.cm), gold: r.id === 'goldginseng', method: m, place: place.id }); }
    else if (kind === 'snap') { const lost = gear.onSnap(m, color); setMsg(low ? '' : '줄이 끊어졌어요!', 'bad'); if (lost) lostLure(m); toast(`💥 줄이 끊어졌어요!${lost ? ' 루어를 잃어버렸어요' : ''}`, 2600); vibrate([60, 40, 60]); jolt = 0.6; reelSound?.snap(); onSnap?.(lost); }
    else if (kind === 'rock') { gear.loseLure(m, color); toast('🐟 돌틈에 박혀서 물고기와 루어를 잃었어요', 3000); lostLure(m); vibrate([60, 40, 60]); jolt = 0.6; reelSound?.thud(1); reelSound?.snap(); onSnap?.(true); }
    else if (kind === 'away') { setMsg(low ? '' : '바늘이 빠졌어요…', 'bad'); toast('🐟 줄이 느슨해서 도망갔어요. 고기가 쉴 때는 감아 주세요', 2600); }
    else { setMsg(low ? '' : '놓쳤어요…', 'bad'); toast(low ? '🐟 늦어서 놓쳤어요. 입질이 오면 바로 히트를 누르세요' : '🐟 놓쳤어요… 다시 도전해 보세요', 2200); }
  }

  const tip = new THREE.Vector3();
  function update(dt) {
    thud = Math.max(0, thud - dt * 4); jolt = Math.max(0, jolt - dt * 2.4);      // 자리를 떠도 흔들림과 다가간 화면은 제자리로 돌아온다
    const want = state === 'fight' ? closeIn(fight.tension) : 0; close += (want - close) * Math.min(1, dt * 3);
    if (!place) return;
    hitT += dt; lungeT += dt; boomT += dt;
    if (freeze > 0) { freeze -= dt; return; }                    // 걸린 순간의 멈칫
    const wide = Math.max(0, (boomT - 0.06) / 0.4); boom.visible = wide < 1; if (boom.visible) { boom.scale.setScalar(isIce() ? HOLE * (0.3 + 0.7 * wide) : 0.4 + (1.6 + 2 * boomS) * (1 - (1 - wide) ** 2)); boom.material.opacity = 0.95 * (1 - wide); }
    t += dt;
    syncSide(); stepDrops(dt);
    if (slamT > 0 && (slamT -= dt) <= 0) { hit.classList.add('hidden'); hit.classList.remove('slam'); }
    const power = state === 'fight' && isSurging(fight) ? dragPower(fight.surge) : 0;
    reelSound?.update({ drag: power > 0 ? power : null, reel: held() && (state === 'fight' || (state === 'wait' && !stuck && !(fl && fl.u < 1))), tension: state === 'fight' ? fight.tension : 0 });
    if (charge) {                                    // 게이지: 0→끝→0→끝… 손을 뗄 때까지 왔다갔다
      if (charge.ice) {                              // 미끼 내리기: 100(바닥)이 되면 멈춰요
        charge.p = Math.min(1, charge.p + dt / 2.6); setPower(charge.p);
        if (charge.p >= 1) { toast('🌊 미끼가 바닥에 닿았어요!', 1600); vibrate(30); reeling = false; release(); }
      } else {
        charge.p += charge.dir * dt / 1.1;
        if (charge.p >= 1) { charge.p = 1; charge.dir = -1; } else if (charge.p <= 0) { charge.p = 0; charge.dir = 1; }
        setPower(charge.p);
      }
    }
    if (state === 'idle') return;
    const p = getPlayer();
    rodTip(tip);
    // 줄: 낚싯대 끝에서 찌까지(감기는 만큼 짧아짐)
    let bx = tx, bz = tz, by = water, sag = falling && state === 'wait' ? 0.45 : fell ? 0 : 0.12;      // 가라앉는 동안 늘어졌던 줄이, 폴링 바이트면 팽팽해진다
    if (state === 'fight') { const k = isIce() ? 0 : Math.min(0.92, fight.progress);      // 얼음낚시는 구멍을 벗어나지 않는다
      const D = Math.hypot(tx - p.x, tz - p.z) || 1; bx = tx + (p.x - tx) * k * 0.9; bz = tz + (p.z - tz) * k * 0.9; sag = 0.03;
      // 줄이 풀리면 고기가 옆으로 비스듬히 차고 나간다. 당길 때마다 쪽을 바꾸고, 물가에 막히면 돌아선다
      if (place.kind !== 'ice') {
        const away = Math.atan2((tx - p.x) / D, (tz - p.z) / D); if (power > 0 && !wasPull) { side = -side; head = away + side * 1.05; }
        if (!stepRun(run, dt, power, head, (x, z) => isWater(bx + x, bz + z))) { side = -side; head = away + side * 1.3; }
        bx += run.x; bz += run.z;
      }
      else { const sg = isSurging(fight); if (turnsSide(sg, wasSurge, fight.t)) side = -side; wasSurge = sg; }
      if (power > 0 && !wasPull && fight.t > 0.2) { jolt = Math.max(jolt, 0.18 + 0.3 * power); splash(bx, bz, 0.25 + 0.5 * power); freeze = DRAG_STOP; lungeT = 0; lungeP = 0.5 + 0.5 * power; reelSound?.hit(0.4 * power); }
      if (power > 0) jolt = Math.max(jolt, 0.3 * power);            // 줄이 풀리는 동안의 잔떨림
      wasPull = power > 0; }
    if (fl) {                                            // 캐스팅: 릴에서 줄이 풀리며 포물선으로 날아가 물에 "퐁" 떨어져요
      if (fl.u < 1) {
        fl.u = Math.min(1, fl.u + dt / fl.dur);
        const e = 1 - Math.pow(1 - fl.u, 1.6), dist = Math.hypot(tx - fl.sx, tz - fl.sz);
        bx = fl.sx + (tx - fl.sx) * e; bz = fl.sz + (tz - fl.sz) * e;
        by = fl.sy + (water - fl.sy) * e + Math.sin(Math.PI * e) * (1.5 + dist * 0.12);
        sag = 0.5 * (1 - fl.u) + 0.15;
        if (fl.u >= 1) { fl.landT = 0; ringT += 1; }
      } else { fl.landT += dt; sag = 0.12 + 0.55 * Math.exp(-fl.landT * 2.6); if (fl.landT > 1.2) fl = null; }
    }
    sway += (aim() - sway) * Math.min(1, dt * (hop() > 0 ? 16 : 5));
    if (dive && state === 'wait') { const D = Math.hypot(p.x - tx, p.z - tz) || 1, w = sway * JERK.wide; bx -= (p.z - tz) / D * w; bz += (p.x - tx) / D * w; }
    if (fl && fl.u < 1) bobber.position.set(bx, by, bz);
    else bobber.position.set(bx, water + (state === 'bite' ? -0.05 * Math.abs(Math.sin(t * 22)) : Math.sin(t * 2.4) * 0.02), bz);
    bobber.position.y -= 0.4 * kick();                            // 걸린 고기가 아래로 처박힌다
    // 얼음구멍의 찌: 물속 창의 찌와 같은 몸짓. 걸리면 고기가 가는 쪽으로 구멍 안에서 끌려간다
    const f = isIce() ? floatAt(view(), t) : null, [rx, rz] = getRight();      // 화면의 오른쪽. 화면을 돌려도 물속 창의 고기와 같은 쪽으로 끌린다
    if (f) { const e = Math.min(1, dt * 14); ice.x += (f.x * 0.18 - ice.x) * e; ice.y += (f.y - ice.y) * e; bobber.position.set(bx + rx * ice.x, water + ice.y, bz + rz * ice.x); bobber.rotation.set(-rz * f.tilt, 0, rx * f.tilt); } else { ice.x = ice.y = 0; bobber.rotation.set(0, 0, 0); }
    const lureNow = lures[method]; if (lureNow) { lureNow.visible = !dive || state !== 'wait' || dive.d < 0.2; lureNow.position.copy(bobber.position); lureNow.rotation.set(0, Math.atan2(-(p.z - bz), p.x - bx) + 0.3 * Math.sin(t * 9) * (reeling || burst > 0 ? 1 : 0.15), 0); }
    const a = lineGeo.attributes.position, ty = bobber.position.y + 0.1;
    for (let i = 0; i <= LN; i++) {                       // 줄: 낚싯대 끝에서 찌까지 자연스럽게 처지는 곡선
      const f = i / LN, bend = Math.sin(Math.PI * f) * sag * (state === 'fight' ? 1 : 1 + 0.4 * Math.min(1, Math.hypot(bx - tip.x, bz - tip.z) / 12));
      const sway = fl && fl.u < 1 ? Math.sin(t * 25 + f * 9) * 0.06 * f : 0;
      a.setXYZ(i, tip.x + (bx - tip.x) * f + sway, tip.y + (ty - tip.y) * f - bend, tip.z + (bz - tip.z) * f);
    }
    a.needsUpdate = true;
    // 물결: 입질·줄다리기 땐 더 크고 자주, 큰 놈일수록 강하게
    const s = f ? f.power : state === 'fight' ? fight.s : state === 'bite' ? 0.5 : 0.08;
    ringT += dt * (0.5 + 3.5 * s * (state === 'fight' && isSurging(fight) ? 1.6 : 1));
    rings.forEach((r, i) => {
      const ph = (ringT + i / 3) % 1;
      r.position.set(bx, water + 0.02, bz); r.scale.setScalar(f ? HOLE * (0.45 + 0.55 * ph) : 0.25 + ph * (0.9 + 2.4 * s));
      r.material.opacity = f ? (1 - ph) * (0.15 + 0.8 * s) : (1 - ph) * (0.2 + 0.5 * s) * (state === 'wait' ? 0.5 : 1);
    });

    if (state === 'wait' && isIce() && held()) {       // 감기: 세로 막대가 100 → 0 으로 줄며 미끼가 올라와요
      depth = Math.max(0, depth - dt * 40); setPower(depth / 100);
      if (depth <= 0) { reset(); toast('🪢 미끼를 다 감아 올렸어요', 1400); return; }
    }
    if (dive && state !== 'fight') { shadow.visible = !!near; if (near) { const a = luredAt(near.stage, 2.2, near.gone), e = Math.min(1, dt * 3); if (near.x === undefined) { near.x = a.x * 2; near.z = a.z * 2; } near.x += (a.x - near.x) * e; near.z += (a.z - near.z) * e; shadow.scale.setScalar(0.7); shadow.position.set(tx + near.x, water + 0.01, tz + near.z); } }
    if (state === 'wait') {
      // 스테이(가만히 두기)와 릴링(찌 끌어오기)에 따라 입질 빠르기가 달라요: 낮엔 스테이, 밤엔 빠른 릴링(쏘가리)에 반응이 좋아요
      if (stuck > 0) { burst = 0; if ((stuck -= dt) <= 0) { stuck = 0; unsnag(); } return; }      // 돌에 걸린 동안에는 입질 시계도 멈춘다
      const river = place.kind === 'river', x0 = tx, z0 = tz;
      const retrieving = river && !(fl && fl.u < 1) && (burst > 0 || (reeling && t - pressT > 0.3));
      if (retrieving) {
        cast.pulled = true;
        const step = (burst > 0 ? 5 : 2.6) * dt; if (burst > 0) burst -= step;
        const dx = p.x - tx, dz = p.z - tz, d = Math.hypot(dx, dz) || 1;
        tx += (dx / d) * Math.min(step, d); tz += (dz / d) * Math.min(step, d);
      }
      if (dive && dive.hop > 0) { const dx = p.x - tx, dz = p.z - tz, d = Math.hypot(dx, dz) || 1, step = Math.min(d, JERK.pull * (dartOf(Math.max(0, dive.hop - dt)) - dartOf(dive.hop))); tx += dx / d * step; tz += dz / d * step;
        if (sideOf(dive.hop) < 0 && sideOf(dive.hop - dt) > 0) { ringT += 0.3; reelSound?.jerk(); } }
      if (dive && !(fl && fl.u < 1)) {
        dive.moved += Math.hypot(tx - x0, tz - z0) * (dive.hop > 0 && !still ? JERK.show : 1); dive.stony = isStony(tx, tz);
        if (stepDive(dive, dt, method, getBed(tx, tz), retrieving)) { thud = dive.stony ? 1 : 0.5; vibrate(dive.stony ? [18, 30, 18] : 20); reelSound?.thud(dive.stony ? 0.7 : 0.25); }
        if (!getEasy() && !getHold() && !(hunt?.left > 0) && Math.random() < snagChance(dive, dt, method, retrieving, dive.stony, Math.hypot(p.x - tx, p.z - tz), getNight())) { snag(); return; }
      }
      const night = getNight();
      const lure = method === 'minnow' || method === 'jighead';
      const mult = !river ? 1 : lure ? (retrieving ? 0.6 + 0.9 * night : 1.35 - 0.7 * night) * (hunt?.sogari ? lair.caution(tx, tz) : 1) : (retrieving ? 0.5 : 1.3);
      if (!(fl && fl.u < 1) && !getHold()) cast.t += dt * mult * (place.kind === 'ice' ? getBoost() : 1);
      if (hunt && !(fl && fl.u < 1) && !getHold()) {      // getHold: 릴링과 저킹을 배우는 동안에는 물지 않는다
        if (hunt.left > 0) { falling = !!dive && sinking(dive, retrieving); hunt.left = Math.max(0, hunt.left - dt); cast.t = hunt.left ? Math.min(cast.t, cast.biteAt - 0.001) : cast.biteAt; if (!hunt.left) ringT += 1; }      // 덮치는 중: 닿는 순간이 입질
        else {
          pace = mult; stepLured(dt); if (dive) stepNear(dt, sinking(dive, retrieving)); const i = retrieving ? lair.pass(tx, tz) : -1, h = hunt.sogari ? lair.hunter(tx, tz) : null;
          if (h && (i >= 0 || cast.biteAt - cast.t <= h.sec * mult)) { const n = hunt.lured?.i ?? h.i; hunt.left = h.sec; hunt.lured = null; lair.strike(n, h.sec); cast.t = Math.min(cast.t, cast.biteAt - 0.001); }
          else if (i >= 0 && !hunt.met.has(i)) { hunt.met.add(i); lair.follow(i); }
        }
      }
      const dist = Math.hypot(p.x - tx, p.z - tz);
      if (river) {
        const dm = Math.round(dist), low = dive?.down && dist >= SNAG.near ? (dive.stony ? 2 : 1) : 0, warn = low === 2 && dive.rest > 1, who = hunt?.lured ?? near, look = !warn && who ? who.stage : -1, key = look >= 0 ? (hunt.lured ? -10 : -20) - look : dm + low * 1000;
        if (key !== lastDist) { lastDist = key; if (look >= 0) setMsg((hunt.lured ? SAY : LOOK)[look], look === 2 ? 'hot' : ''); else if (low) setMsg(low === 2 ? '⚠️ 돌바닥! 릴링으로 띄우세요' : `모래 바닥에 닿았어요 · 루어 ${dm}m`, low === 2 ? 'hot' : ''); else setMsg(lure ? `루어 ${dm}m · ${getWhere()}` : `찌 ${dm}m · 스테이 또는 릴링`); }
        const bed = dive ? getBed(tx, tz) : 1, ashore = bed <= SHALLOW && bed < getBed(x0, z0);      // 건너편 얕은 물가에서 깊은 쪽으로 당길 때는 끝내지 않는다
        if (cast.pulled && (dist < 1.8 || ashore) && castPhase(cast) === 'wait' && !(hunt?.left > 0)) { reset(); toast('🪢 입질이 없었어요. 다시 캐스팅해 보세요', 2200); return; }
      }
      const ph = castPhase(cast);
      if (ph === 'bite') {
        state = 'bite'; roll ??= rollCatch(place.id, method, bait === 'icebait' ? null : bait, undefined, { wade: isWading(), gold: place.kind === 'ice' && getGold() });
        onBite?.(roll.id); cast.window = biteWindowOf(roll.id);
        hit.textContent = '❗ HIT!'; hit.classList.remove('hidden'); fell = !!dive && falling; setMsg(fell ? (hunt?.left === 0 ? '❗ 쏘가리가 덮쳤다! 지금 히트!' : '❗ 줄이 멈췄다! 지금 히트!') : hunt?.left === 0 ? '❗ 쏘가리가 덮쳤다! 지금 히트!' : `${dive ? '❗ ' : ''}입질이다! 지금 히트!`, 'hot'); setBtn('❗', '히트', 'hot'); vibrate(fell ? [15, 60, 15, 60, 70] : [30, 30, 30]); if (fell) { reelSound?.thud(0.5); thud = 1; }
      }
    } else if (state === 'bite') {
      if (!getEasy()) cast.t += dt;      // 처음 배울 때는 누를 때까지 기다려 준다
      if (castPhase(cast) === 'miss') { hit.classList.add('hidden'); finish('lost'); }
    } else if (state === 'fight') {
      const aimed = fight.aim; stepFight(fight, dt, reeling); turnT -= dt;
      if (fight.rock) {
        headDot.style.left = `${((1 - Math.min(1, fight.dig)) * 100).toFixed(1)}%`; headBar.classList.toggle('dig', fight.aim);
        if (aimed && !fight.aim) { turnT = 0.9; turnSay = fight.freed ? '😮 돌틈에서 빠져나왔어요!' : '✨ 머리를 돌렸어요!'; fight.freed = false; vibrate([20, 30, 45]); }
      }
      const sg = isSurging(fight), zone = zoneOf(fight);
      // 남은 거리: 다 감으면 0. 줄이 풀리면 풀린 만큼 는다
      const rest = (1 - fight.progress) / 0.82, left = isIce() ? `${Math.ceil(depth * rest)}cm` : `${Math.ceil(Math.hypot(tx - p.x, tz - p.z) * rest + Math.hypot(run.x, run.z))}m`;
      distText.textContent = `🐟 ${left}${power > 0 && !isIce() && !isLow() ? ' · 줄이 풀려요' : ''}`;
      tens.style.left = `${(fight.tension * 100).toFixed(1)}%`;
      for (const z of zones) z.classList.toggle('on', z.classList.contains(zone));
      gauge.classList.toggle('surge', sg);
      const danger = zone === 'danger', loose = zone === 'slack' && !sg;
      setMsg(danger ? '⚠️ 끊어져요! 놓으세요!' : fight.aim ? '⚠️ 돌틈으로 가요! 감아서 머리를 돌리세요' : turnT > 0 ? turnSay : loose ? `⚠️ 느슨해요! 감으세요 ${slackLeft(fight).toFixed(1)}초` : sg ? (power > 0 ? '⚠️ 드랙! 잠깐 놓으세요!' : '⚠️ 당겨요! 잠깐 놓으세요!') : isWarning(fight) ? (fight.rock && fight.progress < DIG.near ? '👀 곧 돌틈으로 가요! 감을 준비!' : '👀 곧 당겨요! 놓을 준비!') : '지금이에요! 꾹 눌러 감으세요', fight.aim || danger || (turnT <= 0 && (sg || loose)) ? 'hot' : '');
      if ((danger || loose) && t - beepAt > BEEP_GAP) { beepAt = t; reelSound?.[danger ? 'tight' : 'loose'](); }
      if (sg && t - vibeAt > 0.25) { vibeAt = t; vibrate(vibeMs(fight.s)); }                       // 큰 놈일수록 길게 진동
      // 물고기 그림자: 찌 아래에서 좌우로 요동 (surge 땐 크게)
      shadow.position.set(bx + (isIce() ? rx * side * 0.12 : Math.sin(t * (sg ? 14 : 5)) * (sg ? 0.5 : 0.2) * (0.5 + fight.s)), water + 0.01, bz + (isIce() ? rz * side * 0.12 : 0));
      if (!isIce()) bobber.position.x += isTrembling(fight) ? Math.sin(t * 60) * 0.05 : Math.sin(t * 30) * (sg ? 0.08 * (0.5 + fight.s) : 0);
      if (fight.status !== 'fight') finish(fight.status);
    }
  }
  // 물속 장면 그리기용 정보 (꽁꽁낚시와 강의 루어낚시)
  function view() {
    // 무엇이 물지는 던질 때 정해지지만, 물기 전에는 알려 주지 않는다
    if (dive) return { on: state !== 'idle' && !(fl && fl.u < 1 && state === 'wait'), kind: 'river', state, d: dive.d, bed: dive.bed, stony: !!dive.stony, down: dive.down, touches: dive.touches, moved: dive.moved, hop: hop() > 0, aim: aim(), sway, stuck: stuck > 0, reeling: reeling || burst > 0, lure: method, lured: hunt?.left > 0 ? 2 : (hunt?.lured ?? near)?.stage ?? -1, shade: near ? roll.id : null, fell, dir: side, depth: 100, approach: 0, fishId: state === 'wait' ? null : roll?.id ?? null, cm: state === 'wait' ? 0 : roll?.cm ?? 0, progress: fight ? fight.progress : 0, surge: fight ? isSurging(fight) : false, rock: !!fight?.rock, dig: fight ? fight.dig : 0, kick: kick(), tremble: state === 'fight' && isTrembling(fight), s: fight ? fight.s : 0 };
    const on = place?.kind === 'ice' && (state === 'wait' || state === 'bite' || state === 'fight');
    return { on, state, depth, dir: side, approach: cast && cast.biteAt ? Math.min(1, cast.t / cast.biteAt) : 0, fishId: roll?.id ?? null, cm: roll?.cm ?? 0, progress: fight ? fight.progress : 0, surge: fight ? isSurging(fight) : false, kick: kick(), tremble: state === 'fight' && isTrembling(fight), s: fight ? fight.s : 0 };
  }
  return {
    setPlace, castTo, press, jerk, update, reset, chum, retract,
    get state() { return state; }, get active() { return state !== 'idle'; }, get place() { return place; },
    // 물에 떠 있는 루어의 자리(강에서 루어낚시할 때만)
    get lure() { return hunt && !(fl && fl.u < 1) ? lures[method].position : null; },
    view,
    // 캐릭터가 할 동작: 당기는 중 'fight', 루어를 감는 중 'reel'
    get pull() { return state === 'fight' ? 'fight' : state === 'wait' && (reeling || stuck > 0) && place?.kind !== 'ice' ? 'reel' : null; },
    // 화면이 흔들리는 세기 0~1, 대가 휘는 정도 0~1, 고기가 있는 자리
    get jolt() { return jolt; }, get thud() { return thud; }, get frozen() { return freeze > 0; }, get punch() { return close + (state === 'fight' ? punchAt(hitT, fight.s) : 0); }, get lunge() { return lunge(); }, get bend() { return state === 'fight' ? Math.min(1, 0.25 + 0.75 * Math.max(kick(), fight.tension, wasPull ? 0.55 + 0.45 * fight.s : 0) + (isTrembling(fight) ? 0.3 * Math.sin(t * 60) : reeling && !wasPull ? nodAt(t) : 0)) : stuck > 0 ? 0.7 + 0.15 * Math.sin(t * 30) : hop() > 0 ? 0.25 + 0.6 * ((hop() / JERK.sec * 2) % 1 || 1) : 0; }, get end() { return bobber.position; },
    get busy() { return state === 'fight' || state === 'bite'; }, get charging() { return !!charge; }, get digging() { return state === 'fight' && !!fight.aim; }, get tight() { return state === 'fight' && fight.tension > fight.hi - 0.1; },
  };
}
