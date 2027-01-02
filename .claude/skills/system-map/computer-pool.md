---
name: computer-pool
description: "Pool and Cups (and its Trick Shots, a tour of painted places), the two betting games on Computer's small desktop: how they play, the one wallet, bets, places and shop they share (desktop/hall/), their files, adding a place, a power or something to sell, how hard each opponent is, and decisions."
---

# Pool and Cups

Two games of skill against five characters, each in a place of their own, with made-up dollars
bet on them (Alex, 2027-01-01). What every game shares is in [`computer-games.md`](computer-games.md).

## 1. What they share: `hall/`

| File | What it does |
|---|---|
| `purse.ts` | The wallet, one for both: what they begin with, what a bet takes and pays, what is sold. `Disk.purse` keeps won, lost and what is bought, never a balance |
| `hall.ts` | The level select: a page of places, and a shelf for each kind of thing sold |
| `sitting.ts` | All round a game: the first screen with the five places and their bets, putting a bet down, two players, what is said along the top, asking before a game is left, the end and its money. More than one game at the same tables is `tabs`, and one played alone is `alone` |

- **There is always a way back**: the first place is free and pays for each ball or cup, and more for winning, so nobody
  waits a day or is stuck with nothing (Alex: "always have a free mode to play to earn money").
- **The places and their bets are on the first screen**, a card each, and the level select has them too. In the menu alone, Alex didn't find the bets (2027-01-02).
- **The character puts in double your bet**, so a win pays three times it. With equal bets the free place earned more than a table with a bet.
- **Both games' places open by winning**, as any level does. A bet needs the money for it too.
- **Two players** play for fun, with no money.
- **Menu and closing the window cost nothing**: the game is there to go on with, and a shot that is rolling is brought to its end first, so it can't be had again.
  **Starting another loses the bet**, so that asks first and says how much.
- **Don't raise a price or change an `id`**: Alex may have bought it.

## 2. Pool (`pool/`)

Eight-ball, nine-ball and a challenge of the day, a tab each on the first screen. `table.ts` is the balls rolling, `rules.ts` what a shot means, `brain.ts` how a character picks one, `looks.ts` the balls, cues and powers,
`designs.ts` the tables, `places.ts` the five rooms, `challenge.ts` and `days.ts` the day's.

- **Aim anywhere on the cloth, then pull the cue at the bottom back to the left and let go.** Left is Alex's (2027-01-02). The bar for it is at the left edge, powers and spin to its right, so that the pull starts where a thumb can go left (the same day). They are two moves so that lifting a finger never changes the aim.
- **Across the top is each player's seven**: those sunk, and a hollow for each to go (Alex, 2027-01-01).
- **Powers are earned, not bought**: for two in a row, or for a ball in the **golden pocket**, which moves. The characters use theirs too, and a tap on
  one beside them says what it is. **None may aim for you**: a magnet and a ghost ball did, and lining it up is the fun (Alex, 2027-01-02).
- **The golden pocket pays you too**, a fifth of the bet or $5, as gold looked like money to Alex. Not with two players.
- **A cue helps a little** (a longer line, more strength or spin); balls and tables are only for looks.
- **Tables are painted dot by dot, once** (`designs.ts`): a `wood` and a `cloth` that say the ink of each dot, and `moves` for what stirs.
  Plain colours were boring, and one for sale looked like the basement's own. Each place has its own design as well. Those with an `id` that
  begins `cloth-` were once only cloths.
- **Nine-ball** (Alex, 2027-01-02) is the same table, powers and bets with `nine` on the `Game`, and the balls from 10 up marked `in`. The lowest has to be hit first and has a ring round it;
  any ball that goes in after that is good, and the 9 wins at any time. Shorter than eight-ball, by about ten shots.
- **The challenge of the day** (Alex, 2027-01-02) is alone, with no bet, and can be tried until it is done: 3 stars in 3 tries, 2 in 7, and it pays once.
  A hint comes after 3. Each weekday has its own kind (`GOALS`), so it changes a lot but is soon learned. Cues don't help in it, so it is the same for everybody.
  - **A year of them is worked out ahead** and comes round again, so nothing needs looking after: `node .claude/skills/know-how/pool-days.mjs`
    (about three minutes) writes `days.ts`. It keeps only those a slightly shaky player does in one try out of two to seven. **Run it again after any change to how balls roll**;
    `pool.test.ts` plays all 371 and fails if one can't be done any more.

## 3. Cups (`cups/`)

`flight.ts` is the ball in the air, in the thrower's own directions, so both sides throw by the same numbers, and `hand.ts` the flick that throws it.
`rules.ts`, `brain.ts` and `places.ts` are as in Pool; `looks.ts` has the view and the cups, `balls.ts` the balls, `tops.ts` the tables.

- **Flick the ball up, as paper is tossed at a bin**: how quick it is says how far it goes, and its way is the ball's. At first its length counted,
  which felt like dragging (Alex, 2027-01-02). Quickness is hard to repeat, so what is ordinary for whoever plays is learned (`Disk.cups.arm`)
  and lands among the cups, and a miss says what was wrong with it. It is timed by when the finger was there (`event.timeStamp`), as a busy phone tells of it late.
- **A ball let go of up by the finger only ever goes up, over and down** (`climbOf`, `grab.ts`): what it is off by goes as it climbs. Brought back in a fifth of
  a second, it went down first and round in a little loop, which Alex saw as a spin (2027-01-02). A test follows it.
- **There is a floor and a wall**: one that missed bounces and rolls (`tumble`) while the game goes on. It used to fall through the ground (the same day).
- **Off the table takes two**, both balls in gives them back, and after three in a row **the next ball is on fire** and takes two, then it has to be
  earned again. It burned till a miss, and two cups every time was too easy (Alex, 2027-01-02). It hardly changes who wins, as the characters have it too.
- **Cups are put together again** by themselves at six, three and one, between turns only, so none moves as somebody aims.
- **A ball helps a little** (`grip`, the part of a near miss it puts right); cups and tabletops are only for looks. Every cup is a shape of its own
  (`wide` and `side`), but its mouth is as wide and as high on all of them, so none is easier; a test says so.
- **Tabletops are painted flat, once, and seen from any side** (`drawTop`), which is what lets the table turn.
- **With two players the table turns round between them**, what is behind it goes by, and a banner says whose turn it is (the same day). Nobody can throw meanwhile.
- **It is lemonade, grape soda, cocoa, slush and green tea** in them: the site is for families. Its name says no more than that.
- Against a character the view turns to your own cups as they throw.

### Trick Shots (`cups/tricks/`)

Cups' other tab (Alex, 2027-01-02, after the paper toss of the first phones with games): one cup, somewhere new each time, in twelve places.
`tour.ts` has what comes after what and what it pays, `toss.ts` the ball, `near.ts` and `far.ts` the places, `view.ts` how deep a picture is,
`tricks.ts` the playing and the picture. The flick (`grab.ts`), the banner and the paint box (`paint.ts`) are Cups' own.

- **A place is three cups that stand and a last one that somebody carries**, then a postcard. Five balls, a miss costs one and a place gives one back;
  the second time round only for no miss, or a good hand went on for ever (the bots).
- **The way of the flick is the game**, and the wind; how quick only has to be about right. With both as strict as in Cups, a casual player got one in three in.
- **The wind stays till the cup is in**, so a miss teaches something. It says which way and how much before the throw.
- **Money and the best are kept at each cup**, so closing the window loses nothing. A stamp pays once, a golden one (no miss) once more.
- **A carried cup can come up past the ball between two frames**, so the ball keeps whether it was `over` the rim. It went through before.
- **Any place once reached can be started from**; the others are greyed postcards. They are painted one a frame, as each takes 10 to 40 ms.
- `computer-bots.mjs tricks` (2027-01-02), cups in a tour: casual 7, better 20, good 76, for about $7, $26 and $142.

## 4. How hard they are

`WITS` in each `brain.ts`: how far off a throw or a shot goes, and how many they look at. They play by the same rules and flight as you do,
so nothing is made up. `node .claude/skills/know-how/computer-bots.mjs pool cups` (2027-01-01), wins in 100 for a better player:
Pool about 86, 67, 56, 47 and 36 (2027-01-02, with `GAMES=70`; the usual 24 can be ten either way); Cups 96, 86, 78, 62 and 49, and
a casual one 88, 78, 59, 45 and 28, with the flick (the bots flick too, off by a part of how quick and by some degrees: a guess at a person).
Nine-ball (`nine`, 2027-01-02, 60 games each) is closer, as luck can sink the 9: about 58, 70, 62, 55 and 35.

## 5. Adding to them

- **Something to sell**: a row in that `looks.ts`, with an `id` never used before. Tests check that prices climb.
- **A power**: `POWERS` in `pool/rules.ts`, what it does in `giftOf` or `settle`, when a character uses it in `brain.ts`, and its picture in `looks.ts`.
- **A cup or a ball**: a row with what paints it, a dot at a time. Look at it at the size it is played at, not only large.
- **A table** of Pool: a `Design` in `pool/designs.ts`. A cloth may not be the colour of a ball (a test says so), and what is on it stays faint.
- **A place for Trick Shots**: a `Stop` in `near.ts` or `far.ts`, painted once by `paint`, with what stirs in `live`. Each spot says how large a cup is there and, off the ground,
  how `wide` what it stands on is; tests check that every cup can be seen and sunk, and
  `cups-places.mjs` (know-how) shows them all in a few seconds. A new one goes last, as `stamps` and `been` are kept by number.
- **Another game with bets**: `createSitting` does all but the game (`cups/cups.ts` is the shorter example), then
  what it keeps in `program.ts` and `save.ts` ([`computer-desktop.md`](computer-desktop.md)).

**Ideas not built**: a secret trick shot in each place of Trick Shots (off the arcade machine, through the arch), with a stamp of its own;
days in a row at Pool's challenge, with a cue for seven.
