---
name: picking-checks
description: "Which checks to run and when, so a change isn't slowed by checks it can't affect: what npm run check picks and why, --why, what is skipped, when to run everything, adding a check for something new, keeping a check fast and steady."
---

# Know-how: which checks to run, and when

Part of the `know-how` skill. The index is in `SKILL.md`. How a browser check
works is in [checking.md](checking.md).

Alex asked for this on 2026-12-30, after a change to one game ran the whole
site's checks, 11 minutes of them: run what a change can affect, not
everything, and lose no quality by it.

## What to do

1. **While building**, run only the unit test beside the code
   (`npx vitest run src/…/frogger.test.ts`), and look at it. No browser checks yet.
2. **Before any browser check**, `npm run check -- --fast`: tests, types and lint.
   An unused import found after four minutes costs those four minutes twice.
3. **Once, when it's finished: `npm run check`.** It picks by itself, for all that
   isn't on `main` yet, so it is the same before and after a commit. Don't edit
   `src` while it runs. `--why` says what it would run, and which file asked, in a second.
4. **Fix what fails and run it again.** What passed with the same files is skipped.
5. **That is also the check before a push.** `--all` isn't needed: a change to
   something the whole site shares picks everything by itself.

`--all` is for when the picking itself is in doubt: a new version of
Chrome or Node, or a fault on the live site that no check saw.

## How it picks

`scripts/check-map.mjs`, tested by `check-map.test.mjs`:

- **A changed file, and every file that imports it**, however far up. So Field
  Guide's `osm.ts` also runs Planes' check, which uses its maps. The table by hand that
  this replaced missed that, and that the Wii shows NASA's picture and a Pokémon.
- **It stops at what loads whole apps** (`LOADERS`: `launch.tsx`, `Shell.tsx`,
  Computer's `scene.ts`…), or every change would pick everything.
- **`RULES`** says which checks look at each file. A game on Computer runs the five
  parts with its small desktop in, not its room, weather, piano or the Wii.
- **What no rule names runs everything**: `package.json`, `tokens.css`,
  `index.html`, `cdp.mjs`, and any new kind of file. A gap costs time, not a missed bug.
- **A check's own script** runs that check. In `computer-check.mjs` it is only
  the parts whose code changed, unless what they share did.
- **What passed is kept** in `node_modules/.cache/check-passed.json`, against
  what was in the changed files, a part of Computer's at a time. Naming a check, `--all`,
  `--again` and `--shots` don't skip.

It takes `main` as sound, so don't push past a failure.

## When something new is added

- **A game or program on Computer**: nothing. `desktop/` is covered.
- **A new app, or a new folder in `src`**: a row in `RULES`. Until then its files run
  everything, and a test fails.
- **A new check script**: its name in `CHECKS`, and a row. A test fails until it is there.
- **A new part of Computer's check**: its name in `PARTS`, and in `parts` at the end
  of the script.
- **Something that loads others by itself** (as `scene.ts` does): in `LOADERS`, only if
  its own rule covers it.
- **Anything new**: `npm run check -- --why` before running it. More than you'd expect
  means a file other apps use, or a row that is missing.
- **Prove the picking after changing it**: break a file on purpose, see that
  `npm run check` fails, and put it back.

## What keeps it this way

Alex asked (2026-12-30) that new things don't wear this down. Notes can be missed, so
most of it is watched. **When one of these speaks up, mend the cause: don't loosen the test, raise
the limit, or go back to `--all`.**

| What would wear it down | What says so |
|---|---|
| A new app or folder that no rule names, so it runs everything | `check-map.test.mjs`, "has a row for every app and folder" |
| A moved or renamed file that a rule or `LOADERS` still names | the same, "has no row, and no loader" |
| An import it can't follow (a path that isn't relative, an alias, `import.meta.glob` into another folder): it would **miss** a check | the same, "can follow every import" |
| An app tangled up with others, so a change to it runs a lot | the same, "runs four checks at most" |
| A check script, or a part of Computer's, that nothing runs | the same |
| A check that has grown long | `slow:` under the summary, over `SLOW` in `check.mjs` |
| A check that hangs, which held everything up for good | It is stopped after `STUCK` minutes in `check.mjs`, and fails |
| A check that fails now and then | `unsteady:` under the summary: it failed and then passed with the same files |

What nothing can watch: two apps that share something with no import between them, such as a
`localStorage` key, an event on `window`, or a global CSS class. Share through a file that both import
(as `contexts/storage.ts`), and the picking sees it.

## The weekly run

`.github/workflows/weekly-check.yml` runs everything on GitHub on Sundays, 08:41 UTC, for
what the picking could miss (Alex, 2026-12-30). It is free, as the repo is public, and nobody has to look at it:

- **Six computers share the checks out**, by `--share=2/6`, which counts from `check-map.mjs`: a new
  check is in one of them by itself.
- **What fails is run again**, and only what fails twice opens an issue, "The weekly
  check found something broken", given to Alex. There is only ever one, and it closes by itself when a
  week passes. What fails only once is a warning on the run.
- **Asked to look at it**: read the issue, then the run's `logs`. It uses GitHub's newest Chrome,
  so when nothing here changed, suspect that first. Once mended, start the run by hand to close the issue.
- **By hand**: the repo's Actions tab, Weekly check, Run workflow. `pretend` tries the issue
  without the checks.
- **It keeps itself on**: GitHub stops a public repo's schedules after 60 quiet days, so each
  run asks for this one and New Species' to stay on.

## Where a check belongs

The cheapest place that can catch it:

| What could go wrong | Where |
|---|---|
| Rules, scores, levels, what is drawn, saving, a tap or key and what it does | A unit test: `create…()` can be played with `pointer`, `key` and `step`, with no browser |
| Whether every level can be won | A unit test that looks for a way (`frogger.test.ts`, `wayOver`) |
| How hard it is | `computer-bots.mjs`, once, not in the checks |
| Real touches, sizes on a phone, sound, 3D, focus, the page around it | One browser check, in the part that is already open there |

One browser check for each new thing you touch is plenty; its rules are the
unit tests' work.

## Keeping them quick and steady

- **Look where the time goes first**: `--times`, or `CHECK_TIMES=1` on one script.
  Computer's longest part was half spent opening it ten times, waiting each time for a loading
  screen that stays five seconds.
- **Draw no more than is looked at.** Without a graphics card, a quarter of the dots takes half
  the time (`SHARP`). Not where two pictures are compared (`COMPARES`): a window that opened one
  pixel along looked like a lost note.
- **A long part holds up the rest.** Split one that is over a minute or so, where it opens the app
  afresh anyway.
- **A check that fails now and then is broken**: find out why, don't run it again and
  move on. Mostly it asks how things are now, when a busy page may be seconds late. Have the
  page itself note a thing as it happens, and wait for the note. The loading screen's trick
  was over before it was looked for.
- **To look at a page while it loads, hold it there**: `await t.hold('Computer/scene.ts')` keeps a file
  back until you call what it gives you.
- **Before believing why a check fails now and then, force it**: make that very thing happen (a file held
  back, a page kept busy for 0.8 s), and see the old check fail and the new one pass. The loading
  screen's trick was silent one run in some because a sound allowed over 0.6 s late is dropped. Running
  six copies at once passed two fixes that were wrong (2026-12-30).
- **Waiting longer for something costs nothing when it comes**, so be generous. Computer's clock
  moves a twentieth of a second a picture at most: where 3D is drawn slowly, as on GitHub, all that
  moves takes several times as long, and `waitFor` waits four times as long there (`PATIENCE`).
- **A unit test with chance in it** takes a seed. Without one, Frogger's failed one time in six,
  and it was right: a tree could stand in front of where you set off.
- **Waiting for a long check**: start it in the background with its output in a file, and do
  the notes meanwhile. Run one at a time.

## How long it takes

In a cloud session with four cores, 2026-12-30:

| What changed | Before | Now |
|---|---|---|
| One of Computer's games | 239 s, then 448 s for `--all` before the push | 97 s |
| Something all of Computer uses | 239 s, then the same 448 s | 159 s |
| Something the whole site shares (`--all`) | 448 s | 345 s |
| Nothing since it last passed | the same again | 13 s |

On Alex's Mac everything takes about a third of that.
