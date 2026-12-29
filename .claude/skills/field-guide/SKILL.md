---
name: field-guide
description: The Field Guide app (src/components/Apps/FieldGuide/), the biggest app on the site. Covers what it does (Search Places, Search Species with its 📅 Newly named and 🎲 Random galleries, the Specimen Inspector, Back), which file holds what, what iNaturalist's API fields really mean, the decisions behind the tabs, the badges and the range map, how native/endemic/introduced is decided, and the live spot-checks that prove the data is right, and how the list of newly named species (New Species) is built and checked. Read it before any Field Guide change, when Alex asks whether its information is accurate, or when its data looks wrong (missing species, wrong badges, an empty chip, a wrong Wikipedia article).
---

# Field Guide

A naturalist's field guide in a retro Mac window. It has two modes:

- **Search Places** lists what lives around a place.
- **Search Species** shows where a plant or animal lives. Until you track
  one, a toggle beside Track picks its gallery: **📅 Newly named**, the
  species named in the last few years, newest first (the default), or
  **🎲 Random**, a draw from the archive.

Its data comes live from iNaturalist, plus OpenStreetMap for places and
Wikipedia for summaries, except the newly named list (New Species), which is built ahead
from Wikidata and checked against Catalogue of Life and IPNI. No key is
needed.

## Contents

1. [What's in it](#1-whats-in-it)
2. [Which file holds what](#2-which-file-holds-what)
3. [Testing a change](#3-testing-a-change)
4. [Ideas not done yet](#4-ideas-not-done-yet)

Two files of their own:

- [`data.md`](data.md): what iNaturalist's fields really mean, the decisions
  behind the tabs and badges (don't undo these by accident), how native,
  endemic and introduced are decided, and checking the data is right.
- [`new-species.md`](new-species.md): the 📅 Newly named gallery and its list.

---

## 1. What's in it

**Search Places** (the default). It opens on what lives around the visitor
(Alex, 2026-11-16), and on Tokyo when their location isn't to be had. The
wrapper `FieldGuide` in `FieldGuide.tsx` decides before the app proper
(`FieldGuideApp`) mounts: someone who has already allowed location waits
up to three seconds for their position and never loads Tokyo; anyone else
gets Tokyo at once and the browser's prompt, and a yes then moves the
guide to them. A no says nothing; the crosshair button still explains
itself when pressed.

- Ways to pick a place:
  - type a place (Nominatim search, with suggestions);
  - **Near Me**, the crosshair button next to Explore, which uses browser
    geolocation and names the spot with a Nominatim reverse lookup;
  - a **Hotspot**: Tokyo (Kanto), Kyoto (Johto), Sapporo (Sinnoh) or
    New York City (Unova).
- Radius 10, 25, 50 or 100 km, with a map preview of the circle (`MapPreview`).
  Both maps grow with the window's height (know-how, `maps-and-layout.md`).
- **Category tabs:**
  - All Species, Plants, Fungi, Birds, Mammals, Reptiles & Amphibians,
    Insects & Spiders, Fish, Molluscs;
  - in a narrow window the closed tabs shrink to their icons.
- **Status summary**, for example "Of 251 bird species within 25 km…", with
  Native, Endemic, Introduced and Unknown counts that also filter the list.
- **In season now**, a checkbox that limits the list and the counts to
  species seen in this month in past years.
- A species grid with infinite scroll. Each page is 36 species
  (`PAGE_SIZE`).

**Search Species:**

- Searches with taxa autocomplete. Before you search, the 📅 | 🎲 toggle
  beside Track (`BrowseSide`) picks a gallery: **📅 Newly named** (below;
  the default, costing no API call) or **🎲 Random**, an endless draw from
  the tab's taxa (`drawFrom`; All mixes groups). The group tabs serve both;
  a new tab draws afresh. While a species is tracked neither side is down,
  and pressing one goes back to that gallery.
- The **range view** (`SpeciesRange`) shows:
  - a header card with a conservation chip;
  - a map with two layers: the known range and the sightings grid
    (`RangeMap`);
  - **Where it lives**: continents, then countries, each Native, Introduced
    or Present;
  - an encyclopedia summary;
  - similar species.
- Click a country to explore that place.

**📅 Newly named** (New Species): cards for species named this year and
in the five before, newest first, each with the month it was named (the
year where that is all that's known); the category tabs with a count on
each; **Named in** (Lately, or one year) where places mode has its filter
box. A card opens the inspector. All of it, the list's build included:
[new-species.md](new-species.md).

**Specimen Inspector** (the modal you get by clicking a species):

- photo, stats, the status here, and the global IUCN status;
- **When to look**: a sightings-by-month chart (`MonthChart`) and the peak
  months;
- the encyclopedia summary;
- the 🧬 **Lineage** tree (kingdom → species). Clicking a group row opens
  that group's range;
- from Newly named, a **Named** row (the day and the journal) and **📄 Read
  the Paper** (new-species.md).

It sits between the menu bar and the Dock (the Wii's channel bar), sized
from the screen that shows, not `vh` (know-how, maps-and-layout, "A dialog
runs off … a phone's screen").

**Back**: a "◀ Back to …" button above the tabs, on the left.

- It returns you to the exact spot after a jump: the mode, the place or
  species (or the gallery, with its side, tab and year), the scroll
  position, and the inspector if one was open.
- It works both ways (place → species range, and range → place), up to 20
  steps (`MAX_BACK_STEPS`).
- Clicking a mode tab yourself (Search Places, Search Species) starts
  fresh and clears the Back history. The toggle's side is kept; Newly
  named's tab and year go back to All and Lately.

## 2. Which file holds what

| File | Holds |
|---|---|
| `FieldGuide.tsx` | The app: state, the modes, the places list, the inspector, Back, Near Me, the hotspots (`POPULAR_LOCATIONS`), the Wikipedia guard (`isArticleAboutTaxon`), the month histogram |
| `categoryTabs.ts` | The group tabs (`CATEGORY_TABS`): label, tooltip, the `species_counts` filter, the taxa 🎲 draws from (`drawFrom`, `drawFromFor`) and the noun ("bird species"), shared by Search Places and both species galleries |
| `newSpecies.ts`, `newSpecies.json`, `NewSpeciesView.tsx` | 📅 Newly named (New Species): its loader and helpers (tested in `newSpecies.test.ts`), the built list, and the cards ([new-species.md](new-species.md)) |
| `SpeciesRange.tsx` | The range view in Search Species. Exports `TaxonSuggestion`, `TaxonAncestor`, `TaxonDetail` |
| `RangeMap.tsx` | The Leaflet map with the `taxon_ranges` and `grid` tile layers |
| `MapPreview.tsx` | The small Leaflet map of the search circle |
| `establishmentStatus.ts` | Native, endemic, introduced or unknown: checklists, sighting flags, totals, `fetchWithRetry`, caches. **Pure logic, fully unit-tested.** |
| `establishmentStatus.test.ts` | Unit tests for the status rules, with a mocked `fetch` |
| `conservation.ts` | The global IUCN status from `conservation_statuses` |
| `months.ts` / `months.test.ts` | `peakMonths()`: "Apr–May, Sep–Oct", "year-round"…, and its tests |
| `MonthChart.tsx` | The 12-column sightings chart, with the current month highlighted |
| `palette.ts` | The two colours handed to iNaturalist's map tiles (range and sightings). The whole colour key is the `--fg-*` custom properties on `.fieldguide-app` in `FieldGuide.css`; **these two mirror `--fg-range` and `--fg-sightings` there: change both together.** |
| `useGridColumns.ts` | How many cards fit on a row, measured from the element and not the browser (it returns a callback ref) |
| `FieldGuide.css` | All the styles. It uses container queries (`container-type: inline-size`) at 1000, 830 and 480px |

To find a function in `FieldGuide.tsx`, search for its name. Line numbers
move:

```bash
grep -nE '^\s{2}const [a-zA-Z]+ = (async )?\(' src/components/Apps/FieldGuide/FieldGuide.tsx
```

## 3. Testing a change

1. `npm test` covers the status rules, the month runs and New Species'
   list and helpers. Add a test to `establishmentStatus.test.ts` for any
   rule change. Its `fetch` mock shows how to fake the checklist responses.
2. `npm run check -- --fast` for types and lint. Both print nothing when all
   is well.
3. `npm run check` runs `new-species-check` for any Field Guide change (it
   also drives the 📅 | 🎲 toggle, Named in, the inspector, the range jump
   and Back from Newly named).
   Check the rest in a real browser with know-how (`checking.md`). It
   covers the helper, pacing and window sizes. What's specific to the Field
   Guide:
   - `openFieldGuide()` opens the window; maximize it for list checks;
   - a list is ready when `.species-card` exists and
     `.fieldguide-loading-box` is gone;
   - fake Near Me with `setGeolocation(lat, lng)`.

Selectors that held up in tests:

- `.dock-item` (with the text "Field Guide"), `.window-maximize`
- `.category-tab[aria-label="Birds"]`
- `.status-summary` (its buttons hold the counts)
- `.species-card .species-badge`, `.location-badge`
- `.fieldguide-quick-locations button`, `.fieldguide-back-btn`
- `.near-me-btn`
- `.mode-tab` (by its text: Places, Species, New), `.new-species-view`,
  `.category-tab-count`, `.new-species-year`

## 4. Ideas not done yet

For the app's history, use
`git log --oneline -- src/components/Apps/FieldGuide`.

Ideas raised but not asked for yet:

- recent sightings;
- a life list;
- bird sounds;
- showing the endemic place on the badge itself (offered 2026-11-09, no
  answer yet);
- New Species: a link for the plants with no DOI (most of IPNI's), to
  their IPNI record, which cites the journal page (offered 2026-12-06).

**Next: Named in back to 1940** (Alex said yes, 2026-12-06, for a later
week): the plan and what was found out are in new-species.md, section 6.
