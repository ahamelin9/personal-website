# Alex's personal website: notes for Claude

Alex's personal site, built to look like a late-90s Mac desktop. It has a menu
bar, windows you can drag and resize, and a dock of small apps: Field Guide,
Pokémon, NASA, Music (Spotify), Planes (live aircraft), Safari search, Computer (a late-90s one in 3D that works), Finder (about me) and a few toys. System Preferences' Themes pane can turn the whole
site into a 2006 Wii instead, with every app a channel. It's built with React 19, TypeScript and Vite, and deployed on Cloudflare
Pages (project `old-macos`). Cloudflare Pages Functions handle the Spotify
login and pass Planes' data through. The repo is `github.com/ahamelin9/personal-website`
(named `old-macos` until 2026-12-28). Every session reads this
file first.

## Table of contents: where things live

**To find something: `npm run notes -- iphone sound`** (any few words) gives the
sections about it in every skill, best first, with file and line. `npm run notes`
alone lists every file with what it is for. Each file opens with the same
description, so its first five lines say whether to read on.

| For | Read |
|---|---|
| How the site fits together: the desktop, every app, the Spotify login, deploy and the live address, adding an app | the `system-map` skill |
| One part of it | `system-map`: `windows.md` (and the Dock), `apple-menu.md`, `settings.md` (System Preferences), `themes.md` (the Wii), `finder.md`, `planes.md`, `computer.md`, `computer-desktop.md` (adding a program), `computer-games.md`, `computer-worlds.md` (Frogger, Mini Golf), `computer-cooking.md`, `computer-tunnel.md`, `computer-pool.md` (and Cups), `computer-room.md` (and its piano) |
| Any outside API: keys and env vars, limits, known issues, live probes | the `apis` skill, one file per service |
| The Field Guide | the `field-guide` skill; `data.md` (what the data means, checking it is right), `new-species.md` |
| Any CSS or visual change | the `design` skill; `dark-mode.md`, `os-themes.md`, `decisions.md` |
| A problem that may have been solved before | the `know-how` skill, an index by symptom |
| Which checks to run, and when | `know-how`: `picking-checks.md` |
| Checking a change, and proving it in a real browser | `know-how`: `checking.md`, then the app's own in `feature-checks.md`, `computer-checks.md` or `shell-checks.md` |
| Working in a cloud session, on the Mac, or with a phone | `know-how`: `machines.md`. **In the cloud, read it first** |
| Where a learning, preference or decision goes; the end of a session | the `wrap-up` skill |

## Running and checking

| What | Command | Notes |
|---|---|---|
| Dev server | `npm run dev` | Serves http://127.0.0.1:5173. It binds to `127.0.0.1`, not `localhost`, because Spotify redirects there. Alex often has it running already; check with `lsof -nP -iTCP:5173 -sTCP:LISTEN` first. |
| Spotify backend (local) | `npm run backend` or `npm run dev:all` | FastAPI on port 8000. Only Music needs it. It runs from its own Python environment, `backend/.venv`; set it up once with `npm run backend:setup` (the `apis` skill, `spotify.md`). |
| Unit tests | `npm test` | Vitest. Test files sit next to the code (`*.test.ts`). |
| Type check | `npx tsc -b` | Its cache, `tsconfig.tsbuildinfo`, is gitignored. |
| Lint | `npm run lint` | ESLint, the design check (`scripts/design-check.mjs`, the `design` skill), then the notes check (`scripts/notes.mjs`: broken links, missing files, no front matter). All pass; keep it that way. |
| **Check a change** | `npm run check` | Tests, types and lint, plus the browser checks that anything not on `main` yet can affect, with canned API replies. Enough before a push too: it runs everything by itself when something shared changed. `-- --why` says what it picks. When to run what: the `know-how` skill, `picking-checks.md`. |
| Live API probes | `npm run probe` | One small live call per outside service (the `apis` skill). Browser checks never call the live APIs unless asked. |
| Is it live yet? | `npm run live` | After a push to `main`: waits until the live site serves this version, about two minutes. |
| Build | `npm run build` | Runs `tsc -b`, then `vite build` into `dist/`. A type error stops the deploy. |

## How a change goes

1. Read the skill for the area first (table above). Check `know-how` before
   troubleshooting anything.
2. **Give a real opinion.** Alex often pitches an idea as a question ("what
   do you think?", "how hard is that?"). Answer with a recommendation, a
   rough idea of the effort, and why, then build it on a yes. If you'd change
   part of the idea, say so. At the end, offer one good follow-up idea, not a
   list.
3. Build it, then prove it:
   - **`npm run check` is the check, once, when it's finished.** It picks what the
     change can affect and skips what already passed: don't run `--all` to be
     safe (Alex, 2026-12-30). No screenshots unless Alex asks or something visual
     can't be checked any other way (`--shots`);
   - unit tests for logic;
   - a real-browser check for anything you can see (know-how);
   - for anything that shows facts, spot-checks against the live source
     (the `field-guide` skill, `data.md`, **Checking the data is right**). Alex wants
     what the site shows to be correct, not just plausible.
4. Report what changed, how you checked it, and what you could not check.
5. **Git: Alex commits.** "Get ready for a commit" means:
   - only the intended files are changed;
   - the checks pass;
   - you suggest a short message in the style of `git log`.

   Don't commit or push unless Alex asks, and then only for that work.
   **One exception** (Alex, 2026-12-29): a small tweak to the Computer app that
   Alex asked for goes straight to `main` once `npm run check` and
   the build pass. Say when it's live (`npm run live`). Ask first for
   anything bigger, or outside that app.
6. **Notes change with the code**, in the same piece of work: update what's
   there before adding, short but with the why (the `wrap-up` skill, **How to
   write it**). When a piece of work is done, or Alex says "wrap up", follow the `wrap-up`
   skill so nothing learned is lost.

## Guardrails every change keeps

- **No upkeep** (Alex, 2026-12-06). Once pushed, everything runs by itself:
  no step Alex has to remember or review, and anything that would go stale
  refreshes itself.
- **No secrets in the repo or the bundle.** `.env` and `backend/.env` are
  gitignored: never commit them or print their values. Anything in a `VITE_*`
  variable ends up in the public JavaScript, so a real secret needs a
  Function in `functions/api/` (and a matching route in `backend/main.py`)
  instead.
- **Treat the repo as public.** Nothing personal beyond what the site already
  shows. Never put Alex's email address in requests to outside APIs, such as
  a `User-Agent` header.
- **Apps live in a window.** Every app has to work in the 400×300 window it
  opens in, maximized, and at phone width (under 800px the dock shows only
  five apps), and full screen under the Wii. Size layouts from the window (container queries,
  `ResizeObserver`), not from `window.innerWidth`.
- **Be gentle with free APIs.** iNaturalist, Nominatim, Wikipedia and PokeAPI
  need no key, but they rate-limit bursts.
- **Keep the retro look, built from the shared styles.** Values come from
  `src/styles/tokens.css`, and every selector in an app's stylesheet starts
  with that app's class, because every stylesheet is global. The design
  check in `npm run lint` enforces both (the `design` skill).
- **Every app works in light and dark.** Text, fills and borders use a
  role, tone, face or tint, so dark mode reaches them, and light must not
  change when dark does (the `design` skill, `dark-mode.md`).
