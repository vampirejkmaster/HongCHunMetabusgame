// 플레이어 캐릭터: 둥근 몸통에 챙 넓은 모자를 쓴 농부 (자체 디자인)
import * as THREE from 'three';
import { makeMat } from './gfx.js';

const mat = (color) => makeMat(color, { roughness: 0.8 });

// 먹는 동작: t초에 손이 입까지 올라온 정도 lift(0~1), 잔을 기울인 정도 sip(0~1)
export const BITES = 4, EAT_SEC = { chicken: 7.2, beer: 4 };
const ramp = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
export function eatPose(kind, t) {
  if (kind === 'beer') return { lift: ramp(0.2, 0.9, t) * (1 - ramp(2.9, 3.6, t)), sip: ramp(0.8, 1.2, t) * (1 - ramp(2.5, 2.9, t)) };
  const one = EAT_SEC.chicken / BITES, p = (t % one) / one;                    // 한 입: 들고, 베어 물고, 내린다
  return { lift: t >= EAT_SEC.chicken ? 0 : ramp(0, 0.3, p) * (1 - ramp(0.68, 0.98, p)), sip: 0 };
}

// opts: shirt(윗옷 색), hat(밀짚모자 쓰기, 기본 true), hair(머리카락 색, 없으면 안 그림), beard(수염 색), scale(몸 크기), artisan(헌팅캡·돋보기안경·콧수염·가죽 앞치마·장부)
export function createCharacter(opts = {}) {
  const { shirt = '#d9774a', hat = true, hair = null, beard = null, scale = 1, padded = false, hood = null, suit = false, longHair = false, artisan = false } = opts;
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
  if (suit) overall.material = mat('#262b36');          // 정장 바지
  top.add(torso, overall);
  if (suit) {                                          // 정장: 흰 셔츠 앞섶과 넥타이
    const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.42, 0.06), mat('#f4f4f0')); shirtFront.position.set(0, 1.05, 0.31);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.04), mat('#8f2f3b')); tie.position.set(0, 1.03, 0.35);
    top.add(shirtFront, tie);
  }
  if (padded) {                       // 두꺼운 패딩 점퍼: 통통한 몸통 + 가로 누빔 줄 + 목도리
    torso.scale.set(1.28, 1.08, 1.32);
    const quilt = mat(new THREE.Color(shirt).multiplyScalar(0.72).getStyle());
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.022, 5, 16), quilt); r.rotation.x = Math.PI / 2; r.position.y = 0.82 + i * 0.2; r.scale.set(1, 1.08, 1); top.add(r); }
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.085, 6, 14), mat('#d9453a')); scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.36; top.add(scarf);
  }

  // 팔
  const skin = mat('#f0c9a0');
  const arms = [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.4, 1.15, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.3, 3, 6), mat(shirt));
    if (padded) arm.scale.set(1.55, 1, 1.55);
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
  if (hood) {   // 털모자(비니)
    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(hood)); beanie.position.set(0, 1.64, -0.01);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat('#f4efe2')); pom.position.set(0, 2.0, 0); top.add(beanie, pom);
  }
  if (hair) {   // 머리카락: 이마 위까지만 덮는 모자 모양
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.345, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), mat(hair));
    cap.position.set(0, 1.62, -0.02);
    top.add(cap);
  }
  if (longHair && hair) {   // 긴 머리: 뒤로 흘러내리는 머리카락
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), mat(hair));
    back.position.set(0, 1.45, -0.12); back.scale.set(1.05, 1.2, 0.8); top.add(back);
  }
  if (beard) {   // 턱수염
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mat(beard));
    b.position.set(0, 1.4, 0.2); b.scale.set(1, 0.9, 0.6);
    top.add(b);
  }

  if (artisan) {   // 거래소 장인: 오래 일한 중년 상인
    const part = (geo, color, x, y, z) => { const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); top.add(m); return m; };
    const leather = '#7a4b2a', gray = '#8f8a82';
    part(new THREE.CylinderGeometry(0.375, 0.39, 0.62, 12, 1, true, -1.15, 2.3), leather, 0, 0.88, 0).material.side = THREE.DoubleSide;      // 앞치마
    part(new THREE.BoxGeometry(0.26, 0.13, 0.03), '#5f3a20', 0, 0.8, 0.385);                                                             // 앞주머니
    for (const s of [-1, 1]) {
      part(new THREE.BoxGeometry(0.05, 0.26, 0.04), leather, s * 0.2, 1.26, 0.26).rotation.x = -0.5;                                     // 어깨끈
      part(new THREE.TorusGeometry(0.075, 0.013, 6, 16), '#c9a24a', s * 0.11, 1.65, 0.325);                                             // 금테 돋보기안경
      const m = part(new THREE.CapsuleGeometry(0.035, 0.1, 3, 6), gray, s * 0.065, 1.53, 0.31); m.rotation.z = s * 1.25;                 // 콧수염
      part(new THREE.SphereGeometry(0.07, 8, 6), gray, s * 0.3, 1.62, 0.05).scale.set(0.5, 1.3, 1);                                      // 희끗한 옆머리
    }
    part(new THREE.BoxGeometry(0.08, 0.013, 0.013), '#c9a24a', 0, 1.66, 0.335);
    part(new THREE.SphereGeometry(0.37, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), '#5a4a3a', 0, 1.77, -0.01).scale.y = 0.55;             // 헌팅캡
    part(new THREE.CylinderGeometry(0.27, 0.27, 0.035, 14), '#4a3c2e', 0, 1.78, 0.2);
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 0.22), mat('#8f2f2b')); book.position.set(-0.05, -0.36, 0.06); arms[0].add(book);      // 옆구리에 낀 장부
  }

  // 웨이더(가슴까지 오는 방수 바지): 입으면 다리·가슴에 올리브색 덧옷이 보여요
  const waderMat = mat('#4f6a3a'), waderDark = mat('#3b4f2b');
  const legWaders = [];
  for (const pivot of legs) {
    const wl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.145, 0.56, 8), waderMat); wl.position.y = -0.26;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.14, 0.36), waderDark); boot.position.set(0, -0.54, 0.05);
    const wp = new THREE.Group(); wp.add(wl, boot); pivot.add(wp); legWaders.push(wp);
  }
  const bib = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.72, 10), waderMat); bib.position.y = 0.96;
  const straps = [-0.17, 0.17].map((x) => { const st = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.07), waderDark); st.position.set(x, 1.36, 0.27); return st; });
  const wadersTop = new THREE.Group(); wadersTop.add(bib, ...straps); top.add(wadersTop);
  wadersTop.visible = false;
  const setWaders = (on) => { const v = !!on; wadersTop.visible = v; for (const g of legWaders) g.visible = v; };
  setWaders(false);

  body.traverse((m) => { if (m.isMesh) m.castShadow = true; });

  // 발밑 그림자 동그라미 (그림자가 약할 때도 땅에 붙어 보이게)
  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 16),
    new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.18, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.03;
  root.add(blob);

  // 밭갈기 도구: 오른손에 든다. 자루는 손에서 아래로
  const wood = mat('#8a6440'), iron = mat('#9aa3ab');
  const part = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; return b; };
  const HEADS = {
    shovel: [part(0.22, 0.26, 0.05, iron, 0, -0.74, 0)],
    fork: [part(0.3, 0.05, 0.05, iron, 0, -0.6, 0), ...[-0.12, 0, 0.12].map((x) => part(0.04, 0.24, 0.04, iron, x, -0.73, 0))],
    hoe: [part(0.26, 0.09, 0.22, iron, 0, -0.63, 0.1)],
  };
  const tools = {};
  for (const [id, head] of Object.entries(HEADS)) {
    const g = new THREE.Group();
    g.add(part(0.06, 0.75, 0.06, wood, 0, -0.26, 0), ...head);
    g.position.y = -0.42; g.rotation.x = -0.55; g.visible = false;
    arms[1].add(g);
    tools[id] = g;
  }
  // 낚싯대: 오른손에 쥐고 앞쪽 위로 뻗는다. tip 은 줄이 시작되는 끝 점
  const rod = new THREE.Group();
  rod.add(part(0.05, 0.5, 0.05, mat('#3b3b3b'), 0, -0.1, 0), part(0.03, 1.9, 0.03, mat('#2f5d50'), 0, -1.3, 0));
  const tip = new THREE.Object3D(); tip.position.set(0, -2.25, 0); rod.add(tip);
  rod.position.y = -0.42; rod.rotation.x = -2.35; rod.visible = false;
  arms[1].add(rod);
  tools.rod = rod;
  let tillOn = false, tillPhase = 0;
  let eatKind = null, eatT = 0, held = null;      // 먹는 중: 'chicken' | 'beer', 지난 시간, 오른손에 든 것
  const tilt = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);

  // ---------- 동작 ----------
  let walkPhase = 0;
  let waveTime = 0;
  let bowTime = 0;      // 잠깐 인사하는 시간
  let bowHold = false;  // 인사하고 서 있는 중(계속 유지)
  let sitWant = false, sitMode = 'chair';
  let sitK = 0, bowK = 0, lieK = 0;   // 0 = 평소 모습, 1 = 앉은/인사한 모습 (부드럽게 바뀜)
  const SIT = { chair: { drop: 0.12, leg: -1.25 }, floor: { drop: 0.5, leg: -1.5 }, edge: { drop: 0.54, leg: -0.75 }, lie: { drop: 0.12, leg: -1.25 } };   // 의자에 앉기 / 평상 바닥에 앉기 / 물가에 걸터앉아 발 담그기 / 걸터앉은 자리에서 뒤로 눕기
  const ease = (k, want, dt, rate) => k + (want - k) * Math.min(1, dt * rate);

  function update(dt, speed01) {
    // speed01: 0 = 서 있음, 1 = 걷는 중
    if (sitWant) speed01 = 0;
    walkPhase += dt * 9 * speed01;
    const swing = Math.sin(walkPhase) * 0.6 * speed01;
    bowTime = Math.max(0, bowTime - dt);
    sitK = ease(sitK, sitWant ? 1 : 0, dt, 9);
    bowK = ease(bowK, bowHold || bowTime > 0 ? 1 : 0, dt, 8);

    lieK = ease(lieK, sitWant && sitMode === 'lie' ? 1 : 0, dt, 2.6);
    const sp = SIT[sitMode], leg = sp.leg * sitK * (1 - lieK);
    legs[0].rotation.x = swing * (1 - sitK) + leg;
    legs[1].rotation.x = -swing * (1 - sitK) + leg;
    body.position.y = Math.abs(Math.sin(walkPhase)) * 0.06 * speed01 - sp.drop * sitK * (1 - lieK) + 0.68 * lieK;
    body.rotation.x = -Math.PI / 2 * lieK;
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
  // 오른손에 든 것을 입으로 가져간다. 팔이 짧아서 어깨 자리도 앞쪽 안으로 옮긴다
  function updateEat(dt) {
    eatT += dt;
    const { lift: k, sip } = eatPose(eatKind, eatT), arm = arms[1], rest = arm.userData.rest, beer = eatKind === 'beer';
    const bite = beer ? 0 : Math.sin(eatT * 16) * 0.05 * Math.max(0, k - 0.8) * 5;     // 오물오물
    arm.position.set(rest.x + (0.22 - rest.x) * k, rest.y + (beer ? 0.1 : 0.06) * k, 0.05 + (beer ? 0.1 : 0.14) * k);
    arm.rotation.set(-0.95 - 1.35 * k + bite, 0, -0.45 * k);
    if (held) held.quaternion.copy(arm.quaternion).invert().multiply(tilt.setFromAxisAngle(X, beer ? -1.15 * sip : -0.75 * k));   // 손이 돌아도 잔은 똑바로, 마실 때만 기운다
    upper.rotation.x = beer ? -0.04 - 0.2 * sip : -0.04 + 0.1 * k + bite;
    if (eatT >= EAT_SEC[eatKind]) eat(null);
  }
  function eat(kind, prop = null) {
    if (held) arms[1].remove(held);
    eatKind = kind; eatT = 0; held = kind ? prop : null;
    if (held) { held.position.set(0, -0.44, 0); arms[1].add(held); }
  }
  // 밭갈기: 두 팔을 들었다 내리찍고 허리를 함께 굽힌다 (update 뒤에 덮어쓴다)
  function updateTill(dt, speed01) {
    update(dt, speed01);
    if (eatKind) updateEat(dt);
    if (!tillOn) return;
    tillPhase += dt * 7;
    const k = (Math.sin(tillPhase) + 1) / 2;   // 1 = 치켜듦
    arms[0].rotation.x = arms[1].rotation.x = -0.5 - 1.7 * k;
    upper.rotation.x = 0.4 * (1 - k);
  }
  return {
    root, update: updateTill, wave,
    till(on) { if (on && !tillOn) tillPhase = 0; tillOn = !!on; },
    rodTip(out) { return tip.getWorldPosition(out); },
    setWaders,
    setTool(id) { for (const [k, g] of Object.entries(tools)) g.visible = k === id; },
    sit(on, mode = 'chair') { sitWant = !!on; if (SIT[mode]) sitMode = mode; },
    get sitting() { return sitWant; },
    eat,                                      // eat('chicken' | 'beer', 손에 들 모형), eat(null) 이면 그만 먹는다
    get eating() { return eatKind ? eatT : -1; },   // 먹기 시작한 뒤 지난 초, 안 먹으면 -1
    bow(sec = 1.6) { bowTime = sec; },        // 잠깐 공손히 인사
    holdBow(on) { bowHold = !!on; },          // 풀 때까지 인사한 자세 유지
  };
}
