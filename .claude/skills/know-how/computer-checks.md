---
name: computer-checks
description: "Computer's browser check: what it covers, running part of it, lessons for checking anything in 3D or comparing pictures, and why its games once slowed down."
---

# Know-how: checking Computer

Part of the `know-how` skill. The index is in `SKILL.md`. How the app itself
works is in the `system-map` skill: `computer.md`, `computer-desktop.md`, `computer-games.md` and
`computer-room.md`. What only a real iPhone showed is in
[machines.md](machines.md#on-a-real-iphone).

## Does Computer still work?

*2026-12-28*

```bash
node .claude/skills/know-how/computer-check.mjs http://127.0.0.1:5173 <outDir>
# only some of it, by the names at the end of the script
node .claude/skills/know-how/computer-check.mjs http://127.0.0.1:5173 <outDir> --part room,music
```

It drives the 3D computer with real mouse, key and touch events, in ten
browsers, four at a time (the outside; the room, its weather and piano; the
sheet music; sitting at it; the desk's mouse; the games; a phone; swipes on
a phone; the Wii; opening it again and again). A change runs only the parts it
can affect ([picking-checks.md](picking-checks.md)). Its header lists every
check. It calls no outside service.

Lessons from writing it:

- **Headless Chrome draws WebGL**, in software where there is no graphics
  card (`--enable-unsafe-swiftshader`), so a screenshot shows the real
  scene. That is slow, and says nothing about speed on a phone.
- **In the cloud**, wait for a thing to happen, not for a time, and run no
  other 3D browser beside it: [machines.md](machines.md#in-a-cloud-session).
- **"Is it drawing?" is counted**, by wrapping `drawElements` and
  `drawArrays` before the app opens. "Did it move?" is two screenshots
  compared, once the counting says it is still.
- **Hold the weather still to compare pictures.** Snow and the mill never
  rest, so every browser but the room's asks for reduced motion (`media`).
  Each `setEmulatedMedia` replaces the one before, so say dark and motion
  together.
- **Leave out a window's rounded corners when comparing pictures.** Chrome
  smooths them a hair differently from one shot to the next: 24 values were
  out by up to 6 in 255 along the last rows, and nothing in the scene.
- **…and put plain white behind it.** Chrome draws a CSS gradient one shade in
  255 lighter or darker from one shot to the next, over the whole picture.
  This made "Reset puts it back exactly" fail now and then (2026-12-28).
- **Wait for stillness in frames, not milliseconds.** With other checks
  running, 250 ms can pass without a single frame, which looks like rest.
- **A clock in the picture is stopped** (`getMinutes` answers 41), or a new
  minute between two shots looks like a change.
- **"It is still there" compares with the picture from before**, then changes
  it to show there was something: only looking for a change passes on an
  empty page too.
- **`h.game('chess')` opens any game** by way of Games; `h.icon(n)` is one
  down the right, the last three changing with what was played, and
  `h.program('Paint')` goes by the apple menu, as a window can cover its icon.
- **Random play misses what a rule catches.** Thousands of random shots at Mini
  Golf found one way a sliding gate pushed the ball through a wall; a test that
  the ball fits at both ends found another (2026-12-29).
- **A flick by touch needs times of its own.** Headless Chrome is too slow to send eight moves in 130 ms, so the game
  saw a press and a lift. Send them all without waiting, each with a `timestamp` (`Input.dispatchTouchEvent`, in seconds), and the game
  reads `event.timeStamp` (2027-01-02).
- **The phone part opens the app wide, then shrinks the screen**, because the
  checks of its missing code come first. `smoke-check.mjs` opens it from the
  phone's Dock.

## Why did Computer's games slow down?

*2026-12-28*

Alex: "it starts to slow down quite a bit after playing a game for awhile".
It looked like a leak and wasn't one: memory, textures and buffers were flat.
The app was doing far too much all the time, which heats a laptop until it
slows itself. For each picture of a game it drew the whole room and its
shadows again, drew the wallpaper dot by dot, and sent the card a blown-up
copy of the screen. Now it draws the glass alone (`computer.md`, **The
screen**).

| Pac-Man, sitting, 1440×900 at 2×, M2 | Before | After |
|---|---|---|
| Flat out, a picture | 9.3 ms | 3.7 ms |
| Page busy at 60 a second | 20% | 11% |
| Triangles a picture | 805,000 | 215,000 |
| Sent to the card | 664 MB a second | 18 MB a second |

- **Measure at 60 a second as well as flat out**: flat out says how fast it
  can go, and at 60 how hot it runs. `computer-speed.mjs` does both.
- **Time one thing three times.** One run in five came out half as slow again,
  for no reason of ours.
- **Fewer corners made no difference** to the time on an M2 (lumps outside now
  share theirs), nor did the finer furniture: the pixels cost more.
