---
name: machines
description: "What is different about each place the work runs: a cloud session (push or lose it, slower, no 3D side by side), Alex's Mac (the dev server's port), the iOS Simulator, and a real iPhone or phone (audio and sound that stops or stays silent, the magnifying glass)."
---

# Know-how: where the work runs

Part of the `know-how` skill. The index is in `SKILL.md`. What is different
about each place the site is built, run or tried.

## Contents

1. [In a cloud session](#in-a-cloud-session)
2. [On Alex's Mac: the dev server isn't on the port the preview says](#the-dev-server-isnt-on-the-port-the-preview-says)
3. [In the iOS Simulator](#trying-it-on-an-iphone-in-the-ios-simulator)
4. [On a real iPhone](#on-a-real-iphone)

## In a cloud session

*2026-12-29*

A Linux container with a fresh copy of the repo, deleted after the session.
Alex is often on a phone meanwhile, trying the live site.

- **Nothing lasts unless it is pushed**, notes included. There is no memory
  directory from the Mac, so what would go there can't be saved: tell Alex.
- **`npm run check` works as it is.** Chrome is at `/usr/bin/google-chrome` and
  `CHROME_PATH` says so. There is no graphics card, so Computer draws in
  software: all of `computer` takes about three minutes and `--all` seven, but a
  change seldom needs either ([picking-checks.md](picking-checks.md)).
- **Run no other 3D browser beside Computer's check.** It already runs four, and
  "timed out waiting for the view to come to rest" is what too many look like.
  (It also came up with nothing beside it, from a limit of 25 s that was too
  tight there; it is 60 s since 2026-12-29.)
- **Wait for a thing to happen, not for a time.** Six of Computer's checks
  failed there at first, with nothing wrong on the site. A glide moves a
  twentieth of a second at most with each picture, so at three pictures a second
  it takes ten times as long: `arrived` waits for it, and `still` for whatever
  a press draws. And Chrome there says it has no mouse, so what
  `(any-pointer: fine)` shows was missing: `cdp.mjs` says it has one.
- **To tell such a failure from a real one**, run the same part on the last
  commit in a `git worktree`.
- **A dev server that really stops**: started through `npx`, it leaves a child
  running after `kill`.

  ```bash
  node node_modules/.bin/vite --port 5194 --strictPort --host 127.0.0.1 > /tmp/vite.log 2>&1 & V=$!
  # … then
  kill $V
  ```
- **After a push to `main`: `npm run live`** builds this copy and waits until
  the live site serves the same one, about two minutes.
- **What can't be tried there**: a real iPhone, the simulator, how anything
  sounds, and speed. Say so, and ask Alex to try it.

## The dev server isn't on the port the preview says

*2026-11-09*

- **Symptom:** `preview_start` reported port 5174, but nothing worked there.
- **Cause:** Vite was really listening on `127.0.0.1:5173`. The dev script
  binds `127.0.0.1` (for Spotify), and Alex's own server already held the
  port.
- **Fix and check:** `lsof -nP -iTCP -sTCP:LISTEN | grep node` shows the
  real ports. Use `127.0.0.1`, not `localhost`.

## Trying it on an iPhone, in the iOS Simulator

*2026-12-28*

Alex's Mac has Xcode with iOS 27. It shows what headless Chrome can't: real
Safari, its toolbar, and touch (a tap that leaves `:hover` on). Attach an
iPhone with the simulator tool, then open the dev server's
`http://127.0.0.1:<port>/`, which it reaches as the Mac does, or the live site.

- **The first load of Computer after the simulator starts can take 40
  seconds**; the next took under two. Speed there says nothing about a phone,
  least of all while `npm run check` runs.
- **What shows only while a finger is down** (a pressed button, the magnifying
  glass): start a loop of `xcrun simctl io <id> screenshot` in the background,
  then a long tap.
- **Every tap ignored** may be the page frozen, not the tap lost: compare the
  menu bar's clock with the phone's, and look for a `WebContent` process at
  100% in `ps`.

## On a real iPhone

*From Alex's own, 2026-12-28 and 29. All of it came up in Computer.*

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
- **A game came back from another app with its clock stopped** (Alex, 2026-12-30: Tetris's
  pieces moved, but none landed and no new one came). Leaving sends `blur` to what has
  the focus; coming back need not send `focus`, and `focus()` does nothing as it still has
  it. So never go by `focus` alone: the page showing again counts, and any press on it (`back` and `heed`,
  `scene.ts`). The first matters for Chess and the like, never paused, where the other just never moved. Acted out in the
  check with a `blur` event; the phone's own part is worked out from what Alex saw.
- **A button can stay down after the finger has gone** (Alex, the same day: Tetris slid left by
  itself), if its last event is lost. Don't wait for one event: a touch event's `touches`
  says which fingers are there (`useThumbs`, `Computer.tsx`), and a new finger with
  `isPrimary` means there is no other (`forgetFingers`, `input.ts`).
- **Test at the size Safari leaves**, not the phone's own: 393x660, not
  393x852. The sideways piano made its toolbar taller, which made the view too
  short to be sideways, which made the toolbar shorter, 30 times a second.
  Never let a layout decide by a size that it changes itself.
