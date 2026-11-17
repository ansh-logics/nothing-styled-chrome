// Content script for "Nothing everywhere". It never reads page content: it only
// toggles classes on <html> (styled by nothing.css) based on your settings.
(() => {
  if (window.__homeTabNothing) return;
  window.__homeTabNothing = true;

  const KEYS = ['everywhere', 'nMono', 'nMedia', 'nBW', 'nOff'];
  const root = document.documentElement;
  const host = location.hostname;
  let state = {};

  function apply() {
    const off = Array.isArray(state.nOff) && state.nOff.includes(host);
    const on = !!state.everywhere && !off;
    root.classList.toggle('ht-n', on);
    root.classList.toggle('ht-n-mono', on && !!state.nMono);
    root.classList.toggle('ht-n-media', on && !!state.nMedia);
    root.classList.toggle('ht-n-bw', on && !!state.nBW);
  }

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
