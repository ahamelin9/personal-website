---
name: adsb
description: "Planes' data: adsb.lol (live positions) through the site's /api/planes proxy, adsbdb (routes, owners) and planespotters.net (photos); their limits, 429s, known issues and probes. What the app does with it is system-map's planes.md."
---

# adsb.lol and adsbdb: live planes

Part of the `apis` skill. Used by Planes
(`src/components/Apps/Planes/`): `aircraft.ts` asks adsb.lol where the
planes are, `adsbdb.ts` asks adsbdb who a plane belongs to and where its
flight usually goes, `photos.ts` asks planespotters.net for a photo of the
airframe, `picks.ts` holds Spotter's Picks, and `typeInfo.ts` fetches an
aircraft's page, with pictures and words from Wikipedia and Wikidata ([wikipedia.md](wikipedia.md)). The map and the place search are OpenStreetMap's
([openstreetmap.md](openstreetmap.md)): Photon for the place box, and
Nominatim's reverse lookup for the place a found plane is over.

What the app does with the answers (when a route is shown, Follow, What's
overhead?, the Spotter's Log and Picks): the `system-map` skill, `planes.md`.

## Contents

1. [adsb.lol: where the planes are](#adsblol-where-the-planes-are)
2. [The proxy: `/api/planes`](#the-proxy-apiplanes)
3. [adsbdb: routes and owners](#adsbdb-routes-and-owners)
4. [planespotters.net: a photo of the airframe](#planespottersnet-a-photo-of-the-airframe)
5. [Known issues](#known-issues)
6. [Probe](#probe)

## adsb.lol: where the planes are

Positions come from volunteers' ADS-B receivers, worldwide, a second or two
old. No key. `https://api.adsb.lol/v2/…`:

| Path | Gives |
|---|---|
| `point/{lat}/{lon}/{radius}` | Every aircraft within `radius` nautical miles. **250 at most**: a wider circle answers 403 with the text "radius exceeds 250 NM" |
| `callsign/{UAL188}` | Aircraft sending that callsign (the airline's three-letter ICAO code and the number, not the ticket's "UA188") |
| `reg/{N24979}` | The aircraft with that tail number (hyphens as painted: `G-XLEA`) |
| `type/{A388}` | Every aircraft of that ICAO type heard right now, anywhere. A common type (B738) is thousands of rows and over a megabyte |
| `hex/{a254dd}` | One airframe by its 24-bit address: how a chosen plane that is off the map is kept up with |
| `mil` | Every military aircraft heard right now, anywhere, in one call (62 to 109 on the days tried) |

Each reply is `{ ac: [...] }`; nothing found is an empty `ac`, with status
200. Fields the app reads (`toPlanes`): `hex`, `flight` (padded with
spaces), `r` (tail number), `t` (type code), `lat`, `lon`, `alt_baro`
(feet, or the string `"ground"`), `gs` (knots), `track`, `baro_rate`
(feet a minute), `squawk`, `seen_pos` (seconds since the position was
heard), `category` (size: A1 light, A2 small, A3 large, A4 and A5 heavy,
A7 rotorcraft, B1 glider; often missing). A `flight` of filler
(`@@@@@@@@`) counts as none. An aircraft heard but with no position has no `lat`/`lon`; the app
leaves it out. There is no aircraft name, only the type code.

- **Usage:** free and open data (ODbL), so the map's credit line says
  "Planes: adsb.lol". The app asks once every 20 seconds while its map is
  showing, and never while minimized, behind Find a Plane, or in a hidden
  browser tab.
- **It rate-limits bursts, and says so with a 429.** No limit is
  published for bursts. On 2026-11-15, nine `type/` lookups 1.1 s apart from a script
  were answered, then twelve in a row got 429; a later run 4 s apart still
  got three 429s in fourteen (the app's own checks were running too). So:
  never loop over types or planes, in the app or in a script. Spotter's
  Picks looks a card up only when it is clicked for that reason.
- **Coverage is where volunteers are.** Mid-ocean and remote land have
  none, so "not found" is worded "not being picked up right now", never
  "not flying".
- **No CORS header**, so a browser can't call it from the site. Hence the
  proxy.

## The proxy: `/api/planes`

`functions/api/planes/[[path]].js` (a Cloudflare Pages Function) passes
`/api/planes/v2/…` to `api.adsb.lol/v2/…`. It holds no key or secret.

- **adsb.lol allows 500 calls a day for each address without a key**, and
  answers 429 past that (its own docs, `api.adsb.lol/api/openapi.json`, read
  2026-12-23; `x-ratelimit-remaining` shows what is left). The Function's
  calls leave from Cloudflare addresses shared with other sites, so theirs is
  often gone already, on the live site and on previews. **A quick retry
  doesn't help**: single `curl`s seemed to get through on a second try (each
  opens a new connection, which can land on another address), but a real
  browser keeps one connection, and mostly keeps its answer, good or bad.
- **There is no key yet** (2026-12-28; Alex means to ask for one again).
  Without one it is luck, by which shared address a connection lands on: in
  held browser connections that day the preview got 1 reply in 21, then 10 in
  10 while the live site got 0 in 10, on the same proxy code. A key goes in
  `x-api-key` (free: 1,000 calls a day by a request form; the verification
  email has to be sent within 24 hours); commit 99ca6a9 has the code.
- So the app asks every 20 seconds, not 10 (planes glide in between), and once
  a minute after a 429. One person watching for an hour is about 180 calls.
- **adsb.fi can't stand in**: it answers a script, and refuses
  Cloudflare with a 403. It was built, tested on a preview and taken out
  (2026-12-23).
- **Nor can these without a key** (2026-12-28): airplanes.live answers 403
  "Missing or invalid API key" (it does send CORS headers); OpenSky reset
  the connection from a cloud machine, so it is untested from Cloudflare.
- Only the six paths above get through (a regular expression), so it is
  not an open relay. Anything else is a 404.
- It answers 429 when adsb.lol does, 502 for any other refusal and 504 on
  no answer in 10 s; `aircraft.ts` turns each into its own message.
- Replies carry `Cache-Control: public, max-age=5`, and the Function keeps
  each good reply in Cloudflare's cache for those five seconds
  (`caches.default`), so several visitors over one city cost adsb.lol one
  call. Cloudflare's outgoing addresses are shared with other sites, so
  adsb.lol's limit may bite the live site sooner than it does in dev: see
  the refusals above.
- **In dev, Vite proxies the same path straight to adsb.lol**
  (`vite.config.ts`; the `/api/planes` rule must stay above `/api`). So
  Planes needs only `npm run dev`, and **there is no twin route in
  `backend/main.py`**: that rule is for secrets, and this has none. The
  dev proxy does not filter paths; only the Function does.
- A change to `vite.config.ts` restarts the dev server by itself.
- In browser checks `/api/planes` is the one `/api` path that is canned
  like an outside service (know-how, `checking.md`).

## adsbdb: routes and owners

`https://api.adsbdb.com/v0/…`, no key, answers browsers from any site.

| Path | Gives |
|---|---|
| `callsign/{UAL188 or UA188}` | The airline, the origin and destination airports (codes, city, coordinates) that flight number usually flies, and both forms of the number (`callsign_icao`, `callsign_iata`) |
| `aircraft/{hex}` | Maker, model, registered owner and country |

Not known is a 404. Each answer is kept for the visit (`adsbdb.ts`), and
only a clicked plane is looked up, so a plane clicked twice costs one call.
A failed call isn't kept.

## planespotters.net: a photo of the airframe

`GET https://api.planespotters.net/pub/photos/hex/{hex}`, no key, answers
browsers from any site. `{ photos: [...] }`, empty when it has none; the
first has `thumbnail` (200 wide), `thumbnail_large` (420×280), `link` (its
page) and `photographer`.

- **Their terms:** show the thumbnail they send, make it a link to `link`,
  and credit the photographer beside it. `toPhoto` gives no photo at all
  when the link or the credit is missing. The panel shows
  "© name, planespotters.net" under the picture.
- **It turns away anything that isn't a real browser.** A script gets 403
  ("Server User-Agent strings must include a contact URL or email"), and
  headless Chrome's fetch fails outright. So the browser check stubs it,
  `npm run probe` can't cover it, and a live look needs the browser pane.
- One call for a clicked plane, kept for the visit. Coverage is good for
  airliners (a United 787 that adsbdb had no photo for has one here).

## Known issues

- *2026-11-16.* Right after the first deploy, the live proxy's first few
  calls took 9 to 10 seconds (two ran into its 10-second limit and answered
  504, "did not answer"); a minute later the same calls took about 2
  seconds, against 1 second direct. The app shows "took too long" and asks
  again in 20 seconds, so it mends itself. A new deploy serves the site's own page (HTML, status 200)
  for `/api/planes/…` until it is live: check the content type, not just
  the status.

- *2026-11-15.* airplanes.live (the same API shape) answers 403 with a
  note to email them, and OpenSky allows only its own website (CORS) with a
  small daily allowance. adsb.fi refuses
  Cloudflare ([the proxy](#the-proxy-apiplanes)).

## Probe

```bash
curl -s -A "personal-website-api-check/1.0" "https://api.adsb.lol/v2/point/51.47/-0.45/25" | python3 -c "import json,sys;a=json.load(sys.stdin)['ac'];print(len(a),'aircraft near Heathrow;',sum('lat' in x for x in a),'with a position')"; sleep 1
curl -s -A "personal-website-api-check/1.0" -o /dev/null -w "adsbdb %{http_code}\n" "https://api.adsbdb.com/v0/callsign/BAW117"
curl -s -o /dev/null -w "live proxy %{http_code}\n" "https://old-macos-2vr.pages.dev/api/planes/v2/point/51.47/-0.45/25"
```

`npm run probe -- planes` runs the first two. planespotters can't be
probed from a script (above).
