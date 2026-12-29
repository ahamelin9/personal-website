---
name: computer-games
description: "Computer's games (Snake, Bricks, Mines, Pac-Man, Tetris, Solitaire): rules, levels, scores, saved games, how levels work in the code, and changing how hard one is."
---

# Computer's games

The rules, levels, points and saved games of the games on Computer's small
desktop, and why each is as it is. The desktop itself, and adding a program to
it, are in [`computer.md`](computer.md).

## Contents

1. [What a player sees](#1-what-a-player-sees)
2. [Each game](#2-each-game)
3. [How levels work in the code](#3-how-levels-work-in-the-code)
4. [Changing how hard a game is](#4-changing-how-hard-a-game-is)
5. [Decisions](#5-decisions)

## 1. What a player sees

- The **level select** is a grid with a small picture of each level. Those not
  reached yet are in grey with a padlock, and don't start. It opens from the
  four-tile button in the game's title or the toolbar, the Level button on the
  first screen, L, or the game's menu. It pauses the game under it, and Back
  returns to that.
- It says what ends the level marked ("To pass level 2: eat 10 apples"), and
  each game counts that down as it is played ("7 apples to go"). The best score
  is in that place when nothing is being played; Tetris has room for both.
- Under each level is the best score of a game begun there, however far it got.
- **A game opens at level 1**, however far anyone has got. One picked in the
  level select is where it starts, after a game over too, until its window is
  closed. The score starts at 0.

## 2. Each game

After the last arrangement the levels go round again.

- **Bricks**: a wall from `WALLS`, drawn in letters, seven rows at most; # is
  silver and takes two hits. A brick may drop a prize: W a wider bat, B another
  ball, S slower balls (`LUCK`, `LASTS`). Clearing a wall gives a life back, up
  to three.
- **Pac-Man**: a maze from `HALVES`, its colour and its fruit. All share the
  rows round the ghosts' house. The tests refuse a dead end, an open square of
  four, or a dot out of reach. One more life comes at 5,000 points (`EXTRA`).
- **Snake**: walls from `WALLS`, and a short snake again at each level. Eight
  apples, and two more each level up to twenty (`applesAt`). The row it starts
  along stays clear; the tests refuse dead ends. An apple is worth ten points
  for going straight there, down to one for a long way round (`pointsFor`),
  counted in squares round the walls, so neither the pace nor a wall costs
  points. `paceOf` stops at twelve squares a second.
- **Tetris**: the pieces' colours and the speed. A game picked at level 3 or
  later begins with messy rows, two and then one more a level, up to five, a
  quarter of the well. Going up in a game adds none. Ten rows end a level: the
  game stops to say so and counts 3, 2, 1, a second each. Space drops a piece on
  a keyboard; there is no button for it.
- **Mines** has no levels: its best time would mean nothing across sizes.
  `fair.ts` plays each board out before it is used, trying every way the mines
  could lie along the edge. About one in seven would need a guess, and is laid
  again, in a few milliseconds at most.
- **Solitaire**: drag a card, or tap it and it goes where it best fits. A card
  has to cover a third of a pile's width to land there. Undo goes all the way
  back. With every card open it finishes by itself. A game left part way is
  there next time (without its Undo). New asks first: new cards, the same
  again, or Cancel. A win says how long it took and the fastest so far. The clock
  runs from the first move while the window is in front, stops after a minute
  untouched, and goes on through Same cards, so knowing the cards is no help. It
  isn't shown during the game. A game kept from before the clock is never timed.

## 3. How levels work in the code

A game with levels:

- makes a `createLevels` (`levels.ts`) for its first screen, state `waiting`;
- calls `begin()` as a new game is made, `startAt` when a level is picked,
  `reach` as one begins, and `score` with its points. Only the furthest reached
  is saved;
- hands the desktop its `levels`: how to start one, what ends it (`goal`, a few
  words for a given level), and a small picture of each, 26 by 30 dots at most,
  so ten fit in Tetris's narrow window.

What is read back from the browser is checked first (`save.ts`, `readGame`). A
new kind of best score that is always at least the old one needs no reset:
Snake's went from one point an apple to between one and ten.

## 4. Changing how hard a game is

- **Look at everything that counts by the number you change.** Snake's pace
  went up with each apple, so going from eight apples to twenty put most of
  level 7 at fifteen squares a second. The tests passed, and so did a bot, which
  has no reflexes to outrun (2026-12-29).
- **Measure before and after**, with players that make mistakes:

  ```bash
  node .claude/skills/know-how/computer-bots.mjs           # Snake, Bricks and Pac-Man
  node .claude/skills/know-how/computer-bots.mjs snake     # one of them
  ```

  They compare one version with another. They can't say how hard it feels: ask
  Alex, who plays on a phone.
- **See it** with `computer-pictures.mjs`: any game, at any level, after any
  keys, in one picture, without sitting down at the 3D computer.

## 5. Decisions

All Alex's, 2026-12-29, mostly from playing on a phone.

1. **Levels that change the arrangement, a choice of where to start, and
   padlocks on those ahead.** Unless one is picked it is level 1: a game used to
   open where it was left, and someone handed the phone would get level 7. The
   choice was ◀ ▶ arrows on the first screen at first; Alex looked for a button
   and a grid, so there is one way to pick, and it can be reached mid-game. A
   level ahead shows its picture in grey: something to play towards.
2. **Say what ends a level, and count it down.** Alex couldn't tell whether
   Snake meant filling the screen.
3. **Tetris stops at a new level**, for a full three seconds: it had gone
   straight on, with nothing to say so. It got its messy rows because its
   levels looked like no more than new colours; seven rows looked too hard, so
   five at most.
4. **No Drop button**: a thumb hit it by accident.
5. **Solitaire** came with the levels: the other games are about being quick,
   and it needs no keys. No clock shows, as it is the one with no hurry.
6. **A score has to be able to differ.** Snake's was one point an apple, so
   everyone who passed a level had the same. Bricks' was left alone: with few
   lives, how far you get is the score.
7. **Lives can be won back in Bricks**, and Pac-Man's extra one comes at 5,000,
   not 10,000, which was about level five.
