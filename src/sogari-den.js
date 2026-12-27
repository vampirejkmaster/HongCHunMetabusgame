// 🪨 강의 돌틈에서 헤엄치는 3D 쏘가리. 루어가 지나가면 따라오거나 튀어나와 문다. 계산은 sogari-den-rules.js, 언제 무는지는 fishing.js
import * as THREE from 'three';
import { loadFish, fishModel } from './fish-show.js';
import { loopAt, nearestDen, DEN_PASS, LEAP_SEC, AWAY_SEC, leapAt, followAt, strikeSec } from './sogari-den-rules.js';

const LEN = 1.35, MAX = 5;      // 실제보다 크게 그려 휴대폰에서도 보인다
export function createSogariDens(scene, { getDens, origin }) {
  let mesh = null, fish = [], dens = null, clock = 0; const time = { value: 0 };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), under = new THREE.Color('#8fb3ad'), above = new THREE.Color('#ffffff');
  function build() {
    const src = fishModel('sogari'); if (!src) return;
    const mat = src.material.clone(); mat.transparent = true; mat.opacity = 0.92;
    // 뼈 대신 셰이더로 몸을 흔들어 한 번에 모두 그린다
    mat.onBeforeCompile = (sh) => { sh.uniforms.uTime = time; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  float back = -position.x; transformed.z += 0.13 * back * sqrt(back + 0.02) * sin(uTime * 7.0 + position.x * 5.0 + instanceMatrix[3].x);'); };
    mesh = new THREE.InstancedMesh(src.geometry, mat, MAX); mesh.frustumCulled = false; mesh.renderOrder = 3; scene.add(mesh);
  }
  const away = (i) => fish[i].away > clock;
  function sync() { const d = getDens(); if (d !== dens) { dens = d; fish = d.map(() => ({ mode: 'loop', t: 0, away: 0, yaw: 0, sec: 1, from: null })); } }
  const set = (i, mode, extra) => Object.assign(fish[i], { mode, t: 0 }, extra);
  return {
    load() { loadFish('sogari'); },
    // 감고 있는 루어 가까이에 쏘가리가 있으면 그 번호
    pass(x, z) { sync(); const n = nearestDen(dens, x - origin.cx, z - origin.cz, away); return n && n.dist < DEN_PASS ? n.i : -1; },
    follow(i) { if (fish[i].mode === 'loop') set(i, 'follow'); },
    // 가장 가까운 쏘가리와, 덮치는 데 걸리는 시간
    hunter(x, z) { sync(); const n = nearestDen(dens, x - origin.cx, z - origin.cz, away) ?? nearestDen(dens, x - origin.cx, z - origin.cz); return { i: n.i, sec: strikeSec(n.dist) }; },
    strike(i, sec) { set(i, 'strike', { sec }); },
    // 낚시가 끝났다: 잡혔으면 돌틈이 비고, 아니면 돌아간다
    end(won) { fish.forEach((f, i) => { const got = won && f.mode === 'strike'; if (f.mode === 'strike' || f.mode === 'follow') set(i, got || f.x === undefined ? 'loop' : 'home', { from: { x: f.x, z: f.z }, away: got ? clock + AWAY_SEC : 0 }); }); },
    update(dt, on, lure) {
      if (mesh) mesh.visible = on; if (!on) return;
      sync(); if (!mesh) { build(); if (!mesh) return; }
      clock += dt; time.value = clock % 3600; mesh.count = dens.length;
      dens.forEach((d, i) => {
        const f = fish[i], home = loopAt(d, clock); f.t += dt; let { x, z, dx, dz } = home, up = 0, k = 0;
        const lx = lure ? lure.x - origin.cx : x, lz = lure ? lure.z - origin.cz : z;
        if (f.mode === 'strike') { const u = Math.min(1, f.t / f.sec); k = u * u; up = leapAt(f.t - f.sec * 0.8); }
        else if (f.mode === 'follow') { k = lure ? followAt(f.t) : 0; if (f.t > 2) f.mode = 'loop'; }
        if (f.mode === 'home') { const u = Math.min(1, f.t / 1.4), b = 1 - u * u * (3 - 2 * u); x += (f.from.x - x) * b; z += (f.from.z - z) * b; dx = home.x - f.from.x; dz = home.z - f.from.z; if (u === 1) f.mode = 'loop'; }
        else if (k > 0) { x += (lx - x) * k; z += (lz - z) * k; if (Math.hypot(lx - x, lz - z) > 0.15) { dx = lx - x; dz = lz - z; } else { dx = Math.cos(-f.yaw); dz = Math.sin(-f.yaw); } }
        f.x = x; f.z = z;
        const want = Math.atan2(-dz, dx), turn = Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw)); f.yaw += turn * Math.min(1, dt * (k > 0 ? 14 : 5));
        const wild = f.mode === 'strike' && k >= 1 ? 0.35 * Math.sin(clock * 17) : 0, size = f.away > clock ? 0 : LEN, tall = 0.42 + 0.58 * Math.min(1, up * 3);
        // 물속에서는 납작하고 푸르게, 물 위로 솟으면 제 모습으로. 입 끝이 원점이라 솟을 때 머리를 든다
        e.set(0, f.yaw + wild, up * 0.9 * Math.cos(Math.PI * Math.min(1, Math.max(0, (f.t - f.sec * 0.8) / LEAP_SEC)))); q.setFromEuler(e);
        p.set(origin.cx + x + Math.cos(f.yaw) * 0.2, 0.12 + up * 0.95, origin.cz + z - Math.sin(f.yaw) * 0.2); s.set(size, size * tall, size);
        mesh.setMatrixAt(i, m.compose(p, q, s)); mesh.setColorAt(i, c.copy(under).lerp(above, Math.min(1, up * 3)));
      });
      mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    },
  };
}
