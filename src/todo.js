// "다음 할 일" 화면: 왼쪽 위 한 줄과, 누르면 열리는 8가지 목록. 무엇을 할지는 todo-rules.js 가 정한다
import { TODOS, TODO_REWARD, GUIDED, nextTodo } from './todo-rules.js';

// getDone(): 한 일 목록(시작 전이면 null) · getPick(): 방금 고른 일 · help: 목록 아래에 보여 줄 조작 방법 · onOpen(): 목록 창 여닫기 · onGo(id): 그곳으로 데려다주기
export function createTodo({ hud, body, getDone, getPick, help, onOpen, onGo }) {
  const pill = document.createElement('button');
  pill.type = 'button'; pill.id = 'todo-pill'; pill.className = 'pill hidden';
  pill.addEventListener('click', onOpen); hud.appendChild(pill);
  pill.addEventListener('animationend', () => pill.classList.remove('pop'));
  body.addEventListener('click', (e) => { const id = e.target.closest('[data-todo]')?.dataset.todo; if (id) onGo(id); });
  let shown = null;
  return {
    refresh(pop) {
      const done = getDone(), next = done && nextTodo(done, getPick());
      pill.classList.toggle('hidden', !next);
      if (next && shown !== next.id) { shown = next.id; pill.innerHTML = `<small>다음 할 일</small>${next.emoji} ${next.name} ›`; }
      if (pop && next) pill.classList.add('pop');
    },
    render() {
      const done = getDone() ?? [], next = nextTodo(done, getPick());
      body.innerHTML = `<p class="hint">홍천 살이를 한 번씩 해 봐요 (${done.length}/${TODOS.length}). 순서는 마음대로예요. 하나 할 때마다 ${TODO_REWARD}P를 드려요.</p>`
        + TODOS.map((t) => { const ok = done.includes(t.id);
          return `<div class="trow${ok ? ' ok' : ''}"><span class="emoji">${ok ? '✅' : t.emoji}</span><div><b>${t.name}</b>${ok ? '<small>해 봤어요</small>' : `<small>${t.how}</small>`}</div>${ok && !GUIDED.includes(t.id) ? '' : `<button type="button" class="todo-go${t === next ? ' next' : ''}" data-todo="${t.id}" aria-label="${t.name}: ${ok ? '다시 배우기' : '데려다주기'}">${ok ? '다시 배우기' : '데려다주기'}</button>`}</div>`; }).join('') + `<h4>조작 방법</h4><p class="hint small">${help}</p>`;
    },
  };
}
