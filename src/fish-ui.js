// 🎣 낚시 창들: 낚시터 고르기(장소) · 장비 고르기 · 어종 기록, 그리고 낚시터 매점.
import { SPOTS, SPECIES, METHODS, BAITS, fishIds } from './fish-data.js';
import { GEAR, SHOP_CATS, FOODS } from './fish-gear.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

export function createFishUI({ gear, body, toast, festivalOpen, travel, getArea, onChange }) {
  let tab = 'place', step = 'root';
  const inFishing = () => ['fishing', 'festival'].includes(getArea());
  function pickBtn(title, sub, fn, extra) {
    const b = el('button'); b.type = 'button';
    const t = el('b', '', title), s = el('small', '', sub); b.append(t, s); b.onclick = fn;
    if (extra) b.disabled = true;
    return b;
  }
  function tabs() {
    const d = el('div', 'tabs');
    for (const [k, n] of [['place', '📍 낚시터'], ['gear', '🎒 장비'], ['rec', '📖 기록']]) {
      const b = el('button', tab === k ? 'on' : '', n); b.type = 'button'; b.onclick = () => { tab = k; render(); }; d.append(b);
    }
    return d;
  }
  function placeTab() {
    const box = el('div', 'fish-pick');
    const open = festivalOpen();
    if (open && step === 'root') {
      box.append(el('div', 'fish-banner', '🧊 지금은 꽁꽁축제 기간이라 꽁꽁낚시터가 열렸어요!'));
      box.append(pickBtn('🏞️ 홍천강', '하류·중류·상류에서 쏘가리·견지낚시', () => { step = 'river'; render(); }));
      box.append(pickBtn('🧊 꽁꽁축제 가기', '얼음구멍에서 송어낚시 · 황금 인삼 송어에 도전!', () => travel('ice')));
    } else {
      if (open) { const back = pickBtn('← 뒤로', '낚시터 종류 다시 고르기', () => { step = 'root'; render(); }); box.append(back); }
      for (const id of ['down', 'mid', 'up']) box.append(pickBtn(`${SPOTS[id].emoji} ${SPOTS[id].name}`, SPOTS[id].blurb, () => travel(id)));
      if (!open) box.append(el('p', 'hint small', '겨울(게임 계절)에는 홍천강 꽁꽁축제 낚시터가 열려요.'));
    }
    if (inFishing()) box.append(pickBtn('🏡 두촌면으로 돌아가기', '버스를 타고 마을로', () => travel('home')));
    return box;
  }
  function gearTab() {
    const box = el('div', 'fish-pick');
    const list = getArea() === 'festival' ? ['ice'] : ['minnow', 'jighead', 'kyunji'];
    const have = (m) => gear.owned[m === 'ice' ? 'icerod' : m];
    for (const m of list) {
      const owned = have(m) > 0, cur = gear.method === m || (m === 'ice');
      const sub = m === 'kyunji' ? `견지대 ${owned ? '있음' : '없음'} · 지렁이 ${gear.owned.worm} · 구더기 ${gear.owned.maggot}` : m === 'ice' ? `얼음낚싯대 ${owned ? '있음' : '없음'} · 송어 미끼 ${gear.owned.icebait}개` : `${owned ? `${have(m)}개 있음` : '없음 (매점에서 사요)'}`;
      const b = pickBtn(`${cur && owned ? '✅ ' : ''}${METHODS[m].name}`, sub, () => { if (owned && m !== 'ice') { gear.method = m; onChange(); render(); } else if (!owned) toast('매점에서 먼저 사야 해요', 1800); });
      box.append(b);
    }
    if (list.includes('kyunji')) {
      const b = pickBtn(`견지 미끼: ${BAITS[gear.bait].name}`, '눌러서 지렁이 ↔ 구더기 바꾸기 (지렁이는 큰 고기, 구더기는 빠른 입질)', () => { gear.bait = gear.bait === 'worm' ? 'maggot' : 'worm'; onChange(); render(); });
      box.append(b);
    }
    box.append(el('p', 'hint small', '캐스팅: 물가에서 강을 누르거나(꽁꽁낚시터는 얼음구멍 누르기) 오른쪽 아래 🎣 버튼을 꾹 눌렀다 떼기(게이지가 클수록 멀리 던져요). 꽁꽁축제는 게임 시간 1시간(정각)마다 10분간 방류해서 입질이 활발하고 황금 인삼 송어가 나타나요. 입질이 오면 바로 눌러서 감고, 물고기가 세게 당길 땐 잠깐 놓으세요.'));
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
  return { render, reset() { step = 'root'; } };
}

// 낚시터 매점: 칸(쏘가리/견지/낚시용품/먹거리)별로 보여 줘요
export function createFishShop({ gear, body, titleEl, toast, onChange }) {
  let kind = 'river', cat = 'sogari';
  function show(k, c) { kind = k; cat = c || SHOP_CATS[k][0][0]; titleEl.textContent = k === 'river' ? '🎣 홍천강 낚시터 매점' : '🧊 꽁꽁축제 매점'; render(); }
  function row(emoji, name, desc, priceText, label, fn, disabled) {
    const r = el('div', 'trow'); r.append(el('span', 'emoji', emoji));
    const info = el('div'); info.style.flex = '1'; info.append(el('b', '', `${name} ${priceText}`), el('small', '', desc)); r.append(info);
    const btns = el('div', 'btns'); const b = el('button', '', label); b.type = 'button'; b.disabled = !!disabled; b.onclick = fn; btns.append(b); r.append(btns);
    return r;
  }
  function render() {
    const t = el('div', 'tabs');
    for (const [k, n] of SHOP_CATS[kind]) { const b = el('button', k === cat ? 'on' : '', n); b.type = 'button'; b.onclick = () => { cat = k; render(); }; t.append(b); }
    const rows = [];
    if (cat === 'food') {
      for (const f of FOODS) rows.push(row(f.emoji, f.name, `${f.desc} · 먹은 횟수 ${gear.eaten[f.id]}`, `${f.price}P`, '사 먹기', () => { const r = gear.eat(f.id); toast(r.msg, 2400); if (r.ok) onChange(); render(); }));
    } else {
      for (const [id, g] of Object.entries(GEAR)) {
        if (g.cat !== cat) continue;
        const has = g.method === 'kyunji' || g.method === 'ice' ? gear.owned[id] > 0 : false;
        const count = g.pack ? `가진 것 ${gear.owned[id]}개` : g.method === 'kyunji' || g.method === 'ice' ? (has ? '가지고 있어요' : '없어요') : `가진 것 ${gear.owned[id]}개`;
        rows.push(row(g.emoji, g.name, `${g.desc} · ${count}`, `${g.price}P`, has ? '보유' : '사기', () => { const r = gear.buy(id); toast(r.msg, 2200); if (r.ok) onChange(); render(); }, has));
      }
    }
    body.replaceChildren(t, ...rows);
  }
  return { show, render };
}
