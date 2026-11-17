import { enable, disable, hasAccess, ensure, setSiteOff } from './control.js';

const $ = (s) => document.querySelector(s);
const KEYS = ['everywhere', 'nMono', 'nMedia', 'nBW', 'nOff', 'ytSkin', 'ytAmbient'];
let host = '';
let styleable = false;

function showError(msg) {
  $('#err').textContent = msg || '';
}

async function currentSite() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const url = new URL(tab?.url || '');
    styleable = /^(https?|file):$/.test(url.protocol);
    host = url.hostname || (url.protocol === 'file:' ? 'local file' : '');
  } catch (e) {
    styleable = false;
  }
}

async function render() {
  const s = await chrome.storage.sync.get(KEYS);
  const on = !!s.everywhere && (await hasAccess());
  $('#off').hidden = on;
  $('#on').hidden = !on;
  if (!on) return;
  $('#host').textContent = styleable ? host : 'Browser page';
  $('#site').disabled = !styleable;
  $('#site').checked = styleable && !(s.nOff || []).includes(host);
  $('#site-note').hidden = styleable;
  for (const el of document.querySelectorAll('[data-k]')) {
    const v = s[el.dataset.k];
    el.checked = v === undefined ? el.dataset.default === 'on' : !!v;
  }
}

$('#turn-on').addEventListener('click', async () => {
  showError('');
  try {
    await enable();
  } catch (e) {
    showError(e.message);
  }
  render();
});

$('#turn-off').addEventListener('click', async () => {
  await disable();
  render();
});

$('#site').addEventListener('change', async (e) => {
  if (!host) return;
  await setSiteOff(host, !e.target.checked);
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
