import * as store from './store.js';
import { $, $$, esc, debounce, toast, lightDismiss } from './ui.js';
import { geocode, setPlace, useMyLocation } from './widgets/weather.js';

let dlg;

export function openSettings(section) {
  if (!dlg.open) dlg.showModal();
  if (section) {
    const el = $(`#sec-${section}`, dlg);
    if (el) {
      el.scrollIntoView({ block: 'start', behavior: 'smooth' });
      el.classList.add('flash');
      setTimeout(() => el.classList.remove('flash'), 1200);
      if (section === 'weather') $('#set-city').focus({ preventScroll: true });
    }
  }
}

function bindRadios(name, key) {
  const radios = $$(`input[name="${name}"]`, dlg);
  const sync = () => radios.forEach((r) => (r.checked = r.value === store.get(key)));
  radios.forEach((r) => r.addEventListener('change', () => r.checked && store.set(key, r.value)));
  sync();
  store.on(key, sync);
}

function bindCheck(sel, key) {
  const el = $(sel, dlg);
  const sync = () => (el.checked = !!store.get(key));
  el.addEventListener('change', () => store.set(key, el.checked));
  sync();
  store.on(key, sync);
}

function bindNumber(sel, key, min, max) {
  const el = $(sel, dlg);
  const sync = () => (el.value = store.get(key));
  el.addEventListener('change', () => {
    const v = Math.round(Math.min(max, Math.max(min, +el.value || min)));
    el.value = v;
    store.set(key, v);
  });
  sync();
  store.on(key, sync);
}

export function initSettings() {
  dlg = $('#settings');
  lightDismiss(dlg);
  $('[data-close]', dlg).addEventListener('click', () => dlg.close());
  $('#btn-settings').addEventListener('click', () => openSettings());

  bindRadios('theme', 'theme');
  bindRadios('mode', 'mode');
  bindRadios('units', 'units');
  bindCheck('#set-clock24', 'clock24');
  bindCheck('#set-sound', 'sound');
  bindNumber('#set-focus', 'focusMin', 1, 120);
  bindNumber('#set-break', 'breakMin', 1, 60);

  const name = $('#set-name');
  name.value = store.get('name') || '';
  name.addEventListener('input', debounce(() => store.set('name', name.value.trim()), 250));
  store.on('name', (v) => document.activeElement !== name && (name.value = v || ''));

  const engine = $('#set-engine');
  engine.value = store.get('engine');
  engine.addEventListener('change', () => store.set('engine', engine.value));
  store.on('engine', (v) => (engine.value = v));

  // widget visibility
  const boxes = $$('input[data-w]', dlg);
  const syncW = () => boxes.forEach((b) => (b.checked = store.get('widgets')[b.dataset.w] !== false));
  boxes.forEach((b) =>
    b.addEventListener('change', () => store.set('widgets', { ...store.get('widgets'), [b.dataset.w]: b.checked }))
  );
  syncW();
  store.on('widgets', syncW);

  // weather place
  const placeLabel = $('#set-place');
  const syncPlace = () => (placeLabel.textContent = store.get('place')?.name || 'not set');
  syncPlace();
  store.on('place', syncPlace);

  const results = $('#set-results');
  $('#set-city-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = $('#set-city').value.trim();
    if (!q) return;
    results.innerHTML = '<li class="muted small">Searching…</li>';
    try {
      const found = await geocode(q);
      results.innerHTML = found.length
        ? found
            .map(
              (r, i) =>
                `<li><button type="button" class="result" data-i="${i}"><strong>${esc(r.name)}</strong><span class="muted small">${esc(r.detail)}</span></button></li>`
            )
            .join('')
        : '<li class="muted small">No places found. Try another spelling.</li>';
      results._found = found;
      $('.result', results)?.focus();
    } catch (err) {
      results.innerHTML = '<li class="muted small">Could not search right now.</li>';
    }
  });
  results.addEventListener('click', (e) => {
    const b = e.target.closest('.result');
    if (!b) return;
    const r = results._found[+b.dataset.i];
    setPlace(r);
    results.innerHTML = '';
    $('#set-city').value = '';
    toast(`Weather set to ${r.name}`);
  });
  $('#set-locate').addEventListener('click', async () => {
    try {
      await useMyLocation();
      toast('Using your current location');
    } catch (err) {
      toast(err.message);
    }
  });

  // data
  $('#set-export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(store.exportAll(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `home-tab-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $('#set-import-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      store.importAll(JSON.parse(await file.text()));
      toast('Settings imported');
    } catch (err) {
      toast(err.message || 'That file could not be read');
    }
  });
  $('#set-reset').addEventListener('click', async () => {
    if (!confirm('Reset all settings, links, to-dos and your note? This cannot be undone.')) return;
    await store.resetAll();
    location.reload();
  });
}
