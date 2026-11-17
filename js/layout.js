// Drag to rearrange the widgets. Pointer drag from a card's handle or the empty
// part of its header; neighbours slide out of the way (FLIP); the card springs
// into place on drop. Keyboard: focus the handle and use the arrow keys.
import * as store from './store.js';
import { $, $$, toast, reducedMotion } from './ui.js';

const DEFAULT = ['focus', 'todo', 'weather', 'quote', 'note'];
const NAMES = { focus: 'Focus', todo: 'To-do', weather: 'Weather', quote: 'Quote', note: 'Note' };
const THRESHOLD = 6;
const SPRING = 'cubic-bezier(.3, 1.25, .5, 1)';

let grid;
let drag = null;

const cards = () => $$(':scope > .card', grid);
const visibleCards = () => cards().filter((c) => !c.hidden);

function normalised(order) {
  const valid = (order || []).filter((id, i, a) => DEFAULT.includes(id) && a.indexOf(id) === i);
  return [...valid, ...DEFAULT.filter((id) => !valid.includes(id))];
}

function applyOrder() {
  if (drag) return;
  const order = normalised(store.get('layout'));
  const current = cards().map((c) => c.dataset.widget);
  if (current.join() === order.join()) return;
  flip(() => order.forEach((id) => {
    const el = $(`:scope > [data-widget="${id}"]`, grid);
    if (el) grid.append(el);
  }));
}

function saveOrder() {
  store.set('layout', cards().map((c) => c.dataset.widget));
}

/** Animate siblings from their old to new positions around a DOM change. */
function flip(mutate, skip) {
  const els = [...grid.children].filter((el) => el !== skip && !el.hidden);
  const before = new Map(els.map((el) => [el, el.getBoundingClientRect()]));
  mutate();
  if (reducedMotion()) return;
  for (const el of els) {
    const b = before.get(el);
    const a = el.getBoundingClientRect();
    const dx = b.left - a.left;
    const dy = b.top - a.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
    el.getAnimations().forEach((an) => an.id === 'flip' && an.cancel());
    const an = el.animate(
      [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
      { duration: 380, easing: SPRING }
    );
    an.id = 'flip';
  }
}

function addHandles() {
  for (const card of cards()) {
    if ($(':scope > .card-grip', card)) continue;
    const name = NAMES[card.dataset.widget] || 'widget';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'card-grip';
    b.title = 'Drag to move';
    b.setAttribute('aria-label', `Move ${name} widget. Use arrow keys.`);
    card.append(b);
  }
}

const INTERACTIVE = 'button:not(.card-grip), input, textarea, select, a, label, [contenteditable="true"], .todo-list, .ring, .wx-hours';

function onPointerDown(e) {
  if (e.button !== 0 || drag) return;
  const card = e.target.closest('.grid > .card');
  if (!card) return;
  const onGrip = !!e.target.closest('.card-grip');
  const onHead = !!e.target.closest('.card-h') && !e.target.closest(INTERACTIVE);
  if (!onGrip && !onHead) return;
  drag = { card, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, started: false, onGrip };
  addEventListener('pointermove', onPointerMove);
  addEventListener('pointerup', onPointerUp);
  addEventListener('pointercancel', onPointerCancel);
  if (onGrip) e.preventDefault();
}

function begin() {
  const { card } = drag;
  const r = card.getBoundingClientRect();
  const ph = document.createElement('div');
  ph.className = 'card-ph';
  ph.style.height = r.height + 'px';
  ph.setAttribute('aria-hidden', 'true');
  card.getAnimations().forEach((a) => a.cancel());
  grid.insertBefore(ph, card);
  Object.assign(card.style, {
    position: 'fixed',
    left: r.left + 'px',
    top: r.top + 'px',
    width: r.width + 'px',
    height: r.height + 'px',
    zIndex: 40,
    margin: 0,
  });
  card.classList.add('lifting');
  document.body.classList.add('is-dragging');
  drag.rect = r;
  drag.ph = ph;
  drag.startIndex = cards().indexOf(card);
  drag.started = true;
  drag.lastTilt = 0;
  autoScroll();
}

function position() {
  const { card, x, y, x0, y0 } = drag;
  const dx = x - x0;
  const dy = y - y0;
  // a gentle tilt that follows horizontal motion, like picking up a card
  const vx = x - (drag.px ?? x);
  drag.px = x;
  drag.lastTilt = drag.lastTilt * 0.85 + Math.max(-4, Math.min(4, vx * 0.4)) * 0.15;
  card.style.transform = `translate(${dx}px, ${dy}px) scale(1.035) rotate(${drag.lastTilt.toFixed(2)}deg)`;
}

function findSlot() {
  const { ph, x, y } = drag;
  const g = grid.getBoundingClientRect();
  const px = x - g.left;
  const py = y - g.top;
  const items = [...grid.children].filter((el) => el !== drag.card && !el.hidden);
  // layout boxes (offset*) ignore running transforms, so the target never jitters
  let best = null;
  let bestD = Infinity;
  for (const el of items) {
    const cx = el.offsetLeft + el.offsetWidth / 2;
    const cy = el.offsetTop + el.offsetHeight / 2;
    const inside = px >= el.offsetLeft && px <= el.offsetLeft + el.offsetWidth && py >= el.offsetTop && py <= el.offsetTop + el.offsetHeight;
    const d = inside ? -1 : Math.hypot(px - cx, py - cy);
    if (d < bestD) { bestD = d; best = el; }
  }
  if (!best || best === ph) return;
  // one column (narrow window): decide by height; otherwise by width
  const stacked = best.offsetWidth > grid.clientWidth * 0.8;
  const after = stacked ? py > best.offsetTop + best.offsetHeight / 2 : px > best.offsetLeft + best.offsetWidth / 2;
  const nextOf = (el) => {
    let n = el.nextElementSibling;
    while (n && (n === drag.card || n.hidden)) n = n.nextElementSibling;
    return n;
  };
  const ref = after ? nextOf(best) : best;
  if (ref === ph || nextOf(ph) === ref) return;
  flip(() => grid.insertBefore(ph, ref), drag.card);
}

function onPointerMove(e) {
  if (!drag || e.pointerId !== drag.id) return;
  drag.x = e.clientX;
  drag.y = e.clientY;
  if (!drag.started) {
    if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) < THRESHOLD) return;
    begin();
  }
  e.preventDefault();
  position();
  findSlot();
}

function autoScroll() {
  if (!drag || !drag.started) return;
  const edge = 70;
  const { y } = drag;
  let v = 0;
  if (y < edge) v = -Math.ceil((edge - y) / 6);
  else if (y > innerHeight - edge) v = Math.ceil((y - (innerHeight - edge)) / 6);
  if (v) {
    scrollBy(0, v);
    drag.y0 -= v;
    position();
    findSlot();
  }
  requestAnimationFrame(autoScroll);
}

function cleanupListeners() {
  removeEventListener('pointermove', onPointerMove);
  removeEventListener('pointerup', onPointerUp);
  removeEventListener('pointercancel', onPointerCancel);
}

function settle(cancelled = false) {
  const { card, ph, rect, startIndex } = drag;
  if (cancelled) {
    const others = cards().filter((c) => c !== card);
    const ref = others[startIndex] || null;
    flip(() => grid.insertBefore(ph, ref), card);
  }
  const target = ph.getBoundingClientRect();
  const from = card.style.transform;
  const to = `translate(${target.left - rect.left}px, ${target.top - rect.top}px) scale(1) rotate(0deg)`;
  const finish = () => {
    card.removeAttribute('style');
    card.classList.remove('lifting');
    ph.replaceWith(card);
    document.body.classList.remove('is-dragging');
    const moved = cards().indexOf(card) !== startIndex;
    drag = null;
    if (moved) saveOrder();
  };
  if (reducedMotion()) return finish();
  card.classList.add('settling');
  const an = card.animate([{ transform: from }, { transform: to }], { duration: 420, easing: SPRING, fill: 'forwards' });
  an.onfinish = () => {
    card.classList.remove('settling');
    an.cancel();
    finish();
  };
}

function onPointerUp(e) {
  if (!drag || e.pointerId !== drag.id) return;
  cleanupListeners();
  if (!drag.started) { drag = null; return; }
  settle(false);
}

function onPointerCancel() {
  if (!drag) return;
  cleanupListeners();
  if (drag.started) settle(true);
  else drag = null;
}

function onKey(e) {
  if (e.key === 'Escape' && drag?.started) {
    e.preventDefault();
    cleanupListeners();
    settle(true);
    return;
  }
  const grip = e.target.closest?.('.card-grip');
  if (!grip) return;
  const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
  if (!d) return;
  e.preventDefault();
  const card = grip.parentElement;
  const vis = visibleCards();
  const i = vis.indexOf(card);
  const j = i + d;
  if (j < 0 || j >= vis.length) return;
  const other = vis[j];
  flip(() => (d < 0 ? grid.insertBefore(card, other) : grid.insertBefore(card, other.nextElementSibling)));
  saveOrder();
  grip.focus();
}

export function resetLayout() {
  store.set('layout', [...DEFAULT]);
  toast('Widget order reset');
}

export function initLayout() {
  grid = $('#grid');
  addHandles();
  applyOrder();
  store.on('layout', applyOrder);
  grid.addEventListener('pointerdown', onPointerDown);
  document.addEventListener('keydown', onKey, true);
  // a click right after a drag should not trigger buttons underneath
  grid.addEventListener('click', (e) => {
    if (document.body.classList.contains('is-dragging')) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  $('#set-layout-reset')?.addEventListener('click', resetLayout);
}
