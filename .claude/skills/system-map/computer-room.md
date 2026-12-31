---
name: computer-room
description: "The room round Computer: desk, plants, windows and seasons, the time of day and the wall clock that changes it, the drawer of watches, the piano (its sounds, sheet music, song search), what is hidden, and adding something to it, a watch included."
---

# Computer's room

The boho study the 3D computer stands in: a maple desk, a lot of plants, a
white piano you can play, and windows on a countryside in the season it really
is, at sunrise, by day, at sunset or by night. Built 2026-12-28. The computer itself is in [`computer.md`](computer.md).

## Contents

1. [What is where](#1-what-is-where)
2. [The files](#2-the-files)
3. [How it works](#3-how-it-works)
4. [Outside](#4-outside)
5. [The piano](#5-the-piano)
6. [What is hidden](#6-what-is-hidden)
7. [Adding something](#7-adding-something)
8. [Decisions](#8-decisions)

## 1. What is where

As seen sitting at the desk:

- **On the desk:** a snake plant, CDs and floppies on the left; a brass lamp,
  a spider plant and a mug on the right. The watches are in its top drawer.
- **Back wall:** the window with plants on its sill and one hanging by it, a
  shelf of books and trailing plants, macramé, a print of the
  season, and over the computer the wall clock, which is a watch's face. A monstera in the right corner.
- **Right wall:** the piano, a Roland FP-30X like Alex's own, with its bench.
  Prints of an airliner (Planes) and a toucan (Field Guide) over it.
- **Left wall:** a second window, a print of Saturn (NASA News), a linen sofa
  with pillows and a throw.
- **Behind the visitor:** a panelled door, and a bookcase of books, records and a
  basket, with a record player and pampas grass on it. A woven rug on the floor.

## 2. The files

In `src/components/Apps/Computer/`, all loaded with `scene.ts`:

| File | Holds |
|---|---|
| `house.ts` | Where the walls and windows are |
| `furniture.ts` | How furniture is made: boards, cushions, books, soft shadows; the door, the bookcase and the sofa |
| `room.ts` | The desk, walls, windows, lamp and what is on them; what melts out of the way; the wall clock; dusk; what a click on a hidden thing does (`tap`) |
| `outside.ts` | The countryside: hills, castle, mill, treehouse, woods, sky, and each season's weather and things |
| `clay.ts` | How that is modelled and painted: `createClay` joins shapes into one mesh, `clayMaterial` lights them |
| `passers.ts` | What crosses outside when it is sent for |
| `season.ts` | Which season a date is in. Pure, with tests |
| `hours.ts` | The time of day and how the sky gets from one to the next, where hands point, the Morse, which watch is worn, and where boxes go in the drawer. Pure, with tests |
| `watches.ts` | The watches: `WATCHES`, a row to each, saying which parts it has |
| `watchParts.ts` | The parts: hands, dials, cases, bands, any of which goes with any other |
| `watchmaker.ts` | Puts one together, on its band for its box or bare for the wall |
| `drawer.ts` | The desk's top drawer: how it slides, and the boxes in it |
| `seasonArt.ts` | The four season prints |
| `music.ts` | Notes, how a string sounds, the letters that play them, the record's tune, and hearing a tune played. Pure, with tests |
| `pieces.ts` | The sheet music, written out as text, and following along as it is played. Pure, with tests |
| `score.ts` | Draws it: clefs, notes, beams, ties, on any canvas. Used by the stand's pages and the strip |
| `abc.ts` | Reads a folk tune written in ABC into the same shape: triplets, repeats, endings, keys. Pure, with tests |
| `songs.ts` | The songs people know, in ABC, and finding one. Pure, with tests |
| `folkTunes.ts`, `TuneSearch.tsx` | The search of The Session, and the tunes kept |
| `grand.ts`, `grand/` | The recorded piano, a file to a note, named by its MIDI number |
| `SheetMusic.tsx` | The strip of music over the keys, and the visitor's own picture. Loaded on going over to the piano |
| `plants.ts` | Every plant: `leaf` is one bent sheet, and each function puts a whole plant in a batch |
| `piano.ts` | The piano, its keys that go down, stand, pedals and sheet music |
| `roomArt.ts` | Drawn pictures: wood, cloth, basketwork, the backs of books, the framed prints, rug, macramé, record, floppies |
| `studio.ts` | The lights, by day, by night and with the sun low (`DAY`, `NIGHT`, `LOW`), and what shiny plastic reflects |
| `palette.ts` | `ROOM_COLOURS`, `OUTSIDE`, `SEASON_COLOURS`, `GOLDEN` (sunset and sunrise), `WATCH_COLOURS` |

## 3. How it works

- **Units are key widths** (19 mm), as in the rest of the scene. The desk's
  top is y = 0 and the floor is `HOUSE.floor`.
- **Walls face inwards only**, so from behind there is nothing there.
- **What is in the way melts.** Each group of things has a rule, `between` (it
  stands between the eye and the computer) or `onWall` (the eye is behind that
  wall). `lookFrom` applies them for each picture, and `melt` fades them over a
  moment, so nothing rests half gone. It asks for one more picture after its
  last step: what is in the way is only known once a picture is drawn, and with
  reduced motion that one step is all of it (plants once stayed gone that way). It fades dot by dot (`melting`), which
  needs no see-through sorting. Its shadow stays.
- **It opens on the site's own light**: `Computer.tsx` reads the page's
  `color-scheme`, which `tokens.css` sets however dark was turned on, and calls
  `setNight`. The wall clock then changes the room only, never the site, until
  the app is opened again or dark mode is switched (Alex, 2026-12-31).
- **A time of day is three numbers** (`Sky` in `hours.ts`): `dusk`, how dark;
  `gold`, how low the sun is; `rise`, whether that is it coming up. Sunset and
  sunrise have colours of their own (`GOLDEN`), as halfway between day and night
  is only grey. `lampsAt` is what is lit whenever it isn't day: windows, bulbs in
  the trees, fireflies, the desk lamp.
- **By day the lamp, its glow and the screen's light are switched off
  altogether**, so they cost nothing then. The inside of the lamp's shade is not
  lit by anything, so `setSky` gives it its colour: lit, off by day, and off in
  the dark, when it has to be near black or it looks lit.
- **The lamp's light is a pool, on purpose**: its shade aims it at the keyboard,
  and only a weak glow goes the rest of the way round. With it off, what is left
  on the desk is the screen's light and the moon's.
- **Only what is on the desk throws shadows**: the lamp's shadow picture covers
  little more. Everything else has soft dark laid just off the floor, wall or
  shelf by it (`shade` and `grounded` in `furniture.ts`).
- **Wood is cut, not wrapped.** `timber` is a picture of loose boards, and
  `grain` takes each piece from one of them, along its length. Anything wider
  than a board is `boarded`, glued edge to edge. Only the floor has a picture
  with lines and ends in it (`flooring`): on the desk and door those looked like
  floorboards (Alex: "weird how the planks line up").
- **The sofa's pillows are placed by rule**: each is moved until it only presses
  on the back, seat and arm (`inside`). Placed by eye, one sank in.
- **On a phone, the picture of the desk under the screen** draws only the desk
  (`onlyDesk`).
- **A device that can't keep up** draws less sharply while the view moves, and
  sharply at rest (`createSharpness` in `motion.ts`). Sitting at the screen is
  always sharp, as it has to be read.
- **It costs little**: on an M2 a turn took 13.1 ms a picture by day and 15.9
  by night, against 13.2 with no room at all (2026-12-28). The countryside is
  about 300,000 triangles in a few draws, and takes a quarter of a second to
  build. A real phone hasn't been measured.

## 4. Outside

- **It is real 3D**, so it shifts behind the window as you move. It is drawn
  only through the windows (`THROUGH`), and not at all when none is in view
  or the computer covers them.
- **The season is the real one** (`seasonOf`), by whole months, for the
  northern half of the world: December to February is winter. Each has its own
  leaves, ground, sky, weather and a thing or two (snowman, flowers, parasol,
  pumpkins). Winter puts coloured lights on the castle, the mill and its
  sails, and the treehouse.
- **The weather and the mill's sails never stop**, so while a window is in view
  the scene draws 24 times a second (`DRIFTING`). Reduced motion holds them
  still. This is the one thing in the scene that never rests.
- **`glow` in `clay.put`** is 1 for a window, lit warm at night, and less than
  1 for a bulb, which shines in its own colour, by day too.
- **What is reflected in the computer's glass is the left wall's window**,
  worked out from where the eye is (`crt.ts`), so it shows only from the right
  of the desk.

## 5. The piano

- Hovering over it brings up a floating **♪ Play** button, always just above
  the middle of the sheet music (`OVER_MUSIC`, `placeFloat` in `scene.ts`), and
  not there when that is out of the picture: it used to follow whatever part of
  the piano showed, and got in the way (Alex). On a phone it shows whenever the
  music is in view and the room is still. The toolbar has a Piano button too.
- **Zoom** (Alex, 2026-12-30) shows more of the keys or fewer than the window's
  width gives (`zoomKeys`, `REACH`), with the toolbar's − and + or a wheel. Never
  under an octave, so the octave buttons reach every key. A finger can't pinch
  there: two are two notes.
- **Nothing mutes the piano** (Alex: "that's its whole thing for being there").
  The sound being off reaches only the record (`hush`).
- There, a mouse or fingers play the keys, several at once, and sliding runs
  along them. Letters play as in most music programs (A is C, W is C sharp), Z
  and X move an octave, the space bar is the pedal.
- **It has two sounds, and Alex wants both kept** ("I like both sounds for
  different reasons"). The toolbar's **Grand** button goes between them, and the
  choice is remembered (`computer-piano-v1`).
  - *Recorded* (`grand.ts`, the usual one): thirty notes of the University of
    Iowa's Steinway, free for any use, 1.4 MB in all, fetched only at the
    piano. The keys between them are the nearest bent by a semitone or two.
    `piano-samples.py`, beside this file, made them from the originals: it
    takes out the hiss, trims, and evens the loudness.
  - *Made up* (`strike` in `music.ts`): two or three strings a hair out of
    tune, each with its overtones dying at their own pace, a soft hammer and a
    knock of wood. It plays, too, until a recording has come. A note takes 5 to
    40 ms to make on an M2, so with this one chosen those under the hand are
    made ready on arrival, and the last 48 are kept.
  - Both go through the echo of a room (`room`), the recorded one less.
- **Sideways** (`side` in `scene.ts`) is for a phone held on its side with its
  screen kept upright: only the camera rolls, so touches need no sums, and
  `data-sideways` turns the music and the buttons in `Computer.css`. An iPhone
  lets no page turn its screen. Once asked for it stays until it is turned back
  or the phone itself is (`resize`), as its own toolbar changes the view's height.
- **The sheet music** is written in `pieces.ts` as `F#5:1 A5:1|…`. `follow` moves
  the mark on for the tune alone or both hands, in any octave, and waits at a
  wrong note. It is put away until asked for (Alex, 2026-12-30).
- **Two kinds of letter, a switch for each**, both on at first and remembered.
  **ABC**, on the strip, prints each note's name under the staff (`nameOf`, as
  it sounds: F♯ where the key sharpens it), along one line like a song's words;
  `rowOf(piece, true)` makes room for them. **Keys**, on the toolbar, shows the
  computer keyboard's letters on the piano's keys, and isn't there on a phone.
  They mean different things (the A key plays a C), so either can be hidden.
- **Find a Song is the only list of music** (Alex: a menu on the strip repeated
  it). The strip has just the name of what is up. The screen has the visitor's
  own picture (add, change, remove), the songs most people know, and folk tunes
  found before. It opens on songs most people know (`songs.ts`), as Alex didn't
  know the folk ones ("I don't know any of those songs"). They are melodies in
  ABC, the best known first, matched by name, composer or another name as one
  types. **Check a new one against a published score**, note by note: these
  were against Wikipedia's and Mutopia's, and one "Jingle Bells" found that way
  was another song.
- **Folk tunes** come from The Session, only when searched or browsed for.
  **Read the `apis` skill's `the-session.md` before touching this: its tunes
  must never go through an AI.** They are one staff, played with their repeats
  (`order`). The search turns a sideways phone upright, as its keyboard only
  comes up that way.
- **There is no free source of today's hits** (looked for 2026-12-28): their
  sheet music is licensed. MuseScore has no public API; Soundslice's and
  Flat's only reach one's own scores. PDMX (250,000 public-domain scores, on
  Zenodo) is a download, not an API.
- **Only music that is free to print goes in**: Satie's from the Mutopia
  Project's public domain edition, checked note by note; Beethoven and Twinkle.
  Alex asked for Minecraft's Wet Hands, which is C418's, so instead anyone can
  put up a picture of their own, kept in their browser's IndexedDB
  (`desktopPicture.ts`) and never sent anywhere.

## 6. What is hidden

**The wall clock** tells the real time. A click sends its hands round and the day
on: sunrise, day, sunset, night (`HOURS`). In a wide window the view has to be
level, or further out, for all of it to show.

**The desk's drawers** open the top one, and the view leans over it (`drawer`,
a part of the view like `sit` and `play`). There, only the watches can be
pressed, and anywhere else shuts it. One that is picked goes up on the wall and
the view goes to it (`lookUp`); the one that is up already changes its dial,
if it has several, and the view stays. It is kept in `computer-watch-v1`. The
Field's seconds hand says "hello" in Morse, which can be read only in the drawer.

`Thing` in `room.ts` lists the rest. A click on: the desk lamp turns it on or off;
the record player plays a record; the cactus on the sill dances; the season
page turns to the next season; the mug, the sofa, the big plant and the door
only make a sound (`SOUNDS_LIKE`), and somebody knocks back; either window sends a hot-air balloon past; the
airliner, toucan and Saturn prints send theirs. Four books, on the shelf over the
computer and again on the bookcase, open an app (`OPENS` in `furniture.ts`): Field
Notes, The Night Sky (NASA News), Flight (Planes) and Jazz (Music). A book slides
out when pointed at (`reachFor`, `PULL` in `room.ts`), or nobody would know. On the piano, Twinkle and Ode to Joy
are heard in any key (`createEar`), and both are among the sheet music.
Playing any piece to its end makes gold sparks.

## 7. Adding something

1. Colours in `ROOM_COLOURS`; a picture in `roomArt.ts`.
2. Put it in the batch of the wall it is on, or give it a `stand` of its own if
   it is free-standing and tall. Low things on the desk go in `desk`. Outside,
   it goes in `build` in `outside.ts`, and a new thing to click in `Thing`, with
   `tappable` and a line in `tap`.
3. Free it: `own(material)` and `keep(texture)` do that.
4. Look from every side, at all four times of day, and on a phone. The opening
   view should have nothing in front of the computer.

**A watch** (Alex means to add more): a row in `WATCHES`, picking a dial, hands, a
case and a band. Parts are swappable on purpose (Alex, 2026-12-31), so make a new
one in `watchParts.ts` rather than change one for a single watch, and take
colours as arguments, as `leather` and `batonDial` do. Everything is in the dial's
own radius, and the drawer makes room by itself (`boxesIn`, tested up to nine).

**Measure it off a photo** taken straight on: divide by the dial's radius. From
words alone it took three tries, and Alex saw each time that the case or the
bracelet wasn't the real one's. Where the lugs end, how wide they are apart,
how long a link is and where a hand is widest say the most. Our own drawing,
with a blank dial: no logo and no maker's name. Look at it in the drawer and on
the wall, by day and by night.

## 8. Decisions

All Alex's, 2026-12-28, except where it says so:

1. **A room, with plants and a wood desk.**
2. **Grown-up, then boho.** The first try had glow-in-the-dark stars, bright
   posters and a bed, and looked like a child's. Maple instead of walnut.
3. **The piano is their own model**, white, at its real size. The buttons on its
   panel are only roughly right: no source for them was found.
4. **Four panes in the windows**, so the joke in the computer's glass has a
   source.
5. **The view stops level with the desk** (Claude): from below there is only
   its underside. For a day a drag went on into looking up, at a clock hung near
   the ceiling. Alex found it hard to control and asked for this back
   (2026-12-31): **put things where the camera can see, don't stretch the camera.**
6. **Outside is 3D and in season.** Asked for as "adventure time ish"; a first
   try in flat layers looked flat. It is our own countryside in that rounded,
   candy-coloured spirit, with none of the show's places or people.
7. **The sofa is plain**: no cord round its cushions.
8. **Nobody comes to the window.** A round, horned creature used to pop up and wave,
   and gave Alex the creeps; the balloon that replaced it has no one in it.
9. **No chair**: it was cramped and stood through the wall.
10. **Nothing that couldn't be so**: the reflection has a real window, and the
   computer and the lamp are plugged in.
11. **The clock is a watch, on the wall** (2026-12-31), as Alex loves watches:
    a field watch first and a plain steel one, with nothing on the dials.
12. **The season print is a scene**, not a sign (2026-12-31), in the room's own
    colours.
