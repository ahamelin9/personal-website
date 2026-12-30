---
name: computer
description: "The 3D late-90s Computer: its files, how the 3D part works and loads on demand, its small desktop, adding a program to it, the rules to keep, and its decisions."
---

# Computer

A late-90s all-in-one in 3D, with its keyboard and round mouse, that a
visitor can sit down at and use: it runs a small desktop of its own. Built
2026-12-28 on top of the keyboard that was called 3D Viewer. On the Wii it is
a channel like any other. The room round it has its own file,
[`computer-room.md`](computer-room.md), and so have its games,
[`computer-games.md`](computer-games.md).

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
  themselves when you go to another app, tab or window. Everything makes a
  sound; M, the title's other button or the toolbar's turns it all off, but
  never the piano.
- **Fifteen games** ([`computer-games.md`](computer-games.md)): all but
  Solitaire and Mines have **levels**, with a **level select**, or opponents to
  beat one by one. Five can be played by two people. The three last played are on
  the desktop, and **Games** shows them all.
- **On a phone**, sitting down puts the screen at the top and shows the
  keyboard and mouse under it, both working; for Note Pad it comes in close on
  the letters. A game has thumb-sized buttons, and where the phone is too short
  for both, they take the keyboard's place. Sideways, they are either side.
- The note, the painting, the best scores, the levels reached, the games
  of Solitaire, Checkers, Chess and Connect 4 under way, how many were won, the fastest win and the sound being off are kept in the browser between visits.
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
| `Opening.tsx`, `Opening.css`, `antics.ts` | What shows while that loads and the room is built: a small computer drawing the room, and one of the games' characters (`cast.ts`) on the progress bar, each up to something of their own. Section 3, **Loading** |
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
- **Loading.** `Opening.tsx` is up for five seconds, or for as long as it takes
  (`MOVIE`; Alex, 2026-12-30: to be watched, and so that nothing stutters once
  inside). Not for reduced motion, which has nothing to watch. Behind it:
  - `warm()` in `scene.ts` makes the graphics card's programs beside the page,
    then draws one picture with everything in it, so that the piano, and on a
    phone the short keyboard, cost nothing the first time. It took what was
    left to make on going over to the piano or sitting down to no programs.
  - The room is not drawn again until it is over (`setRunning` waits for
    `ready`).
  - Building holds the page up at times, so what moves uses `transform` and
    `opacity` alone, and in the bar, the drawing and whoever is there, no delay
    and no `steps()`: Safari runs an animation by itself only without them (from
    memory, not tried on a phone).
  - Everyone's arrival, routine, props and trick are in `antics.ts`, as places
    in dots. All twenty have a turn before anyone comes round again
    (`computer-opening-v1` in `localStorage`). A trick is written from where
    things are at rest: the routine gives way to it.
  - A trick's sound is with it there. `Opening.tsx` has a speaker of its own, as
    the room's isn't made yet, and keeps quiet if the disk says the sound is off.
  - The bar is a guess: nothing says how far along it is.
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
  `aim` picks the camera for a press; once it is on the screen it stays with the
  screen's (`aimAtScreen`), or a drag that runs on to the desk jumps elsewhere,
  which in Mini Golf was a shot at full power. There the keyboard has no number pad
  (`SHORT` in `layout.ts`) and the mouse stands closer, so its keys are a third
  bigger; `layShort` swaps the two, and the short one is built the first time. While it shows, a drag doesn't stand up:
  a finger slips too easily.
- **A press can be given up**: a second finger comes down, or the phone takes it.
  It is let go of at `GONE`, far away, so it lands on nothing; a program that goes
  by how far a drag went has to ask `isGivenUp` (golf and `swipe.ts` do).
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
| `program.ts` | What a program is, and the `Disk`: the note, the painting, the best scores, those for each level, the levels, games left part way, the three last played, Solitaire's wins and whether the sound is off. Also `GAMES`, every game in its order |
| `save.ts` | Turning the `Disk` into text for localStorage (`computer-disk-v1`) and back, trusting nothing it reads |
| `levels.ts` | The level to start at, each level's best score, and the level select with its padlocks. `desktop.ts` opens it over the game |
| `worldlist.ts` | The level select of a game with worlds: Mini Golf's and Frogger's |
| `courses.ts`, `worlds.ts` | Mini Golf's worlds and holes, and their pictures |
| `crossings.ts`, `hoppers.ts` | Frogger's worlds, crossings and endless rows, and how it all looks |
| `cast.ts`, `opponents.ts`, `think.ts` | Each game's five characters, the first screen that asks who is playing, and the search they think with |
| `board.ts`, `boardgames.ts` | Playing on a board (moves, dragging, Undo, turning round, saving), and the three games on one, with their pieces |
| `arcade.ts` | What the quick games share: the row along the top, keys, words over the picture |
| `shapes.ts` | Discs and slanted lines |
| `words/` | Word Processor's words, rules and themes, and what the Dictionary reads (`library.ts`). The words come down when either is opened, not with the desktop |
| `fair.ts` | Whether a board of Mines can be won without a guess |
| `cards.ts` | Solitaire's cards as small pictures, each worked out once |
| `notes.ts`, `sounds.ts`, `voices.ts` | How a sound is written, every sound, and what each opponent and each of Frogger's characters says |
| `swipe.ts` | Reads a finger as swipes and taps, for Snake, Pac-Man and Frogger (one step a touch) |
| `pen.ts` | Drawing: boxes, buttons, small pictures, text |
| `wallpaper.ts` | The marble behind the icons, worked out once |
| `font.ts` | The pixel letters, drawn for it, and breaking lines |
| `notepad.ts`, `paint.ts`, `snake.ts`, `bricks.ts`, `mines.ts`, `pacman.ts`, `tetris.ts`, `solitaire.ts`, `invaders.ts`, `wordprocessor.ts`, `dictionary.ts`, `frogger.ts`, `skiing.ts`, `golf.ts`, `pong.ts` | The programs (and `checkers.ts`, `chess.ts`, `connect.ts`, the rules alone). Each keeps its rules in plain functions, apart from its drawing |

- **The `Disk` is saved** by `scene.ts` a second after a change, and as the
  window closes or hides. Two tabs keep the better of their scores and the further of their levels; the note and
  painting are the last one changed.
- **The games' rules, levels, points and saved games**, and why each is as it
  is: [`computer-games.md`](computer-games.md). Read it before changing one.
- **A held key**: `key` comes once for each press, and `held` in the `Host` says
  what is down now, so a game slides at its own pace instead of the keyboard's
  repeat. A program for writing sets `repeats` to get the repeats, and `types` so that M is a letter, not the sound.
- **`finger` in the `Host`** is true where the game buttons show (`pointer:
  coarse`). There Snake and Pac-Man go the way a finger swipes, wherever it
  starts and without it lifting between turns; a tap still turns them towards
  where it lands. A second turn has to be a clear one (`AGAIN`): a thumb swings
  round as it ends a swipe. Start messages say "Swipe" or "Tap". A mouse plays as before.
- **Typing on a phone**: a program with `keys` gets letters big enough for a thumb
  (`LetterPad`, `Computer.tsx`) on the page under the screen, or either side of it when
  the phone is sideways. They look like the ones the game draws on a laptop. The desk
  goes while such a program is in front, and the view moves in on its window
  (`closeUp`, `scene.ts`): the 3D keys are too small to type on, and in the way (Alex).
- **A program is moved on only while its window is in front** and the app has
  the keyboard focus, so a game waits while you use another app.
- Nothing blinks, and the clock draws only as the minute changes. Sitting at
  it in a small window, or on a phone, nothing else moves either, and it rests.

- **Sounds** (Alex, 2026-12-30: "adding interactivity to it anywhere is great").
  Anything pressed should answer. What is heard all the time (`tick`, `open`,
  the invaders' feet) is short and soft, and a jingle is under a second or so.
  Each game has a tune as it starts (`goSnake`…), each world of golf and Frogger one
  (`TUNES`), and each opponent a voice (`voices.ts`), at the start and when
  tapped. `levels.ended` says whether a game ends in `over` or, past an earlier
  best, `best`. Nobody can hear them in the cloud: work out how loud a new one
  is beside the old ones, and ask Alex.

## 5. Adding a program

1. Write `desktop/<name>.ts` with a `create…` function returning a `Program`
   (`program.ts` says what each part is for). Rules in plain functions, with
   tests in `programs.test.ts` (`arcade.test.ts`, `boards.test.ts` for a board).
2. Add it to `PROGRAMS` in `desktop.ts`, with an icon in `icons`. A game also
   goes in `GAMES` (`program.ts`), and in `LEVEL_GAMES` if it has levels: Games
   has room for fifteen, so a sixteenth needs smaller tiles. Its window may not
   reach the icons on the right; the tests check.
3. A game also gives `playing` (it can be paused), `loud` (it has sounds, from
   `sounds.ts`) and `pad` (its buttons on a phone, six at most to fit a row). P
   and M are taken by then, and L with levels. `shared` says two players have a
   finger each, so a second is no pinch (`input.ts`). Anything else should work
   with a mouse alone.
4. Look at it with `computer-pictures.mjs`, and write it a player in
   `computer-bots.mjs`. A game also goes by name in the README, Finder's note (`finderFiles.ts`) and `computer-games.md`;
   `desktop.test.ts` fails until it does.
5. Its rules, levels and what a tap does go in unit tests; at most one browser check, for real
   touches. The picking of checks needs nothing (know-how, `picking-checks.md`).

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

`know-how/computer-check.mjs` (`npm run check` picks its parts; know-how,
`computer-checks.md`), and unit tests beside the code. Touch and Safari: try them
in the iOS Simulator (`machines.md`). Speed on a real phone, and how the sounds
sound, can't be proved there: ask Alex to try them. Know-how's `machines.md` has what only a real iPhone showed, and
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
12. **The games**: their decisions are in [`computer-games.md`](computer-games.md).

## 9. Ideas not done yet

- A clack for each key.
- **A Wii banner of its own** (`themes.md`, section 3): a picture or short
  loop, not live 3D, or the Wii Menu would load three for everyone.
- Remembering the case colour.
- The piano's keys marked with their notes' names (C, D, E), as a third choice
  beside the computer keyboard's letters and none.
