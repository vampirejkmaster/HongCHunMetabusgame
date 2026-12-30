// 📋 시세 게시판: 5일장(bazaar.js)과 일반 시장(gmarket.js) 입구에 똑같이 세우는 게시판과 시세 안내원, 그리고 누르면 열리는 시세 창.
import * as THREE from 'three';
import { makeMat } from './gfx.js';
import { ITEMS, GRADES } from './items.js';
import { CROPS, isInSeason } from './farm-rules.js';
import { CROP_IDS, BULK_FULL, BULK_MID, merchantPrice, isLow } from './market-rules.js';

const box = (w, h, d, color, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makeMat(color)); b.position.set(x, y, z); return b; };

// 게시판 앞면 글씨: 작물마다 보통(중) 품질 값
function face(venue) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#2f4a3a'; g.fillRect(0, 0, 768, 512);
  g.fillStyle = '#ffe9a8'; g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.fillText('오늘의 시세', 384, 80);
  g.font = 'bold 44px sans-serif'; g.fillStyle = '#ffffff';
  CROP_IDS.forEach((id, i) => {
    const x = i % 2 ? 410 : 40, y = 150 + Math.floor(i / 2) * 80;
    g.textAlign = 'left'; g.fillText(`${CROPS[id].emoji} ${CROPS[id].name}`, x, y);
    g.textAlign = 'right'; g.fillText(`${merchantPrice(id, 1, venue)}P`, x + 318, y);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// 게시판과 안내원을 (lx, lz)에 남쪽을 보게 세운다. front 는 손님이 서는 자리(root 기준)
export function buildPriceBoard(createCharacter, venue, lx, lz) {
  const group = new THREE.Group(); group.position.set(lx, 0, lz);
  for (const sx of [-1.75, 1.75]) group.add(box(0.16, 3.4, 0.16, '#6e5232', sx, 1.7, 0));
  group.add(box(3.7, 2.4, 0.12, '#6e5232', 0, 2.1, 0), box(4.1, 0.16, 0.9, '#c8554a', 0, 3.5, 0.1));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.15), new THREE.MeshBasicMaterial({ map: face(venue) }));
  screen.position.set(0, 2.1, 0.08); group.add(screen);
  const npc = createCharacter({ shirt: '#f2b632', hat: true, hair: '#3a332c' });      // 노란 옷: 손님들 사이에서 눈에 띄게
  npc.root.position.set(-2.5, 0, 0.9); group.add(npc.root);
  let wave = 2;
  return {
    group, front: { x: lx, z: lz + 2.2 }, tagPos: new THREE.Vector3(lx - 2.5, 2.6, lz + 0.9),
    update(dt) { npc.update(dt, 0); if ((wave -= dt) <= 0) { wave = 6; npc.wave(); } },
  };
}

// 시세 창. venue: 처음 보여 줄 장터
export function createPriceUI(market, bodyEl, getSeason) {
  let venue = 'general';
  function render() {
    const season = getSeason(), fish = Object.keys(ITEMS).filter((id) => ITEMS[id].kind === 'fish' && ITEMS[id].live);
    const tab = (v, name) => `<button data-venue="${v}" class="${venue === v ? 'on' : ''}" aria-pressed="${venue === v}">${name}</button>`;
    bodyEl.innerHTML = `<div class="tabs">${tab('general', '🛒 일반 시장')}${tab('fair', '🧺 5일장')}</div>
      <p class="hint">떠돌이 상인이 1개에 쳐주는 가장 높은 값이에요. 품질이 좋을수록 비싸요. 하 품질은 팔 수 없고, 📦 창고에서 기부해요.</p>
      <table class="price-table"><thead><tr><th scope="col">작물</th>${GRADES.map((g) => `<th scope="col">${g}</th>`).join('')}</tr></thead><tbody>
      ${CROP_IDS.map((id) => `<tr><th scope="row">${CROPS[id].emoji} ${CROPS[id].name}${isInSeason(id, season) ? ' <small class="season">지금 심어요</small>' : ''}${venue === 'general' && market.soldToday(id) ? `<small>오늘 ${market.soldToday(id)}개 팔았어요</small>` : ''}</th>${GRADES.map((_, g) => (isLow(id, g) ? '<td>기부</td>' : `<td>${merchantPrice(id, g, venue)}P</td>`)).join('')}</tr>`).join('')}
      </tbody></table>
      <p class="hint small">${venue === 'general' ? `📉 같은 작물을 상인에게 하루 ${BULK_FULL}개까지 제값, ${BULK_MID}개까지 0.7배, 그 뒤 0.5배로 팔아요. 5일장과 이웃끼리 거래는 세지 않아요.` : '🧺 5일장은 많이 팔아도 값이 내려가지 않아요. 팔려면 홍천군청에서 좌판을 신청해야 해요.'}</p>
      <p class="hint small">🐟 물고기: ${fish.map((id) => `${ITEMS[id].name} ${merchantPrice(id, 1, venue)}P`).join(' · ')}</p>`;
  }
  bodyEl.addEventListener('click', (e) => { const b = e.target.closest('button[data-venue]'); if (b) { venue = b.dataset.venue; render(); } });
  return { render, show(v) { venue = v; render(); } };
}
