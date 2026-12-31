// 🎣 낚시 창들: 낚시터 고르기(장소) · 장비 고르기 · 어종 기록, 그리고 낚시터 매점.
import { SPOTS, SPECIES, METHODS, BAITS, fishIds } from './fish-data.js';
import { GEAR, SHOP_CATS, KYUNJI_OPEN } from './fish-gear.js';
import { LURE_COLORS, lurePic } from './lure-colors.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
// 루어 하나의 색들: 그림·이름·가진 개수가 보이는 버튼을 나란히. cta: 버튼 아래 글(매점의 값), on: 고른 색
function colorRow(gear, id, onPick, { cta, on } = {}) {
  const box = el('div', 'lure-colors');
  for (const c of LURE_COLORS[id]) {
    const n = gear.colors[id][c.id], b = el('button', on === c.id ? 'on' : !cta && !n ? 'none' : ''), pic = el('img');
    b.type = 'button'; b.dataset.gear = id; b.dataset.color = c.id; if (!cta) b.setAttribute('aria-pressed', on === c.id); pic.src = lurePic(id, c.id); pic.alt = ''; b.onclick = () => onPick(c.id);
    b.append(pic, el('b', '', c.name), el('small', '', n ? `${n}개 있음` : '없음')); if (cta) b.append(el('span', 'buy', cta)); box.append(b);
  }
  return box;
}

export function createFishUI({ homeName, gear, body, toast, travel, getArea, onChange }) {
  let tab = 'place', step = 'root';
  const inFishing = () => ['fishing', 'festival'].includes(getArea());
  function pickBtn(title, sub, fn, pick) {      // pick: 따라 하기가 이 버튼을 찾는 이름
    const b = el('button'); b.type = 'button'; if (pick) b.dataset.pick = pick;
    const t = el('b', '', title), s = el('small', '', sub); b.append(t, s); b.onclick = fn;
    return b;
  }
  function tabs() {
    const d = el('div', 'tabs');
    for (const [k, n] of [['place', '📍 낚시터'], ['gear', '🎒 장비'], ['rec', '📖 기록']]) {
      const b = el('button', tab === k ? 'on' : '', n); b.type = 'button'; b.dataset.tab = k; b.onclick = () => { tab = k; render(); }; d.append(b);
    }
    return d;
  }
  function placeTab() {
    const box = el('div', 'fish-pick');
    if (step === 'root') {
      box.append(el('div', 'fish-banner', '🧊 꽁꽁낚시터는 사계절 내내 열려 있어요!'));
      box.append(pickBtn('🏞️ 홍천강', `하류·중류·상류에서 ${KYUNJI_OPEN ? '쏘가리·견지낚시' : '쏘가리 루어낚시'}`, () => { step = 'river'; render(); }, 'river'));
      box.append(pickBtn('🧊 꽁꽁축제 가기', '얼음구멍에서 송어낚시 · 황금 인삼 송어에 도전!', () => travel('ice')));
    } else {
      box.append(pickBtn('← 뒤로', '낚시터 종류 다시 고르기', () => { step = 'root'; render(); }));
      for (const id of ['down', 'mid', 'up']) box.append(pickBtn(`${SPOTS[id].emoji} ${SPOTS[id].name}`, SPOTS[id].blurb, () => travel(id), id));
    }
    if (inFishing()) box.append(pickBtn(`🏡 ${homeName?.() ?? '두촌면'}으로 돌아가기`, '버스를 타고 마을로', () => travel('home')));
    return box;
  }
  function gearTab() {
    const box = el('div', 'fish-pick');
    const list = gear.methodsFor(getArea() === 'festival' ? 'ice' : 'river');
    if (list.includes('minnow')) box.append(el('p', 'hint', `🎣 ${GEAR.lurerod.name}: ${gear.owned.lurerod > 0 ? '있음' : '없음 (매점에서 사요)'}`));
    const have = (m) => gear.owned[m === 'ice' ? 'icerod' : m];
    for (const m of list) {
      const owned = have(m) > 0, cur = gear.method === m || (m === 'ice');
      const sub = m === 'kyunji' ? `견지대 ${owned ? '있음' : '없음'} · 지렁이 ${gear.owned.worm} · 구더기 ${gear.owned.maggot}` : m === 'ice' ? `얼음낚싯대 ${owned ? '있음' : '없음'} · 송어 미끼 ${gear.owned.icebait}개` : `${owned ? `${have(m)}개 있음` : '없음 (매점에서 사요)'}`;
      const b = pickBtn(`${cur && owned ? '✅ ' : ''}${METHODS[m].name}`, sub, () => { if (owned && m !== 'ice') { gear.method = m; onChange(); render(); } else if (!owned) toast('매점에서 먼저 사야 해요', 1800); }, m);
      box.append(b);
      if (gear.colors[m] && owned) box.append(colorRow(gear, m, (c) => { if (gear.pickColor(m, c)) { onChange(); render(); } else toast('이 색은 매점에서 먼저 사야 해요', 1800); }, { on: gear.color[m] }));
    }
    if (list.includes('kyunji')) {
      const b = pickBtn(`견지 미끼: ${BAITS[gear.bait].name}`, '눌러서 지렁이 ↔ 구더기 바꾸기 (지렁이는 큰 고기, 구더기는 빠른 입질)', () => { gear.bait = gear.bait === 'worm' ? 'maggot' : 'worm'; onChange(); render(); });
      box.append(b);
    }
    box.append(el('p', 'hint small', '캐스팅: 물가에서 강을 누르거나(꽁꽁낚시터는 얼음구멍 누르기) 오른쪽 아래 🎣 버튼을 꾹 눌렀다 떼기(게이지가 클수록 멀리 던져요). 입질이 오면 바로 눌러서 감고, 물고기가 당기면 놓고 쉬면 감으세요. 막대의 초록 안에 두면 돼요. 빨강은 줄이 끊어지고, 파랑은 느슨해서 도망가요. 강에서 루어로 건 쏘가리와 꺽지는 돌틈으로 파고드니, 감아서 머리를 내 쪽으로 돌리세요.'));
    return box;
  }
  function recTab() {
    const box = el('div', 'fish-pick');
    const ids = [...fishIds(), 'goldginseng'];
    let n = 0;
    for (const id of ids) {
      const r = gear.records[id]; if (r) n++;
      const sp = SPECIES[id];
      const row = el('div', 'trow'); row.append(el('span', 'emoji', r ? '🐟' : '❔'));
      const info = el('div'); info.style.flex = '1'; info.append(el('b', '', r ? sp.name : '???'), el('small', '', r ? `최고 기록 ${r.cm}cm` : `아직 못 잡았어요 (${sp.min}~${sp.max}cm)`));
      row.append(info); box.append(row);
    }
    box.prepend(el('p', 'hint', `📖 잡은 어종 ${n} / ${ids.length}`));
    return box;
  }
  function render() {
    const wrap = [tabs(), tab === 'place' ? placeTab() : tab === 'gear' ? gearTab() : recTab()];
    body.replaceChildren(...wrap);
  }
  return { render, reset() { step = 'root'; }, get state() { return { tab, step }; } };
}

// 낚시터 매점: 칸(쏘가리/견지/낚시용품)별로 보여 줘요
export function createFishShop({ gear, body, titleEl, toast, onChange }) {
  let kind = 'river', cat = 'sogari';
  function show(k, c) { kind = k; cat = c || SHOP_CATS[k][0][0]; titleEl.textContent = k === 'river' ? '🎣 홍천강 낚시터 매점' : '🧊 꽁꽁축제 매점'; render(); }
  function row(id, emoji, name, desc, priceText, label, fn, disabled) {
    const r = el('div', 'trow'); r.append(el('span', 'emoji', emoji));
    const info = el('div'); info.style.flex = '1'; info.append(el('b', '', `${name} ${priceText}`), el('small', '', desc)); r.append(info);
    const btns = el('div', 'btns'); const b = el('button', '', label); b.type = 'button'; b.dataset.gear = id; b.disabled = !!disabled; b.onclick = fn; btns.append(b); r.append(btns);
    return r;
  }
  function render() {
    const t = el('div', 'tabs');
    for (const [k, n] of SHOP_CATS[kind]) { const b = el('button', k === cat ? 'on' : '', n); b.type = 'button'; b.dataset.cat = k; b.onclick = () => { cat = k; render(); }; t.append(b); }
    const rows = [];
    for (const [id, g] of Object.entries(GEAR)) {
      if (g.cat !== cat) continue;
      if (gear.colors[id]) {
        const r = el('div', 'trow lure-row');
        r.append(el('b', '', `${g.name} · 색은 모양만 달라요`), colorRow(gear, id, (c) => { const got = gear.buy(id, c); toast(got.msg, 2200); if (got.ok) onChange(); render(); }, { cta: `${g.price}P 사기` }), el('small', '', g.desc)); rows.push(r); continue;
      }
      const one = g.method === 'kyunji' || g.method === 'ice' || g.once, has = one && gear.owned[id] > 0;
      const count = g.pack ? `가진 것 ${gear.owned[id]}개` : one ? (has ? '가지고 있어요' : '없어요') : `가진 것 ${gear.owned[id]}개`;
      rows.push(row(id, g.emoji, g.name, `${g.desc} · ${count}`, `${g.price}P`, has ? '보유' : '사기', () => { const r = gear.buy(id); toast(r.msg, 2200); if (r.ok) onChange(); render(); }, has));
    }
    body.replaceChildren(t, ...rows);
  }
  return { show, render, get cat() { return cat; } };
}
