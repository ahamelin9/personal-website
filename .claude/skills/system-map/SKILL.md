---
name: system-map
description: "How Alex's personal site is put together. Covers the desktop shell (menu bar, windows, dock), the OS themes (Mac OS and the Wii: the Wii Menu, channels, full-screen windows, the HOME button), the window manager (useWindows), every app in the dock and which outside service each one calls, the Spotify login (local FastAPI and Cloudflare Pages Functions), and deploy (the live address). Read it before changing the desktop, windows, dock or a theme, before adding a new app or theme, before touching Spotify, NASA or Safari wiring, and when asked \"how does X work?\" or \"where is X?\"."
---

# How the site is put together

Keep this file true: when a change moves something here, update the matching
section in the same piece of work.

## Contents

1. [The shell](#1-the-shell)
   - The Apple menu: its own file, [`apple-menu.md`](apple-menu.md) (each
     row, the keyboard, where the submenu goes, Sleep and Restart)
   - Finder: its own file, [`finder.md`](finder.md) (the pretend disk,
     keeping the projects' notes true, opening things, the layouts)
   - OS themes (the Mac and the Wii): their own file,
     [`themes.md`](themes.md) (the shell, the frames, the Wii Menu and
     HOME button, adding a theme)
   - Planes: its own file, [`planes.md`](planes.md) (what is shown and
     when, What's overhead?, the Spotter's Log and Picks)
   - Computer: its files: the 3D part and loading three.js on demand, [`computer.md`](computer.md);
     its small desktop and adding a program, [`computer-desktop.md`](computer-desktop.md);
     its games, [`computer-games.md`](computer-games.md), [`computer-worlds.md`](computer-worlds.md), [`computer-cooking.md`](computer-cooking.md), [`computer-tunnel.md`](computer-tunnel.md) and [`computer-pool.md`](computer-pool.md); the room round it, [`computer-room.md`](computer-room.md)
2. [The window manager](#2-the-window-manager): its own file,
   [`windows.md`](windows.md) (`useWindows`, a window and its buttons,
   full screen, minimize and the Scale effect, the Dock)
3. [Settings: System Preferences](#3-settings-system-preferences): its own
   file, [`settings.md`](settings.md)
4. [The apps](#4-the-apps)
5. [Outside services, keys and env vars](#5-outside-services-keys-and-env-vars)
6. [Spotify login: two backends that must match](#6-spotify-login-two-backends-that-must-match)
7. [Deploy](#7-deploy)
8. [Adding an app](#8-adding-an-app)
9. [Known rough edges](#9-known-rough-edges)

---

## 1. The shell

```
index.html (early settings script)  →  src/main.tsx  →  App.tsx
                                  SettingsProvider       (src/contexts/SettingsContext.tsx; hook in useSettings.ts)
                                    SpotifyProvider      (src/contexts/SpotifyContext.tsx; hook in useSpotify.ts)
                                      WindowProvider     (src/contexts/WindowContext.tsx; hook in useWindows.ts)
                                        Shell            (src/components/OS/Shell.tsx: the chosen OS theme)
                                          the theme's chrome, one of:
                                            Desktop      (Mac OS: src/components/Desktop/)
                                              menu bar + clock
                                                AppleMenu  (the 🍎; AppleMenu.tsx, keys in menuKeys.ts)
                                              Dock       (src/components/Dock/)
                                              RestartAlert, SleepScreen (over everything, when chosen)
                                            WiiMenu      (Wii: src/components/OS/Wii/)
                                          WindowLayer    (src/components/Window/: Window × n, in the theme's frame)
```

The shell draws the chrome and then the windows, always at the same two
places, so switching the OS theme (System Preferences' Themes pane) keeps
every app mounted as it was. Themes, the Wii, and adding one:
[`themes.md`](themes.md).

- **Desktop** (`Desktop.tsx`): the Mac's menu bar, Dock and the Apple
  menu's alerts; `Shell` draws the desktop picture round them and the
  windows after them. The 🍎 opens
  the Apple menu (below); the other titles (Finder, File…) are
  for show, apart from **Disconnect Spotify**, which appears once you are
  logged in. The clock uses `date-fns`, in the format the settings choose.
  `WindowLayer` draws every window, minimized ones too (hidden), and marks
  the front one; the Dock comes first. The desktop's background is the
  chosen wallpaper ([`settings.md`](settings.md)), set by
  `Shell`; the default is `public/wallpaper-photo.jpg`.
- **The Apple menu** (`AppleMenu.tsx`, the 🍎): About This Mac, System
  Preferences…, Dock ▸, Force Quit…, Sleep and Restart…. How it works, row
  by row: its own file, [`apple-menu.md`](apple-menu.md).
- **Window** (`Window.tsx`): drag, resize, the Aqua close, minimize and zoom
  buttons, double-click to minimize, maximize; or, under a full-screen
  theme, no title bar and one app at a time. [`windows.md`](windows.md),
  section 2.
- **Kit** (`src/components/Kit/`): small components every app can use,
  styled by the kit's classes. `LoadingImage` so far (the `design` skill,
  **Show a skeleton while something loads**).
- **Dock** (`Dock.tsx`, `dockItems.ts`): the apps, a divider, minimized
  windows as small windows, and the Trash; a triangle under each app with a
  window open; a click is `showApp`. Five apps under 800px, and it shrinks
  to fit the screen. [`windows.md`](windows.md), section 4.

## 2. The window manager

`useWindows()` (`src/contexts/useWindows.ts`): `showApp`, `openApp`,
`closeWindow`, `minimizeWindow`, `restoreWindow`, maximize and the frame.
A minimized window stays mounted, hidden, so its app keeps its state; an app
that should stop while hidden (Camera) reads `useOwnWindow()`. Every call,
minimize, the Scale effect and the Dock: [`windows.md`](windows.md).

## 3. Settings: System Preferences

Every setting is one choice from a list, saved in this browser only
(`site-settings-v1`), and reaches the page as a `data-*` attribute on
`<html>`, before the first paint. `useSettings()` reads and changes them. The
files, the visitor's picture, dark mode and adding a setting:
[`settings.md`](settings.md).

## 4. The apps

All of them live in `src/components/Apps/<Folder>/`, as `<Name>.tsx` and
`<Name>.css`. `Apps/apps.ts` lists them all, in Dock order: each one's id,
Dock name, window title, icon and whether it shows in the Dock on a laptop
and on a phone. `Apps/launch.tsx` says what each draws.

| Dock name | Folder | What it is | Calls out to | Phone |
|---|---|---|---|---|
| Finder | `Finder` | About Alex, as a small pretend disk (`finderFiles.ts`): the home folder, and Projects, one item per app with a note on how it's built, which opens the real app. [`finder.md`](finder.md) | none | from the menu bar |
| Safari | `Safari` | Web search with results listed. Snippets show as text with the matched words bold, never as outside HTML; only http(s) results are links | Brave Search through Alex's own Cloudflare Worker, `brave-search-worker.ahamelin9.workers.dev` (its code is not in this repo) | |
| Nasa News | `NasaNews` | NASA's Astronomy Picture of the Day. The round ☰ at the right of the heading opens a sidebar of past days on the right (20 at a time as it scrolls), with a search box and a date box; a picked day shows in the same layout. Wide windows put the list beside the picture, narrow ones slide it over | science.nasa.gov's WordPress API (no key; `apis` skill, nasa.md) | ✓ |
| Pokemon | `PokemonSearch` | Pokédex: fuzzy search (`fuzzysort`), stats in US units, a clickable evolution chain with each stage's Megas and Gigantamax hanging off it, an "Other forms" row (regional forms, caps; `forms.ts`), shiny toggle, type chart | PokeAPI only (the two mirror APIs it used to try were dead); sprites from the PokeAPI GitHub | ✓ |
| Field Guide | `FieldGuide` | What lives near a place, and where a species lives; before you track one, the species named lately (📅, a list built ahead) or a random draw (🎲). The biggest app by far | iNaturalist, Nominatim (OpenStreetMap), Wikipedia, Wikidata. **See the `field-guide` skill.** | ✓ |
| Planes | `Planes` | The planes in the sky over a place, live on a map: a chosen plane's photo, owner and usual route, **Follow**, **What's overhead?** and the Spotter's Log, and **Find a Plane** with Spotter's Picks. Asks again every 20 s, and not while minimized. [`planes.md`](planes.md) | adsb.lol through the site's `/api/planes`, adsbdb, planespotters.net, Wikipedia, Wikidata, Photon, Nominatim, OSM tiles (`apis` skill, adsb.md); the log in localStorage | ✓ |
| Music | `Music` | Spotify player with Alex's playlists (`PLAYLISTS`). Playback needs Spotify Premium. A volume slider shows when the window is wider than 620px | Spotify Web API and Web Playback SDK, through `SpotifyContext` | |
| Camera | `Camera` | Webcam preview and snapshot; Save downloads a JPEG. The webcam is off while the window is minimized and once it closes | `getUserMedia` | |
| Computer | `Computer` | A late-90s all-in-one in 3D to turn round and sit down at: its small desktop has Note Pad, Paint and games. It stands in a room with a piano to play and the real season outside. three.js loads only when it opens. [`computer.md`](computer.md), [`computer-games.md`](computer-games.md), [`computer-room.md`](computer-room.md) | The Session, for the piano's folk tunes (`apis` skill, the-session.md) | ✓ |
| Calculator | `Calculator` | Calculator | none | |
| Terminal | `Terminal` | Fake shell: `help clear echo date ls cd cat pwd whoami theme history`. It follows the site's light or dark; `theme dark/light` darkens or lightens this one terminal (`--term-bg`/`--term-text`) | none | |
| System Preferences | `Preferences` | Themes, Desktop, Appearance, Dock, Date & Time, and Restore Defaults. Its `pane` prop opens it at a pane. Under the Wii it is the console's Settings ([`themes.md`](themes.md)). [`settings.md`](settings.md) | none; IndexedDB and localStorage only | from the Apple menu (the phone Dock leaves it out); the Wii button on the Wii |
| Trash | `Trash` | Placeholder text | none | |
| (Apple menu) About This Mac | `AboutThisMac` | The logo (the 🍎 on an Aqua gel), "Mac OS", a version line, and this browser's cores, memory and display. [`apple-menu.md`](apple-menu.md) | none | ✓ |
| (Apple menu) Force Quit | `ForceQuit` | Every other open window, minimized ones too, with its app's icon; Force Quit closes the picked one | none | ✓ |

`public/Music/i-love-you-forever.mp3` is a local track in the repo.

## 5. Outside services, keys and env vars

Every outside API (what each app calls, keys and env vars, limits, known
issues, how to probe it) is in the **`apis` skill**, one file per service.
The apps table above says which app uses which.

## 6. Spotify login: two backends that must match

The same four routes exist twice. Change one, and change the other to match.

| Route | Local: `backend/main.py` (FastAPI, port 8000) | Production: `functions/api/*.js` (Cloudflare Pages Functions) |
|---|---|---|
| `/api/login` | `GET /login`. Vite proxies `/api/*` to `127.0.0.1:8000` and strips `/api` (`vite.config.ts`) | `login.js` |
| `/api/callback` | `GET /callback`. Redirect URI `http://127.0.0.1:8000/callback` | `callback.js`. Redirect URI `<origin>/api/callback` |
| `/api/refresh` | `POST /refresh` with JSON `{ "refresh_token": … }` | `refresh.js` (`onRequestPost`, POST only) |
| `/api/client_credentials` | `GET /client_credentials` | `client_credentials.js` |

The flow:

1. Music calls `login()`, which goes to `/api/login`.
2. Spotify asks you to agree, then sends you to the callback.
3. The backend swaps the code for tokens and sends you back to the site
   with `#access_token=…&refresh_token=…`. The fragment never reaches a
   server log or a `Referer`. Errors come back as `?error=…`.
4. `SpotifyContext` reads the tokens (the fragment first, then the query, for
   an older deploy), saves them in `localStorage` (`spotify_access_token`,
   `spotify_refresh_token`), clears the URL and checks `/v1/me` for Premium.
5. An access token lasts an hour. A 401 from `/v1/me` refreshes it once
   through `POST /api/refresh` (keeping a rotated refresh token if Spotify
   sends one). If that fails, or a fresh token is refused within a minute,
   it logs out and says the login expired.

`/api/planes` is the one `/api` route outside this table: a proxy with no
secret, which Vite passes straight to adsb.lol in dev, so it has no twin in
`backend/main.py` (`apis` skill, adsb.md).

Both redirect URIs have to be listed in the Spotify developer dashboard.
Spotify doesn't accept `localhost` redirect URIs, which is why dev runs on
`127.0.0.1`.

## 7. Deploy

- Cloudflare Pages project `old-macos` (`wrangler.toml`), serving `./dist`.
  The `functions/` folder deploys with it as Pages Functions.
- The live site is **`https://old-macos-2vr.pages.dev`** (Cloudflare added
  the `-2vr`; `old-macos.pages.dev` does not serve this site). Each deploy also gets
  its own preview address, listed on the commit's Cloudflare Pages check.
  The project's custom domains, `alex-hamelin.com` and
  `alejandrohamelin.com`, serve the same site.
- **The repo and the Cloudflare project have different names.** The repo was
  renamed from `old-macos` to `personal-website` on 2026-12-28; the
  Cloudflare project kept its name, so its addresses did too. Never create
  another GitHub repo called `old-macos`: that breaks GitHub's redirect from
  the old address.
- `npx wrangler pages deployment list --project-name old-macos` shows recent
  deploys (Alex's Mac is signed in).
- Pages deploys on every push to `main`, and is live in about two minutes. For
  a moment after, one address can still serve the old copy: ask again.
- The build is `tsc -b && vite build`, so a type error fails the deploy.
  Run `npx tsc -b` before saying something is ready.
- **A monthly job commits to `main` by itself** (New Species' list:
  `field-guide` skill, `new-species.md`). Pull before working on `main`.
- `.wrangler/` is local Wrangler state.

## 8. Adding an app

1. Make `src/components/Apps/<Name>/<Name>.tsx` and `<Name>.css`. Style it
   from the shared tokens and kit, with an app-prefixed root class (the
   `design` skill, **Style a new app**).
2. Add an icon at `public/<name>-icon.png`, in the same style as the others.
3. Add a line to `APPS` in `src/components/Apps/apps.ts`: a stable `id`,
   the Dock `name`, the window `title`, the `icon`, and `inDock`. The order
   is the order in the dock. Then a `case` in `Apps/launch.tsx` (TypeScript
   fails the build until there is one). Don't name a helper file the same
   as the component but for capitals (`planes.ts` beside `Planes.tsx`):
   know-how, `apps.md`.
4. If it works at phone width, set `onPhone: true` (five fit).
5. Make it work at 400×300, maximized, and at phone width. Size the layout
   from the window, not the browser:
   - container queries, like `.fieldguide-app`;
   - or a `ResizeObserver`, like `FieldGuide/useGridColumns.ts`.
6. If it needs a secret key, add a Function in `functions/api/` and the
   matching route in `backend/main.py` (CLAUDE.md, **Guardrails**).
7. Add a row to the table in [section 4](#4-the-apps). If it has more than
   a few files' worth of logic, give it its own skill, like `field-guide`.
8. Give it a project in Finder's `finderFiles.ts`, with a true note on what
   it is and how it's built (`finder.md`); a small app goes in Utilities.
   `finderFiles.test.ts` fails until there is one.
9. It is a Wii channel with no change (the icon banner). For a banner of
   its own, add one in `OS/Wii/banners/` ([`themes.md`](themes.md),
   section 3). Check it opens full screen under the Wii, on a phone too.
10. Give its folder a row in `RULES` (`scripts/check-map.mjs`), so that a change to it
    runs its checks and not the whole site's; a test fails until there is one
    (know-how, `picking-checks.md`).

## 9. Known rough edges

These are facts to know while working, not tasks. Raise one with Alex only
when it gets in the way.

- All CSS is global; the `design` skill says how the shared styles and the
  design check keep apps from restyling each other.
- Trash is a placeholder.
- Finder is no longer in the phone Dock (Computer took its place, 2026-12-28,
  as Alex asked). Under 800px the menu bar's Finder is a button that opens it, and
  through it a phone reaches every app its Dock leaves out. Safari went the same way
  (Planes took its place, 2026-11-16).
- Skeleton loaders are in Planes only so far; Alex wants them in every app
  (the `design` skill, **Show a skeleton while something loads**).
- At Larger text, Dock labels are cut short ("Nasa N…"), and Pokémon's
  18-column type chart loses Dark, Steel and Fairy in the 400px window
  (Steel and Fairy at Medium too). A container query giving it 9 columns
  in a narrow window, like its phone rule, would fix both sizes.
- `npm run build` warns that the main JavaScript chunk is over 500 kB (754 kB,
  235 kB gzipped, on 2027-01-02). It's a warning, not an
  error; lazy-loading the apps (as Computer's scene is) and each theme's chrome would clear it (for
  themes, wait for the next one: `themes.md`, **Loading themes on demand**).
- The local Spotify backend listens on `0.0.0.0:8000` (`backend/main.py`), so
  other devices on the same network can reach it while it runs. `127.0.0.1`
  would be enough, since Vite's proxy is on the same Mac.
- NASA News in the 400×300 window fits only three past days below the
  search and date boxes. A small calendar button in place of the date box
  would leave room for more (an idea, 2026-11-15).
- Music's Premium player gets its token once, when it's built: the SDK's
  `getOAuthToken` hands back the token from that moment. After about an hour
  of playing, the SDK may report an auth error. Fixing it needs a Premium
  login to test.
