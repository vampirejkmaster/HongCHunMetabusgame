// 🍢 먹거리 노점 창: 노점 앞에서 구매하기를 누르면 그 노점의 간식 한 가지가 열려요.
import { SNACKS, byId } from './snacks.js';

export function createSnackUI(snacks, body, toast, onChange, onEat) {
  let id = SNACKS[0].id;
  function render() {
    const it = byId(id);
    const row = document.createElement('div'); row.className = 'trow';
    const info = document.createElement('div'); info.style.flex = '1';
    const n = document.createElement('b'); n.textContent = `${it.emoji} ${it.name} ${it.price}P`;
    const s = document.createElement('small'); s.textContent = `${it.desc} · ${it.buff} · 지금까지 ${snacks.eaten[it.id]}번 먹었어요`;
    info.append(n, s);
    const btns = document.createElement('div'); btns.className = 'btns';
    const b = document.createElement('button'); b.type = 'button'; b.textContent = '사 먹기';
    b.onclick = () => { const r = snacks.buy(it.id); toast(r.msg, 2600); if (r.ok) { onChange(); onEat?.(r.snack); } render(); };
    btns.append(b);
    row.append(info, btns);
    body.replaceChildren(row);
  }
  return { render, show(next) { id = next; render(); } };
}
