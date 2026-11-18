// Shared helpers for Home Tab's page scripts (Nothing YouTube and the site skins).
// A classic script injected before each skin script; exposes window.__ht.
// It never reads page content: it loads fonts, toggles classes on <html> and
// swaps colour variables.
(() => {
  // a copy left by an older extension load has lost its connection; replace it
  try {
    if (window.__ht && window.__ht.alive()) return;
  } catch (e) {}

  const root = document.documentElement;
  const alive = () => {
    try { return !!chrome.runtime?.id; } catch (e) { return false; }
  };

  /** Bundled OFL fonts: HT Dot (Doto), HT Grotesk (Space Grotesk), HT Mono (Space Mono). */
  let fontsLoaded = false;
  function loadFonts() {
    if (fontsLoaded || !alive()) return;
    fontsLoaded = true;
    document.getElementById('ht-fonts')?.remove(); // may point at an older extension load
    const url = (f) => chrome.runtime.getURL('fonts/' + f);
    const style = document.createElement('style');
    style.id = 'ht-fonts';
    style.textContent = `
      @font-face { font-family: "HT Dot"; src: url("${url('Doto.ttf')}") format("truetype"); font-weight: 100 900; font-display: swap; }
      @font-face { font-family: "HT Grotesk"; src: url("${url('SpaceGrotesk.ttf')}") format("truetype"); font-weight: 300 700; font-display: swap; }
      @font-face { font-family: "HT Mono"; src: url("${url('SpaceMono-Regular.ttf')}") format("truetype"); font-weight: 400; font-display: swap; }
      @font-face { font-family: "HT Mono"; src: url("${url('SpaceMono-Bold.ttf')}") format("truetype"); font-weight: 700; font-display: swap; }`;
    (document.head || root).appendChild(style);
  }

  /** Keeps a set of classes on <html>, putting them back if the page rewrites class="". */
  function classGuard() {
    let want = {};
    const sync = () => {
      if (!alive()) return obs.disconnect();
      for (const [c, on] of Object.entries(want)) {
        if (root.classList.contains(c) !== on) root.classList.toggle(c, on);
      }
    };
    const obs = new MutationObserver(sync);
    obs.observe(root, { attributes: true, attributeFilter: ['class'] });
    return {
      set(next) {
        want = { ...want, ...next };
        sync();
      },
    };
  }

  /** Reads settings once and calls back whenever any of them change. */
  function watchSettings(keys, onChange) {
    const state = {};
    try {
      chrome.storage.sync.get(keys).then((s) => {
        Object.assign(state, s || {});
        onChange(state);
      }).catch(() => {});
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== 'sync') return;
        let hit = false;
        for (const k of keys) {
          if (k in changes) {
            state[k] = changes[k].newValue;
            hit = true;
          }
        }
        if (hit) onChange(state);
      });
    } catch (e) {
      // extension context gone
    }
    return state;
  }

  /** Is Nothing everywhere on for this site (and, if given, this skin)? */
  /**
   * The appearance sites should use, from Home Tab's own setting:
   * true = dark, false = light, null = leave the site's theme alone.
   */
  function wantDark(state) {
    if (state.sitesMatch === false) return null;
    const m = state.mode || 'system';
    if (m === 'dark') return true;
    if (m === 'light') return false;
    return matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function siteEnabled(state, skinId) {
    if (!state.everywhere) return false;
    if ((state.nOff || []).includes(location.hostname)) return false;
    if (skinId && state.skins && state.skins[skinId] === false) return false;
    return true;
  }

  /**
   * Value-based colour remap. Some sites keep their palette in obfuscated or
   * many-layered CSS variables; swap colours by value in one pass over the
   * root's custom properties. Returns update(map|null, {force}).
   */
  function colourRemap({ id, prefixes = ['--'], except = null, selector = 'html', source = null }) {
    let style = null;
    let lastKey = '';
    return function update(map, { force = false, key = '' } = {}) {
      if (!map) {
        style?.remove();
        style = null;
        lastKey = '';
        return;
      }
      if (!force && key && key === lastKey && style?.isConnected) return;
      style?.remove(); // read the site's own values, not ours
      const from = source ? document.querySelector(source) : root;
      if (!from) { lastKey = ''; return; } // not on the page yet; try again later
      const cs = getComputedStyle(from);
      let decl = '';
      for (let i = 0; i < cs.length; i++) {
        const name = cs[i];
        if (!prefixes.some((p) => name.startsWith(p))) continue;
        if (except && except.test(name)) continue;
        const value = cs.getPropertyValue(name).trim();
        const exact = map[value.toLowerCase()];
        if (exact) {
          decl += `${name}:${exact} !important;`;
          continue;
        }
        // compound values (color-mix, gradients, shadows): swap the hex colours inside
        if (value.includes('#')) {
          const swapped = value.replace(/#[0-9a-f]{3,8}\b/gi, (m) => map[m.toLowerCase()] || m);
          if (swapped !== value) decl += `${name}:${swapped} !important;`;
        }
      }
      style = document.createElement('style');
      style.id = id;
      style.textContent = `${selector}{${decl}}`;
      (document.head || root).appendChild(style);
      lastKey = key;
    };
  }

  window.__ht = { alive, root, loadFonts, classGuard, watchSettings, siteEnabled, wantDark, colourRemap };
})();
