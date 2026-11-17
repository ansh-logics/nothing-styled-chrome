// YouTube: the Nothing look across the site and an ambient glow behind the video.
// Part of "Nothing everywhere". It only draws the video's own frames onto a
// tiny on-screen canvas (never reads pixels back) and toggles classes.
(() => {
  // Skip if a live copy is already running. A copy left behind by an older
  // extension load has lost its connection (no runtime id), so take over.
  try {
    if (typeof window.__homeTabYouTube === 'function' && window.__homeTabYouTube()) return;
  } catch (e) {}
  window.__homeTabYouTube = () => {
    try { return !!chrome.runtime?.id; } catch (e) { return false; }
  };

  const KEYS = ['everywhere', 'nOff', 'ytSkin', 'ytAmbient'];
  const root = document.documentElement;
  const host = location.hostname;
  const W = 64;
  const H = 36;
  let state = {};

  const enabled = () => !!state.everywhere && !(state.nOff || []).includes(host);
  const skinOn = () => enabled() && state.ytSkin !== false;
  const ambientOn = () => enabled() && state.ytAmbient !== false;

  function findPlayer() {
    const flexy = document.querySelector('ytd-watch-flexy');
    if (!flexy || location.pathname !== '/watch') return null;
    const mp = flexy.querySelector('#movie_player');
    const video = mp?.querySelector('video.html5-main-video, video');
    if (!mp || !video) return null;
    const box =
      mp.closest('#player-container-outer') ||
      mp.closest('#player-full-bleed-container') ||
      mp.closest('#full-bleed-container') ||
      mp.parentElement;
    return { flexy, mp, video, box };
  }

  /* ---------------- Ambience ---------------- */
  let canvas = null;
  let ctx = null;
  let video = null;
  let box = null;
  let raf = 0;
  let last = 0;
  let checkAt = 0;

  function draw(alpha) {
    if (!ctx || !video || video.readyState < 2) return;
    try {
      ctx.globalAlpha = alpha;
      ctx.drawImage(video, 0, 0, W, H);
    } catch (e) {
      // frame not available yet
    }
  }
  const drawFull = () => draw(1);

  function attachAmbient() {
    const p = findPlayer();
    if (!p) {
      detachAmbient(false);
      return;
    }
    if (canvas && canvas.isConnected && box === p.box && video === p.video) return;
    detachAmbient(false);
    box = p.box;
    video = p.video;
    document.getElementById('ht-ambient')?.remove(); // left by an older copy
    canvas = document.createElement('canvas');
    canvas.id = 'ht-ambient';
    canvas.width = W;
    canvas.height = H;
    canvas.setAttribute('aria-hidden', 'true');
    ctx = canvas.getContext('2d', { alpha: false });
    box.classList.add('ht-amb-host');
    box.prepend(canvas);
    root.classList.add('ht-yt-glow'); // lets the top bar turn to glass over the glow
    for (const ev of ['loadeddata', 'seeked', 'playing']) video.addEventListener(ev, drawFull);
    drawFull();
  }

  function detachAmbient(stopLoop = true) {
    if (video) for (const ev of ['loadeddata', 'seeked', 'playing']) video.removeEventListener(ev, drawFull);
    canvas?.remove();
    box?.classList.remove('ht-amb-host');
    root.classList.remove('ht-yt-glow');
    canvas = ctx = video = box = null;
    if (stopLoop && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  const alive = () => {
    try { return !!chrome.runtime?.id; } catch (e) { return false; }
  };

  function loop(t) {
    if (!alive()) {
      // the extension was reloaded; the new copy takes over
      detachAmbient();
      return;
    }
    raf = requestAnimationFrame(loop);
    if (t - checkAt > 1000) {
      checkAt = t;
      attachAmbient(); // survives YouTube swapping the player around
    }
    if (t - last < 90) return; // ~11 fps is plenty for a blurred glow
    last = t;
    if (video && !video.paused && !video.ended) draw(0.28); // blend for smooth colour shifts
  }

  function startAmbient() {
    attachAmbient();
    if (!raf) raf = requestAnimationFrame(loop);
  }

  /* ---------------- Fonts (bundled, OFL) ---------------- */
  let fontsLoaded = false;
  function loadFonts() {
    if (fontsLoaded) return;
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
    (document.head || document.documentElement).appendChild(style);
  }

  /* ---------------- Colour remap ----------------
     Much of YouTube's CSS reads obfuscated variables (like --t3e41d7b17b187f69)
     that hold final colours, and their names change with each YouTube release.
     So, once per page and per theme change, swap YouTube's greys for Nothing
     colours by value. It's one pass over the root's custom properties. */
  const DARK_MAP = {
    '#0f0f0f': '#000', '#181818': '#0b0b0b', '#212121': '#0b0b0b', '#272727': '#141414', '#282828': '#141414',
    '#f1f1f1': '#f4f4f4', '#aaa': '#9b9b9b', '#aaaaaa': '#9b9b9b',
    '#3ea6ff': '#ff5a60', '#65b8ff': '#ff7a7f', '#f03': '#d71921', '#ff0033': '#d71921',
  };
  const LIGHT_MAP = {
    '#fff': '#f7f7f4', '#ffffff': '#f7f7f4', '#f9f9f9': '#f2f2ef', '#f2f2f2': '#ebebe7',
    '#0f0f0f': '#0b0b0b', '#606060': '#6b6b68',
    '#065fd4': '#c4141c', '#f03': '#d71921', '#ff0033': '#d71921',
  };
  let varsStyle = null;
  let remapFor = '';

  function remapVars(force = false) {
    if (!skinOn()) {
      varsStyle?.remove();
      varsStyle = null;
      remapFor = '';
      return;
    }
    const dark = root.hasAttribute('dark');
    const key = dark ? 'dark' : 'light';
    if (!force && remapFor === key && varsStyle?.isConnected) return;
    varsStyle?.remove(); // read YouTube's own values, not ours
    const map = dark ? DARK_MAP : LIGHT_MAP;
    const cs = getComputedStyle(root);
    let decl = '';
    for (let i = 0; i < cs.length; i++) {
      const name = cs[i];
      if (!name.startsWith('--t') && !name.startsWith('--yt-')) continue;
      const to = map[cs.getPropertyValue(name).trim().toLowerCase()];
      if (to) decl += `${name}:${to} !important;`;
    }
    varsStyle = document.createElement('style');
    varsStyle.id = 'ht-yt-vars';
    varsStyle.textContent = dark ? `html.ht-yt,html.ht-yt [dark]{${decl}}` : `html.ht-yt{${decl}}`;
    (document.head || root).appendChild(varsStyle);
    remapFor = key;
  }

  // YouTube flips the "dark" attribute on <html> when you change its theme
  new MutationObserver(() => remapVars()).observe(root, { attributes: true, attributeFilter: ['dark'] });

  /* ---------------- State ---------------- */
  let want = {};
  function syncClasses() {
    for (const [c, on] of Object.entries(want)) {
      if (root.classList.contains(c) !== on) root.classList.toggle(c, on);
    }
  }
  new MutationObserver(syncClasses).observe(root, { attributes: true, attributeFilter: ['class'] });

  function apply() {
    want = { 'ht-yt': skinOn(), 'ht-yt-amb': ambientOn() };
    syncClasses();
    if (skinOn()) loadFonts();
    remapVars();
    if (ambientOn()) startAmbient();
    else detachAmbient();
  }

  document.addEventListener('yt-navigate-finish', () => {
    if (ambientOn()) attachAmbient();
    remapVars(true); // late-loading styles can add variables
  });
  // the player can mount after navigation finishes; re-check a few times
  document.addEventListener('yt-page-data-updated', () => setTimeout(apply, 300));

  try {
    chrome.storage.sync.get(KEYS).then((s) => {
      state = s || {};
      apply();
      setTimeout(() => { apply(); remapVars(true); }, 1500);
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
