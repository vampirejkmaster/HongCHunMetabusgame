import * as THREE from 'three';
import { REGIONS } from './regions.js';
import { buildWorld, heightAt, canWalk, keepIn } from './world.js';
import { createCharacter } from './character.js';
import { createFarmer, EMOTES } from './farmer.js';
import { createMinimap } from './minimap.js';
import { createPlaces } from './places.js';
import { buildingName } from './place-names.js';
import { createChicken, createChickenUI } from './chicken.js';
import { createFarm, CROPS } from './farm.js';
import { isInSeason, cropsInSeason, yieldOf, LAND_MAX, WATER_MAX, ROT_WATER, SHOP, START_PLOTS } from './farm-rules.js';
import { GRADES, mulchBroken } from './farm-rules.js';
import { gameSeason, daysLeft, weekNo, WEEK_MS, SEASON_KO } from './game-season.js';
import { readGrowth, rankOf, pctOf, howTo, charmOnce, charmPile, charmGift } from './growth-rules.js';
import { createPlotStatus } from './plot-status.js';
import { createGrowthUI } from './growth-ui.js';
import { createWarehouseUI } from './warehouse-ui.js';
import { createHomes } from './home.js';
import { houseLook } from './house.js';
import { createShop } from './shop.js';
import { playRest, isResting } from './rest.js';
import { createWalkSound } from './walk-sound.js';
import { spotAt } from './spots.js';
import { LOTS, HOME_SPOTS, FIELD, fieldDist, fallbackSlot, validSlot } from './lots.js';
import { createTrade } from './trade.js';
import { createMarket } from './market.js';
import { createMarketUI } from './market-ui.js';
import { createPriceUI } from './price-board.js';
import { createBazaar, BZ_BOUNDS, BZ_SPAWN } from './bazaar.js?v=20261223a';
import { createGMarket, GM_BOUNDS, GM_SPAWN } from './gmarket.js?v=20261223a';
import { createGunchung, GC_BOUNDS, GC_SPAWN, GC_DOOR, DESKS } from './gunchung.js';
import { createGunchungUI } from './gunchung-ui.js';
import { createEstate, ESTATE } from './estate.js';
import { createEstateUI } from './estate-ui.js';
import { LAND_GRADES } from './estate-rules.js';
import { createMyFarm, MF_BOUNDS, MF_SPAWN, MF_EXIT } from './myfarm.js';
import { createSnacks } from './snacks.js';
import { createSnackUI } from './snack-ui.js';
import { createFishRiver, FR, FR_BOUNDS } from './fish-river.js';
import { CAST, castReach } from './fish-river-rules.js';
import { createFestival, FEST_BOUNDS } from './festival.js';
import { createNineZone } from './nine-zone.js';
import { createNineBook } from './nine-book.js';
import { NINE_REWARD, cleanRecord } from './nine-walk.js';
import { createNineFinale, FINALE_REWARD } from './nine-finale.js';
import { MIYAKGOL } from './miyakgol.js';
import { YONGSO } from './yongso.js';
import { SALDUN } from './saldun.js';
import { GARYEONG } from './garyeong.js';
import { SUTASA } from './sutasa.js';
import { SAMBONG } from './sambong.js';
import { GARISAN } from './garisan.js';
import { GEUMHAK } from './geumhak.js';
import { PALBONG } from './palbong.js';
import { untilText, OPEN_RULE_TEXT, MAX_MY_LISTINGS } from './market-rules.js';
import { isNightNow, gameHourNow } from './game-time.js';
import { releaseInfo, RELEASE_BOOST } from './fishing-rules.js';
import { createUnderwater } from './underwater.js';
import { winHeight, liftPx, LIFT } from './underwater-rules.js';
import { createHarvestView } from './harvest-view.js';
import { loadFish, startFishShow } from './fish-show.js';
import { createSogariDens } from './sogari-den.js';
import { zoneText, LAMP } from './sogari-den-rules.js';
import { covers, inFront, punchAt } from './fishing-rules.js';
import { SKIP_AFTER, PHOTO_AT, zoomAt, smallOf, showOver, showPace } from './fish-show-rules.js';
import { createFishing } from './fishing.js';
import { createWeedGame } from './weedgame.js';
import { createGear, GEAR, KYUNJI_OPEN } from './fish-gear.js';
import { createFishUI, createFishShop } from './fish-ui.js';
import { drawCatchCard, saveCardImage } from './fish-card.js';
import { SPECIES, GOLD_REWARD, strengthOf } from './fish-data.js';
import { createHongcheon, HC, HC_BOUNDS, HC_SPAWN, BOARD_POS } from './hongcheon.js';
import { HC_DOOR } from './hc-traffic.js';
import { createChulleong, CL_BOUNDS, CL_SPAWN } from './chulleong.js';
import { createNoticeUI } from './notices.js';
import { createWeather } from './weather.js';
import { currentQuality, saveQuality, applyQuality, loads } from './gfx.js';
import { LIGHTS, QUALITY, readLights, lightsNow } from './gfx-rules.js';
import { createLights, createLightUI } from './lights.js';
import { placeAsset, removeAsset } from './gfx-assets.js';
import { playBusRide as rideBus } from './busride.js';
import { initSeatView, drawSeat } from './seat-view.js';
import { inAppNotice } from './inapp.js';
import { createMultiplayer } from './multiplayer.js';
import { roomFor } from './rooms.js';
import { createVisit } from './visit.js';
import { createTodo } from './todo.js';
import { readStamp, mark, reaped, caught as caughtFish, arrived, nineCell, CELLS } from './stamp-rules.js';
import { createStampUI } from './stamp-ui.js';
import { TODOS, TODO_REWARD, doneNow, donePast, cleanTodo, nextTodo } from './todo-rules.js';
import { ITEMS } from './items.js';
import { sellStep, SELL_TOTAL, troutStep, TROUT_TOTAL, riverStep, RIVER_TOTAL, landStep, LAND_TOTAL } from './todo-steps.js';
import { createSave, TAB_KEY, getUserId, hadOldVersion, markResetNoticed, INTRO_KEY } from './save.js';
import { createResidence, faceImg } from './residence.js';
import { createSeasonscape } from './seasonscape.js';
import { refundOf, refundTickets } from './tickets.js';
import { enterView } from './enter-view.js';
import { createNeighborFarms } from './neighbor-farms.js';
import { createCoopStaff } from './coop-staff.js';
import { createElders, GATE_R, NEAR_R } from './elders.js';
import { createChief } from './chief.js';
import { createOwner } from './owner.js';
import { OWNER_AT, OWNER_R } from './owner-talk.js';
import { CHIEFS, CHIEF_AT, TALK_R, helloSpot, needsHello } from './chief-talk.js';
import { caughtSeconds, CATCH_CHANCE, CATCH_COOLDOWN, ESCAPES, FREE_CHANCE, GRAB_AGAIN } from './elder-talk.js';
import { farmLook } from './farm-rules.js';
import { createSeedRing } from './seed-ring.js';
import { createTitle, settingRows, GEAR_ICON } from './title.js';
import { createTitleMusic } from './title-music.js';
import { createSound, songFor } from './sound.js';
import { createReelSound } from './reel-sound.js';
import { solidsOf, step as walkStep, route } from './solids.js';
import { createTutorial } from './tutorial.js';
import { needOf, QUEST_WATER, QUEST_GROW_SEC } from './tutorial-steps.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- 알림 ----------
const toastEl = document.getElementById('toast');
let toastTimer;
function toast(text, ms = 2200) {
  toastEl.innerHTML = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
}

// ---------- 3D 기본 세팅 ----------
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const sky = new THREE.Color('#c9d6dc');
scene.background = sky;
scene.fog = new THREE.Fog(sky, 60, 150);

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 300);

const hemi = new THREE.HemisphereLight('#eef3f5', '#6d6a48', 1.3);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4dd', 1.6);
sun.position.set(20, 30, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 80 });
scene.add(sun, sun.target);
// 그래픽 품질(낮음·보통·높음): 화면 배율과 그림자 해상도·범위. ⚙️ 설정에서 바꾸고 기기에 저장해요
let quality = currentQuality();
applyQuality(renderer, sun, quality);
function setQuality(id) { quality = id; saveQuality(quality); applyQuality(renderer, sun, quality); }

// 빛 효과: ⚙️ 설정에서 하나씩 켜고 끈다. 기기에 저장해요
let savedLights = null; try { savedLights = localStorage.getItem('hc.lights.v2'); } catch { /* 저장 불가면 기본값 */ }
const lightPick = readLights(savedLights), lightOn = lightsNow(lightPick, gameHourNow());
const syncLights = () => { Object.assign(lightOn, lightsNow(lightPick, gameHourNow(), NINE[area]?.zone.lights, weather.kind === 'fog' && area !== 'gunchung' && area !== 'chulleong'), gazeNow() > 0.6 && { motes: false }); weather.setMist(lightOn.fog); };   // 밤·아침·날씨·9경에 맞춰 저절로 켜고 끈다. 군청 안과 철정리에는 안개를 깔지 않는다
const lights = createLights({ renderer, scene, camera, sun, hemi, on: lightOn });
const lightUI = createLightUI(document.getElementById('light-body'), LIGHTS, lightOn, lightPick, () => { syncLights(); try { localStorage.setItem('hc.lights.v2', JSON.stringify(lightPick)); } catch {} });

const weather = createWeather({ scene, camera, hemi, sun, onText: (t) => { const [clock, ...rest] = t.split(' · '), more = document.createElement('span'); more.textContent = rest.map((r) => ` · ${r}`).join(''); document.getElementById('weather-pill').replaceChildren(clock, more); } });      // 낚시하는 동안에는 시계만 남긴다
const world = buildWorld(scene);
const hc = createHongcheon(scene);
const cl = createChulleong(scene);
const seasonscape = createSeasonscape({ scene, camera, world, hc, weather });
// 지금 있는 곳: 'duchon'(두촌면) 또는 'hongcheon'(홍천읍 군청 앞). 땅 높이와 갈 수 있는 범위가 다르다.
let area = 'duchon';
const FLAT_AREAS = ['hongcheon', 'chulleong', 'fishing', 'festival', 'bazaar', 'gmarket', 'gunchung', 'myfarm', 'miyakgol'];
const HILLY = { yongso: YONGSO, saldun: SALDUN, garyeong: GARYEONG, sutasa: SUTASA, sambong: SAMBONG, garisan: GARISAN, geumhak: GEUMHAK, palbong: PALBONG };      // 땅이 평평하지 않은 9경
const groundH = (x, z) => (HILLY[area] ? HILLY[area].ground(x - HILLY[area].at.x, z - HILLY[area].at.z) : FLAT_AREAS.includes(area) ? 0 : heightAt(x, z));
const resetNotice = hadOldVersion();                    // 옛 버전 저장이 남아 있으면(=이번에 초기화됨) 안내를 한 번 보여 줘요
const save = createSave(getUserId(), () => location.replace('paused.html'));      // 내 농장 기록은 아이디별로 이 브라우저에 저장. 다른 창에서 게임을 열면 이 창은 멈춘다
addEventListener('storage', (e) => { if (e.key === TAB_KEY) save.check(); });
const residence = createResidence(save);                // 입주한 면과 캐릭터(첫 접속 때 군청 ③ 창구에서 고름)
const player = createFarmer(residence.who);
scene.add(player.root);
player.root.position.set(0, heightAt(0, 18), 18);

// ---------- 재배 ----------
const harvestCountEl = document.getElementById('harvest-count');
const farm = createFarm(scene, () => { refreshFarmUI(); saveAllSoon(); }, () => { if (area === 'myfarm' && playing) toast('🌿 밭에 잡초가 났어요! 잡초뽑기로 뽑지 않으면 수확 품질이 한 단계 내려가요', 4200); });
const curR = () => REGIONS.find((x) => x.id === (residence.region ?? 'hongcheon-eup'));      // 돌아갈 곳: 내 면. 입주 전이면 군청 앞(모든 면이 두촌면 지도를 똑같이 써요)
const faceName = () => curR().name;
const bname = (id) => buildingName(faceName(), id);       // 건물 이름 = 내 면 + 건물 종류
const applyFaceNames = () => {
  places.setFace(faceName()); estate.setFace(faceName());
  document.getElementById('coop-title').textContent = `🏪 ${bname('coop')} 종묘사`; document.getElementById('estate-title').textContent = `🏢 ${bname('estate')}`;   // 창 제목도 내 면 이름으로
};
farm.restore(save.data.farm);
// 농사 배움·매력이 생기기 전부터 놀던 사람은 농사 80%·매력 20%에서 시작하고 바뀐 점을 한 번 알린다(news: true 모두, 'charm' 매력만). 새로 온 사람과 첫 퀘스트 중인 사람은 0
{ const had = save.data.growth, old = save.data.quest !== 'on' && !!(residence.region || farm.owned !== START_PLOTS || farm.state.plots.some((p) => p.lv || p.hv));
  farm.growth = readGrowth(had, old);
  if (!had?.charm) save.write({ farm: farm.snapshot(), growth: farm.growth, ...(old ? { news: had && save.data.news !== true ? 'charm' : true } : {}) }); }
const seasonNow = () => gameSeason(Date.now());      // 씨앗과 심기는 지금 계절을 그때그때 본다. weather.season 은 게임을 켰을 때의 풍경
const homes = createHomes(scene, weather.season);
// 집터: 서버가 정해 주기 전(또는 혼자 놀기)에는 저장해 둔 번호, 없으면 아이디로 정한 번호
let mySlot = validSlot(save.data.lot) ? save.data.lot : fallbackSlot(getUserId());
const spawnPoint = () => ({ x: LOTS[mySlot].x + HOME_SPOTS.spawn.x, z: LOTS[mySlot].z + HOME_SPOTS.spawn.z });
const trade = createTrade(farm);
if (Number.isFinite(save.data.points)) trade.wallet.points = Math.max(0, Math.floor(save.data.points));
trade.restore(save.data.listings);
refundTickets(save, trade.wallet);
let lesson = null;        // 따라 하기 중인 일의 상태 { easy, listed, kept, hold: 입질을 멈춰 둘지, sunk·reeled·jerked·tries: 강 루어낚시에서 해 본 것 }
const market = createMarket({
  farm, wallet: trade.wallet, send: (m) => mp.send(m), getRoom: () => mp.marketOn,
  notify: (msg) => toast(msg, 2600), onSold: (text) => { visit('sale'); if (!text.startsWith('🏢')) { finishTodo('list'); finishTodo('paid'); did('paid'); } }, onTraded: (n) => charmText(charmPile(farm.growth.charm, 'sell', n, Date.now())), onLand: () => visit.tally('land'), onListed: (kind) => { visit.tally('list'); if (lesson) lesson.listed = true; did(kind === 'fish' ? 'listfish' : 'list'); finishTodo(kind === 'fish' ? 'fish' : 'list'); }, onChange: () => { refreshHud(); marketUI.render(); if (sheetName === 'price') priceUI.render(); if (sheetName === 'estate') estateUI.render(); if (sheetName === 'gunchung') gunchungUI.render(); saveAllSoon(); },
});
market.restore(save.data.market);
const gear = createGear(trade.wallet);
gear.restore(save.data.fishing);
const snacks = createSnacks({ wallet: trade.wallet });
const stamp = readStamp(save.data.stamp);      // 30일 도장. 이 기능 전부터 놀던 사람도 0칸에서 시작한다
snacks.restore(save.data.snacks);
const marketUI = createMarketUI(market, trade.wallet, document.getElementById('trade-body'), toast);
const places = createPlaces(scene);
const chickenShop = createChicken(scene, player);
const bazaar = createBazaar(scene, createCharacter);
const gmarket = createGMarket(scene, createCharacter);
const gunchung = createGunchung(scene, createCharacter);
const myfarm = createMyFarm(scene);
const estate = createEstate(scene, createCharacter);
applyFaceNames();
const fr = createFishRiver(scene);                       // 홍천강 낚시터(하류·중류·상류)
const fest = createFestival(scene, createCharacter, player, gear);     // 꽁꽁축제 얼음낚시터
const neighborFarms = createNeighborFarms(scene);
const elders = createElders(scene, createCharacter);
const chief = createChief(scene, world.nature);
const coopStaff = createCoopStaff(scene, createCharacter, places.entrances.coopStaff, seasonNow, places.entrances.busDriver);
const owner = createOwner(scene, createCharacter, () => weather.kind, () => { did('owner'); const up = charmFor('owner'); if (up) toast(`💬 주인장과 이야기했어요${up}`, 3000); });
const minimap = createMinimap(document.getElementById('minimap'), document.getElementById('place-tag'), bname);

// 클릭한 곳에 뜨는 목적지 표시
const marker = new THREE.Mesh(
  new THREE.RingGeometry(0.35, 0.55, 24),
  new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false }),
);
marker.rotation.x = -Math.PI / 2;
marker.visible = false;
scene.add(marker);

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  document.body.style.setProperty('--win', `${winHeight(w, h)}px`);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------- 카메라: 캐릭터 둘레를 돌며 바라봄 ----------
// 지구본을 손으로 돌리듯, 화면을 드래그하면 캐릭터를 중심으로 카메라가 빙 돈다.
const CAMERA_VIEWS = [
  { dist: 13, pitch: 0.57, name: '가까이' },
  { dist: 22, pitch: 0.75, name: '멀리' },
  { dist: 7, pitch: 0.35, name: '아주 가까이' },
];
let viewIndex = 0;
let camYaw = Math.PI;                 // 좌우 각도
let camPitch = CAMERA_VIEWS[0].pitch; // 위아래 각도 (클수록 위에서 내려다봄)
let camDist = CAMERA_VIEWS[0].dist;   // 캐릭터와의 거리
const camLook = new THREE.Vector3();
const camGoal = new THREE.Vector3(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let jolt = 0, punch = 0;      // 낚시의 히트처럼 화면이 덜컥하는 세기 0~1, 확 다가간 정도
// 군청 앞 버스 도착 연출: 'bus'(버스 기다림) → 'walk'(내려서 걸음) → 'turn'(평소 시점으로 돌아감) → null. 끝날 때까지 조작을 막아요
let arriving = null, arriveT = 0;
const HC_VIEW = { yaw: Math.PI, pitch: 0.5, dist: 38 };       // 군청 건물이 한눈에 보이게 멀리서
const BUS_VIEW = { yaw: 0.9, pitch: 0.3, dist: 13 };          // 버스 문이 보이는 마당 쪽에서
const TURN_SEC = 1;
function setArriving(v) { arriving = v; arriveT = 0; document.body.inert = !!v; }
function updateArrival(dt) {
  if (arriving === 'walk' && !target) setArriving('turn');
  if (arriving !== 'turn') return;
  arriveT = Math.min(1, arriveT + dt / TURN_SEC);
  const k = arriveT * arriveT * (3 - 2 * arriveT), mix = (key) => BUS_VIEW[key] + (HC_VIEW[key] - BUS_VIEW[key]) * k;
  camYaw = mix('yaw'); camPitch = mix('pitch'); camDist = mix('dist');
  if (arriveT >= 1) setArriving(null);
}
// 강의 세로 화면에서 루어낚시를 하는 동안: 큰 물속 창에 가리지 않게 사람과 강을 화면 위쪽으로 부드럽게 올린다. 0(평소)~1(다 올림)
let lifted = 0;
const liftGoal = () => (document.body.classList.contains('fish-low') && innerHeight >= innerWidth ? 1 : 0);
let catchShow = null;      // 잡은 물고기를 들어 보이는 중 { r, show, t, area, skip, photo }
const catchSkip = document.getElementById('catch-skip');
const GATE_VIEW = { low: 0.13, high: 0.42, far: 6 };      // 홍천 시장에 도착하면 간판이 왼쪽 위 글에 가리지 않게 낮게 보고, 6칸을 걷는 동안 올라간다(낮은 채로 걸으면 손님이 앞을 가린다)
let gateView = false;
function placeCamera(instant) {
  if (gateView) {
    const k = Math.hypot(player.root.position.x - GM_SPAWN.x, player.root.position.z - GM_SPAWN.z) / GATE_VIEW.far;
    if (area === 'gmarket') camPitch = Math.max(camPitch, GATE_VIEW.low + (GATE_VIEW.high - GATE_VIEW.low) * Math.min(1, k));
    if (area !== 'gmarket' || k >= 1) gateView = false;
  }
  if (instant) lifted = liftGoal();
  const lift = lifted * lifted * (3 - 2 * lifted);
  const p = player.root.position;
  const near = catchShow ? zoomAt(catchShow.t) : 0, small = catchShow ? smallOf(catchShow.r.cm) : 0, dist = camDist + (3 - small - camDist) * near, low = camPitch * (1 - LIFT.pitch * lift), pitch = low + (0.06 - low) * near;      // 잡은 물고기를 들어 보일 때 다가간다
  camGoal.set(p.x - Math.cos(camYaw) * 0.14 * near, p.y + 1.2 + (0.03 + 0.27 * small) * near, p.z + Math.sin(camYaw) * 0.14 * near);
  if (instant) camLook.copy(camGoal);
  else camLook.lerp(camGoal, 0.15);
  const cp = Math.cos(pitch);
  const x = camLook.x - Math.sin(camYaw) * cp * dist;
  const z = camLook.z - Math.cos(camYaw) * cp * dist;
  const y = Math.max(camLook.y + Math.sin(pitch) * dist, groundH(x, z) + 1.2); // 땅속으로 안 들어가게
  camera.position.set(x, y, z);
  camera.lookAt(camLook);
  if (jolt > 0) { const n = performance.now() / 1000, j = jolt * jolt * 0.32; camera.translateX(Math.sin(n * 71) * j); camera.translateY(Math.sin(n * 89 + 1) * j); camera.translateZ(-1.6 * j); }
  if (!calm && fishing.lunge) camera.position.lerp(fishing.end, 0.05 * fishing.lunge);      // 드랙이 터지면 고기 쪽으로 쏠린다
  gazeCamera();
  if (lift) camera.setViewOffset(innerWidth, innerHeight, 0, liftPx(innerWidth, innerHeight, camDist, camPitch * (1 - LIFT.pitch)) * lift, innerWidth, innerHeight); else if (camera.view?.enabled) camera.clearViewOffset();
}
// 9경의 특별한 화면: 사람 뒤에서 보던 화면이 다른 눈으로 옮겨간다 (살둔계곡 평상에서 하늘 보기, 용소계곡 협곡 올려다보기, 가령폭포)
const shotNow = () => NINE[area]?.zone.shot?.(NINE[area].walk) ?? null;
const gazeNow = () => { const s = shotNow(); return s?.sky ? s.k : 0; };      // 하늘만 보는 정도. 이때는 사람·반딧불·꽃잎을 숨긴다
const eyeCam = new THREE.PerspectiveCamera();
function gazeCamera() {
  const { k = 0, eye } = shotNow() ?? {}, fov = k ? 50 + (eye.fov - 50) * k : 50 * (1 - punch);
  if (k) {
    const { at } = NINE[area].zone, cp = Math.cos(eye.pitch);
    eyeCam.position.set(at.x + eye.x, eye.y, at.z + eye.z);
    eyeCam.lookAt(eyeCam.position.x + Math.sin(eye.yaw) * cp, eye.y + Math.sin(eye.pitch), eyeCam.position.z + Math.cos(eye.yaw) * cp);
    camera.position.lerp(eyeCam.position, k); camera.quaternion.slerp(eyeCam.quaternion, k);
  }
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

// ---------- 입력 ----------
const keys = new Set();
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};
window.addEventListener('keydown', (e) => {
  if (arriving) return;
  if (KEYMAP[e.code]) stopAutoShop('🚶 자동 이동을 멈췄어요');
  if (KEYMAP[e.code]) { keys.add(KEYMAP[e.code]); cancelTarget(); focusPlot = -1; e.preventDefault(); }
});
window.addEventListener('keyup', (e) => { if (KEYMAP[e.code]) keys.delete(KEYMAP[e.code]); });
window.addEventListener('blur', () => keys.clear());

let target = null, path = [];   // 걸어가는 자리, 그다음에 갈 꺾이는 자리들
let pending = null;       // 걸어간 뒤에 할 일: { i: 밭, kind: 'rocks'|'weeds'|undefined }
let focusPlot = -1;       // 눌러서 고른 밭 칸 (행동 버튼의 대상)
let weedI = -1;           // 잡초뽑기 미니게임 중인 밭 번호(-1이면 아님)
const weedGame = createWeedGame({ onDone: (taps) => {
  const i = weedI; weedI = -1; if (i < 0) return;
  const r = farm.pullWeeds(i, taps); if (r === 'perfect' || r === 'ok') { visit.tally('weed'); did('weed'); }
  if (r === 'perfect') toast('🌿 잡초를 완벽하게 뽑았어요! 품질이 내려가지 않아요', 2600);
  else if (r === 'ok') toast('🌱 적당히 뽑았어요 · 뿌리가 남아 품질이 내려갈 수도 있어요', 3000);
  else if (r === 'fail') toast('😵 잡초가 안 뽑혔어요. 다시 도전해 보세요', 2400);
} });
function startWeed(i) { if (sitting) standUp(); cancelTarget(); keys.clear(); weedI = i; weedGame.open(); }
let busy = null;          // 밭 가는 중(이동 불가): { i, left }
function cancelTarget() { target = null; path = []; pending = null; marker.visible = false; }

// 모든 화면(두촌·농장·낚시터 등) 왼쪽 아래 조이스틱: 엄지로 끌면 그 방향(360도)으로 걷는다. 화면 위쪽 = 앞(시점 기준)
const stick = { x: 0, y: 0, id: null };
let endStick;             // 조이스틱 놓기(인자 없이 부르면 강제로)
const stickOn = () => stick.id !== null && (stick.x || stick.y);
{
  const pad = document.getElementById('fish-pad'), knob = document.getElementById('fish-knob');
  const R = 37;
  const setStick = (e) => {
    const r = pad.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    stick.x = Math.hypot(dx, dy) < 8 ? 0 : dx / R; stick.y = Math.hypot(dx, dy) < 8 ? 0 : dy / R;
    if (stickOn()) { cancelTarget(); focusPlot = -1; }
  };
  endStick = (e) => { if (e && e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; pad.classList.remove('on'); };
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch { /* 합성 이벤트 */ } stick.id = e.pointerId; pad.classList.add('on'); setStick(e); });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) setStick(e); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(ev, endStick);
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
}

// 한 손가락: 짧게 탭 = 걸어가기, 드래그 = 시점 돌리기. 두 손가락 벌리기 = 확대·축소. 마우스 휠도 확대·축소.
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const pointers = new Map();
let gesture = null;
const pinchDistance = () => {
  const [a, b] = [...pointers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y) || 1;
};
canvas.addEventListener('pointerdown', (e) => {
  stopAutoShop('🚶 자동 이동을 멈췄어요');
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) gesture = { sx: e.clientX, sy: e.clientY, moved: false, pinched: false };
  else if (gesture) { gesture.pinched = true; gesture.pinch = pinchDistance(); }
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (!p || !gesture || !playing) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (pointers.size === 1) {
    if (!gesture.moved && Math.hypot(e.clientX - gesture.sx, e.clientY - gesture.sy) > 8) gesture.moved = true;
    if (gesture.moved) {
      camYaw -= dx * 0.006;
      camPitch = clamp(camPitch + dy * 0.005, 0.12, 1.4); gateView = false;
      NINE[area]?.zone.onDrag?.(NINE[area].walk, Math.hypot(dx, dy) / Math.min(innerWidth, innerHeight));      // 금학산: 강줄기 따라 그리기
    }
  } else if (pointers.size === 2) {
    const d = pinchDistance();
    camDist = clamp(camDist * (gesture.pinch / d), 4, 26);
    gesture.pinch = d;
  }
});
function endPointer(e, canTap) {
  const wasTap = canTap && gesture && !gesture.moved && !gesture.pinched && pointers.size === 1;
  pointers.delete(e.pointerId);
  if (wasTap) handleTap(e.clientX, e.clientY);
  if (pointers.size === 0) gesture = null;
}
canvas.addEventListener('pointerup', (e) => endPointer(e, true));
canvas.addEventListener('pointercancel', (e) => endPointer(e, false));
canvas.addEventListener('wheel', (e) => {
  if (!playing) return;
  if (NINE[area]) wheelSpin += Math.sign(e.deltaY) * 0.22;        // 9경 산책에서는 휠로 둘레를 둘러본다
  else camDist = clamp(camDist * (1 + Math.sign(e.deltaY) * 0.1), 4, 40);
  e.preventDefault();
}, { passive: false });

const BOUNDS = { bazaar: BZ_BOUNDS, gmarket: GM_BOUNDS, gunchung: GC_BOUNDS, hongcheon: HC_BOUNDS, chulleong: CL_BOUNDS, myfarm: MF_BOUNDS, festival: FEST_BOUNDS };
const inBounds = (x, z) => { const b = BOUNDS[area]; return b ? x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ : area === 'fishing' ? fr.walkable(x, z, canWade()) : canWalk(x, z); };
// 서 있는 높이: 물속이면 그만큼 잠긴다
const standH = (x, z) => groundH(x, z) - (area === 'duchon' && world.isWater(x, z) ? 0.15 : area === 'fishing' ? fr.sink(x, z) : 0);
// 지금 있는 곳에서 지나갈 수 없는 것들
const solidsNow = () => solidsOf(area, {
  chief: chief.here && !chief.walks && CHIEF_AT,      // 걷는 이장은 길을 막지 않는다
  homes: homes.list(), boxes: farm.state.storage.boxes.length, nature: world.nature, fields: farm.plots.slice(0, farm.owned),
  compost: farm.state.items.compost, mulch: farm.state.items.mulch, stalls: gmarket.stalls, shop: fr.shop, river: fr.solids,
});
function setTarget(x, z) {
  const gate = area === 'duchon' && !elders.greeted && !tutorial.on && eldersDist(x, z) > NEAR_R ? [{ ...elders.center, r: GATE_R, hw: GATE_R, hd: GATE_R, rot: 0 }] : [];      // 인사 전에는 평상 둘레로 돌아서 간다(평상을 누르면 인사할 수 있는 데까지 곧장 간다)
  path = route([...solidsNow(), ...gate], player.root.position, { x, z }, inBounds).map((p) => new THREE.Vector3(p.x, 0, p.z));   // 건물은 돌아서 간다
  const end = path[path.length - 1];
  target = path.shift();
  marker.position.set(end.x, groundH(end.x, end.z) + 0.06, end.z);
  marker.visible = true;
}

const screenAt = (x, y, z) => { const { at } = NINE[area].zone, v = new THREE.Vector3(at.x + x, y, at.z + z).project(camera); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; };      // 9경 안의 자리 → 화면의 자리
function handleTap(cx, cy) {
  if (!playing || busy || weedI >= 0) return;
  if (NINE[area]?.zone.onTap?.(NINE[area].walk, screenAt, cx, cy)) return;      // 팔봉산: 봉우리 깨우기
  chiefGoal = ownerGoal = false;
  if (NINE[area]) { peekWalk(); return; }                       // 9경 산책은 저절로 걷는다
  pointer.set((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);

  // 밭·돌·풀을 눌렀으면: 밭 앞까지 걸어간다. 돌·풀을 눌렀으면 도착해서 바로 갈기 시작
  const plotHit = area === 'myfarm' && raycaster.intersectObjects(farm.meshes.filter((m) => m.visible && m.parent.visible && m.userData.plot < farm.owned), false)[0];
  if (plotHit) {
    const { plot: i, kind } = plotHit.object.userData;
    const v = farm.plots[i];
    cancelTarget();
    focusPlot = i;
    pending = { i, kind };
    setTarget(clamp(plotHit.point.x, v.x - FIELD.w / 2, v.x + FIELD.w / 2), v.z + FIELD.d / 2 + 0.3);
    return;
  }
  focusPlot = -1;
  if (area === 'myfarm') {
    const lk = raycaster.intersectObjects(myfarm.locked.filter((m) => m.visible), false)[0];
    if (lk) { if (save.data.todo && !tutorial.on && !cleanTodo(save.data.todo).includes('land')) goTodo('land'); else needEstate(); return; }      // 처음 사는 사람은 한 단계씩 안내한다
  }

  if (area === 'hongcheon') {
    const bh = raycaster.intersectObjects(hc.root.children, true).find((h) => h.object.userData.spot === 'board');
    if (bh) { cancelTarget(); if (spotNow()?.id === 'notice') spotNow().open(); else setTarget(BOARD_POS.x, BOARD_POS.z + 2); return; }
  }
  if (area === 'duchon' && !tutorial.on && raycaster.intersectObject(owner.root, true).length) {      // 주인장: 가까우면 바로 말하고, 멀면 앞까지 걸어간다
    if (nearOwner()) talkOwner(); else { setTarget(OWNER_AT.x, OWNER_AT.z); ownerGoal = true; }
    return;
  }
  if (area === 'duchon' && chief.here && raycaster.intersectObject(chief.root, true).length) {      // 이장: 가까우면 바로 말하고, 멀면 앞까지 걸어간다
    cancelTarget();
    if (nearChief()) talkChief(); else { setTarget(chief.at.x, chief.at.z); chiefGoal = true; }
    return;
  }
  const board = area === 'bazaar' ? bazaar.board : area === 'gmarket' ? gmarket.board : null;
  if (board && raycaster.intersectObject(board.group, true).length) {          // 시세 게시판·안내원: 가까우면 바로 열고, 멀면 앞까지 걸어간다
    cancelTarget();
    if (Math.hypot(player.root.position.x - board.x, player.root.position.z - board.z) < BOARD_R) setSheet('price');
    else setTarget(board.x, board.z);
    return;
  }
  if (area === 'fishing' || area === 'festival') { tapFishing(); return; }
  const hit = raycaster.intersectObjects(area === 'hongcheon' ? [hc.ground] : area === 'chulleong' ? [cl.ground] : area === 'bazaar' ? [bazaar.ground] : area === 'gmarket' ? [gmarket.ground] : area === 'gunchung' ? [gunchung.ground] : area === 'myfarm' ? [myfarm.ground] : world.groundMeshes)[0];
  if (!hit) return;
  const p = hit.point;
  if (area === 'duchon' && !canWalk(p.x, p.z)) { toast('🌲 그쪽은 산이 깊어 갈 수 없어요'); return; }
  cancelTarget();
  setTarget(p.x, p.z);
}

// ---------- 낚시터 누르기 ----------
// 강: 물을 누르면 던지고 땅을 누르면 걷는다(웨이더를 입었으면 물도 걷고, 던지기는 버튼으로) / 꽁꽁낚시터: 얼음구멍을 누르면 던지고 얼음을 누르면 걷는다
function tapFishing() {
  if (raycaster.intersectObject(player.root, true).length) {      // 캐릭터를 누르면 헤드랜턴 켜고 끄기
    if (gear.owned.headlamp > 0) { lampOn = !lampOn; toast(lampOn ? '🔦 헤드랜턴을 켰어요 (바라보는 쪽을 비춰요)' : '🔦 헤드랜턴을 껐어요', 1600); }
    else toast('🔦 헤드랜턴이 없어요. 낚시터 매점에서 살 수 있어요', 2000);
    return;
  }
  if (fishing.busy || fishing.active) return;
  const q = player.root.position;
  if (area === 'fishing') {
    const wh = raycaster.intersectObjects([fr.water], false)[0];
    if (wh && !gear.wadersOn) { const a = aimRiver(wh.point.x, wh.point.z); if (a.ok) fishing.castTo(a.x, a.z); else toast(a.msg, 2400); return; }
  }
  const gh = raycaster.intersectObjects([area === 'fishing' ? fr.ground : fest.ground], false)[0];
  if (!gh) return;
  const p = gh.point;
  if (area === 'festival') {
    const hole = fest.holes.reduce((b, h) => (Math.hypot(h.x - p.x, h.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? h : b));
    if (Math.hypot(hole.x - p.x, hole.z - p.z) < 0.9) { if (hole.npc >= 0) toast('🧊 다른 낚시꾼이 앉은 자리예요', 1800); else if (Math.hypot(hole.x - q.x, hole.z - q.z) > 3.6) toast('🧊 구멍 가까이 가서 눌러 주세요', 1800); else sitAtHole(hole); return; }
    if (!fest.walkable(p.x, p.z)) return;
  } else if (!fr.walkable(p.x, p.z, canWade())) { toast(canWade() || !fr.inWater(p.x, p.z, 0.5) ? '🌲 그쪽으로는 더 갈 수 없어요' : gear.wadersOn ? NO_LAMP : gear.owned.waders > 0 ? '🥾 웨이더를 입으면 물에 들어가요<br>🥾 버튼을 누르세요' : '🥾 물에 들어가려면 웨이더가 필요해요<br>매점에서 살 수 있어요', 2600); return; }
  cancelTarget(); setTarget(p.x, p.z);
}
function aimRiver(x, z) {
  const q = player.root.position;
  if (!fr.inWater(x, z)) return { ok: false, msg: '🌊 강이 아닌 곳에는 던질 수 없어요. 강을 눌러 보세요' };
  if (Math.hypot(x - q.x, z - q.z) < 2.5) return { ok: false, msg: '🎣 너무 가까워요. 조금 더 먼 곳을 눌러 보세요' };
  if (!fr.atShore(q.x, q.z)) return { ok: false, msg: '🎣 강가로 가까이 가서 던져 보세요' };
  if (Math.hypot(x - q.x, z - q.z) > 30) return { ok: false, msg: '🎣 너무 멀어요. 조금 더 가까운 곳을 눌러 보세요' };
  return { ok: true, x, z };
}
function aimHole(h) {
  const q = player.root.position;
  if (h.npc >= 0) return { ok: false, msg: '🧊 다른 낚시꾼이 쓰고 있는 구멍이에요' };
  if (Math.hypot(h.x - q.x, h.z - q.z) > 3.6) return { ok: false, msg: '🧊 구멍 가까이 가서 던져 보세요' };
  return { ok: true, x: h.x, z: h.z };
}
// 버튼으로 던질 때: 강은 바라보는 쪽 물, 얼음은 가장 가까운 빈 구멍
function aimButton(power = 1) {
  const q = player.root.position;
  if (area === 'festival') return seatHole ? { ok: true, x: seatHole.x, z: seatHole.z } : { ok: false, msg: '🧊 빈 구멍 옆에서 🪑 자리 앉기를 먼저 눌러 주세요' };
  const f = player.root.rotation.y;
  const at = (d) => [q.x + Math.sin(f) * d, q.z + Math.cos(f) * d], d = castReach(power, (r) => fr.inWater(...at(r)));
  if (d) return aimRiver(...at(d));
  if (power < CAST.full) return { ok: false, msg: '🌊 물에 닿지 않았어요. 힘을 조절해 다시 던져 보세요' };
  return { ok: false, msg: '🌊 강 쪽을 바라보고 던져 주세요' };
}

// ---------- 이동 ----------
const SPEED = 5;     // 걷는 빠르기 (장터 간식을 먹으면 잠깐 빨라져요: snacks.speedMul)
const move = new THREE.Vector3();
let facing = 0;
let sitting = false;      // 의자에 앉아 있는 중
function sitDown() {
  const c = homes.spot('chair'); if (!c) return;
  cancelTarget(); keys.clear();
  player.root.position.set(c.x, groundH(c.x, c.z), c.z + 0.05);
  facing = 0; player.root.rotation.y = 0;                          // 의자는 +z 쪽을 보고 있다
  sitting = true; player.sit(true);
}
let seatHole = null, holeView = null;      // 꽁꽁축제: 내가 앉은 얼음구멍 · 앉기 전 화면
function sitAtHole(h) {
  cancelTarget(); keys.clear(); fishing.reset();
  player.root.position.set(h.x, 0, h.z + 1.2);
  facing = Math.PI; player.root.rotation.y = Math.PI;              // NPC처럼 구멍을 바라보고 앉는다
  if (seatHole) seatHole.mine = false;
  seatHole = h; h.mine = true; sitting = true; player.sit(true); player.setTool?.('rod');
  holeView ??= { yaw: camYaw, pitch: camPitch, dist: camDist }; camYaw = facing + 0.95; camPitch = 0.66; camDist = 5.8;      // 구멍의 찌가 보이게 어깨너머로 다가간다
  toast('🪑 자리에 앉았어요. 🎣 버튼을 누르고 있으면 미끼가 내려가요', 3000);
}
// 홍천치킨이나 꽁꽁축제 시장의 테이블에 앉아 메뉴판을 연다. 테이블과 얼굴이 함께 보이게 화면을 돌렸다가 일어나면 되돌린다
let tableView = null, tableShop = null;      // 앉기 전 화면 · 앉은 가게의 메뉴(홍천치킨이면 null)
const seatedAt = () => [chickenShop, fest.market].find((d) => d.seated);      // 지역이 먼저 바뀐 뒤 일어나는 때가 있어 area 로 고르지 않는다
function sitAtTable(shop, i) {
  const { seat } = shop.tables[i];
  if (mp.seatTaken(seat.x, seat.z)) { toast('🪑 다른 분이 앉아 있어요. 옆 테이블에 앉아 주세요', 1800); return; }
  cancelTarget(); keys.clear();
  player.root.position.set(seat.x, groundH(seat.x, seat.z), seat.z);
  facing = shop.facing; player.root.rotation.y = facing;
  sitting = true; player.sit(true); shop.sit(i); tableShop = shop.shopOf?.(i) ?? null;
  tableView = { yaw: camYaw, pitch: camPitch, dist: camDist };
  camYaw = facing + Math.PI + 0.6; camPitch = 0.42; camDist = 5.5;
  setSheet('chicken');
}
function leaveTable() {
  const shop = seatedAt(); if (!shop) return;
  shop.leave(); if (sheetName === 'chicken') setSheet(null);
  camYaw = tableView.yaw; camPitch = tableView.pitch; camDist = tableView.dist;
}
function standUp() { if (!sitting) return; sitting = false; player.sit(false); leaveTable(); if (seatHole) { seatHole.mine = false; seatHole = null; fishing.reset(); camYaw = holeView.yaw; camPitch = holeView.pitch; camDist = holeView.dist; holeView = null; } }

// ---------- 이장: 처음 온 사람에게 인사하고, 그 뒤로는 눌렀을 때만 말한다 ----------
let hello = null;         // 첫인사 중 { at: 몇 번째 말, lines, who }. 말과 순서는 chief-talk.js, tutorial-steps.js
let chiefGoal = false;    // 이장을 눌러 걸어가는 중
let ownerGoal = false;    // 주인장을 눌러 걸어가는 중
const nearOwner = () => area === 'duchon' && owner.dist(player.root.position) < OWNER_R;
function talkOwner() { const p = player.root.position; cancelTarget(); keys.clear(); standUp(); facing = Math.atan2(OWNER_AT.x - p.x, OWNER_AT.z - p.z); owner.talk(); }
function updateOwner(dt) {
  if (ownerGoal && (!target || nearOwner())) { ownerGoal = false; if (nearOwner()) talkOwner(); }
  owner.update(dt, playing && area === 'duchon' && !sheetName && !tutorial.on && !caught ? player.root.position : null, area === 'duchon');
}
const chiefDist = () => Math.hypot(player.root.position.x - chief.at.x, player.root.position.z - chief.at.z);
const nearChief = () => area === 'duchon' && chief.here && chiefDist() < TALK_R;
// 매력이 오른 만큼을 알림 글로. 오르지 않았으면 ''
function charmText(got) {
  if (!got) return '';
  saveAllSoon(); if (sheetName === 'growth') growthUI.render();
  return `<br>💛 매력 <b>+${got}점</b> (지금 ${pctOf(farm.growth.charm)}%)`;
}
const charmFor = (what) => charmText(charmOnce(farm.growth.charm, what, Date.now()));
function talkChief() { visit.tally('chief'); did('chief'); const p = player.root.position; standUp(); facing = Math.atan2(chief.at.x - p.x, chief.at.z - p.z); chief.talk(); const up = save.data.quest !== 'on' && charmFor('chief'); if (up) toast(`💬 이장님과 이야기했어요${up}`, 3000); }
function updateChief(dt) {
  if (chiefGoal && (!target || chiefDist() < 2.4)) { chiefGoal = false; if (nearChief()) { cancelTarget(); talkChief(); } }
  chief.setRegion(residence.region); chief.update(dt, save.data.quest === 'on', playing && area === 'duchon' ? player.root.position : null, chiefGoal);
}

// ---------- 평상 어르신: 인사하기 전에는 가까이 지나갈 수 없다 ----------
let nearElders = false;   // 인사 구역 안에 있는 중
function eldersDist(x, z) { return elders.distance(x, z); }
const needGreeting = () => playing && area === 'duchon' && !elders.greeted && nearElders;
function greetElders() {
  elders.greet(); player.bow(2.4); player.holdBow(false);
  if (!chief.here) did('chief');      // 이장이 없는 면
  const up = charmFor('greet'); toast(`🙇 안녕하세요, 어르신! 이제 지나가도 돼요${up}`, up ? 3200 : 2200);
}
// 인사한 뒤 곁을 지나가다 가끔 붙잡힌다: 한동안(랜덤) 못 움직이고 이야기를 듣다가, 정중히 인사하고 빠져나온다
let caught = null;        // { left: 남은 초, heard: 이야기를 끝까지 들었는지 }
let caughtOnce = false;   // 처음 붙잡힐 때는 첫 이야기부터 들려준다
let catchCool = 0, catchZone = false;
const escapeBox = document.createElement('div');
escapeBox.className = 'escape-box hidden';
escapeBox.innerHTML = '<b>자리를 어떻게 피할까요?</b>';
ESCAPES.forEach((text, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = `${i + 1}. ${text}`;
  b.addEventListener('click', () => tryEscape(i));
  escapeBox.appendChild(b);
});
document.body.appendChild(escapeBox);
// 선택지를 고르면: 어떤 말이든 확률로 풀려나고, 아니면 다시 붙잡힌다
function tryEscape(i) {
  if (!caught || caught.left > 0) return;
  const free = Math.random() < FREE_CHANCE;
  if (free) { escapeBox.classList.add('hidden'); releaseCaught(); return; }
  caught.left = caughtSeconds(); escapeBox.classList.add('hidden');
  elders.shout(GRAB_AGAIN); elders.startStory(); player.bow(0.6);
  toast(`😠 "${GRAB_AGAIN}" 다시 붙잡혔어요`, 2600);
}
// 이야기를 듣는 도중에는 언제든 빠져나갈 수 있다(벌 없음). 끝까지 들으면 매력이 오른다
function releaseCaught() {
  if (!caught) return;
  caught = null; catchCool = CATCH_COOLDOWN; escapeBox.classList.add('hidden');
  elders.endStory(); player.bow(2.2); player.holdBow(false);
  toast('🙇 정중히 인사드리고 자리를 빠져나왔어요', 2400);
}
function updateElderGate(dt) {
  const p = player.root.position;
  catchCool = Math.max(0, catchCool - dt);
  if (caught && !(playing && area === 'duchon')) { caught = null; elders.endStory(); escapeBox.classList.add('hidden'); }
  escapeBox.classList.toggle('hidden', !(caught && caught.left <= 0 && !sheetName));
  if (caught) {
    caught.left = Math.max(0, caught.left - dt);
    if (!caught.left && !caught.heard) { caught.heard = true; did('story'); const up = charmFor('story'); if (up) toast(`👂 어르신 이야기를 끝까지 들었어요${up}`, 3600); }
    player.holdBow(true);
    facing = Math.atan2(elders.center.x - p.x, elders.center.z - p.z);
  } else if (playing && area === 'duchon' && elders.greeted && !tutorial.on) {
    const inZone = eldersDist(p.x, p.z) < 3.6;
    if (inZone && !catchZone && catchCool <= 0 && Math.random() < CATCH_CHANCE) {
      caught = { left: caughtSeconds() }; cancelTarget(); keys.clear(); standUp();
      elders.startStory(caughtOnce ? -1 : 0); caughtOnce = true;
      toast('😮 어르신이 손을 붙잡으셨어요! 끝까지 들으면 좋아하세요<br>바쁘면 아래 단추로 빠져나가도 돼요', 3600);
    }
    catchZone = inZone;
  } else catchZone = false;
  const near = playing && area === 'duchon' && !tutorial.on && eldersDist(p.x, p.z) < NEAR_R;   // 첫 퀘스트 중에는 어르신이 붙잡지 않는다
  if (near && !nearElders) {
    cancelTarget(); keys.clear();                                 // 다가가면 일단 멈춰 서서 인사드린다
    if (elders.greeted) player.bow(1.8);                          // 이미 인사했으면 목례만
    else toast('🙇 어르신들이 계세요. 먼저 <b>인사</b>를 드려요', 3000);
  }
  nearElders = near;
  player.holdBow(near && !elders.greeted);
  elders.update(dt, playing && area === 'duchon' && eldersDist(p.x, p.z) < 40);
  coopStaff.update(dt, p);
}

function updatePlayer(dt) {
  if (NINE[area]) { walkNine(dt); return; }
  const p = player.root.position;
  if (caught || catchShow) {
    let diff = facing - player.root.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    player.root.rotation.y += diff * Math.min(1, dt * 8);
    cancelTarget(); player.update(dt, 0); return;                  // 붙잡혀서 움직일 수 없다
  }
  if (weedI >= 0) { cancelTarget(); keys.clear(); player.update(dt, 0); return; }   // 잡초뽑기 중엔 못 움직인다
  if (busy) {                                                      // 밭을 다 갈 때까지 못 움직인다
    cancelTarget(); keys.clear();
    const v = farm.plots[busy.i];
    facing = Math.atan2(v.x - p.x, v.z - p.z);
    let diff = facing - player.root.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    player.root.rotation.y += diff * Math.min(1, dt * 8);
    player.update(dt, 0); return;
  }
  if (seatedAt()?.busy) { cancelTarget(); keys.clear(); player.update(dt, 0); return; }      // 먹는 동안에는 앉아 있는다
  if (sitting) { if (keys.size || stickOn() || target) standUp(); else { player.update(dt, 0); return; } }

  // 밭 칸 가까이 왔으면 하려던 일을 한다
  if (pending && fieldDist(farm.plots[pending.i], p) < 0.6) {
    const { i, kind } = pending;
    cancelTarget();
    arrive(i, kind);
  }

  move.set(0, 0, 0);
  // 키보드: 화면 기준 위/아래/왼쪽/오른쪽 (시점을 돌려도 화면 기준)
  const fwd = new THREE.Vector3(Math.sin(camYaw), 0, Math.cos(camYaw));
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  if (keys.has('up')) move.add(fwd);
  if (keys.has('down')) move.sub(fwd);
  if (keys.has('right')) move.add(right);
  if (keys.has('left')) move.sub(right);
  if (stickOn()) { move.addScaledVector(fwd, -stick.y); move.addScaledVector(right, stick.x); }

  if (move.lengthSq() === 0 && target) {
    move.set(target.x - p.x, 0, target.z - p.z);
    if (move.length() < 0.15) { if (path.length) target = path.shift(); else cancelTarget(); move.set(0, 0, 0); }
  }

  let speed01 = 0;
  if (fishing.active) { move.set(0, 0, 0); cancelTarget(); }     // 낚시 중에는 제자리
  if (move.lengthSq() > 0) {
    move.normalize();
    const step = Math.min(SPEED * snacks.speedMul() * dt, target && !keys.size && !stickOn() ? Math.hypot(target.x - p.x, target.z - p.z) : Infinity);
    let nx = p.x + move.x * step, nz = p.z + move.z * step;
    if (area === 'fishing') {
      // 강 속으로는 못 들어간다: 막히면 그대로 서 있고, 한쪽 축으로만 막히면 미끄러지듯 따라 걷는다
      const wd = canWade();
      if (!wd && gear.wadersOn && fr.inWater(nx, nz, 0.5) && performance.now() - lampToldAt > 15000) { lampToldAt = performance.now(); toast(NO_LAMP, 3200); }
      if (!fr.walkable(nx, nz, wd)) { if (fr.walkable(nx, p.z, wd)) nz = p.z; else if (fr.walkable(p.x, nz, wd)) nx = p.x; else { nx = p.x; nz = p.z; cancelTarget(); } }
    } else if (BOUNDS[area]) {
      const b = BOUNDS[area];
      nx = clamp(nx, b.minX, b.maxX); nz = clamp(nz, b.minZ, b.maxZ);
    } else {
      [nx, nz] = keepIn(nx, nz);
      // 인사 전에는 평상 안쪽으로 못 들어가고, 안에 있으면 바깥쪽으로만 움직일 수 있다
      if (!elders.greeted && !tutorial.on) {
        const dOld = eldersDist(p.x, p.z), dNew = eldersDist(nx, nz);
        if (dNew < GATE_R && dNew < dOld + step * 0.3) { nx = p.x; nz = p.z; cancelTarget(); }
      }
    }
    // 건물·책상·좌판·나무는 뚫고 지나가지 못하고 옆으로 미끄러진다
    [nx, nz] = walkStep(solidsNow(), p.x, p.z, nx, nz);
    if (area === 'fishing' && !fr.walkable(nx, nz, canWade())) { nx = p.x; nz = p.z; }   // 매점 벽에 밀려 물에 빠지지 않게
    if (target && Math.hypot(nx - p.x, nz - p.z) < step * 0.05) cancelTarget();        // 더 못 가는 자리면 그만 걷는다
    p.x = nx; p.z = nz;
    facing = Math.atan2(move.x, move.z);
    speed01 = 1;
  }
  let diff = facing - player.root.rotation.y;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  player.root.rotation.y += diff * Math.min(1, dt * 12);
  p.y = standH(p.x, p.z);
  player.update(dt, speed01);

  sunFollow(p);
}
function sunFollow(p, [x, y, z] = [20, 30, 12]) { sun.position.set(p.x + x, p.y + y, p.z + z); sun.target.position.copy(p); }

// ---------- 재배 창 ----------
const farmPanel = document.getElementById('farm-panel');
const cropList = document.getElementById('crop-list');
const farmHint = document.getElementById('farm-hint');

// 내 농장·포인트를 5초마다, 동작 직후, 그리고 창을 닫거나 숨길 때 저장
function saveAll() { save.write({ farm: farm.snapshot(), growth: farm.growth, stamp, lot: mySlot, points: trade.wallet.points, listings: [], market: market.snapshot(), meals: chickenUI.eaten, snacks: snacks.eaten, fishing: gear.snapshot() }); }
let saveTimer = 0;
function saveAllSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(saveAll, 300); }
setInterval(saveAll, 5000);
// 장터: 장이 열렸는지, 올라온 물건이 좌판에 보이는지 1초마다 맞추고, 장터에 있으면 8초마다 목록을 새로 받는다
function syncBazaar() {
  const c = market.fairClock();
  bazaar.setOpen(c.open, `${untilText(c.ms)} 뒤 열려요`);
  bazaar.setStalls(market.itemsOf('fair'), market.rent);
  gmarket.setStalls(market.itemsOf('general'));
  if (sheetName === 'trade' && area !== 'bazaar' && area !== 'gmarket') setSheet(null);   // 장터 맵을 벗어나면 거래 창을 닫는다
  if (sheetName === 'price' && area !== 'bazaar' && area !== 'gmarket') setSheet(null);
  if (sheetName === 'gunchung' && area !== 'gunchung') setSheet(null);
  if (playing && (area === 'bazaar' || area === 'gmarket' || area === 'gunchung') && Date.now() - lastBazaarPull > 8000) { lastBazaarPull = Date.now(); market.refresh(); }
}
let lastBazaarPull = 0;
setInterval(syncBazaar, 1000);
setInterval(() => { const look = farmLook(farm.state, Date.now() / 1000); mp.sendFarm(look); neighborFarms.set('me', mySlot, look); }, 1000);   // 집 앞 밭에도 내 첫 밭 모습을 보여 준다   // 내 밭 모습을 이웃에게 (바뀐 때만 전송)
addEventListener('pagehide', saveAll);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveAll(); });

function refreshHud() {
  harvestCountEl.textContent = Object.keys(CROPS).reduce((n, id) => n + farm.stock(id), 0);
  document.getElementById('points').textContent = trade.wallet.points;
}
let seedPick = 'corn';
function refreshFarmUI() {
  refreshHud();
  const { seeds, items, storage } = farm.state;
  const tools = ['hoe', 'fork', 'shovel'].filter((id) => items[id]).map((id) => `${TOOL_NAME[id]} ${items[id]}개`).join(' · ') || '없음 (맨손)';
  const lines = [
    ['👒', '밀짚모자', '착용 중 (기본 지급)'],
    ...Object.entries(CROPS).map(([id, c]) => [c.emoji, `${c.name}씨앗${id === seedChoice() ? ' ✔ 심을 씨앗' : ''}`, `${seeds[id]}개 · ${isInSeason(id, seasonNow()) ? '지금 심을 수 있어요' : `${c.seasons.map((s) => SEASON_KO[s]).join('·')}에 심어요`}`]),
    ['💩', '퇴비', `${items.compost}개`],
    ['⬛', '멀칭 비닐', `${items.mulch}개`],
    ['⛏️', '도구', tools],
    ['📦', '보관함', `박스 ${storage.boxes.length}개 · ` + Object.entries(CROPS).map(([id, c]) => `${c.name} ${farm.stock(id)}개`).join(' · ')],
  ];
  const seedIds = Object.keys(CROPS);
  cropList.replaceChildren(...lines.map(([emoji, name, text], n) => {
    const row = document.createElement('div'); row.className = 'trow';
    const sid = seedIds[n - 1];
    if (sid && seeds[sid] > 0 && isInSeason(sid, seasonNow())) { row.style.cursor = 'pointer'; row.onclick = () => { seedPick = sid; refreshFarmUI(); }; }
    row.innerHTML = `<span class="emoji">${emoji}</span><div><b>${name}</b><small>${text}</small></div>`;
    return row;
  }));
}

// ---------- 농사 행동 ----------
const sound = createSound();          // 마을·장터·강 음악과 효과음
const DIG_FIRST = 0.67, DIG_EVERY = 0.9;   // 괭이가 땅에 닿는 때(초). character.js 의 밭 가는 동작과 맞춘다
const actBtn = document.getElementById('act-btn');
// 농사 재료(퇴비·멀칭 비닐·씨앗 등)가 없으면 안내 뒤 두촌농협으로 자동으로 걸어가요. 화면을 터치하면 자동 이동이 멈춰요.
let autoShopTimer = null, autoShopWalking = false;
function stopAutoShop(msg) {
  const was = autoShopTimer !== null || autoShopWalking;
  clearTimeout(autoShopTimer); autoShopTimer = null;
  if (autoShopWalking) { autoShopWalking = false; cancelTarget(); }
  if (was && msg) toast(msg, 1800);
}
// 가야 할 곳(농협·부동산)으로 안내한 뒤 자동으로 걸어가요. 개인 농장 안이면 먼저 두촌면으로 나가요
let autoGoal = null;
function autoGo(msg, goal) {
  toast(msg, 3200);
  if (autoShopTimer !== null || autoShopWalking) return;
  autoShopTimer = setTimeout(() => {
    autoShopTimer = null;
    if ((area !== 'duchon' && area !== 'myfarm') || !playing || sheetName || busy || caught) return;
    standUp(); cancelTarget();
    if (area === 'myfarm') leaveMyFarm();           // 농장 밖(두촌면)으로 나간 뒤 걸어가요
    autoGoal = goal;
    const c = goal();
    setTarget(c.x, c.z);
    autoShopWalking = true;
  }, 1800);
}
const needShop = (what) => autoGo(`${what} 없어요.<br><b>${bname('coop')}</b>으로 자동 이동합니다 (화면을 터치하면 멈춰요)`, () => places.entrances.coop);
const needEstate = () => (market.landLack ? toast(`🔒 다음 밭: <b>${market.landLack}</b><br>${howTo(market.landLack)}`, 3200) : autoGo(`🔒 잠긴 밭이에요.<br>밭은 <b>${bname('estate')}</b>에서 구매해야 해요. 자동 이동합니다 (화면을 터치하면 멈춰요)`, () => estate.entrance));

// 🟨 지금 일하는 밭 표시: 밭 가까이 가면 그 밭 둘레에 노란 테두리가 깜빡여요 (행동 버튼도 이 밭 기준)
const joyPad = document.getElementById('fish-pad');
const focusFrame = (() => {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, depthWrite: false, toneMapped: false });      // 농부와 작물 뒤로 가려지고, 밤에도 색이 그대로다
  const bar = (w, d, x, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), m); b.position.set(x, 0, z); b.renderOrder = 5; g.add(b); };
  const w = FIELD.w + 0.5, d = FIELD.d + 0.5, t = 0.09;
  bar(w, t, 0, -d / 2); bar(w, t, 0, d / 2); bar(t, d - t, -w / 2, 0); bar(t, d - t, w / 2, 0);
  g.visible = false; scene.add(g);
  return { g, m };
})();
function updatePlotFocus() {
  const i = playing && !busy && (area === 'myfarm' || area === 'duchon') ? nearPlot() : -1;
  focusFrame.g.visible = i >= 0 && !caught;
  if (i < 0) return;
  const v = farm.plots[i];
  focusFrame.g.position.set(v.x, v.y + 0.23, v.z);
  focusFrame.m.opacity = 0.85 + 0.15 * Math.sin(performance.now() / 220);
}
// 눌러서 고른 밭(가까이 있으면) 또는 가장 가까운 밭. 없으면 -1
function nearPlot() {
  const p = player.root.position;
  const dist = (v) => fieldDist(v, p);
  if (focusPlot >= 0 && dist(farm.plots[focusPlot]) < 0.9) return focusPlot;
  const best = farm.plots.slice(0, farm.owned).reduce((x, y) => (dist(y) < dist(x) ? y : x));
  return dist(best) < 0.9 ? best.i : -1;
}
// 심을 작물: 가진 씨앗 중 지금 계절 것. 없으면 null (다른 계절 씨앗은 그 계절까지 보관한다)
const seedsNow = () => cropsInSeason(seasonNow()).filter((id) => farm.state.seeds[id] > 0);
// (여러 종류를 가졌으면 재배 창의 씨앗 줄을 눌러 고른다)
function seedChoice() {
  const have = seedsNow();
  if (!have.length) return null;
  if (!have.includes(seedPick)) seedPick = have[0];
  return seedPick;
}
// 멀칭을 끝낸 밭 앞에서 씨앗이 2종 이상이면 머리 위에 링을 띄운다 (1종이면 심기 버튼 하나로 충분)
const seedRing = createSeedRing(document.body, (id) => { seedPick = id; });
function updateSeedRing() {
  const have = seedsNow();
  const at = playing && area === 'myfarm' && !busy && have.length > 1 ? nearPlot() : -1;
  if (at < 0 || farm.phase(at) !== 'mulched') return seedRing.hide();
  const sel = seedChoice(), p = player.root.position;
  const v = new THREE.Vector3(p.x, p.y + 3.4, p.z).project(camera);
  seedRing.show(have.map((id) => ({ id, name: CROPS[id].name, emoji: CROPS[id].emoji, n: farm.state.seeds[id], sel: id === sel })),
    (v.x * 0.5 + 0.5) * window.innerWidth, (-v.y * 0.5 + 0.5) * window.innerHeight);
}
function waterToast(n) {
  if (n >= ROT_WATER) return '💧 물을 10번 다 줬어요… 너무 많이 준 것 같아요';
  if (n === ROT_WATER - 1) return `💧 ${n}/${WATER_MAX} · 더 주면 작물이 썩을지도 몰라요`;
  if (n >= 7) return `💧 ${n}/${WATER_MAX} · 물이 조금 많아요`;
  return `💧 물을 줬어요 (${n}/${WATER_MAX})`;
}
const TOOL_NAME = { shovel: '삽', fork: '쇠스랑', hoe: '괭이' };
function startTill(i) {
  if (sitting) standUp();
  cancelTarget(); keys.clear();
  busy = { i, left: farm.tillSeconds(), dig: DIG_FIRST };
}
function arrive(i, kind) {
  if (kind === 'pullweed') {                       // 자라는 동안 난 잡초 뽑기
    if (farm.weedy(i)) startWeed(i);
    return;
  }
  const ph = farm.phase(i);
  if (ph === 'wild') {
    if (kind) startTill(i);
    else toast(`밭을 갈아야 합니다${farm.bestTool() ? '' : '<br>농협에서 도구를 사면 더 빨리 갈아요'}`, 2600);
  } else if (ph === 'cleared' && !farm.state.items.compost) needShop('퇴비가');
  else if (ph === 'composted' && !farm.state.items.mulch) needShop('멀칭 비닐이');
  else if (ph === 'mulched' && !seedChoice()) needShop('지금 심을 씨앗이');
}
// 지금 할 수 있는 일 하나: [버튼 글자, 실행]
// 홍천치킨과 꽁꽁축제 시장의 테이블에서 할 일
function tableAction(tables) {
  const dining = seatedAt();
  if (dining) return dining.busy || sheetName === 'chicken' ? null : [`${tableShop?.menu[0].emoji ?? '🍗'} 더 주문하기`, () => setSheet('chicken')];
  const table = seatHole ? -1 : tables.near(player.root.position);
  return table >= 0 ? ['🪑 자리에 앉기', () => sitAtTable(tables, table)] : null;
}
// 앞에 있는 가게·창구·게시판의 버튼. 넷째 값은 따라 하기 안내가 어느 버튼인지 알아보는 이름이다. 앉아 있거나 버스에서 내리는 동안에는 없다
const spotNow = () => (sitting || arriving ? null : spotAt(SPOTS, area, player.root.position));
function spotAction() {
  const s = spotNow();
  return s && [s.label, () => { cancelTarget(); keys.clear(); s.open(); }, '', s.id];
}
// 버튼은 하나뿐이라 위에서부터 먼저 맞는 것이 나온다: 어르신 → 밭 → 테이블 → 가게 → 의자 → 주인장 → 이장
function currentAction() {
  if (NINE[area]) return NINE[area].walk?.waiting ? [NINE[area].zone.act.label, nineAct] : ['📖 홍천 9경 수첩', () => nineBook.open()];
  if (area === 'festival') return tableAction(fest.market) ?? spotAction();
  if (area !== 'duchon' && area !== 'myfarm') return spotAction();
  if (caught) {
    if (caught.left > 0) return [`🙇 빠져나가기 ${Math.ceil(caught.left)}초`, releaseCaught, 'polite'];
    return null;                                                   // 듣는 시간이 지나면 아래 선택지 창이 뜬다
  }
  if (owner.asking) return null;                                   // 주인장에게 들을 이야기를 고르는 상자가 떠 있다
  if (area === 'duchon' && needGreeting()) return ['🙇 안녕하세요 어르신', greetElders, 'polite'];
  if (busy) return [`⏳ 밭 가는 중… ${Math.ceil(busy.left)}초`, () => {}];
  const i = nearPlot();
  if (i >= 0) {
    const ph = farm.phase(i);
    if (ph === 'wild') return ['⛏️ 밭 갈기', () => startTill(i)];
    if (ph === 'cleared') return ['💩 퇴비 뿌리기', () => { if (!farm.spreadCompost(i)) needShop('퇴비가'); else { visit.tally('compost'); did('till'); player.act('Plant', { rate: 1.3 }); } }];
    if (ph === 'composted') {
      const hit = mulchBroken(farm.state.plots[i], Date.now() / 1000);   // 동물이 망가뜨린 멀칭은 비닐 1장으로 고친다
      return [hit ? '🔧 멀칭 고치기' : '⬛ 멀칭하기', () => { if (!farm.layMulch(i)) needShop('멀칭 비닐이'); else { visit.tally('mulch'); player.act('Plant', { rate: 1.3 }); if (hit) toast('🔧 멀칭을 새로 고쳤어요', 1600); } }];
    }
    if (ph === 'mulched') {
      const id = seedChoice();
      if (!id) return ['🌱 심을 씨앗이 없어요 · 농협으로', () => needShop('지금 심을 씨앗이')];
      const c = CROPS[id];
      return [`🌱 ${c.emoji}${c.name} 심기`, () => {
        if (!farm.plant(i, id, seasonNow())) { needShop('지금 심을 씨앗이'); return; }
        player.act('Plant', { rate: 1.3 });
      }];
    }
    if ((ph === 'planting' || ph === 'growing' || ph === 'ripe') && farm.weedy(i)) return ['🌿 잡초뽑기', () => startWeed(i)];   // 잡초가 났으면 먼저 뽑는다
    if (ph === 'planting' || ph === 'growing') return [`💧 물 주기 (${farm.state.plots[i].crop.water}/${WATER_MAX})`, () => {
      if (farm.water(i)) {
        visit.tally('water'); player.act('Water', { rate: 1.6 });
        const bonus = snacks.useWaterSave() && farm.water(i);   // 찐옥수수·메밀전병 혜택: 한 번 눌러도 두 번 줘요
        toast((bonus ? '🌽 간식 힘! 물이 두 번 줘졌어요<br>' : '') + waterToast(farm.state.plots[i].crop.water), 1800);
      } else toast('물은 더 줄 수 없어요', 1200);
    }];
    if (ph === 'ripe') return [farm.rotten(i) ? '🤢 썩은 작물 치우기' : '🧺 수확하기', () => {
      if (tutorial.on && !tutorial.guide) farm.firstCare(i);
      const box = farm.harvest(i);
      if (box) player.act('Harvest', { rate: 1.3 });
      if (box && !box.rotten) { visit.tally('harvest'); sound.play('harvest'); did((s) => reaped(s, box)); }
      harvestView.show(box);
      if (box && tutorial.on && !tutorial.guide) { questHarvested = true; saveAll(); save.write({ quest: 'done' }); }
      if (box?.rotten) toast(`🤢 물을 너무 많이 줘서 ${CROPS[box.crop].name}이(가) 썩었어요. 보관할 수 없어요`, 3200);
      else if (box) toast(`📦 ${CROPS[box.crop].boxName} 박스를 집 옆에 쌓았어요 (품질 ${GRADES[box.grade]})${box.xp.got ? ` · 🌱 배움 +${box.xp.got}` : ''}${box.grade === 0 ? '<br>🎁 하 품질은 팔 수 없어요. 📦 창고에서 기부해요' : ''}` + (box.landUp ? `<br>${box.landUp === LAND_MAX ? '🎉 축하해요! ' : ''}🌟 땅이 <b>${LAND_GRADES[box.landUp]}</b>이 되어 최상 작물이 더 잘 나와요!` : ''), box.landUp ? 4200 : 2600);
      if (box?.landUp === LAND_MAX) { farm.celebrate(i); player.emote(1); }
      if (box?.xp.rank) setTimeout(() => { growthUI.celebrate(box.xp.rank); sound.play('harvest'); if (!busy) player.emote(1); }, 1500);
      if (box?.xp.full) setTimeout(() => toast('📚 오늘 배울 수 있는 만큼 다 배웠어요. 내일 또 배워요', 3200), box.xp.rank ? 6200 : 2800);
    }];
    return null;
  }
  const chair = homes.spot('chair');
  const p = player.root.position;
  if (area === 'duchon') { const t = tableAction(chickenShop); if (t || chickenShop.seated) return t; }
  const shop = spotAction(); if (shop) return shop;
  if (chair && sitting) return ['🌇 마음 편하게 쉬기', startRest];
  if (chair && Math.hypot(p.x - chair.x, p.z - chair.z) < 1.6) return ['🪑 앉아서 쉬기', startRest];
  if (area === 'myfarm' && Math.hypot(p.x - MF_EXIT.x, p.z - MF_EXIT.z) < 4) return [`🏡 ${faceName()}으로 돌아가기`, leaveMyFarm];
  if (nearOwner() && !tutorial.on) return ['💬 주인장과 이야기', talkOwner];
  if (nearChief() && !tutorial.on) return ['💬 이장님과 이야기', talkChief];
  return null;
}
function startRest() { visit.tally('rest'); did('rest'); if (!sitting) sitDown(); cancelTarget(); keys.clear(); playRest(weather.season); syncBgm(); }

let action = null;
function updateAction(dt) {
  if (busy) {
    if (!playing) busy = null;                                     // 아직 마을에 들어가기 전이면 취소
    else if ((busy.left -= dt) <= 0) {
      const r = farm.till(busy.i); busy = null;
      if (r) sound.play('stone');                                  // 밭의 돌·풀이 치워지는 순간
      if (r?.broke) toast(`💥 ${TOOL_NAME[r.broke]}${r.broke === 'hoe' ? '가' : '이'} 부서졌어요 (남은 ${farm.state.items[r.broke]}개)`, 2800);
    } else if ((busy.dig -= dt) <= 0) { busy.dig += DIG_EVERY; sound.play('till'); }
  }
  // 도구는 밭에 가서 갈아야 할 때만 손에 든다
  const at = playing && area === 'myfarm' ? nearPlot() : -1;
  player.setTool(seatedAt() ? null : area === 'fishing' || area === 'festival' ? 'rod' : at >= 0 && farm.phase(at) === 'wild' ? farm.bestTool() : null);
  player.till(!!busy);
  action = playing ? currentAction() : null;
  actBtn.classList.toggle('hidden', !action);
  if (action && actBtn.textContent !== action[0]) actBtn.textContent = action[0];
  actBtn.classList.toggle('polite', !!action?.[2]);
  actBtn.classList.toggle('wrap', !!action?.[2]?.includes('wrap'));
}
actBtn.addEventListener('click', () => { action?.[1](); actBtn.blur(); });

const tradePanel = document.getElementById('trade-panel');
const ticketPanel = document.getElementById('ticket-panel');
const noticeUI = createNoticeUI(document.getElementById('board-view'), () => {});
const chickenPanel = document.getElementById('chicken-panel');
const estatePanel = document.getElementById('estate-panel');
const gunchungPanel = document.getElementById('gunchung-panel');
const gunchungUI = createGunchungUI(market, trade.wallet, document.getElementById('gunchung-body'), document.getElementById('gunchung-title'), toast,
  { residence, nickname: () => mp.name, goHome: (id) => boardTo(id), onIssued: () => { saveAll(); player.setWho(residence.who); showEmoteFaces(); mp.rejoin(); } });
const estateUI = createEstateUI(farm, market, trade.wallet, document.getElementById('estate-body'), toast);
const snackPanel = document.getElementById('snack-panel');
const snackUI = createSnackUI(snacks, document.getElementById('snack-body'), toast, () => { refreshHud(); saveAllSoon(); }, () => { player.bow(1.2); });
const chickenUI = createChickenUI(trade, document.getElementById('chicken-body'), toast, (id) => { refreshHud(); saveAllSoon(); setSheet(null); const at = seatedAt(); at?.serve(id); if (at) did(at === chickenShop ? 'chicken' : 'snack'); });
chickenUI.restore(save.data.meals);
const shopBody = document.getElementById('shop-body');
const shop = createShop(farm, trade, shopBody, toast, () => { refreshFarmUI(); saveAllSoon(); }, seasonNow);
// 아래 창은 한 번에 하나만 열린다 (재배 / 장터 / 공지 / 터미널)
const namePanel = document.getElementById('name-panel');
const warehousePanel = document.getElementById('warehouse-panel');
const warehouseUI = createWarehouseUI(farm, trade.wallet, document.getElementById('warehouse-body'), (id, n) => {
  if (!farm.takeItem(id, 0, n)) return '';
  did('give');
  const seed = farm.takeGift(trade.wallet.points, seasonNow());
  saveAllSoon();
  toast(`🎁 ${ITEMS[id].name} ${n}개를 우리 면 나눔 창고에 기부했어요. 고마워요!${charmText(charmPile(farm.growth.charm, 'give', n, Date.now()))}${seed ? '<br>🌱 답례로 씨앗 1개·퇴비 1개·비닐 2장을 받았어요' : ''}`, seed ? 4500 : 3000);
  return seed && `🌱 <b>답례를 받았어요: ${CROPS[seed].name}씨앗 1개, 퇴비 1개, 비닐 2장</b><br>🌱 재배로 내 농장에 가서 이 차례로 해요. 밭 갈기 → 퇴비 → 비닐 → 심기 → <b>물 5~6번</b>. 물을 잘 주면 팔 수 있는 작물이 나와요. 남는 비닐 1장은 동물이 망가뜨렸을 때 고치는 데 써요`;
});
const coopPanel = document.getElementById('coop-panel');
const priceUI = createPriceUI(market, document.getElementById('price-body'), seasonNow);
// ---------- 30일 도장 (칸과 셈은 stamp-rules.js) ----------
// 칸 하나를 해냈을 때 부른다. what: 칸 이름, 또는 여러 번 해야 하는 칸을 세는 함수
function did(what) {
  const n = stamp.wait.length;
  if (typeof what === 'function') what(stamp); else mark(stamp, what);
  stampUI.settle(stamp.wait.length > n); saveAllSoon();
}
const stampUI = createStampUI({
  stamp, getName: () => mp.name, hasChief: () => chief.here, toast,
  onPrize: ({ at, points, charm }) => {
    if (at === CELLS.length) return `🎉 ${at}칸을 모두 채웠어요!<br>집 마당에 <b>옥수수 바람개비</b>를 세웠어요`;
    trade.wallet.points += points; charmGift(farm.growth.charm, charm); refreshHud();
    return `🎉 ${at}칸을 채웠어요!<br><b>+${points}P · 💛 매력 +${charm}점</b>`;
  },
  onSave: () => saveAll(), isOpen: () => sheetName === 'stamp', onOpen: () => toggleSheet('stamp'),
  // 낚시·수확·이야기·축하 장면이나 다른 창이 있으면 기다린다
  isFree: () => playing && !riding && !arriving && !entering && !sheetName && !tutorial.on && !busy && !caught && !catchShow && !fishing.active && !owner.asking && !finale.on && !NINE[area] && !isResting() && weedI < 0
    && !document.querySelector('dialog[open], #catch-card:not(.hidden), #harvest-view:not(.hidden), #rank-up:not(.hidden), #board-view:not(.hidden)'),
  isQuiet: () => !toastEl.classList.contains('show'),
  button: document.getElementById('stamp-btn'), body: document.getElementById('stamp-body'), pop: document.getElementById('stamp-pop'), dialog: document.getElementById('cert-dlg'),
});
const growthUI = createGrowthUI({ farm, hasChief: () => chief.here, landsOut: () => market.landsOut, getName: () => mp.name, labels: document.getElementById('labels'), button: document.getElementById('growth-btn'), body: document.getElementById('growth-body'), card: document.getElementById('rank-up') });
const plotStatus = createPlotStatus({ farm, labels: document.getElementById('labels'), seen: () => !!save.data.plotHint, onSeen: () => save.write({ plotHint: true }) });
document.getElementById('growth-btn').addEventListener('click', () => toggleSheet('growth'));
document.getElementById('growth-close').addEventListener('click', () => setSheet(null));
const SHEETS = { stamp: document.getElementById('stamp-panel'), growth: document.getElementById('growth-panel'), todo: document.getElementById('todo-panel'), price: document.getElementById('price-panel'), coop: coopPanel, warehouse: warehousePanel, farm: farmPanel, trade: tradePanel, ticket: ticketPanel, region: document.getElementById('region-panel'), name: namePanel, chicken: chickenPanel, estate: estatePanel, gunchung: gunchungPanel, snack: snackPanel, fish: document.getElementById('fish-panel'), fishshop: document.getElementById('fishshop-panel') };
// 제목 화면 설정과 게임 안 설정이 같은 값을 읽고 바꾼다
const SOUND_ROW = { get: () => !muted, set: (on) => setMuted(!on) };
const QUALITY_ROW = { options: Object.entries(QUALITY).map(([id, q]) => ({ id, name: q.name })), get: () => quality, set: setQuality };
let sheetName = null;
function setSheet(name) {
  sheetName = name;
  if (name !== 'estate') mp.ledger(false);
  for (const [k, el] of Object.entries(SHEETS)) el.classList.toggle('hidden', k !== name);
  if (name === 'region') renderRegions();
  if (name === 'growth') growthUI.render();
  if (name === 'todo') todo.render();
  if (name === 'stamp') stampUI.render();
  if (name === 'coop') shop.open();
  document.body.classList.toggle('sheet-open', !!name);
  document.getElementById('fish-hud').style.visibility = name ? 'hidden' : '';     // 스타일 파일이 옛 것이어도 낚시 버튼이 창을 가리지 않게
  if (name === 'farm') { farmHint.textContent = '내 개인 농장의 밭 앞에 서면 아래에 할 일 버튼이 떠요.'; refreshFarmUI(); }
  if (name === 'trade') {
    const general = area === 'gmarket';
    document.getElementById('trade-title').textContent = general ? '🛒 일반 시장' : '🧺 5일장 장터';
    document.getElementById('trade-note').textContent = general ? '일반 시장은 언제나 열려 있고 누구나 좌판에 팔 수 있어요. 시세까지 받을 수 있지만 5일장보다 천천히 팔려요. 포인트는 진짜 돈이 아니에요.' : '5일장은 닷새마다 저녁 6시부터 30분 열려요(한국 시간). 팔려면 홍천군청에서 이번 회차 좌판을 신청해야 해요. 포인트는 진짜 돈이 아니에요.';
    marketUI.render(); market.refresh();
  }
  if (name === 'price') { priceUI.show(market.venue); market.refresh(); }
  if (name === 'gunchung') { gunchungUI.render(); market.refresh(); }
  if (name === 'warehouse') warehouseUI.render();
  if (name === 'chicken') {
    chickenUI.render(tableShop);
    document.getElementById('chicken-title').textContent = tableShop?.title ?? '🍗 홍천치킨';
    document.getElementById('chicken-note').hidden = !!tableShop;
  }
  if (name === 'estate') { mp.ledger(true); estateUI.render(); market.refresh(); }   // 부동산 장부는 장터 방에 있어서 마을에서는 장부 전용 연결을 잠깐 연다
  if (name === 'snack') snackUI.render();
  if (name === 'fish') fishUI.render();
  if (name === 'fishshop') fishShop.render();
}
const toggleSheet = (name) => setSheet(sheetName === name ? null : name);
// 설정 창 하나를 첫 화면과 게임 안에서 함께 쓴다
const settingsDlg = document.getElementById('settings-dlg'), settingsBtn = document.getElementById('btn-settings');
function openSettings(inGame, credits = false) {
  settingsDlg.classList.toggle('in-game', inGame);
  settingRows(settingsDlg, SOUND_ROW, QUALITY_ROW); if (inGame) lightUI.render();
  const src = settingsDlg.querySelector('.src'); src.open = credits;
  settingsDlg.showModal(); settingsDlg.scrollTop = 0;
  if (credits) { src.scrollIntoView(); src.firstElementChild.focus({ preventScroll: true }); }
}
// 날씨 알약: 누르면 자료 출처가 열린다. 여기서 끌기 시작하면 화면 끌기로 넘겨 시점이 돈다
{ const pill = document.getElementById('weather-pill'); let from = null;
  pill.addEventListener('click', () => { if (document.body.classList.contains('fish-focus')) return; setSheet(null); openSettings(true, true); });
  pill.addEventListener('pointerdown', (e) => { from = e; });
  pill.addEventListener('pointermove', (e) => {
    if (from?.pointerId !== e.pointerId || !e.buttons || Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY) <= 8) return;
    from = null; canvas.dispatchEvent(new PointerEvent('pointerdown', e)); if (gesture) gesture.moved = true;
  }); }
settingsBtn.innerHTML = GEAR_ICON;
settingsBtn.addEventListener('click', () => { setSheet(null); openSettings(true); });
settingsDlg.addEventListener('keydown', (e) => e.stopPropagation());      // 창에서 누른 방향키·스페이스로 농부가 움직이거나 낚싯줄을 던지지 않게
settingsDlg.addEventListener('click', (e) => {      // 바깥을 눌러도 닫힌다. 창 안의 빈 곳은 그대로 둔다
  const r = settingsDlg.getBoundingClientRect(), out = e.target === settingsDlg && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
  if (out || e.target.closest('.x')) settingsDlg.close();
});
document.getElementById('todo-close').addEventListener('click', () => setSheet(null));
document.getElementById('stamp-close').addEventListener('click', () => setSheet(null));
document.getElementById('farm-close').addEventListener('click', () => setSheet(null));
document.getElementById('warehouse-close').addEventListener('click', () => setSheet(null));
document.getElementById('trade-close').addEventListener('click', () => setSheet(null));
document.getElementById('price-close').addEventListener('click', () => setSheet(null));
document.getElementById('coop-close').addEventListener('click', () => setSheet(null));
document.getElementById('ticket-close').addEventListener('click', () => setSheet(null));
document.getElementById('chicken-close').addEventListener('click', () => setSheet(null));
document.getElementById('estate-close').addEventListener('click', () => setSheet(null));
document.getElementById('gunchung-close').addEventListener('click', () => setSheet(null));
document.getElementById('snack-close').addEventListener('click', () => setSheet(null));
document.getElementById('fish-close').addEventListener('click', () => setSheet(null));
document.getElementById('fishshop-close').addEventListener('click', () => setSheet(null));
document.getElementById('name-close').addEventListener('click', () => setSheet(null));

// ---------- 친구와 만나기 ----------
const mpPill = document.getElementById('mp-pill');
const mpState = document.getElementById('mp-state');
const nameInput = document.getElementById('name-input');
const esc = (t) => String(t).replace(/[<>&"]/g, '');
const MP_TEXT = { solo: '혼자 놀기', connecting: '연결 중…', online: '', full: '이 마을이 가득 찼어요(혼자 놀기)', other: '다른 창에서 접속했어요' };
// 화면 왼쪽 위 장소 이름. 마을(두촌면·홍천읍)에서는 "두촌면 1채널"처럼 내 채널을 함께 보여 줘요
let placeBase = faceName(), myChannel = null;
const placeEl = document.getElementById('place-name');
function showPlace(base) {
  if (base !== undefined) placeBase = base;
  const t = (area === 'duchon' || area === 'hongcheon') && myChannel ? `${placeBase} ${myChannel}채널` : placeBase;
  if (placeEl.textContent !== t) placeEl.textContent = t;
}
function showMp({ status, count, name, channel }) {
  myChannel = channel ?? null; showPlace();
  const t = status === 'online' ? (count > 1 ? `${count}명 접속 중` : '나 혼자 있어요') : MP_TEXT[status] || '';
  mpPill.textContent = `👥 ${name} · ${t}`;
  mpState.innerHTML = status === 'online' ? `지금 이 마을 <b>${channel ?? 1}채널</b>에 <b>${count}명</b>이 있어요(한 채널에 최대 10명, 5일장에서는 모든 채널 사람을 만나요). 친구에게 이 게임 링크를 보내 같은 지역에 들어오면 만날 수 있어요.`
    : status === 'solo' ? '지금은 혼자 놀기예요. 친구와 만나는 서버에 연결되지 않았어요.' : esc(MP_TEXT[status] || '');
}
// 서버가 다른 자리를 정해 주면 집과 밭을 옮긴다. 아직 옛 집터에 서 있으면 함께 옮긴다. 이장의 첫인사를 듣는 중이면 이장 앞에서 자리만 바꾼다
function moveHome(slot) {
  if (!validSlot(slot) || slot === mySlot) return;
  const p = player.root.position;
  const greeting = hello?.at < 2, atHome = greeting || area === 'duchon' && Math.hypot(p.x - LOTS[mySlot].x, p.z - LOTS[mySlot].z) < 7;
  mySlot = slot; homes.set('me', slot, mp.name);
  if (atHome) { const to = greeting ? helloSpot(slot) : spawnPoint(); cancelTarget(); p.set(to.x, groundH(to.x, to.z), to.z); if (greeting) facing = Math.atan2(CHIEF_AT.x - to.x, CHIEF_AT.z - to.z); placeCamera(true); }
  saveAll();
}
const mp = createMultiplayer({
  scene, getGround: () => standH, onToast: toast,
  onStatus: (st) => { showMp(st); homes.set('me', mySlot, st.name); },
  lot: () => mySlot, who: () => residence.who, rank: () => rankOf(farm.growth), onLot: moveHome,
  onHome: (id, slot, name) => { if (validSlot(slot) && slot !== mySlot) homes.set(id, slot, name); },
  onHomeGone: (id) => { homes.remove(id); neighborFarms.drop(id); },
  onOpen: () => market.sync(), onMarket: (d) => market.onMessage(d),
  onFarm: (id, slot, look) => { if (validSlot(slot) && slot !== mySlot && typeof look === 'string') neighborFarms.set(id, slot, look); },
});
const visit = createVisit(mp.server, mp.id);      // 접속자 수 세기 (관리자만 본다)
for (const [k, name] of [['plant', 'plant'], ['buyPlots', 'land']]) { const run = farm[k]; farm[k] = (...a) => { const ok = run(...a); if (ok) { visit.tally(name); did(name); } return ok; }; }      // 심기와 밭 사기는 된 것만 센다
homes.set('me', mySlot, mp.name);
showMp({ status: mp.enabled ? 'connecting' : 'solo', count: 1, name: mp.name });
mpPill.addEventListener('click', () => { nameInput.value = mp.name; toggleSheet('name'); });
document.getElementById('name-form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (mp.rename(nameInput.value)) { toast(`이름이 <b>${esc(mp.name)}</b>(으)로 바뀌었어요`); setSheet(null); }
  else toast('그 이름은 쓸 수 없어요. 글자·숫자 8자 이내로, 다른 이름을 입력해 주세요');
});

// ---------- 지역 창: 내 면, 홍천군청, 9경 수첩 ----------
const hud = document.getElementById('hud');
let playing = false;
let entering = null;      // 시작하기를 누른 뒤의 로딩화면(enter-view.js). 뒤에서는 이미 마을에 들어와 있다
const goHomeBtn = document.getElementById('go-home'), goOfficeBtn = document.getElementById('go-office');
function renderRegions() {
  const name = residence.info?.name, atHome = area === 'duchon', atOffice = area === 'hongcheon' || area === 'gunchung';
  goHomeBtn.innerHTML = `🏡 ${name ?? '내 면'}<small>${!name ? '군청에서 주민등록을 하면 갈 수 있어요' : atHome ? '지금 여기예요' : '우리 집 앞으로 가요'}</small>`;
  goHomeBtn.disabled = !name || atHome;
  goOfficeBtn.innerHTML = `🏛️ 홍천군청<small>${atOffice ? '지금 여기예요' : '공지, 민원, 5일장 좌판 신청'}</small>`;
  goOfficeBtn.disabled = atOffice;
}
function goRegion(id) {
  if (caught) { toast('😮 어르신 이야기를 다 듣거나, 빠져나간 뒤에 가요', 2000); return; }
  if (area === 'myfarm' && id === residence.region) leaveMyFarm(); else boardTo(id);
}
goHomeBtn.addEventListener('click', () => goRegion(residence.region));
goOfficeBtn.addEventListener('click', () => goRegion('hongcheon-eup'));
document.getElementById('region-close').addEventListener('click', () => setSheet(null));
document.getElementById('ticket-go').addEventListener('click', () => boardTo('hongcheon-eup'));

function enterRegion(r) {
  applyFaceNames();
  area = r.id === 'hongcheon-eup' ? 'hongcheon' : r.id === 'chulleong' ? 'chulleong' : 'duchon';
  player.root.visible = true;
  hello = area === 'duchon' && needsHello(save.data, r.id, farm.state) ? { at: 0, lines: CHIEFS[r.id].hello, who: `${r.name} 이장님` } : null;      // 처음 도착했으면 내 집 대신 이장 앞에 내린다
  chiefGoal = ownerGoal = false;
  const start = area === 'hongcheon' ? { x: HC.cx + HC_DOOR.x, z: HC.cz + HC_DOOR.z } : area === 'chulleong' ? CL_SPAWN : hello ? helloSpot(mySlot) : spawnPoint();
  cancelTarget(); keys.clear(); setSheet(null); busy = null; focusPlot = -1; fishing.setPlace(null);
  standUp(); elders.reset(); nearElders = false;
  player.root.position.set(start.x, groundH(start.x, start.z), start.z);
  facing = hello ? Math.atan2(CHIEF_AT.x - start.x, CHIEF_AT.z - start.z) : Math.PI; player.root.rotation.y = facing;                 // 홍천읍은 군청(북쪽)을 바라보고 선다
  camYaw = Math.PI;
  if (area === 'chulleong') { camDist = 30; camPitch = 0.6; viewIndex = 1; }
  else if (area === 'hongcheon') { camYaw = BUS_VIEW.yaw; camDist = BUS_VIEW.dist; camPitch = BUS_VIEW.pitch; viewIndex = 1; }   // 내리는 모습이 보이게. 내린 뒤 HC_VIEW 로 돌아간다
  else { camDist = CAMERA_VIEWS[0].dist; camPitch = CAMERA_VIEWS[0].pitch; viewIndex = 0; }
  armed.clear();
  mp.setRoom(roomFor(area, residence.region));     // 마을은 내 면 방, 홍천읍은 홍천읍 방, 철정리는 혼자
  showPlace(area === 'hongcheon' ? '홍천읍 · 군청 앞' : area === 'chulleong' ? '철정리' : r.name);
  document.getElementById('minimap-wrap').classList.toggle('hidden', area !== 'duchon');
  hud.classList.remove('hidden');
  playing = true;
  placeCamera(true);
  if (area === 'hongcheon') {   // 도로에 버스가 와서 서면 사람이 내려 마당 쪽으로 걸어간다
    player.root.visible = false;
    endStick();
    setArriving('bus');
    hc.traffic.arrive(() => { player.root.visible = true; setTarget(HC_SPAWN.x, HC_SPAWN.z); setArriving('walk'); });
  }
  refreshFarmUI();
  if (!entering) greetPlace();
}
// 도착 인사. 로딩화면이 떠 있으면 사라진 뒤에 한다
function greetPlace() {
  if (hello) { chief.wave(); return; }
  toast(area === 'chulleong'
    ? '🏘️ 철정리예요. 철정상회·에덴슈퍼·철정정류장·뚜레한우를 둘러보세요'
    : area === 'hongcheon'
    ? '🏛️ 군청 앞이에요. <b>📋 공지 게시판</b> 앞으로 가 보세요'
    : '🏡 우리 집이에요. 아래 <b>🌱 재배</b>를 누르면 내 개인 농장으로 가요', 4200);
}
// 버스를 타고 내 면이나 군청으로 간다. 다른 면으로는 가지 않는다
let riding = false;
const playBusRide = (from, to, o) => { if (!o.intro) visit.tally('bus'); return rideBus(from, to, o); };
const placeName = () => (area === 'hongcheon' ? '홍천읍' : area === 'gunchung' ? '홍천군청' : area === 'chulleong' ? '철정리' : area === 'myfarm' ? '내 농장' : area === 'fishing' ? fr.name : area === 'festival' ? '꽁꽁낚시터' : area === 'bazaar' ? '홍천 5일장' : area === 'gmarket' ? '홍천 시장' : NINE[area] ? NINE[area].zone.name : faceName());
function boardTo(id) {
  if (riding || !residence.canEnter(id)) return;
  const r = REGIONS.find((x) => x.id === id), from = placeName();
  riding = true; if (id === 'hongcheon-eup') hc.traffic.load();
  setSheet(null); cancelTarget(); keys.clear(); fishing.reset();
  // 3초 남짓 창밖 풍경을 보여 준 뒤 도착
  playBusRide(from, r.name, { season: weather.season, kind: weather.kind }).then(() => { riding = false; enterRegion(r); });
}

// ---------- 낚시 ----------
// 밤(게임 시간 19~6시)엔 웨이더만으로는 물에 못 들어가고 헤드랜턴이 있어야 해요
const nightNow = () => isNightNow();   // 게임 시간 19~6시 (실제 48분 = 게임 하루)
const NO_LAMP = '🔦 밤에는 헤드랜턴이 필요해요<br>매점에서 살 수 있어요';
let lampToldAt = -Infinity;      // 조이스틱으로 물가에 막혔을 때 이 글을 마지막으로 보여 준 때
const canWade = () => gear.wadersOn && (!nightNow() || gear.owned.headlamp > 0);
// 웨이더를 벗었거나 밤에 헤드랜턴이 없는데 물속이면, 가까운 물가로 내보낸다
function leaveWater() {
  const p = player.root.position;
  if (area !== 'fishing' || !fr.inWater(p.x, p.z)) return false;
  p.z = fr.bankZ(p.x, p.z);
  return true;
}
// 낚시 집중 화면: 줄을 던져서 잡은 장면이 끝날 때까지 낚시와 상관없는 버튼과 글, 화면 앞을 가리는 매점을 치운다(style.css 의 .fish-focus)
const hutAt = new THREE.Vector3();
function syncFishFocus() {
  const on = playing && (fishing.active || !!catchShow);
  document.body.classList.toggle('fish-focus', on); document.body.classList.toggle('fish-low', fishing.active && fishing.view().kind === 'river');      // fish-low: 강의 루어낚시. 세로 화면이면 물속 창과 버튼이 발아래 가운데로
  for (const h of area === 'fishing' ? fr.huts : area === 'festival' ? fest.huts : []) h.visible = !(on && inFront(camera.position, player.root.position, h.getWorldPosition(hutAt)));
  if (area === 'fishing') fr.clearTrees(camera.position, player.root.position);
  if (area === 'festival') for (const s of fest.market.stalls) s.visible = !covers(camera.position, player.root.position, s.getWorldPosition(hutAt));      // 뒷줄 테이블에 있을 때 앞 가게가 사람을 덮지 않게
  // 구멍 앞에 앉았거나 잡은 순간에는 카메라와 사람 사이의 낚시꾼과 짐, 다가간 카메라에 바짝 붙은 것을 숨긴다
  if (area === 'festival') for (const n of fest.npcs) for (const o of [n.ch.root, n.bucket, n.stove, ...n.kids.map((c) => c.ch.root)]) { o.getWorldPosition(hutAt); o.visible = !(catchShow || seatHole) || !(covers(camera.position, player.root.position, hutAt, 1.3, 99) || Math.hypot(hutAt.x - camera.position.x, hutAt.z - camera.position.z) < 1.5); }
  if (area === 'festival') fest.gate.visible = !inFront(camera.position, player.root.position, fest.gate.getWorldPosition(hutAt), 0);      // 축제 간판은 낚시하지 않을 때도 사람을 가리지 않게
}
const wearBtn = document.getElementById('fish-wear');
function syncWear() {
  const show = playing && area === 'fishing' && gear.owned.waders > 0 && !sheetName;
  wearBtn.classList.toggle('hidden', !show);
  const on = gear.wadersOn;
  const t = on ? '벗기' : '입기';
  if (wearBtn.dataset.on !== String(on)) { wearBtn.dataset.on = String(on); wearBtn.querySelector('small').textContent = t; }
  player.setWaders(area === 'fishing' && on);
  if (area === 'fishing' && playing && !canWade() && leaveWater()) toast(gear.wadersOn ? '🔦 헤드랜턴이 없어 물가로 나왔어요' : '🥾 웨이더를 벗어서 물가로 나왔어요', 2600);
}
const sitBtn = document.getElementById('fish-sit');
function syncSit() {
  const p = player.root.position;
  const show = playing && area === 'festival' && !sheetName && !seatedAt() && (seatHole || fest.nearestHole(p.x, p.z, 3.6));
  sitBtn.classList.toggle('hidden', !show);
  const t = seatHole ? '일어나기' : '자리 앉기';
  const sm = sitBtn.querySelector('small'); if (sm.textContent !== t) sm.textContent = t;
}
sitBtn.addEventListener('click', () => {
  if (seatHole) { if (fishing.busy) { toast('🎣 입질 중에는 못 일어나요', 1400); return; } standUp(); return; }
  const p = player.root.position, h = fest.nearestHole(p.x, p.z, 3.6); if (h) sitAtHole(h);
});
wearBtn.addEventListener('click', () => { if (fishing.busy || fishing.active) { toast('🎣 낚시 중에는 못 갈아입어요. 먼저 줄을 거둬요', 1800); return; } const r = gear.toggleWaders(); toast(r.msg, 2400); syncWear(); saveAllSoon(); });
let lampOn = true;
const lamp = new THREE.SpotLight(LAMP.color, LAMP.power, 45, 0.55, 0.6, 1.4); let lampReady = null, lampAt = '';
lamp.visible = false; scene.add(lamp, lamp.target);
let dimmed = null;     // 낚시터 밤 분위기로 어둡게 하기 전의 빛·하늘
function updateNight() {
  syncWear(); syncSit();
  const inFish = playing && (area === 'fishing' || area === 'festival');
  const night = inFish && nightNow();
  if (night && !dimmed) { dimmed = { hemi: hemi.intensity, sun: sun.intensity, bg: scene.background.clone(), fog: scene.fog.color.clone() }; }
  if (night) {
    hemi.intensity = 0.45; sun.intensity = 0.2; scene.background.set('#141b2b'); scene.fog.color.set('#141b2b');
  } else if (dimmed) { hemi.intensity = dimmed.hemi; sun.intensity = dimmed.sun; scene.background.copy(dimmed.bg); scene.fog.color.copy(dimmed.fog); dimmed = null; }
  const on = night && lampOn && gear.owned.headlamp > 0;
  const at = `${area} ${fr.reach} ${quality}`;      // 한 곳에서 한 번만 미리 만든다. 다시 켤 때는 바로 켜진다
  if (!on) lamp.visible = false;
  else if (!lamp.visible) { if (!lampReady || lampAt !== at) { lampReady = lights.warm(lamp); lampAt = at; } lamp.visible = lampReady(); }
  if (on) {
    const p = player.root.position;
    lamp.position.set(p.x, p.y + 1.7, p.z); lamp.target.position.set(p.x + Math.sin(facing) * 12, p.y, p.z + Math.cos(facing) * 12);
  }
}
const FISH_AREA = { down: 'fishing', mid: 'fishing', up: 'fishing', ice: 'festival' };
const fishUI = createFishUI({ homeName: () => faceName(), gear, body: document.getElementById('fish-body'), toast, getArea: () => area, onChange: () => saveAllSoon(), travel: (id) => travelFish(id) });
const fishShop = createFishShop({ gear, body: document.getElementById('fishshop-body'), titleEl: document.getElementById('fishshop-title'), toast, onChange: () => { refreshHud(); saveAllSoon(); } });
// 꽁꽁축제 방류: 매시 정각부터 10분. 방류 때 황금 인삼 송어 한 마리가 풀려 다음 방류까지 자리 잡은 낚시꾼들의 자리를 옮겨 다녀요(방류당 한 마리·한 번만 잡힘).
const relNow = () => releaseInfo(Date.now());
let relNo = -1, goldSeat = null, goldNextMove = 0;
const releaseEl = document.getElementById('fish-release');
const waterView = createUnderwater(document.getElementById('fish-water'), renderer, () => Math.min(1, sun.intensity / 1.6), () => (quality === 'low' ? 0.8 : 1));
const harvestView = createHarvestView(document.getElementById('harvest-view'), renderer, () => ({ who: residence.who, band: finaleSeen() }), calm); initSeatView(renderer, () => ({ who: residence.who, band: finaleSeen() }));      // 버스·쉬는 의자 장면
function syncRelease() {
  const on = playing && area === 'festival';
  releaseEl.classList.toggle('hidden', !on);
  if (!on) { relNo = -1; return; }
  const r = relNow();
  releaseEl.classList.toggle('on', r.active);
  const mm = (ms) => Math.max(1, Math.ceil(ms / 60000));
  releaseEl.textContent = r.active ? `🌊 방류 중 · ${mm(r.msLeft)}분 남음` : `🌊 방류까지 ${mm(r.msToNext)}분`;
  const seatsNow = () => { const a = fest.holes.filter((h) => h.npc >= 0); if (seatHole) a.push(seatHole); return a; };
  const moveGold = (first) => {                             // 황금 인삼 송어가 앉아 있는 자리 중 한 곳으로 옮겨 가요 (다음 방류까지 계속)
    try { if (localStorage.getItem('hc.goldClaimed') === String(relNo)) { goldSeat = null; return; } } catch { /* 저장소 없음 */ }   // 이번 방류의 황금송어를 이미 잡았으면 끝 (새로고침 방지)
    const seats = seatsNow().filter((h) => h !== goldSeat);
    const pick = seats[Math.floor(Math.random() * seats.length)] ?? seatsNow()[0] ?? null;
    goldSeat = pick;
    goldNextMove = Date.now() + 10 * 60 * 1000;      // 10분마다 자리를 옮겨요 (한 시간에 여섯 번 안팎)
    if (pick && pick.npc >= 0) setTimeout(() => fest.shout(pick.npc, '🏆 황금 인삼 송어다!!'), 4000 + Math.random() * 12000);
    if (first) toast('🌊 방류가 시작됐어요! 입질이 활발해지고, 황금 인삼 송어가 다음 방류까지 자리를 옮겨 다녀요', 4600);
  };
  if (r.no !== relNo) { relNo = r.no; moveGold(true); }      // 새 방류(또는 처음 들어옴)
  else if (goldSeat === null ? false : (Date.now() > goldNextMove || (goldSeat.npc < 0 && !goldSeat.mine))) moveGold(false);
}
const tmpV = new THREE.Vector3();
let fledAt = -Infinity;      // 쏘가리가 달아났다는 글을 마지막으로 보여 준 때
const lastStep = { x: 0, z: 0 };
// 쏘가리가 알아채는 내 모습. 자리가 바뀌었으면 걷는 중이다
function meNow() { const p = player.root.position, moving = Math.hypot(p.x - lastStep.x, p.z - lastStep.z) > 0.005; lastStep.x = p.x; lastStep.z = p.z; return { x: p.x, z: p.z, moving, wet: fr.inWater(p.x, p.z), yaw: facing, lamp: lamp.visible }; }
const lair = createSogariDens(scene, { getRiver: () => fr, getNow: () => ({ season: weather.season, hour: gameHourNow() }), origin: FR, onFlee: (why) => {
  if (performance.now() - fledAt < 8000) return; fledAt = performance.now();
  toast(why === 'light' ? '🔦 불빛에 놀라 쏘가리가 다른 여울로 달아났어요. 농부를 누르면 랜턴을 꺼요' : '👣 인기척에 놀라 쏘가리가 다른 여울로 달아났어요. 멀찍이 서서 던져 보세요', 3400);
} });      // 강의 쏘가리
const reelSound = createReelSound({ get live() { return sound.live; }, hush: (v) => sound.hush(v) });
const fishing = createFishing({
  getBoost: () => (relNow().active ? RELEASE_BOOST : 1),
  getGold: () => !!seatHole && seatHole === goldSeat, getEasy: () => !!lesson?.easy, getHold: () => !!lesson?.hold,
  scene, gear, toast, lair, reelSound,
  getPlayer: () => player.root.position,
  rodTip: (out) => player.rodTip(out),
  onCast: (x, z) => { const p = player.root.position; facing = Math.atan2(x - p.x, z - p.z); player.fish('cast'); },
  onSnap: () => saveAllSoon(),
  onBite: loadFish,      // 문 고기의 모형만, 당기는 동안 받아 둔다
  onCatch: landFish,
  getBed: (x, z) => fr.depth(x, z), isStony: (x, z) => fr.stony(x, z),
  getRight: () => [-Math.cos(camYaw), Math.sin(camYaw)],      // 화면의 오른쪽
  getNight: () => (nightNow() ? 1 : 0), getWhere: () => zoneText(weather.season, gameHourNow()),
  isWater: (x, z) => area !== 'fishing' || fr.inWater(x, z, -0.8),
  isWading: () => area === 'fishing' && fr.inWater(player.root.position.x, player.root.position.z),
});
{ // 오른쪽 아래 버튼: 꾹 누르는 동안 감기
  const b = document.getElementById('fish-btn');
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (sheetName) return; try { b.setPointerCapture(e.pointerId); } catch { /* 합성 이벤트 */ } fishing.press(true); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => fishing.press(false));
  addEventListener('keydown', (e) => { if (e.code === 'Space' && (area === 'fishing' || area === 'festival') && !sheetName && !e.repeat) { e.preventDefault(); if (catchShow) skipCatch(); else fishing.press(true); } });
  addEventListener('keydown', (e) => { if (e.code === 'KeyJ' && area === 'fishing' && !sheetName && !catchShow && !e.repeat && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) fishing.jerk(); });
  addEventListener('keyup', (e) => { if (e.code === 'Space') fishing.press(false); });
}
let pendingCard = null;
// 잡은 물고기를 들어 보이는 장면(3D 모형이 있는 어종만). 카드는 끝날 때 한 번만 나온다
function landFish(r) {
  visit.tally(r.place === 'ice' ? 'ice' : 'river');
  if (!r.gold) { farm.giveItem(r.id, r.grade, 1); saveAll(); }      // 잡자마자 창고에 넣는다. 카드가 뜬 채 나가도 사라지지 않게
  did((s) => caughtFish(s, r));
  if (sitting) player.sit(false);      // 얼음 구멍 앞에서는 잠깐 일어나 들어 보이고, 끝나면 다시 앉는다
  player.fish('catch'); const show = startFishShow(player, r, strengthOf(r.id, r.cm));
  show?.update(0); if (!show) { if (sitting) player.sit(true); showCatch(r); return; }
  catchShow = { r, show, t: 0, real: 0, back: facing, area, skip: false, photo: null }; facing = camYaw + Math.PI; cancelTarget(); keys.clear(); setSheet(null); catchSkip.classList.remove('hidden');
}
const skipCatch = () => { if (catchShow) catchShow.skip ||= catchShow.t >= SKIP_AFTER; };
catchSkip.addEventListener('click', skipCatch);
function snapCatch() {      // 방금 그린 게임 화면에서 가운데를 잘라 인증샷으로 쓴다
  const v = renderer.domElement, c = document.createElement('canvas'); c.width = 480; c.height = 600;
  const h = Math.min(v.height, v.width * c.height / c.width), w = h * c.width / c.height; c.getContext('2d').drawImage(v, (v.width - w) / 2, (v.height - h) / 2, w, h, 0, 0, c.width, c.height); return c;
}
function updateCatchShow(dt, slow) { if (catchShow) { catchShow.real += dt; catchShow.t += slow; catchShow.show.update(catchShow.t); } }
function endCatchShow() {      // 화면을 그린 바로 뒤에 부른다
  const s = catchShow; if (!s) return; const over = showOver(s.t, s.skip) || s.area !== area; if (!s.photo && (over || s.t >= PHOTO_AT)) s.photo = snapCatch();
  if (over) { catchShow = null; s.show.end(); if (sitting) { player.sit(true); facing = player.root.rotation.y = s.back; } catchSkip.classList.add('hidden'); showCatch({ ...s.r, photo: s.photo }); }
}
const catchCard = document.getElementById('catch-card'), catchCanvas = document.getElementById('catch-canvas');
const bestEl = document.getElementById('fish-best');
function refreshBest() {
  const e = Object.entries(gear.records).sort((x, y) => y[1].cm - x[1].cm)[0];
  bestEl.textContent = e ? `🏆 BEST · ${SPECIES[e[0]]?.name ?? e[0]} ${e[1].cm}cm` : '🏆 BEST · 아직 기록이 없어요';
}
refreshBest();
function showCatch(r) {
  if (r.gold) { goldSeat = null; try { localStorage.setItem('hc.goldClaimed', String(relNo)); } catch { /* 저장소 없음 */ } }
  const sp = SPECIES[r.id];
  const rec = gear.record(r.id, r.cm);
  const best = Math.max(0, ...Object.values(gear.records).map((x) => x.cm));
  pendingCard = { r, rec, taken: false };
  const lines = [];
  if (r.gold) { trade.wallet.points += GOLD_REWARD; refreshHud(); pendingCard.taken = true; lines.push(`🏆 전설의 ${sp.name}! 포인트 +${GOLD_REWARD}P`); }
  if (rec.isNew) lines.push(rec.old ? `📖 도감 기록 갱신! (기존 ${rec.old}cm)` : '📖 도감에 새로 올렸어요!');
  else lines.push(`내 기록 ${rec.old}cm`);
  if (r.cm >= best) lines.push('🎉 지금까지 잡은 물고기 중 가장 커요!');
  document.getElementById('catch-title').textContent = `${sp.name} · ${r.cm}cm`;
  document.getElementById('catch-note').innerHTML = lines.map((l) => `<div>${l}</div>`).join('');
  drawCatchCard(catchCanvas, { id: r.id, cm: r.cm, scene: r.place === 'ice' ? 'ice' : 'river', look: { shirt: '#d9774a', hat: true }, isNew: rec.isNew, gold: r.gold, photo: r.photo });
  document.getElementById('catch-keep').classList.toggle('hidden', r.gold);
  document.getElementById('catch-release').classList.toggle('hidden', r.gold);
  document.getElementById('catch-close').classList.toggle('hidden', !r.gold);
  askRelease(false);
  if (rec.isNew) rec.save();
  refreshBest(); catchCard.classList.remove('hidden');
  saveAllSoon();
}
// 놓아주기는 한 번 더 묻는다. 낚시 버튼과 겹치는 오른쪽에는 '아니요'를 두어, 감던 손으로 계속 두드려도 물고기가 남는다
let asking = false;
function askRelease(on) {
  asking = on;
  document.getElementById('catch-keep').textContent = on ? '네, 놓아줄게요' : '📦 창고에 넣기';
  document.getElementById('catch-release').textContent = on ? '아니요, 넣을래요' : '🐟 놓아주기';
  document.getElementById('catch-save').style.visibility = on ? 'hidden' : '';      // 자리는 남겨 둔다. 두 버튼이 움직이면 이어서 두드린 손이 다른 버튼을 누른다
  const note = document.getElementById('catch-note');
  note.style.height = on ? `${note.offsetHeight}px` : '';
  if (on) note.innerHTML = '<div><b>정말 놓아줄까요?</b></div><div>놓아주면 창고에서 빠지고 팔 수 없어요</div>';
}
function closeCatch(keep) {
  if (pendingCard && !pendingCard.taken) {
    const { r } = pendingCard;
    if (keep) toast(`📦 ${SPECIES[r.id].name} 1마리를 창고에 넣었어요`, 2000);
    else if (farm.takeItem(r.id, r.grade, 1)) toast('🐟 놓아줬어요. 또 만나요!', 1800);
  }
  if (lesson) lesson.kept = true;
  pendingCard = null; catchCard.classList.add('hidden'); saveAllSoon();
}
document.getElementById('catch-keep').addEventListener('click', () => closeCatch(!asking));
document.getElementById('catch-release').addEventListener('click', () => { if (asking) closeCatch(true); else askRelease(true); });
document.getElementById('catch-close').addEventListener('click', () => closeCatch(true));
document.getElementById('catch-save').addEventListener('click', async () => {
  if (!pendingCard) return;
  const { r } = pendingCard;
  const ok = await saveCardImage(catchCanvas, `홍천낚시-${SPECIES[r.id].name}-${r.cm}cm`);
  toast(ok ? '📸 인증샷을 이미지로 저장했어요' : '📸 이미지를 저장하지 못했어요', 2600);
});

// 5일장 장터(별도 맵)로 가기. 거래 서버는 두촌면 방을 그대로 써요
const GO_HOME = '<br>돌아갈 때는 아래 <b>🗺️ 지역</b>을 눌러요';
function travelBazaar() {
  if (riding) return;
  if (caught) { toast('😮 어르신 이야기를 다 듣거나, 빠져나간 뒤에 가요', 2000); return; }
  riding = true;
  setSheet(null); cancelTarget(); keys.clear();
  playBusRide(faceName(), '홍천 5일장', { season: weather.season, kind: weather.kind }).then(() => { riding = false; enterBazaar(); });
}
function enterBazaar() {
  did('market');
  bazaar.enter(); area = 'bazaar'; market.setVenue('fair');
  cancelTarget(); keys.clear(); setSheet(null); busy = null; focusPlot = -1; fishing.setPlace(null); standUp(); elders.reset(); nearElders = false;
  player.root.position.set(BZ_SPAWN.x, 0, BZ_SPAWN.z);
  facing = Math.PI; player.root.rotation.y = facing; camYaw = Math.PI;
  camDist = 17; camPitch = 0.6; viewIndex = 1;
  armed.clear(); mp.setRoom(roomFor(area)); syncBazaar();
  showPlace('홍천 5일장');
  document.getElementById('minimap-wrap').classList.add('hidden');
  hud.classList.remove('hidden');
  playing = true; placeCamera(true);
  toast((bazaar.open ? '🧺 시끌벅적 5일장이에요!' : `🧺 5일장 구경 오셨네요! 거래는 ${untilText(market.fairClock().ms)} 뒤에 열려요`) + GO_HOME, 5000);
}
// 5일장이 닫힌 날의 장터: 일반 시장(재래시장)으로 가기. 같은 거래 장부를 쓰고 시세만 5일장의 80%예요
function travelGMarket() {
  if (riding) return;
  if (caught) { toast('😮 어르신 이야기를 다 듣거나, 빠져나간 뒤에 가요', 2000); return; }
  riding = true;
  setSheet(null); cancelTarget(); keys.clear();
  playBusRide(faceName(), '홍천 시장', { season: weather.season, kind: weather.kind }).then(() => { riding = false; enterGMarket(); });
}
function enterGMarket() {
  did('market');
  gmarket.enter(); area = 'gmarket'; market.setVenue('general');
  cancelTarget(); keys.clear(); setSheet(null); busy = null; focusPlot = -1; fishing.setPlace(null); standUp(); elders.reset(); nearElders = false;
  player.root.position.set(GM_SPAWN.x, 0, GM_SPAWN.z);
  facing = Math.PI; player.root.rotation.y = facing; camYaw = Math.PI;
  camDist = 16; camPitch = GATE_VIEW.low; viewIndex = 1; gateView = true;      // 도착하자마자 입구 간판·거래소·시세 안내가 한눈에 보이게
  armed.clear(); mp.setRoom(roomFor(area)); syncBazaar();
  showPlace('홍천 시장');
  document.getElementById('minimap-wrap').classList.add('hidden');
  hud.classList.remove('hidden');
  playing = true; placeCamera(true);
  toast('🛒 홍천 시장이에요. 거래소에서 물건을 사고팔아요' + GO_HOME, 5000);
}
// 홍천군청 안으로 들어가기(현관에 닿으면 저절로) / 나오기(출입문에 닿으면 저절로). 서버 장부는 두촌면 방에 있어서 안에서는 그 방에 접속해요
function enterGunchung() {
  if (riding || area !== 'hongcheon') return;
  area = 'gunchung'; market.setVenue('fair');
  cancelTarget(); keys.clear(); setSheet(null); busy = null; focusPlot = -1; standUp(); nearElders = false;
  player.root.position.set(GC_SPAWN.x, 0, GC_SPAWN.z);
  facing = Math.PI; player.root.rotation.y = facing; camYaw = Math.PI;
  camDist = 16; camPitch = 0.62; viewIndex = 1;
  armed.clear(); mp.setRoom(roomFor(area));
  showPlace('홍천군청 · 민원실');
  document.getElementById('minimap-wrap').classList.add('hidden');
  playing = true; placeCamera(true);
  if (residence.region) toast('🏛️ 군청 민원실이에요. <b>① 민원</b>과 <b>② 5일장 좌판 신청</b>, <b>③ 주소지 이전</b> 창구가 열려 있어요', 4200);
}
function leaveGunchung() {
  if (area !== 'gunchung') return;
  area = 'hongcheon';
  cancelTarget(); keys.clear(); setSheet(null);
  player.root.position.set(HC_SPAWN.x, 0, HC_SPAWN.z);
  facing = Math.PI; player.root.rotation.y = facing; camYaw = Math.PI;
  camDist = 38; camPitch = 0.5; viewIndex = 1;
  armed.clear(); mp.setRoom('hongcheon');
  showPlace('홍천읍 · 군청 앞');
  playing = true; placeCamera(true);
}

// ---------- 홍천 9경: 지역 창의 수첩에서 버스로. 저절로 걷는 동안 둘러보며 이야기를 읽고, 물가에 앉아 구역마다 다른 일을 하나 한다 ----------
const nineRecord = (id) => cleanRecord(save.data.nine?.[id]);
const saveNine = (id, patch) => { save.write({ nine: { ...save.data.nine, [id]: { ...nineRecord(id), ...patch } }, points: trade.wallet.points }); nineBook.refresh(); };   // 도장과 포인트를 한 번에 저장해 두 번 받지 못하게
let heldAt = 0;
const NINE_ZONES = [MIYAKGOL, YONGSO, SALDUN, GARYEONG, SUTASA, SAMBONG, GARISAN, GEUMHAK, PALBONG];
// 완주 장면: 아홉 곳을 모두 걸으면 볼 수 있고, 처음 볼 때 70P·모자의 물빛 띠·엽서집을 준다
const finaleSeen = () => save.data.nine?.finale === true;
const finale = createNineFinale({
  zones: NINE_ZONES, isMuted: () => muted,
  onEnd() {
    if (finaleSeen()) return false;
    trade.wallet.points += FINALE_REWARD; save.write({ nine: { ...save.data.nine, finale: true }, points: trade.wallet.points });      // 한 번에 저장해 두 번 받지 못하게
    refreshHud(); player.wearBand(); return true;
  },
});
if (finaleSeen()) player.wearBand();
const nineBook = createNineBook({ zones: NINE_ZONES, getRecord: nineRecord, onGo: (id, short) => travelNine(id, short), seen: finaleSeen, onFinale: () => finale.open(),
  home: () => (playing && NINE[area] ? `🏡 ${faceName()}으로 돌아가기` : ''), onHome: () => leaveNine() });
document.getElementById('region-grid').append(nineBook.button);
const NINE = Object.fromEntries(NINE_ZONES.map((zone) => [zone.id, Object.assign(createNineZone({
  zone, scene, season: weather.season, toast, getRecord: () => nineRecord(zone.id), onHome: () => leaveNine(), onBook: () => nineBook.open(),
  finaleReady: () => !finaleSeen() && NINE_ZONES.every((z) => nineRecord(z.id).done), onFinale: () => finale.open(),
  onHold(on) { const s = NINE[zone.id].sound; if (on) heldAt = s.at; else s.back(heldAt); },      // 바라보는 동안에도 음악은 흐르고, 다시 걸으면 멈췄던 자리로 돌아간다
  onItem: (i) => saveNine(zone.id, { items: [...new Set([...nineRecord(zone.id).items, i])] }),
  onFinish() {
    did(nineCell(zone.id));
    cancelTarget(); keys.clear(); endStick();
    if (nineRecord(zone.id).done) return false;
    trade.wallet.points += NINE_REWARD; saveNine(zone.id, { done: true }); refreshHud();
    return true;
  },
}), { zone, sound: createWalkSound(zone.music, zone.flow) })]));
// 산책하는 동안은 버튼을 모두 숨기고 전체 화면으로 본다. 화면을 누르면 수첩과 소리 버튼이 4초 동안 나온다
let peekTimer = 0;
function peekWalk() {
  document.body.classList.add('nine-peek'); clearTimeout(peekTimer);
  peekTimer = setTimeout(() => document.body.classList.remove('nine-peek'), 4000);
}
addEventListener('keydown', () => { if (playing && NINE[area]) peekWalk(); });
let walkFull = false;
function setFull(on) {              // 아이폰 사파리처럼 전체 화면을 막는 곳에서는 버튼만 숨긴다
  const el = document.documentElement;
  try {
    if (on && !document.fullscreenElement) (el.requestFullscreen?.() ?? Promise.reject()).then(() => { walkFull = true; }, () => {});
    else if (!on && walkFull) { walkFull = false; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
  } catch {}
}
function travelNine(id, short) {
  if (riding) return;
  const from = playing && NINE[area]; if (from) from.closeCard();      // 9경에서 수첩을 열면 마을을 거치지 않고 다음 곳으로 바로 간다
  riding = true; setFull(true); if (!muted) NINE[id].sound.prime();
  playBusRide(placeName(), NINE[id].zone.name, { season: weather.season, kind: weather.kind }).then(() => { riding = false; enterNine(id, short); });
}
function enterNine(id, short) {
  const { zone, sound } = NINE[id], start = zone.stops[0];
  area = id;
  cancelTarget(); keys.clear(); setSheet(null); busy = null; focusPlot = -1; fishing.setPlace(null); standUp(); elders.reset(); nearElders = false;
  player.root.visible = true;
  player.root.position.set(zone.at.x + start.x, zone.liftAt(start.x, start.z), zone.at.z + start.z);
  facing = zone.yaw; player.root.rotation.y = facing; camYaw = facing;
  camDist = 6.5; camPitch = zone.pitch; lookAt = -Infinity; wheelSpin = 0;      // 길가 나무가 화면을 가리지 않게 가까이
  refreshHud(); viewIndex = 1;
  armed.clear(); mp.setRoom(roomFor(area), 'nine');
  showPlace(`🍃 홍천 9경 · ${zone.name}`);
  document.getElementById('minimap-wrap').classList.add('hidden');
  hud.classList.remove('hidden');
  visit.tally('nine'); NINE[id].show(short); paused = false; playing = true; placeCamera(true); sound.rewind();
  toast('🍃 화면을 끌거나 휠을 돌려 둘러보세요. 한 번 누르면 수첩 버튼이 나와요', 5000);
}
function leaveNine() {
  if (riding) return;
  riding = true; setSheet(null); cancelTarget(); keys.clear();
  playBusRide(NINE[area].zone.name, faceName(), { season: weather.season, kind: weather.kind }).then(() => { riding = false; enterRegion(curR()); });
}
function nineAct() { NINE[area].walk.launch(); toast(NINE[area].zone.act.toast, 3600); }
let paused = false, pausedAt = 0;      // 수첩이나 완주 장면을 보는 동안 산책은 그 자리에 멈추고, 돌아오면 음악도 그 자리로 돌아간다
function walkNine(dt) {
  const p = player.root.position, { zone } = NINE[area];
  const away = nineBook.on || finale.on, { sound: song9, walk: w9 } = NINE[area];
  if (away !== paused && !riding) { paused = away; if (away) pausedAt = song9.at; else if (!w9.held && !w9.finished) song9.back(pausedAt); }
  if (!riding && !away) NINE[area].update(dt);
  const w = NINE[area].walk, a = w.at, still = riding || w.resting || w.standing || w.finished;
  const pose = zone.pose?.(w.act) ?? zone.sit ?? 'floor'; sitting = w.resting && pose !== 'stand'; player.sit(sitting, pose);      // 샘 앞이나 너래바위에서는 물가에, 평상에는 걸터앉았다가 눕는다. 종 앞에서는 선다
  player.root.visible = gazeNow() < 0.45;                        // 눈 속에서 볼 때는 내 모자가 가리지 않게
  const cut = Math.hypot(zone.at.x + a.x - p.x, zone.at.z + a.z - p.z) > 3;      // 명소만 보기에서 길을 건너뛰었다
  p.set(zone.at.x + a.x, zone.liftAt(a.x, a.z), zone.at.z + a.z);
  facing = w.resting ? Math.atan2(zone.face.x - a.x, zone.face.z - a.z) : a.yaw;
  player.root.rotation.y += Math.atan2(Math.sin(facing - player.root.rotation.y), Math.cos(facing - player.root.rotation.y)) * Math.min(1, dt * 4);
  if (cut) { player.root.rotation.y = facing; camYaw = w.view; lookAt = -Infinity; wheelSpin = 0; placeCamera(true); }      // 안개에 가린 사이 화면도 한 번에 옮긴다
  player.update(dt, still ? 0 : 0.6);
  sunFollow(p, zone.sunAt);
}
// 산책 화면: 길과 볼거리 쪽으로 천천히 돈다. 직접 둘러본 뒤 8초는 그대로 둔다
let lookAt = -Infinity, wheelSpin = 0, rung = 0;
function updateNine(dt) {
  const now9 = playing ? NINE[area] : null, on = !!now9;
  weather.setMood(on ? now9.zone.mood : null);
  const s9 = shotNow(); document.body.classList.toggle('nine-sky', s9?.k > 0.2 && !s9.talk);      // 하늘이나 협곡을 올려다보는 동안은 글도 숨긴다
  if (!on && document.body.classList.contains('nine-walk')) setFull(false);      // 버스를 타고 가는 동안에는 전체 화면을 그대로 둔다
  document.body.classList.toggle('nine-walk', on);
  for (const z of Object.values(NINE)) if (z !== now9) z.hide();
  if (!on) return;
  const { at, waterAt } = now9.zone;
  if (bgm?.setWater) {              // 물이 화면 오른쪽에 있으면 오른쪽에서 들린다
    const q = player.root.position, w = waterAt(q.x - at.x, q.z - at.z), dx = w.x + at.x - q.x, dz = w.z + at.z - q.z;
    bgm.setWater(w.v, 0.7 * (dz * Math.sin(camYaw) - dx * Math.cos(camYaw)) / Math.max(4, Math.hypot(dx, dz)), (now9.zone.shut ?? now9.zone.hush)?.(now9.walk));
  }
  const act = now9.walk.act ?? 0, { bellAt, chime } = now9.zone; if (rung < bellAt && act >= bellAt) bgm?.bell?.(chime); rung = act;      // 수타사의 종, 삼봉약수의 거품
  for (const f of now9.zone.notes?.() ?? []) bgm?.note?.(f);      // 팔봉산 봉우리의 음
  const now = performance.now(), ease = (k) => 1 - Math.exp(-dt * k);
  if (wheelSpin || (pointers.size && (gesture?.moved || gesture?.pinched))) lookAt = now;
  if (wheelSpin) { const d = wheelSpin * ease(7); camYaw += d; wheelSpin = Math.abs(wheelSpin) < 0.003 ? 0 : wheelSpin - d; }
  if (now - lookAt < 8000) return;
  const to = now9.walk.view;
  camYaw += Math.atan2(Math.sin(to - camYaw), Math.cos(to - camYaw)) * ease(0.9);
}

// 내 개인 농장(별도 맵)으로 가기. 두촌면 안에서 부르는 길이라 버스 연출 없이 바로 가요
function travelMyFarm() {
  if (riding) return;
  if (caught) { toast('😮 어르신 이야기를 다 듣거나, 빠져나간 뒤에 가요', 2000); return; }
  stopAutoShop();
  area = 'myfarm';
  cancelTarget(); keys.clear(); setSheet(null); busy = null; focusPlot = -1; fishing.setPlace(null); standUp(); elders.reset(); nearElders = false;
  player.root.position.set(MF_SPAWN.x, 0, MF_SPAWN.z);
  facing = Math.PI; player.root.rotation.y = facing; camYaw = Math.PI;
  camDist = 18; camPitch = 0.75; viewIndex = 1;
  armed.clear(); mp.setRoom(null, 'farm'); myfarm.show(); myfarm.setOwned(farm.owned);   // 개인 농장은 나 혼자 — 다른 사람(다른 면 포함)이 내 농장에 보이지 않게 방을 나간다
  showPlace('🚜 내 개인 농장');
  document.getElementById('minimap-wrap').classList.add('hidden');
  playing = true; placeCamera(true);
  toast(`🚜 내 개인 농장이에요 (밭 ${farm.owned}/10). 밭 앞에 서면 할 일 버튼이 떠요`, 3600);
}
function leaveMyFarm() {
  if (riding) return;
  setSheet(null); cancelTarget(); keys.clear();
  enterRegion(curR());
}

// 낚시터로 이동 (버스 연출). id: down | mid | up | ice | home(두촌면으로)
function travelFish(id) {
  if (riding) return;
  riding = true;
  const fromName = placeName();
  const toName = id === 'home' ? faceName() : id === 'ice' ? '홍천강 꽁꽁축제' : { down: '홍천강 하류', mid: '홍천강 중류', up: '홍천강 상류' }[id];
  setSheet(null); cancelTarget(); keys.clear(); fishing.reset();
  playBusRide(fromName, toName, { season: weather.season, kind: weather.kind }).then(() => { riding = false; if (id === 'home') enterRegion(curR()); else enterFishArea(id); });
}
// 낚시터 소품 자리(샘플): assets/models/ 에 tacklebox·cooler·bucket .glb 를 넣으면 자동으로 교체돼요. 없으면 코드로 만든 모형
let propHolders = [];
function placeFishProps() {
  propHolders.forEach(removeAsset);
  const { x, z } = fr.shop, gh = (px, pz) => 0;
  propHolders = [placeAsset(scene, 'tacklebox', { x: x - 2.2, z: z + 1.4, ry: 0.4 }, gh), placeAsset(scene, 'cooler', { x: x - 3.2, z: z + 1.0, ry: -0.3 }, gh), placeAsset(scene, 'bucket', { x: x + 2.4, z: z + 1.2 }, gh)];
}
function enterFishArea(id) {
  did((s) => arrived(s, id));
  area = FISH_AREA[id];
  const spawn = area === 'festival' ? fest.spawn : (fr.show(id), fr.spawn);
  if (area !== 'festival') { placeFishProps(); lair.load(); }
  cancelTarget(); keys.clear(); setSheet(null); busy = null; focusPlot = -1; standUp(); elders.reset(); nearElders = false;
  player.root.position.set(spawn.x, 0, spawn.z);
  facing = Math.PI; player.root.rotation.y = facing; camYaw = Math.PI;   // 북쪽(강·얼음판)을 바라본다
  camDist = 20; camPitch = area === 'festival' ? 0.36 : 0.55; viewIndex = 1;
  armed.clear(); fishUI.reset();
  mp.setRoom(area);     // 'fishing'(홍천강 세 구간 함께) / 'festival'(꽁꽁축제): 낚시터에서도 친구가 보인다
  showPlace(area === 'festival' ? '홍천강 꽁꽁축제' : fr.name);
  document.getElementById('minimap-wrap').classList.add('hidden');
  hud.classList.remove('hidden');
  playing = true; placeCamera(true);
  if (area === 'festival') waterView.load('ice'); else waterView.load('river');
  fishing.setPlace(area === 'festival'
    ? { id: 'ice', kind: 'ice', aim: (pw) => aimButton(pw) }
    : { id, kind: 'river', aim: (pw) => aimButton(pw) });
  const gift = area === 'fishing' && gear.giftLure(), rod = area === 'fishing' && gear.tellRod(); if (lesson && (gift || rod)) lesson.gift = [rod && '루어 낚싯대', gift && '지그헤드 1개'].filter(Boolean).join('와 '); if (gift || rod) saveAll();
  toast(gift ? `🎁 견지낚시는 준비 중이에요. 대신 쓸 ${rod ? '루어 낚싯대와 ' : ''}지그헤드 1개를 드렸어요! 물가에서 강을 눌러 던져 보세요` : rod ? `🎁 전부터 강낚시를 하셔서 루어 낚싯대를 드렸어요! ${gear.ready('river').ok ? '물가에서 강을 눌러 던져 보세요' : '매점에서 루어를 사서 던져 보세요'}` : area === 'festival' ? '🧊 홍천강 꽁꽁축제예요! 왼쪽 매점에서 낚싯대를 사서 얼음구멍 옆에 앉아 보세요 · 오른쪽은 맛거리 시장이에요. 테이블에 앉아 주문해요' : `🏞️ ${fr.name}예요. ${gear.ready('river').ok ? '' : `매점에서 ${gear.owned.lurerod > 0 ? '' : '낚싯대와 '}루어를 사고, `}물가에서 강을 눌러 던져 보세요`, 5200);
}

// 걸어가서 닿는 곳. label 이 있으면 행동 버튼이 뜨고 누를 때마다 열린다. 없으면(문, 안내 글만 있는 곳) 닿을 때 저절로 열리고, 멀어졌다가 와야 다시 열려요.
const SPOTS = [
  { id: 'notice', label: '📋 공지 보기', area: 'hongcheon', x: BOARD_POS.x, z: BOARD_POS.z + 2, r: 2.2, open: () => { setSheet(null); noticeUI.open(); did('notice'); } },
  { id: 'terminal', label: '🚌 버스 타기', area: 'duchon', get x() { return places.entrances.terminal.x; }, get z() { return places.entrances.terminal.z; }, r: 2, open: () => { toast('🚌 터미널이에요. 군청 가는 버스를 무료로 탈 수 있어요', 1800); setSheet('ticket'); } },
  { id: 'coop', label: '🛒 구매하기', area: 'duchon', get x() { return places.entrances.coop.x; }, get z() { return places.entrances.coop.z; }, r: 2, open: () => { toast(`🏪 ${bname('coop')} 종묘사예요. ` + coopStaff.recommend(), 3200); setSheet('coop'); } },
  { id: 'estate', label: '🏢 밭 거래하기', area: 'duchon', get x() { return estate.entrance.x; }, get z() { return estate.entrance.z; }, r: 2, open: () => { toast(`🏢 ${bname('estate')}이에요. 밭을 사거나 내놓을 수 있어요`, 2000); setSheet('estate'); } },
  { area: 'duchon', get x() { return chickenShop.entrance.x; }, get z() { return chickenShop.entrance.z; }, r: 2, open: () => { toast('🍗 홍천치킨이에요. 앞마당 테이블에 앉아 주문해 주세요', 2400); } },
];
// 5일장 장터: 거래소(장이 닫혔으면 안내만)와 먹거리 노점 4곳(장이 서는 동안만)
SPOTS.push({ area: 'hongcheon', x: HC_SPAWN.x, z: 6.0, r: 1.8, open: () => enterGunchung() });                 // 군청 현관에 닿으면 저절로 안으로
const DESK_LABEL = { civil: '📮 민원 쓰기', stall: '🧺 좌판 신청', move: '🏠 주소지' };      // 빈 창구에는 버튼이 없다
DESKS.forEach((d) => SPOTS.push({ id: d.id, label: DESK_LABEL[d.id], area: 'gunchung', x: d.front.x, z: d.front.z, r: 1.7, open: () => {
  if (DESK_LABEL[d.id]) { setSheet('gunchung'); gunchungUI.show(d.id); } else toast('💼 직원 채용 중이에요. 곧 문을 열 예정이에요', 2200);
} }));
SPOTS.push({ area: 'gunchung', x: GC_DOOR.x, z: GC_DOOR.z, r: 1.2, open: () => leaveGunchung() });
SPOTS.push({ id: 'office', label: '🧺 사고팔기', area: 'gmarket', get x() { return gmarket.office.x; }, get z() { return gmarket.office.z; }, r: 2, open: () => { toast('🛒 시장 거래소예요. 사고팔 물건을 골라 보세요', 1800); setSheet('trade'); } });
SPOTS.push({ id: 'office', label: '🧺 사고팔기', area: 'bazaar', get x() { return bazaar.office.x; }, get z() { return bazaar.office.z; }, r: 2, open: () => { const c = market.fairClock(); if (c.open) { toast('🧺 5일장 거래소예요. 사고팔 물건을 골라 보세요', 1800); setSheet('trade'); } else { toast(`🧺 5일장은 ${OPEN_RULE_TEXT} 열려요 · ${untilText(c.ms)} 뒤에 다시 와 주세요`, 3200); } } });
const BOARD_R = 2;
for (const [a, m] of [['bazaar', bazaar], ['gmarket', gmarket]]) SPOTS.push({ id: 'price', label: '📋 시세 보기', area: a, x: m.board.x, z: m.board.z, r: BOARD_R, open: () => { toast('📋 오늘의 시세예요. 품질이 좋을수록 비싸게 팔려요', 1800); setSheet('price'); } });
bazaar.food.forEach((f) => SPOTS.push({ id: 'food', label: `${f.snack.emoji} ${f.snack.name} 사기`, area: 'bazaar', active: () => bazaar.open, x: f.x, z: f.z, r: 1.8, open: () => { snackUI.show(f.snack.id); setSheet('snack'); } }));
SPOTS.push({ id: 'rivershop', label: '🛒 구매하기', area: 'fishing', get x() { return fr.shop.x; }, get z() { return fr.shop.z; }, r: 2.2, open: () => { toast(`🎣 낚시터 매점이에요. ${KYUNJI_OPEN ? '낚싯대와 미끼를' : '낚싯대와 루어를'} 골라 보세요`, 2200); fishShop.show('river'); setSheet('fishshop'); } });
SPOTS.push({ id: 'iceshop', label: '🛒 구매하기', area: 'festival', get x() { return fest.shops.ice.x; }, get z() { return fest.shops.ice.z; }, r: 2.2, open: () => { toast('🧊 낚시용품 매점이에요', 1800); fishShop.show('ice', 'ice'); setSheet('fishshop'); } });
const armed = new Set();
function checkSpots() {
  const p = player.root.position;
  if (autoShopWalking) { const c = (autoGoal ?? (() => places.entrances.coop))(); if (Math.hypot(p.x - c.x, p.z - c.z) < 2.2 || !target) autoShopWalking = false; }
  SPOTS.forEach((sp, i) => {
    if (sp.label || sp.area !== area) return;
    const d = Math.hypot(p.x - sp.x, p.z - sp.z);
    if (d < sp.r && !armed.has(i)) { armed.add(i); if (!chiefGoal) sp.open(); }      // 이장에게 가는 길에 지나친 곳은 알리지 않는다
    else if (d > sp.r + 2.5) armed.delete(i);
  });
}

// ---------- 인사: 기본·행복·놀람·슬픔 가운데 고른다 ----------
const emoteMenu = document.getElementById('emote-menu'), HI_R = 8;      // 이만큼 가까운 이웃이나 평상 어르신께 한 인사는 도장이 된다
emoteMenu.append(...EMOTES.map((e, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<img alt="" width="56" height="56">${e.name}`;
  b.addEventListener('click', () => {
    emoteMenu.classList.add('hidden');
    if (busy) { toast('⏳ 밭을 다 갈고 나서 인사해요', 1400); return; }
    const p = player.root.position;
    if (!sitting) { cancelTarget(); facing = Math.atan2(camera.position.x - p.x, camera.position.z - p.z); }   // 표정이 보이게 화면 쪽으로 돌아선다
    player.emote(i); mp.wave(i); visit.tally('hi'); toast(e.say);
    if (mp.someNear(p.x, p.z, HI_R) || (area === 'duchon' && eldersDist(p.x, p.z) < HI_R)) did('hi');
  });
  return b;
}));
function showEmoteFaces() { emoteMenu.querySelectorAll('img').forEach((im, i) => { im.src = faceImg(residence.who, EMOTES[i].id); }); }      // 단추 얼굴을 내 캐릭터로
showEmoteFaces();
addEventListener('pointerdown', (e) => { if (!e.target.closest?.('#emote-menu, [data-action="wave"]')) emoteMenu.classList.add('hidden'); }, true);

// ---------- 아래 메뉴 ----------
document.querySelectorAll('.bottom-menu button').forEach((b) => {
  b.addEventListener('click', () => {
    switch (b.dataset.action) {
      case 'wave': emoteMenu.classList.toggle('hidden'); break;
      case 'camera':
        viewIndex = (viewIndex + 1) % CAMERA_VIEWS.length;
        camDist = CAMERA_VIEWS[viewIndex].dist;
        camPitch = CAMERA_VIEWS[viewIndex].pitch;
        toast(`🔭 시점: ${CAMERA_VIEWS[viewIndex].name}`, 1200);
        break;
      case 'farm':
        if (area === 'myfarm') toggleSheet('farm');
        else if (area === 'duchon') travelMyFarm();
        else toast(residence.region ? `🌱 개인 농장은 ${faceName()}에서 갈 수 있어요` : '🌱 개인 농장은 군청에서 주민등록을 하면 갈 수 있어요', 2200);
        break;
      case 'warehouse': toggleSheet('warehouse'); break;
      case 'fish': setSheet(sheetName === 'fish' ? null : 'fish'); break;
      case 'trade':
        // 장터 창은 장터 맵 안에서 열려요. 두촌면에서 누르면 5일장으로 가요
        if (area === 'bazaar' || area === 'gmarket') toggleSheet('trade');
        else if (area === 'duchon') { if (market.fairClock().open) travelBazaar(); else travelGMarket(); }    // 장날이 아니면 일반 시장으로
        else toast(residence.region ? `🧺 장터는 ${faceName()}에서 갈 수 있어요` : '🧺 장터는 군청에서 주민등록을 하면 갈 수 있어요', 2200);
        break;
      case 'map': toggleSheet('region'); break;
    }
  });
});
const HELP = '이동: 땅 탭·클릭, 방향키·WASD<br>시점: 화면 드래그로 돌리기, 두 손가락·휠로 확대<br>미니맵: 내 위치와 방향, 탭하면 전체 보기<br>농사: 우리 밭에서 아래 버튼으로 밭 갈기 → 퇴비 → 멀칭 → 심기 → 수확<br>재료·씨앗: 우리 면 농협 종묘사<br>5일장: 아래 🧺 장터 버튼';
document.getElementById('btn-help').addEventListener('click', () => { if (save.data.todo) toggleSheet('todo'); else toast(HELP, 5000); });

// ---------- 첫 퀘스트: 군청 → 주민등록 → 내 면 → 농협 → 내 농장 → 첫 수확 (순서는 tutorial-steps.js) ----------
// 내 첫 밭(0번)으로 함께 해 본다. save.data.quest: 'on' 하는 중 · 'done' 끝. 없으면 퀘스트가 생기기 전부터 놀던 사람이라 시작하지 않는다
let questHarvested = false;
const questDesk = DESKS.find((d) => d.id === 'move').front;
const QUEST_AT = {
  gate: () => [HC_SPAWN.x, 2, 6.0], desk: () => [questDesk.x, 1.5, questDesk.z],
  coop: () => [places.entrances.coop.x, groundH(places.entrances.coop.x, places.entrances.coop.z) + 2, places.entrances.coop.z],
  plot: () => [farm.plots[0].x, 0.5, farm.plots[0].z],
  estate: () => [estate.entrance.x, groundH(estate.entrance.x, estate.entrance.z) + 2, estate.entrance.z],
  newplot: () => { const v = farm.plots[lesson.from]; return [v.x, 0.5, v.z]; },
  rivershop: () => [fr.shop.x, 2, fr.shop.z], shore: () => { const p = player.root.position; return [p.x, 0.5, fr.bankZ(p.x, p.z)]; },
  office: () => [gmarket.office.x, 2, gmarket.office.z], iceshop: () => [fest.shops.ice.x, 2, fest.shops.ice.z],
  hole: () => { const p = player.root.position, h = fest.nearestHole(p.x, p.z, Infinity) ?? p; return [h.x, 0.5, h.z + 1.4]; },
};
const CHEAP_TOOL = Math.min(...SHOP.filter((s) => s.tool).map((s) => s.price));
function questState() {
  const p = farm.state.plots[0], plot = farm.phase(0), need = needOf(plot, farm.state.items, farm.state.seeds, area === 'duchon' && trade.wallet.points >= CHEAP_TOOL, seasonNow());
  return {
    playing, riding, area, arriving: !!arriving, moving: !!target, busy: !!busy, weeding: weedI >= 0, sheet: sheetName,
    region: residence.region, phase: gunchungUI._phase(), picked: gunchungUI._picked(), closed: gunchungUI._closed(), who: gunchungUI._who(), tab: shop.tab, look: shop.look, sprinklerSeen: shop.sprinklerSeen,
    at: action?.[3], near: nearPlot() === 0, plot, weedy: farm.weedy(0), water: farm.sprinklerOn(0) ? QUEST_WATER : p.crop?.water ?? 0,
    hello, need, broke: !!need && need.id !== 'tool' && trade.wallet.points < SHOP.find((s) => s.id === need.id).price, harvested: questHarvested,
  };
}
const tutorial = createTutorial({
  state: questState,
  place(go) {
    const p = player.root.position, v = new THREE.Vector3(...(QUEST_AT[go]?.() ?? [p.x, p.y + 3, p.z])).project(camera);
    const back = v.z > 1 ? -1 : 1;                 // 카메라 뒤에 있으면 좌우가 뒤집혀 나온다
    return [(v.x * back * 0.5 + 0.5) * window.innerWidth, back < 0 ? window.innerHeight : (-v.y * 0.5 + 0.5) * window.innerHeight];
  },
  go(go) {
    if (go === 'home') return boardTo(residence.region);
    if (go === 'leave') return leaveMyFarm();
    armed.clear(); standUp(); cancelTarget();      // 군청 문 앞에 이미 서 있어도 다시 열리게
    if (go === 'plot' || go === 'newplot') { focusPlot = go === 'plot' ? 0 : lesson.from; const v = farm.plots[focusPlot]; setTarget(v.x, v.z + FIELD.d / 2 + 0.3); return; }
    const [x, , z] = QUEST_AT[go](); setTarget(x, z);
  },
  onNext() { if (++hello.at === 2) save.write({ hello: true }); },      // 둘째 말까지 들었으면 새로고침해도 다시 하지 않는다
  onEnd(finished, sell) {
    farm.setCalm(false); saveAll(); save.write({ quest: 'done' }); startTodo();
    if (finished) visit('done');
    if (sell) goTodo('list');
    else if (finished) toast('👋 궁금한 것은 위쪽 <b>?</b> 버튼을 눌러 보세요', 3600);
    if (resetNotice) { markResetNoticed(); setTimeout(() => toast('🔄 서비스를 새로 정비하면서 옛 기록이 초기화됐어요', 5000), 3800); }
  },
});
function startQuest() { visit('quest'); save.write({ quest: 'on' }); farm.setCalm(true); tutorial.start(); }

// ---------- 첫 퀘스트 뒤 "다음 할 일" 8가지 (목록은 todo-rules.js) ----------
// save.data.todo: 한 일 목록. 없으면 이 기능이 생기기 전부터 놀던 사람이라, 이미 해 본 일은 포인트 없이 채워 준다
const todoState = () => ({ plots: farm.state.plots, owned: farm.owned, records: gear.records, nine: save.data.nine, sold: market.snapshot().seen.length > 0 });
let todoPick = null;      // 방금 고른 할 일. 다 할 때까지 왼쪽 위 한 줄에 보인다
const todo = createTodo({
  hud, body: document.getElementById('todo-body'), getDone: () => (save.data.todo ? cleanTodo(save.data.todo) : null), getPick: () => todoPick, help: HELP,
  onOpen: () => toggleSheet('todo'), onGo: (id) => goTodo(id),
});
function startTodo() { if (!save.data.todo) save.write({ todo: donePast(todoState()) }); todo.refresh(); }
if (save.data.quest !== 'on' && residence.region) startTodo();
function finishTodo(id) {
  const done = save.data.todo && cleanTodo(save.data.todo);
  if (!done || done.includes(id)) return;
  done.push(id); trade.wallet.points += TODO_REWARD; saveAll(); save.write({ todo: done });
  refreshHud(); todo.refresh(true); if (sheetName === 'todo') todo.render();
  const { emoji, name } = TODOS.find((t) => t.id === id);
  setTimeout(() => toast(done.length === TODOS.length ? `🎉 해 볼 일 ${TODOS.length}가지를 모두 해 봤어요! 이제 진짜 홍천 주민이에요 +${TODO_REWARD}P` : `✅ ${emoji} ${name} +${TODO_REWARD}P`, 3600), 1800);      // 판매·수확 같은 원래 알림을 먼저 보여 준다
}
setInterval(() => { if (playing && save.data.todo) doneNow(todoState()).forEach(finishTodo); }, 1000);
// 데려다주기: 다른 곳이면 버스를 타고, 도착하면 가게 앞까지 걸어간다
let todoGoal = null;      // { area, at() } 도착해서 걸어갈 자리
function goTodo(id) {
  if (riding || arriving) return;
  if (caught) { toast('😮 어르신 이야기를 다 듣거나, 빠져나간 뒤에 가요', 2000); return; }
  if (busy) { toast('⏳ 하던 밭일을 마치고 가요', 1600); return; }
  const have = (kind) => market.sellable().some((e) => ITEMS[e.id].kind === kind);
  if (id === 'list' && !have('crop') && market.hasLow) { toast('🧺 하 품질 작물은 팔 수 없어요. 📦 창고에서 기부해요<br>물을 5~6번 주고 거두면 팔 수 있는 작물이 나와요', 4200); return; }
  if (id === 'list' && !have('crop')) { toast('🧺 창고에 팔 수확물이 없어요. 밭에서 거둔 뒤 다시 눌러 주세요', 3200); return; }
  if (id === 'fish' && !have('fish')) { toast('🐟 창고에 물고기가 없어요. 낚시터에서 잡아 <b>창고에 넣기</b>를 누른 뒤 다시 와요', 3600); return; }
  if (id === 'trout' && iceBroke()) { toast('💰 낚싯대와 미끼를 살 포인트가 모자라요. 수확물을 먼저 팔아 봐요', 3400); return; }
  if (id === 'river' && riverBroke()) { toast(RIVER_BROKE, 3400); return; }
  if (!residence.region && (id === 'plant' || id === 'land')) { toast('🏛️ 먼저 군청에서 주민등록을 해 주세요. 내 면에 가면 할 수 있어요', 3000); return; }
  if (id === 'land') {
    estateUI.openBuy();
    const { canBuy, cost, lack } = estateUI.state, short = cost - trade.wallet.points;
    if (!canBuy) { toast('🚜 밭을 모두 가지고 있어요. 더 살 밭이 없어요', 3000); return; }
    if (lack) { toast(`🌱 다음 밭: <b>${lack}</b><br>${howTo(lack)}. 오른쪽 위 <b>🌱 농사</b>에서 볼 수 있어요`, 4200); return; }
    if (short > 0) { toast(`💰 다음 밭은 <b>${cost}P</b>예요. <b>${short}P</b>가 더 필요해요.<br>작물이나 물고기를 시장에 팔면 모을 수 있어요`, 4200); return; }
  }
  setSheet(null); stopAutoShop(); todoGoal = null; todoPick = id; todo.refresh();
  if (area === 'fishing' || area === 'festival') fishing.reset();
  if (id === 'nine') { travelNine(NINE_ZONES[0].id, true); return; }
  if (id === 'trout') {
    if (!gear.ready('ice').ok) todoGoal = { area: 'festival', at: () => fest.shops.ice };
    if (area !== 'festival') travelFish('ice');
    startLesson(id);
    return;
  }
  if (id === 'river') { fishUI.reset(); startLesson(id); return; }      // 낚시터 버튼을 누르는 것부터 직접 해 본다
  if (id === 'list' || id === 'paid' || id === 'fish') {
    if (id !== 'paid') marketUI.openSell();
    todoGoal = { area: 'gmarket', at: () => gmarket.office };
    if (area !== 'gmarket') travelGMarket();
    if (id !== 'paid') startLesson(id);
    return;
  }
  const noPlot = id === 'plant' && farm.owned < 2;      // 밭 1칸으로 시작했던 사람
  const need = id === 'plant' && !noPlot && needOf(farm.phase(1), farm.state.items, farm.state.seeds, true, seasonNow());
  if (id === 'plant' && !need && !noPlot) {
    todoGoal = { area: 'myfarm', at: () => { focusPlot = 1; const v = farm.plots[1]; return { x: v.x, z: v.z + FIELD.d / 2 + 0.3 }; } };
    if (area !== 'myfarm') travelMyFarm();
    return;
  }
  if (noPlot) toast('🏢 밭이 하나뿐이에요. 부동산에서 밭을 먼저 사요', 3200);
  if (need) toast(`🏪 재료(<b>${need.name}</b>)가 모자라요. 농협에서 먼저 사 와요`, 3200);
  todoGoal = { area: 'duchon', at: () => (need ? places.entrances.coop : estate.entrance) };
  if (area === 'myfarm') leaveMyFarm();
  else if (area !== 'duchon') { if (area === 'gunchung') leaveGunchung(); boardTo(curR().id); }
  if (id === 'land') startLesson(id);
}
// 따라 하기: 도착한 뒤 무엇을 누를지 한 단계씩 알려 준다 (순서는 todo-steps.js, 화면은 첫 퀘스트와 같은 tutorial.js)
const iceNeed = () => (!(gear.owned.icerod > 0) ? 'icerod' : !(gear.owned.icebait > 0) ? 'icebait' : null);
const iceBroke = () => trade.wallet.points < (gear.owned.icerod > 0 ? 0 : GEAR.icerod.price) + (gear.owned.icebait > 0 ? 0 : GEAR.icebait.price);
const riverNeed = () => (!(gear.owned.lurerod > 0) ? 'lurerod' : !gear.ready('river').ok ? 'lure' : null);
const riverBroke = () => trade.wallet.points < (gear.owned.lurerod > 0 ? 0 : GEAR.lurerod.price) + (gear.ready('river').ok || gear.owned.minnow + gear.owned.jighead > 0 || gear.willGift() ? 0 : GEAR.minnow.price);
const RIVER_BROKE = '💰 낚싯대와 루어를 살 포인트가 모자라요. 수확물을 먼저 팔아 봐요';
// 릴링·저킹을 해 봤는지 지켜본다. 둘 다 해 볼 때까지 입질을 멈춰 둔다
function riverState() {
  const l = lesson, v = fishing.view(), waiting = fishing.state === 'wait' && v.on, p = player.root.position, near = area === 'fishing' && fr.atShore(p.x, p.z);
  if (fishing.active && !l.casting) l.tries++;
  l.casting = fishing.active;
  if (!waiting) { l.sunk = false; l.low = 0; }
  else {
    l.sunk ||= v.down || v.d > v.bed - Math.min(0.3, v.bed / 5); l.low = Math.max(l.low, v.d);
    if (l.sunk && l.low - v.d > (v.reeling ? 0.15 : 0.06)) l.reeled = true;      // 얕은 물가에서는 손을 떼기 전에 발밑까지 끌려온다
    if (l.reeled && l.hopped && !v.hop) l.jerked = true;
    l.hopped = l.reeled && v.hop;
  }
  l.hold = !l.jerked;
  if (near && !fishing.active && !target && !aimButton(1).ok) facing = fr.inWater(p.x, fr.bankZ(p.x, p.z) - 3) ? Math.PI : 0;      // 강을 바라보게 한다
  return {
    show: !!catchShow, card: !!pendingCard, kept: l.kept, need: fishing.active ? null : riverNeed(), broke: riverBroke(), near, fish: fishing.state, charging: fishing.charging, surge: v.surge, tight: fishing.tight, dig: fishing.digging, stuck: v.stuck,
    ...fishUI.state, cat: fishShop.cat, method: gear.ready('river').method, gift: l.gift, again: l.tries > 0, sunk: l.sunk, reeled: l.reeled, jerked: l.jerked,
  };
}
function startLesson(id) {
  const first = !cleanTodo(save.data.todo).includes(id), land = id === 'land', river = id === 'river', sell = id !== 'trout' && !land && !river, kind = id === 'fish' ? 'fish' : 'crop';
  lesson = { easy: first && (id === 'trout' || river), listed: false, kept: false, from: farm.owned, hold: river, tries: 0, low: 0 };      // from: 새 밭이 놓일 자리
  const following = () => nextTodo(cleanTodo(save.data.todo));
  tutorial.start({
    title: sell ? '🧺 팔아 보기' : land ? '🚜 밭 사 보기' : river ? '🌊 루어낚시 해 보기' : '🎣 송어 잡아 보기', total: sell ? SELL_TOTAL : land ? LAND_TOTAL : river ? RIVER_TOTAL : TROUT_TOTAL,
    next: sell ? sellStep : land ? landStep : river ? riverStep : troutStep,
    state: () => ({
      playing, riding, area, moving: !!target, at: action?.[3], sheet: sheetName, ...(sell ? {
        kind, ...marketUI.state, connected: market.connected(), listed: lesson.listed, sending: market.pending.some((o) => o.t === 'mk-list'),
        has: market.sellable().some((e) => ITEMS[e.id].kind === kind), full: market.itemsOf('general').filter((l) => l.mine).length >= MAX_MY_LISTINGS,
      } : land ? {
        ...estateUI.state, points: trade.wallet.points, more: yieldOf('corn'), bought: farm.owned > lesson.from, near: nearPlot() === lesson.from,
      } : river ? riverState() : {
        show: !!catchShow, card: !!pendingCard, kept: lesson.kept, need: fishing.active ? null : iceNeed(), broke: iceBroke(), seated: !!seatHole,
        near: !!fest.nearestHole(player.root.position.x, player.root.position.z, 3.6), fish: fishing.state, charging: fishing.charging, surge: fishing.view().surge, tight: fishing.tight,
      }),
    }),
    card() {
      const t = following();
      return {
        title: sell ? '🎉 물건을 내놓았어요!' : land ? '🎉 새 밭이 생겼어요!' : '🎉 물고기를 잡았어요!',
        html: `<p>${sell ? '<b>2~4분</b> 뒤에 상인이 사 가요.<br>그동안 다른 일을 하고 시장에 다시 오면<br>판 돈이 들어와요.<br>집에 갈 때는 아래 <b>🗺️ 지역</b>을 눌러요.' : land ? '돌과 풀을 치우고 <b>퇴비 → 비닐 → 씨앗</b><br>차례로 하면 여기서도 거둘 수 있어요.<br>재료는 농협에서 하나씩 더 사 와요.' : river ? `다음부터는 줄이 끊어지거나 돌에 걸리면<br>루어를 잃을 수 있어요.<br><b>돌바닥</b>이 나오면 <b>릴링</b>으로 띄워요.` : '창고에 잘 넣어 두었어요.<br>시장에 가져가면 팔 수 있어요.'}</p>${first ? `<p class="q-goal"><b>해 볼 일 하나 완료</b>+${TODO_REWARD}P</p>` : ''}${t ? `<p class="q-tip">다음에는 이걸 해 볼까요?</p>` : ''}`,
        go: t && `${t.emoji} ${t.name}`, later: '여기 더 있을래요',
      };
    },
    onEnd(finished, go) {
      const broke = river && !finished && area === 'fishing' && !!riverNeed() && riverBroke(); lesson = null;
      if (go) goTodo(following().id);
      else if (broke) toast(RIVER_BROKE, 3400);
      else if (!finished) toast('👋 다시 보고 싶으면 왼쪽 위 <b>다음 할 일</b>이나 <b>?</b>를 눌러요', 3200);
    },
  });
}
function walkTodo() {
  if (!todoGoal || riding || !playing || area !== todoGoal.area) return;
  const { x, z } = todoGoal.at(); todoGoal = null;
  standUp(); setTarget(x, z);
}

// ---------- 첫 화면 ----------
// 접속할 때마다 첫 화면 → 시작하기(소리 허용용 첫 터치). 처음 한 번은 버스 창밖 풍경을 보고 홍천터미널에 도착해요.
// 입주 전이면 홍천군청 앞에서 첫 퀘스트를 시작하고, 입주한 사람은 바로 내 면으로 가요. 퀘스트 도중에 나갔던 사람은 거기서 이어 해요.
function afterIntro() {
  if (!residence.region) { startOnboarding(); return showRefund(); }
  entering = enterView(curR().name, () => loads, () => { entering = null; greetPlace(); if (save.data.quest === 'on') startQuest(); showRefund(); });
  enterRegion(curR());
}
// 버스표를 돌려준 사람에게 한 번: 얼마를 왜 돌려받았는지. 닫기 전에 나갔으면 다음에 다시 보여 준다
function showRefund() {
  if (arriving) { setTimeout(showRefund, 300); return; }      // 버스에서 내리는 동안에는 아무것도 눌리지 않는다
  const { lines, total } = refundOf(save.data.refunded), dlg = document.getElementById('refund-dlg');
  if (!total) return showNews();
  dlg.querySelector('ul').replaceChildren(...lines.map((l) => { const li = document.createElement('li'); li.textContent = `🎫 ${l.name}행 ${l.n}장 · ${l.n * l.fare}P`; return li; }));
  dlg.querySelector('strong').textContent = `+${total}P`;
  dlg.addEventListener('keydown', (e) => e.stopPropagation());      // 확인을 누르려던 키로 농부가 움직이지 않게
  dlg.addEventListener('click', (e) => { if (e.target.closest('button')) dlg.close(); });
  dlg.addEventListener('close', () => { save.write({ refunded: null }); showNews(); }, { once: true });
  dlg.showModal();
}
// 농사 방법이 바뀐 것을 전부터 놀던 사람에게 한 번. 닫기 전에 나갔으면 다음에 다시 보여 준다
function showNews() {
  if (!save.data.news) return;
  const dlg = document.getElementById('news-dlg');
  if (save.data.news === 'charm') { dlg.querySelector('h2').textContent = '💛 매력이 생겼어요'; dlg.querySelectorAll('[data-old]').forEach((e) => e.remove()); }      // 농사 이야기는 이미 읽은 사람
  dlg.addEventListener('keydown', (e) => e.stopPropagation());
  dlg.addEventListener('click', (e) => { if (e.target.closest('button')) dlg.close(); });
  dlg.addEventListener('close', () => save.write({ news: false }), { once: true });
  dlg.showModal(); dlg.scrollTop = 0;
}
// 계절이 바뀌기 하루 전과 바뀐 순간에 알린다
const cropNames = (season) => cropsInSeason(season).map((id) => CROPS[id].emoji + CROPS[id].name).join(' ');
let seasonWas = seasonNow();
setInterval(() => {
  if (!playing || riding || tutorial.on || NINE[area] || fishing.active || document.querySelector('dialog[open]')) return;      // 창에 가려 못 보고 지나가지 않게
  const now = Date.now(), season = gameSeason(now), next = gameSeason(now + WEEK_MS);
  if (season !== seasonWas) {
    seasonWas = season; refreshFarmUI(); if (sheetName === 'coop') shop.open();
    toast(`🗓️ ${SEASON_KO[season]}이 됐어요! 심을 수 있는 작물: ${cropNames(season)}<br>심어 둔 작물은 그대로 거둘 수 있어요`, 5000);
  } else if (daysLeft(now) <= 1 && save.data.seasonTold !== weekNo(now)) {
    save.write({ seasonTold: weekNo(now) });
    toast(`🗓️ 내일부터 ${SEASON_KO[next]}이에요. 심을 수 있는 작물: ${cropNames(next)}<br>남은 씨앗은 그 계절이 올 때까지 보관돼요`, 6000);
  }
}, 10000);
function startOnboarding() {
  enterRegion(REGIONS.find((x) => x.id === 'hongcheon-eup'));
  startQuest();
}
let titleSong = null;        // 첫 화면 음악. 첫 화면부터 버스 장면을 지나 마을에 들어갈 때까지 나온다
let introSeen = false;
try { introSeen = localStorage.getItem(INTRO_KEY) === '1'; } catch { /* 저장 불가면 매번 보여 주지 않고 건너뜀 */ introSeen = true; }
inAppNotice(introSeen, function setupIntro() {   // 인스타 등 앱 안에서 열었으면 안내를 먼저 보여 준다
  visit(residence.region || save.data.quest ? 'back' : 'open');      // 이미 놀던 기기는 '처음'으로 세지 않는다
  const ride = !introSeen; if (!residence.region) hc.traffic.load();      // 입주 전에는 군청 앞에서 시작한다
  const startEl = document.getElementById('intro-start');
  startEl.classList.remove('hidden');
  const title = createTitle({
    host: startEl, onStart, gameUrl: new URL('.', location.href).href,
    onSettings: () => openSettings(false), onInvite: () => visit.tally('invite'),
  });
  titleSong = createTitleMusic('./assets/music/title.mp3', title.gate);
  function onStart() {
    title.hide();
    if (!ride) return afterIntro();
    try { localStorage.setItem(INTRO_KEY, '1'); } catch {}
    riding = true;
    playBusRide('', '홍천터미널', { season: weather.season, kind: weather.kind, intro: true }).then(() => {
      riding = false;
      afterIntro();
    });
  }
});

// ---------- 소리: 곳마다 다른 음악(sound.js 의 songFor), 9경의 산책 음악·물소리 ----------
let bgm = null, muted = false;
try { muted = localStorage.getItem('hc.muted') === '1'; } catch { /* 저장 불가면 켠 채로 */ }
let bgmAt = '';              // 9경에서는 구역마다 산책 음악과 물소리
function syncBgm() {
  const here = playing && !entering;      // 로딩화면 동안에는 첫 화면 음악이 이어진다
  if (here) { titleSong?.end(); titleSong = null; }
  titleSong?.set(!finale.on && !muted && !document.hidden);      // 마을에 들어가기 전에도 완주 장면을 볼 수 있다
  const at = NINE[area] ? area : '';
  if (bgm && bgmAt !== at) { bgm.stop(); bgm = null; }
  bgmAt = at;
  const want = at && !finale.on && playing && !riding && !isResting() && !muted && !document.hidden;
  if (want && !bgm) bgm = NINE[at].sound.play();
  else if (!want && bgm) { bgm.stop(); bgm = null; }
  const p = player.root.position, near = Math.hypot(p.x - chickenShop.entrance.x, p.z - chickenShop.entrance.z);
  sound.music(here && !finale.on && !muted && !document.hidden ? (isResting() ? 'rest' : riding ? 'bus' : songFor(area, near, sound.song)) : null);      // 인트로 버스는 playing 전이라 첫 화면 음악이 이어진다
}
document.addEventListener('visibilitychange', syncBgm);
const soundBtn = document.getElementById('btn-sound');      // 소리 버튼은 낚시 중과 9경에서만 보인다(style.css). 그 밖에는 설정 창에서 끈다
function showSound() {
  soundBtn.textContent = muted ? '🔇' : '🔊';
  soundBtn.setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
  settingsBtn.classList.toggle('muted', muted); settingsBtn.setAttribute('aria-label', muted ? '설정 (소리 꺼짐)' : '설정');
}
function setMuted(v) {
  muted = v; sound.enable(!v); showSound(); syncBgm();
  try { localStorage.setItem('hc.muted', muted ? '1' : '0'); } catch {}
}
soundBtn.addEventListener('click', () => setMuted(!muted));
sound.enable(!muted); showSound();
// 버튼을 누를 때마다 톡. 수확처럼 자기 소리가 있는 것은 그 소리가 함께 난다
addEventListener('click', (e) => { if (e.target.closest?.('button, [role="button"]')) sound.play('click'); }, true);

// ---------- 매 프레임 ----------
const clock = new THREE.Clock(), introEl = document.getElementById('intro-start');
let idleSpin = 0;
// 물속 창은 화면 위에 따로 떠 있어서 카메라와 함께 흔들리지 않는다. 같은 세기로 흔든다
const waterEl = document.getElementById('fish-water');
function shakeWater() { const n = performance.now() / 1000, j = Math.max(jolt * jolt * 11, calm ? 0 : fishing.thud * 4); waterEl.style.translate = j > 0.2 ? `${(Math.sin(n * 71) * j).toFixed(1)}px ${(Math.sin(n * 89 + 1) * j).toFixed(1)}px` : ''; }
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (playing && !entering && farm.decay()) toast('🍂 7일 동안 수확하지 못한 밭의 땅 등급이 한 단계 내려갔어요', 4000);
  if (playing && !entering && farm.expire()) { busy = null; toast('🌿 게임 시간 3일 동안 심지 않은 밭이 처음 상태로 돌아갔어요 (돌·풀이 다시 나고 퇴비·멀칭도 사라져요)', 4600); }
  farm.update();
  if (area === 'duchon') estate.update();
  if (area === 'myfarm') { myfarm.setOwned(farm.owned); myfarm.setStock(farm.state.items.compost, farm.state.items.mulch); myfarm.update(dt, camera.position, player.root.position); }
  updatePlotFocus();
  joyPad.style.display = playing && !NINE[area] && !document.body.classList.contains('sheet-open') && escapeBox.classList.contains('hidden') && !owner.asking ? '' : 'none';      // 핑계나 이야기를 고르는 동안에는 글을 가리지 않게 숨긴다
  homes.setBoxes(farm.state.storage.boxes.length); homes.spinPinwheel(dt, stampUI.full && area === 'duchon'); stampUI.update(playing && (area === 'duchon' || area === 'myfarm'));
  weather.update(dt); weather.setGameHour(gameHourNow());
  updateNight();
  seasonscape.update(dt, gazeNow() > 0.6 || !!NINE[area]?.zone.ownSeason);      // 계절이 정해진 곳(가을 삼봉약수, 봄 가리산)에는 달력의 꽃잎·낙엽이 날리지 않게
  houseLook(isNightNow(), seasonscape.cover, dt);
  mp.update(dt);
  updateElderGate(dt);
  updateChief(dt);
  updateOwner(dt);
  const slow = dt * (catchShow ? showPace(catchShow.real, calm) : 1), held = fishing.frozen ? 0 : slow;      // 히트스톱: 사람과 물속 창도 낚싯줄과 함께 멈춘다. 잡은 순간에는 느리게 흐른다
  if (playing) {
    updatePlayer(held);
    updateArrival(dt);
    mp.sendPos(player.root.position.x, player.root.position.z, player.root.rotation.y, sitting);
    checkSpots();
    updateNine(dt);
    updateCatchShow(dt, slow); const to = liftGoal(); lifted = to ? Math.min(1, lifted + dt / LIFT.sec) : Math.max(0, lifted - dt / LIFT.sec); placeCamera(false);
    marker.rotation.z += dt * 2;
    if (area === 'duchon') minimap.draw(player.root, camYaw, [], homes.list(), chief.here ? chief.at : null);
  } else {
    updateNine(dt);
    idleSpin += dt * 0.08;
    lifted = 0; if (camera.view?.enabled) camera.clearViewOffset();
    camera.position.set(Math.sin(idleSpin) * 30, 18, Math.cos(idleSpin) * 30);
    camera.lookAt(0, 0, 0);
    player.update(dt, 0);
  }
  updateAction(dt);
  fishing.update(slow); syncFishFocus(); player.fish(fishing.pull); if (held) player.bendRod(fishing.bend, fishing.end); jolt = calm ? 0 : fishing.jolt; punch = calm ? 0 : fishing.punch + (catchShow ? punchAt(catchShow.real - 0.1, 1) : 0); shakeWater(); waterView.update(fishing.view(), held); harvestView.update(dt, playing && area === 'myfarm' && !document.body.classList.contains('sheet-open'), farm.state.plots.find((q) => q.crop)?.crop.id); syncRelease(); fr.update(dt); lair.update(dt, area === 'fishing', fishing.lure, playing ? meNow() : null); if (area === 'duchon') world.update(performance.now() / 1000 % 3600); if (area === 'festival') fest.update(dt); if (area === 'bazaar') bazaar.update(dt, player.root.position); if (area === 'gmarket') gmarket.update(dt, player.root.position); if (area === 'gunchung') gunchung.update(dt);
  syncBgm();
  syncLights(); if (settingsDlg.open) lightUI.sync();
  if (finale.on || drawSeat() || (entering && !entering.shown)) { /* 완주 장면이나 버스·쉬는 의자 장면이 화면을 다 덮는 동안은 뒤의 게임을 그리지 않는다 */ } else if (introEl.classList.contains('hidden')) lights.render(dt, player.root.position, NINE[area] ? !!NINE[area].zone.lights.motes : nightNow(), NINE[area]?.zone.mist); else renderer.render(scene, camera);   // 첫 화면 그림에 가려 안 보일 때는 가볍게
  if (entering?.shown) entering.drawn();
  endCatchShow();
  updateSeedRing();
  homes.updateLabels(camera, playing && area === 'duchon');
  places.updateLabels(camera, playing && area === 'duchon');
  chickenShop.update(dt, camera); fest.market.update(dt, camera);
  chickenShop.updateLabels(camera, playing && area === 'duchon');
  estate.updateLabels(camera, playing && area === 'duchon', player.root.position);
  bazaar.updateLabels(camera, playing && area === 'bazaar', player.root.position);
  gmarket.updateLabels(camera, playing && area === 'gmarket', player.root.position);
  gunchung.updateLabels(camera, playing && area === 'gunchung', player.root.position);
  fr.updateLabels(camera, playing && area === 'fishing');
  fest.updateLabels(camera, playing && area === 'festival', player.root.position);
  elders.updateLabels(camera, playing && area === 'duchon');
  coopStaff.updateLabels(camera, playing && area === 'duchon', player.root.position);
  chief.updateLabels(camera, playing && area === 'duchon');
  owner.updateLabels(camera, playing && area === 'duchon');
  neighborFarms.updateLabels(camera, playing && area === 'duchon', player.root.position);
  hc.updateLabels(camera, playing && area === 'hongcheon');
  if (area === 'hongcheon') hc.traffic.update(dt);
  cl.updateLabels(camera, playing && area === 'chulleong', player.root.position);
  mp.updateLabels(camera, playing);
  growthUI.updateLabel(camera, playing && !riding && !NINE[area] && !fishing.active && !catchShow && !isResting() && !finale.on, player.root.position, area === 'duchon' || area === 'myfarm');
  plotStatus.update(camera, playing && area === 'myfarm' && !document.body.classList.contains('sheet-open'), busy || !seedRing.hidden ? -1 : nearPlot(), growthUI.tag, !tutorial.on);
  if (tutorial.on && !tutorial.guide) farm.swapSeeds(seasonNow());      // 첫 퀘스트 중에는 처음 받은 씨앗이 늘 지금 계절 것이 되게
  tutorial.tick(); walkTodo();
  if (tutorial.step?.id === 'growing') farm.hurry(0, QUEST_GROW_SEC);
  requestAnimationFrame(frame);
}
placeCamera(true);
frame();

// 자동 시험용. 공개된 게임에서는 만들지 않는다(콘솔로 포인트를 바꾸지 못하게)
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.__game = {
  get bgm() { return bgm; }, scene, hc,
  player, farm, homes, elders, chief, owner, coopStaff, places, neighborFarms, trade, camera, enterRegion, REGIONS, mp, seasonscape, save, saveAll,
  get area() { return area; },
  fishing, reelSound, gear, fr, lair, fest, bazaar, gmarket, gunchung, market, setSheet, enterGMarket, enterGunchung, myfarm, travelMyFarm, leaveMyFarm, enterBazaar, travelBazaar, fishUI, travelFish, enterFishArea, showCatch, landFish, loadFish, sitAtHole,
  get caught() { return caught; },
  get playing() { return playing; },
  get arriving() { return arriving; },
  tutorial, questState, goTodo, growthUI, stamp, stampUI, did, NINE, enterNine, finale, nineBook,
  get cam() { return { yaw: camYaw, pitch: camPitch, dist: camDist }; },
  screenOf(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(camera);
    return [(v.x * 0.5 + 0.5) * window.innerWidth, (-v.y * 0.5 + 0.5) * window.innerHeight];
  },
};
