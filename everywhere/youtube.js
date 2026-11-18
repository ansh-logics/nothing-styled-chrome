// YouTube: the Nothing look across the site and an ambient glow behind the video.
// Runs after common.js. It only draws the video's own frames onto a tiny
// on-screen canvas (never reads pixels back) and toggles classes.
(() => {
  const HT = window.__ht;
  if (!HT) return;
  // skip if a live copy is already running; take over from one left by an older load
  try {
    if (typeof window.__homeTabYouTube === 'function' && window.__homeTabYouTube()) return;
  } catch (e) {}
  window.__homeTabYouTube = HT.alive;

  const { root } = HT;
  const W = 64;
  const H = 36;
  let state = {};

  const enabled = () => HT.siteEnabled(state);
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
    unclip(true);
    for (const ev of ['loadeddata', 'seeked', 'playing']) video.addEventListener(ev, drawFull);
    drawFull();
  }

  // YouTube's page container clips anything above it (with a rule a stylesheet
  // can't outrank), which cut the glow off at the bottom of the top bar. While
  // the glow is on, let it spill upward; sideways stays clipped, so no
  // horizontal scrollbar.
  function unclip(on) {
    const pm = document.querySelector('ytd-page-manager');
    if (!pm) return;
    if (on) {
      pm.style.setProperty('overflow-x', 'clip', 'important');
      pm.style.setProperty('overflow-y', 'visible', 'important');
    } else {
      pm.style.removeProperty('overflow-x');
      pm.style.removeProperty('overflow-y');
    }
  }

  function detachAmbient(stopLoop = true) {
    if (video) for (const ev of ['loadeddata', 'seeked', 'playing']) video.removeEventListener(ev, drawFull);
    canvas?.remove();
    box?.classList.remove('ht-amb-host');
    root.classList.remove('ht-yt-glow');
    unclip(false);
    canvas = ctx = video = box = null;
    if (stopLoop && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function loop(t) {
    if (!HT.alive()) {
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

  /* ---------------- Colour remap ----------------
     Much of YouTube's CSS reads obfuscated variables (like --t3e41d7b17b187f69)
     that hold final colours, and their names change with each YouTube release,
     so swap YouTube's greys for Nothing colours by value. */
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
  const remapDark = HT.colourRemap({ id: 'ht-yt-vars', prefixes: ['--t', '--yt-'], selector: 'html.ht-yt,html.ht-yt [dark]' });
  const remapLight = HT.colourRemap({ id: 'ht-yt-vars-light', prefixes: ['--t', '--yt-'], selector: 'html.ht-yt' });

  function remapVars(force = false) {
    if (!skinOn()) {
      remapDark(null);
      remapLight(null);
      return;
    }
    const dark = root.hasAttribute('dark');
    if (dark) {
      remapLight(null);
      remapDark(DARK_MAP, { force, key: 'dark' });
    } else {
      remapDark(null);
      remapLight(LIGHT_MAP, { force, key: 'light' });
    }
  }

  // YouTube flips the "dark" attribute on <html> when you change its theme
  new MutationObserver(() => remapVars()).observe(root, { attributes: true, attributeFilter: ['dark'] });

  /* ---------------- State ---------------- */
  const classes = HT.classGuard();

  function apply() {
    classes.set({ 'ht-yt': skinOn(), 'ht-yt-amb': ambientOn() });
    if (skinOn()) HT.loadFonts();
    remapVars();
    if (ambientOn()) startAmbient();
    else detachAmbient();
  }

  document.addEventListener('yt-navigate-finish', () => {
    if (ambientOn()) attachAmbient();
    remapVars(true); // late-loading styles can add variables
  });
  // the player can mount after navigation finishes; re-check
  document.addEventListener('yt-page-data-updated', () => setTimeout(apply, 300));

  let first = true;
  state = HT.watchSettings(['everywhere', 'nOff', 'ytSkin', 'ytAmbient'], (s) => {
    state = s;
    apply();
    if (first) {
      first = false;
      setTimeout(() => { apply(); remapVars(true); }, 1500);
    }
  });
})();
