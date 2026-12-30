// 버스표 환불 시험: node tools/test-tickets.mjs
import assert from 'node:assert/strict';
import { refundOf, refundTickets } from '../src/tickets.js';
import { createSave } from '../src/save.js';

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
const id = 'tester123456', open = (onTaken) => { const save = createSave(id, onTaken); return { save, wallet: { points: save.data.points ?? 500 } }; };
const saved = () => JSON.parse(store[Object.keys(store).find((k) => k.endsWith(id))]);

// 여러 장: 군청 30×2, 철정리 20, 남면 35, 두촌면(값이 적혀 있지 않던 곳) 20
const many = { 'hongcheon-eup': 2, chulleong: 1, nam: 1, duchon: 1 };
assert.equal(refundOf(many).total, 135);
assert.deepEqual(refundOf(many).lines.map((l) => l.name), ['홍천군청', '두촌면', '두촌면 철정리', '남면']);
let a = open(); a.save.write({ points: 100, tickets: many, residence: { region: 'seo' } });
a = open(); refundTickets(a.save, a.wallet);
assert.equal(a.wallet.points, 235); assert.equal(saved().points, 235); assert.deepEqual(saved().tickets, {}); assert.deepEqual(saved().refunded, many);
assert.equal(saved().residence.region, 'seo');      // 다른 기록은 그대로
// 같은 창에서 다시, 새로고침한 뒤 다시: 더 주지 않고 아직 못 본 안내는 남아 있다
refundTickets(a.save, a.wallet); assert.equal(a.wallet.points, 235);
a = open(); refundTickets(a.save, a.wallet); assert.equal(a.wallet.points, 235); assert.equal(saved().points, 235); assert.deepEqual(saved().refunded, many);

// 창 두 개가 환불 전 기록을 함께 읽었어도 나중에 연 창에서만 한 번 돌려준다
a.save.write({ points: 100, tickets: { nam: 2 } });
let taken = 0; const first = open(() => { taken++; }), second = open();
refundTickets(second.save, second.wallet); refundTickets(first.save, first.wallet);
assert.equal(saved().points, 170); assert.equal(taken, 1); assert.equal(open().wallet.points, 170);

// 표가 없거나 망가진 기록은 그대로 둔다
for (const t of [undefined, null, {}, 'x', { nam: 0 }, { nam: -3 }, { nam: 1.5 }, { nam: '2' }, { zzz: 5 }]) assert.equal(refundOf(t).total, 0);
let writes = 0; refundTickets({ data: {}, write() { writes++; } }, { points: 1 }); assert.equal(writes, 0);
console.log('tickets ok');
