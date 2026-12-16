// 플레이어 캐릭터: 둥근 몸통에 챙 넓은 모자를 쓴 농부 (자체 디자인)
import * as THREE from 'three';

const mat = (color) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.8 });

// opts: shirt(윗옷 색), hat(밀짚모자 쓰기, 기본 true), hair(머리카락 색, 없으면 안 그림), beard(수염 색), scale(몸 크기)
export function createCharacter(opts = {}) {
  const { shirt = '#d9774a', hat = true, hair = null, beard = null, scale = 1 } = opts;
  const root = new THREE.Group();   // 위치·방향
  const body = new THREE.Group();   // 걸을 때 통통 튀는 부분
  root.add(body);
  const upper = new THREE.Group();  // 허리 위쪽: 앉거나 인사할 때 허리를 굽히는 축
  upper.position.y = 0.62;
  const top = new THREE.Group();    // 허리 위 부품들은 원래 높이 그대로 두려고 한 단계 더 둔다
  top.position.y = -0.62;
  upper.add(top);
  body.add(upper);
  if (scale !== 1) root.scale.setScalar(scale);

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
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 0.35, 4, 10), mat(shirt));
  torso.position.y = 0.98;
  const overall = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.34, 0.35, 10), mat('#4f6f8f'));
  overall.position.y = 0.8;
  top.add(torso, overall);

  // 팔
  const skin = mat('#f0c9a0');
  const arms = [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.4, 1.15, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.3, 3, 6), mat(shirt));
    arm.position.y = -0.2;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), skin);
    hand.position.y = -0.42;
    pivot.add(arm, hand);
    pivot.userData.rest = pivot.position.clone();
    top.add(pivot);
    return pivot;
  });

  // 머리
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), skin);
  head.position.y = 1.62;
  const eyeMat = mat('#2a2a2a');
  [-0.11, 0.11].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eyeMat);
    eye.position.set(x, 1.66, 0.29);
    top.add(eye);
  });
  const cheekMat = mat('#e89a8a');
  [-0.19, 0.19].forEach((x) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), cheekMat);
    cheek.position.set(x, 1.56, 0.26);
    cheek.scale.z = 0.4;
    top.add(cheek);
  });
  top.add(head);

  // 갈색 밀짚모자 (모두의 기본 지급 모자)
  const hatMat = mat('#b9894a');
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 14), hatMat);
  brim.position.y = 1.85;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.25, 12), hatMat);
  crown.position.y = 1.98;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.06, 12), mat('#6e4a2a'));
  band.position.y = 1.9;
  if (hat) top.add(brim, crown, band);
  if (hair) {   // 머리카락: 이마 위까지만 덮는 모자 모양
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.345, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), mat(hair));
    cap.position.set(0, 1.62, -0.02);
    top.add(cap);
  }
  if (beard) {   // 턱수염
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mat(beard));
    b.position.set(0, 1.4, 0.2); b.scale.set(1, 0.9, 0.6);
    top.add(b);
  }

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
  let bowTime = 0;      // 잠깐 인사하는 시간
  let bowHold = false;  // 인사하고 서 있는 중(계속 유지)
  let sitWant = false, sitMode = 'chair';
  let sitK = 0, bowK = 0;   // 0 = 평소 모습, 1 = 앉은/인사한 모습 (부드럽게 바뀜)
  const SIT = { chair: { drop: 0.12, leg: -1.25 }, floor: { drop: 0.5, leg: -1.5 } };   // 의자에 앉기 / 평상 바닥에 앉기
  const ease = (k, want, dt, rate) => k + (want - k) * Math.min(1, dt * rate);

  function update(dt, speed01) {
    // speed01: 0 = 서 있음, 1 = 걷는 중
    if (sitWant) speed01 = 0;
    walkPhase += dt * 9 * speed01;
    const swing = Math.sin(walkPhase) * 0.6 * speed01;
    bowTime = Math.max(0, bowTime - dt);
    sitK = ease(sitK, sitWant ? 1 : 0, dt, 9);
    bowK = ease(bowK, bowHold || bowTime > 0 ? 1 : 0, dt, 8);

    const sp = SIT[sitMode];
    legs[0].rotation.x = swing * (1 - sitK) + sp.leg * sitK;
    legs[1].rotation.x = -swing * (1 - sitK) + sp.leg * sitK;
    body.position.y = Math.abs(Math.sin(walkPhase)) * 0.06 * speed01 - sp.drop * sitK;
    upper.rotation.x = 0.38 * bowK - 0.04 * sitK;

    arms[0].rotation.x = -swing * 0.8 * (1 - sitK) - 0.7 * sitK;
    arms[1].rotation.x = swing * 0.8 * (1 - sitK) - 0.7 * sitK;
    arms[0].rotation.z = 0; arms[1].rotation.z = 0;
    // 인사 동작(손 흔들기): 오른팔을 들어 흔든다
    if (waveTime > 0 && bowK < 0.5) {
      waveTime -= dt;
      arms[1].rotation.x = 0;
      arms[1].rotation.z = 2.6 + Math.sin(waveTime * 14) * 0.35;
    }
    // 공손한 인사: 두 손을 배 앞에 모은다 (팔이 짧아서 어깨 자리를 앞쪽 안으로 옮긴다)
    arms.forEach((a, n) => {
      const side = n === 0 ? -1 : 1, rest = a.userData.rest;
      a.position.set(rest.x * (1 - bowK) + side * 0.2 * bowK, rest.y - 0.06 * bowK, rest.z + 0.28 * bowK);
      if (bowK > 0.01) {
        a.rotation.x = a.rotation.x * (1 - bowK) - 1.25 * bowK;
        a.rotation.z = a.rotation.z * (1 - bowK) - side * 0.5 * bowK;
      }
    });
  }

  function wave() { waveTime = 1.6; }
  return {
    root, update, wave,
    sit(on, mode = 'chair') { sitWant = !!on; if (SIT[mode]) sitMode = mode; },
    get sitting() { return sitWant; },
    bow(sec = 1.6) { bowTime = sec; },        // 잠깐 공손히 인사
    holdBow(on) { bowHold = !!on; },          // 풀 때까지 인사한 자세 유지
  };
}
