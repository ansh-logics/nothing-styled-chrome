import { enable, disable, hasAccess, ensure, setSiteOff } from './control.js';

// The popup leads with the site you're on: its state, the switches that only
// matter here, and one tap to turn it off. Appearance (Auto / Light / Dark)
// drives Home Tab and every site that follows it. Everything else lives under
// "All websites".

const $ = (s) => document.querySelector(s);
const KEYS = ['everywhere', 'nMono', 'nMedia', 'nBW', 'nOff', 'ytSkin', 'ytAmbient', 'liImmersive', 'skins', 'mode', 'sitesMatch'];

// what each site offers in the popup. `skin` = id in the skins map (site.js);
// `keys` = extra switches stored as their own setting.
const SITES = [
  {
    name: 'YouTube', test: (h) => /(^|\.)youtube\.com$/.test(h),
    keys: [
      { k: 'ytSkin', label: 'Nothing look', hint: 'Black, mono and dot-matrix YouTube' },
      { k: 'ytAmbient', label: 'Ambience glow', hint: 'Colour from the video glows behind it' },
    ],
  },
  {
    name: 'LinkedIn', skin: 'linkedin', test: (h) => /(^|\.)linkedin\.com$/.test(h),
    keys: [{ k: 'liImmersive', label: 'Immersive layout', hint: 'Floating glass dock and motion' }],
  },
  { name: 'Gmail', skin: 'gmail', test: (h) => h === 'mail.google.com' },
  { name: 'X', skin: 'x', test: (h) => /(^|\.)(x|twitter)\.com$/.test(h) },
  { name: 'Reddit', skin: 'reddit', test: (h) => /(^|\.)reddit\.com$/.test(h) },
  { name: 'GitHub', skin: 'github', test: (h) => h === 'github.com' || h === 'gist.github.com' },
  { name: 'Google', skin: 'google', test: (h) => /^www\.google\./.test(h) },
  { name: 'ChatGPT', skin: 'chat', test: (h) => h === 'chatgpt.com' },
  { name: 'Claude', skin: 'chat', test: (h) => h === 'claude.ai' },
  { name: 'Wikipedia', skin: 'wikipedia', test: (h) => /(^|\.)wikipedia\.org$/.test(h) },
];
const siteOf = (h) => SITES.find((x) => x.test(h));

let host = '';
let styleable = false;
let state = {};

const showError = (msg) => { $('#err').textContent = msg || ''; };

async function currentSite() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const url = new URL(tab?.url || '');
    styleable = /^(https?|file):$/.test(url.protocol);
    // the real hostname is what the off-list and the site tests use
    host = url.hostname || (url.protocol === 'file:' ? 'local file' : '');
  } catch (e) {
    styleable = false;
  }
}

/** Switches for this site, built once per render. */
function buildHere(site, siteOn) {
  const here = $('#here');
  here.replaceChildren();
  if (!site || !siteOn) { here.hidden = true; return; }
  const rows = [];
  if (site.skin) rows.push({ type: 'skin', label: `${site.name} Nothing skin`, hint: 'The full redesign', on: (state.skins || {})[site.skin] !== false });
  for (const o of site.keys || []) rows.push({ type: 'key', k: o.k, label: o.label, hint: o.hint, on: state[o.k] !== false });
  // site-specific extras only make sense while its skin is on
  const skinOff = site.skin && (state.skins || {})[site.skin] === false;
  for (const r of rows) {
    const row = document.createElement('label');
    row.className = 'row tall';
    const text = document.createElement('span');
    text.className = 'row-t';
    const b = document.createElement('span');
    b.textContent = r.label;
    const h = document.createElement('small');
    h.textContent = r.hint;
    text.append(b, h);
    const sw = document.createElement('input');
    sw.type = 'checkbox';
    sw.className = 'switch';
    sw.checked = r.on;
    if (r.type === 'key' && skinOff) sw.disabled = true;
    sw.addEventListener('change', async () => {
      if (r.type === 'skin') {
        const { skins = {} } = await chrome.storage.sync.get('skins');
        await chrome.storage.sync.set({ skins: { ...skins, [site.skin]: sw.checked } });
      } else {
        await chrome.storage.sync.set({ [r.k]: sw.checked });
      }
    });
    row.append(text, sw);
    here.append(row);
  }
  here.hidden = !rows.length;
}

async function render() {
  state = await chrome.storage.sync.get(KEYS);
  const on = !!state.everywhere && (await hasAccess());
  $('#off').hidden = on;
  $('#on').hidden = !on;
  applyTheme();
  if (!on) return;

  const site = styleable ? siteOf(host) : null;
  const siteOn = styleable && !(state.nOff || []).includes(host);
  const skinned = !!site && (site.skin ? (state.skins || {})[site.skin] !== false : state.ytSkin !== false);

  $('#host').textContent = styleable ? host.replace(/^www\./, '') : 'Browser page';
  $('#site-note').hidden = styleable;
  $('#site-chip').hidden = !styleable;
  $('#site-chip').classList.toggle('lit', siteOn);
  $('#site-chip-text').textContent = !siteOn ? 'Off here' : skinned ? 'Nothing skin' : 'Light touch';

  buildHere(site, siteOn);

  const pause = $('#pause');
  pause.hidden = !styleable;
  pause.classList.toggle('resume', !siteOn);
  $('#pause-text').textContent = siteOn ? 'Turn off on this site' : 'Turn back on here';

  const mode = state.mode || 'system';
  for (const b of document.querySelectorAll('.seg button')) {
    const sel = b.dataset.mode === mode;
    b.setAttribute('aria-checked', String(sel));
    b.tabIndex = sel ? 0 : -1;
  }

  for (const el of document.querySelectorAll('[data-k]')) {
    const v = state[el.dataset.k];
    el.checked = v === undefined ? el.dataset.default === 'on' : !!v;
  }
}

/** The popup itself follows the chosen appearance. */
function applyTheme() {
  const m = state.mode || 'system';
  if (m === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = m;
}

$('#turn-on').addEventListener('click', async () => {
  showError('');
  try { await enable(); } catch (e) { showError(e.message); }
  render();
});

$('#turn-off').addEventListener('click', async () => {
  await disable();
  render();
});

$('#pause').addEventListener('click', async () => {
  if (!host) return;
  const off = (state.nOff || []).includes(host);
  await setSiteOff(host, !off);
});

for (const b of document.querySelectorAll('.seg button')) {
  b.addEventListener('click', () => chrome.storage.sync.set({ mode: b.dataset.mode }));
  b.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const all = [...document.querySelectorAll('.seg button')];
    const i = all.indexOf(b) + (e.key === 'ArrowRight' ? 1 : -1);
    const next = all[(i + all.length) % all.length];
    next.focus();
    next.click();
  });
}

$('#open-settings').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('newtab.html#settings-everywhere') });
  window.close();
});

for (const el of document.querySelectorAll('[data-k]')) {
  el.addEventListener('change', () => chrome.storage.sync.set({ [el.dataset.k]: el.checked }));
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && KEYS.some((k) => k in changes)) render();
});

await currentSite();
await ensure();
render();
