import * as store from '../store.js';
import { $, $$, esc, icon, toast, burst, pulseGlyph, petEvent } from '../ui.js';

let list, input;

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));
const todos = () => store.get('todos') || [];

export function addTodo(text) {
  const t = String(text || '').trim();
  if (!t) return false;
  store.set('todos', [...todos(), { id: uid(), text: t.slice(0, 200), done: false }]);
  return true;
}

export function focusTodoInput() {
  input?.focus();
}

function render() {
  const items = todos();
  const left = items.filter((t) => !t.done).length;
  $('#todo-count').textContent = items.length ? `${left} left` : '';
  $('#todo-clear').hidden = !items.some((t) => t.done);
  if (!items.length) {
    list.innerHTML = `<li class="empty">Nothing on your plate. Add something small.</li>`;
    return;
  }
  list.innerHTML = items
    .map(
      (t, i) => `<li class="todo${t.done ? ' done' : ''}" data-id="${esc(t.id)}" data-i="${i}" draggable="true">
        <button type="button" class="check" role="checkbox" aria-checked="${t.done}" aria-label="${t.done ? 'Mark as not done' : 'Mark as done'}: ${esc(t.text)}">${icon('check')}</button>
        <span class="todo-t" title="Double-click to edit">${esc(t.text)}</span>
        <button type="button" class="icon-btn sm del" aria-label="Delete: ${esc(t.text)}">${icon('x')}</button>
      </li>`
    )
    .join('');
}

function patch(id, fn) {
  store.set('todos', todos().map((t) => (t.id === id ? fn({ ...t }) : t)));
}

function edit(li) {
  const span = $('.todo-t', li);
  const id = li.dataset.id;
  const before = span.textContent;
  li.draggable = false;
  span.contentEditable = 'true';
  span.focus();
  document.getSelection().selectAllChildren(span);
  const finish = (save) => {
    span.contentEditable = 'false';
    const text = span.textContent.trim();
    if (save && text && text !== before) patch(id, (t) => ({ ...t, text: text.slice(0, 200) }));
    else render();
  };
  span.addEventListener('keydown', function onKey(e) {
    if (e.key === 'Enter') { e.preventDefault(); span.removeEventListener('keydown', onKey); finish(true); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); span.removeEventListener('keydown', onKey); finish(false); }
  });
  span.addEventListener('blur', () => span.isContentEditable && finish(true), { once: true });
}

export function mountTodo() {
  const card = $('#w-todo');
  card.innerHTML = `
    <header class="card-h">
      <h2 class="card-title" id="t-todo">To-do</h2>
      <span class="muted small" id="todo-count"></span>
    </header>
    <form class="todo-add" id="todo-form">
      <label class="sr-only" for="todo-in">Add a task</label>
      <input class="input" id="todo-in" type="text" placeholder="Add a task and press Enter" maxlength="200" autocomplete="off">
      <button type="submit" class="icon-btn" aria-label="Add task">${icon('plus')}</button>
    </form>
    <ul class="todo-list" id="todo-list" aria-label="Tasks"></ul>
    <footer class="card-f end"><button type="button" class="linkish" id="todo-clear" hidden>Clear done</button></footer>`;

  list = $('#todo-list');
  input = $('#todo-in');
  render();
  store.on('todos', render);

  $('#todo-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (addTodo(input.value)) input.value = '';
  });
  input.addEventListener('keydown', (e) => e.key === 'Escape' && input.blur());

  list.addEventListener('click', (e) => {
    const li = e.target.closest('li.todo');
    if (!li) return;
    const id = li.dataset.id;
    if (e.target.closest('.check')) {
      const wasDone = li.classList.contains('done');
      if (!wasDone) {
        const r = e.target.closest('.check').getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2);
        pulseGlyph();
        if (todos().filter((t) => !t.done).length === 1) {
          setTimeout(() => toast('All clear. Nice work.'), 250);
          pulseGlyph('strong');
          petEvent('party');
        } else {
          petEvent('cheer');
        }
      }
      patch(id, (t) => ({ ...t, done: !t.done }));
      requestAnimationFrame(() => $(`li[data-id="${CSS.escape(id)}"] .check`, list)?.focus());
    } else if (e.target.closest('.del')) {
      const items = todos();
      const i = items.findIndex((t) => t.id === id);
      const gone = items[i];
      store.set('todos', items.filter((t) => t.id !== id));
      toast('Task deleted', {
        action: 'Undo',
        onAction: () => {
          const now = [...todos()];
          now.splice(i, 0, gone);
          store.set('todos', now);
        },
      });
    }
  });
  list.addEventListener('dblclick', (e) => {
    const li = e.target.closest('li.todo');
    if (li && e.target.closest('.todo-t')) edit(li);
  });

  // Alt + Up/Down to reorder from the keyboard
  list.addEventListener('keydown', (e) => {
    const li = e.target.closest('li.todo');
    if (!li || !e.altKey || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const i = +li.dataset.i;
    const j = i + (e.key === 'ArrowUp' ? -1 : 1);
    move(i, j);
    requestAnimationFrame(() => $(`li[data-i="${j}"] .check`, list)?.focus());
  });

  let from = -1;
  list.addEventListener('dragstart', (e) => {
    const li = e.target.closest('li.todo');
    if (!li) return;
    from = +li.dataset.i;
    li.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(from));
  });
  list.addEventListener('dragover', (e) => {
    if (from < 0) return;
    const li = e.target.closest('li.todo');
    if (!li) return;
    e.preventDefault();
    $$('.drop-target', list).forEach((el) => el !== li && el.classList.remove('drop-target'));
    li.classList.add('drop-target');
  });
  list.addEventListener('drop', (e) => {
    const li = e.target.closest('li.todo');
    if (from < 0 || !li) return;
    e.preventDefault();
    move(from, +li.dataset.i);
  });
  list.addEventListener('dragend', () => {
    from = -1;
    $$('.dragging, .drop-target', list).forEach((el) => el.classList.remove('dragging', 'drop-target'));
  });

  $('#todo-clear').addEventListener('click', () => {
    const items = todos();
    const kept = items.filter((t) => !t.done);
    store.set('todos', kept);
    toast(`Cleared ${items.length - kept.length} done`, { action: 'Undo', onAction: () => store.set('todos', items) });
  });
}

function move(from, to) {
  const items = [...todos()];
  if (from === to || to < 0 || to >= items.length) return;
  const [it] = items.splice(from, 1);
  items.splice(to, 0, it);
  store.set('todos', items);
}
