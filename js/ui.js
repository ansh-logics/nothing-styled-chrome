// Shared DOM helpers, icons, toast and the little "glyph" effects.

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const pad = (n) => String(n).padStart(2, '0');
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

export function debounce(fn, ms) {
  let t;
  return (...a) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
}

export function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return url; }
}

// Line icons, 24px grid, stroke = currentColor.
const P = {
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  command: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7.5 10l3 2-3 2M13 14.5h3.5"/>',
  theme: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M7 7l10 10M17 7L7 17"/>',
  play: '<path d="M8.5 5.8v12.4a.6.6 0 0 0 .9.5l9.6-6.2a.6.6 0 0 0 0-1L9.4 5.3a.6.6 0 0 0-.9.5z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="7" y="5.5" width="3.4" height="13" rx="1" fill="currentColor" stroke="none"/><rect x="13.6" y="5.5" width="3.4" height="13" rx="1" fill="currentColor" stroke="none"/>',
  reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v3.8h3.8"/>',
  skip: '<path d="M6 6.5l8 5.5-8 5.5z"/><path d="M18 6v12"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  pin: '<path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v3.8h-3.8"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.2"/><path d="M15.5 8.5V6.7a2.2 2.2 0 0 0-2.2-2.2H6.7a2.2 2.2 0 0 0-2.2 2.2v6.6a2.2 2.2 0 0 0 2.2 2.2h1.8"/>',
  next: '<path d="M9.5 6l6 6-6 6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  keyboard: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10" stroke-width="2"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  // weather (line style, used by the Apple-inspired theme)
  'wx-sun': '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6L6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>',
  'wx-moon': '<path d="M19.5 14.5A7.8 7.8 0 1 1 9.5 4.5a6.2 6.2 0 0 0 10 10z"/>',
  'wx-partly': '<path d="M8 2.8v1.6M3 7.8h1.6M4.5 4.3l1.1 1.1M11.5 4.3l-1.1 1.1"/><path d="M5.4 10.6A3.3 3.3 0 0 1 10.7 6.8"/><path d="M9 20h8.2a3.6 3.6 0 0 0 .4-7.2 5 5 0 0 0-9.6.9A3.2 3.2 0 0 0 9 20z"/>',
  'wx-cloud': '<path d="M7 18.5h10.2a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.1A3.5 3.5 0 0 0 7 18.5z"/>',
  'wx-rain': '<path d="M7 14.5h10.2a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.1A3.5 3.5 0 0 0 7 14.5z"/><path d="M9 17.5l-1 2.5M13 17.5l-1 2.5M17 17.5l-1 2.5"/>',
  'wx-snow': '<path d="M7 14.5h10.2a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.1A3.5 3.5 0 0 0 7 14.5z"/><path d="M8.5 18h.01M12 20.5h.01M15.5 18h.01M12 17.5h.01" stroke-width="2.6"/>',
  'wx-storm': '<path d="M7 14.5h10.2a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.1A3.5 3.5 0 0 0 7 14.5z"/><path d="M12.8 15.5l-2.2 3h3l-2.2 3"/>',
  'wx-fog': '<path d="M4 8.5h13M7 12.5h13M4 16.5h12"/>',
};

export function icon(name, cls = '') {
  return `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;
}

// Fill any element that declares data-icon="name".
export function hydrateIcons(root = document) {
  for (const el of $$('[data-icon]', root)) {
    if (el.dataset.iconDone) continue;
    el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));
    el.dataset.iconDone = '1';
  }
}

// Toast with an optional action button (e.g. Undo).
let toastTimer;
export function toast(msg, { action, onAction, ms = 2600 } = {}) {
  const t = $('#toast');
  if (!t) return;
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button" class="toast-act">${esc(action)}</button>` : ''}`;
  if (action) {
    t.querySelector('.toast-act').addEventListener('click', () => {
      t.classList.remove('show');
      onAction && onAction();
    }, { once: true });
  }
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), action ? Math.max(ms, 5000) : ms);
}

// The light strip in the corner (Nothing-inspired theme).
let glyphTimer;
export function pulseGlyph(kind = 'soft') {
  const g = $('.glyphs');
  if (!g) return;
  g.classList.remove('pulse', 'pulse-strong');
  void g.offsetWidth;
  g.classList.add(kind === 'strong' ? 'pulse-strong' : 'pulse');
  // drop the class afterwards so the red light breathes again and the
  // strip's own states (focus meter, break wave) take over
  clearTimeout(glyphTimer);
  glyphTimer = setTimeout(() => g.classList.remove('pulse', 'pulse-strong'), kind === 'strong' ? 3200 : 1400);
}

// A small burst of dots, used when finishing a task.
export function burst(x, y, n = 12) {
  if (reducedMotion()) return;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    s.className = 'spark';
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
    const d = 22 + Math.random() * 22;
    s.style.left = x + 'px';
    s.style.top = y + 'px';
    s.style.setProperty('--dx', Math.cos(a) * d + 'px');
    s.style.setProperty('--dy', Math.sin(a) * d + 'px');
    document.body.append(s);
    s.addEventListener('animationend', () => s.remove(), { once: true });
  }
}

/** Tell Pip something happened ('cheer', 'party', 'focus-done', 'break-done', 'dance'). */
export function petEvent(type) {
  document.dispatchEvent(new CustomEvent('ht:pet', { detail: { type } }));
}

// Dialog helpers: close when the backdrop is clicked.
export function lightDismiss(dlg) {
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
}
