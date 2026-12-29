---
name: the-session
description: "The Session, the folk tunes Computer's piano searches. Read it before touching that search: its tunes must never go through an AI, Claude included."
---

# The Session: folk tunes for Computer's piano

[thesession.org](https://thesession.org/api) is a free library of folk tunes,
run by one person with its members. Computer's piano searches it (Find a Song,
under the songs that are built in).

## Contents

1. [Never put its tunes through an AI](#1-never-put-its-tunes-through-an-ai)
2. [What the site uses](#2-what-the-site-uses)
3. [Limits and known issues](#3-limits-and-known-issues)
4. [Probe](#4-probe)

## 1. Never put its tunes through an AI

Its licence (the `LICENSE` in github.com/adactio/TheSession-data, read
2026-12-28) lets anyone share and adapt the tunes for any purpose, **but not
use, adapt or process them with a large language model**. The site is fine:
the visitor's browser fetches a tune and ordinary code draws it. Claude is
not. So, when working on this:

- never fetch, print or read a tune, a search or a data dump of theirs;
- test with made-up tunes only. `computer-check.mjs` answers for The Session
  itself, so its replies are never recorded as canned ones;
- reading its API page or licence is fine. To know whether real tunes draw
  well, ask Alex to try some.

## 2. What the site uses

Code: `src/components/Apps/Computer/folkTunes.ts` (the calls, and the tunes
kept), `TuneSearch.tsx` (the search), `abc.ts` (reads a tune).

| Call | For |
|---|---|
| `/tunes/popular?format=json&perpage=30&page=` | Browse folk tunes too |
| `/tunes/search?q=&format=json&perpage=30&page=` | A search, on Enter or the button, never as one types |
| `/tunes/<id>?format=json` | One tune: `settings[]`, each with a `key` and its `abc`. The first that can be read is shown |

- No key, and `access-control-allow-origin: *`, so there is no proxy.
- A tune has a `type` (jig, reel…) but no time signature: `TIMES` in `abc.ts`
  gives each kind its own.
- A tune with a `composer` may be in copyright whatever the site's licence
  says, so it isn't shown, only linked to, unless the name is in `LONG_AGO`.
- The last 12 opened are kept in `localStorage` (`computer-tunes-v1`), so they
  come back without asking again.

## 3. Limits and known issues

- No limit is published. Be gentle: 30 to a page, 10 s before giving up.
- Tunes are typed in by members: `readTune` reads what it can and skips the
  rest. Ornaments, chord names and words are left out on purpose.

## 4. Probe

`npm run probe -- thesession` counts the fields and prints none of them.
