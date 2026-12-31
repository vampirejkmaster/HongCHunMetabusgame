// 날씨·계절 연출. 계절은 실제 달력과 상관없이 실제 시간 일주일마다 봄→여름→가을→겨울로 돌고(game-season.js), 현재 날씨는 무료 공개 날씨 서비스(Open-Meteo, 열쇠 불필요)에서 홍천읍 좌표로 읽어 와요.
// 날씨를 못 읽어 오면 계절 분위기만 적용해요. 주소 끝에 ?weather=snow (rain, clear, cloud, fog) ?season=autumn 을 붙이면 미리 볼 수 있어요.
import * as THREE from 'three';
import { gameSeason, daysLeft, SEASON_KO } from './game-season.js';
import { clockText, isNightHour } from './game-time.js';

const LAT = 37.69, LON = 127.89;   // 홍천읍 근처
const SEASONS = {
  spring: { name: '봄', sky: '#d4e4dc', ground: '#6e7a48', sun: 1.6 },
  summer: { name: '여름', sky: '#bcd9ea', ground: '#5d7d3c', sun: 1.8 },
  autumn: { name: '가을', sky: '#e0cfae', ground: '#8a6d3a', sun: 1.5 },
  winter: { name: '겨울', sky: '#dde5ec', ground: '#8a8f94', sun: 1.3 },
};

// 날씨 코드 → 우리 분류 (clear / cloud / fog / rain / snow)
function kindOf(code) {
  if (code === 0 || code === 1) return 'clear';
  if (code === 2 || code === 3) return 'cloud';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return 'rain';
  return 'cloud';
}
const KIND_TEXT = { clear: ['☀️', '맑음'], cloud: ['⛅', '흐림'], fog: ['🌫️', '안개'], rain: ['🌧️', '비'], snow: ['❄️', '눈'] };

export function createWeather({ scene, camera, hemi, sun, onText }) {
  const season = gameSeason(Date.now());
  let mood = null;   // 그곳만의 정해진 하늘·안개(미약골의 이른 아침). 있으면 날씨·밤낮보다 먼저다
  let misty = false;  // 높이 안개(lights.js)가 켜져 있으면 안개 낀 날에도 먼 산꼭대기가 드러나게 전체 안개를 옅게 한다
  let kind = 'clear', isDay = true, temp = null, live = false, clockStr = '';   // isDay·시계는 게임 시간, 기온·날씨는 실제 홍천

  const S = SEASONS[season];
  const grey = new THREE.Color('#9aa3a8'), white = new THREE.Color('#eef2f5'), night = new THREE.Color('#3a4358');

  // 비: 길쭉한 줄 / 눈: 동그란 점. 카메라 둘레 상자 안에서만 내리고, 땅에 닿으면 위로 되돌려 재활용한다.
  const BOX = { w: 44, h: 26, d: 44 };
  const N_RAIN = 700, N_SNOW = 900;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(N_RAIN * 6);
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#cfe0ee', transparent: true, opacity: 0.55 }));
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(N_SNOW * 3);
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  // 눈송이를 동그랗게 보이게 하는 작은 그림 (네모 점 대신)
  const dot = document.createElement('canvas'); dot.width = dot.height = 32;
  const dg = dot.getContext('2d'); const grad = dg.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.5, 'rgba(255,255,255,.8)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  dg.fillStyle = grad; dg.fillRect(0, 0, 32, 32);
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), size: 0.45, transparent: true, opacity: 0.95, depthWrite: false }));
  rain.frustumCulled = snow.frustumCulled = false;
  rain.visible = snow.visible = false;
  scene.add(rain, snow);
  const rnd = (a) => (Math.random() - 0.5) * a;
  for (let i = 0; i < N_RAIN; i++) { rainPos[i * 6] = rnd(BOX.w); rainPos[i * 6 + 1] = Math.random() * BOX.h; rainPos[i * 6 + 2] = rnd(BOX.d); }
  for (let i = 0; i < N_SNOW; i++) { snowPos[i * 3] = rnd(BOX.w); snowPos[i * 3 + 1] = Math.random() * BOX.h; snowPos[i * 3 + 2] = rnd(BOX.d); }

  function applyLook() {
    const sky = new THREE.Color(S.sky);
    let light = S.sun, hemiI = 1.3, fogNear = 60, fogFar = 150;
    if (kind === 'cloud') { sky.lerp(grey, 0.35); light *= 0.7; hemiI = 1.2; }
    if (kind === 'rain') { sky.lerp(grey, 0.6); light *= 0.45; hemiI = 1.05; fogNear = 35; fogFar = 105; }
    if (kind === 'snow') { sky.lerp(white, 0.55); light *= 0.6; hemiI = 1.25; fogNear = 40; fogFar = 115; }
    if (kind === 'fog') { sky.lerp(white, 0.4).lerp(grey, 0.2); light *= misty ? 0.7 : 0.5; fogNear = misty ? 40 : 15; fogFar = misty ? 170 : 70; }
    if (!isDay) { sky.lerp(night, 0.6); light *= 0.35; hemiI *= 0.7; }
    if (mood) { sky.set(mood.sky); light = mood.light; hemiI = mood.hemi; fogNear = mood.fogNear; fogFar = mood.fogFar; }
    scene.background = sky;
    scene.fog.color.copy(sky); scene.fog.near = fogNear; scene.fog.far = fogFar;
    sun.intensity = light; hemi.intensity = hemiI; sun.color.set(mood?.sun ?? '#fff4dd');
    rain.visible = !mood && kind === 'rain';
    snow.visible = !mood && kind === 'snow';
    if (mood) { onText(mood.text); return; }
    const [emoji, label] = KIND_TEXT[kind];
    onText(`${clockStr ? clockStr + ' · ' : ''}${emoji} ${label}${temp != null ? ` ${Math.round(temp)}°` : ''} · ${SEASON_KO[gameSeason(Date.now())]} (${daysLeft(Date.now())}일 남음)${live ? '' : ' (날씨는 미반영)'}`);
  }

  async function load() {
    applyLook();
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,weather_code,is_day&timezone=Asia%2FSeoul`;
      const res = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!res.ok) throw new Error(res.status);
      const c = (await res.json()).current;
      kind = kindOf(c.weather_code); temp = c.temperature_2m; live = true;
      applyLook();
    } catch { /* 계절 분위기만 유지 */ }
  }
  load();
  setInterval(load, 15 * 60 * 1000);   // 15분마다 다시 확인

  function update(dt) {
    if (kind !== 'rain' && kind !== 'snow') return;
    const c = camera.position;
    if (kind === 'rain') {
      for (let i = 0; i < N_RAIN; i++) {
        let y = rainPos[i * 6 + 1] - 24 * dt;
        if (y < 0) { y += BOX.h; rainPos[i * 6] = rnd(BOX.w); rainPos[i * 6 + 2] = rnd(BOX.d); }
        rainPos[i * 6 + 1] = y;
        rainPos[i * 6 + 3] = rainPos[i * 6] - 0.12; rainPos[i * 6 + 4] = y + 0.9; rainPos[i * 6 + 5] = rainPos[i * 6 + 2];
      }
      rainGeo.attributes.position.needsUpdate = true;
      rain.position.set(c.x, c.y - 8, c.z);
    } else {
      const t = performance.now() / 1000;
      for (let i = 0; i < N_SNOW; i++) {
        let y = snowPos[i * 3 + 1] - 1.6 * dt;                         // 눈은 천천히
        if (y < 0) { y += BOX.h; snowPos[i * 3] = rnd(BOX.w); snowPos[i * 3 + 2] = rnd(BOX.d); }
        snowPos[i * 3 + 1] = y;
        snowPos[i * 3] += Math.sin(t * 0.8 + i) * 0.25 * dt;          // 살랑살랑
      }
      snowGeo.attributes.position.needsUpdate = true;
      snow.position.set(c.x, c.y - 8, c.z);
    }
  }
  // 게임 시각(0~24)을 받아 밤낮과 시계를 맞춘다. 바뀔 때만 다시 그린다 (시계는 게임 10분 = 실제 20초마다)
  function setGameHour(h) {
    const str = clockText(h), day = !isNightHour(h);
    if (str === clockStr && day === isDay) return;
    clockStr = str; isDay = day; applyLook();
  }
  function setMist(on) { if (misty !== on) { misty = on; applyLook(); } }
  function setMood(m) { if (mood !== m) { mood = m; applyLook(); } }
  return { update, setGameHour, setMist, setMood, get kind() { return kind; }, season };
}
