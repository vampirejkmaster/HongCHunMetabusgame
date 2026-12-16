// 플레이어 캐릭터: 둥근 몸통에 챙 넓은 모자를 쓴 농부 (자체 디자인)
import * as THREE from 'three';

const mat = (color) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.8 });

export function createCharacter() {
  const root = new THREE.Group();   // 위치·방향
  const body = new THREE.Group();   // 걸을 때 통통 튀는 부분
  root.add(body);

  // 다리
  const legMat = mat('#4d5b7a');
  const shoeMat = mat('#3a2c22');
  const legs = [-0.17, 0.17].map((x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.62, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 8), legMat);
    leg.position.y = -0.27;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.32), shoeMat);
    shoe.position.set(0, -0.54, 0.05);
    pivot.add(leg, shoe);
    body.add(pivot);
    return pivot;
  });

  // 몸통 (멜빵바지 느낌)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 0.35, 4, 10), mat('#d9774a'));
  torso.position.y = 0.98;
  const overall = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.34, 0.35, 10), mat('#4f6f8f'));
  overall.position.y = 0.8;
  body.add(torso, overall);

  // 팔
  const skin = mat('#f0c9a0');
  const arms = [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.4, 1.15, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.3, 3, 6), mat('#d9774a'));
    arm.position.y = -0.2;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), skin);
    hand.position.y = -0.42;
    pivot.add(arm, hand);
    body.add(pivot);
    return pivot;
  });

  // 머리
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), skin);
  head.position.y = 1.62;
  const eyeMat = mat('#2a2a2a');
  [-0.11, 0.11].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eyeMat);
    eye.position.set(x, 1.66, 0.29);
    body.add(eye);
  });
  const cheekMat = mat('#e89a8a');
  [-0.19, 0.19].forEach((x) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), cheekMat);
    cheek.position.set(x, 1.56, 0.26);
    cheek.scale.z = 0.4;
    body.add(cheek);
  });
  body.add(head);

  // 갈색 밀짚모자 (모두의 기본 지급 모자)
  const hatMat = mat('#b9894a');
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 14), hatMat);
  brim.position.y = 1.85;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.25, 12), hatMat);
  crown.position.y = 1.98;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.06, 12), mat('#6e4a2a'));
  band.position.y = 1.9;
  body.add(brim, crown, band);

  body.traverse((m) => { if (m.isMesh) m.castShadow = true; });

  // 발밑 그림자 동그라미 (그림자가 약할 때도 땅에 붙어 보이게)
  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 16),
    new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.18, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.03;
  root.add(blob);

  // ---------- 동작 ----------
  let walkPhase = 0;
  let waveTime = 0;

  function update(dt, speed01) {
    // speed01: 0 = 서 있음, 1 = 걷는 중
    walkPhase += dt * 9 * speed01;
    const swing = Math.sin(walkPhase) * 0.6 * speed01;
    legs[0].rotation.x = swing;
    legs[1].rotation.x = -swing;
    arms[0].rotation.x = -swing * 0.8;
    arms[1].rotation.x = swing * 0.8;
    body.position.y = Math.abs(Math.sin(walkPhase)) * 0.06 * speed01;

    // 인사 동작: 오른팔을 들어 흔든다
    if (waveTime > 0) {
      waveTime -= dt;
      arms[1].rotation.x = 0;
      arms[1].rotation.z = 2.6 + Math.sin(waveTime * 14) * 0.35;
    } else {
      arms[1].rotation.z = 0;
    }
  }

  function wave() { waveTime = 1.6; }

  return { root, update, wave };
}
