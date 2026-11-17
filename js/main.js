import * as store from './store.js';
import * as theme from './theme.js';
import { $$, hydrateIcons } from './ui.js';
import { mountClock } from './widgets/clock.js';
import { mountSearch } from './widgets/search.js';
import { mountLinks } from './widgets/links.js';
import { mountFocus } from './widgets/focus.js';
import { mountTodo } from './widgets/todo.js';
import { mountWeather } from './widgets/weather.js';
import { mountQuote } from './widgets/quote.js';
import { mountNote } from './widgets/note.js';
import { mountPet } from './widgets/pet.js';
import { mountGlyphs } from './widgets/glyphs.js';
import { initSettings, openSettings } from './settings.js';
import { initPalette } from './palette.js';
import { initKeys } from './keys.js';
import { initWallpaper } from './wallpaper.js';
import { initLayout } from './layout.js';
import { ensure as ensureEverywhere } from '../everywhere/control.js';

function applyVisibility() {
  const w = store.get('widgets');
  for (const el of $$('[data-widget]')) el.hidden = w[el.dataset.widget] === false;
}

function safely(name, fn) {
  try { fn(); } catch (e) { console.error(`[home-tab] ${name} failed to start`, e); }
}

async function start() {
  await store.init();
  theme.init();
  safely('wallpaper', initWallpaper);
  hydrateIcons();

  safely('clock', mountClock);
  safely('search', mountSearch);
  safely('links', mountLinks);
  safely('focus', mountFocus);
  safely('todo', mountTodo);
  safely('weather', () => mountWeather(openSettings));
  safely('quote', mountQuote);
  safely('note', mountNote);
  safely('pet', mountPet);
  safely('glyphs', mountGlyphs);
  safely('settings', initSettings);
  safely('palette', initPalette);
  safely('keys', initKeys);
  safely('layout', initLayout);
  ensureEverywhere();

  $$('.grid > .card').forEach((el, i) => el.style.setProperty('--i', i));
  applyVisibility();
  store.on('widgets', applyVisibility);

  requestAnimationFrame(() => document.documentElement.classList.add('ready'));
  // entrance animations run once; after that, moving or re-rendering
  // elements must not replay them
  setTimeout(() => document.documentElement.classList.add('settled'), 1600);
}

start();
