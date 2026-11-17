// Generic runner for the Nothing site skins. Runs after common.js.
// Sets html.ht-skin + html.ht-skin-<id> (styled by skins/core.css and
// skins/<id>.css) and html.ht-dark when the site is in dark mode.
(() => {
  const HT = window.__ht;
  if (!HT) return;
  try {
    if (typeof window.__homeTabSite === 'function' && window.__homeTabSite()) return;
  } catch (e) {}
  window.__homeTabSite = HT.alive;

  const { root } = HT;
  const host = location.hostname;
  const media = matchMedia('(prefers-color-scheme: dark)');
  const sys = () => media.matches;

  // Each skin: which hosts, and how that site says it's in dark mode.
  // Where a site has no flag of its own, follow the system setting.
  const SKINS = [
    { id: 'gmail', hosts: (h) => h === 'mail.google.com', probe: '.wl, body' }, // follow Gmail's own theme (its icons are images)
    {
      id: 'linkedin', hosts: (h) => h === 'www.linkedin.com' || h === 'linkedin.com',
      // LinkedIn keeps its theme on <body data-color-scheme="light|dark">
      dark: () => {
        const v = document.body?.getAttribute('data-color-scheme');
        return v === 'dark' ? true : v === 'light' ? false : sys();
      },
    },
    {
      id: 'x', hosts: (h) => /(^|\.)(x|twitter)\.com$/.test(h),
      dark: () => {
        const cs = (root.style.colorScheme || '').trim();
        if (cs) return cs.includes('dark');
        const bg = document.body && getComputedStyle(document.body).backgroundColor;
        return bg ? luminance(bg) < 0.4 : sys();
      },
      watch: ['style'],
    },
    {
      id: 'reddit', hosts: (h) => /(^|\.)reddit\.com$/.test(h),
      dark: () => (root.classList.contains('theme-dark') ? true : root.classList.contains('theme-light') ? false : sys()),
      watch: ['class'],
    },
    {
      id: 'github', hosts: (h) => h === 'github.com' || h === 'gist.github.com',
      dark: () => {
        const m = root.dataset.colorMode;
        return m === 'dark' ? true : m === 'light' ? false : sys();
      },
      watch: ['data-color-mode'],
    },
    { id: 'google', hosts: (h) => /^www\.google\.[a-z.]+$/.test(h) && location.pathname.startsWith('/search'), probe: 'body' },
    {
      id: 'chat', hosts: (h) => h === 'chatgpt.com' || h === 'claude.ai',
      dark: () => {
        if (root.classList.contains('dark') || root.dataset.mode === 'dark' || root.dataset.theme === 'dark') return true;
        if (root.classList.contains('light') || root.dataset.mode === 'light' || root.dataset.theme === 'light') return false;
        return sys();
      },
      watch: ['class', 'data-mode', 'data-theme'],
    },
    {
      id: 'wikipedia', hosts: (h) => /(^|\.)wikipedia\.org$/.test(h),
      dark: () =>
        root.classList.contains('skin-theme-clientpref-night') ? true
          : root.classList.contains('skin-theme-clientpref-os') ? sys() : false,
      watch: ['class'],
    },
  ];

  function luminance(rgb) {
    const m = rgb.match(/\d+(\.\d+)?/g);
    if (!m) return 1;
    const [r, g, b] = m.map(Number);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }

  const skin = SKINS.find((s) => s.hosts(host));
  if (!skin) return;

  const classes = HT.classGuard();
  let state = {};

  /**
   * Read the site's own background (with our classes briefly removed, all in
   * the same task so nothing is painted in between) to tell light from dark.
   */
  function probeDark() {
    const had = [...root.classList].filter((c) => c === 'ht-skin' || c.startsWith('ht-skin-') || c === 'ht-dark');
    root.classList.remove(...had);
    try {
      for (const sel of skin.probe.split(',')) {
        const el = document.querySelector(sel.trim());
        if (!el) continue;
        const bg = getComputedStyle(el).backgroundColor;
        if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') return luminance(bg) < 0.4;
      }
      return sys();
    } finally {
      root.classList.add(...had);
    }
  }

  function apply() {
    const on = HT.siteEnabled(state, skin.id);
    let dark = false;
    try { dark = on && (skin.probe ? probeDark() : !!skin.dark()); } catch (e) {}
    classes.set({ 'ht-skin': on, [`ht-skin-${skin.id}`]: on, 'ht-dark': dark });
    if (on) HT.loadFonts();
  }

  state = HT.watchSettings(['everywhere', 'nOff', 'skins'], (s) => {
    state = s;
    apply();
  });

  media.addEventListener('change', apply);
  // probing sites: check again once the page has built its main surfaces
  if (skin.probe) {
    document.addEventListener('DOMContentLoaded', () => setTimeout(apply, 50), { once: true });
    setTimeout(apply, 2500);
  }
  // follow the site's own theme switch (attributes on <html> only, never page content)
  const attrs = (skin.watch || []).filter((a) => a !== 'class');
  if (attrs.length) new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: attrs });
  if ((skin.watch || []).includes('class')) {
    let lastDark = null;
    new MutationObserver(() => {
      const d = (() => { try { return !!skin.dark(); } catch (e) { return false; } })();
      if (d !== lastDark) { lastDark = d; apply(); }
    }).observe(root, { attributes: true, attributeFilter: ['class'] });
  }
  // some sites settle their theme after load
  addEventListener('load', apply, { once: true });

  // publish the current path on <html data-ht-path> so skins can mark the
  // active nav item on sites that don't flag it themselves (single-page apps)
  const setPath = () => { root.dataset.htPath = location.pathname; };
  setPath();
  if (window.navigation) navigation.addEventListener('currententrychange', setPath);
  addEventListener('popstate', setPath);
})();
