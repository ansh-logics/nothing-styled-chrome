import * as store from '../store.js';
import { $, $$, pad, icon, toast, pulseGlyph, petEvent } from '../ui.js';
import { dotSVG, ringDots } from '../lib/dotmatrix.js';

const RING = 60;
let audio;

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

function state() {
  const f = { ...store.get('focus') };
  if (f.day !== today()) {
    f.day = today();
    f.sessions = 0;
  }
  return f;
}

const duration = (phase) =>
  Math.max(1, +(phase === 'focus' ? store.get('focusMin') : store.get('breakMin')) || 1) * 60000;

const left = (f) => (f.running ? Math.max(0, f.endsAt - Date.now()) : f.remaining || duration(f.phase));

const fmt = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
};

function unlockAudio() {
  try {
    audio = audio || new AudioContext();
    if (audio.state === 'suspended') audio.resume();
  } catch (e) {}
}

function chime() {
  if (!store.get('sound')) return;
  try {
    audio = audio || new AudioContext();
    const t0 = audio.currentTime + 0.02;
    [[880, 0], [1318.5, 0.16], [1760, 0.32]].forEach(([freq, at]) => {
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, t0 + at);
      g.gain.linearRampToValueAtTime(0.16, t0 + at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.9);
      o.connect(g).connect(audio.destination);
      o.start(t0 + at);
      o.stop(t0 + at + 1);
    });
  } catch (e) {}
}

export const isRunning = () => !!store.get('focus').running;

/** Where the timer is, for the light strip. */
export function focusProgress() {
  const f = state();
  const ms = left(f);
  return {
    phase: f.phase,
    running: !!f.running,
    paused: !f.running && !!f.remaining,
    ms,
    progress: Math.min(1, Math.max(0, 1 - ms / duration(f.phase))),
  };
}

export function toggleFocus() {
  unlockAudio();
  const f = state();
  if (f.running) {
    f.remaining = left(f);
    f.running = false;
  } else {
    f.endsAt = Date.now() + left(f);
    f.running = true;
    f.remaining = 0;
  }
  store.set('focus', f, { delay: 0 });
}

export function resetFocus() {
  const f = state();
  Object.assign(f, { phase: 'focus', running: false, remaining: 0, endsAt: 0 });
  store.set('focus', f, { delay: 0 });
}

function skip() {
  const f = state();
  Object.assign(f, { phase: f.phase === 'focus' ? 'break' : 'focus', running: false, remaining: 0, endsAt: 0 });
  store.set('focus', f, { delay: 0 });
}

function complete() {
  const f = state();
  if (!f.running || f.endsAt > Date.now()) return;
  const wasFocus = f.phase === 'focus';
  if (wasFocus) f.sessions += 1;
  Object.assign(f, { phase: wasFocus ? 'break' : 'focus', running: false, remaining: 0, endsAt: 0 });
  store.set('focus', f, { delay: 0 });
  chime();
  pulseGlyph('strong');
  $('#w-focus').classList.add('celebrate');
  setTimeout(() => $('#w-focus').classList.remove('celebrate'), 1600);
  toast(wasFocus ? 'Focus session done. Take a breather.' : 'Break is over. Back to it.');
  petEvent(wasFocus ? 'focus-done' : 'break-done');
}

export function mountFocus() {
  const card = $('#w-focus');
  card.innerHTML = `
    <header class="card-h">
      <h2 class="card-title" id="t-focus">Focus</h2>
      <span class="pill" id="f-phase" hidden></span>
    </header>
    <div class="focus-body">
      <div class="ring" id="f-ring">
        <svg class="ring-arc only-apple" viewBox="0 0 120 120" aria-hidden="true">
          <circle class="track" cx="60" cy="60" r="52"/>
          <circle class="bar" cx="60" cy="60" r="52" pathLength="100"/>
        </svg>
        <svg class="ring-dots only-nothing" viewBox="0 0 120 120" aria-hidden="true">${ringDots(RING)}</svg>
        <div class="ring-time">
          <span class="ft-dots only-nothing" aria-hidden="true"></span>
          <span class="ft-text only-apple" aria-hidden="true"></span>
          <span class="sr-only" id="f-sr"></span>
          <small id="f-sub">ready</small>
        </div>
      </div>
      <div class="focus-ctrl">
        <button type="button" class="icon-btn" id="f-reset" aria-label="Reset timer" title="Reset">${icon('reset')}</button>
        <button type="button" class="btn primary round" id="f-toggle" aria-label="Start" title="Start / pause (F)"></button>
        <button type="button" class="icon-btn" id="f-skip" aria-label="Skip to next phase" title="Skip">${icon('skip')}</button>
      </div>
    </div>
    <footer class="card-f"><span class="sessions" id="f-sessions"></span></footer>`;

  const ringDotsEls = $$('.ring-dots circle', card);
  const bar = $('.ring-arc .bar', card);
  const ftDots = $('.ft-dots', card);
  const ftText = $('.ft-text', card);
  const sr = $('#f-sr');
  const sub = $('#f-sub');
  const phase = $('#f-phase');
  const toggle = $('#f-toggle');
  const sessions = $('#f-sessions');
  let lastTime = '';
  let lastIcon = '';

  function render() {
    const f = state();
    const ms = left(f);
    if (f.running && ms <= 0) return complete();
    const total = duration(f.phase);
    const progress = Math.min(1, Math.max(0, 1 - ms / total));
    const time = fmt(ms);

    if (time !== lastTime) {
      lastTime = time;
      ftDots.innerHTML = dotSVG(time, { r: 3.8 });
      ftText.textContent = time;
      sr.textContent = `${Math.ceil(ms / 60000)} minutes left`;
      document.title = f.running ? `${time} · ${f.phase === 'focus' ? 'Focus' : 'Break'}` : 'New Tab';
    }
    bar.style.strokeDashoffset = String(100 - progress * 100);
    const lit = Math.round(progress * RING);
    ringDotsEls.forEach((c, i) => {
      c.classList.toggle('on', i < lit);
      c.classList.toggle('head', f.running && i === lit);
    });

    card.dataset.phase = f.phase;
    card.classList.toggle('running', f.running);
    phase.textContent = f.phase === 'break' ? 'Break' : f.running ? 'In session' : f.remaining ? 'Paused' : '';
    phase.hidden = !phase.textContent;
    sub.textContent = f.running ? (f.phase === 'focus' ? 'stay with it' : 'breathe') : f.remaining ? 'paused' : 'ready';

    const ic = f.running ? 'pause' : 'play';
    if (ic !== lastIcon) {
      lastIcon = ic;
      toggle.innerHTML = icon(ic);
      toggle.setAttribute('aria-label', f.running ? 'Pause' : 'Start');
    }

    const n = f.sessions;
    const shown = Math.min(n, 8);
    sessions.innerHTML =
      `<span class="sess-dots" aria-hidden="true">${'<i class="on"></i>'.repeat(shown)}${'<i></i>'.repeat(Math.max(0, 4 - shown))}</span>` +
      `<span>${n === 0 ? 'No sessions yet today' : n === 1 ? '1 session today' : `${n} sessions today`}</span>`;
  }

  toggle.addEventListener('click', toggleFocus);
  $('#f-reset').addEventListener('click', resetFocus);
  $('#f-skip').addEventListener('click', skip);

  render();
  setInterval(render, 250);
  store.on('focus', render);
  store.on('focusMin', render);
  store.on('breakMin', render);
}
