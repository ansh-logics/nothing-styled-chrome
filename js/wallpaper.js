// Wallpapers for the Apple-inspired theme: original abstract "silk ribbon"
// designs drawn as SVG (each with light and dark palettes), or your own photo.
import * as store from './store.js';
import { resolvedMode } from './theme.js';
import { $, esc, toast } from './ui.js';

export const WALLS = {
  bloom: {
    name: 'Bloom',
    light: { bg: ['#ffe2d1', '#dcd5ff'], w: ['#ff8a7a', '#ff5fa2', '#b07cff', '#6aa8ff', '#ffc37a', '#ff8a7a'], hi: '#ffffff' },
    dark: { bg: ['#0b0718', '#140a26'], w: ['#ff4d6d', '#c2188f', '#6a2bd9', '#2457e6', '#ff8a3d', '#ff4d6d'], hi: '#ffb3d1' },
  },
  lagoon: {
    name: 'Lagoon',
    light: { bg: ['#d6f6f0', '#d4e4ff'], w: ['#2ed3b7', '#1fb6e8', '#4f7dff', '#8fe3c9', '#7d7bff', '#2ed3b7'], hi: '#ffffff' },
    dark: { bg: ['#02121a', '#050c22'], w: ['#0aa58f', '#0b84c9', '#2346d6', '#0c5c63', '#4b3bd1', '#0aa58f'], hi: '#7ff0dc' },
  },
  dune: {
    name: 'Dune',
    light: { bg: ['#fde8d4', '#f9d4cd'], w: ['#ff9b54', '#ff5e62', '#ffc75f', '#ff8fa3', '#c48cff', '#ff9b54'], hi: '#fff6e8' },
    dark: { bg: ['#160905', '#1a0610'], w: ['#d9480f', '#c9184a', '#c77d10', '#8f1d4a', '#7b2cbf', '#d9480f'], hi: '#ffc38a' },
  },
  meadow: {
    name: 'Meadow',
    light: { bg: ['#e6f8dc', '#dbeff8'], w: ['#7ed957', '#2fbf71', '#38bdf8', '#c6f06b', '#34d3a5', '#7ed957'], hi: '#ffffff' },
    dark: { bg: ['#04110a', '#031317'], w: ['#2f9e44', '#0f7a54', '#0d6fa8', '#5c8a14', '#0f8f72', '#2f9e44'], hi: '#9ff2b5' },
  },
  graphite: {
    name: 'Graphite',
    light: { bg: ['#eef0f4', '#dde0e7'], w: ['#c9cdd6', '#b1b6c2', '#e6e8ed', '#9fa5b3', '#d4d7de', '#c9cdd6'], hi: '#ffffff' },
    dark: { bg: ['#08080a', '#111116'], w: ['#2b2d35', '#3d404a', '#1d1e24', '#50535e', '#26272e', '#2b2d35'], hi: '#8a8f9c' },
  },
};

// Ribbons: closed shapes between two flowing curves, layered and blurred.
const RIBBONS = [
  'M-200 -200 L1800 -200 L1800 170 C1400 320 1000 120 700 230 S150 350 -200 210 Z',
  'M-200 370 C250 200 600 270 900 390 S1500 530 1800 330 L1800 540 C1450 690 1150 570 880 530 S250 430 -200 580 Z',
  'M-200 580 C150 400 450 400 800 540 S1400 720 1800 540 L1800 780 C1400 920 1150 780 800 720 S150 640 -200 800 Z',
  'M-200 790 C300 660 700 850 1000 780 S1500 640 1800 720 L1800 1200 L-200 1200 Z',
  'M-200 120 C300 420 900 -40 1300 250 S1700 500 1900 300 L1900 380 C1650 600 1300 360 1100 420 S300 520 -200 260 Z',
];
const SHEEN = 'M-200 480 C300 340 600 410 950 470 S1500 570 1800 440 L1800 492 C1500 630 1200 530 950 520 S300 412 -200 540 Z';

let uid = 0;

export function wallSVG(key, mode, { blur = 46, cls = '' } = {}) {
  const p = (WALLS[key] || WALLS.bloom)[mode === 'dark' ? 'dark' : 'light'];
  const id = 'wp' + ++uid;
  const dark = mode === 'dark';
  const grads = RIBBONS.map(
    (_, i) => `<linearGradient id="${id}g${i}" x1="0" y1="0" x2="1" y2="${i % 2 ? 1 : 0.4}">
      <stop offset="0" stop-color="${p.w[i]}"/><stop offset="1" stop-color="${p.w[i + 1]}"/></linearGradient>`
  ).join('');
  const ribbons = RIBBONS.map((d, i) => `<path d="${d}" fill="url(#${id}g${i})" opacity="${(i === 4 ? 0.75 : 0.92) * (dark ? 0.72 : 1)}"/>`).join('');
  return `<svg class="${cls}" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="${id}bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${p.bg[0]}"/><stop offset="1" stop-color="${p.bg[1]}"/>
      </linearGradient>
      ${grads}
      <radialGradient id="${id}glow" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="${p.hi}" stop-opacity=".55"/><stop offset="1" stop-color="${p.hi}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${id}vig" cx=".5" cy=".42" r=".75">
        <stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/>
      </radialGradient>
      <filter id="${id}b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${blur}"/></filter>
      <filter id="${id}s" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="${Math.max(3, blur / 4)}"/></filter>
    </defs>
    <rect width="1600" height="1000" fill="url(#${id}bg)"/>
    <g filter="url(#${id}b)">${ribbons}</g>
    <path d="${SHEEN}" fill="${p.hi}" opacity="${mode === 'dark' ? 0.35 : 0.6}" filter="url(#${id}s)"/>
    <ellipse cx="1180" cy="300" rx="420" ry="300" fill="url(#${id}glow)" opacity="${dark ? 0.6 : 1}"/>
    ${dark ? `<rect width="1600" height="1000" fill="url(#${id}vig)"/>` : ''}
  </svg>`;
}

let wall;
let current = '';

function apply() {
  const html = document.documentElement;
  const key = store.get('wallpaper');
  const img = store.get('wallpaperImage');
  const photo = key === 'custom' && !!img;
  html.classList.toggle('has-photo', photo);
  html.classList.toggle('wall-motion', !!store.get('wallMotion'));
  if (store.get('theme') !== 'apple') {
    // nothing to draw in the other theme; free the layer
    if (current) { wall.innerHTML = ''; current = ''; }
    return;
  }
  const mode = resolvedMode();
  const sig = photo ? `photo:${img.length}:${img.slice(-32)}` : `${WALLS[key] ? key : 'bloom'}:${mode}`;
  if (sig === current) return;
  current = sig;
  if (photo) {
    wall.innerHTML = '<div class="wall-img"></div>';
    wall.firstElementChild.style.backgroundImage = `url("${img}")`;
  } else {
    wall.innerHTML = wallSVG(key, mode);
  }
}

/** Downscale a picked image so it fits comfortably in extension storage. */
async function processPhoto(file) {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file');
  const bmp = await createImageBitmap(file);
  const max = 2560;
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d').drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  for (const q of [0.86, 0.75, 0.62]) {
    const url = canvas.toDataURL('image/jpeg', q);
    if (url.length < 4.5e6) return url;
  }
  throw new Error('That image is too large');
}

export function renderSwatches() {
  const box = $('#set-walls');
  if (!box) return;
  const mode = resolvedMode();
  const sel = store.get('wallpaper');
  const img = store.get('wallpaperImage');
  const items = Object.entries(WALLS).map(
    ([key, w]) => `<label class="wall-sw">
      <input type="radio" name="wallpaper" value="${key}" ${sel === key ? 'checked' : ''}>
      <span class="wall-prev">${wallSVG(key, mode, { blur: 9 })}</span>
      <span class="wall-name">${esc(w.name)}</span>
    </label>`
  );
  if (img) {
    items.push(`<label class="wall-sw">
      <input type="radio" name="wallpaper" value="custom" ${sel === 'custom' ? 'checked' : ''}>
      <span class="wall-prev photo"></span>
      <span class="wall-name">Your photo</span>
    </label>`);
  }
  box.innerHTML = items.join('');
  const ph = box.querySelector('.wall-prev.photo');
  if (ph) ph.style.backgroundImage = `url("${img}")`;
  $('#set-photo-remove').hidden = !img;
}

export function initWallpaper() {
  wall = $('.backdrop .wall');
  apply();
  document.addEventListener('themechange', () => { apply(); renderSwatches(); });
  store.on('theme', apply);
  store.on('wallpaper', () => { apply(); renderSwatches(); });
  store.on('wallpaperImage', () => { apply(); renderSwatches(); });
  store.on('wallMotion', apply);

  // settings controls
  renderSwatches();
  const box = $('#set-walls');
  box.addEventListener('change', (e) => {
    if (e.target.name === 'wallpaper') store.set('wallpaper', e.target.value);
  });
  const motion = $('#set-wallmotion');
  motion.checked = !!store.get('wallMotion');
  motion.addEventListener('change', () => store.set('wallMotion', motion.checked));
  store.on('wallMotion', (v) => (motion.checked = !!v));

  $('#set-photo-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      toast('Preparing your photo…');
      const url = await processPhoto(file);
      store.set('wallpaperImage', url, { delay: 0 });
      store.set('wallpaper', 'custom');
      toast('Wallpaper updated');
    } catch (err) {
      toast(err.message || 'Could not use that image');
    }
  });
  $('#set-photo-remove').addEventListener('click', () => {
    store.set('wallpaperImage', '', { delay: 0 });
    if (store.get('wallpaper') === 'custom') store.set('wallpaper', 'bloom');
  });
}
