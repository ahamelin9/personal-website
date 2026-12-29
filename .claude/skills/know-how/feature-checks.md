# Know-how: checking one app

Part of the `know-how` skill. The index is in `SKILL.md`. Each entry is a
browser check for one app's feature: the command, what it covers, and what
was learned writing it. The shell's checks (System Preferences, dark mode,
the Apple menu, minimize, the Wii theme) are in
[shell-checks.md](shell-checks.md). How to run any of them, and the checks
every change needs, are in [checking.md](checking.md). Day to day they run
through `npm run check`, with canned API replies and no screenshots;
"against live" below means a run with `--live` or `--record`, and the
screenshots each one "saves" are taken only with `--shots`
(`CHECK_SHOTS=1`).

## Does NASA News's sidebar still work?

*2026-11-15*

```bash
node .claude/skills/know-how/nasa-check.mjs http://127.0.0.1:5199 <outDir>
```

It drives the sidebar of past days against science.nasa.gov at
400×300, maximized and on a 390px phone, and saves a screenshot of each
step. It checks the ☰ in the heading row; that scrolling loads 20 more, one
page at a time; a picture day, an .mp4 day and a YouTube day; search, its
count, "No days match" and clearing it; the date box (1995-06-20, and the
gap day 1995-06-18); Today; and that late replies are dropped. Its header
lists every check. About 15 requests per size; run it after any change to
NASA News. When its default days are more than five pages old, pass newer
ones (`apis` skill, `nasa.md`).

Lessons from writing it:

- An IntersectionObserver reports at once whether its target is in view, so
  "scrolling loads more" needs a check that it *stops*: the script waits,
  then checks the end of the list is more than the 200px margin below view.
- A list sliding shut still covers what's under it for its 0.2 s
  transition; wait before clicking the ☰ again.

## Does Finder still work?

*2026-11-25*

```bash
node .claude/skills/know-how/finder-check.mjs http://127.0.0.1:5199 <outDir>
```

It drives Finder at 400×300, maximized and on a 390px phone: the home
folder, double-clicking into Projects, Back, Forward, ⌘[, the sidebar and
the path's steps; a project's note in the info pane (beside the items when
wide, under them when narrow); Return opening About Me.txt in its own
window, once; a project opening the real app (About This Mac, Calculator);
a link opening a new tab; and as List, remembered. Its header lists every
check. It calls no outside service. Other checks open Finder too (windows,
minimize, dark mode, Preferences, the Apple menu), so a change to its
window or sidebar can fail those first.

Lessons from writing it:

- React hears a `dblclick` or `keydown` dispatched from the page with
  `bubbles: true`, so a check can double-click an item or press Return on
  it without real mouse events.
- `window.open` is replaced in the page to record the links instead of
  opening tabs headless Chrome would leave behind.

## Does Field Guide's New Species still work?

*2026-12-06; the 📅 | 🎲 toggle and Named in the same day*

```bash
node .claude/skills/know-how/new-species-check.mjs http://127.0.0.1:5199 <outDir>
```

It drives Search Species' 📅 Newly named gallery in the 400×300 window,
maximized, on a 390px phone, maximized in dark, and full screen under the
Wii: two mode tabs, 📅 down on opening, the list newest first with a date
on every card ("Named Sep 2026", or the year alone), a count on every tab
(icons-only tabs too), a tab showing exactly its count, Named in a year
showing only that year with the counts and heading following, an empty tab
saying so, Lately bringing every one back, 🎲 drawing on the same tab
(only reptiles and amphibians, by the cards' badges) with no counts or
Named in, Birds drawing afresh (only birds), 📅 coming back on Birds,
and nothing running sideways. It measures the contrast of the date, the counts, the intro, the
toggle and Named in (4.5:1),
checks the black 🐾 has its halo in dark and none in light, and that the
inspector fits between the menu bar and the Dock (on the phone also with
the overlay shrunk, as a phone browser's bars shrink the screen).
Maximized, it also opens the inspector from a card by keyboard, with the
same date spelled out and the paper's doi.org link where there is one,
jumps to the range (neither side of the toggle down), comes Back to the
same tab with the inspector open, and leaves a tracked species with 📅. Its
header lists every check. The list is the site's own file; the inspector's
and the draw's iNaturalist and Wikipedia replies are canned. Any Field Guide change runs
it, with the smoke check.

Lessons from writing it:

- A contrast check has to look at the closed tabs, not only the open one:
  the first tab counts were a lighter grey that passed on the open tab's
  flat face and failed (3.6:1) on the closed tabs' gradient. The check
  judges a gradient by its worst stop.
- Leave the check on a tab other than All before measuring, so All's count
  is measured closed.
- The 🎲 draw picks random groups and pages, so its requests never repeat
  and replay could never find them: the check seeds the page's
  `Math.random` before pressing 🎲. Each size still draws its own pages
  (the order of earlier random calls differs), so the first run saves a
  set per size; after that it replays.
- To start a size under the Wii or in dark, write the setting
  (`site-settings-v1`) to localStorage and `Page.reload`, then wait
  for the Dock or the Wii's tiles.
- A fit check at phone size passed on the inspector that overflowed Alex's
  phone: headless Chrome has no browser bars. Shrinking the overlay is what
  reproduces it (maps-and-layout, "A dialog runs off … a phone's screen").
  Run a new check against the old code once, to see it fail.

## Do Pokémon's forms still work?

*2026-11-15*

```bash
node .claude/skills/know-how/pokemon-forms-check.mjs http://127.0.0.1:5199 <outDir>
```

It drives Pokémon against PokeAPI at 400×300, maximized and on a 390px
phone, and saves a screenshot of each step. It checks the Megas and
Gigantamax hanging off their stage (Dragonite, Charizard, Raichu's family),
that Dragonite has no Forms row, Raichu's open one-line row, Pikachu's folded
"▸ Other forms (15)" opening and staying open for the session, clicking a
Mega and a form, ← → by Pokédex number, stale replies, a missing sprite
(Mega Zygarde), that nothing sticks out of the window, and spot-checks three
forms against PokeAPI asked directly. Its header lists every check. About 55
requests; run it after any change to Pokémon.

Lessons from writing it:

- A missing sprite turns into the "?" only when its 404 comes back, so wait
  for the "?" before checking there's no `<img>`. Checking at once passed one
  run and failed the next.
- To spot-check a name, wait for the heading to *change*, not for the name
  you expect: if the name is wrong, a wait for it only times out, while a
  wait for any change shows the wrong name in the diff.
- A folded list kept in the page with `hidden` still has cards in the DOM,
  but with no box. Count only cards with `getClientRects().length > 0` when
  checking what sticks out.

## Does Planes still work?

*2026-11-15*

```bash
node .claude/skills/know-how/planes-check.mjs http://127.0.0.1:5173
```

About a minute, 11 seconds of it proving a minimized window asks for nothing;
its last part is a 390px touch phone.
Its header lists every check. **The sky is made up in the script** (three
planes over New York, three A380s around the world): the page's `fetch`
answers `/api/planes`, adsbdb, planespotters and the "over" lookup from
it, so the check never depends on what is flying. Only Photon's "Kyoto",
the cards' Wikipedia pictures and the A380's page (Wikipedia and Wikidata)
come from canned replies. The other
checks that open Planes (smoke, the contrast scan) get a real, canned
adsb.lol reply instead.

Lessons from writing it:

- **The sky can be swapped mid-run**: `window.__sky.near` replaces the planes
  round the map and `window.__sky.hex` answers for one airframe, which is how
  What's overhead? and a plane flying off the map are checked (2026-12-23).
- **Map tiles fill the browser's 250-entry resource list**, and later calls
  then go uncounted: the check calls `performance.setResourceTimingBufferSize`.
- **A check on live-moving data needs its own data.** A recorded sky would
  replay the same way, but nobody could say what the panel should read.
  Made-up planes give exact expectations ("552 mph (480 kt)") and cases the
  real sky rarely offers on cue: a reused flight number, a plane parked.
- **Leaflet markers answer a plain `.click()`** on their icon element, and
  a marker's `title` option becomes the element's `title`, which is how the
  check finds a plane.
- **To see a loading state, make the stand-in reply late.** The made-up
  photo reply waits 700 ms, so the skeleton is on screen long enough to
  check; then every later step that reads the result has to wait for it.
- **Leaflet merges a line's points when they lie straight**, so a trail of
  five positions can be a path of two. Judge a drawn line by
  `getTotalLength()`, not by counting its points.
- **planespotters refuses headless Chrome**, so a live look at the photo
  needs the browser pane (set its viewport to 1280 wide first: under 800
  the Dock has no Planes).
- **The live look found what the made-up sky couldn't**: a wrong route for
  a real flight, and a military aircraft whose callsign was `@@@@@@@@`
  (`apis` skill, adsb.md). After a change to what the panel
  shows, open the app against the real services once and read a few planes.

## Does Computer still work?

*2026-12-28*

```bash
node .claude/skills/know-how/computer-check.mjs http://127.0.0.1:5173 <outDir>
# only some of it, by the names at the end of the script
node .claude/skills/know-how/computer-check.mjs http://127.0.0.1:5173 <outDir> --part room,music
```

It drives the 3D computer with real mouse, key and touch events, in nine
browsers, four at a time (the outside; the room, its weather and piano; the
sheet music; sitting at it; the desk's mouse; the games; a phone; swipes on
a phone; the Wii). Its header lists every
check. It calls no outside service.

Lessons from writing it:

- **Headless Chrome draws WebGL**, in software where there is no graphics
  card (`--enable-unsafe-swiftshader`), so a screenshot shows the real
  scene. That is slow, and says nothing about speed on a phone.
- **In the cloud, wait for a thing to happen, not for a time** (2026-12-29).
  Six of Computer's checks failed there, with nothing wrong on the site. A glide
  moves a twentieth of a second at most with each picture, so at three
  pictures a second it takes ten times as long: `arrived` waits for it, and
  `still` for whatever a press draws. And Chrome there says it has no mouse, so
  what `(any-pointer: fine)` shows was missing: `cdp.mjs` now says it has one.
  Nor is there room for a second 3D browser beside it: a script of mine run at
  the same time made it time out on "the view to come to rest", and alone it
  passed. To tell such a failure from a real one, run the same part on the last commit
  in a `git worktree`.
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
- **The phone part opens the app wide, then shrinks the screen**, because the
  checks of its missing code come first. `smoke-check.mjs` opens it from the
  phone's Dock.

What only a real iPhone showed (Alex, 2026-12-28 and 29):

- **The magnifying glass** comes up on a tap and then a hold, whatever
  `user-select` says. Only `preventDefault` on `touchstart` stops it, from a
  listener that isn't passive, which React's `onTouchStart` is. It also
  cancels the click, so only do it where pointer events do the work.
- **The silent switch mutes a page's Web Audio**, though not an `<audio>`.
  `navigator.audioSession.type = 'playback'` says it is music (`speaker.ts`).
  It stops other apps' music, so only the piano and the record ask for it.
- **The piano was silent on Alex's iPhone, switch or no switch.** Fixed: Alex
  heard it on the phone the same day. Several changes went in at once, so which
  one did it isn't known: keep them all. What Apple's engine showed
  (`webkit-run.swift`): a context made as a finger *lands* is `interrupted`
  with its clock still, since only a finger that *lifts* gives leave. So
  `speaker.ts` makes it only when `navigator.userActivation` says so, and
  makes a new one if the clock hasn't moved since the last press (WebKit bug
  263627: "running", but frozen). **On the phone, open the site with `?sound`**:
  Computer then shows a line with the sound's state, clock, level and errors.
- **The sound stopped after leaving Safari and coming back** (Alex,
  2026-12-29). An iPhone can bring a context back "running", even with its
  clock moving, and silent. Nothing on the page can tell, so on a phone
  `speaker.ts` makes a new one at the first press after the page was hidden,
  and after a call or Siri (`interrupted`). `speaker.test.ts` acts it out; only
  a real iPhone can prove it, and Alex heard it there the same day. With
  `?sound`, "restarts" goes up by one.
- **Test at the size Safari leaves**, not the phone's own: 393x660, not
  393x852. The sideways piano made its toolbar taller, which made the view too
  short to be sideways, which made the toolbar shorter, 30 times a second.
  Never let a layout decide by a size that it changes itself.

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
