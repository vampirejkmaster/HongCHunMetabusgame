// 미니맵: 위에서 내려다본 지도. 내 위치는 가운데, 화면이 향한 쪽이 위쪽이다.
// 탭하면 가까이 보기 / 전체 보기가 바뀐다.
import { heightAt, WALK_RADIUS } from './world.js';
import { inRiver, inRoad } from './roads.js';
import { LOTS, LOT_HALF } from './lots.js';
import { PLACES } from './places.js';

const SIZE = 132;
const HALF = 70;            // 지도에 그려 둔 범위: 가운데에서 ±70
const PX = 4;               // 지도 1칸당 그림 픽셀

// 지형 그림은 한 번만 그려 두고 매 프레임 돌려서 붙인다 (그림판에 미리 그려 둔 지도를 돌리는 것과 같음)
function paintBackground() {
  const n = HALF * 2 * PX;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  const step = 2;
  for (let i = 0; i < n; i += step) {
    for (let j = 0; j < n; j += step) {
      const x = i / PX - HALF, z = j / PX - HALF;
      const h = heightAt(x, z);
      let col = [150, 170, 100];                                   // 들판
      if (h > 2.5) { const t = Math.min(1, (h - 2.5) / 7); col = col.map((v, k) => v + ([84, 120, 70][k] - v) * t); } // 산
      if (inRiver(x, z)) col = [111, 166, 192];                                   // 하천
      else if (inRoad(x, z)) col = [205, 188, 145];                                // 길
      g.fillStyle = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`;
      g.fillRect(i, j, step, step);
    }
  }
  // 집터
  g.fillStyle = 'rgba(183,166,118,.9)';
  for (const l of LOTS) g.fillRect((l.x - LOT_HALF.w + HALF) * PX, (l.z - LOT_HALF.d + HALF) * PX, LOT_HALF.w * 2 * PX, LOT_HALF.d * 2 * PX);
  // 걸어갈 수 있는 한계선
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.setLineDash([8, 8]); g.lineWidth = 2;
  g.beginPath(); g.arc(HALF * PX, HALF * PX, WALK_RADIUS * PX, 0, Math.PI * 2); g.stroke();
  return c;
}

// 지금 있는 곳 이름. 마을 한가운데처럼 부를 이름이 없는 곳은 빈 글(이름표를 숨긴다)      nameOf: 건물 id → 내 면의 건물 이름(건물에 붙은 이름표와 같다)
export function placeName(x, z, homes, nameOf) {
  for (const h of homes) if (Math.abs(x - h.x) < LOT_HALF.w && Math.abs(z - h.z) < LOT_HALF.d) return h.key === 'me' ? '우리 집' : '이웃집';
  for (const p of PLACES) if (Math.hypot(x - p.x, z - p.z) < 8) return nameOf(p.id) + ' 앞';
  if (Math.hypot(x - 28, z - 8) < 24) return '';
  if (inRiver(x, z)) return '냇가';
  if (heightAt(x, z) > 4) return '산자락';
  return '들판';
}

export function createMinimap(canvas, tagEl, nameOf) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = canvas.height = SIZE * dpr;
  const g = canvas.getContext('2d');
  const bg = paintBackground();
  const zooms = [{ r: 26 }, { r: 48 }];   // 가까이 / 전체
  let zi = 0;
  canvas.addEventListener('click', () => { zi = (zi + 1) % zooms.length; });

  function draw(player, camYaw, plots, homes, chief) {
    const px = player.position.x, pz = player.position.z;
    const s = (SIZE * dpr) / 2 / zooms[zi].r;       // 지도 1칸이 화면 몇 픽셀인지
    const c = (SIZE * dpr) / 2;
    const rot = -Math.PI / 2 - Math.atan2(Math.cos(camYaw), Math.sin(camYaw));
    const cos = Math.cos(rot), sin = Math.sin(rot);
    const to = (x, z) => [c + s * ((x - px) * cos - (z - pz) * sin), c + s * ((x - px) * sin + (z - pz) * cos)];

    g.clearRect(0, 0, canvas.width, canvas.height);
    g.save();
    g.beginPath(); g.arc(c, c, c, 0, Math.PI * 2); g.clip();
    g.fillStyle = '#4e6b3c'; g.fillRect(0, 0, canvas.width, canvas.height);
    g.translate(c, c); g.rotate(rot); g.scale(s, s); g.translate(-px, -pz);
    g.drawImage(bg, -HALF, -HALF, HALF * 2, HALF * 2);
    // 내 밭: 흙색, 자라는 중은 연두, 수확 가능은 노랑
    for (const p of plots) {
      g.fillStyle = '#8a6440';
      g.fillRect(p.x - 3.3, p.z - 1.8, 6.6, 3.6);
      if (!p.crop) continue;
      g.fillStyle = p.stage >= 3 ? '#f6d860' : '#7cb34a';
      g.fillRect(p.x - 3.3, p.z - 1.8, 6.6, 3.6);
    }
    g.restore();

    // 장소 표시 (지도를 돌려도 그림은 똑바로)
    g.font = `${13 * dpr}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const l of [...PLACES, ...homes.map((h) => ({ ...h, emoji: h.key === 'me' ? '🏡' : '🏠' })), ...(chief ? [{ x: chief.x, z: chief.z, emoji: '🧑‍🌾' }] : [])]) {
      const [x, y] = to(l.x, l.z);
      if (Math.hypot(x - c, y - c) < c - 10 * dpr) g.fillText(l.emoji, x, y);
    }
    // 내 위치 화살표 (바라보는 방향)
    const f = player.rotation.y;
    const a = Math.atan2(Math.cos(f), Math.sin(f)) + rot;
    g.save();
    g.translate(c, c); g.rotate(a);
    g.fillStyle = '#e0533a'; g.strokeStyle = '#fff'; g.lineWidth = 2 * dpr;
    g.beginPath(); g.moveTo(9 * dpr, 0); g.lineTo(-6 * dpr, 6 * dpr); g.lineTo(-3 * dpr, 0); g.lineTo(-6 * dpr, -6 * dpr); g.closePath();
    g.fill(); g.stroke();
    g.restore();
    // 위쪽 표시(화면이 향한 방향)
    g.fillStyle = 'rgba(255,255,255,.9)';
    g.beginPath(); g.moveTo(c, 4 * dpr); g.lineTo(c - 5 * dpr, 12 * dpr); g.lineTo(c + 5 * dpr, 12 * dpr); g.closePath(); g.fill();

    const name = placeName(px, pz, homes, nameOf);
    tagEl.style.visibility = name ? '' : 'hidden';                // 자리는 그대로 두어 아래 글이 움직이지 않는다
    if (name) tagEl.textContent = '📍 ' + name;
  }
  return { draw };
}
