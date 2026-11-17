import * as store from '../store.js';
import { $, $$, esc, hostOf, icon, toast, lightDismiss } from '../ui.js';
import { go } from './search.js';

const MAX = 16;
let editing = false;
let nav, dlg, editIndex = -1;

function faviconURL(url) {
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
      return chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(url)}&size=64`);
    }
  } catch (e) {}
  return '';
}

function normaliseURL(raw) {
  let u = String(raw || '').trim();
  if (!u) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = (/^(localhost|\d)/i.test(u) ? 'http://' : 'https://') + u;
  try { return new URL(u).href; } catch (e) { return ''; }
}

const letterOf = (l) => (l.title || hostOf(l.url) || '?').trim().charAt(0).toUpperCase();

function render() {
  const links = store.get('links') || [];
  nav.classList.toggle('editing', editing);
  const tiles = links.map((l, i) => {
    const fav = faviconURL(l.url);
    return `<a class="tile" href="${esc(l.url)}" data-i="${i}" draggable="${editing}"
        title="${esc(l.title)} · ${esc(hostOf(l.url))}" style="--i:${i}">
      <span class="tile-ico" data-letter="${esc(letterOf(l))}">${fav ? `<img alt="" src="${esc(fav)}" width="28" height="28" loading="lazy">` : ''}</span>
      <span class="tile-t">${esc(l.title || hostOf(l.url))}</span>
      ${i < 9 && !editing ? `<kbd class="tile-k" aria-hidden="true">${i + 1}</kbd>` : ''}
      ${editing ? `<span class="tile-x" data-remove="${i}" aria-hidden="true" title="Remove">${icon('x')}</span>` : ''}
    </a>`;
  });
  const add = links.length < MAX
    ? `<button type="button" class="tile add" data-add aria-label="Add a link"><span class="tile-ico">${icon('plus')}</span><span class="tile-t">Add</span></button>`
    : '';
  const toggle = `<button type="button" class="links-edit" data-toggle aria-pressed="${editing}">${editing ? 'Done' : 'Edit'}</button>`;
  nav.innerHTML = tiles.join('') + (editing || links.length === 0 ? add : '') + toggle;

  for (const img of $$('img', nav)) {
    const box = img.parentElement;
    const ok = () => box.classList.add('loaded');
    if (img.complete && img.naturalWidth) ok();
    else img.addEventListener('load', ok, { once: true });
    img.addEventListener('error', () => img.remove(), { once: true });
  }
}

export function setEditing(on) {
  editing = on;
  render();
  if (on) $('.tile, [data-add]', nav)?.focus();
}

export function openLink(i, newTab = false) {
  const l = (store.get('links') || [])[i];
  if (l) go(l.url, newTab);
}

function openEditor(i) {
  editIndex = i;
  const l = (store.get('links') || [])[i];
  $('#link-title').textContent = l ? 'Edit link' : 'Add link';
  $('#link-name').value = l ? l.title : '';
  $('#link-url').value = l ? l.url : '';
  $('#link-delete').hidden = !l;
  dlg.showModal();
  (l ? $('#link-name') : $('#link-url')).focus();
}

function removeAt(i) {
  const links = [...(store.get('links') || [])];
  const [gone] = links.splice(i, 1);
  store.set('links', links);
  toast(`Removed ${gone.title || hostOf(gone.url)}`, {
    action: 'Undo',
    onAction: () => {
      const now = [...(store.get('links') || [])];
      now.splice(i, 0, gone);
      store.set('links', now);
    },
  });
}

function move(from, to) {
  const links = [...(store.get('links') || [])];
  if (from === to || from < 0 || to < 0 || from >= links.length || to >= links.length) return;
  const [it] = links.splice(from, 1);
  links.splice(to, 0, it);
  store.set('links', links);
}

export function mountLinks() {
  nav = $('#links');
  dlg = $('#link-dialog');
  render();
  store.on('links', render);

  nav.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-toggle]')) return setEditing(!editing);
    if (t.closest('[data-add]')) return openEditor(-1);
    const rm = t.closest('[data-remove]');
    if (rm) {
      e.preventDefault();
      return removeAt(+rm.dataset.remove);
    }
    const tile = t.closest('a.tile');
    if (tile && editing) {
      e.preventDefault();
      openEditor(+tile.dataset.i);
    }
  });

  // Keyboard reordering while editing: Alt + arrow keys
  nav.addEventListener('keydown', (e) => {
    const tile = e.target.closest('a.tile');
    if (!tile || !editing || !e.altKey) return;
    const i = +tile.dataset.i;
    const d = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 0;
    if (!d) return;
    e.preventDefault();
    move(i, i + d);
    $(`a.tile[data-i="${i + d}"]`, nav)?.focus();
  });

  // Drag to reorder while editing
  let dragFrom = -1;
  nav.addEventListener('dragstart', (e) => {
    const tile = e.target.closest('a.tile');
    if (!editing || !tile) return e.preventDefault();
    dragFrom = +tile.dataset.i;
    tile.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(dragFrom));
  });
  nav.addEventListener('dragover', (e) => {
    if (dragFrom < 0) return;
    const tile = e.target.closest('a.tile');
    if (!tile) return;
    e.preventDefault();
    $$('.drop-target', nav).forEach((el) => el !== tile && el.classList.remove('drop-target'));
    tile.classList.add('drop-target');
  });
  nav.addEventListener('drop', (e) => {
    const tile = e.target.closest('a.tile');
    if (dragFrom < 0 || !tile) return;
    e.preventDefault();
    move(dragFrom, +tile.dataset.i);
  });
  nav.addEventListener('dragend', () => {
    dragFrom = -1;
    $$('.dragging, .drop-target', nav).forEach((el) => el.classList.remove('dragging', 'drop-target'));
  });

  // Editor dialog
  lightDismiss(dlg);
  $('[data-close]', dlg).addEventListener('click', () => dlg.close());
  $('#link-delete').addEventListener('click', () => {
    dlg.close();
    if (editIndex >= 0) removeAt(editIndex);
  });
  $('#link-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const url = normaliseURL($('#link-url').value);
    if (!url) {
      $('#link-url').setCustomValidity('That does not look like a web address');
      $('#link-url').reportValidity();
      return;
    }
    const title = $('#link-name').value.trim() || hostOf(url).split('.')[0].replace(/^./, (c) => c.toUpperCase());
    const links = [...(store.get('links') || [])];
    if (editIndex >= 0) links[editIndex] = { title, url };
    else links.push({ title, url });
    store.set('links', links);
    dlg.close();
  });
  $('#link-url').addEventListener('input', (e) => e.target.setCustomValidity(''));
}
