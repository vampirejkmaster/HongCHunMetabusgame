// 군청 앞 버스 도착 시간 시험(차가 어떻게 흩어져 있어도 늦지 않아야 해요): node tools/test-bus-arrival.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
// 브라우저의 importmap 처럼 'three' 를 vendor 파일로 연결
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, n) => s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : n(s, c);`));
const THREE = await import('three');
const { createHcTraffic } = await import('../src/hc-traffic.js');
const run = (t) => { let at = null, s = 0; t.arrive(() => { at = s; }); while (at === null && s < 60) { s += 1 / 60; t.update(1 / 60); } return at; };
const times = [];
for (let n = 0; n < 200; n++) {
  const t = createHcTraffic(new THREE.Group());
  for (let i = 0; i < n * 7; i++) t.update(1 / 60);
  times.push(run(t));
  for (let i = 0; i < n; i++) t.update(1 / 60);
  times.push(run(t));                       // 앞 버스가 아직 있을 때 다시 들어와도 새 버스가 온다
}
const lo = Math.min(...times), hi = Math.max(...times);
console.log(`내리기까지 ${lo.toFixed(2)}~${hi.toFixed(2)}초`);
if (!process.argv.includes('--measure')) assert.ok(lo > 3 && hi < 4.2);
