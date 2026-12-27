// 🏢 두촌부동산: 어르신 평상 옆(오른쪽) 작은 가게 모형과 앞에 서 있는 직원 NPC(가상 인물). 모두 코드로 그린 비공식 모형이에요.
// 밭을 사고파는 창은 estate-ui.js, 값과 규칙은 estate-rules.js / farm-rules.js 가 맡아요.
import * as THREE from 'three';
import { makeMat, currentQuality } from './gfx.js';
import { townModel } from './house.js';
import { heightAt } from './world.js';
import { buildingName } from './place-names.js';

export const ESTATE = { name: '두촌부동산', emoji: '🏢', x: 27, z: 33, rot: -Math.PI / 2 };   // 농협·터미널과 같은 줄(places.js) 오른쪽 끝. 이름은 setFace 가 면 이름으로 바꿔요
const mat = makeMat;
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };

// 앞면이 +z 인 단층 가게. 품질 '낮음'은 상자로 된 간단한 건물, 그 위는 규칙으로 지은 건물(town-rules.js): 붉은 기와 느낌 지붕, 큰 유리창, "매매·임대" 푯말, 앞 화단
function buildShop() {
  const g = new THREE.Group();
  const wall = mat('#f3ead6'), roof = mat('#9a4f3c'), glass = mat('#a9cbe0'), wood = mat('#7a5534'), sign = mat('#2f5a8a');
  if (currentQuality() !== 'low') g.add(townModel('estate'));
  else {
    g.add(box(6, 3, 3.6, wall, 0, 1.5, 0));
    g.add(box(6.8, 0.3, 4.6, roof, 0, 3.15, 0.4));
    const ridge = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.1, 4), roof);
    ridge.position.set(0, 3.9, 0.2); ridge.rotation.y = Math.PI / 4; ridge.scale.set(1, 1, 0.65);
    g.add(ridge);
    g.add(box(3, 1.7, 0.1, glass, -1.1, 1.4, 1.82));
    g.add(box(1.1, 2.1, 0.1, wood, 1.9, 1.05, 1.82));
    g.add(box(4.4, 0.7, 0.12, sign, 0, 2.75, 1.9));                    // 간판 자리 (글자는 화면 이름표)
  }
  g.add(box(0.12, 1.1, 0.12, wood, 2.9, 0.55, 3.2), box(1.3, 0.8, 0.08, mat('#f7f3ea'), 2.9, 1.3, 3.2));   // 앞 입간판 (매매·임대 푯말)
  g.add(box(6, 0.05, 2.6, mat('#aaa79d'), 0, 0.03, 2.7));            // 앞마당
  const planter = box(1.6, 0.35, 0.5, wood, -2.3, 0.18, 3.3);
  g.add(planter);
  [-2.8, -2.3, -1.8].forEach((x, i) => { const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), mat(['#e86f8a', '#f2c94c', '#e8e8f4'][i])); f.position.set(x, 0.5, 3.3); g.add(f); });
  g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  return g;
}

export function createEstate(scene, createCharacter) {
  const { x, z } = ESTATE, y = heightAt(x, z);
  const shop = buildShop();
  shop.position.set(x, y, z);
  shop.rotation.y = ESTATE.rot;   // 앞면(+z)이 서쪽(유저 밭·집터 쪽)을 본다
  scene.add(shop);
  shop.updateMatrixWorld(true);

  // 앞에 서 있는 직원 (남색 조끼, 방문객을 바라본다)
  const staff = createCharacter({ shirt: '#35557a', hat: false, hair: '#2f2a26' });
  const sp = shop.localToWorld(new THREE.Vector3(0.2, 0, 4.4)), sx = sp.x, sz = sp.z;
  staff.root.position.set(sx, heightAt(sx, sz), sz);
  staff.root.rotation.y = ESTATE.rot;
  scene.add(staff.root);

  const tag = document.createElement('div'); tag.className = 'tag sign'; tag.textContent = `${ESTATE.emoji} ${ESTATE.name}`;
  const bubble = document.createElement('div'); bubble.className = 'speech'; bubble.style.display = 'none';
  bubble.textContent = '밭이 더 필요하세요? 이쪽으로 오세요';
  const labels = document.getElementById('labels'); labels.append(tag, bubble);
  const head = new THREE.Vector3(sx, y + 2.1, sz), top = new THREE.Vector3(x, y + 5.2, z), v = new THREE.Vector3();
  const put = (el, p, camera, show) => {
    v.copy(p).project(camera);
    const vis = show && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && camera.position.distanceTo(p) < 60;
    el.style.display = vis ? '' : 'none';
    if (vis) el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px)`;
  };
  function updateLabels(camera, show, near) {
    put(tag, top, camera, show);
    put(bubble, head, camera, show && Math.hypot(near.x - sx, near.z - sz) < 7);
  }
  const t0 = performance.now();
  function update() { staff.update(0.016, 0); staff.root.position.y = heightAt(sx, sz); staff.root.rotation.y = ESTATE.rot + Math.sin((performance.now() - t0) / 2500) * 0.25; }
  const setFace = (regionName) => { tag.textContent = `${ESTATE.emoji} ${buildingName(regionName, 'estate')}`; };
  return { updateLabels, update, setFace, entrance: (() => { const e = shop.localToWorld(new THREE.Vector3(0.2, 0, 5.6)); return { x: e.x, z: e.z }; })(), shop };
}
