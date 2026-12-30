// 버스 이동 장면 시험(지나간 거리와 길가의 물건): node tools/test-bus-ride.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, n) => s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : n(s, c);`));
const THREE = await import('three');
const { rideDistance } = await import('../src/busride.js');
const { countryside } = await import('../src/scenery.js');
// 인트로는 뒤로 가지 않고, 끝에서 터미널 앞에 부드럽게 선다
let last = 0, speed = 0;
for (let t = 0.05; t <= 6.5001; t += 0.05) { const d = rideDistance(t, true); assert.ok(d >= last, `${t.toFixed(2)}초에 뒤로 감`); speed = (d - last) / 0.05; last = d; }
assert.ok(speed < 0.5, `도착할 때 속도 ${speed}`); assert.equal(rideDistance(7, true), rideDistance(6.5, true)); assert.ok(rideDistance(5, false) > 30);
// skip 인 곳(터미널 앞)에는 나무·집·전봇대가 없고, 낮음은 더 가볍다
const L = { ridge: ['#aaaaaa', '#999999', '#888888'], river: ['#ffffff', '#88aacc'], bank: '#77aa55', trunk: '#554433', crowns: ['#66aa44'], woods: ['#558844'], field: ['#99bb66'] };
const size = (g) => { let n = 0; g.traverse((m) => { if (m.isMesh) n += (m.count ?? 1) * (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; }); return Math.round(n); };
const mid = countryside(L, { x0: 0, x1: 120, low: false, skip: (x) => x > 40 && x < 80 }), low = countryside(L, { x0: 0, x1: 120, low: true }), at = new THREE.Matrix4(), p = new THREE.Vector3(), tall = [];
mid.traverse((m) => { if (!m.isInstancedMesh) return; m.geometry.computeBoundingBox(); if (m.geometry.boundingBox.max.y < 3) return; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, at); tall.push(p.setFromMatrixPosition(at).x); } });
assert.ok(tall.length > 20); assert.ok(tall.every((x) => x <= 40 || x >= 80), '터미널 앞을 가리는 것이 있음');
console.log('세모', size(mid), size(low)); assert.ok(size(low) < size(countryside(L, { x0: 0, x1: 120, low: false }))); assert.ok(size(mid) < 60000);
