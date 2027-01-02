---
name: computer-worlds
description: "Frogger and Mini Golf, the two of Computer's games with worlds: their worlds, creatures, coins and the Market, endless mode, the ninth holes, ghosts, and adding a crossing, a character, a hole or a world."
---

# The games with worlds: Frogger and Mini Golf

Both show their worlds in a list, one open at a time (`worldlist.ts`). What every game shares is in
[`computer-games.md`](computer-games.md), the two players of Mini Golf included.

## 1. Frogger

**It is good as it is** (Alex, 2026-12-30, after the coins and the Market). Alex will play on and say if
anything should change, so ask before adding to it.

Nine worlds of five crossings, three of them only for coins, each taller than the window, so the view goes up along
with you (Alex, 2026-12-30). A plan in `crossings.ts` is a letter a row, and the rows are laid by a seed, the
same every time. Each world brings one thing: a goose, ice that slides you one further, trains with a
warning, currents, stars that fade, platforms that drift both ways; and in those from the Market, gates that
drop, fairy rings that carry you ahead, and lasers. Each of the last three gives a warning first.

- **Any dry square of the far side is home.** There were five small homes; Alex reached the grass
  beside one and lost, which felt wrong.
- A **creature** lives on some of the grass (Alex: "come at you to attack"). It wakes when you are on
  its grass, hops after you, always more slowly than you can, and never leaves it. After a loss you start from the last
  grass with nobody living on it.
- Finishing a world wins somebody to hop as (`HOPPERS`): another look, hop and cheer, and no other
  difference, so scores stay fair.
- **Coins** (`coins.ts`; Alex, 2026-12-30) lie off the easy way, some ride on a log, and a gem worth five
  lies where a creature lives: going for one is a risk you choose. They are yours at once, even if you lose, come back
  each game, and never add to the score.
- **The Market** (`market.ts`) sells three worlds and six characters. What was free stays free: locking
  it would feel like losing it. A first press shows what something is, and Buy is a press of its own.
  The disk keeps all the coins ever found and the `id`s bought, and works out what is left, so two tabs
  can be put together: **never raise a price or change an `id`**, or a player loses coins or what they bought. A crossing holds about ten coins, so half
  of them buys the first character in five crossings and the Castle in fifteen.
- **Endless** lays rows for ever, harder as it goes, a stretch of one world that is yours and then another. The view creeps on, there is
  one life, and the score is the furthest row.
- A tap hops on, and a swipe is one hop however long, as in Crossy Road: reading one finger as many
  turns, as Snake does, hopped Alex several squares at once.
- To add a crossing or a world, change `WORLDS` and `LOOKS`; to sell somebody, add to `HOPPERS` with `sold`. The Market shows three to a row and
  has no room for a fourth row. Mind the ground's colour: the frog is lime (`frogger-crossings.mjs` shows them all). The tests play every crossing, and endless mode
  from three seeds, to prove there is a way over. `computer-bots.mjs frogger:careful` (or `hurried`, `greedy`, `endless`) says how hard,
  and what it pays. A bot that stops at a wall without losing a life is lost, not beaten.

**An idea not built**: a daily crossing, the same for everyone that day, with a gem for finishing it. Alex liked it
(2026-12-30) but wants to play the game as it is first.

## 2. Mini Golf

Seven worlds of nine holes (`courses.ts`, Alex, 2026-12-30). The
Park is plain; each other world brings its own thing: a tide, ice, launch pads and lava,
ghosts, bouncy buttons and windmills, planets and wormholes. Its level select is a list of the worlds
with a picture of each, one open at a time to show its holes (`worlds.ts`, on the list it shares with Frogger, `worldlist.ts`). Every world
is open from the start, and its holes one after the other. The world keeps the
best round, a hole the fewest strokes. After the ninth comes the next world.

- The **ninth is a final** (Alex: like the last boss in Mario): bigger than the window (`BIG`),
  asking for all its world has taught. It isn't zoomed out, as the ball would be too
  small to see: the view shows the cup, goes back to the ball and follows it, with a small map.
- A **ghost** (`haunt`; a crab, a robot or an alien in later worlds) comes for a ball that lies
  still for `PATIENCE` seconds and throws it, at no stroke. Never before the first stroke, so there is time to look.
- **To add a hole**, run `computer-bots.mjs golf:3` (its world; `golf:last` for the finals): it says what a good and
  a poor hand take, for the par, and whether a ball can get stuck or out. A gap
  narrower than the ball traps it.
- Press anywhere, pull back and let go. A thumb slips as it lifts, so the pull is taken from just before (`SLIP`).
- There are no lives: a hole is worth 100 at par, less for each stroke over.
- A gate that slides has to leave the ball room at both ends, or it squeezes it
  through a wall (tested, and `stepGolf` puts back a ball that ever gets out).
