---
name: planes
description: "How Planes decides what to show: when a route is trusted, gliding, trails, Follow, plane shapes, Spotter's Picks, What's overhead? and the Spotter's Log. Its services are apis' adsb.md."
---

# Planes

Part of the `system-map` skill. How the app decides what to show, and why. The
code is in `src/components/Apps/Planes/`. Where its data comes from, the
`/api/planes` proxy, each service's limits and how to probe them: the `apis`
skill, `adsb.md`.

## Contents

1. [How the app keeps it right](#how-the-app-keeps-it-right)
2. [Shapes on the map](#shapes-on-the-map)
3. [Spotter's Picks](#spotters-picks)
4. [What's overhead?, and the Spotter's Log](#whats-overhead-and-the-spotters-log)
5. [Ideas not done yet](#ideas-not-done-yet)

## How the app keeps it right

- **A chosen plane off the map is still asked for** (`keepUp` in
  `Planes.tsx`): `hex/…` at most every 18 seconds, given up after three
  blanks in a row. Before that, a plane that left the map froze.
- **Follow asks no oftener.** It moves the map every second, and `nudge`
  marks those moves so they don't set off a request; the regular round
  carries on.
- **The route line is the shortest way by way of the plane** (`routeLine.ts`),
  not the path flown or filed, and is drawn only when `routeFits` passes. The
  miles to go are in a straight line. No arrival time: it would be a guess.
- **Emergency codes**: 7700 and 7600 are flagged, with a note that they can be
  set by mistake. 7500 (hijack) is left out on purpose, as false alarms are
  common.

- **A route is checked against where the plane is** (`routeFits`). adsbdb
  lists what a flight number usually flies, and airlines reuse numbers. On
  2026-11-15 it gave Cleveland to San Francisco for UAL2811, which was at
  2,675 ft about to land at Newark. So the route shows only when the plane
  could be on it: on the ground at one of the two airports; below 10,000 ft
  within 150 nm of one; and not more than 10% plus 75 nm off the direct
  line. Otherwise the row is left out and the airline stays. The row is
  labelled "Usual route" because a route that passes can still be wrong.
- **Planes glide between updates** (`coast`): each second a plane is moved
  along its track at its speed from when its position was heard, for 30
  seconds at most, and never on the ground. The numbers in the panel are
  only ever what the plane sent.
- **The chosen plane leaves a trail** (`extendTrail`): the positions the
  app has heard for it while watching, joined up, with the end following
  the plane as it glides. It is not the flight's whole path, only what was
  seen. A silence of more than 45 seconds starts it afresh, so a gap is
  never drawn as a line the plane didn't fly; it keeps 120 points, about
  twenty minutes.
- **Find a Plane tries the likeliest lookup first** (`lookupOrder`): a
  hyphen means a tail number; four characters or fewer a type, then a
  flight, then a tail number; anything else a flight, then a tail number.
  It stops at the first that finds something. A ticket number that found
  nothing (`UA188`) is translated by adsbdb to the callsign (`UAL188`)
  and tried once more. Four calls at the very most.
- **A found plane says what it is over** ("over New Jersey, United
  States"): one Nominatim reverse lookup at state level (`place.ts`), for a
  single result at once and for a list only when a row is clicked. Nothing
  mapped there reads "Open sea"; a failed lookup says nothing. Planes
  clicked on the map aren't looked up: the map already says where they are.
- **The map opens over the visitor's own sky** (Alex, 2026-11-16: "when I
  hear a plane go by I can check what it was"). Opening asks the browser
  for the location, quietly: a no, or no answer, leaves the map over New
  York with nothing said, and the crosshair button (the same mark as Field
  Guide's) explains itself if pressed. Someone
  who has already said yes never sees New York first: the map holds its
  first request until their position arrives, three seconds at most, so
  no call is spent on the wrong city.
- **On a phone** (under 800px, or any touch screen) the tabs, buttons,
  filter and rows are big enough to tap and the place box is 16px. The
  chosen plane is a strip along the bottom of a small window, a fuller sheet
  in a tall one, and beside the map in a wide one (`Planes.css`, by the
  window's size). Planes is one of the phone Dock's five (Safari gave
  up its place, 2026-11-16).
- **The Filter button hides kinds of aircraft** (the six of `shapes.ts`), with a
  count of each in view. It only hides markers: the same planes are asked
  for, and the chosen plane stays whatever its kind.
- **The circle asked for is the map's**, middle to corner, with the spot
  rounded to two decimals. Zoomed out past 250 nm the status line says
  only the middle is covered.

## Shapes on the map

`shapes.ts`: each plane is drawn as one of six kinds (jet, heavy,
four-engine, twin turboprop, light, helicopter), bigger for bigger
aircraft. `kindOf` goes by the type code when it is in one of two short
lists (four engines, twin turboprops), otherwise by `category`; no
category and an unknown type is drawn as a jet. All original drawings, and
no extra requests. A type missing from the lists just gets its category's
shape: add it to the list.

## Spotter's Picks

`picks.ts`: the cards Find a Plane opens on. Each is an ICAO type code, a
name, a line about it and its English Wikipedia article.

- **A card is looked up only when clicked** (`type/{code}`, or `mil` for
  the military card). Never count them all for the cards: see the 429s
  in `adsb.md`.
- **The pictures are one Wikipedia call** the first time Find a Plane
  opens: `w/api.php?action=query&prop=pageimages&pithumbsize=330&pilimit=max&redirects=1&origin=*&titles=A|B|…`.
  A renamed article still works (`toPickImages` follows `redirects`); a
  card with no picture shows a dark panel. The line under the cards says
  where the pictures come from, and each card's result links its article.
- **A card opens the aircraft's page** (Alex, 2026-11-16: a list of
  flights alone "isn't very intuitive"; Field Guide's species page was the
  model). `typeInfo.ts` fetches, on the click and once a visit:
  - the opening of its Wikipedia article and a 500px picture, in one call
    (`prop=extracts|pageimages|pageprops&exintro=1&explaintext=1`), cut to
    about 700 characters at the end of a sentence (`trimStory`);
  - its first flight, entry into service, retirement, wingspan, length and
    height from Wikidata (`wbgetentities&props=claims`, the id from
    `pageprops.wikibase_item`), lengths in feet first.
  Nothing on the page is written by hand except the card's one line, and
  the page says which part came from where. **Wikidata's "number built" is
  left out on purpose:** it said 110 for the 747-8 on 2026-11-16, and 155
  were built. Only facts that can't go stale are shown.
- **Under it, a world map of where each one is right now**
  (`WorldMap.tsx`), drawn from the lookup Find a Plane already made: the
  same shapes, fitted to hold them all, 400 planes at most. A tap opens
  that plane in Sky. Every search with results gets the map, typed ones
  too; the list stays below it.
- **Adding a card:** check the code first, `curl -s
  https://api.adsb.lol/v2/type/<CODE>`, at a time of day the type would be
  flying, and read a few tail numbers back. Codes confirmed that way on
  2026-11-15: A388, B748, B744, MD11, A35K, A124, C17, K35R, H47, C130,
  C172, GLF6, DHC6. The rest (BLCF, A3ST, A337, C5M, B52, U2, V22, A400,
  SPIT, P51, DC3, CL2T, SHIP) had none in the air when tried and rest on
  ICAO's designator list.

## What's overhead?, and the Spotter's Log

*2026-12-23.* `overhead.ts` (sums and words, no calls), `log.ts`,
`PlanePanel.tsx`, `SpottersLog.tsx`.

- **One call:** `point/…/30` round the visitor, on the press of the button.
- **Ranked by height in the sky, not distance**: a jet 3 miles off at 30,000
  ft is easier to see than one 10 miles off at 2,000 ft. A plane counts at 15
  degrees or more above the horizon, or within 2.5 nm at any height.
- **The last minute counts too**: each plane is run back along its track, as
  a high jet's sound takes half a minute to arrive. It assumes straight
  flight, so a turning plane can be ranked wrong; the next three are offered
  under "Not it?".
- **Altitudes are above the sea.** The visitor's own height is taken off when
  the browser gives it (phones do, computers mostly don't), so on high ground
  a computer puts planes higher in the sky than they are.
- A location good only to 3 km or worse gets a warning in the panel.
- **Nothing enters the log by itself.** The app's answer is a guess, so the
  visitor presses "I saw it". One entry a type code; the same airframe counts
  once a day. Saved in localStorage (`planes-spotters-log-v1`), per
  browser. Safari clears a site's storage after seven days of Safari use
  without a visit.

## Ideas not done yet

- Carrying the Spotter's Log between a phone and a computer: it would need an
  account or a file to move across.

- The whole of a flight's path so far. The trail only knows what the app
  has heard; adsb.lol's map keeps full traces, but its API doesn't offer
  them.
