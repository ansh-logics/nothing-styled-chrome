# Home Tab

A calm, playful new-tab home screen for **Chrome** and **Brave** (Manifest V3), with two original themes:

- **Nothing-inspired**: monochrome, dot-matrix numerals, hairline cards, a single red light and a little light strip that pulses when something finishes.
- **Apple-inspired**: liquid-glass panels with a lit rim over an original abstract wallpaper, a lock-screen style clock, Spotlight-style search, app-icon tiles and springy motion.

Both themes come in light and dark, and follow your system by default. These are original designs inspired by those looks. There are no logos, and no proprietary fonts are bundled (the Apple-inspired theme uses your OS's system font; the Nothing-inspired theme uses Space Mono / Space Grotesk only if you already have them installed, and otherwise falls back to system monospace).

## Install (unpacked)

1. Open **chrome://extensions** (or **brave://extensions** in Brave).
2. Turn on **Developer mode** (top-right toggle).
3. Click **Load unpacked** and choose this folder (`~/Developer/home-tab`).
4. Open a new tab. If the browser asks whether to keep the extension's new-tab page, choose **Keep it**.

To update after changing files, press the reload icon on the extension's card in chrome://extensions, then open a new tab.

> **Brave:** custom new-tab pages work the same way. If Brave keeps showing its own dashboard, check *Settings → Appearance → New tab page* and make sure nothing there overrides it, then open a fresh tab.

## What's on the page

| Feature | Details |
| --- | --- |
| Clock + greeting | Dot-matrix or large thin numerals, date, greeting with your name, a day-progress strip. Click the clock to switch 12/24-hour. |
| Search | Google, DuckDuckGo, Brave Search or Bing (click the engine chip to cycle). Typing a web address goes straight there. `!g`, `!d`, `!b`, `!bing` switch engine for a single search. `⌘/Ctrl + Enter` opens results in a new tab. |
| Quick links | Favicon tiles. Hover the row and click **Edit** to add, rename, remove (with undo) and drag to reorder (or use `Alt + ←/→`). Keys `1`–`9` open them. |
| Focus timer | 25/5 by default (change it in Settings). Dotted or smooth ring, session count for the day, remaining time in the tab title, a soft chime when a session ends. Keeps running if you close the tab. |
| To-do | Add, tick off (with a little burst), double-click to edit, drag or `Alt + ↑/↓` to reorder, clear the done ones, undo deletes. |
| Weather | From [Open-Meteo](https://open-meteo.com) (free, no key). Pick a city or use your location, °C/°F, the next five hours. Cached for 30 minutes. |
| Daily quote | A new line each day from a bundled list; skip or copy it. |
| Scratch note | A plain notepad that saves as you type. |
| Wallpapers | Apple-inspired theme only: five original silk-ribbon wallpapers (Bloom, Lagoon, Dune, Meadow, Graphite), each with a light and a dark version, or **your own photo** (resized and stored locally). Optional slow drift. Settings → Wallpaper. |
| Rearrange widgets | Drag any widget by the handle at its top edge, or by the empty part of its header. The others slide out of the way and the order is remembered. Keyboard: Tab to the handle and use the arrow keys. `Esc` cancels a drag. Settings → Widgets → Reset widget order. |
| Command palette | `⌘K` / `Ctrl+K`: jump to links, switch theme or appearance, control the timer, add a to-do, search the web. |
| Secret | There is one. Old-school gamers will find it. |

### Keyboard shortcuts

`/` search · `⌘K`/`Ctrl+K` palette · `1`–`9` links (`Shift` for a new tab) · `T` theme · `D` system/light/dark · `F` focus start/pause · `A` add to-do · `N` note · `,` settings · `?` shortcuts · `Esc` close.

> Chrome puts the cursor in the address bar when a new tab opens, so page shortcuts work once you click the page (or press `/` after clicking).

## Privacy

Everything is stored in your browser with `chrome.storage`: settings in `storage.sync` (they follow your browser profile if sync is on), and to-dos, the note, timer state and the weather cache in `storage.local`. The only network requests go to Open-Meteo for weather and geocoding, and only after you set a place. Use **Settings → Your data** to export, import or reset everything.

Permissions: `storage` (save settings) and `favicon` (show site icons on the quick links via the browser's own favicon cache).

## Project layout

```
manifest.json        MV3 manifest (new-tab override)
newtab.html          the page
css/base.css         layout, controls, dialogs, motion
css/nothing.css      Nothing-inspired tokens + flourishes
css/apple.css        Apple-inspired tokens + flourishes
css/widgets.css      widget styles
js/boot.js           sets the theme before first paint (no flash)
js/main.js           starts everything
js/store.js          chrome.storage wrapper (defaults, cache, change events)
js/theme.js          theme + light/dark switching (View Transitions)
js/keys.js           shortcuts + the secret
js/layout.js         drag to rearrange widgets
js/wallpaper.js      wallpapers (SVG) and your photo
js/palette.js        command palette
js/settings.js       settings drawer
js/widgets/*.js      clock, search, links, focus, todo, weather, quote, note
js/lib/dotmatrix.js  hand-made 5×7 dot-matrix glyphs and icons
scripts/check.mjs    static checks (manifest, CSP safety, imports)
scripts/make-icons.py  regenerates icons/ (standard library only)
```

No build step and no dependencies: edit a file, reload the extension, open a new tab.

```bash
node scripts/check.mjs
```

## Adding a theme later

Each theme only sets CSS custom properties on `[data-theme="name"][data-mode="light|dark"]`, plus a few optional flourishes. Copy `css/apple.css`, rename the selector, add it to `newtab.html`, then add it to the radio group in Settings and to the `theme` check in `js/theme.js` and `js/boot.js`.
