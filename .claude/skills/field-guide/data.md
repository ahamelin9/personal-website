---
name: data
description: What iNaturalist's fields really mean, the decisions behind the tabs, badges and range map, how native, endemic and introduced are decided, and spot-checks that prove the data is right.
---

# Field Guide: its data, and why it is shown as it is

Part of the `field-guide` skill. What the app does, and which file holds what,
are in `SKILL.md`.

## Contents

1. [What iNaturalist's API really returns](#1-what-inaturalists-api-really-returns)
2. [Decisions, and why](#2-decisions-and-why)
3. [Native, endemic, introduced: how it's decided](#3-native-endemic-introduced-how-its-decided)
4. [Checking the data is right](#4-checking-the-data-is-right)

## 1. What iNaturalist's API really returns

Base URL: `https://api.inaturalist.org/v1`. The endpoints the app uses:

| Endpoint | Used for | Gotcha |
|---|---|---|
| `observations/species_counts` | The places list and the totals | Params: `lat`, `lng`, `radius` (km), `iconic_taxa` or `taxon_id`, `quality_grade=research`, `hrank=species`, `month`, `page`, `per_page`. `per_page=0` returns only the total. |
| `taxa/{ids}` | Full records, with `ancestors` and `conservation_statuses` | At most 30 ids per call; more gives "Too many IDs" (`TAXA_BATCH_SIZE`) |
| `taxa` | The random discovery feed | **Ignores `iconic_taxa`** (returns the same page whatever you pass). Filter by `taxon_id` (an ancestor id) instead. |
| `taxa/autocomplete` | Species search | Can return a "complex" before the species. When checking, pin the taxon id (ivy is 55882, not the "Hedera helix complex"). |
| `taxon_ranges/{id}` tiles | The known-range layer | **The current range, introduced areas included.** Not the native range. |
| `grid` tiles | The sightings layer | Accepts `color`, like `taxon_ranges` |
| `observations/histogram` | When to look | `interval=month_of_year`, `date_field=observed` |
| `identifications/similar_species` | Similar species | |
| `places/…` | Checklist places | Admin level 0 is a country, 10 is a state or prefecture |

Field meanings that bit us:

- **The iconic taxon `Animalia` means "other animals"**: worms, crabs,
  slugs' relatives. It does not mean all animals. Birds, mammals, insects
  and fish each have their own iconic taxon.
- **Sharks and rays have no iconic taxon.** They fall under `Animalia`.
  That's why the Fish tab filters by `taxon_id=47178,47273` (bony fish,
  then sharks and rays).
- **`conservation_status` (singular) is useless:** `status_name` is always
  null, and it is often missing or a NatureServe rank. Use
  `conservation_statuses[]` and take the IUCN Red List entry with no place
  (`conservation.ts`).
- **Rate limits:** bursts get HTTP 429, so iNaturalist calls go through
  `fetchWithRetry`. The limits, symptoms and test pacing are in the `apis`
  skill (`inaturalist.md`).

Wikipedia: `en.wikipedia.org/api/rest_v1/page/summary/<title>`. Its `type`
can be `disambiguation` ("Robin" is one).

## 2. Decisions, and why

Each of these fixed a real error found in the audit of 2026-11-09. Don't undo
them without a new reason.

| Decision | Why |
|---|---|
| **All Species sends no group filter** | It used to send `Plantae,Animalia,Fungi`, which left out every bird, mammal, insect and fish: Tokyo showed 2,091 species of 5,145. Busy cities now pass `MAX_SPECIES_FOR_BREAKDOWN` (4,000) and get a plain total with no status counts. That was agreed with Alex. |
| **Tabs are named for exactly what they hold** | "Wildlife (Fauna)" held only mammals, reptiles and amphibians, and "Insects" held spiders too. Fungi, fish and molluscs had no tab: Portland's 5th most-seen species, the Pacific banana slug, was in no tab at all. |
| **The range layer is "Known range (may include introduced areas)", in neutral slate** | It used to be native green, which showed house sparrows and starlings as native across North America. Green means native only where a checklist says so. |
| **Conservation status comes from `conservation_statuses`** | The old field was always empty, so the chip never appeared. Now the panda shows VU and the crested ibis EN. |
| **The Wikipedia guard** | It tries the article iNaturalist links to first and skips disambiguation pages. A page found only by common name has to match on Wikidata (P225, scientific name, sharing the genus or epithet), so "Paris" can't stand in for the plant. |
| **Hotspots are named by city** | Each searches the chosen radius around a city centre. "Sinnoh (Hokkaido)" promised all of Hokkaido but searched around Sapporo. |
| **Endemic is its own badge (purple), and counted inside Native** | "Found only here" is the most interesting thing a field guide can say. The Native count and filter include endemic species, so the totals still add up. |
| **"Unknown" is never read as native** | A missing status means no source says. Common does not mean native: white clover is one of the most-seen plants in Tokyo and is introduced there. |
| **Lineage shows only the classic ranks** | Kingdom, phylum, class, order, family, genus, species. The in-between ranks (subphylum, tribe) would double the depth for little gain. |
| **The range view stays mounted but hidden while you look at a place** | So Back returns to it without reloading, with expanded rows still expanded. |
| **The range map's first zoom isn't animated** | See know-how (`maps-and-layout.md`): Leaflet threw `_leaflet_pos` when you clicked away mid-zoom. |

## 3. Native, endemic, introduced: how it's decided

The full rule and its reasons are in the header comment of
`establishmentStatus.ts`. In short, in the order `classifyStatus` applies
them:

1. **"Introduced" at the country or the state level wins.** A species
   introduced to the whole country can't be native to part of it.
2. **Endemic to the state** (or prefecture), **then endemic to the
   country.**
3. **Otherwise the state's answer, then the country's.** The state comes
   first because "native to the country" says little about a big one: black
   locust is native to the US but introduced in New York.
4. **No checklist answers:** use iNaturalist's per-sighting native/introduced
   flags inside the circle, but only when they all agree.
5. **Anything else is Unknown.**

A few more rules:

- Only country and state checklists count. County and city lists only added
  disputed calls in testing, and continent lists are too broad ("native to
  Asia" includes white clover).
- Every badge's tooltip names its source ("per Japan checklist").
- Endemic badges also name the place: "found nowhere outside Japan".

## 4. Checking the data is right

When Alex asks "is this accurate?", or after a data change, spot-check
against live iNaturalist. These answers were confirmed on 2026-11-09:

| Case | Expected |
|---|---|
| White clover around Tokyo | Introduced (Japan checklist) |
| Oregon grape in Oregon | Native |
| European starling in Oregon | Introduced |
| Common ivy (taxon 55882) in Oregon | Introduced |
| Houttuynia around Tokyo | **Disputed inside iNaturalist itself:** the Japan list says native, the Tokyo list says introduced. The app follows the more local list and names it. That's not a bug. |
| *Delphinium leucophaeum* in Oregon | Endemic (US/Oregon data) |
| Honolulu | About 46 of the 500 most-seen species are endemic to Hawaii (ʻōhiʻa lehua, koa, Hawaiian monk seal) |
| Tokyo endemics | All from the Japan checklist (the Tokyo list marks none): green pheasant, Japanese green woodpecker |
| All Species around Tokyo / Portland | About 5,145 / 5,475 species within 25 km (Tokyo was 5,152 on 2026-11-15) |
| Giant panda (taxon 41659) / crested ibis / red fox / monarch | IUCN VU / EN / LC / LC |
| Wikipedia summaries | 49 of 50 matched the right article. The miss was the single-species genus *Tellima*. |

Counts drift as people add sightings, so a total within a few percent is a
pass. A badge that flips is worth a look.

To compare a species total with the app's "Of N species within 25 km", use
the same circle and filter (this is Tokyo, with no group filter):

```bash
curl -s 'https://api.inaturalist.org/v1/observations/species_counts?lat=35.6762&lng=139.6503&radius=25&quality_grade=research&hrank=species&per_page=0' | python3 -c 'import json,sys;print(json.load(sys.stdin)["total_results"])'
```

To check many species, pace the requests (about 1 per second for iNaturalist
and Wikipedia).
