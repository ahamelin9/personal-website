---
name: computer-desktop
description: "Computer's small desktop (menu bar, windows, icons, the programs in desktop/, what the Disk saves, typing on a phone, sounds) and the steps for adding a program or a game to it."
---

# Computer's small desktop

What runs on the screen of [`computer.md`](computer.md)'s 3D computer. The
games' own rules are in [`computer-games.md`](computer-games.md).

## 1. The small desktop

It looks like an early Mac's. `desktop/desktop.ts` is the menu bar, icons,
windows and power; it knows nothing of 3D. Its About window says only what is
true of it (Alex, 2026-12-28).

| File in `desktop/` | Holds |
|---|---|
| `desktop.ts` | The menu bar, icons, windows, starting and shutting down |
| `program.ts` | What a program is, and the `Disk`: the note, the painting, the best scores, those for each level, the levels, games left part way, the three last played, Solitaire's wins and whether the sound is off. Also `GAMES`, every game in its order |
| `save.ts` | Turning the `Disk` into text for localStorage (`computer-disk-v1`) and back, trusting nothing it reads |
| `levels.ts` | The level to start at, each level's best score, and the level select with its padlocks. `desktop.ts` opens it over the game |
| `daily.ts` | Which games have something new each day, whether today's is done, and the ribbon and star that say so |
| `launcher.ts` | Games: the tiles, Back, scrolling and its bar |
| `worldlist.ts` | The level select of a game with worlds: Mini Golf's and Frogger's |
| `courses.ts`, `worlds.ts` | Mini Golf's worlds and holes, and their pictures |
| `crossings.ts`, `hoppers.ts` | Frogger's worlds, crossings and endless rows, and how it all looks |
| `coins.ts`, `market.ts` | Where Frogger's coins lie, and the Market that takes them |
| `cast.ts`, `opponents.ts`, `think.ts` | Each game's five characters, the first screen that asks who is playing, and the search they think with |
| `board.ts`, `boardgames.ts` | Playing on a board (moves, dragging, Undo, turning round, saving), and the three games on one, with their pieces |
| `arcade.ts` | What the quick games share: the row along the top, keys, words over the picture |
| `shapes.ts` | Discs and slanted lines |
| `words/` | Word Processor's words, rules and themes, and what the Dictionary reads (`library.ts`). The words come down when either is opened, not with the desktop |
| `cooking/` | Cooking Alex, listed in [`computer-cooking.md`](computer-cooking.md) |
| `tunnel/` | Tunnel Hopper, listed in [`computer-tunnel.md`](computer-tunnel.md) |
| `pool/`, `cups/`, `hall/` | Pool, Cups, and the bets, places and shop they share, listed in [`computer-pool.md`](computer-pool.md) |
| `chain/` | Chain Reaction: its rules, how its opponents choose, its decks and chips, and the two pages over it |
| `fair.ts` | Whether a board of Mines can be won without a guess |
| `cards.ts` | Solitaire's cards as small pictures, each worked out once |
| `notes.ts`, `sounds.ts`, `voices.ts` | How a sound is written, every sound, and what each opponent and each of Frogger's characters says |
| `swipe.ts` | Reads a finger as swipes and taps, for Snake, Pac-Man and Frogger (one step a touch) |
| `pen.ts` | Drawing: boxes, buttons, small pictures, text |
| `wallpaper.ts` | The marble behind the icons, worked out once |
| `font.ts` | The pixel letters, drawn for it, and breaking lines |
| `notepad.ts`, `paint.ts`, `snake.ts`, `bricks.ts` (and its `walls.ts`), `mines.ts`, `pacman.ts`, `tetris.ts`, `solitaire.ts`, `invaders.ts`, `wordprocessor.ts`, `dictionary.ts`, `frogger.ts`, `skiing.ts`, `golf.ts`, `pong.ts` | The programs (and `checkers.ts`, `chess.ts`, `connect.ts`, the rules alone). Each keeps its rules in plain functions, apart from its drawing |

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
- **The whole screen for a game** (`isFull`, `desktop.ts`): only its window is drawn, in the
  middle of the 320×240, and the glass shows that part `full()` times as big (`crt.ts`), so its dots
  stay square at 1.2 times. `scene.ts` turns a press back into dots. A window near 4:3 gains the most.
  With the desk put away (`bare`, `scene.ts`) the view moves in on it too, by the same `closeUp`.
- **Typing on a phone**: a program with `keys` gets letters big enough for a thumb
  (`LetterPad`, `Computer.tsx`) on the page under the screen, or either side of it when
  the phone is sideways. They look like the ones the game draws on a laptop. The desk
  goes while such a program is in front, and the view moves in on its window
  (`closeUp`, `scene.ts`): the 3D keys are too small to type on, and in the way (Alex).
- **A program is moved on only while its window is in front** and the app has
  the keyboard focus, so a game waits while you use another app. Pausing lets go of the finger or mouse
  on it first, with an `up` far away (`GONE`), as a program that waits is told nothing. **A game that
  goes to where the press is has to pass over that one** (`isGivenUp`): the bat, the ship and the
  skier each jumped to the left (2026-12-30).
- **`anyhow.test.ts` plays every game in `GAMES` at random**, a new one too: it has to go on, stand still
  while paused, and draw only numbers. `RUNS=40 npx vitest run anyhow` looks ten times harder: do it for a new game.
- Nothing blinks, and the clock draws only as the minute changes. Sitting at
  it in a small window, or on a phone, nothing else moves either, and it rests.

- **Sounds** (Alex, 2026-12-30: "adding interactivity to it anywhere is great").
  Anything pressed should answer. What is heard all the time (`tick`, `open`,
  the invaders' feet) is short and soft, and a jingle is under a second or so.
  Each game has a tune as it starts (`goSnake`…), each world of golf and Frogger one
  (`TUNES`), and each opponent a voice (`voices.ts`), at the start and when
  tapped. `levels.ended` says whether a game ends in `over` or, past an earlier
  best, `best`. Nobody can hear them in the cloud: `computer-loudness.mjs` says how
  loud a new one is beside the old ones, on a phone too; then ask Alex.
- **What is put down sounds of what it is made of, as it lands** (Alex, 2026-12-30): a disc's clack
  is harder the more rows it fell (`disc-1` to `disc-6`), a wooden piece taps (`set`) or knocks one off
  (`take`), a card flicks (`card`) and goes up a scale on its way home (`home-1` to `home-13`), and a
  golf ball tocks as hard as it hit (`tock-1` to `tock-3`). `board.ts` plays it as the piece arrives, and
  a check, a crown or a win a moment after. They had all shared `land`, Tetris's thud.
- **Nothing only low**: a phone's speaker hardly plays what is under 400, so a low sound has a higher
  one on top (Alex, 2026-12-30). Below -30 dB on a phone in `computer-loudness.mjs` is too faint, but for the
  invaders' feet (`left`, `right`), which never stop.
- **Music** is a program's `music()`, so far only Tunnel Hopper's ([`computer-tunnel.md`](computer-tunnel.md), **Its music**). For another game: a hook of its own that comes
  back at the big moments, notes that fade (`plucked`), and something in the game for it to follow. Send Alex an mp3 of a
  whole game, not only the best part: that is how "too robotic" was found (2026-12-31).

## 2. Adding a program

1. Write `desktop/<name>.ts` with a `create…` function returning a `Program`
   (`program.ts` says what each part is for). Rules in plain functions, with
   tests in `programs.test.ts` (`arcade.test.ts`, `boards.test.ts` for a board).
2. Add it to `PROGRAMS` in `desktop.ts`, with an icon in `icons`. A game also
   goes in `GAMES` (`program.ts`), and in `LEVEL_GAMES` if it has levels.
   Games scrolls once there are over fifteen (`launcher.ts`). Its window may not
   reach the icons on the right; the tests check.
3. A game also gives `playing` (it can be paused, and counts back in), `steers` if a press only says which way to
   go, so it is taken during that count, `loud` (it has sounds, from
   `sounds.ts`) and `pad` (its buttons on a phone, six at most to fit a row). P
   and M are taken by then, and L with levels. `shared` says two players have a
   finger each, so a second is no pinch (`input.ts`). Anything else should work
   with a mouse alone. Something new in `Host` is optional or handed over by tests themselves, so test it through
   `createDesktop` too: `tones` once passed every test of the game and was never handed over by the desktop.
4. Look at it with `computer-pictures.mjs`, and write it a player in
   `computer-bots.mjs`. A game also goes by name in the README, Finder's note (`finderFiles.ts`) and `computer-games.md`;
   `desktop.test.ts` fails until it does.
5. Its rules, levels and what a tap does go in unit tests; at most one browser check, for real
   touches. The picking of checks needs nothing (know-how, `picking-checks.md`).
