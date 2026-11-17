// The light strip in the corner: a quiet status light, like the lights on
// the back of a Nothing phone. During a focus session it fills as a progress
// meter with a red REC light (blinking faster in the last minute); on a break
// a slow wave runs along it; late at night it dims; typing taps the bars.
// Events only: a 1 s timer runs only while the focus timer is running.
import * as store from '../store.js';
import { $, $$, reducedMotion } from '../ui.js';
import { focusProgress } from './focus.js';

const W = [4, 22, 10, 4, 14]; // bar widths in px; bar 4 is the red light
const METER = [0, 1, 2, 4]; // the bars that fill, left to right
const TAPS = [1, 4, 2, 0]; // the order typing lights them in

export function mountGlyphs() {
  const g = $('.glyphs');
  if (!g) return;
  const bars = $$('i', g);
  const total = METER.reduce((s, i) => s + W[i], 0);
  let timer = 0;

  function update() {
    const f = focusProgress();
    const inFocus = f.phase === 'focus' && (f.running || f.paused);
    g.classList.toggle('focus', inFocus);
    g.classList.toggle('paused', f.paused);
    g.classList.toggle('final', inFocus && f.running && f.ms <= 60000);
    g.classList.toggle('break', f.phase === 'break' && f.running);
    if (inFocus) {
      let filled = f.progress * total;
      for (const i of METER) {
        const take = Math.max(0, Math.min(W[i], filled));
        filled -= W[i];
        bars[i].style.setProperty('--f', `${((take / W[i]) * 100).toFixed(1)}%`);
      }
    }
    const h = new Date().getHours();
    g.classList.toggle('night', h >= 23 || h < 6);

    clearTimeout(timer);
    if (f.running && !document.hidden) timer = setTimeout(update, 1000);
  }

  let k = 0;
  $('#q')?.addEventListener('input', () => {
    if (reducedMotion() || document.documentElement.dataset.theme !== 'nothing') return;
    const b = bars[TAPS[k++ % TAPS.length]];
    b.classList.remove('tap');
    void b.offsetWidth;
    b.classList.add('tap');
    clearTimeout(b._t);
    b._t = setTimeout(() => b.classList.remove('tap'), 450);
  });

  store.on('focus', update);
  store.on('focusMin', update);
  store.on('breakMin', update);
  document.addEventListener('visibilitychange', () => !document.hidden && update());
  setInterval(() => { if (!document.hidden) update(); }, 60000);
  update();
}
