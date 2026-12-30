---
name: settings
description: "System Preferences: the settings store, the early script in index.html, the visitor's own picture, how dark mode and the OS theme are chosen, and adding a setting."
---

# Settings: System Preferences

Part of the `system-map` skill. How the app looks is the `design` skill's; its
Themes pane is [`themes.md`](themes.md).

## Contents

1. [The files](#the-files)
2. [How a setting flows](#how-a-setting-flows)
3. [Renamed keys](#renamed-keys)
4. [The visitor's picture](#the-visitors-picture)
5. [Dark mode](#dark-mode)
6. [The OS theme](#the-os-theme)
7. [Adding a setting](#adding-a-setting)

## The files

Everything System Preferences can change, for the whole site, saved in this
browser and nowhere else (no cookies, no network).

| File | Holds |
|---|---|
| `src/contexts/settings.ts` | `CHOICES` (every setting is one choice from a list; the first is the default), `WALLPAPERS`, reading, validating, saving, `applySettings`, `clockPattern`. Pure, with tests |
| `src/contexts/SettingsContext.tsx` + `useSettings.ts` | The live copy: `settings`, `change(patch)`, `restoreDefaults()`, and the visitor's picture (`pictureUrl`, `setPicture`, `removePicture`) |
| `src/contexts/storage.ts` | `readStored` / `writeStored` / `removeStored`: localStorage that never throws. Spotify's tokens use them too |
| `src/contexts/desktopPicture.ts` | Checking an upload, shrinking it, and keeping it in IndexedDB |
| `index.html`, the inline `<script>` | The early script (below) |
| `src/styles/tokens.css`, its **Settings** block | What each choice looks like (the `design` skill, **Settings reach the styles through tokens**; dark mode in its `dark-mode.md`) |
| `src/components/Apps/Preferences/` | The app: `Preferences.tsx` (keeps which pane is open and shows it in the OS theme's own Settings screen, or the Mac's: Show All grid, toolbar, the Restore Defaults sheet; it leaves out the panes the theme hides), `choices.ts` (the panes, and each setting's name, choices and a line about it, shared by every theme's screen), `panes.tsx` (the Mac's six panes, the Themes pane's pictures of each theme, and the Appearance pane's light, dark and System tiles) |
| `src/components/OS/systems.ts`, `src/styles/os/` | The OS themes the `os` setting chooses from, and each one's tokens ([`themes.md`](themes.md)) |

## How a setting flows

1. **Saved** as one JSON object in localStorage under `site-settings-v1`,
   only once something changes. Reading takes each known key with an allowed
   value and gives the default for anything else, one key at a time, so bad
   JSON, unknown keys, wrong types and storage that throws all end in the
   defaults, never an error.
2. **On `<html>`** as a `data-*` attribute per setting (`textSize` →
   `data-text-size="larger"`). `tokens.css` turns each into values, so no
   app reads a setting itself. The clock (`Desktop.tsx`, the Wii's
   `ClockBar.tsx`), the wallpaper (`OS/Shell.tsx`) and the OS theme's
   chrome, the size apps open at and the Dock's hiding are drawn from
   `useSettings()` instead.
3. **Before the first paint.** The early script in `index.html` reads the
   saved JSON and sets the same attributes before React loads, so a returning
   visitor never sees the default look first. It sets any plain key and
   value it finds, so a new setting needs no change there.
   `settings.test.ts` runs it and checks it agrees with `applySettings`.
4. **At once, everywhere:** `change()` saves, and a layout effect re-sets
   the attributes before the browser paints, so open windows follow.

## Renamed keys

Until 2026-12-28 the settings, Finder's view, Planes'
Spotter's Log and the picture's database had `macos-1999` in their names. A returning visitor's
are moved to the new names on their first visit: `OLDER_FORMATS`
(`settings.ts`, and the early script reads the old key too), `readRenamed`
(`storage.ts`) and `moveOldPicture` (`desktopPicture.ts`). Name a new key
for what it holds (`finder-view`), never for the site or a theme.

## The visitor's picture

It is shrunk with a canvas (longer side 2560px, JPEG at
0.85) and kept as one record in IndexedDB (`site` → `desktop` →
`picture`); localStorage is too small for it. It shows through an object
URL. When IndexedDB is off (some private windows) it still shows for the
visit, and the Desktop pane says so. Choosing `custom` with no picture shows
the photo.

## Dark mode

It is the `theme` setting: `system` (the default), `light` or
`dark`, chosen with three picture tiles at the top of the Appearance pane.
System follows the computer's light or dark setting, live. It needs no
JavaScript: `tokens.css` has a block for `data-theme="dark"` and the same
block under `@media (prefers-color-scheme: dark)` for anything but
`data-theme="light"`, so a first visit (nothing saved, no `data-theme` yet)
on a dark computer is dark on the first paint, and an older save without
`theme` gets System. How it looks, and which tokens follow it: the `design`
skill, `dark-mode.md`. `know-how/dark-mode-check.mjs` proves it.

## The OS theme

It is the `os` setting: `mac` (the default) or `wii`, chosen
in the Themes pane, on `<html>` as `data-os`. It changes much more than a
look: [`themes.md`](themes.md).

## Adding a setting

1. Add a line to `CHOICES`, default first (`theme` came in this way). An
   older save without it gets the default; no new key is needed.
2. Give it values in `tokens.css`'s Settings block:
   `:root[data-<setting>="<value>"] { … }`.
3. Describe it in `SETTINGS_INFO` in `choices.ts` (TypeScript insists):
   the Wii's Settings shows it from that alone. Lay it out in a Mac pane
   in `panes.tsx` (`<Choice>`), and add a row to `preferences-check.mjs`.

A change older code can't read gets a new key (`…-v2`) and an entry in
`OLDER_FORMATS` saying how to upgrade the old value; the tests show the path.

`know-how/preferences-check.mjs` proves all of this in a real browser.
