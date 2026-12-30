// 입주(주소지) 규칙·면 정보·저장 버전 시험: node tools/test-residence.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createResidence, MYEON, isMyeon, TRANSFER_COST, MAP_OF, WHO, CLOSED_MSG, whoOf, faceImg } from '../src/residence.js';
import { SHAPES } from '../src/county-map.js';
import { REGIONS } from '../src/regions.js';

const mem = () => { const o = { data: {}, writes: 0, write(p) { Object.assign(this.data, p); this.writes++; } }; return o; };

// 면 목록: 철정리·홍천읍 제외, REGIONS 의 myeon 과 일치, 특징 30자 이내, 명소 있음
assert.equal(MYEON.length, 9);
assert.ok(!MYEON.some((m) => m.id === 'chulleong' || m.id === 'hongcheon-eup'));
assert.deepEqual(MYEON.map((m) => m.id).sort(), REGIONS.filter((r) => r.myeon).map((r) => r.id).sort());
for (const m of MYEON) { assert.ok(m.feature.length <= 30, `${m.name} 특징 ${m.feature.length}자`); assert.ok(m.spots.length >= 1); assert.equal(MAP_OF(m.id), 'duchon'); }

// 새 입주는 세 면만. 그림지도에는 읍과 아홉 면이 모두 있다
assert.deepEqual(MYEON.filter((m) => m.open).map((m) => m.id).sort(), ['duchon', 'hwachon', 'nam']);
assert.deepEqual(SHAPES.map((x) => x.id).sort(), ['hongcheon-eup', ...MYEON.map((m) => m.id)].sort());

// 처음엔 주소지 없음, 입주하면 저장·한 번만
const s = mem(); const r = createResidence(s, () => 1000);
assert.equal(r.region, null);
assert.equal(r.canEnter('duchon'), false);
assert.equal(r.canEnter('hongcheon-eup'), true); assert.equal(r.canEnter('chulleong'), true);
assert.equal(r.moveIn('chulleong', 'man').ok, false);        // 철정리 불가
assert.equal(r.moveIn('없는면', 'man').ok, false);
for (const m of MYEON.filter((x) => !x.open)) assert.equal(r.moveIn(m.id, 'man').msg, CLOSED_MSG);
assert.equal(r.moveIn('nam').ok, false); assert.equal(r.moveIn('nam', 'toString').ok, false);      // 캐릭터를 안 고르면 입주할 수 없다
assert.equal(s.writes, 0); assert.equal(r.who, 'man');
assert.equal(r.moveIn('nam', 'woman').ok, true); assert.equal(r.who, 'woman');
assert.equal(r.region, 'nam'); assert.equal(s.data.residence.history.length, 1);
assert.equal(r.canEnter('nam'), true); assert.equal(r.canEnter('duchon'), false);
assert.equal(r.moveIn('duchon', 'man').ok, false); assert.equal(r.region, 'nam');   // 이미 입주하면 못 바꿈
const t = r.transfer(); assert.equal(t.ok, false); assert.equal(t.cost, TRANSFER_COST); assert.equal(TRANSFER_COST, 10000);

// 재접속: 저장에서 복원. 지금은 새로 받지 않는 면의 주민도 그대로 산다
const r2 = createResidence({ data: { residence: { ...s.data.residence, region: 'seo' } }, write() {} });
assert.equal(r2.canEnter('seo'), true);
assert.equal(r2.region, 'seo'); assert.equal(r2.who, 'woman'); assert.equal(r2.info.name, '서면'); assert.equal(isMyeon('seo'), true);
// 캐릭터 고르기가 생기기 전에 입주한 사람은 남성 그대로, 다시 고를 수 없다
const old = createResidence({ data: { residence: { region: 'nam', at: 1, history: [], v: 1 } }, write() {} });
assert.equal(old.region, 'nam'); assert.equal(old.who, 'man'); assert.equal(old.moveIn('nam', 'woman').ok, false); assert.equal(old.who, 'man');
assert.equal(whoOf('<b>'), 'man');
for (const w of Object.keys(WHO)) for (const e of ['basic', 'happy', 'surprise', 'sad']) assert.ok(existsSync(new URL(`../${faceImg(w, e)}`, import.meta.url)), `얼굴 그림 ${w} ${e}`);
// 망가진 저장은 무시
assert.equal(createResidence({ data: { residence: { region: 'zzz' } }, write() {} }).region, null);

// 저장 버전: 새 키를 쓰고 옛 키는 건드리지 않는다
const store = { 'hc.id': 'oldid12345678', 'hc.save.oldid12345678': '{"points":9999}' };
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
const sv = await import('../src/save.js');
assert.equal(sv.hadOldVersion(), true);
const id = sv.getUserId(); assert.notEqual(id, 'oldid12345678');
const sav = sv.createSave(id); assert.deepEqual(sav.data, {}); sav.write({ points: 5 });
assert.equal(store['hc.save.oldid12345678'], '{"points":9999}');       // 옛 기록은 남아 있음
assert.ok(`hc.save.v${sv.SAVE_VERSION}.${id}` in store);
// 창 두 개: 나중에 연 창만 저장하고, 옛 창은 덮어쓰지 못한 채 알림을 받는다
let taken = 0; const first = sv.createSave(id, () => { taken++; }); first.write({ points: 6 }); assert.equal(taken, 0);
const fresh = sv.createSave(id); assert.equal(fresh.data.points, 6); fresh.write({ points: 7 }); first.write({ points: 1 });
assert.equal(JSON.parse(store[`hc.save.v${sv.SAVE_VERSION}.${id}`]).points, 7); assert.equal(taken, 1);
fresh.write({ points: 8 }); assert.equal(JSON.parse(store[`hc.save.v${sv.SAVE_VERSION}.${id}`]).points, 8);
sv.markResetNoticed(); assert.equal(sv.hadOldVersion(), false);
console.log('residence ok');
