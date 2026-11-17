// Content script for "Nothing everywhere". It never reads page content: it only
// toggles classes on <html> (styled by nothing.css) based on your settings.
(() => {
  // Skip if a live copy is already running. A copy left behind by an older
  // extension load has lost its connection (no runtime id), so take over.
  try {
    if (typeof window.__homeTabNothing === 'function' && window.__homeTabNothing()) return;
  } catch (e) {}
  window.__homeTabNothing = () => {
    try { return !!chrome.runtime?.id; } catch (e) { return false; }
  };

  const KEYS = ['everywhere', 'nMono', 'nMedia', 'nBW', 'nOff'];
  const root = document.documentElement;
  const host = location.hostname;
  let state = {};

  let want = {};
  function sync() {
    for (const [c, on] of Object.entries(want)) {
      if (root.classList.contains(c) !== on) root.classList.toggle(c, on);
    }
  }
  function apply() {
    const off = Array.isArray(state.nOff) && state.nOff.includes(host);
    const on = !!state.everywhere && !off;
    want = { 'ht-n': on, 'ht-n-mono': on && !!state.nMono, 'ht-n-media': on && !!state.nMedia, 'ht-n-bw': on && !!state.nBW };
    sync();
  }
  // some sites rewrite <html class="…">; put our classes back if they vanish
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });

  try {
    chrome.storage.sync.get(KEYS).then((s) => {
      state = s || {};
      apply();
    }).catch(() => {});
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'sync') return;
      let hit = false;
      for (const k of KEYS) {
        if (k in changes) {
          state[k] = changes[k].newValue;
          hit = true;
        }
      }
      if (hit) apply();
    });
  } catch (e) {
    // the extension was reloaded or removed while this page was open
  }
})();
