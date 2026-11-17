// Turning "Nothing everywhere" on and off. Shared by the settings drawer and
// the toolbar popup. Access to websites is an optional permission, requested
// only when you switch the feature on.

const ORIGINS = { origins: ['<all_urls>'] };
const BASE = { js: ['everywhere/nothing.js'], css: ['everywhere/nothing.css'] };
const skin = (id, matches) => ({
  id: `home-tab-skin-${id}`,
  matches,
  js: ['everywhere/common.js', 'everywhere/site.js'],
  css: ['everywhere/skins/core.css', `everywhere/skins/${id}.css`],
});
export const SKIN_SITES = {
  gmail: ['https://mail.google.com/*'],
  linkedin: ['https://www.linkedin.com/*'],
  x: ['https://x.com/*', 'https://twitter.com/*'],
  reddit: ['https://www.reddit.com/*'],
  github: ['https://github.com/*', 'https://gist.github.com/*'],
  google: ['https://www.google.com/search*', 'https://www.google.co.in/search*', 'https://www.google.co.uk/search*'],
  chat: ['https://chatgpt.com/*', 'https://claude.ai/*'],
  wikipedia: ['https://*.wikipedia.org/*'],
};
const SCRIPTS = [
  { id: 'home-tab-nothing-everywhere', matches: ['<all_urls>'], ...BASE },
  {
    id: 'home-tab-nothing-youtube',
    matches: ['https://www.youtube.com/*', 'https://youtube.com/*'],
    js: ['everywhere/common.js', 'everywhere/youtube.js'],
    css: ['everywhere/youtube.css'],
  },
  ...Object.entries(SKIN_SITES).map(([id, m]) => skin(id, m)),
];
const IDS = SCRIPTS.map((s) => s.id);
const OPTS = { runAt: 'document_start', allFrames: false, persistAcrossSessions: true };

/** Match-pattern test (enough for the patterns above). */
function matches(pattern, url) {
  if (pattern === '<all_urls>') return /^(https?|file):/.test(url);
  const re = '^' + pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$';
  return new RegExp(re).test(url);
}

export const supported = () =>
  typeof chrome !== 'undefined' && !!chrome.permissions && !!chrome.scripting && !!chrome.storage;

export async function hasAccess() {
  try { return await chrome.permissions.contains(ORIGINS); } catch (e) { return false; }
}

async function register() {
  const all = await chrome.scripting.getRegisteredContentScripts();
  const have = new Set(all.map((s) => s.id));
  const stale = all.filter((s) => s.id.startsWith('home-tab-') && !IDS.includes(s.id)).map((s) => s.id);
  if (stale.length) await chrome.scripting.unregisterContentScripts({ ids: stale });
  const missing = SCRIPTS.filter((s) => !have.has(s.id)).map((s) => ({ ...s, ...OPTS }));
  const existing = SCRIPTS.filter((s) => have.has(s.id)).map((s) => ({ ...s, ...OPTS }));
  if (existing.length) await chrome.scripting.updateContentScripts(existing); // keep file lists current
  if (missing.length) await chrome.scripting.registerContentScripts(missing);
}

async function injectIntoOpenTabs() {
  const tabs = await chrome.tabs.query({});
  await Promise.all(tabs.map(async (t) => {
    if (!t.id || !/^(https?|file):/.test(t.url || '')) return;
    for (const s of SCRIPTS) {
      if (!s.matches.some((p) => matches(p, t.url))) continue;
      try {
        if (s.css?.length) await chrome.scripting.insertCSS({ target: { tabId: t.id }, files: s.css });
        if (s.js?.length) await chrome.scripting.executeScript({ target: { tabId: t.id }, files: s.js });
      } catch (e) {
        // some pages (web store, PDFs, error pages) can't be scripted; skip them
      }
    }
  }));
}

/** Must be called straight from a click so the permission prompt can show. */
export async function enable() {
  // Record the intent first (not awaited, so the request below still counts as
  // part of the click). If the prompt closes the popup before we finish,
  // ensure() completes the setup the next time a new tab opens.
  chrome.storage.sync.set({ everywhere: true });
  const granted = await chrome.permissions.request(ORIGINS);
  if (!granted) {
    await chrome.storage.sync.set({ everywhere: false });
    throw new Error('Website access was not allowed, so nothing changed');
  }
  await register();
  await injectIntoOpenTabs();
}

export async function disable() {
  await chrome.storage.sync.set({ everywhere: false });
  try {
    const existing = (await chrome.scripting.getRegisteredContentScripts({ ids: IDS })).map((s) => s.id);
    if (existing.length) await chrome.scripting.unregisterContentScripts({ ids: existing });
  } catch (e) {}
}

/** Re-register if needed (for example after the extension was reloaded). */
export async function ensure() {
  if (!supported()) return;
  try {
    const { everywhere } = await chrome.storage.sync.get('everywhere');
    if (everywhere && (await hasAccess())) await register();
  } catch (e) {}
}

/**
 * Called by the background worker when the extension is installed, updated,
 * reloaded or the browser starts: the browser drops registered scripts on
 * updates, so register again and restyle tabs that are already open.
 */
export async function refresh({ injectOpen = false } = {}) {
  if (!supported()) return;
  try {
    const { everywhere } = await chrome.storage.sync.get('everywhere');
    if (!everywhere || !(await hasAccess())) return;
    await register();
    if (injectOpen) await injectIntoOpenTabs();
  } catch (e) {}
}

export async function setSiteOff(host, off) {
  const { nOff = [] } = await chrome.storage.sync.get('nOff');
  const next = off ? [...new Set([...nOff, host])] : nOff.filter((h) => h !== host);
  await chrome.storage.sync.set({ nOff: next });
  return next;
}
