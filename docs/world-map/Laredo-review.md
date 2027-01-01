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

## Q02 scripted balance review | Laredo B0

**Decision.** Test early guard timing with people before adjusting movement speed or attack strength. Two matchups crossed the 65% bridge-control threshold. Both began with two bridge guards. Those turns occur before a road push can exert pressure. They can leave an engineering crew unopposed or let attackers scout for a strike.

[Printable human debrief](Laredo-debrief.md) · [Scripted matrix](../../tools/laredo-matrix.mjs) · [Regression test](../../tests/laredo-matrix.test.mjs)

**Method.** Use the first two cards from each of the three attacking and three defending scripts. Cross all nine combinations. Every pair of nine scripted commanders plays twice per combination, exchanging seats. Each commander has its own attack and defense policy for turns 3–8 and sees only prior resolved state. The same terrain, clock, starting positions and support rules apply to all 324 pairs. All 648 games replayed against the B0 engine and passed the paired report checker. These deterministic scenarios share strategies and often converge on identical moves. Treat the frequencies as diagnostics. No player participation or skill effects were measured.

| First two attacker orders | First two defender orders | Attack holds | Defense holds | Contested | Convoy safe | Distinct order histories |
|---|---|---:|---:|---:|---:|---:|
| Road twice | Guard twice | 44 | 17 | 11 | 36 | 45 |
| Road twice | Counter, screen | 32 | 28 | 12 | 37 | 46 |
| Road twice | South, escort | 43 | 19 | 10 | 40 | 44 |
| Scout, build | Guard twice | **53** | 11 | 8 | 37 | 55 |
| Scout, build | Counter, screen | 33 | 21 | 18 | 40 | 51 |
| Scout, build | South, escort | 40 | 17 | 15 | 40 | 51 |
| Road, scout | Guard twice | **52** | 9 | 11 | 36 | 55 |
| Road, scout | Counter, screen | 42 | 21 | 9 | 40 | 54 |
| Road, scout | South, escort | 42 | 13 | 17 | 40 | 52 |

Each row includes 72 games. One game in Road twice against Counter, screen ended with repairs outstanding. All other crossings were intact at turn eight.

### Counterplay

- **Scout, build against Guard twice.** Attackers held the bridge in 53/72 games (73.6%). Changing the defender opening to Counter, screen reduced that to 33/72 (45.8%). Screening can delay construction. In 16 of the original 53 attacking wins, one different legal defense order after the opening could prevent the win. For example, with policies 0 and 2, taking the shorter north exit on turn three instead of south brought a defender back a turn sooner. The bridge ended contested and the convoy escaped either way.
- **Road, scout against Guard twice.** Attackers held the bridge in 52/72 (72.2%). Counter, screen reduced that to 42/72 (58.3%). A single changed response could prevent 11 of the 52 wins. With policies 8 and 0, a turn-three counterattack instead of a third guard left the bridge contested. The convoy remained exposed in both runs.
- **Check for an evacuation bias.** Policy 6 as defender saved every convoy and lost every bridge. Removing every pair that included that commander still left 39/56 and 41/56 attacking wins in the two flagged cells. No individual attacking opening exceeded 65% across all three defenses. Guard twice conceded the crossing in 149/216 games (69.0%). Ask whether players can see when guarding begins to matter and whether the extra southbound move is worth the protection.

The changed-order check exhausts legal alternatives at one turn, then lets both original policies react. It uses hindsight to look for available counters. A player may have lacked the information to choose that action. No campaign parameters were changed. Human explanation checks and observed paired outcomes remain open.

Run `node tools/laredo-matrix.mjs` for summaries and first counterexamples. Add `--all` to include every command history. Run `node tests/laredo-matrix.test.mjs` and `node tests/laredo-pairs.test.mjs` to verify role reversal, determinism, replay validation, thresholds and sensitivity checks.
