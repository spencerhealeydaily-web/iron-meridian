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
