import * as store from '../store.js';
import { $, $$, pad, toast, reducedMotion } from '../ui.js';
import { morphDots } from '../lib/dotmatrix.js';

function greetingFor(h) {
  if (h < 5) return 'Burning the midnight oil';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 22) return 'Good evening';
  return 'Good night';
}

export function mountClock() {
  const clock = $('#clock');
  const dots = $('.clock-dots', clock);
  const text = $('.clock-text', clock);
  const mer = $('#clock-mer');
  const sr = $('#clock-sr');
  const date = $('#date');
  const greet = $('#greeting');
  const prog = $('#dayprog');
  const dpDots = $('.dp-dots', prog);
  const dpLabel = $('.dp-label', prog);

  dpDots.innerHTML = Array.from({ length: 24 }, () => '<i></i>').join('');
  const hourDots = $$('i', dpDots);

  let lastKey = '';
  let first = true;

  function render(force = false) {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();
    const h24 = !!store.get('clock24');
    const name = (store.get('name') || '').trim();
    const dh = h24 ? pad(h) : String(h % 12 || 12);
    const str = `${dh}:${pad(m)}`;
    const key = `${str}|${h24}|${name}|${now.getDate()}`;
    if (key === lastKey && !force) return;
    lastKey = key;

    // digits re-form dot by dot (Nothing theme, visible tab, motion allowed)
    const animate = !reducedMotion() && !document.hidden && document.documentElement.dataset.theme === 'nothing';
    morphDots(dots, str, { animate, intro: first });
    first = false;
    text.innerHTML = `${dh}<span class="colon">:</span>${pad(m)}`;
    mer.textContent = h24 ? '' : h < 12 ? 'AM' : 'PM';
    sr.textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: !h24 });
    date.textContent = now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
    greet.textContent = name ? `${greetingFor(h)}, ${name}.` : `${greetingFor(h)}.`;

    const pct = Math.floor(((h * 60 + m) / 1440) * 100);
    prog.style.setProperty('--p', pct + '%');
    dpLabel.textContent = `${pct}% of today`;
    hourDots.forEach((el, i) => {
      el.classList.toggle('on', i < h);
      el.classList.toggle('now', i === h);
    });
  }

  (function loop() {
    render();
    setTimeout(loop, 1000 - (Date.now() % 1000) + 10);
  })();

  store.on('clock24', () => render(true));
  store.on('name', () => render(true));
  document.addEventListener('visibilitychange', () => !document.hidden && render(true));

  clock.addEventListener('click', () => {
    const next = !store.get('clock24');
    store.set('clock24', next);
    toast(next ? '24-hour clock' : '12-hour clock');
  });
}
