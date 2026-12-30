// 이장 모형 시험: 파일마다 뼈·동작·표정과 크기 한도를 보고, 모형을 못 받아도 게임이 멈추지 않는지 본다
import { register } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, n) => s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : n(s, c);`));
const { createChief, CHIEF_FILES, CHIEF_SEC } = await import('../src/chief-model.js');
const { REGIONS } = await import('../src/regions.js');

const gltf = (file) => { const b = readFileSync(new URL('../' + file, import.meta.url)); assert.equal(b.toString('latin1', 0, 4), 'glTF'); return { size: b.length, ...JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))) }; };
const bones = (g) => g.skins[0].joints.map((i) => g.nodes[i].name).sort(), farmer = gltf('assets/models/farmer.glb');
assert.deepEqual(Object.keys(CHIEF_FILES).sort(), ['duchon', 'hwachon', 'nam']);
for (const [id, file] of Object.entries(CHIEF_FILES)) {
  const g = gltf(file), nodes = g.nodes.map((n) => n.name);
  assert.ok(REGIONS.some((r) => r.id === id && r.myeon), `${id} 는 입주하는 면`);
  assert.ok(g.size <= 660e3, `${file} 660KB 이하`);
  assert.deepEqual(bones(g), bones(farmer), '농부와 같은 뼈');
  assert.deepEqual(g.animations.map((a) => a.name).sort(), ['Bow', 'Idle', 'Stretch', 'Twist', 'Walk', 'Wave']);
  assert.ok(nodes.includes('FaceBasic') && nodes.includes('FaceHappy'), '표정 둘'); assert.ok(nodes.includes('Held'), '손에 든 것은 따로 숨길 수 있다');
  const tris = g.meshes.flatMap((m) => m.primitives).reduce((s, p) => s + g.accessors[p.indices].count / 3, 0);
  assert.ok(tris <= 8000, `${file} 세모 ${tris}`);
}
for (const id of ['seoseok', 'hongcheon-eup', 'toString', undefined]) assert.equal(createChief(id), null);

// Node 에서는 파일을 받지 못하므로 모두 대신 서는 캐릭터가 된다
for (const id of Object.keys(CHIEF_FILES)) {
  const c = createChief(id); c.wave(); c.bow(); c.walk(1.5); c.twist(); assert.ok(c.exercising); c.update(0.016);             // 오기 전에 불러도 된다
  for (let i = 0; i < 200 && !c.root.children.length; i++) await new Promise((r) => setTimeout(r, 10));
  assert.equal(c.root.children.length, 1, '대신 서는 캐릭터'); assert.equal(c.ready, false);
  c.wave(); c.bow(); for (let i = 0; i < 200; i++) c.update(0.016);
  // 걷기와 운동도 멈추지 않는다. 운동은 정해진 때에 끝나고, 걷거나 인사하면 그만둔다
  for (const k of ['stretch', 'twist']) { c[k](); c.update(CHIEF_SEC[k] - 0.1); assert.ok(c.exercising); c.update(0.2); assert.ok(!c.exercising); assert.ok(Math.abs(c.root.children[0].rotation.x) < 1e-6, '똑바로 선다'); }
  c.stretch(); c.walk(0); assert.ok(c.exercising, '선 채로 매 프레임 0 을 불러도 운동은 이어진다'); c.walk(1); assert.ok(!c.exercising); c.walk(1.5); c.update(0.016); c.twist(); c.wave(); assert.ok(!c.exercising); c.walk(0);
  c.dispose(); c.update(0.016); c.walk(true); c.stretch(); c.wave(); assert.equal(c.root.children.length, 0);
}
const left = createChief('nam'); left.dispose(); await new Promise((r) => setTimeout(r, 300));
assert.equal(left.root.children.length, 0, '받는 동안 떠나면 아무도 세우지 않는다');
console.log('이장 시험 통과: 모형 3개');
