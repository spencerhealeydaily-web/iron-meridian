# Laredo Crossing | B0 test record

Open [the exercise](Laredo.html) in a browser, or print the three-page kit. The exercise is fictional. Its pressure track tests a decision about a crossing and never transfers an Earth province. The schematic is for reading orders, not final campaign artwork.

## Completed prototype work

| Work area | Deliverables |
| --- | --- |
| Tabletop | 01 coordinate map with road fork and orchard · 02 printable order cards and counters · 03 turn sheet with three openings |
| Command | 04 solo attacker · 05 solo defender · 06 sealed pass-and-play · 07 simultaneous eight-turn resolution |
| Maneuver | 08 selectable route preview and optional grid · 09 scouting and debris discovery · 10 two-stage construction and crew delay · 11 flank versus guard or screen |
| Support | 12 one-use flight choice · 13 temporary bridge damage and repair · 14 convoy route commitment · 15 interception and escort · 16 counterattack and depot cutoff |
| Debrief | 17 independent control, evacuation and repair results · 18 local replay restoration and undo · 19 downloadable order log |
| Verification | 20 deterministic rules and replay checks · 21 desktop and mobile-width browser suite · 22 static world art inventory and imagery gate |

These are work items within the roadmap. B0 still needs human feedback. Movement uses discrete spaces and scripted opponents. B1–B6 require separate prototype and campaign work.

## Scripted results

Rows are attacking scripts. Columns are defending scripts. Each cell gives final bridge pressure and convoy status. Positive favors attackers, negative favors defenders, zero is contested. Repairs were complete in all nine runs.

| Opening | Guard then north | Screen and hold | Escort south |
| --- | --- | --- | --- |
| Road rush | +2 safe | −1 exposed | +2 safe |
| Engineer flank | +2 safe | +1 exposed | 0 safe |
| Strike and repair | +1 safe | −1 exposed | +2 safe |

A road rush exploits a departing guard. The center defense gives up evacuation to hold the road but misses late flanks. The southern escort can save the convoy and screen a flank, leaving the road vulnerable. Earlier rules produced identical control and survival outcomes across the matrix. Separating screen and guard responses introduced distinct tradeoffs. This matrix does not establish human balance.

## Reproduce

- Run `node tests/laredo.test.mjs`. It runs the nine pairings, checks 1,020 legal next states sampled along their paths with the default reserve target, and covers additional edge cases. These checks are not exhaustive.
- With Chromium and Python Playwright installed run `python tests/laredo-browser.py`. Exercise each opening as attacker, defender and both players at 1366 × 768 and 390 × 844. Check handoff, replay after reload, undo, report export and layout. Browser sizing does not verify physical phones.
- Human review next. Switch roles and replay each opening. Ask both players which order changed the outcome, whether the affected route was legible and whether the opposing player could respond. Record surprises and any strategy that dominates after a role swap.

## M01 and M03 | Source inventory at 94814ca

Run `node tools/audit-world-art.mjs --json` for paths, totals and source lines. The static inventory found six city images, 73 roster images, six unit fallback images, 31 building images, one local planet texture and one relief input. All roster references resolved. Verify each asset’s use before retiring shared panel art.

| Area | Source and replacement check |
| --- | --- |
| Planet and tiles | map.js loads earth.webp and relief.jpg. satellite.js fetches GIBS Blue Marble and Landsat. Replace photography with an illustrated base and detail levels. Check relief provenance separately. Test cold, offline and old-cache entry. |
| Globe | globe.js consumes map textures. Verify four zoom levels with matching coastlines and no photographic flash. Keep intelligence satellite gameplay independent. |
| Towns and forces | map.js city images and art.js roster and fallback paths need regional settlements and formation miniatures with readable selection. Review panels separately. |
| Edges and travel | map.js coastline strokes, districts.js roads and water need illustrated shorelines, bridges and road surfaces. Keep current path legality independent of artwork. |
| Interface | index.html and ui.js imagery labels must match the active renderer. Check loading and failure states before removing attribution for assets still in use. |

The optional `--gate` currently exits 1 as expected. Twelve source lines require satellite review. Static scanning includes labels and comments, cannot prove runtime absence and does not replace network capture. The live renderer remains unchanged.

## Q02 | Paired playtest records

Use the same exercise build, opening preset and map for both games. Choose pass and play, finish eight turns, save the first report, then swap seats and repeat. Give each download a distinct filename. Use anonymous seat labels. Keep each participant's explanation of the route, flank and convoy result with the pair ID in the playtest log.

Place both reports beside a manifest such as `pairs.json`. Use the actual tested build ID in each record. Add a record per pair.

```json
[
  {
    "id": "pair01",
    "build": "0c365c7",
    "games": [
      {"attack": "P1", "defend": "P2", "file": "first.json"},
      {"attack": "P2", "defend": "P1", "file": "return.json"}
    ]
  }
]
```

Run `node tools/laredo-pairs.mjs path/to/pairs.json` using the rules from the tested revision. The checker verifies seat reversal and replays the reported orders. It rejects incomplete or solo games and inconsistent outcomes. Use separate runs for cohorts with different rules or experience levels. Build and participant labels are supplied by the observer. The checker cannot authenticate them.

The table splits results by build, preset and actual first attacking order. A game is one trial. A pair with different first moves contributes one game to each corresponding group. The bridge advantage flag requires strictly over 65% control for one side in at least 30 comparable games. Contested finishes count in the denominator. Review convoy escapes and damage separately. Check both players' explanations before drawing balance conclusions or changing the rules.

Run `node tests/laredo-pairs.test.mjs` for synthetic threshold and validation checks. No player evidence was generated by these tests.
