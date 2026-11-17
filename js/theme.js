import * as store from './store.js';
import { reducedMotion } from './ui.js';

const mq = matchMedia('(prefers-color-scheme: dark)');
const MODES = ['system', 'light', 'dark'];

export function resolvedMode() {
  const m = store.get('mode');
  return m === 'system' ? (mq.matches ? 'dark' : 'light') : m;
}

export function apply({ animate = false } = {}) {
  const root = document.documentElement;
  const theme = store.get('theme') === 'apple' ? 'apple' : 'nothing';
  const mode = resolvedMode();
  if (root.dataset.theme === theme && root.dataset.mode === mode) return;
  const run = () => {
    root.dataset.theme = theme;
    root.dataset.mode = mode;
  };
  if (animate && document.startViewTransition && !reducedMotion() && !document.hidden) {
    document.startViewTransition(run);
  } else {
    run();
  }
  try {
    localStorage.setItem('ht-boot', JSON.stringify({ theme, mode: store.get('mode') }));
  } catch (e) {}
  document.dispatchEvent(new CustomEvent('themechange', { detail: { theme, mode } }));
}

export function init() {
  apply();
  // keep the boot mirror current even if nothing changed visually
  try { localStorage.setItem('ht-boot', JSON.stringify({ theme: store.get('theme'), mode: store.get('mode') })); } catch (e) {}
  store.on('theme', () => apply({ animate: true }));
  store.on('mode', () => apply({ animate: true }));
  mq.addEventListener('change', () => {
    if (store.get('mode') === 'system') apply({ animate: true });
  });
}

export function toggleTheme() {
  store.set('theme', store.get('theme') === 'nothing' ? 'apple' : 'nothing');
}

export function setMode(m) {
  if (MODES.includes(m)) store.set('mode', m);
}

export function cycleMode() {
  const i = MODES.indexOf(store.get('mode'));
  const next = MODES[(i + 1) % MODES.length];
  store.set('mode', next);
  return next;
}

export const themeLabel = (t) => (t === 'apple' ? 'Apple-inspired' : 'Nothing-inspired');
