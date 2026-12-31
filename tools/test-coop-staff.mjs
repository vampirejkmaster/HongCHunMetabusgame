// 농협 직원과 버스 기사: 모형 파일의 뼈·동작·표정·크기, 다가가면 인사하는지, 모형을 못 받아도 멈추지 않는지, 서 있는 자리가 막히는 자리와 같은지. node tools/test-coop-staff.mjs
import { register } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, n) => s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : n(s, c);`));
const pen = new Proxy(() => pen, { get: (_, k) => (k === Symbol.toPrimitive ? () => 1 : pen), set: () => true });
globalThis.document = { createElement: () => ({ style: {}, getContext: () => pen, appendChild() {} }), getElementById: () => ({ appendChild() {} }) };
globalThis.location = { search: '?quality=mid' }; globalThis.window = globalThis;
const THREE = await import('three'), { createCoopStaff, STAFF_FILES } = await import('../src/coop-staff.js'), { createPlaces } = await import('../src/places.js'), { solidsOf, blocked } = await import('../src/solids.js');

const gltf = (file) => { const b = readFileSync(new URL('../' + file, import.meta.url)); return { size: b.length, ...JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))) }; };
const bones = (g) => g.skins[0].joints.map((i) => g.nodes[i].name).sort(), farmer = gltf('assets/models/farmer.glb'), WANT = { staff: ['Idle', 'Wave', 'Talk'], driver: ['Idle', 'Salute'], owner: ['Idle', 'Wave', 'Talk'] };
for (const [id, file] of Object.entries(STAFF_FILES)) {
  const g = gltf(file), clips = g.animations.map((a) => a.name), nodes = g.nodes.map((n) => n.name), tris = g.meshes.flatMap((m) => m.primitives).reduce((s, p) => s + g.accessors[p.indices].count / 3, 0);
  assert(g.size < 450e3 && tris < 6000, `${id}: ${g.size}B 세모 ${tris}`); assert.deepEqual(bones(g), bones(farmer), '농부와 같은 뼈');
  for (const c of WANT[id]) assert(clips.includes(c), `${id}: ${c} 동작`); assert(nodes.includes('FaceBasic') && nodes.includes('FaceHappy'), '표정 둘');
}

// 면이 바뀌어도 간판을 다시 쓰고, 입구와 직원·기사 자리가 맞는다
const scene = new THREE.Scene(), places = createPlaces(scene), E = places.entrances; places.setFace('두촌면'); places.setFace('영귀미면');
const solids = solidsOf('duchon', { homes: [] });
for (const id of ['coopStaff', 'busDriver']) assert(solids.some((s) => s.r && Math.hypot(s.x - E[id].x, s.z - E[id].z) < 0.01), `${id}: 막히는 자리`);
for (const id of ['coop', 'terminal']) assert(!blocked(solids, E[id].x, E[id].z), `${id}: 입구에 설 수 있다`);

// Node 에서는 모형을 못 받으므로 대신 서는 캐릭터가 인사한다. 한 번 다가가면 한 번만, 떠났다 오면 다시
let waves = 0; const staff = createCoopStaff(scene, () => ({ root: new THREE.Group(), wave() { waves++; }, update() {} }), E.coopStaff, () => 'winter', E.busDriver), far = { x: 0, z: 0 };
staff.update(0.016, far); await new Promise((r) => setTimeout(r, 300)); assert.equal(staff.model, null);
for (const at of [E.coopStaff, E.busDriver]) { staff.update(0.016, far); waves = 0; staff.update(0.016, at); staff.update(0.016, at); assert(waves >= 1 && waves <= 2, `인사 ${waves}`); }
assert(staff.recommend().length > 5);
console.log('농협 직원·버스 기사 시험 통과');
