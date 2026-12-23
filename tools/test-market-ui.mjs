// 장터 팔기 개수 버튼 시험: node tools/test-market-ui.mjs
import assert from 'node:assert/strict';
import { createMarketUI } from '../src/market-ui.js';
let have = 25, onClick;
const market = { venue: 'general', clock: () => ({ open: true, ms: 0 }), sellable: () => [{ id: 'corn', grade: 2, qty: have }], connected: () => true, pending: [], itemsOf: () => [], soldToday: () => 0, refresh() {}, list: () => ({ ok: true, msg: '' }) };
const body = { innerHTML: '', addEventListener: (_, f) => { onClick = f; } };
const ui = createMarketUI(market, { points: 0 }, body, () => {});
const press = (dataset) => onClick({ target: { closest: () => ({ dataset }) } });
const qty = () => Number(body.innerHTML.match(/개수<\/span>.*?<b>(\d+)<\/b>/)[1]);
const q = (n) => { press({ q: String(n) }); return qty(); };
ui.render(); press({ tab: 'sell' });
assert.equal(qty(), 1);
assert.deepEqual([q(10), q(10), q(10)], [10, 20, 25]);   // 가진 만큼까지만
assert.deepEqual([q(-10), q(-10), q(-10)], [15, 5, 1]);
assert.deepEqual([q(1), q(10), q(-1)], [2, 12, 11]);
have = 300;
for (let i = 0; i < 12; i++) q(10);
assert.equal(qty(), 99);                                  // 한 번에 내놓을 수 있는 최대
have = 1; ui.render();
assert.equal(q(10), 1);
console.log('market-ui ok');
