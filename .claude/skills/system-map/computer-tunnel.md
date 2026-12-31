---
name: computer-tunnel
description: "Tunnel Hopper, the endless game on Computer's small desktop: how it plays, its files in desktop/tunnel/, how a tunnel is drawn and laid, adding a theme, how hard it is, decisions, and what is still to be built (more themes, the shop, characters, outfits)."
---

# Tunnel Hopper

An endless run round the inside of one tunnel after another (Alex, 2026-12-31).
What every game shares is in [`computer-games.md`](computer-games.md).

## 1. How it plays

- **You hop by yourself, on and on, and only steer**: round the floor, up a wall and over the
  ceiling, and the tunnel turns so that wherever you are is the floor. A finger pulls you along with it, from
  anywhere on the screen; keys turn at one pace, and a mouse more the further it is from the middle.
- **Your shadow is where you will come down**, not under you, and grows as you do: grey on something, red on nothing. It is what makes hopping
  fair, as nothing else says how far a hop goes. A yellow ring was too distracting (Alex, 2026-12-31). A landing just beside a tile still holds (`KIND`).
- **Tiles**: most hold, arrows throw you high, a cracked one gives half a hop and is gone.
- **Falling ends it. A post or a laser only dazes** (stars round your head, four seconds); another while dazed ends it.
- **Whoever shoots** comes in now and then for six seconds, aims down the lane you are in, shows it in red for
  most of a second, then fires. Not in the first 2,000 feet or so.
- **The score is feet.** Another theme every 5,000, about 45 seconds at first, shuffled, and none again until all have been
  seen. No levels: it is the one game that is only endless.
- **Coins** are kept (`disk.tunnel.earned`), apart from Frogger's, for the shop to come.

## 2. Files, in `desktop/tunnel/`

| File | Holds |
|---|---|
| `tunnel.ts` | The program: keys, finger, mouse, sounds, words over it |
| `play.ts` | The rules: hopping, landing, posts, whoever shoots, coins. Every number that is a matter of feel is at the top |
| `track.ts` | Laying the rows, for ever, and how hard and how quick it is so many rows in |
| `themes.ts` | The themes, all data, and what is where in a tunnel of any shape |
| `draw.ts` | The picture |

- **Round a tunnel is counted in tiles** (`u`), from the left of the floor, whatever its shape. `angleAt` and
  `roundTo` turn that into an angle and back, which is how you come into the next tunnel at the same side.
- **One lane always holds** (`path`), and moves over one tile at most from a row to the next, with both there as it does. All
  else is laid round it, so the rest can be as wild as it likes. A test walks 4,000 rows of six tracks.
- **The picture is worked out dot by dot**: for each angle from the eye, how far the wall is (`look`, once a frame), then each dot
  is only a sum and a few lookups. It costs the same whatever is in sight: 3 to 4 ms a frame here. The eye is a
  little over the middle (`OVER`): from the middle, you hid your own shadow.

## 3. Adding a theme

An entry in `THEMES`: its sides and tiles (24 round at most), inks from far to near, the post, whoever shoots, a tune, and
`sky.paint` for what is seen through the holes. What to look at in a picture of it:

- a hole must look like nothing at a glance: the sky far from the tiles in brightness;
- the grey shadow and the red lane have to show on both sorts of tile.

## 4. How hard it is

`node .claude/skills/know-how/computer-bots.mjs tunnel`: 60 runs each of three people. On 2026-12-31 the middle one got
4,700 feet for a first time (41 s), 7,700 for a fair player and 8,700 for a good one, and the best over 25,000. Someone who always goes for the
nearest tile hardly ever falls, so a fall is a slip, not bad luck. They can't say how the finger feels
(`DOTS`, dots of finger to a tile): ask Alex.

## 5. Decisions

1. **Only endless** (Alex): it sets it apart, as every other game has levels.
2. **Always hopping, steering at any moment** (Alex), and not lanes to swipe between, which would be the usual kind of runner.
3. **5,000 feet to a theme, not 10,000**: most runs are over in a minute or two, and would never see a second.
4. **A tile that breaks gives half a hop**: one that only fell away after would change nothing, as nobody lands twice.
5. **Our own name and characters**, like everything on the small desktop.

## 6. Still to build

Alex said yes to all of it on 2026-12-31, after trying the first part:

- seven more themes: jungle, undersea, haunted castle, neon city, volcano, clockwork, inside a computer, some with a twist as ice has;
- a shop for the coins: eight characters, each hopping a little differently, and ten outfits that fit any of them;
- an idea for later: a tunnel of the day, the same for the whole day, with its own best and the Daily ribbon.
