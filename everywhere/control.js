// Turning "Nothing everywhere" on and off. Shared by the settings drawer and
// the toolbar popup. Access to websites is an optional permission, requested
// only when you switch the feature on.

const ID = 'home-tab-nothing-everywhere';
const ORIGINS = { origins: ['<all_urls>'] };
const FILES = { js: ['everywhere/nothing.js'], css: ['everywhere/nothing.css'] };

export const supported = () =>
  typeof chrome !== 'undefined' && !!chrome.permissions && !!chrome.scripting && !!chrome.storage;

export async function hasAccess() {
  try { return await chrome.permissions.contains(ORIGINS); } catch (e) { return false; }
}

async function register() {
  const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [ID] });
  if (existing.length) return;
  await chrome.scripting.registerContentScripts([{
    id: ID,
    matches: ['<all_urls>'],
    js: FILES.js,
    css: FILES.css,
    runAt: 'document_start',
    allFrames: false,
    persistAcrossSessions: true,
  }]);
}

async function injectIntoOpenTabs() {
  const tabs = await chrome.tabs.query({});
  await Promise.all(tabs.map(async (t) => {
    if (!t.id || !/^(https?|file):/.test(t.url || '')) return;
    try {
      await chrome.scripting.insertCSS({ target: { tabId: t.id }, files: FILES.css });
      await chrome.scripting.executeScript({ target: { tabId: t.id }, files: FILES.js });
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
  try { await chrome.scripting.unregisterContentScripts({ ids: [ID] }); } catch (e) {}
}

/** Re-register if needed (for example after the extension was reloaded). */
export async function ensure() {
  if (!supported()) return;
  try {
    const { everywhere } = await chrome.storage.sync.get('everywhere');
    if (everywhere && (await hasAccess())) await register();
  } catch (e) {}
}

export async function setSiteOff(host, off) {
  const { nOff = [] } = await chrome.storage.sync.get('nOff');
  const next = off ? [...new Set([...nOff, host])] : nOff.filter((h) => h !== host);
  await chrome.storage.sync.set({ nOff: next });
  return next;
}
