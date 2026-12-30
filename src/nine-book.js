// 📖 홍천 9경 탐험 수첩: 도장 9칸과 자연 조각 27칸. 다녀온 곳의 이야기를 다시 읽고 바로 떠난다
// zones: 구역 목록(nine-zone.js 의 zone) · getRecord(id) → { done, items } · onGo(id, short): 그곳으로 떠난다 (short: 명소만 보기)
// seen(): 완주 장면을 봤는지 · onFinale(): 완주 장면을 튼다
// home(): 산책하다 열었으면 마을로 돌아가는 버튼의 글자, 아니면 빈 글 · onHome(): 마을로 돌아간다
import { FINALE_REWARD, picOf } from './nine-finale.js';

export function countOf(zones, getRecord) {
  const recs = zones.map((z) => getRecord(z.id)), items = recs.reduce((n, r) => n + r.items.length, 0), all = zones.reduce((n, z) => n + z.items.length, 0);
  return { done: recs.filter((r) => r.done).length, of: zones.length, items, all, gold: items === all };
}

export function createNineBook({ zones, getRecord, onGo, seen, onFinale, home, onHome }) {
  const button = document.createElement('button'); button.type = 'button'; button.className = 'region-btn nine-btn';
  const dlg = document.createElement('dialog'); dlg.className = 'nine-book'; dlg.setAttribute('aria-labelledby', 'nine-book-title'); document.body.append(dlg);
  const emoji = (z) => z.button.split(' ')[0];
  const refresh = () => { const c = countOf(zones, getRecord); button.innerHTML = `📖 홍천 9경 수첩 ${c.done}/${c.of}<small>아홉 풍경을 골라 걸어요</small>`; };
  const pieces = (z, r) => z.items.map((o, i) => (r.items.includes(i) ? `<i>${o.emoji}</i>` : '<i class="off">·</i>')).join('');

  function cover(focusId) {
    const c = countOf(zones, getRecord); dlg.classList.toggle('gold', c.gold);
    dlg.innerHTML = `<div class="nb-head"><h2 id="nine-book-title">📖 홍천 9경 수첩</h2><button type="button" class="x" data-close aria-label="닫기">✕</button></div>
      <p class="nb-sum">도장 <b>${c.done}/${c.of}</b> · 자연 조각 <b>${c.items}/${c.all}</b>${c.gold ? ' · ✨ 모두 모았어요' : ''}</p>
      <div class="nb-grid">${zones.map((z) => { const r = getRecord(z.id); return `<button type="button" data-zone="${z.id}" class="${r.done ? 'done' : ''}" aria-label="${z.name}, ${r.done ? '도장 받음' : '아직 도장 없음'}, 자연 조각 ${r.items.length}개"><span class="nb-stamp">${emoji(z)}</span><b>${z.name}</b><span class="nb-items">${pieces(z, r)}</span></button>`; }).join('')}</div>
      ${c.done < c.of ? '' : seen() ? '<div class="nb-end"><button type="button" data-card="0">🖼️ 엽서집</button><button type="button" data-finale>✨ 완주 장면 다시 보기</button></div>' : `<button type="button" class="nb-go nb-first" data-finale>✨ 완주 장면 보기 · +${FINALE_REWARD}P</button>`}
      ${home() ? `<button type="button" class="nb-go nb-short" data-home>${home()}</button>` : ''}
      <small>실제로 가실 때는 방문 전에 홍천군 안내를 확인해 주세요.</small>`;
    dlg.scrollTop = 0; dlg.querySelector(focusId ? `[data-zone="${focusId}"]` : '[data-zone]').focus({ preventScroll: true });
  }
  // 엽서집: 완주 장면의 아홉 그림을 한 장씩 크게
  function cards(i) {
    const z = zones[i], n = zones.length;
    dlg.innerHTML = `<div class="nb-head"><button type="button" class="x" data-back="" aria-label="수첩으로 돌아가기">←</button><h2 id="nine-book-title">🖼️ 아홉 풍경 엽서집</h2><button type="button" class="x" data-close aria-label="닫기">✕</button></div>
      <img class="nb-card" src="${picOf(z.id)}" alt="${z.name} 풍경">
      <div class="nb-turn"><button type="button" class="x" data-card="${(i + n - 1) % n}" aria-label="앞 엽서">‹</button><b>${z.name}<small>${i + 1}/${n}</small></b><button type="button" class="x" data-card="${(i + 1) % n}" aria-label="다음 엽서">›</button></div>`;
    dlg.scrollTop = 0;
  }
  function page(id) {
    const z = zones.find((o) => o.id === id), r = getRecord(id);
    dlg.innerHTML = `<div class="nb-head"><button type="button" class="x" data-back="${id}" aria-label="수첩으로 돌아가기">←</button><h2 id="nine-book-title">${emoji(z)} ${z.name}</h2><button type="button" class="x" data-close aria-label="닫기">✕</button></div>
      <p class="nb-sum">${r.done ? '도장을 받았어요' : '아직 도장이 없어요'} · 자연 조각 <b>${r.items.length}/${z.items.length}</b></p>
      <ul class="nb-list">${z.items.map((o, i) => (r.items.includes(i) ? `<li>${o.emoji} ${o.name}</li>` : '<li class="off">아직 못 찾음</li>')).join('')}</ul>
      ${r.done ? `<ol class="nb-story">${z.stops.map((s) => `<li>${s.text}</li>`).join('')}</ol>` : '<p class="nb-empty">한 바퀴 걷고 나면 이곳의 이야기를 여기서 다시 읽을 수 있어요.</p>'}
      <button type="button" class="nb-go" data-go="${id}">🚶 천천히 걷기 <small>한 바퀴 3분 안쪽</small></button>
      <button type="button" class="nb-go nb-short" data-go="${id}" data-short>👀 명소만 보기 <small>${z.short.time}</small></button>
      <p class="nb-same">도장과 자연 조각은 똑같이 받아요.</p>
      <small>실제로 가실 때는 방문 전에 홍천군 안내를 확인해 주세요.</small>`;
    dlg.scrollTop = 0; dlg.querySelector('[data-back]').focus({ preventScroll: true });
  }
  dlg.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (e.target === dlg || b?.matches('[data-close]')) dlg.close();      // 바깥을 눌러도 닫힌다
    else if (b?.dataset.zone) page(b.dataset.zone);
    else if (b?.dataset.card) { const step = b.getAttribute('aria-label'); cards(+b.dataset.card); dlg.querySelector(step ? `[aria-label="${step}"]` : '[aria-label="다음 엽서"]').focus({ preventScroll: true }); }
    else if (b?.matches('[data-finale]')) { dlg.close(); onFinale(); }
    else if (b?.matches('[data-home]')) { dlg.close(); onHome(); }
    else if (b?.dataset.back !== undefined) cover(b.dataset.back);
    else if (b?.dataset.go) { dlg.close(); onGo(b.dataset.go, b.dataset.short !== undefined); }
  });
  const open = () => { if (!dlg.open) dlg.showModal(); cover(); };
  button.addEventListener('click', open);
  refresh();
  return { button, refresh, open, get on() { return dlg.open; } };
}
