# Progress log

## 2026-12-03: Session 1, v0.1 first playable

**Built:**
- Map pipeline from Natural Earth:
  - 2,788 provinces and 186 sovereign nations
  - land adjacency, coastal sea routes, graticule
  - population and GDP split by real city populations
- Simulation (`sim.js`):
  - hourly ticks
  - daily economy with 6 resources and budget sliders
  - GDP growth with convergence for poor nations
  - stability
  - buildings (8 types, including hospitals)
  - 12 unit types
  - armies, pathfinding, combat with class counters, healing (hospitals and medicine tech)
  - occupation and capture, capitals relocating, elimination
- Diplomacy:
  - opinion matrix seeded from real blocs (NATO, CSTO, EU) and tensions
  - treaties (NAP, trade, access, alliance), defensive alliance cascades
  - war, peace, sanctions, aid, demands, offers inbox
- Nuclear:
  - approximate real arsenals
  - delivery requirement, missile defense interception
  - fallout, world opinion collapse
  - damped AI retaliation including allies' nuclear umbrella
- Research: 37 techs in 8 branches, bought instantly with RP (no timers).
- Rule-based AI for all nations: spending, recruitment, war moves, peace, rare wars,
  desperate nuclear use.
- Claude diplomacy (`claude.js`, artifact `sample` capability):
  - player messages and proposals get in-character replies and decisions
  - "Consult world leaders" runs a strategic review of up to 5 engaged nations in one call
  - rule fallback when Claude isn't available
- Real-time loop:
  - 1 real hour = 1 game day at 1x; 6x, 24x, and 120x speeds
  - catch-up for time away (at 1x, capped at 400 days) with a "while you were away"
    briefing
- Saves: artifact db in chunks under the player's private path, plus a localStorage
  backup, plus copy/paste save codes.
- UI:
  - top resource bar
  - province and army dossier
  - tabs: Nation, Research, Diplomacy, Military, Nuclear, Log
  - map modes: political, diplomatic, economic
  - start screen featuring the USA and Haiti
  - mobile bottom sheets

**Known issues / next:**
- Haiti's early game is very slow; it needs a balance pass after playtest feedback.
- Hawaii's sea routes go to Kiribati and the Marquesas, not California. Proper ocean zones
  are planned for Phase 2.
- Province population distribution is approximate. Alaska and Wyoming are overstated.
- Waiting on the Phase 0 CHECKPOINT playtest.

## 2026-12-03: Session 2, v0.2 unit movement polish

**Built:**
- Smooth movement: army markers glide between hourly ticks instead of hopping. The main
  loop passes the elapsed part of the next tick to the map (`map.frac`), and
  `displayProg()` in sim.js projects progress along the current edge. It respects the same
  hold rules as the sim (`armyHolds()`, now shared with `moveArmies`).
- Drag to move: press on one of your army markers and drag onto a province. A green route
  preview with an arrival time follows the pointer, and a red "No route" mark shows when
  the province can't be entered. Works with touch too.
- Hover preview: with one of your armies selected, hovering a province previews the route
  and ETA.
- Right-click to move (already existed) now takes Shift to add a waypoint
  (`extendMove()`), and drag + Shift does the same.
- One ETA estimate everywhere (`pathDays()`): counts sea legs, infrastructure, logistics
  tech, and capture pauses. The army panel uses it too.
- Pathfinding uses a binary heap instead of a linear scan (faster for the AI and for live
  previews).
- Tests: new assertions for path validity, ETA, glide vs. actual tick, waypoints, and the
  heap pathfinder. USA 60 and HTI 30 print ALL OK. Checked in headless Chromium: drag,
  hover, right-click and Shift waypoint all work, with no page errors.

**Notes:** no save format change. `game/data/` must exist before `build_map.mjs` writes
world.json (`mkdir -p game/data`).

**Next:** Better unit counters (NATO-style symbols, stack split/merge UI, box select).

## 2026-12-03: Session 3, v0.3 unit counters

**Built:**
- NATO-style counters (`game/js/symbols.js`, no DOM in the drawing code): frame shape by
  relation (friendly or allied = blue rectangle, at war = red diamond, everyone else =
  green square; air units get an arched frame), a function icon by the stack's main unit
  type (infantry X, armor oval, mech X+oval, artillery dot, air defense dome, SF, F, B,
  drone chevron, ship, sub), and an echelon mark by stack size (II, III, X, XX, XXX). Also
  a unit-count badge, a strength bar, and a "moving" arrow. The same symbols appear as
  small images in panels (`symbolURL`).
- Army panel: composition by type with symbols and strength, plus a −/+ stepper per type
  to choose what to split off (`splitCounts` takes the healthiest units). "Split in half",
  "One army per type" (`splitByType`), and a per-army "Merge in" list for armies in the
  same province, plus "Merge all". Split-off units keep the parent army's orders.
- Box select: Shift+drag on empty map, or the "Box select" toggle (bottom right, for
  touch). A group panel lists the selected armies, with Move all, Stop all, and "Merge
  where together". Right-click or drag sends the whole group; each army takes its own
  route. The preview draws every route and shows "reachable/total · slowest ETA".
- Tests: new split and merge assertions. USA 60 and HTI 30 print ALL OK. Checked in
  headless Chromium: box select, group move, split with the stepper, group merge, and the
  toggle button, with no page errors.

**Notes:** no save format change.

**Next:** Map visuals (terrain shading, coastlines, city dots by zoom). That item's
terrain shading should lay groundwork for Phase 1.5 terrain data where it can.

## 2026-12-03: Session 4, v0.4 terrain relief and cities

**Built:**
- Terrain hillshade (`game/data/relief.jpg`, 4000×2080, about 600 KB): Natural Earth
  shaded relief (public domain), reprojected into the game's Natural Earth projection.
  - `tools/build_relief.mjs` writes lon/lat per map pixel with d3; `tools/build_relief.py`
    samples the source.
  - It removes the color tint by dividing by a land-only blur (no coastal halos),
    neutralizes water, and soft-knees the result so plains stay calm while mountain slopes
    stay strong.
  - Stored as neutral gray (128 = no change) and drawn with `overlay` blending over every
    map mode, a bit stronger when zoomed in.
  - Menu has a "Terrain shading" on/off switch (kept in localStorage).
- Source data: the relief image comes from the `basemap-data` wheel on PyPI, because the
  Natural Earth raster CDN is blocked from cloud sessions. `tools/fetch_data.sh` now
  pulls it.
- Towns: `build_map.mjs` exports `towns` (cities of 100k+ plus national capitals;
  name, x, y, population in thousands, capital flag, province). The map shows them by
  zoom: capitals and 6M+ cities first, down to 100k cities when fully zoomed. Capitals
  get a ringed dot.
- One build command: `tools/build_data.sh` makes world.json and relief.jpg. README and
  AGENT_INSTRUCTIONS are updated, and relief.jpg is gitignored.
- Fixes: white spikes on map labels with M or W (miter joins on text outlines, now
  round).
- Coastline glow already existed from v0.1; kept.
- Checks: USA 60 and HTI 30 print ALL OK. Every earlier headless UI check passes. A full
  map redraw takes about 27 ms in headless Chromium.

**Notes for Phase 1.5:** the relief is visual only. Real elevation numbers per province
or edge still need a numeric DEM. `etopo1.jpg` in the same wheel is a color-ramped
elevation image that could be inverted as a fallback if no numeric source is reachable.
Natural Earth vector physical layers (rivers, lakes, mountain ranges, peaks) are on
raw.githubusercontent.com, which is reachable.

**Next:** Combat feedback (battle markers, damage floaters, battle report modal).
