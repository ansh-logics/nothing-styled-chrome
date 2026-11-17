// Pip: a tiny dot-matrix pet that sits on the search bar.
// Drawn from dots like the rest of the Nothing theme; red only for blush and
// headphones. Runs on events and timers only (no animation loop), pauses when
// the tab is hidden, and respects reduced motion.
import * as store from '../store.js';
import { $, reducedMotion, pulseGlyph } from '../ui.js';

/* ---------------- sprite ----------------
   11 x 9 dots. Eyes and mouths are *missing* dots (holes in the body). */
const BASE = [
  '..X.....X..',
  '..XX...XX..',
  '.XXXXXXXXX.',
  '.XXXXXXXXX.',
  '.XXXXXXXXX.',
  '.XXXXXXXXX.',
  '.XXXXXXXXX.',
  '..XXXXXXX..',
  '...X...X...',
];
const EYES = {
  center: [[3, 2], [3, 3], [4, 2], [4, 3], [3, 7], [3, 8], [4, 7], [4, 8]],
  left: [[3, 1], [3, 2], [4, 1], [4, 2], [3, 6], [3, 7], [4, 6], [4, 7]],
  right: [[3, 3], [3, 4], [4, 3], [4, 4], [3, 8], [3, 9], [4, 8], [4, 9]],
  up: [[2, 2], [2, 3], [3, 2], [3, 3], [2, 7], [2, 8], [3, 7], [3, 8]],
  down: [[4, 2], [4, 3], [5, 2], [5, 3], [4, 7], [4, 8], [5, 7], [5, 8]],
  'down-left': [[4, 1], [4, 2], [5, 1], [5, 2], [4, 6], [4, 7], [5, 6], [5, 7]],
  blink: [[4, 2], [4, 3], [4, 7], [4, 8]],
  closed: [[4, 2], [4, 3], [4, 7], [4, 8]],
  happy: [[3, 2], [3, 3], [4, 1], [4, 4], [3, 7], [3, 8], [4, 6], [4, 9]],
  wide: [[2, 2], [2, 3], [3, 2], [3, 3], [4, 2], [4, 3], [2, 7], [2, 8], [3, 7], [3, 8], [4, 7], [4, 8]],
};
const MOUTHS = {
  none: [],
  smile: [[6, 4], [7, 5], [6, 6]],
  o: [[6, 5]],
};
const BLUSH = [[6, 2], [6, 8]];
const PHONES = [[0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [3, 0], [4, 0], [5, 0], [3, 10], [4, 10], [5, 10]];

const C = 4; // cell size in the SVG
const R = 1.5; // dot radius (a little air so the eye holes read)

function sprite({ eyes = 'center', mouth = 'none', blush = false, phones = false }) {
  const holes = new Set([...(EYES[eyes] || EYES.center), ...(MOUTHS[mouth] || [])].map(([r, c]) => `${r},${c}`));
  const red = new Set([...(blush ? BLUSH : []), ...(phones ? PHONES : [])].map(([r, c]) => `${r},${c}`));
  let dots = '';
  BASE.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const key = `${r},${c}`;
      const body = row[c] === 'X';
      if (red.has(key)) dots += `<circle class="r" cx="${c * C + C / 2}" cy="${r * C + C / 2}" r="${R}"/>`;
      else if (body && !holes.has(key)) dots += `<circle cx="${c * C + C / 2}" cy="${r * C + C / 2}" r="${R}"/>`;
    }
  });
  return `<svg viewBox="0 0 ${11 * C} ${9 * C}" aria-hidden="true" focusable="false">${dots}</svg>`;
}

/* ---------------- behaviour ---------------- */
const SAY = {
  boop: ['hi.', 'boop.', 'hey', ':)', 'pip.', 'yes?', 'hello'],
  cheer: ['nice.', 'done!', 'yes.', 'one less.', 'good.'],
  party: ['all clear!', 'nothing left.', 'free!'],
  focusDone: ['break?', 'stretch.', 'well done.'],
  breakDone: ['focus.', 'back to it.'],
  wake: ['oh! hi.', 'mm?', 'awake.'],
  dance: ['↑↑↓↓', 'woo.'],
  morning: ['gm.', 'morning.'],
  night: ['zz…', 'late.'],
};
const pick = (list) => list[Math.floor(Math.random() * list.length)];

let el, body, bubble;
let mood = 'idle'; // idle | sleep | focus | break
let gaze = 'center';
let reaction = null; // transient face, e.g. 'happy'
let hovering = false;
let blinking = false;
let typing = false;
let lastFace = '';
let lastInput = Date.now();
let nightWakeUntil = 0;
const timers = {};

const isNight = () => {
  const h = new Date().getHours();
  return h >= 23 || h < 6;
};

function face() {
  if (reaction === 'happy') return { eyes: 'happy', mouth: 'smile', blush: true, phones: mood === 'focus' };
  if (reaction === 'surprised') return { eyes: 'wide', mouth: 'o' };
  if (mood === 'sleep') return { eyes: 'closed' };
  if (hovering) return { eyes: 'happy', blush: true, phones: mood === 'focus' };
  if (blinking) return { eyes: 'blink', phones: mood === 'focus' };
  if (mood === 'focus') return { eyes: typing ? 'down-left' : 'down', phones: true };
  if (typing) return { eyes: 'down-left' };
  if (mood === 'break') return { eyes: gaze, mouth: 'smile' };
  return { eyes: gaze };
}

function render() {
  if (!el) return;
  const f = face();
  const key = JSON.stringify(f);
  if (key !== lastFace) {
    lastFace = key;
    body.innerHTML = sprite(f);
  }
  el.classList.toggle('sleep', mood === 'sleep');
  el.classList.toggle('focus', mood === 'focus');
  el.classList.toggle('break', mood === 'break');
}

function play(cls, ms) {
  if (reducedMotion()) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  clearTimeout(timers[cls]);
  timers[cls] = setTimeout(() => el.classList.remove(cls), ms);
}

function say(text, ms = 1600) {
  bubble.textContent = text;
  bubble.classList.add('show');
  clearTimeout(timers.say);
  timers.say = setTimeout(() => bubble.classList.remove('show'), ms);
}

function react(name, ms = 1300) {
  reaction = name;
  render();
  clearTimeout(timers.react);
  timers.react = setTimeout(() => {
    reaction = null;
    render();
  }, ms);
}

function computeMood() {
  const f = store.get('focus') || {};
  if (f.running && f.phase === 'focus') return 'focus';
  if (f.running && f.phase === 'break') return 'break';
  const idleTooLong = Date.now() - lastInput > 3 * 60 * 1000;
  if ((isNight() && Date.now() > nightWakeUntil) || idleTooLong) return 'sleep';
  return 'idle';
}

function updateMood() {
  const next = computeMood();
  if (next === mood) return;
  const wasAsleep = mood === 'sleep';
  mood = next;
  if (wasAsleep && next !== 'sleep') {
    react('surprised', 700);
    say(pick(SAY.wake), 1400);
  }
  render();
}

function scheduleBlink() {
  clearTimeout(timers.blink);
  timers.blink = setTimeout(() => {
    if (!document.hidden && mood !== 'sleep' && !reaction) {
      blinking = true;
      render();
      setTimeout(() => {
        blinking = false;
        render();
      }, 140);
      // sometimes a double blink
      if (Math.random() < 0.25) {
        setTimeout(() => {
          blinking = true;
          render();
          setTimeout(() => { blinking = false; render(); }, 120);
        }, 320);
      }
    }
    scheduleBlink();
  }, 2600 + Math.random() * 3800);
}

/* gaze follows the pointer (throttled, no loop) */
let lastMove = 0;
function onPointer(e) {
  lastInput = Date.now();
  if (mood === 'sleep') updateMood();
  const now = performance.now();
  if (now - lastMove < 90) return;
  lastMove = now;
  const r = el.getBoundingClientRect();
  const dx = e.clientX - (r.left + r.width / 2);
  const dy = e.clientY - (r.top + r.height / 2);
  let g = 'center';
  if (Math.hypot(dx, dy) > 46) {
    if (Math.abs(dx) > Math.abs(dy) * 1.2) g = dx < 0 ? 'left' : 'right';
    else g = dy < 0 ? 'up' : 'down';
  }
  if (g !== gaze) {
    gaze = g;
    render();
  }
  clearTimeout(timers.gaze);
  timers.gaze = setTimeout(() => { gaze = 'center'; render(); }, 6000);
}

function onKey() {
  lastInput = Date.now();
  if (mood === 'sleep') updateMood();
}

export function boop() {
  if (!el || el.hidden) return;
  lastInput = Date.now();
  if (mood === 'sleep') {
    nightWakeUntil = Date.now() + 15000;
    updateMood();
    return;
  }
  play('squish', 380);
  react('happy', 1100);
  pulseGlyph();
  const h = new Date().getHours();
  say(Math.random() < 0.2 ? (h < 11 ? pick(SAY.morning) : h >= 22 ? pick(SAY.night) : pick(SAY.boop)) : pick(SAY.boop));
}

/** Reactions to things happening on the page (to-dos, focus, the secret). */
function onEvent(e) {
  if (!el || el.hidden) return;
  const type = e.detail?.type;
  lastInput = Date.now();
  if (mood === 'sleep' && type !== 'focus') nightWakeUntil = Date.now() + 15000;
  updateMood();
  if (type === 'cheer') {
    play('hop', 650);
    react('happy', 1400);
    say(pick(SAY.cheer));
  } else if (type === 'party' || type === 'dance') {
    play('dance', 2100);
    react('happy', 2200);
    say(pick(type === 'party' ? SAY.party : SAY.dance), 2200);
  } else if (type === 'focus-done') {
    play('hop', 650);
    react('happy', 1600);
    say(pick(SAY.focusDone), 2000);
  } else if (type === 'break-done') {
    react('surprised', 800);
    say(pick(SAY.breakDone), 1800);
  }
}

function applyVisibility() {
  const on = store.get('pet') !== false;
  el.hidden = !on;
}

export function togglePet() {
  store.set('pet', store.get('pet') === false);
}

export function mountPet() {
  const host = $('#search');
  if (!host || document.getElementById('pip')) return;
  el = document.createElement('button');
  el.type = 'button';
  el.id = 'pip';
  el.className = 'pip';
  el.title = 'Pip';
  el.setAttribute('aria-label', 'Pip, your dot pet. Press to boop.');
  el.innerHTML = '<span class="pip-body"></span><span class="pip-say" aria-live="polite"></span><span class="pip-z" aria-hidden="true"><i>z</i><i>z</i></span>';
  host.appendChild(el);
  body = $('.pip-body', el);
  bubble = $('.pip-say', el);

  el.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    boop();
  });
  el.addEventListener('pointerenter', () => { hovering = true; render(); });
  el.addEventListener('pointerleave', () => { hovering = false; render(); });

  const q = $('#q');
  q?.addEventListener('input', () => {
    typing = true;
    render();
    clearTimeout(timers.typing);
    timers.typing = setTimeout(() => { typing = false; render(); }, 1200);
  });
  q?.addEventListener('focus', () => { gaze = 'down'; render(); });

  document.addEventListener('pointermove', onPointer, { passive: true });
  document.addEventListener('keydown', onKey);
  document.addEventListener('ht:pet', onEvent);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    updateMood();
    render();
  });
  store.on('focus', updateMood);
  store.on('pet', applyVisibility);

  // check the clock / idle state once a minute
  setInterval(() => { if (!document.hidden) updateMood(); }, 60000);

  applyVisibility();
  mood = computeMood();
  render();
  scheduleBlink();

  // a small hello on the first new tab of the day
  try {
    const today = new Date().toDateString();
    if (localStorage.getItem('ht-pip-day') !== today && mood !== 'sleep') {
      localStorage.setItem('ht-pip-day', today);
      setTimeout(() => {
        play('hop', 650);
        react('happy', 1200);
        say(new Date().getHours() < 12 ? pick(SAY.morning) : 'hi.');
      }, 900);
    }
  } catch (e) {}
}
