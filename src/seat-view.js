// 🪟 앉아서 바라보는 3D 장면(버스 창밖, 쉬는 의자)을 화면 가득 보여 준다. 게임의 그리기 도구(renderer)를 빌려 그린 뒤 장면의 캔버스로 옮긴다
// 시간·글·건너뛰기는 busride.js 와 rest.js 가 따로 돌린다. 그래서 3D 를 못 그려도 장면은 끝까지 간다
import * as THREE from 'three';
import { createFarmer } from './farmer.js';
import { disposeModel } from './gfx.js';

let renderer = null, look = () => ({}), now = null;
// me(): { who, band } 지금 내 캐릭터의 모습
export function initSeatView(r, me) { renderer = r; look = me; }

// wrap: 화면을 덮는 칸. build(): { scene, camera, seat(농부가 앉는 자리), fit(가로 ÷ 세로), update(초) }. time(): 장면이 시작된 뒤 지난 초
// → 치우는 함수. 만든 모양·재질·그림·농부를 모두 지운다
export function openSeat(wrap, build, time) {
  const canvas = document.createElement('canvas'); wrap.prepend(canvas);
  const me = now = { wrap, canvas, ctx: canvas.getContext('2d'), build, time, view: null, farmer: null, last: 0, broken: !renderer };
  return () => {
    if (now === me) now = null;
    if (me.farmer) { me.farmer.root.removeFromParent(); me.farmer.dispose(); }
    if (me.view) { me.view.scene.background?.dispose?.(); disposeModel(me.view.scene); }
    me.view = me.farmer = null;
  };
}
function open(s) {
  s.view = s.build(); const { who, band } = look();
  s.farmer = createFarmer(who); if (band) s.farmer.wearBand();
  s.farmer.sit(true, 'chair'); s.view.seat.add(s.farmer.root);
}
// 매 프레임 마을을 그리기 전에 부른다. 이 장면이 화면을 다 덮었으면 true(뒤의 마을은 그리지 않아도 된다)
export function drawSeat() {
  const s = now; if (!s) return false;
  if (!s.broken) try {
    if (!s.view) open(s);
    const w = window.innerWidth, h = window.innerHeight, big = renderer.domElement, t = s.time(), { scene, camera } = s.view;
    if (s.canvas.width !== big.width || s.canvas.height !== big.height) { s.canvas.width = big.width; s.canvas.height = big.height; camera.aspect = w / h; s.view.fit(camera.aspect); camera.updateProjectionMatrix(); }
    s.view.update(t); s.farmer.update(Math.min(0.1, Math.max(0, t - s.last)), 0); s.last = t;
    renderer.setRenderTarget(null); renderer.setViewport(0, 0, w, h); renderer.render(scene, camera);
    s.ctx.drawImage(big, 0, 0);
  } catch (e) { s.broken = true; console.warn('장면을 3D로 그리지 못했어요', e); }
  return s.wrap.style.opacity === '1';
}

// ---------- 두 장면이 함께 쓰는 도구 ----------
const c = new THREE.Color();
export const mixed = (a, b, k) => '#' + new THREE.Color(a).lerp(c.set(b), k).getHexString();
// 위에서 아래로 물드는 하늘
export function skyOf(colors) {
  const cv = document.createElement('canvas'); cv.width = 2; cv.height = 128;
  const g = cv.getContext('2d'), s = g.createLinearGradient(0, 0, 0, 128); colors.forEach((q, i) => s.addColorStop(i / (colors.length - 1), q)); g.fillStyle = s; g.fillRect(0, 0, 2, 128);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// 가운데가 밝고 둘레로 옅어지는 동그라미(해·꽃잎·눈송이). hard: 0 번짐 ~ 1 또렷함
export function dotTexture(hard = 0.7) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'), s = g.createRadialGradient(32, 32, 32 * hard * 0.95, 32, 32, 32); s.addColorStop(0, 'rgba(255,255,255,1)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
