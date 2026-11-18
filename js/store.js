// Small wrapper around chrome.storage with defaults, an in-memory cache,
// debounced writes and change listeners (local and from other tabs).
// Settings live in storage.sync; bulkier personal data in storage.local.
// Falls back to localStorage when opened outside the extension.

export const DEFAULT_LINKS = [
  { title: 'GitHub', url: 'https://github.com' },
  { title: 'YouTube', url: 'https://www.youtube.com' },
  { title: 'Gmail', url: 'https://mail.google.com' },
  { title: 'Calendar', url: 'https://calendar.google.com' },
  { title: 'Wikipedia', url: 'https://en.wikipedia.org' },
  { title: 'Maps', url: 'https://maps.google.com' },
];

const SYNC = {
  theme: 'nothing',
  mode: 'system',
  name: '',
  clock24: false,
  engine: 'google',
  units: 'celsius',
  place: null, // { name, lat, lon }
  focusMin: 25,
  breakMin: 5,
  sound: true,
  pet: true, // Pip, the dot pet on the search bar
  wallpaper: 'bloom',
  wallMotion: true,
  layout: ['focus', 'todo', 'weather', 'quote', 'note'],
  // Nothing everywhere (website styling)
  everywhere: false,
  nMono: false,
  nMedia: false,
  nBW: false,
  liImmersive: true, // LinkedIn: floating dock, motion, roomier layout
  sitesMatch: true, // skinned sites follow Home Tab's light/dark where the site allows it
  nOff: [],
  ytSkin: true,
  skins: {}, // per-site skin switches, e.g. { gmail: false }; missing = on
  ytAmbient: true,
  widgets: { links: true, focus: true, todo: true, weather: true, quote: true, note: true },
  links: DEFAULT_LINKS,
};

const LOCAL = {
  todos: [],
  note: '',
  focus: { phase: 'focus', running: false, endsAt: 0, remaining: 0, day: '', sessions: 0 },
  weather: null, // { key, at, data }
  quoteShift: 0,
  wallpaperImage: '', // data URL, kept local only
};

const hasChrome =
  typeof chrome !== 'undefined' && !!chrome.storage && !!chrome.storage.sync && !!chrome.storage.local;

const cache = {};
const listeners = new Map();
const pending = new Map();
const LS = 'ht:';

const clone = (v) => (v == null ? v : structuredClone(v));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isKey = (k) => k in SYNC || k in LOCAL;
const defaultOf = (k) => clone(k in SYNC ? SYNC[k] : LOCAL[k]);

function normalise(k, v) {
  if (v === undefined) return defaultOf(k);
  if (k === 'widgets') return { ...SYNC.widgets, ...(v || {}) };
  if (k === 'focus') return { ...LOCAL.focus, ...(v || {}) };
  return v;
}

function emit(k) {
  const set = listeners.get(k);
  if (set) for (const fn of set) {
    try { fn(cache[k]); } catch (e) { console.error(e); }
  }
}

export async function init() {
  for (const k of Object.keys(SYNC)) cache[k] = defaultOf(k);
  for (const k of Object.keys(LOCAL)) cache[k] = defaultOf(k);

  if (hasChrome) {
    const [s, l] = await Promise.all([chrome.storage.sync.get(null), chrome.storage.local.get(null)]);
    for (const k of Object.keys(SYNC)) cache[k] = normalise(k, s[k]);
    for (const k of Object.keys(LOCAL)) cache[k] = normalise(k, l[k]);
    chrome.storage.onChanged.addListener((changes) => {
      for (const [k, { newValue }] of Object.entries(changes)) {
        if (!isKey(k) || pending.has(k)) continue;
        const v = normalise(k, newValue);
        if (same(v, cache[k])) continue;
        cache[k] = v;
        emit(k);
      }
    });
  } else {
    for (const k of Object.keys(cache)) {
      try {
        const raw = localStorage.getItem(LS + k);
        if (raw != null) cache[k] = normalise(k, JSON.parse(raw));
      } catch (e) {}
    }
    window.addEventListener('storage', (e) => {
      if (!e.key || !e.key.startsWith(LS)) return;
      const k = e.key.slice(LS.length);
      if (!isKey(k)) return;
      try { cache[k] = normalise(k, e.newValue == null ? undefined : JSON.parse(e.newValue)); } catch (err) { return; }
      emit(k);
    });
  }

  addEventListener('pagehide', flush);
}

export const get = (k) => cache[k];

export function set(k, v, { delay = 250 } = {}) {
  if (!isKey(k)) throw new Error('Unknown setting: ' + k);
  cache[k] = v;
  emit(k);
  clearTimeout(pending.get(k));
  pending.set(k, setTimeout(() => write(k), delay));
}

export function update(k, fn) {
  set(k, fn(clone(cache[k])));
}

export function on(k, fn) {
  if (!listeners.has(k)) listeners.set(k, new Set());
  listeners.get(k).add(fn);
  return () => listeners.get(k).delete(fn);
}

function write(k) {
  pending.delete(k);
  const v = cache[k];
  if (hasChrome) {
    const area = k in SYNC ? chrome.storage.sync : chrome.storage.local;
    area.set({ [k]: v }).catch((e) => console.warn('Could not save', k, e));
  } else {
    try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) {}
  }
}

export function flush() {
  for (const [k, t] of [...pending]) { clearTimeout(t); write(k); }
}

export function exportAll() {
  const out = { app: 'home-tab', version: 1 };
  for (const k of Object.keys(SYNC)) out[k] = cache[k];
  out.todos = cache.todos;
  out.note = cache.note;
  return out;
}

export function importAll(obj) {
  if (!obj || typeof obj !== 'object' || obj.app !== 'home-tab') throw new Error('Not a Home Tab settings file');
  for (const k of [...Object.keys(SYNC), 'todos', 'note']) {
    if (k in obj) set(k, normalise(k, obj[k]), { delay: 0 });
  }
}

export async function resetAll() {
  for (const [, t] of pending) clearTimeout(t);
  pending.clear();
  if (hasChrome) await Promise.all([chrome.storage.sync.clear(), chrome.storage.local.clear()]);
  else for (const k of Object.keys(cache)) localStorage.removeItem(LS + k);
  try { localStorage.removeItem('ht-boot'); } catch (e) {}
}
