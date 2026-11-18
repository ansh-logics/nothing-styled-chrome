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
      // Rail cards and the composer have only hashed classes: tag them once by
      // LinkedIn's own card outline (a 1px ring shadow) so the skin can style them.
      tag: () => {
        for (const el of document.querySelectorAll('aside div:not([data-ht-card]), main [role="listitem"]:not([componentkey], [data-ht-card])')) {
          const cs = getComputedStyle(el);
          if (cs.boxShadow.includes('0px 0px 0px 1px') && parseFloat(cs.borderTopLeftRadius) >= 6) {
            el.dataset.htCard = el.closest('main') ? 'share' : '';
          }
        }
      },
      // LinkedIn themes its own palette from this attribute, so it can be switched
      force: (d) => attr(document.body, 'data-color-scheme', d === null ? null : d ? 'dark' : 'light'),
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
      force: (d) => swapClass(['theme-dark', 'theme-light'], d === null ? null : d ? 'theme-dark' : 'theme-light'),
      watch: ['class'],
    },
    {
      id: 'github', hosts: (h) => h === 'github.com' || h === 'gist.github.com',
      dark: () => {
        const m = root.dataset.colorMode;
        return m === 'dark' ? true : m === 'light' ? false : sys();
      },
      force: (d) => attr(root, 'data-color-mode', d === null ? null : d ? 'dark' : 'light'),
      watch: ['data-color-mode'],
    },
    {
      id: 'google', hosts: (h) => /^www\.google\.[a-z.]+$/.test(h) && location.pathname.startsWith('/search'), probe: 'body',
      // Google keeps its palette in obfuscated variables (--xhUGwc …); swap by value
      remap: {
        dark: {
          '#22242a': '#000', '#202124': '#000', '#1f1f1f': '#000', '#28292a': '#0b0b0b', '#2c2e35': '#0b0b0b',
          '#303134': '#141414', '#363840': '#141414', '#2c303d': '#141414', '#3a3f50': '#232323', '#444746': '#2a2a2a',
          '#e8eaf2': '#f4f4f4', '#e8eaed': '#f4f4f4', '#a7a9b2': '#9b9b9b', '#bdc1c6': '#9b9b9b', '#9aa0a6': '#9b9b9b',
          '#99c3ff': '#f4f4f4', '#8ab4f8': '#ff5a60', '#a8c7fa': '#f4f4f4', '#b1c5ff': '#ff7a7f', '#336ef3': '#d71921',
        },
        light: {
          '#fff': '#f7f7f4', '#ffffff': '#f7f7f4', '#f8f9fa': '#f2f2ef', '#f1f3f4': '#ebebe7', '#dadce0': '#d9d9d4',
          '#202124': '#0b0b0b', '#1f1f1f': '#0b0b0b', '#4d5156': '#62625f', '#5f6368': '#62625f', '#70757a': '#9c9c97',
          '#1a0dab': '#0b0b0b', '#681da8': '#62625f', '#0b57d0': '#c4141c', '#1a73e8': '#c4141c',
        },
      },
    },
    {
      id: 'chat', hosts: (h) => h === 'chatgpt.com' || h === 'claude.ai',
      // ChatGPT: swap its palette by value (your accent colour becomes Nothing red).
      // Claude.ai uses HSL-triple tokens, overridden directly in chat.css.
      remap: () => (host !== 'chatgpt.com' ? null : {
        dark: {
          '#f6c543': '#d71921', '#d9a337': '#d71921', '#f9dc78': '#ff5a60', '#734615': '#3a0b0e', '#916f00': '#a3141b',
          '#303030': '#141414', '#2f2f2f': '#141414', '#212121': '#0b0b0b', '#1b1b1b': '#0b0b0b', '#181818': '#000',
          '#ededed': '#f4f4f4', '#ececec': '#f4f4f4', '#cdcdcd': '#9b9b9b', '#afafaf': '#7a7a7a',
        },
        light: {
          '#f6c543': '#d71921', '#d9a337': '#d71921', '#f9dc78': '#c4141c', '#ffffff': '#f7f7f4', '#fff': '#f7f7f4', '#f9f9f9': '#f2f2ef',
          '#f3f3f3': '#ebebe7', '#e8e8e8': '#d9d9d4', '#0d0d0d': '#0b0b0b', '#5d5d5d': '#62625f', '#8f8f8f': '#9c9c97',
        },
      }),
      dark: () => {
        if (root.classList.contains('dark') || root.dataset.mode === 'dark' || root.dataset.theme === 'dark') return true;
        if (root.classList.contains('light') || root.dataset.mode === 'light' || root.dataset.theme === 'light') return false;
        return sys();
      },
      // ChatGPT: html.dark / html.light. Claude.ai: html[data-mode].
      force: (d) => {
        swapClass(['dark', 'light'], d === null ? null : d ? 'dark' : 'light');
        if (host === 'claude.ai') attr(root, 'data-mode', d === null ? null : d ? 'dark' : 'light');
        root.style.colorScheme = d === null ? '' : d ? 'dark' : 'light';
      },
      watch: ['class', 'data-mode', 'data-theme'],
    },
    {
      id: 'wikipedia', hosts: (h) => /(^|\.)wikipedia\.org$/.test(h),
      dark: () =>
        root.classList.contains('skin-theme-clientpref-night') ? true
          : root.classList.contains('skin-theme-clientpref-os') ? sys() : false,
      force: (d) => swapClass(['skin-theme-clientpref-night', 'skin-theme-clientpref-day', 'skin-theme-clientpref-os'],
        d === null ? null : d ? 'skin-theme-clientpref-night' : 'skin-theme-clientpref-day'),
      watch: ['class'],
    },
  ];

  const saved = new Map();
  /** Set an attribute (null = restore the site's original value). */
  function attr(el, name, value) {
    if (!el) return;
    const key = `${el === root ? 'html' : 'body'}:${name}`;
    if (!saved.has(key)) saved.set(key, el.getAttribute(name));
    const v = value === null ? saved.get(key) : value;
    if (el.getAttribute(name) === v) return;
    if (v === null) el.removeAttribute(name);
    else el.setAttribute(name, v);
  }
  /** Keep exactly one of `names` on <html> (null = restore the site's original). */
  function swapClass(names, keep) {
    if (!saved.has('class')) saved.set('class', names.filter((n) => root.classList.contains(n)));
    const want = keep === null ? saved.get('class') : [keep];
    for (const n of names) {
      const on = want.includes(n);
      if (root.classList.contains(n) !== on) root.classList.toggle(n, on);
    }
  }

  function luminance(rgb) {
    const m = rgb.match(/\d+(\.\d+)?/g);
    if (!m) return 1;
    const [r, g, b] = m.map(Number);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }

  const skin = SKINS.find((s) => s.hosts(host));
  if (!skin) return;

  const classes = HT.classGuard();
  const maps = typeof skin.remap === 'function' ? skin.remap() : skin.remap;
  const remap = maps ? HT.colourRemap({ id: `ht-skin-vars-${skin.id}`, selector: `html.ht-skin-${skin.id}` }) : null;
  root.dataset.htHost = host; // lets one skin file style several hosts
  let state = {};
  let forces = [];
  let forceOff = false;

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

  function apply(force = false) {
    const on = HT.siteEnabled(state, skin.id);
    if (skin.force && !forceOff) {
      const want = on ? HT.wantDark(state) : null;
      // if the site keeps switching itself back, stop after a few rounds
      // rather than fight it in a loop
      const now = Date.now();
      forces = forces.filter((t) => now - t < 4000);
      forces.push(now);
      if (forces.length > 12) forceOff = true;
      else try { skin.force(want); } catch (e) {}
    }
    let dark = false;
    try { dark = on && (skin.probe ? probeDark() : !!skin.dark()); } catch (e) {}
    classes.set({ 'ht-skin': on, [`ht-skin-${skin.id}`]: on, 'ht-dark': dark });
    if (on) HT.loadFonts();
    if (remap) remap(on ? (dark ? maps.dark : maps.light) : null, { key: dark ? 'dark' : 'light', force: force === true });
  }

  state = HT.watchSettings(['everywhere', 'nOff', 'skins', 'mode', 'sitesMatch'], (s) => {
    state = s;
    apply();
  });

  media.addEventListener('change', apply);
  // probing sites: check again once the page has built its main surfaces
  if (skin.probe) {
    document.addEventListener('DOMContentLoaded', () => setTimeout(() => apply(true), 50), { once: true });
    setTimeout(() => apply(true), 2500);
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
  addEventListener('load', () => apply(true), { once: true });

  // skins that tag a few elements: a handful of one-off scans after load and
  // after in-app navigation (no observers over page content)
  if (skin.tag) {
    const tag = () => { try { if (root.classList.contains(`ht-skin-${skin.id}`)) skin.tag(); } catch (e) {} };
    const later = () => [400, 1500, 4000].forEach((ms) => setTimeout(tag, ms));
    document.addEventListener('DOMContentLoaded', later, { once: true });
    addEventListener('load', later, { once: true });
    if (window.navigation) navigation.addEventListener('currententrychange', later);
    later();
  }

  // publish the current path on <html data-ht-path> so skins can mark the
  // active nav item on sites that don't flag it themselves (single-page apps)
  const setPath = () => { root.dataset.htPath = location.pathname; };
  setPath();
  if (window.navigation) navigation.addEventListener('currententrychange', setPath);
  addEventListener('popstate', setPath);
})();
