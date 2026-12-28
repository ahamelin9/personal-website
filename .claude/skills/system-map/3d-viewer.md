# 3D Viewer

A window with a late-90s keyboard in 3D that a visitor can turn round and
type on. Built 2026-12-28 as stage 1 of a plan: one object, to find out
whether it is fun to play with. On the Wii it is a channel like any other.

## Contents

1. [What it does](#1-what-it-does)
2. [The files](#2-the-files)
3. [How it works](#3-how-it-works)
4. [Rules to keep](#4-rules-to-keep)
5. [Checks](#5-checks)
6. [Decisions](#6-decisions)
7. [Next: a computer you can use](#7-next-a-computer-you-can-use)
8. [Ideas not done yet](#8-ideas-not-done-yet)

## 1. What it does

- Drag to turn it (let go while moving and it glides), wheel or pinch to
  zoom. The toolbar's buttons turn, tilt, zoom and Reset.
- Click or tap a key and it goes down and springs back. Typing on the real
  keyboard presses the matching keys, and the caps lock light follows the
  real one.
- It turns slowly by itself until first touched. If the first touch is a
  typed key, it comes round to face the typist.
- The case is beige, graphite or a see-through blue. The choice isn't saved.
- With reduced motion it never moves by itself, glides or bounces.

It is on the Mac's Dock but not the phone's. On a phone it opens from
Finder (Projects ▸ Utilities), or from its channel on the Wii.

## 2. The files

In `src/components/Apps/Viewer/`:

| File | Holds |
|---|---|
| `Viewer.tsx`, `Viewer.css` | The light part: the toolbar, loading, the messages, when to run. It gets the WebGL2 context itself, so a browser without 3D never downloads three |
| `scene.ts` | Camera, lamps, the drawing loop, and what each control does. Loaded with `import()` |
| `keyboard.ts` | The model: case, keys and their print, cord, feet |
| `layout.ts` | Which keys there are and where each sits. Pure, with tests |
| `motion.ts` | A key's spring and the view's easing. Pure, with tests |
| `input.ts` | Mouse, touch and the real keyboard. Its rules are tested |
| `palette.ts` | The case colours. The toolbar's swatches in `Viewer.css` mirror them |

`public/viewer-icon.png` is our own drawing.

## 3. How it works

- **Loading.** The first app on the site loaded on demand. On 2026-12-28 the
  3D chunk was 150 kB gzipped, and the main chunk grew by 2 kB (`npm run build`
  shows both).
- **Drawing.** `wake()` asks for one frame; `tick` draws it and asks for
  another only while something still has to move. `setRunning(false)`
  (minimized, behind the Wii Menu, or the browser tab hidden) stops it.
- **The view moves, not the keyboard**, so the shadows are redrawn only when
  a key moves (`shadowMap.needsUpdate`).
- **A press goes down at once** and is let go if the pointer moves far
  enough to be a drag. A tap in the crack between two caps lands on the
  board and counts for the key whose place it is (`keyAt` in `layout.ts`).
- **The cord** is one long tube along a path: out of the back, four turns
  inwards, then over them to the plug. It lies flat on the table
  (`GROUND`), outside the group that slopes (`deck`).
- `data-keys-down` on the stage names the keys held, for the check.

## 4. Rules to keep

- **Only `scene.ts` and `keyboard.ts` import three**, by name, and nothing
  else imports those two except as types. Otherwise it lands in the main chunk.
- **Listen on the app's own element**, never `window`: typing in another
  app must move nothing here. Tab, Escape and anything with ⌘, Ctrl or Alt
  are left alone.
- **Give everything back on close**: geometries, materials, textures and the
  WebGL context (`forceContextLoss`). Browsers allow only a few.
- No real brand's name or logo on an object.

## 5. Checks

`know-how/viewer-check.mjs` (`npm run check -- viewer`; know-how,
`feature-checks.md`). Touch and speed on a real phone can't be proved
there: ask Alex to try it.

## 6. Decisions

1. **Plain `three`, no React Three Fiber**: it is one canvas.
2. **Built in code, not a downloaded model**: no licence to check, and every
   key is its own part.
3. **Named 3D Viewer, on the Mac's Dock only** (Alex, 2026-12-28): the
   phone's Dock is full.
4. **A long cord, wound up neatly behind it** (Alex, 2026-12-28): the first
   one was a short stub and looked too small.

## 7. Next: a computer you can use

**Not built yet** (Alex, 2026-12-28). A 3D all-in-one in the spirit of the
late-90s translucent ones, with this keyboard plugged into it, that feels
like sitting at a real computer.

What Alex asked for:

- It works like a real computer: used with the visitor's own keyboard, or by
  clicking the keys of the 3D one.
- The case colour buttons colour the computer as well as the keyboard.
- Under the Wii it is the same view. Only the theme's tokens differ.

Suggested, and to be proved before building on it:

- **Try the real site on the screen first.** A same-origin `<iframe>` of the
  site, placed with CSS 3D (`matrix3d`, from the same camera) behind a
  see-through hole in the WebGL canvas, would make every app work with
  little new code. To prove: it lines up while turning, the mouse lands
  where it should (Safari too), typing gets through both ways, it is quick
  enough, and 3D Viewer can't be opened inside itself.
- **If that fails**, a small desktop of its own drawn on a canvas texture:
  a menu bar, windows, and a few apps.
- **A "sit down" view**: click the screen and the camera moves in until it
  fills the window, or its text is too small to read at 400×300. A button
  goes back to the whole computer.
- Stop after the computer, the screen and the typing work, and show Alex.
- Our own shape and names: no Apple logo, no product name, none of Apple's
  pictures.

## 8. Ideas not done yet

Each only if Alex likes the stage before.

- **More objects**, with a way to pick one: a game remote. In code again if they are simple enough. A downloaded model
  needs a licence that allows it, its credit shown in the app, and a file
  under about 1 MB; loading models adds about 20 kB gzipped.
- **A Wii banner of its own** (`themes.md`, section 3): a picture or short
  loop, not live 3D, or the Wii Menu would load three for everyone.
- Sound (a clack for each key), and remembering the case colour.
