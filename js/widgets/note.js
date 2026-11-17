import * as store from '../store.js';
import { $, debounce } from '../ui.js';

let area;

export function focusNote() {
  area?.focus();
  area?.setSelectionRange(area.value.length, area.value.length);
}

export function mountNote() {
  const card = $('#w-note');
  card.innerHTML = `
    <header class="card-h">
      <h2 class="card-title" id="t-note"><label for="note-area">Scratch note</label></h2>
      <span class="muted small" id="note-status" aria-live="polite"></span>
    </header>
    <textarea id="note-area" class="note" spellcheck="true" maxlength="5000"
      placeholder="Ideas, a phone number, the thing you will forget in five minutes…"></textarea>
    <footer class="card-f"><span class="muted small" id="note-count"></span></footer>`;

  area = $('#note-area');
  const status = $('#note-status');
  const count = $('#note-count');
  const showCount = () => {
    const words = area.value.trim() ? area.value.trim().split(/\s+/).length : 0;
    count.textContent = words ? `${words} word${words === 1 ? '' : 's'}` : '';
  };

  area.value = store.get('note') || '';
  showCount();

  const save = debounce(() => {
    store.set('note', area.value, { delay: 0 });
    status.textContent = 'Saved';
    setTimeout(() => (status.textContent = ''), 1200);
  }, 400);

  area.addEventListener('input', () => {
    status.textContent = 'Editing…';
    showCount();
    save();
  });
  area.addEventListener('keydown', (e) => e.key === 'Escape' && area.blur());

  store.on('note', (v) => {
    if (document.activeElement !== area && area.value !== v) {
      area.value = v || '';
      showCount();
    }
  });
}
