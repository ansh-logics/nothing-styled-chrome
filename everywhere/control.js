// Turning "Nothing everywhere" on and off. Shared by the settings drawer and
// the toolbar popup. Access to websites is an optional permission, requested
// only when you switch the feature on.

const ORIGINS = { origins: ['<all_urls>'] };
const FILES = { js: ['everywhere/nothing.js'], css: ['everywhere/nothing.css'] };
const YT = { js: ['everywhere/youtube.js'], css: ['everywhere/youtube.css'] };
const YT_MATCH = /^https:\/\/(www\.)?youtube\.com\//;
const SCRIPTS = [
  { id: 'home-tab-nothing-everywhere', matches: ['<all_urls>'], ...FILES },
  { id: 'home-tab-nothing-youtube', matches: ['https://www.youtube.com/*', 'https://youtube.com/*'], ...YT },
];
const IDS = SCRIPTS.map((s) => s.id);

export const supported = () =>
  typeof chrome !== 'undefined' && !!chrome.permissions && !!chrome.scripting && !!chrome.storage;

export async function hasAccess() {
  try { return await chrome.permissions.contains(ORIGINS); } catch (e) { return false; }
}

async function register() {
  const existing = new Set((await chrome.scripting.getRegisteredContentScripts({ ids: IDS })).map((s) => s.id));
  const missing = SCRIPTS.filter((s) => !existing.has(s.id));
  if (!missing.length) return;
  await chrome.scripting.registerContentScripts(missing.map((s) => ({
    ...s,
    runAt: 'document_start',
    allFrames: false,
    persistAcrossSessions: true,
  })));
}

async function injectIntoOpenTabs() {
  const tabs = await chrome.tabs.query({});
  await Promise.all(tabs.map(async (t) => {
    if (!t.id || !/^(https?|file):/.test(t.url || '')) return;
    try {
      await chrome.scripting.insertCSS({ target: { tabId: t.id }, files: FILES.css });
      await chrome.scripting.executeScript({ target: { tabId: t.id }, files: FILES.js });
      if (YT_MATCH.test(t.url)) {
        await chrome.scripting.insertCSS({ target: { tabId: t.id }, files: YT.css });
        await chrome.scripting.executeScript({ target: { tabId: t.id }, files: YT.js });
      }
    } catch (e) {
      // some pages (web store, PDFs, error pages) can't be scripted; skip them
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
