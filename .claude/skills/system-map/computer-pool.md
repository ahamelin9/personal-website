---
name: computer-pool
description: "Pool and Cups, the two betting games on Computer's small desktop: how they play, the one wallet, bets, places and shop they share (desktop/hall/), their files, adding a place, a power or something to sell, how hard each opponent is, and decisions."
---

# Pool and Cups

Two games of skill against five characters, each in a place of their own, with made-up dollars
bet on them (Alex, 2027-01-01). What every game shares is in [`computer-games.md`](computer-games.md).

## 1. What they share: `hall/`

| File | What it does |
|---|---|
| `purse.ts` | The wallet, one for both: what they begin with, what a bet takes and pays, what is sold. `Disk.purse` keeps won, lost and what is bought, never a balance |
| `hall.ts` | The level select: a page of places, and a shelf for each kind of thing sold |
| `sitting.ts` | All round a game: the first screen, putting a bet down, two players, what is said along the top, asking before a game is left, the end and its money |

- **There is always a way back**: the first place is free and pays for each ball or cup, and more for winning, so nobody
  waits a day or is stuck with nothing (Alex: "always have a free mode to play to earn money").
- **The character puts in double your bet**, so a win pays three times it. With equal bets the free place earned more than a table with a bet.
- **Both games' places open by winning**, as any level does. A bet needs the money for it too.
- **Two players** play for fun, with no money.
- **Leaving a game with a bet on it loses the bet**, so it always asks first and says how much. Closing the window doesn't: it is there next time.
- **Don't raise a price or change an `id`**: Alex may have bought it.

## 2. Pool (`pool/`)

Eight-ball. `table.ts` is the balls rolling, `rules.ts` what a shot means, `brain.ts` how a character picks one, `looks.ts` what is sold,
`places.ts` the five rooms.

- **Aim anywhere on the cloth, then pull the cue at the bottom back and let go.** They are two moves so that lifting a finger never changes the aim.
- **Across the top is each player's seven**: those sunk, and a hollow for each to go (Alex, 2027-01-01).
- **Powers are earned, not bought**: for two in a row, or for a ball in the **golden pocket**, which moves. The characters use theirs too.
- **A cue helps a little** (a longer line, more strength or spin); balls and cloths are only for looks.

## 3. Cups (`cups/`)

`flight.ts` is the ball in the air, in the thrower's own directions, so both sides throw by the same numbers. `rules.ts`, `brain.ts`,
`looks.ts` and `places.ts` are as in Pool.

- **Flick the ball up**: how long it is, not how quick, says how far it goes, as quickness is hard to repeat on a phone. Held too long, the hand shakes.
- **Off the table takes two**, both balls in gives them back, three in a row is **on fire** and each takes one more till a miss.
- **Cups are put together again** by themselves at six, three and one, between turns only, so none moves as somebody aims.
- **A ball helps a little** (`grip`, the part of a near miss it puts right); cups and tabletops are only for looks.
- **It is lemonade, grape soda, cocoa, slush and green tea** in them: the site is for families. Its name says no more than that.
- The view turns to your own cups as they throw. With two players it stays, as whoever throws holds the phone.

## 4. How hard they are

`WITS` in each `brain.ts`: how far off a throw or a shot goes, and how many they look at. They play by the same rules and flight as you do,
so nothing is made up. `node .claude/skills/know-how/computer-bots.mjs pool cups` (2027-01-01), wins in 100 for a better player:
Pool about 80, 73, 58, 55 and 28; Cups 81, 71, 51, 42 and 24. Pool's run is short, so it can be ten either way.

## 5. Adding to them

- **Something to sell**: a row in that `looks.ts`, with an `id` never used before. Tests check that prices climb.
- **A power**: `POWERS` in `pool/rules.ts`, what it does in `giftOf` or `settle`, and its picture in `looks.ts`.
- **Another game with bets**: `createSitting` does all but the game (`cups/cups.ts` is the shorter example), then
  what it keeps in `program.ts` and `save.ts` ([`computer-desktop.md`](computer-desktop.md)).
