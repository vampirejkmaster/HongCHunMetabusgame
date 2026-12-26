// 📖 홍천 9경 탐험 수첩: 도장 9칸과 자연 조각 27칸. 다녀온 곳의 이야기를 다시 읽고 바로 떠난다
// zones: 구역 목록(nine-zone.js 의 zone) · getRecord(id) → { done, items } · onGo(id): 그곳으로 떠난다
export function countOf(zones, getRecord) {
  const recs = zones.map((z) => getRecord(z.id)), items = recs.reduce((n, r) => n + r.items.length, 0), all = zones.reduce((n, z) => n + z.items.length, 0);
  return { done: recs.filter((r) => r.done).length, of: zones.length, items, all, gold: items === all };
}

export function createNineBook({ zones, getRecord, onGo }) {
  const button = document.createElement('button'); button.type = 'button'; button.className = 'region-btn open nine-btn';
  const dlg = document.createElement('dialog'); dlg.className = 'nine-book'; dlg.setAttribute('aria-labelledby', 'nine-book-title'); document.body.append(dlg);
  const emoji = (z) => z.button.split(' ')[0];
  const refresh = () => { const c = countOf(zones, getRecord); button.textContent = `📖 홍천 9경 수첩 ${c.done}/${c.of}`; };
  const pieces = (z, r) => z.items.map((o, i) => (r.items.includes(i) ? `<i>${o.emoji}</i>` : '<i class="off">·</i>')).join('');

  function cover(focusId) {
    const c = countOf(zones, getRecord); dlg.classList.toggle('gold', c.gold);
    dlg.innerHTML = `<div class="nb-head"><h2 id="nine-book-title">📖 홍천 9경 수첩</h2><button type="button" class="x" data-close aria-label="닫기">✕</button></div>
      <p class="nb-sum">도장 <b>${c.done}/${c.of}</b> · 자연 조각 <b>${c.items}/${c.all}</b>${c.gold ? ' · ✨ 모두 모았어요' : ''}</p>
      <div class="nb-grid">${zones.map((z) => { const r = getRecord(z.id); return `<button type="button" data-zone="${z.id}" class="${r.done ? 'done' : ''}" aria-label="${z.name}, ${r.done ? '도장 받음' : '아직 도장 없음'}, 자연 조각 ${r.items.length}개"><span class="nb-stamp">${emoji(z)}</span><b>${z.name}</b><span class="nb-items">${pieces(z, r)}</span></button>`; }).join('')}</div>
      <small>실제로 가실 때는 방문 전에 홍천군 안내를 확인해 주세요.</small>`;
    dlg.scrollTop = 0; dlg.querySelector(focusId ? `[data-zone="${focusId}"]` : '[data-zone]').focus({ preventScroll: true });
  }
  function page(id) {
    const z = zones.find((o) => o.id === id), r = getRecord(id);
    dlg.innerHTML = `<div class="nb-head"><button type="button" class="x" data-back="${id}" aria-label="수첩으로 돌아가기">←</button><h2 id="nine-book-title">${emoji(z)} ${z.name}</h2><button type="button" class="x" data-close aria-label="닫기">✕</button></div>
      <p class="nb-sum">${r.done ? '도장을 받았어요' : '아직 도장이 없어요'} · 자연 조각 <b>${r.items.length}/${z.items.length}</b></p>
      <ul class="nb-list">${z.items.map((o, i) => (r.items.includes(i) ? `<li>${o.emoji} ${o.name}</li>` : '<li class="off">아직 못 찾음</li>')).join('')}</ul>
      ${r.done ? `<ol class="nb-story">${z.stops.map((s) => `<li>${s.text}</li>`).join('')}</ol>` : '<p class="nb-empty">한 바퀴 걷고 나면 이곳의 이야기를 여기서 다시 읽을 수 있어요.</p>'}
      <button type="button" class="nb-go" data-go="${id}">🚌 ${r.done ? '다시 ' : ''}떠나기</button>
      <small>실제로 가실 때는 방문 전에 홍천군 안내를 확인해 주세요.</small>`;
    dlg.scrollTop = 0; dlg.querySelector('[data-back]').focus({ preventScroll: true });
  }
  dlg.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (e.target === dlg || b?.matches('[data-close]')) dlg.close();      // 바깥을 눌러도 닫힌다
    else if (b?.dataset.zone) page(b.dataset.zone);
    else if (b?.dataset.back) cover(b.dataset.back);
    else if (b?.dataset.go) { dlg.close(); onGo(b.dataset.go); }
  });
  button.addEventListener('click', () => { dlg.showModal(); cover(); });
  refresh();
  return { button, refresh };
}
