# 3D Viewer: the plan

**Not built yet** (planned 2026-12-28). A new app: a window where a visitor
spins 3D objects that suit the site. Once it is built, turn this file into
notes on how it works and drop the steps.

## Contents

1. [What it is](#1-what-it-is)
2. [Stage 1: a keyboard, in code](#2-stage-1-a-keyboard-in-code)
3. [How to build it](#3-how-to-build-it)
4. [Checks](#4-checks)
5. [Stages 2 and 3](#5-stages-2-and-3)
6. [Ask Alex](#6-ask-alex)

## 1. What it is

On the Mac it is like the 3D demos of the late 90s; on the Wii it is a
channel like any other app. Alex once started a page to learn 3D models on
the web, with a keyboard in it. That code was thrown away on purpose: start
fresh.

**One object first, then stop and show Alex.** The question stage 1 answers
is whether it is fun to play with. Only then add more.

## 2. Stage 1: a keyboard, in code

A compact late-90s keyboard, built from rounded boxes in code, not
downloaded as a model. That means no licence to check, no model file to
load, and every key is already its own part, so each can move.

- Drag to turn it, scroll or pinch to zoom, a button to put it back.
- Click or tap a key and it goes down and springs back.
- **Typing on the real keyboard presses the matching keys.** This is the
  fun part; get it feeling right before polishing the rest.
- It turns slowly until first touched. With reduced motion it never moves
  by itself.
- A small choice of case colours (beige, graphite, a see-through blue).

Not in stage 1: sound, other objects, downloaded models, a Wii banner of
its own, saved choices.

## 3. How to build it

Follow **Adding an app** (`SKILL.md`, section 8) for the icon, `apps.ts`,
`launch.tsx`, Finder's note and the docs. What is particular to this app:

**Library: plain `three`** (MIT), with `@types/three` as a dev dependency.
React Three Fiber adds a second library for what is one canvas. Import by
name, never `import * as THREE`.

**Load it only when the app opens.** On 2026-12-28 the parts needed came to
about 145 kB gzipped, against about 200 kB for the whole site's code. No
app is loaded on demand yet, so this is the first:

- `Viewer.tsx` is the light part `launch.tsx` imports: the toolbar, the
  loading state, the error message. It loads `scene.ts` with `import()`.
- `scene.ts` holds everything that touches three. Nothing else may import
  three, or it lands in the main chunk. Compare the main chunk's size in
  `npm run build` before and after: it should barely move.
- If the chunk fails to load (offline, or a tab left open across a deploy),
  say so with a Try Again button, never a blank window.

**Draw only when something changes**: a drag, a key, the idle turn. Stop
completely while minimized (`useOwnWindow`, as Camera and Planes do; it
also covers apps hidden under the Wii) or while the browser tab is hidden.
Cap the pixel ratio at 2.

**Clean up on close.** Dispose the renderer, geometries, materials and
textures, and remove listeners. React's strict mode mounts twice in dev, so
opening once must leave one canvas. Browsers allow only a few 3D contexts.

**Size from the window** with a `ResizeObserver` on the canvas's box, never
`window.innerWidth`. It has to work at 400×300, maximized, on a phone and
full screen under the Wii.

**The keyboard and the mouse must not get in the site's way:**

- Listen on the app's own element while it has focus, not on `window`, so
  typing in Safari or Terminal never moves these keys.
- Match on `event.code`. Leave Tab, Escape and anything with ⌘, Ctrl or Alt
  alone, and release every key on blur.
- Tell a click on a key from a drag by how far the pointer moved.
- Dragging inside the canvas must not move the window, and on a phone must
  not scroll the page.

**Accessible:** the canvas has a label saying what it shows, and turning,
zooming and resetting also work from real buttons.

**No 3D available:** show a short message in the window; never throw.

**Style:** the kit's toolbar and buttons, and a `viewer-…` class prefix in
`PREFIXES` (`scripts/design-check.mjs`). Colours the scene needs go in one
palette file with a `design-exception` comment, as Field Guide's does. The
background follows light and dark. No real brand's logo or name on the
object.

Suggested files, in `src/components/Apps/Viewer/`: `Viewer.tsx`,
`Viewer.css`, `scene.ts`, `keyboard.ts` (the model), `layout.ts` (which keys
sit where; pure, with tests), `palette.ts`.

## 4. Checks

- **Unit tests** for `layout.ts`: every key has a unique code, none
  overlap, all fit the case.
- **`viewer-check.mjs`** in `know-how`, with a row in `scripts/check.mjs`
  (`BROWSER_CHECKS` and `RULES`). First confirm headless Chrome can draw
  WebGL on this Mac; nothing here has needed it before. Cover:
  - three is not requested until the app opens;
  - a typed letter moves its key, and letting go brings it back;
  - typing in another app moves nothing;
  - drawing stops when minimized and starts again after;
  - opening and closing ten times leaves no canvas and no errors;
  - 400×300, maximized, a phone, light and dark, and under the Wii;
  - 3D switched off shows the message.
- **`npm run check -- --all`** before a push.
- **Ask Alex to try it on a real phone.** Touch and speed can't be proved
  in headless Chrome.

## 5. Stages 2 and 3

Each only if Alex likes the one before.

2. **More objects**, with a way to pick one: an all-in-one computer, then a
   game remote. In code again if they are simple enough. A downloaded model
   needs a licence that allows it, its credit shown in the app, and a file
   under about 1 MB. Loading models adds about 20 kB gzipped.
3. **A Wii banner of its own** (`themes.md`, section 3). Make it a picture
   or short loop, not live 3D, or the Wii Menu would load three for
   everyone.

## 6. Ask Alex

Settle these before building; the first answer is the suggestion.

- **Name:** "3D Viewer"?
- **Dock:** on the Mac's Dock, but not the phone's, which has room for only
  five apps and is full?
