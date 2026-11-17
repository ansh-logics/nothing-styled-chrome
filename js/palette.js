// ⌘K / Ctrl+K command palette: actions, quick links, web search, add to-do.
import * as store from './store.js';
import * as theme from './theme.js';
import { $, esc, hostOf, icon, lightDismiss, toast } from './ui.js';
import { searchFor, engine } from './widgets/search.js';
import { openLink, setEditing } from './widgets/links.js';
import { toggleFocus, resetFocus, isRunning } from './widgets/focus.js';
import { addTodo, focusTodoInput } from './widgets/todo.js';
import { focusNote } from './widgets/note.js';
import { nextQuote } from './widgets/quote.js';
import { refreshWeather } from './widgets/weather.js';
import { openSettings } from './settings.js';
import { openShortcuts } from './keys.js';
import { resetLayout } from './layout.js';
import { boop, togglePet } from './widgets/pet.js';

let dlg, input, list;
let items = [];
let active = 0;

function score(text, q) {
  // simple subsequence match; earlier and tighter matches score higher
  text = text.toLowerCase();
  q = q.toLowerCase();
  if (text.startsWith(q)) return 1000 - text.length;
  const idx = text.indexOf(q);
  if (idx >= 0) return 800 - idx;
  let ti = 0, gaps = 0;
  for (const ch of q) {
    const found = text.indexOf(ch, ti);
    if (found < 0) return -1;
    gaps += found - ti;
    ti = found + 1;
  }
  return 400 - gaps;
}

function allCommands() {
  const other = store.get('theme') === 'nothing' ? 'Apple-inspired' : 'Nothing-inspired';
  const cmds = [
    { label: `Switch to ${other} theme`, icon: 'theme', hint: 'T', run: theme.toggleTheme },
    { label: 'Use light mode', icon: 'theme', run: () => theme.setMode('light') },
    { label: 'Use dark mode', icon: 'theme', run: () => theme.setMode('dark') },
    { label: 'Follow system appearance', icon: 'theme', run: () => theme.setMode('system') },
    { label: isRunning() ? 'Pause focus timer' : 'Start focus timer', icon: isRunning() ? 'pause' : 'play', hint: 'F', run: toggleFocus },
    { label: 'Reset focus timer', icon: 'reset', run: resetFocus },
    { label: 'New to-do', icon: 'plus', hint: 'A', run: focusTodoInput },
    { label: 'Write in the note', icon: 'edit', hint: 'N', run: focusNote },
    { label: 'Edit quick links', icon: 'link', run: () => setEditing(true) },
    { label: 'Show another quote', icon: 'next', run: nextQuote },
    { label: 'Refresh weather', icon: 'refresh', run: () => refreshWeather({ force: true }) },
    { label: 'Change wallpaper', icon: 'theme', run: () => { if (store.get('theme') !== 'apple') store.set('theme', 'apple'); openSettings('wallpaper'); } },
    { label: 'Reset widget order', icon: 'reset', run: resetLayout },
    ...(store.get('pet') !== false ? [{ label: 'Boop Pip', icon: 'plus', run: boop }] : []),
    { label: store.get('pet') === false ? 'Show Pip' : 'Hide Pip', icon: 'theme', run: togglePet },
    { label: 'Open settings', icon: 'settings', hint: ',', run: () => openSettings() },
    { label: 'Keyboard shortcuts', icon: 'keyboard', hint: '?', run: openShortcuts },
  ].map((c) => ({ ...c, group: 'Actions' }));
  const links = (store.get('links') || []).map((l, i) => ({
    label: l.title || hostOf(l.url),
    sub: hostOf(l.url),
    icon: 'link',
    hint: i < 9 ? String(i + 1) : '',
    group: 'Links',
    run: (newTab) => openLink(i, newTab),
  }));
  return [...links, ...cmds];
}

function build(q) {
  q = q.trim();
  let out;
  if (!q) {
    out = allCommands();
  } else {
    out = allCommands()
      .map((c) => ({ c, s: Math.max(score(c.label, q), c.sub ? score(c.sub, q) - 50 : -1) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.c);
    out.push(
      { label: `Search ${engine().name} for “${q}”`, icon: 'search', group: 'Web', run: (nt) => searchFor(q, nt) },
      { label: `Add to-do: ${q}`, icon: 'plus', group: 'To-do', run: () => addTodo(q) && toast('Added to your list') }
    );
  }
  return out;
}

function render() {
  items = build(input.value);
  active = Math.min(active, Math.max(0, items.length - 1));
  let group = '';
  list.innerHTML = items
    .map((it, i) => {
      const head = it.group !== group ? `<li class="pl-group" role="presentation">${esc((group = it.group))}</li>` : '';
      return `${head}<li class="pl-item${i === active ? ' active' : ''}" role="option" id="pl-${i}" data-i="${i}" aria-selected="${i === active}">
        ${icon(it.icon || 'next')}
        <span class="pl-label">${esc(it.label)}${it.sub ? `<span class="pl-sub">${esc(it.sub)}</span>` : ''}</span>
        ${it.hint ? `<kbd>${esc(it.hint)}</kbd>` : ''}
      </li>`;
    })
    .join('');
  input.setAttribute('aria-activedescendant', items.length ? `pl-${active}` : '');
  list.querySelector('.active')?.scrollIntoView({ block: 'nearest' });
}

function run(i, newTab = false) {
  const it = items[i];
  if (!it) return;
  dlg.close();
  setTimeout(() => it.run(newTab), 0);
}

export function openPalette() {
  if (dlg.open) return dlg.close();
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  input.value = '';
  active = 0;
  render();
  dlg.showModal();
  input.focus();
}

export function initPalette() {
  dlg = $('#palette');
  input = $('#palette-q');
  list = $('#palette-list');
  lightDismiss(dlg);
  $('#btn-palette').addEventListener('click', openPalette);
  input.addEventListener('input', () => {
    active = 0;
    render();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || (e.ctrlKey && e.key === 'n')) {
      e.preventDefault();
      active = (active + 1) % Math.max(1, items.length);
      render();
    } else if (e.key === 'ArrowUp' || (e.ctrlKey && e.key === 'p')) {
      e.preventDefault();
      active = (active - 1 + items.length) % Math.max(1, items.length);
      render();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(active, e.metaKey || e.ctrlKey || e.shiftKey);
    }
  });
  list.addEventListener('mousemove', (e) => {
    const li = e.target.closest('.pl-item');
    if (li && +li.dataset.i !== active) {
      active = +li.dataset.i;
      list.querySelectorAll('.pl-item').forEach((el) => {
        const on = +el.dataset.i === active;
        el.classList.toggle('active', on);
        el.setAttribute('aria-selected', on);
      });
      input.setAttribute('aria-activedescendant', `pl-${active}`);
    }
  });
  list.addEventListener('click', (e) => {
    const li = e.target.closest('.pl-item');
    if (li) run(+li.dataset.i, e.metaKey || e.ctrlKey);
  });
}
