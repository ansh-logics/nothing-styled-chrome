import * as store from '../store.js';
import { $, toast } from '../ui.js';

export const ENGINES = {
  google: { name: 'Google', short: 'Google', url: 'https://www.google.com/search?q=' },
  duckduckgo: { name: 'DuckDuckGo', short: 'DDG', url: 'https://duckduckgo.com/?q=' },
  brave: { name: 'Brave Search', short: 'Brave', url: 'https://search.brave.com/search?q=' },
  bing: { name: 'Bing', short: 'Bing', url: 'https://www.bing.com/search?q=' },
};
const ORDER = Object.keys(ENGINES);
const BANGS = { '!g': 'google', '!d': 'duckduckgo', '!ddg': 'duckduckgo', '!b': 'brave', '!bing': 'bing' };

const URLISH = /^(https?:\/\/)?(localhost|[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}|\d{1,3}(\.\d{1,3}){3})(:\d{1,5})?([/?#]\S*)?$/i;

export const engine = () => ENGINES[store.get('engine')] || ENGINES.google;

/** Turn what was typed into a URL: a site, a bang search or a normal search. */
export function resolve(raw) {
  let q = String(raw || '').trim();
  if (!q) return null;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(q) && !/\s/.test(q)) return q;
  if (!/\s/.test(q) && URLISH.test(q)) {
    const local = /^(localhost|\d)/i.test(q);
    return (local ? 'http://' : 'https://') + q;
  }
  let eng = engine();
  const bang = q.match(/^(![a-z]+)\s+(.+)$/i);
  if (bang && BANGS[bang[1].toLowerCase()]) {
    eng = ENGINES[BANGS[bang[1].toLowerCase()]];
    q = bang[2];
  }
  return eng.url + encodeURIComponent(q);
}

export function go(url, newTab = false) {
  if (!url) return;
  if (newTab) window.open(url, '_blank', 'noopener');
  else location.href = url;
}

export const searchFor = (q, newTab) => go(resolve(q), newTab);

export function mountSearch() {
  const form = $('#search');
  const input = $('#q');
  const btn = $('#engine');

  const label = () => {
    const e = engine();
    btn.textContent = e.short;
    btn.setAttribute('aria-label', `Search engine: ${e.name}. Click to change.`);
  };
  label();
  store.on('engine', label);

  btn.addEventListener('click', () => {
    const i = ORDER.indexOf(store.get('engine'));
    const next = ORDER[(i + 1) % ORDER.length];
    store.set('engine', next);
    toast(`Searching with ${ENGINES[next].name}`);
    input.focus();
  });

  let newTab = false;
  input.addEventListener('keydown', (e) => {
    newTab = e.key === 'Enter' && (e.metaKey || e.ctrlKey);
    if (e.key === 'Escape') {
      input.value ? (input.value = '') : input.blur();
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const url = resolve(input.value);
    if (!url) return input.focus();
    go(url, newTab);
    if (newTab) input.select();
  });
}
