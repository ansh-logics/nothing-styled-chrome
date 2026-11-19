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

## Match the whole browser

### 1. Browser theme (tab strip, toolbar, address bar)

Two companion themes live in `themes/`. Each is its own tiny extension, because Chrome requires themes to be separate.

| Folder | Look |
| --- | --- |
| `themes/nothing-dark` | Black frame with a faint dot grid, near-black toolbar, white text |
| `themes/nothing-light` | Pale grey frame with a faint dot grid, off-white toolbar, black text |

Install one the same way: **Load unpacked** in chrome://extensions or brave://extensions, and pick the theme folder. Only one theme can be active at a time; loading the other replaces it. To go back to the default look: *Settings → Appearance → Theme → Reset to default* (in Brave: *Settings → Appearance*).

Browser themes can only set colours and a background image. No extension can change the browser's own fonts, tab shapes or icons.

### 2. Nothing everywhere (websites)

An opt-in feature of Home Tab that gives regular websites a light Nothing touch:

- red text selection, red focus rings, red form controls and caret
- slim, monochrome scrollbars
- optional: monospace headings, black & white images and video (hover to see colour), or the whole page in black & white
- switch it off for any site from the **Home Tab toolbar button** (pin it from the puzzle-piece menu)
- **YouTube**, on by default once the feature is on, with two switches:
  - **Nothing look**: a full Nothing-style YouTube.
    - **Type:** dot-matrix headings, counts, duration badges and player time; a grotesk sans for titles and comments; mono uppercase labels for metadata, chips, buttons and menus.
    - **Colour:** pure black (or Nothing paper in YouTube's light theme) with one red accent.
    - **Feeds:** hairline thumbnails that lift on hover and an outlined chip bar.
    - **Watch page:** outlined action pills, a white Subscribe pill and a hairline description card.
    - **Comments:** a dot-matrix comment count, hairline-separated threads, and replies hanging off a dotted thread line.
    - **Player and menus:** black, rounded menus and tooltips; a player bezel with a dotted progress track, a white played bar and a red playhead.
  - **Ambience glow**: the video's colours spill softly around the player, updated about ten times a second. It replaces YouTube's own ambient mode while on and turns off in fullscreen.

  It is plain CSS on top of YouTube's own colour and font variables, so it adds no work while you scroll. YouTube changes its page often, so if an update moves things around, a piece of the skin may stop applying until the styles are updated. A small background worker re-registers the styles whenever the extension is reloaded or updated, or the browser starts, and restyles tabs that are already open, so you shouldn't need to reload them.

**The toolbar popup** leads with the site you're on: whether it has the light touch, a full Nothing skin or is off, the switches that only matter there (YouTube's look and glow, LinkedIn's skin and immersive layout, or the skin for Gmail, X and the rest), and one tap to turn it off or back on for that site. Below that, **Appearance** (Auto / Light / Dark) sets Home Tab and every site that follows it, and **All websites** holds the global options, a shortcut to Settings and "Turn off everywhere".

Turn it on in **Settings → Nothing everywhere** or from the toolbar button. Your browser will then ask to let Home Tab "read and change data on all websites". That permission is optional and requested only at this point. The feature only adds styles and toggles classes on the page; it never reads page content. Turning it off unregisters the styles. Browser pages (`chrome://`, the Web Store, the built-in PDF viewer) can't be styled by any extension.

### 3. Nothing site skins

With Nothing everywhere on, these sites get a full Nothing restyle on top of the light touch. Each skin follows the site's own light or dark mode, mapping it onto Nothing paper or Nothing black, and can be switched off on its own in **Settings → Nothing everywhere → Site skins** or from the toolbar button while you're on the site.

| Site | What changes |
| --- | --- |
| **YouTube** | See above: the full Nothing look plus the ambience glow. |
| **Gmail** | Paper or black surfaces, a hairline main card and rows, unread rows bold with a red dot, an outlined active label, a mono Compose pill, a hairline search bar, mono dates and counts. Email bodies keep their own fonts. |
| **LinkedIn** | A full redesign. LinkedIn's own colour tokens are swapped on both of its front ends (the feed, and the older profile, network, jobs, messaging and notification pages, plus the messaging bubble), so every page follows one light or dark theme whatever LinkedIn's own setting is. One card style, sans headings, mono capitals for labels, tabs, pills and buttons, a red dot for the current page and red underlines for active tabs, solid primary pills and hairline secondary ones, dot-matrix stats. **Immersive layout** (on by default, Settings or the toolbar popup): the top bar becomes a floating glass dock that posts scroll under, the logo goes monochrome, and cards rise in as they load. |
| **X** | Mono uppercase nav with a red dot on the current page, a white mono Post pill, the red tab indicator, dot-matrix engagement counts, hairline separators and sidebar cards, red links. |
| **Reddit** | Token remap (black/paper, red upvotes and links), mono names and times, dot-matrix counts, dotted comment thread lines. |
| **GitHub** | Primer token remap, mono uppercase repo tabs with the red underline, dot-matrix counts and repo name, mono timestamps, pill buttons, 16 px boxes, a dotted timeline. |
| **Google Search** | Black/paper results, white titles that turn red on hover, mono URLs, stats and tabs, a hairline search pill. |
| **ChatGPT, Claude.ai** | Black/paper surfaces (your ChatGPT accent becomes Nothing red), Nothing type, mono sidebar labels, a red dot on the open chat. |
| **Wikipedia** | A Nothing reading view: dot-matrix title, mono section headings with a red dot, mono tabs and contents, the infobox as a hairline card. |

**Light and dark everywhere.** With **Websites match light/dark** on (the default), LinkedIn, GitHub, Reddit, ChatGPT, Claude.ai and Wikipedia switch to Home Tab's Appearance: dark, light, or your system setting. Turn it off and each site keeps its own choice again. YouTube, Gmail, X and Google keep their theme on their servers, where an extension can't reach it, so set each of them to **Use device theme** once (YouTube: avatar → Appearance; Gmail: Settings → Theme; X: Settings → Display; Google: Settings → Dark theme → Device default). With Appearance on System, every site then matches.

The YouTube ambience glow now reaches up under a clear top bar, so there's no hard edge above the video; the bar turns to frosted glass once you scroll.

How they stay fast and sturdy: every skin is plain CSS scoped to its site and only active while it's on. Where a site keeps its palette in obfuscated variables (YouTube, Google, ChatGPT), a one-time pass swaps colours by value, so it keeps working when the site renames them. Skins hook onto stable things (test ids, ARIA roles, design tokens) rather than generated class names.

Known gaps:
- Reddit couldn't be previewed while building, so its skin is built from Reddit's public design tokens.
- Gmail's reading pane and compose window weren't opened during testing.
- LinkedIn's and Gmail's dark themes weren't switched on during testing.
- Google's AI Overview panel keeps some grey.

Sites change their markup often, so a skin may lose a detail after a site update until the styles are adjusted.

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
| Re-forming clock | In the Nothing theme the clock digits change dot by dot: the dots that go out fade first, then the new ones rain in top to bottom with a small pop. Each new tab opens with the clock sweeping on from the left. Off under reduced motion. |
| Light strip | The strip in the top-left corner is a status light. During focus it fills as a progress meter with a red REC light that blinks faster in the last minute; on a break a slow wave runs along it; late at night it dims; typing in search taps the bars; to-dos, focus endings and booping Pip flash it. |
| Pip | A tiny dot-matrix pet sitting on the search bar. Follows your cursor with its eyes and blinks, looks down while you type, goes happy-eyed when hovered, and says hi when booped (click it, or press Enter on it). Hops when you finish a to-do, dances when the list is clear or you find the secret, wears red headphones during focus and sways on breaks, sleeps at night or after 3 idle minutes. Events and timers only, no animation loop; still under reduced motion. Off switch in Settings, or "Hide Pip" in the palette. |
| Command palette | `⌘K` / `Ctrl+K`: jump to links, switch theme or appearance, control the timer, add a to-do, search the web. |
| Secret | There is one. Old-school gamers will find it. |

### Keyboard shortcuts

`/` search · `⌘K`/`Ctrl+K` palette · `1`–`9` links (`Shift` for a new tab) · `T` theme · `D` system/light/dark · `F` focus start/pause · `A` add to-do · `N` note · `,` settings · `?` shortcuts · `Esc` close.

> Chrome puts the cursor in the address bar when a new tab opens, so page shortcuts work once you click the page (or press `/` after clicking).

## Fonts

Bundled under the SIL Open Font License (see `fonts/OFL-*.txt`): [Doto](https://github.com/oliverlalan/Doto) (dot matrix), [Space Grotesk](https://github.com/floriankarsten/space-grotesk) and [Space Mono](https://github.com/googlefonts/spacemono). They're used by the Nothing-inspired theme and by Nothing YouTube. These are free look-alikes in spirit; no proprietary fonts are included.

## Privacy

Everything is stored in your browser with `chrome.storage`: settings in `storage.sync` (they follow your browser profile if sync is on), and to-dos, the note, timer state and the weather cache in `storage.local`. The only network requests go to Open-Meteo for weather and geocoding, and only after you set a place. The site skins never read page content or send anything anywhere; they add styles and toggle classes on the page's root element. Use **Settings → Your data** to export, import or reset everything.

Permissions: `storage` (save settings), `favicon` (site icons on the quick links via the browser's own favicon cache), `scripting` and `activeTab` (used only by Nothing everywhere and the toolbar button). Website access (`<all_urls>`) is optional and requested only when you turn on Nothing everywhere.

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
scripts/make-theme-images.py  regenerates the browser themes' dot-grid images
everywhere/          Nothing everywhere: page styles, content scripts, toolbar popup
everywhere/common.js shared page-script helpers (fonts, classes, colour remap)
everywhere/site.js   runner for the site skins (theme detection per site)
everywhere/skins/    core.css tokens + one stylesheet per site
background.js        keeps page styles registered across reloads and updates
themes/              the two companion browser themes
```

No build step and no dependencies: edit a file, reload the extension, open a new tab.

```bash
node scripts/check.mjs
```

## Adding a theme later

Each theme only sets CSS custom properties on `[data-theme="name"][data-mode="light|dark"]`, plus a few optional flourishes. Copy `css/apple.css`, rename the selector, add it to `newtab.html`, then add it to the radio group in Settings and to the `theme` check in `js/theme.js` and `js/boot.js`.
