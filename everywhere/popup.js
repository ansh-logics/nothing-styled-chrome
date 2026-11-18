import { enable, disable, hasAccess, ensure, setSiteOff } from './control.js';

const $ = (s) => document.querySelector(s);
const KEYS = ['everywhere', 'nMono', 'nMedia', 'nBW', 'nOff', 'ytSkin', 'ytAmbient', 'liImmersive', 'skins'];
// which hosts have a full skin (mirrors everywhere/site.js)
const SKIN_FOR = [
  { id: 'gmail', name: 'Gmail', test: (h) => h === 'mail.google.com' },
  { id: 'linkedin', name: 'LinkedIn', test: (h) => /(^|\.)linkedin\.com$/.test(h) },
  { id: 'x', name: 'X', test: (h) => /(^|\.)(x|twitter)\.com$/.test(h) },
  { id: 'reddit', name: 'Reddit', test: (h) => /(^|\.)reddit\.com$/.test(h) },
  { id: 'github', name: 'GitHub', test: (h) => h === 'github.com' || h === 'gist.github.com' },
  { id: 'google', name: 'Google', test: (h) => /^www\.google\./.test(h) },
  { id: 'chat', name: 'Chat', test: (h) => h === 'chatgpt.com' || h === 'claude.ai' },
  { id: 'wikipedia', name: 'Wikipedia', test: (h) => /(^|\.)wikipedia\.org$/.test(h) },
];
const skinOf = (h) => SKIN_FOR.find((x) => x.test(h));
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
  const sk = skinOf(host);
  const siteOn = styleable && !(s.nOff || []).includes(host);
  const skinOn = !!sk && siteOn && (s.skins || {})[sk.id] !== false;
  $('#skin-group').hidden = !(styleable && sk);
  $('#site-chip').hidden = !styleable;
  $('#site-chip').classList.toggle('lit', siteOn);
  $('#site-chip-text').textContent = !siteOn ? 'Off here' : skinOn ? 'Nothing skin' : 'Light touch';
  if (sk) {
    const name = sk.id === 'chat' ? (host === 'claude.ai' ? 'Claude' : 'ChatGPT') : sk.name;
    $('#skin-label').textContent = `${name} Nothing skin`;
    $('#skin').checked = (s.skins || {})[sk.id] !== false;
  }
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

$('#skin').addEventListener('change', async (e) => {
  const sk = skinOf(host);
  if (!sk) return;
  const { skins = {} } = await chrome.storage.sync.get('skins');
  await chrome.storage.sync.set({ skins: { ...skins, [sk.id]: e.target.checked } });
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
