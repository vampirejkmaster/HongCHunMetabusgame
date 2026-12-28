// 🪨 강에서 헤엄치는 3D 쏘가리. 계절과 시각에 맞는 자리에 있다가 루어가 지나가면 따라오거나 튀어나와 문다. 계산은 sogari-den-rules.js, 언제 무는지는 fishing.js
import * as THREE from 'three';
import { loadFish, fishModel } from './fish-show.js';
import { swimAt, nearest, placesNow, paceAt, passOf, COUNT, REACH_OUT, LEAP_SEC, AWAY_SEC, leapAt, followAt, strikeSec } from './sogari-den-rules.js';

const LEN = 1.7, MAX = Math.max(...Object.values(COUNT));      // 실제보다 크게 그려 휴대폰에서도 보인다
// getRiver() → { reach, spots }, getNow() → { season, hour }
export function createSogariDens(scene, { getRiver, getNow, origin }) {
  let mesh = null, fish = [], spots = null, reach = 'mid', now = getNow(), clock = 0; const time = { value: 0 };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), under = new THREE.Color('#c4dcd2'), above = new THREE.Color('#ffffff');
  function build() {
    const src = fishModel('sogari'); if (!src) return;
    const mat = src.material.clone(); mat.transparent = true; mat.opacity = 0.92;
    // 뼈 대신 셰이더로 몸을 흔들어 한 번에 모두 그린다
    mat.onBeforeCompile = (sh) => { sh.uniforms.uTime = time; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  float back = max(0., -position.x); transformed.z += 0.13 * back * sqrt(back + 0.02) * sin(uTime * 7.0 + position.x * 5.0 + float(gl_InstanceID) * 1.9);'); };
    mesh = new THREE.InstancedMesh(src.geometry, mat, MAX); mesh.frustumCulled = false; mesh.renderOrder = 3; scene.add(mesh);
  }
  const set = (f, mode, extra) => Object.assign(f, { mode, t: 0 }, extra);
  const goHome = (f) => set(f, 'home', { from: { x: f.x, z: f.z } });
  function sync() {
    const r = getRiver(); now = getNow();
    if (r.spots !== spots) { spots = r.spots; reach = r.reach; fish = Array.from({ length: COUNT[reach] }, (_, i) => ({ mode: 'loop', t: 0, w: i * 7, away: 0, yaw: Math.PI, size: 0, sec: 1, spot: null })); }
    const at = placesNow(reach, spots, now.season, now.hour);
    fish.forEach((f, i) => { const d = spots[at[i]] ?? null; if (f.mode === 'loop' && f.spot !== d) { const moved = f.spot && d; f.spot = d ?? f.spot; f.none = !d; if (moved) goHome(f); } });      // 때가 바뀌면 새 자리로 헤엄쳐 간다
  }
  const here = () => fish.map((f) => (f.spot && !f.none && f.away <= clock && f.mode !== 'home' ? f.spot : null));
  return {
    load() { loadFish('sogari'); },
    // 감고 있는 루어 가까이에 쏘가리가 있으면 그 번호
    pass(x, z) { sync(); const n = nearest(here(), x - origin.cx, z - origin.cz); return n && n.dist < passOf(now.season) ? n.i : -1; },
    follow(i) { if (fish[i].mode === 'loop') set(fish[i], 'follow'); },
    // 덮치러 올 만큼 가까운 쏘가리와 걸리는 시간. 없으면 null
    hunter(x, z) { sync(); const n = nearest(here(), x - origin.cx, z - origin.cz); return mesh && n && n.dist < REACH_OUT ? { i: n.i, sec: strikeSec(n.dist) } : null; },
    strike(i, sec) { set(fish[i], 'strike', { sec }); },
    // 낚시가 끝났다: 잡혔으면 자리가 비고, 아니면 돌아간다
    end(won) { for (const f of fish) { if (won && f.mode === 'strike') set(f, 'loop', { away: clock + AWAY_SEC, size: 0 }); else if ((f.mode === 'strike' || f.mode === 'follow') && f.x !== undefined) goHome(f); } },
    update(dt, on, lure) {
      if (mesh) mesh.visible = on; if (!on) return;
      sync(); if (!mesh) { build(); if (!mesh) return; }
      clock += dt; time.value = clock % 3600; mesh.count = fish.length;
      const pace = paceAt(now.season, now.hour);
      fish.forEach((f, i) => {
        if (!f.spot) { mesh.setMatrixAt(i, m.makeScale(0, 0, 0)); mesh.setColorAt(i, under); return; }
        f.t += dt; f.w += dt * pace; const home = swimAt(f.spot, f.w); let { x, z, dx, dz } = home, up = 0, k = 0;
        const lx = lure ? lure.x - origin.cx : x, lz = lure ? lure.z - origin.cz : z;
        if (f.mode === 'strike') { const u = Math.min(1, f.t / f.sec); k = u * u; up = leapAt(f.t - f.sec * 0.8); }
        else if (f.mode === 'follow') { k = lure ? followAt(f.t) : 0; if (f.t > 2) f.mode = 'loop'; }
        if (f.mode === 'home') { const far = Math.hypot(home.x - f.from.x, home.z - f.from.z), u = Math.min(1, f.t / Math.max(1.4, far / 4)), b = 1 - u * u * (3 - 2 * u); if (b > 0.05 && far > 0.5) { dx = home.x - f.from.x; dz = home.z - f.from.z; } x += (f.from.x - x) * b; z += (f.from.z - z) * b; if (u === 1) f.mode = 'loop'; }
        else if (k > 0) { x += (lx - x) * k; z += (lz - z) * k; if (Math.hypot(lx - x, lz - z) > 0.15) { dx = lx - x; dz = lz - z; } else { dx = Math.cos(f.yaw); dz = -Math.sin(f.yaw); } }
        f.x = x; f.z = z;
        const want = Math.atan2(-dz, dx), turn = Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw)); f.yaw += turn * Math.min(1, dt * (k > 0 ? 14 : 5));
        f.size += ((f.none || f.away > clock ? 0 : LEN) - f.size) * Math.min(1, dt * 3);
        const wild = f.mode === 'strike' && k >= 1 ? 0.35 * Math.sin(clock * 17) : 0, show = Math.min(1, up * 3), tall = 0.42 + 0.58 * show;
        // 물속에서는 납작하고 푸르게, 물 위로 솟으면 제 모습으로. 입 끝이 원점이라 솟을 때 머리를 든다
        e.set(0, f.yaw + wild, up * 0.9 * Math.cos(Math.PI * Math.min(1, Math.max(0, (f.t - f.sec * 0.8) / LEAP_SEC)))); q.setFromEuler(e);
        p.set(origin.cx + x + Math.cos(f.yaw) * 0.2, 0.12 + up * 0.95, origin.cz + z - Math.sin(f.yaw) * 0.2); s.set(f.size, f.size * tall, f.size);
        mesh.setMatrixAt(i, m.compose(p, q, s)); mesh.setColorAt(i, c.copy(under).lerp(above, show));
      });
      mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    },
  };
}
