// Global keyboard shortcuts and the secret code.
import * as theme from './theme.js';
import { $, toast, pulseGlyph, lightDismiss, petEvent } from './ui.js';
import { openPalette } from './palette.js';
import { openSettings } from './settings.js';
import { openLink } from './widgets/links.js';
import { toggleFocus } from './widgets/focus.js';
import { focusTodoInput } from './widgets/todo.js';
import { focusNote } from './widgets/note.js';

const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
let konamiAt = 0;
let keysDlg;

export function openShortcuts() {
  if (!keysDlg.open) keysDlg.showModal();
}

function secret() {
  const bd = $('.backdrop');
  bd.classList.remove('rippling');
  void bd.offsetWidth;
  bd.classList.add('rippling');
  setTimeout(() => bd.classList.remove('rippling'), 2600);
  pulseGlyph('strong');
  document.body.classList.add('tilt');
  setTimeout(() => document.body.classList.remove('tilt'), 900);
  toast('↑↑↓↓←→←→BA. You found the secret. Nice.');
  petEvent('dance');
}

const isTyping = (el) => !!el?.closest?.('input, textarea, select, [contenteditable="true"]');

export function initKeys() {
  keysDlg = $('#keys-dialog');
  lightDismiss(keysDlg);
  keysDlg.querySelector('[data-close]').addEventListener('click', () => keysDlg.close());
  $('#btn-keys').addEventListener('click', openShortcuts);
  $('#btn-theme').addEventListener('click', theme.toggleTheme);

  document.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();

    if ((e.metaKey || e.ctrlKey) && !e.altKey && k === 'k') {
      e.preventDefault();
      openPalette();
      return;
    }

    if (isTyping(e.target)) return;

    // secret code (only while not typing)
    konamiAt = k === KONAMI[konamiAt] ? konamiAt + 1 : k === KONAMI[0] ? 1 : 0;
    if (konamiAt === KONAMI.length) {
      konamiAt = 0;
      secret();
      return;
    }

    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.querySelector('dialog[open]')) return;

    if (/^[1-9]$/.test(e.key) || (e.shiftKey && /^Digit[1-9]$/.test(e.code))) {
      e.preventDefault();
      const n = /^[1-9]$/.test(e.key) ? +e.key : +e.code.slice(5);
      openLink(n - 1, e.shiftKey);
      return;
    }

    switch (e.key) {
      case '/':
        e.preventDefault();
        $('#q').focus();
        break;
      case 't':
      case 'T':
        theme.toggleTheme();
        break;
      case 'd':
      case 'D': {
        const m = theme.cycleMode();
        toast(m === 'system' ? 'Following system appearance' : m === 'light' ? 'Light mode' : 'Dark mode');
        break;
      }
      case 'f':
      case 'F':
        toggleFocus();
        break;
      case 'a':
      case 'A':
        e.preventDefault();
        focusTodoInput();
        break;
      case 'n':
      case 'N':
        e.preventDefault();
        focusNote();
        break;
      case ',':
        e.preventDefault();
        openSettings();
        break;
      case '?':
        e.preventDefault();
        openShortcuts();
        break;
    }
  });
}
