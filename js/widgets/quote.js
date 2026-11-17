import * as store from '../store.js';
import { $, esc, icon, toast } from '../ui.js';
import { QUOTES } from '../data/quotes.js';

function dayOfYear(d = new Date()) {
  return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
}

function current() {
  const shift = +store.get('quoteShift') || 0;
  const len = QUOTES.length;
  const i = (((dayOfYear() * 7 + new Date().getFullYear() + shift) % len) + len) % len;
  return QUOTES[i];
}

export function nextQuote() {
  store.set('quoteShift', (+store.get('quoteShift') || 0) + 1);
}

export function mountQuote() {
  const card = $('#w-quote');
  card.innerHTML = `
    <header class="card-h">
      <h2 class="card-title" id="t-quote">Today’s line</h2>
      <div class="card-acts">
        <button type="button" class="icon-btn sm" id="q-copy" aria-label="Copy quote" title="Copy">${icon('copy')}</button>
        <button type="button" class="icon-btn sm" id="q-next" aria-label="Another quote" title="Another one">${icon('next')}</button>
      </div>
    </header>
    <figure class="quote">
      <blockquote id="q-text"></blockquote>
      <figcaption id="q-by"></figcaption>
    </figure>`;

  const fig = $('.quote', card);
  function render(animate) {
    const [text, by] = current();
    const apply = () => {
      $('#q-text').innerHTML = `<span class="qm" aria-hidden="true">“</span>${esc(text)}`;
      $('#q-by').textContent = by;
    };
    if (!animate) return apply();
    fig.classList.add('swap');
    setTimeout(() => {
      apply();
      fig.classList.remove('swap');
    }, 180);
  }
  render(false);
  store.on('quoteShift', () => render(true));

  $('#q-next').addEventListener('click', nextQuote);
  $('#q-copy').addEventListener('click', async () => {
    const [text, by] = current();
    try {
      await navigator.clipboard.writeText(`“${text}” — ${by}`);
      toast('Copied');
    } catch (e) {
      toast('Could not copy');
    }
  });
}
