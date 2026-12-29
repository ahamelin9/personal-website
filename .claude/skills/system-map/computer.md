# Computer

A late-90s all-in-one in 3D, with its keyboard and round mouse, that a
visitor can sit down at and use: it runs a small desktop of its own. Built
2026-12-28 on top of the keyboard that was called 3D Viewer. On the Wii it is
a channel like any other. The room round it has its own file,
[`computer-room.md`](computer-room.md).

## Contents

1. [What it does](#1-what-it-does)
2. [The files](#2-the-files)
3. [How the 3D part works](#3-how-the-3d-part-works)
4. [The small desktop](#4-the-small-desktop)
5. [Adding a program](#5-adding-a-program)
6. [Rules to keep](#6-rules-to-keep)
7. [Checks](#7-checks)
8. [Decisions](#8-decisions)
9. [Ideas not done yet](#9-ideas-not-done-yet)

## 1. What it does

- It opens switched on, seen from the front and a little to one side. Drag to
  turn it, wheel or pinch to zoom; the toolbar zooms and resets
  (its four turn arrows went on 2026-12-28: Alex, "we don't need these").
- **Sit Down** (or a click on the screen) moves in until the screen fills the
  window, and the mouse becomes the small desktop's. **Step Back**, the
  wheel, or a drag on the front goes back.
- Typing on the real keyboard presses the matching 3D keys and types on its
  screen, sitting or not. Clicking a 3D key types too. A clicked Shift stays
  down for the next key.
- The mouse on the desk works: hold it and slide, and the arrow on the screen
  goes with it. A tap on it clicks; hold its button (the front half, by the cord)
  while sliding to draw or drag.
- The power button on the front, the one on the keyboard and Shut Down turn
  it off; a click on the dark screen or a power button turns it on.
- **Games pause** with P, the button in their title, the toolbar's, or by
  themselves when you go to another app, tab or window. They make sounds;
  M, the title's other button or the toolbar's turns those off.
- **Levels** in Bricks, Pac-Man, Snake and Tetris, each different from the last.
  The **level select** is a grid of them, each with a small picture; the ones
  not reached yet are in grey with a padlock, and don't start. It opens from the four-tile
  button in the game's title or the toolbar, the Level button on the first
  screen, L, or the game's menu. It pauses the game under it, and Back returns
  to that. After a game over the first screen is set to the level that was lost
  on; the score starts at 0. It says what ends a level
  ("To pass level 2: eat 10 apples", for the one marked), and each game counts that down as it is played,
  where its best score shows otherwise. Under each level is the **best score of a game
  begun there**, however far it got.
- **Solitaire**: drag a card, or tap it and it goes where it best fits. Undo goes
  all the way back. With every card open it finishes by itself. A game left part
  way is still there next time (without its Undo). New asks first: new cards, or
  the same ones again. A win says how long it took and the fastest so far, but
  no clock shows during the game: it is the one with no hurry (Alex).
- **Mines** never needs a guess: a board that would is laid again.
- **On a phone**, sitting down puts the screen at the top and shows the
  keyboard and mouse under it, both working; for Note Pad it comes in close on
  the letters. A game has thumb-sized buttons, and where the phone is too short
  for both, they take the keyboard's place. Sideways, they are either side.
- The note, the painting, the best scores, the levels reached, the game of
  Solitaire under way, how many were won, the fastest win and the sound being off are kept in the browser between visits.
- Five case colours: Teal, Grape, Strawberry, Tangerine and Graphite. The
  choice isn't saved.
- It stands on a maple desk in a boho study full of plants. It is day there in
  light mode, and night in dark mode, with the desk lamp on.
- With reduced motion the view jumps instead of gliding.

It is on the Mac's Dock, last in the phone's, and a channel on the Wii.

## 2. The files

In `src/components/Apps/Computer/`:

| File | Holds |
|---|---|
| `Computer.tsx`, `Computer.css` | The light part: the toolbar, loading, the messages, when to run. It gets the WebGL2 context itself, so a browser without 3D never downloads three |
| `scene.ts` | Camera, lamps, the drawing loop, the picture on the screen, and what each control does. Loaded with `import()` |
| `studio.ts` | The lights, by day and by night, and what every shiny surface reflects |
| `room.ts`, `house.ts`, `plants.ts`, `piano.ts`, `music.ts`, `roomArt.ts`, `pieces.ts`, `score.ts`, `abc.ts`, `folkTunes.ts`, `TuneSearch.tsx`, `grand.ts`, `SheetMusic.tsx`, `outside.ts`, `clay.ts`, `passers.ts`, `season.ts` | The room, and outside it ([`computer-room.md`](computer-room.md)) |
| `machine.ts` | The computer: front, chin, white cap, see-through shell with its vents and handle, frosted belly, the door over the sockets, foot |
| `crt.ts` | Its glass: the picture's glow, lines and fading corners, the window reflected in it, and the collapse to a dot |
| `insides.ts` | What shows through the shell: the paints, the tube, its coil and labels, the board on its neck, the cables |
| `works.ts` | The steel box under the tube and what stands on it: the disk, the green board, the brown power board, the fan |
| `keyboard.ts` | The keyboard: case, ribbed strip, power button, keys and their print |
| `desk.ts` | The mouse and the two cords |
| `shapes.ts` | Shared by those: skins stretched over slices (`loft`, `patch`), drawn textures and circuit boards, joining parts (`createBatch`), see-through plastic |
| `layout.ts` | Which keys there are, where each sits, and what a clicked one types. Pure, with tests |
| `motion.ts` | A key's spring and the view's easing. Pure, with tests |
| `input.ts` | Mouse, touch and the real keyboard. Its rules are tested |
| `speaker.ts` | Plays the small desktop's sounds with the browser's own synthesiser, and the piano and record from `music.ts` |
| `palette.ts` | The case colours, and the screen's sixteen. The toolbar's swatches in `Computer.css` mirror the first; on a phone they are one menu, to save a row (Alex) |
| `desktop/` | The small desktop (section 4) |

`public/computer-icon.png` is a picture of our own model.

## 3. How the 3D part works

- **Units are key widths** (19 mm), and the desk's top is y = 0. The sizes follow
  the real things, from photos.
- **Drawing.** `wake()` asks for one frame; `tick` asks for another only
  while something still has to move, and draws only if something changed. The
  weather outside always moves, so with a window in view it draws 24 times a
  second (`DRIFTING`).
  `setRunning(false)` (minimized, behind the Wii Menu, or the browser tab
  hidden) stops it, games included.
- **The screen** is a 320×240 canvas (`createPicture`), sent to the card at
  that size; the glass's shader keeps its dots square and sharp close up
  (`dots` in `crt.ts`).
- **Only the glass is drawn again when only the screen has changed**
  (`drawGlass` in `scene.ts`), over the last whole picture, which the canvas
  keeps (`preserveDrawingBuffer`). A game is nearly all such pictures. The room
  is drawn when something in it moves, or at the weather's pace, and 3D keys
  that are out of sight don't count (`keysHidden`). A change that should show
  in the room must set `fresh`.
- **A picture that never changes is coloured once** (`picture(…, true)` in
  `pen.ts`): the wallpaper, Pac-Man's walls.
- **The glass is one shader** (`crt.ts`). Its fine lines show only where a dot
  is several window pixels big, or they would beat against the window's own
  pixels (moiré). The glow is the picture's own smaller copies (mipmaps), so
  it costs almost nothing. The window reflected in it is the room's own, on
  the left wall, seen only from the right of the desk. Its
  four panes look like the Windows logo on purpose (Alex, 2026-12-28).
- **The picture's light on the plastic round it** is added to the front's
  material (`SPILL`), and follows whatever is on the screen.
- **The insides are hundreds of parts but one mesh per paint** (`createBatch`),
  so they cost a couple of dozen draws. Add a part with `put(geometry, paint,
  place, turn)`; a new paint goes in `createPaints`.
- **The front throws no shadow**, or everything behind it would stand in its
  shade and look flat.
- **Off and on** run `tube.power` between 1 and 0. The last picture is kept
  while it collapses. With reduced motion it is at once.
- **The mouse on the screen** is a ray from the camera to the bulging glass
  (`onGlass` and `sag`). Change the bulge in `sag` only, and both follow.
- **Plastic looks real because it reflects something.** The pale studio in
  `studio.ts`, never seen itself, is turned into one small picture when the app opens
  (`scene.environment`); without it every surface is flat.
- **The view moves, not the desk**, so the shadows are redrawn only when a
  key moves, the colour changes or night falls (`shadowMap.needsUpdate`).
- **The body** is a skin over a few slices from front to back (`SLICES`), each
  between an ellipse and a rectangle (`square`). Change the shape there. The
  dip under the handle is pushed into it (`dipAt`), and `warp` narrows and
  arches the top. Anything lying on it is placed with `onTop` and `onSide`,
  which follow the skin.
- **The arrow and the desk's mouse are one thing** (`point` in `scene.ts`): the
  mouse stands where the arrow is, however it was moved. It is put there at
  most once a picture, and not while the screen hides the desk.
- **Sitting down, the arrow is the visitor's own pointer** (`arrowPointer`, a
  CSS cursor drawn from the same dots), because anything drawn in the scene is
  a frame or more behind the hand. A move over things that take no notice
  draws nothing. The scene draws an arrow only for the desk's mouse.
- **The desk under the screen on a phone is a second camera** (`deskCamera`),
  drawn into the bottom of the same canvas. One camera can't show a screen big
  enough to play on and the whole keyboard at phone width. `split()` decides
  from the stage's shape alone, so a tall narrow window on a laptop gets it too.
  `aim` picks the camera for a press. There the keyboard has no number pad
  (`SHORT` in `layout.ts`) and the mouse stands closer, so its keys are a third
  bigger; `layShort` swaps the two, and the short one is built the first time. While it shows, a drag doesn't stand up:
  a finger slips too easily.
- **The page's own game buttons** (`GamePad`) press real 3D keys through
  `hold`. Each program lists its own in `pad`; only a finger sees them
  (`pointer: coarse`).
- **Sound waits for a press**: a browser allows none before, and for a finger
  that is as it lifts. `play` with nothing awake is kept for a moment and played
  by the `wake` that follows. Nothing is set up until a sound is wanted.
- **What the pointer is over is worked out on every move**, so keep `targets`
  simple: the shell is tested as `solid`, a coarse copy that is never drawn.
  With the real skins a move took 12 ms, and the mouse lagged.
- **A press on a key goes down at once** and is let go if the pointer moves
  far enough to be a drag. A tap in the crack between two caps counts for the
  key whose place it is (`keyAt`).
- The stage's `data-keys-down`, `data-showing`, `data-seated`, `data-over`,
  `data-arrow`, `data-desk`, `data-playing`, `data-notes` and `data-sideways` are for the check and the pointer's look.

## 4. The small desktop

It looks like an early Mac's. `desktop/desktop.ts` is the menu bar, icons,
windows and power; it knows nothing of 3D. Its About window says only what is
true of it (Alex, 2026-12-28).

| File in `desktop/` | Holds |
|---|---|
| `desktop.ts` | The menu bar, icons, windows, starting and shutting down |
| `program.ts` | What a program is, and the `Disk`: the note, the painting, the best scores, those for each level, the levels, the game of Solitaire, its wins and whether the sound is off |
| `save.ts` | Turning the `Disk` into text for localStorage (`computer-disk-v1`) and back, trusting nothing it reads |
| `levels.ts` | The level to start at, and the level select with its padlocks. `desktop.ts` opens it over the game |
| `fair.ts` | Whether a board of Mines can be won without a guess |
| `cards.ts` | Solitaire's cards as small pictures, each worked out once |
| `sounds.ts` | Every sound, as lists of notes |
| `swipe.ts` | Reads a finger as swipes and taps, for Snake and Pac-Man |
| `pen.ts` | Drawing: boxes, buttons, small pictures, text |
| `wallpaper.ts` | The marble behind the icons, worked out once |
| `font.ts` | The pixel letters, drawn for it, and breaking lines |
| `notepad.ts`, `paint.ts`, `snake.ts`, `bricks.ts`, `mines.ts`, `pacman.ts`, `tetris.ts`, `solitaire.ts` | The programs. Each keeps its rules in plain functions, apart from its drawing |

- **The `Disk` is saved** by `scene.ts` a second after a change, and as the
  window closes or hides. Two tabs keep the better of their scores and the further of their levels; the note and
  painting are the last one changed.
- **What a level changes.** After the last arrangement they go round again.
  - Bricks: a wall from `WALLS`, drawn in letters, seven rows at most; # is
    silver and takes two hits. A brick may drop a prize: W a wider bat, B another
    ball, S slower balls (`LUCK`, `LASTS`). Clearing a wall gives a life back, up
    to three (Alex): before, a run had three for good.
  - Pac-Man: a maze from `HALVES`, its colour and its fruit. All share the rows
    round the ghosts' house. The tests refuse a dead end, an open square of
    four, or a dot out of reach. One more life comes at 5,000 points: ten
    thousand was about level five.
  - Snake: eight apples, and two more each level up to twenty (Alex), then walls from `WALLS` and a short snake
    again. The row it starts along stays clear; the tests refuse dead ends. An
    apple is worth ten points for going straight there, down to one for a long
    way round (`pointsFor`), counted in squares so the pace makes no difference;
    else a cleared level always scored the same (Alex). `paceOf` stops at
    twelve squares a second: with twenty apples the old pace was at fifteen for
    most of level 7.
    Best scores from when an apple was one point were left, as any new game beats them.
  - Tetris: the pieces' colours and the speed. A game picked at level 3 or later
    begins with messy rows, two and then one more a level, up to five, a
    quarter of the well (Alex: seven looked too hard). Going up
    in a game adds none. The panel counts down the rows to the next level, which
    stops the game to say so and counts 3, 2, 1, a second each, before the faster fall (Alex). There is no
    Drop button, only Space on a keyboard: a thumb hit it by accident (Alex).
  - Mines has none: its best time would mean nothing across sizes. `fair.ts`
    plays each board out before it is used, trying every way the mines could lie
    along the edge; about one in seven needs a guess, and is laid again. It takes
    a few milliseconds at most.
  - Solitaire's clock runs from the first move while its window is in front, stops after
    a minute untouched, and goes on through Same cards, so knowing the cards
    is no help. A game kept from before the clock is never timed.
- **A game with levels** makes a `createLevels` for its first screen (state
  `waiting`), tells it `reach` as a level begins,
  calls `begin()` as a new game is made and `score` with its points,
  and hands the desktop its `levels`: how to start one, what ends it, and a small picture of
  each, 26 by 30 dots at most, so ten fit in Tetris's narrow window.
- **A held key**: `key` comes once for each press, and `held` in the `Host` says
  what is down now, so a game slides at its own pace instead of the keyboard's
  repeat. A program for writing sets `repeats` to get the repeats.
- **`finger` in the `Host`** is true where the game buttons show (`pointer:
  coarse`). There Snake and Pac-Man go the way a finger swipes, wherever it
  starts and without it lifting between turns; a tap still turns them towards
  where it lands. Start messages say "Swipe" or "Tap". A mouse plays as before.
- **A program is moved on only while its window is in front** and the app has
  the keyboard focus, so a game waits while you use another app.
- Nothing blinks, and the clock draws only as the minute changes. Sitting at
  it in a small window, or on a phone, nothing else moves either, and it rests.

## 5. Adding a program

1. Write `desktop/<name>.ts` with a `create…` function returning a `Program`
   (`program.ts` says what each part is for). Rules in plain functions, with
   tests in `programs.test.ts`.
2. Add it to `PROGRAMS` in `desktop.ts`, with an icon in `icons`, and to
   `DESKTOP_ICONS`: five to a column, from the right. An open window can cover
   the second column; the apple menu lists them all.
3. A game also gives `playing` (it can be paused), `loud` (it has sounds, from
   `sounds.ts`) and `pad` (its buttons on a phone, six at most to fit a row). P
   and M are taken by then. Anything else should work with a mouse alone.
4. Add its title to the list in `computer-check.mjs`.

## 6. Rules to keep

- **Only `scene.ts` and the parts it imports touch three** (their first lines
  say so), by name, and nothing else imports those except as types. Otherwise it lands
  in the main chunk (`npm run build` shows both). After a new import from
  three's examples, the dev server's first load can stall while it prepares it:
  load again.
- **Listen on the app's own element**, never `window`: typing in another
  app must move nothing here. Tab, Escape and anything with ⌘, Ctrl or Alt
  are left alone.
- **Give everything back on close**: geometries, materials, textures and the
  WebGL context (`forceContextLoss`). Browsers allow only a few.
- **A press lands between dots** (5.3, not 5), with a mouse or a finger. A
  program that looks anything up by its place rounds it down first. Paint's
  bucket didn't, and froze the whole tab; its test only pressed whole
  numbers (2026-12-28).
- **Real names and logos are Alex's choice** (section 8, decision 10), but
  everything is drawn here: copy in no one's pictures, sounds or fonts.

## 7. Checks

`know-how/computer-check.mjs` (`npm run check -- computer`; know-how,
`feature-checks.md`), and unit tests beside the code. Touch and Safari: try them
in the iOS Simulator (`checking.md`). Speed on a real phone, and how the sounds
sound, can't be proved there: ask Alex to try them. Know-how's `feature-checks.md` has what only a real iPhone showed, and
`?sound`, which has Computer say how its sound is doing.

## 8. Decisions

1. **Plain `three`, no React Three Fiber**: it is one canvas.
2. **Built in code, not a downloaded model**: no licence to check, and every
   key is its own part.
3. **Modelled on the first translucent all-in-ones, with the keyboard and
   round mouse they came with** (Alex, 2026-12-28, from photos). So the cases
   are those colours: the beige one is gone.
4. **Its own desktop, not the real site** (Alex, 2026-12-28). The site in a
   frame lined up over the scene was the other plan; a drawn screen always
   lines up, works in every browser, and has a character of its own.
5. **Opens sat in front of it, not turning by itself** (Alex, 2026-12-28).
6. **Named Computer, and last in the phone's Dock**, where Finder gave up its
   place (Alex, 2026-12-28).
7. **A long cord, wound up neatly** (Alex, 2026-12-28): the first one was a
   short stub and looked too small.

8. **Detailed, with a glass CRT** (Alex, 2026-12-28): the first model "looked
   like a placeholder" and its screen was flat.

9. **Measured against photos of the real one** (Alex asked, 2026-12-28; Wikimedia
   Commons, Category:IMac G3, has every side): it leans back 15°, narrows to an
   arched top, has upright pinstripes, a white cap with three vents and a white
   handle behind it, a smooth chin, and a door with a round hole on its right.
   Different on purpose: a shell clear enough to show the insides, where the
   real one was cloudy and hid them behind steel.
10. **Apple's name and logo, and Pac-Man and Tetris by name** (Alex, 2026-12-28).
   It began with a made-up brand, Marble. Told that not selling the site doesn't
   make it exempt from copyright or trademark, and that a takedown request is
   the likeliest trouble, Alex chose the real ones for a small portfolio. The
   code, the pixel pictures and Pac-Man's maze are our own. To undo it: `SYSTEM`
   and `APPLE` in `desktop.ts`, the nameplate and `appleShapes` in the 3D parts,
   and the two titles in `PROGRAMS`.
11. **Pause and mute in the title and the toolbar, and the keyboard and mouse in
   view on a phone** (Alex, 2026-12-28, who uses the site on a phone a few times
   a week). The number pad goes in that view only: standing back it is still
   the real one's keyboard.
12. **Levels that change the arrangement, a choice of where to start, and
   padlocks on those ahead** (Alex, 2026-12-29), so that losing doesn't mean
   level 1 again. Solitaire came with them: the other games are about being
   quick, and it needs no keys. The choice was ◀ ▶ arrows on the first screen
   at first; Alex looked for a button and a grid the same day, so there is one
   way to pick, and it can be reached mid-game. A level ahead shows its
   picture in grey (Alex): something to play towards. Tetris was to keep an empty well, but
   then its levels looked like no more than new colours (Alex asked), so it got
   the messy rows and the countdown.

## 9. Ideas not done yet

- A clack for each key.
- **A Wii banner of its own** (`themes.md`, section 3): a picture or short
  loop, not live 3D, or the Wii Menu would load three for everyone.
- Remembering the case colour.
- The piano's keys marked with their notes' names (C, D, E), as a third choice
  beside the computer keyboard's letters and none.
