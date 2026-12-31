---
name: computer-tunnel
description: "Tunnel Hopper, the endless game on Computer's small desktop: how it plays, its files in desktop/tunnel/, how a tunnel is drawn and laid, adding a theme, a character or an outfit, its shop and prices, how hard it is, the tunnel of the day, its music and sounds, and decisions."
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
- **Whoever shoots** comes in now and then, says who it is and what it does, and takes from one shot to six: a beam that is there all at once, or
  something thrown that takes a second or more to reach you. The lane it will hit is red from the moment it aims, always for 0.8 seconds
  or more. Not in the first 2,000 feet or so. **No two do it the same way** (Alex, 2026-12-31, when all ten had two lasers); a test compares them.
- **The score is feet.** Another of the ten themes every 5,000, about 45 seconds at first, shuffled, and none again until all have been
  seen. Most have a twist, said as you come in: ice slides, the sea floats, the castle is dark, the clock tower turns by itself. No levels: it is the one game that is only endless.
- **Daily** is one tunnel for the whole day, the same for everyone, however often it is tried (Alex, 2026-12-31). 5,000 feet in it, one theme, gets its star in Games and
  25 coins, once a day. Its best is kept apart from the furthest (`disk.daily.tunnel`), as a tunnel can be learned. It is a tab on the first screen, and a button after a game.
  It is worked out from the date (`tunnelOf`), so there is nothing to look after, and begins with the next theme each day, so all ten get their turn.
- **Coins** are for its own shop, apart from Frogger's: eight characters who each hop a little differently, and ten outfits, which are only for looks
  and fit anyone. The shop's button is on the first screen and after a game, yellow when there is something you can buy. The arrows on the first screen change who hops.

## 2. Files, in `desktop/tunnel/`

| File | Holds |
|---|---|
| `tunnel.ts` | The program: keys, finger, mouse, sounds, words over it |
| `play.ts` | The rules: hopping, landing, posts, whoever shoots, coins. Every number that is a matter of feel is at the top |
| `track.ts` | Laying the rows, for ever, and how hard and how quick it is so many rows in |
| `themes.ts` | The themes, all data, and what is where in a tunnel of any shape |
| `draw.ts` | The picture |
| `foes.ts` | Who shoots, what, how many times and how it comes: all data (`Shooter`) |
| `art.ts` | Small pictures as ink numbers |
| `people.ts` | Who hops, what they wear, their prices and what they do (`Gift`), and how a figure is put together |
| `airs.ts` | A tune for each theme and one for the first screen: all data |
| `band.ts` | Plays them, and follows the game |
| `shop.ts` | The shop, opened by the host's `pick()` through `Program.shop` (so no button calls it Levels) |

- **Round a tunnel is counted in tiles** (`u`), from the left of the floor, whatever its shape. `angleAt` and
  `roundTo` turn that into an angle and back, which is how you come into the next tunnel at the same side.
- **One lane always holds** (`path`), and moves over one tile at most from a row to the next, with both there as it does. All
  else is laid round it, so the rest can be as wild as it likes. A test walks 4,000 rows of six tracks.
- **The same dice lay the same tunnel**, whoever looks how far ahead: only laying rows throws them, and the order of the themes has dice of its own. Daily depends
  on it, and a test compares. Changing how rows are laid changes that day's tunnel once, which is no harm.
- **The picture is worked out dot by dot**: for each angle from the eye, how far the wall is (`look`, once a frame), then each dot
  is only a sum and a few lookups. It costs the same whatever is in sight: 3 to 4 ms a frame here. The eye is a
  little over the middle (`OVER`): from the middle, you hid your own shadow.

## 3. Adding a theme

An entry in `THEMES`: its sides and tiles (24 round at most), inks from far to near, the post, whoever shoots, a tune, and
`sky.paint` for what is seen through the holes. What to look at in a picture of it:

- a hole must look like nothing at a glance: the sky far from the tiles in brightness;
- the grey shadow and the red lane have to show on both sorts of tile (on black, the shadow is slate);
- no tile green with yellow, or it looks like a spring.

A `twist` is numbers for `play.ts`, `track.ts` and `draw.ts` to read, and the words to say. If it moves you, `comesRoundTo` has to
know, or the shadow is wrong: a test lands everyone in every theme and compares.

It needs a tune too, under the same `id` in `airs.ts`: a test says so, and that each bar begins on a note of its chord.

**Whoever shoots** is an entry in `foes.ts`: a sound of its own as it comes in (`comes`), `shots` (the lanes of each, counted from yours), how long it aims, and `beam` or `throws`, which can
curve in, sway, or hunt you. A test stands still for each, to be hit, and dodges each with a third of a second to see it, not to be.

**A character** is a head, the colours of the body they share, and a `Gift`. **An outfit** is a hat, set on `brow` rows up each head, or
something on the back. All rows are 15 wide unless they stick out, up to 23. An `id` never changes and a price never goes up: the disk
keeps what was bought by `id`, and what is left is what was earned less today's prices.

## 4. How hard it is

`node .claude/skills/know-how/computer-bots.mjs tunnel`: 60 runs each of three people. On 2026-12-31 the middle one got
4,700 feet for a first time (41 s), 7,700 for a fair player and 8,700 for a good one, and the best over 25,000. Someone who always goes for the
nearest tile hardly ever falls, so a fall is a slip, not bad luck. They can't say how the finger feels
(`DOTS`, dots of finger to a tile): ask Alex.

`tunnel:each` tells the themes apart and `tunnel:cat` hops as the cat. Prices follow how much further each got, 2026-12-31: a run finds 15 to 30 coins,
so the penguin takes about two and the phoenix eight. The cat, at first 45, got further than anyone but the phoenix. Ice
ended runs two or three times as often as the rest, so its slide was made shorter.

## 5. Its music

Alex, 2026-12-31: more intense the further you go, and in a different way when an enemy appears.

- **The hook** (`HOOK` in `airs.ts`: hop, hop, leap, and down again) is what makes ten tunes one game. It opens the first screen's tune and every tunnel, each in its
  own scale and sound, brings the music back once whoever shot has gone, and is the end (`tunnel-over`, `tunnel-best`). A new tune goes after it; don't write another hook.
- **Your best**: over the last 600 feet to it the music rises (`closing`), and passing it is the hook with bells (`cheer`).
- **Further**: quicker all the time (`tempoAt`, about 108 beats a minute to 150), and one more part at each of `MORE`: 1,000 feet, 2,500, 5,000, 8,000
  and 12,000. Most runs end before 9,000, so most of it has to come early.
- **Somebody who shoots**: the tune is gone. A roll as they come in, then a bass going round (`hunt`, another in each theme), stabs that belong to no key, and
  a siren that climbs with every shot. When they go, the hook, and the tune begins again. Dazed, it is dull and far off, with a heartbeat.
- **Played, not beeped** (Alex: the first try was "too robotic"): every note dies away like a string (`plucked`), long ones tremble, the beat is leant on, a few
  come thousandths late, a square has a triangle with it, and another instrument has the tune every other time through. Only the hunt is meant to buzz.
- **All of it changes on a beat**, so nothing is cut in two. Pause, 3-2-1 and the end are silent.
- **Coins in a row climb the chord, and a hop is a note of it** (`tones`), so they never clash with the music. A new tunnel's jingle is only for when the music is off.
- **The first screen's stops after three times through** until something is pressed, for whoever has walked away.
- **The note beside Shop, or N, turns only the music off** (`disk.tuneless`), for playing to music of your own.
- **How it is played**: a program's `music()` hands over a `Band`, and `speaker.ts` asks it for a sixteenth at a time, 0.18 seconds ahead, so a slow
  frame isn't heard. Another game can have music the same way. The record in the room is quiet meanwhile.
- **Hear it** with `computer-music.mjs`, which makes an mp3 to send Alex, and with no folder says how loud each part is: on a phone, -24 to -31 dB for
  music and -15 to -22 for what has to be heard over it.

## 6. Decisions

1. **Only endless** (Alex): it sets it apart, as every other game has levels.
2. **Always hopping, steering at any moment** (Alex), and not lanes to swipe between, which would be the usual kind of runner.
3. **5,000 feet to a theme, not 10,000**: most runs are over in a minute or two, and would never see a second.
4. **A tile that breaks gives half a hop**: one that only fell away after would change nothing, as nobody lands twice.
5. **Our own name and characters**, like everything on the small desktop.

**An idea not built**: a count of days in a row on the Daily tab, with an outfit that only seven of them win.
