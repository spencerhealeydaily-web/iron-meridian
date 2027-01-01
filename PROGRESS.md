# Progress log

## 2027-01-01 · Atlas field test

[Seven-milestone release record](docs/world-map/Atlas-release.md) · [Crossing walkthrough](docs/world-map/Atlas-crossing.mp4). Rendered terrain, reversible convoy geometry, bridge closure costs, route reconfirmation and three training exercises. Human B0 and Q02 checks remain open.

## 2026-12-28 · War and city release

[Play Iron Meridian](https://iron-meridian-2jw.pages.dev/) · [Review deployment](https://gameplay-roadmap-completion.iron-meridian-2jw.pages.dev/) · [Integration #26](https://github.com/spencerhealeydaily-web/iron-meridian/pull/26) · [Release #14](https://github.com/spencerhealeydaily-web/iron-meridian/pull/14)

- Tested review revision `a3a18e6`. Production merge `ee359ee` has the identical game tree. The previous main revision is `8ed557e`. Preserve backups before loading version 5 saves into older code.
- GitHub [simulation](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52393255912) and [desktop orders](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52393255848) passed. Local USA 60 days and Haiti 30 days passed. The carrier test verifies the full four-sortie damage and cooldown on a single target and separately checks strikes amid competing targets. In the shared campaign a convoy diverted to land before reaching zone five. The campaign patrol now intercepts in zone three, retaining zone five in the isolated drill.
- Browser coverage included the Texas border, keyboard and mouse consent, missing images, disabled WebGL, reduced motion, weak intelligence, mid-battle save and reload, local defense, group orders, two-front command handoff, supported operations, and visible/offscreen parity. Save migration and local Pages/D1 fresh-browser tests passed. Political tests included a victorious battle followed by a leadership review and succession.
- A repeat benchmark in an otherwise idle software-rendered Chromium session compared d67d2a7 with the final game tree. Average full pan redraw 256 → 229 ms, first city 404 → 373 ms, heap after entry 144 → 148 MB, three-chunk local round trip 460 → 492 ms, first day with four fronts 519 → 611 ms, and one week catch-up 1974 → 2404 ms. Single samples fluctuate with CPU load. Large campaigns and software rendering can still be slow.
- Three physical-device follow-ups remain open in ROADMAP_CITY_FRONTS.md. Touch was emulated. Physical phone performance and microphone input were not verified. Regional images are illustrated game settings. Collision bounds cover measured lots and sampled secondary roofs. Citizens remains separate and unchanged.
- Both preview and production matched all 66 changed game files. Fresh guest cancellation, authorization, actual browser reload during a Texas assault and one successful result passed at [1366 × 768](docs/attacking/release-ee359ee/war-brief-1366.png) and [1920 × 1080](docs/attacking/release-ee359ee/war-brief-1920.png). The fixture clears the target garrison and advances the last march and capture ticks programmatically. Browser HTTPS checks used a proxy certificate exception, with independent byte comparisons via curl. The first production scan saw one stale file during propagation. A full repeat matched.

## 2026-12-28: Integrated city verification

- PR #24 (`32559c5`) merged. Cross-camera, zoom, hitbox, route privacy, unchanged vehicle art and same-seed visible/offscreen automatic combat, dual-origin arrival/cancellation and single battle/ownership regression passed. All Node checks, USA 60-day, Haiti 30-day and Chromium defense/assault, facility and Frontier checks passed ([CI 52324554803](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52324554803)). `multiArrival` added to default test command. Touch was emulated; regional survey, physical hardware, production and release-specific verification are not complete. Later single gate standard supersedes earlier dual local entry wording.
- 22 non-Citizens tasks remain (City Fronts 15, Attacking 7, Frontier 0). Citizens and production unchanged.

## 2026-12-28: Local movement preview and browser coverage

- PR #23 (`28410e8`) adds read-only route previews and reachable/blocked/queued objective status, without issuing orders or moving units. Cityfronts, territory, street and Chromium defense/assault passed ([CI 52322599117](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52322599117)).
- PR #21 (`506e3f0`) runs all seven specified browser scenarios: watchfloor, residence, atlas, localcity, border_orders, marching and territory. Obsolete test setup and order selector expectations repaired without weakening consent or camera invariants. All passed; desktop and touch-emulated screenshots uploaded ([CI 52322231411](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52322231411)).
- 25 non-Citizens tasks remain (City Fronts 18, Attacking 7, Frontier 0). Citizens and production unchanged. Fresh combined review-branch verification before continuing broader checks.

## 2026-12-28: Versioned city save migration

- PR #22 merged (`a455550`). Save format 5 preserves actual district order for saved front indices; retains legacy untagged battle rules, paid construction, local march progress, formations, damage and original clock. Both core v1–4 fixtures and representative full-world v4 fixture passed; untouched original packed bytes retained in test and size increase below 10%. Full Node/USA/Haiti and Chromium facility/assault checks passed ([CI 52322108647](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52322108647)).
- 27 non-Citizens tasks remain (City Fronts 20, Attacking 7, Frontier 0). No actual player saves converted and no production deployment. An older build will refuse new format-5 saves; retain original format-4 saves before rollback. Continue broader browser and movement verification.

## 2026-12-28: Once-only city occupation

- PR #19 merged (`9409500`). Stable claimant tie breaks, no repeat GDP or ownership event, one immediate news report, inherited prepaid construction and no refund windfall on cancellation. Damage and surviving garrisons persist. Legacy/non-city transfer policy unaffected; recruitment contracts continue to terminate on loss. Full Node/USA/Haiti and Chromium defense/assault/desktop/facility economy passed ([CI 52320624912](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52320624912)).
- 28 non-Citizens tasks remain (City Fronts 21, Attacking 7, Frontier 0). Citizens and production unchanged. Seven-scenario browser coverage is in PR #21 and still needs all checks to pass.

## 2026-12-28: Flanking and city stack limits

- PR #20 merged (`70019d2`). Combined land firepower at one modern city site is capped at 12 unit-equivalents per nation, based on the existing formation cap; extra units can still enter and defend. A visible crowding status explains the reduction. Tests verify distinct-street flank bonus limits and engineer clearing of a real closed street. Full simulation, USA/Haiti and Chromium defense/assault checks passed ([CI 52320475037](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52320475037)).
- 29 non-Citizens tasks remain (City Fronts 22, Attacking 7, Frontier 0). Production and Citizens unchanged. PR #19 ownership and PR #21 browser cover remain in review.

## 2026-12-28: Garrison and facility economy verification

- PR #17 (`26ac43f`) implements shared bunker capacity, proportional overflow protection, exact full-capacity fort multiplier, garrison count and site-limited protection. Structurally closed export links and power are unavailable; unseen district service status is hidden. All Node, USA/Haiti and Chromium defense/assault/desktop checks passed ([CI 52318281576](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52318281576)).
- PR #18 (`45e1b7c`) verifies fixed-survey upgrades and shared facility queues, stale dialogs, duplicate orders, cancellation, rush costs, saved mid-construction payments and funded repairs. Focused Node tests, Chromium facility economy and borough tests passed ([CI 52318657761](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52318657761)). The revised fixed-aerial design deliberately avoids changing roofs or adding vacant parcels.
- Two further checklist items verified; 30 non-Citizens tasks remain (City Fronts 23, Attacking 7, Frontier 0). All changes are on the roadmap review branch only; Citizens and live production remain unchanged. Continue with the remaining City Fronts movement and ownership requirements, and reconcile the separate Attacking claims before altering them.

## 2026-12-28: City Fronts review completion

- PR #16 merged into the roadmap review branch (`da915ee`), covering the complete facility catalog and the follow-up defense/consequence task: explicit mappings for all 11 facilities; automatic weekly AI defensive budgets; tiered bunker repairs; dynamic street closures; structural damage that persists through save, occupation and recovery.
- Focused tests, full Node and USA/Haiti simulations, and Chromium defense, assault and desktop-order tests passed ([CI 52316510007](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52316510007), `fe86352`). 32 non-Citizens boxes remain (City Fronts 25, Attacking 7, Frontier 0). No production or Citizens changes.
- Continue with the broader defense capacity and garrison task on PR #17; do not mark it complete until all checks pass. The existing Attacking work claims are unchanged.

## 2026-12-28: Frontier roadmap completion

- PR #15 merged into the roadmap review branch (`0637d27`). All three Frontier tasks now checked: recorded fleet engagements appear on both strategic space maps (distant reports obey communications latency), recurring solar freight lanes carry paid cargo with escorts/interception, and the commissioned flagship has a walkable command deck with working consoles.
- Full Node/USA and Haiti simulations and the Chromium Frontier player-flow test passed: https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52314533512 (`18b6f9f`). Citizens and production untouched; 34 non-Citizens boxes remain (City Fronts 27, Attacking 7). Interstellar commercial freight was not added. Continue City Fronts on an isolated review branch and preserve the separate attacking claims.

**Current handoff** — [Attacking](ATTACKING.md#resume-here) contains the shared task list and work assignments. [The Finishing Touches](THE_FINISHING_TOUCHES.md#resume-here) records the previous release.

## 2026-12-26: Commander handoff and linked joint operations

- AT-14–18: saved authority levels, standing limits, reinforcement consent, decision alerts, simultaneous fronts, local handoff and campaign phases. Full simulation and desktop verification passed.
- AT-19–23: selectable operation map overlays, friendly supply and reinforcement routes, saved scheduled air sorties, actual airlift and escorted sea transport, port-loss diversion, resource and mission-result accounting. Focused and full local simulation tests passed. [Desktop verification](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52038986734) passed. AT-19–23 checked off on review branch.
- The Citizens roadmap is excluded. No main merge or live publication until reconciliation and release verification. Next: AT-25 facility consequences and AT-28 battle observation; continue City Fronts and Frontier until required checklists are clear.

## 2026-12-26: Required artwork and City Fronts reconciliation

- All seven required unit illustrations in ART_HANDOFF.md now have fitted transparent original PNG sprites. Mapped swarm, bridging, crane and ropeway to their new roster art and replaced the three placeholders. Verified asset dimensions, alpha channels, file existence and all roster mappings with `node tests/rosterArt.test.mjs`. Original style retained; no change to tactical square counters or Citizens. Optional high-resolution replacements for older assets remain separate.
- Reconciled the later fixed aerial design with two obsolete City Fronts checklist items (3.1 superseded, 3.4 already implemented). Re-ran aerial, cityfronts and districts tests; coverage and stable geometry pass for 2,788 provinces. Other city and Frontier tasks remain open.
- AT-13 full local regression and cloud desktop checks passed and its roadmap item is verified. Changes are on the review branch, not yet published.

## 2026-12-26: AT-13 review candidate and AT-08/09 verification

- GitHub Actions passed both the full simulation suite and desktop order/assault checks for `cf8fa2c`; AT-08 and AT-09 are verified on the review branch. The Haiti 30-day simulation has the same two existing morale/output assertions on unchanged main and review branch. No merge or live publication yet.
- Implemented fictional commander profiles, transparent recommendation scores, selectable appointment from committed formations, draft persistence, saved appointment and one-time reputation/experience credit on operation completion. Legacy names and experience are preserved. Focused commander, attacking and raid regressions passed; extended desktop test queued for CI. Citizens remains untouched. Next: AT-15 delegated limits and AT-14 control handoff.

## 2026-12-26: AT-09 review candidate (War only)

- Added a limited game patrol (Raid), a safe-return state and a non-capturing formation marker, plus Occupy validation against existing secure local control and supplied garrison. No new sovereignty shortcut or Citizens changes.
- Targeted `raid.test.mjs`, `fieldOrders.test.mjs`, `containment.test.mjs` and `attacking.test.mjs` passed. The first verifies return after save, blocked return, no capture and one report. Desktop checks extended but cannot launch without Chromium in this cloud workspace; AT-09 remains partial. No live publication or main merge. Next: desktop verification and AT-13.

## 2026-12-26: AT-08 review candidate (War only)

- Encircle and Siege are implemented through field order selection and the saved assault system. External supply corridors, gate control, supply readiness, isolation time, relief and bounded province morale strain drive the abstract campaign mechanics.
- `node tests/containment.test.mjs` passed for both orders. Preview purity, authorization, changed corridors, gate hold, reload, defender supply penalty, relief and withdrawal are covered. Added both order previews to the desktop test and registered the new Node test in `npm test`.
- Desktop Chromium is missing in this cloud workspace; interactive verification remains pending. No live publication or main merge. AT-08 remains partial and the separate Citizens roadmap and branch are untouched. Reconcile with the concurrent `gameplay/attacking` work before merge. Next: verify the desktop order flow, then AT-09.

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

## 2026-12-03: Session 5, v0.5 combat feedback

**Built:**
- Battle records (`trackBattles` in sim.js) for every fight with the player's units:
  - per side: most units of each type present (counts reinforcements), losses by type,
    damage dealt, and damage taken;
  - active battles in `S.battles` (keyed by province); finished ones in `S.battleLog`
    (last 30) with a result: won, lost, or ended;
  - new save fields are created on demand, so old saves load unchanged.
- The sim emits `hits` events each tick (damage taken per province and nation) and
  `battle-end`.
- Battle markers: a crossed-swords badge left of the unit stack, pulsing. Battles you're
  in are larger and show a blue/red balance-of-forces bar. They're clickable (`pick`
  returns `{battle}`).
- Damage floaters: red numbers for damage your side takes, yellow for damage the enemy
  takes. They're merged per province per side and drift up and fade. Skipped while the
  tab is hidden, capped at 80.
- Battle report modal: status, duration, a table per side (NATO symbols for forces,
  losses by type, damage), a summary, and "Show on map". It opens from the battle
  marker, a province panel's "Battle under way" button, "Report" buttons in the event
  log, and a clickable toast when a battle ends. No toasts during catch-up.
- Tests: a staged US vs. neighbour battle checks that the record, damage, result, and
  log entry are all there. USA 60 and HTI 30 print ALL OK. All headless UI checks pass,
  including a full battle with marker, floaters, report, and the victory toast.

**Next:** Sound design hooks (optional, muted by default).

## 2026-12-03: Session 6, v0.6 sound

**Built:**
- `game/js/sound.js`: every effect is synthesized with Web Audio (no audio files or
  licensing). Muted by default. Menu → Sound On/Off plus a volume slider; M toggles.
  Settings are kept in localStorage (`im-sound`). No AudioContext is created until sound
  is turned on. Nothing plays while the tab is hidden or during catch-up, and each sound
  has a throttle.
- Hooks (`sfx(name)`):
  - button clicks;
  - move orders and their errors;
  - build, recruit, and rush;
  - battle start (new sim event `battle-start`);
  - gunfire and shelling while your battles take damage;
  - victory or defeat at battle end;
  - war declared on or by you;
  - provinces captured or lost;
  - nuclear launch siren and impact.
- Checks: sim tests ALL OK; a headless test confirms there's no audio context before
  sound is enabled, the menu toggle and slider work, all 14 effects play without errors,
  and M mutes. The battle scenario also runs clean with sound on.

**Next:** Performance: an offscreen cache of the base map per zoom level, for 60fps
panning on laptops.

## 2026-12-03: Session 7, v0.7 smooth panning

**Built:**
- The base map (land, borders, relief) renders into an offscreen buffer bigger than the
  screen by a margin (22% of the larger screen side).
- While the camera moves, that image is moved or scaled (`blitBase`) instead of redrawn.
- A full redraw happens only when:
  - the view runs past the margin;
  - zoom drifts beyond 0.55×–1.8× of the cached scale;
  - the camera has been still for 160 ms and the image is off-center or scaled;
  - map data changes (`invalidate()`).
- Camera code calls `camMoved()` instead of `invalidate()`. `map.stats.redraws` counts
  full redraws.
- Measured in headless Chromium at 1440×900, 2× DPR:
  - pan frames went from about 70–90 ms to about 2–10 ms;
  - a real mouse drag plus wheel zoom runs at a 16.7 ms median frame (60 fps);
  - a full redraw is about 50 ms, only when settling or on data changes.
- The relief now fades past 3× zoom, because the 4000 px image turns blotchy up close.
- The headless checks from sessions 2–7 are now in the repo: `tests/ui/*.py` plus
  `tests/ui/run_all.sh` (screenshots go to `tests/ui/out/`, gitignored).
  AGENT_INSTRUCTIONS step 5 tells sessions to run them.

**Known limits:** a long continuous pan still has one redraw hitch each time it passes
the margin, and so does a deep zoom. Per-frame overlay drawing (labels, towns, units) is
about 6–9 ms at mid zoom; caching label layout would be the next win if needed.

**Next:** Mobile layout (bottom sheet panels, touch pan/pinch zoom, long-press for
province menu).

## 2026-12-03: Session 8, v0.8 mobile layout (Phase 1 complete)

**Built:**
- Touch input on the map:
  - pinch zooms and pans together (the world point under the fingers stays put);
  - lifting one finger after a pinch keeps panning;
  - flick momentum (exponential decay);
  - double-tap zooms 2×;
  - long-press (480 ms, slight vibration) opens a province menu (`#ctx`): Move armies
    here, Add as waypoint, Select armies here, Battle report, Province, and Diplomacy.
- Bigger counters and battle hit areas on touch screens (`map.coarse`).
- Bottom sheets on phones (≤760 px):
  - drag the top handle to resize, with snaps at 32% and 58% of the screen and just
    under the top bar;
  - tap the handle to toggle between half and tall; swipe down to close;
  - the browser can't steal the drag for scrolling.
- Opening a province or army on a phone pans the map so the selection stays visible
  above the sheet. The move hint moves to the top.
- `tests/ui/mobile.py` uses a 390×844 touch device and drives real touch events
  through Chrome DevTools: pinch, flick, double-tap, tap to select, sheet resize and
  swipe-close, long-press menu, then Move here. It's included in `run_all.sh`. All
  checks pass.

**Checkpoint:** Phase 1 "playtest feel" is marked done and a playtest note is in
FEEDBACK.md (non-blocking, as the player asked).

**Next:** Phase 1.5, starting with the terrain data pipeline. Read the DESIGN.md
"Terrain and environment" section first. Relief imagery is visual only; numeric
elevation per province or edge is still needed (see the session 4 notes for sources).

## 2026-12-03: Session 9, v0.9 terrain data (Phase 1.5 begins)

**Built:** `tools/build_terrain.py` writes real terrain into world.json. It runs at the end
of `tools/build_data.sh`, takes about 5 s, and `fetch_data.sh` pulls all the sources.
- **Sources (all reachable from cloud sessions):**
  - NOAA ETOPO 20′ elevation (`etopo20*.gz`, from matplotlib/basemap `doc/examples` on
    GitHub raw);
  - NASA Blue Marble `bmng.jpg` (basemap-data wheel);
  - Natural Earth 10m rivers (scalerank), named geography regions (222 mountain ranges,
    deserts, wetlands, tundra), and lakes.
- **Method:**
  - Provinces are rasterized in map space (4000×2080, about 10 km per pixel), and every
    pixel gets lon/lat from `lonlat.bin`.
  - Elevation is sampled bilinearly. Slope is the grid gradient in m/km.
  - Land cover comes from Blue Marble colour plus latitude, elevation, and the NE regions.
    Urban comes from population density.
- **Per province, `p.t`:**
  - `e` mean elevation, `mx` 90th percentile, `lo` lowest, `r` relief (p90−p10);
  - `sl` mean slope;
  - `lc` percent per cover (jungle, forest, farmland, steppe, desert, tundra, ice, rock,
    wetland, urban);
  - `cz` climate (tropical, arid, temperate, continental, subarctic, polar, highland);
  - `rg` main range.
- **Per land border, `p.nbt[i]`, aligned with `p.nb[i]`:** `[kind, severity 0–3, pass m,
  crest m, river rank, river, range]`.
  - Pass is the 5th percentile of elevation sampled along the real shared border arcs;
    crest is the 75th percentile.
  - Severity uses crest height AND slope at the border, so high flat plateaus aren't
    mountains.
  - Rivers count only within about 30 km of the border, plus rivers that run along it.
- **Game side:**
  - `buildWorld` puts the border terrain on every land edge (`e.terr = {kind, sev, pass,
    crest, rr, river, range}`) for the traversal rules.
  - The province panel has a Terrain section: elevation, relief and range, climate, a
    land-cover bar, and its hardest borders with the lowest crossing height. The old
    "Terrain access" row is renamed "Sea access".
- **Results:** 13,278 land borders: 5,634 open, 4,456 hills, 2,264 mountains, 924 river.
  The validation map is in `tests/ui/out/terrain_world.png` (gitignored; regenerate as
  needed).
- **Tests:** `tests/terrain.test.mjs` (22 checks against real geography: Alps, Pyrenees,
  Himalaya, Andes crossings; open plains; Oder and Mississippi; no Danube on
  Bayern–Tirol; jungle, desert, urban, farmland; Tibet highland). Also a new UI check,
  `tests/ui/terrain_panel.py`.

**Known roughness:**
- ETOPO 20′ cells average about 37 km, so summits read low (Everest cell is about
  5,400 m). Fine for province or border scale.
- The Blue Marble month is a dry season for South Asia (the Ganges plain reads as
  steppe).
- Parts of northern Quebec read as tundra.
- Kansas–Colorado is "hills" (the plains rise steadily).
- world.json grew from 1.2 MB to 1.8 MB.

**Next:** Named mountain passes and crossings: a curated table of real passes, tunnels,
and bridges attached to border edges (the `pass` heights here help sanity-check them).
Then hard traversal rules by unit class.

## 2026-12-03: Session 10, v0.10 named crossings

**Built:**
- `tools/crossings.json`: 106 curated real crossings (approximate coordinates and
  highest elevation, plus road/rail flags):
  - Alpine passes and tunnels: Brenner, Gotthard, Simplon, Mont Blanc, Fréjus, Great
    St Bernard and more;
  - the Pyrenees, Carpathians, Balkans, and Caucasus (Upper Lars, Roki, Mamison);
  - Khyber, Salang, Khunjerab, Karakoram, Zoji La, Nathu La;
  - Tibet–Nepal (Kodari, Rasuwa, and Nangpa La, a footpath);
  - Torugart, Irkeshtam, Dzungarian Gate;
  - Andes (Cristo Redentor, Jama, Pehuenche, Samoré, San Francisco), Rockies and
    Cascades;
  - major border bridges on the Danube, Oder, Rhine, Amur, Mekong, Rio Grande, and
    others;
  - sea links (Channel Tunnel, Øresund, Great Belt, Kerch, Seikan, HZMB,
    Confederation, King Fahd).
- `build_terrain.py` projects crossings with `tools/project.mjs` (d3), then attaches
  each to the nearest shared border within about 70 km. An optional `prov` field pins
  it to a named border where the simplified map is off (Gotthard, Fréjus, Tende,
  Upper Lars). Sea crossings attach to, or create, the sea link between the provinces
  at each end.
- Results: 97 of 106 attached. The rest are internal to one province (Eisenhower,
  Snoqualmie, Cajon, Bosphorus, Penang and others) and still show on the map.
- Data:
  - `W.terrain.crossings[]` (`n`, `k`, `el`, `road`, `rail`, `x`, `y`, `p`, and `ax`,
    `ay`, `bx`, `by` for sea);
  - land edges carry `terr.cross` (crossing indices);
  - sea edges carry `fixed` (crossing index or −1).
- The map draws pass triangles, tunnel arches, bridge bars, and dashed sea links from
  1.4× zoom, with name and height from 3×. The province panel lists its crossings with
  type, height, and road/rail.
- Tests: crossing checks in `terrain.test.mjs` (Brenner on Trentino–Tirol, Gotthard on
  Uri–Ticino, Tibet–Nepal roads, no road on the Everest border, Channel Tunnel). New UI
  check `tests/ui/crossings_map.py`. Everything passes.

**Next:** hard traversal rules (in the same session batch).

## 2026-12-03: Session 11, v0.11 terrain traversal rules

**Built:** `game/js/terrain.js` (no DOM).
- **Mobility:** militia, infantry, and SOF are foot troops; mech, armor, artillery, and
  air defense are vehicles. An army moves like its most restricted unit. Air and naval
  units are unaffected.
- **`edgeRule()`**, worked out once per land border in `buildWorld` (`e.mv`):
  - **Where roads exist:** a named road crossing; hills; any border whose lowest point is
    under 1,800 m; domestic borders up to 4,600 m (national highways); high
    international borders only at named road crossings.
  - **Mountain borders:** vehicles need a road (otherwise `v = 0`, with a plain-language
    reason). A mountain road runs vehicles at 0.45×, a high road at 0.3×. Foot troops go
    at 0.3–0.6× and lose 1.5% strength per day on high trackless crossings (`att`).
  - **Other borders:** hills 0.8× (vehicles) and 0.85× (foot). Rivers without a named
    bridge: 0.6–0.8×.
  - **Destination ground,** weighted by share: jungle, wetland, ice, tundra, desert
    (foot only), and urban.
- **In the sim:**
  - `findPath` skips edges closed to the army's mobility and weights cost by the
    multiplier. `findPath(..., {ignoreTerrain})` plus `routeBlock()` find the blocking
    border.
  - `moveArmy`/`extendMove` return `{terrain, msg}`.
  - `moveArmies`, `displayProg`, and `pathDays` apply the multiplier. `moveArmies`
    drops orders that cross a now-closed edge and applies exposure attrition.
- **Results:** 114 land borders are closed to vehicles: the high Andes, Himalaya,
  Bhutan, Karakoram, Caucasus, Pamir and Tian Shan, Lesotho, and similar. None in the
  Alps or Pyrenees (named roads or low saddles), as in reality.
- **UI:**
  - the route preview shows the reason ("No road: Caucasus Mountains") with a red X on
    the blocking border;
  - order errors show the full reason;
  - previews and ETAs include terrain (armor Xinjiang→Tibet: a 73-day detour via
    Qinghai; infantry: 34 days direct).
- **Tests:** traversal checks in `sim.test.mjs` (closed to vehicles but open on foot,
  armor can't go direct, infantry can, the Brenner road works, mountain roads are slow,
  open ground is full speed, exposure attrition). New UI check
  `tests/ui/traversal.py`. Everything passes.

**Notes:** AI armies use the same pathfinding, so they respect terrain automatically.
Seasons, built roads, and operations will change `e.mv` dynamically later. `moveMul` is
the single place to apply those.

## 2026-12-03: Session 12, v0.12 engineering research

**Built:** a new "Engineering" research branch (`data.js`) with nine techs, each with a
real effect now or in the next items:
- **eng1** Combat Engineering: unlocks Engineers. Armies with engineers cross hills,
  rivers, and mountain roads 25% faster.
- **mtn1** Mountain Engineering: vehicles +30% on mountain roads. Gates crossing
  operations.
- **bridge1** Pontoon Bridging: unlocks Bridging units, which cancel river slowdown.
- **crane1** Heavy Cranes & Winches: unlocks Crane & Winch rigs (vehicle hauling in
  operations).
- **rope1** Military Ropeways: unlocks Ropeway rigs. No exposure losses for armies that
  carry one.
- **hlift1** Heavy-Lift Helicopters: unlocks the squadrons.
- **tunnel1** Rapid Tunneling: operations 30% faster.
- **cold1** Cold-Weather Equipment: no exposure losses; foot troops 25% faster where
  it's cold (ice, tundra, or a high pass).
- **desert1** Desert Equipment: foot troops +15% in desert.

**Starting tech:**
- by tier: tier 1 gets eng1, mtn1, bridge1, hlift1, cold1, desert1; tier 2 gets eng1 and
  bridge1; tier 3 gets eng1;
- real specialists through `TECH_TERRAIN`: the Swiss, Italian, and Austrian Alpine
  troops; India, Pakistan, and Nepal at altitude; China and Russia (cranes and
  ropeways); Andean states; desert armies;
- prerequisites are granted automatically.
- Old saves keep their tech lists, so they can research these.

**Effects:** `terrain.js` `moveMul(e, mob, nation, army)` applies tech and unit effects,
and `exposed()` decides exposure losses. Every sim caller passes the nation and army.

**Tests:** sim checks (all nine techs, Swiss/US starting grants, Mountain Engineering
speed, Cold-Weather ends exposure) and UI check `tests/ui/research_eng.py` (branch
shown, buying a tech works). Everything passes.

## 2026-12-03: Session 13, v0.13 engineer units

**Built:** five units in `data.js` UNITS, with new fields `mob` (foot or vehicle) and
`desc` (their role, shown in recruit tooltips and the army panel):
- **Engineers** (eng1, foot): army +25% over hills, rivers, and mountain roads.
- **Bridging Unit** (bridge1, vehicle): cancels river slowdown.
- **Crane & Winch Rig** (crane1, heavy vehicle): hauls vehicles in crossing operations.
- **Ropeway Rig** (rope1, foot and mule-portable): no exposure losses; light loads in
  operations.
- **Heavy-Lift Helicopters** (hlift1, air, needs an air base): fly vehicles in
  operations.

Other details:
- Movement effects live in `terrain.js` (`moveMul`, `exposed`).
- Each unit has an APP-6-style symbol in `symbols.js` (the engineer mark, a bridge
  arch, a crane jib, a cableway, a rotor).
- The AI sometimes recruits engineers (weight 0.4).
- Tests: sim checks (tech gating, air base for helicopters, each unit's effect,
  mobility of ropeways vs cranes) and UI check `tests/ui/eng_units.py` (recruit list,
  queueing engineers, army panel roles). Everything passes.

## 2026-12-04: Session 14, v0.14 crossing operations

**Context:** an earlier session (2026-12-03 16:55) started a batch of five, finished
sessions 10–13, and left this item uncommitted, with its LOCK on main. This session took
over the stale lock, checked that sessions 10–13 pass every test and match the live
artifact, then restored and finished the orphaned work.

**Built:** `game/js/ops.js` (no DOM).
- **Requirements:** a holding army on a border closed to vehicles (`e.mv.v === 0`) with
  Mountain Engineering, Engineers, and lifting gear (`opProblem` explains what's
  missing).
- **Stages:**
  - Survey: 24 h.
  - Staging depots: 48 h; 8 steel, 4 oil, $0.3B.
  - Haul: per vehicle 2 oil and $0.05B.
    - Crane & Winch rigs carry anything (tanks first), 1 per day.
    - Heavy-lift helicopters carry mech, artillery, air defense, and bridging, 1.5 per
      day.
    - Ropeways carry light guns and launchers, 0.7 per day.
  - Descend and reassemble: 24 h.
  - Rapid Tunneling makes the timed stages 30% faster.
- **During the operation:** hauled units leave their army and sit in `op.cargo`, exposed
  on the mountain, then reassemble as a new army on the far side. The operation halts
  (`op.wait`) if the army moves, loses its engineers, or runs out of resources.
  Calling it off brings cargo back to the start side.
- **Integration:** `tickOps` runs hourly. Armies running an operation can't be merged,
  and the AI leaves them holding.
- **UI:**
  - the army panel lists "Roadless borders" with a Plan button, or the reason it's not
    possible;
  - a plan modal with time, cost, stages, and what can't be lifted;
  - an operation card (progress bar, stage chips, halts, Call off) in the army panel and
    the Military tab;
  - on the map, an animated haul line over the range with a winch marker and stage
    label;
  - toasts on stage changes and completion.
- **Tests:**
  - sim: a full China Xinjiang→Tibet operation with tanks reassembling in Tibet, the
    estimate, depot cost, cargo leaving the army, helicopters unable to lift MBTs,
    engineers required, calling off, and halting without engineers;
  - UI: `tests/ui/crossing_op.py`, added to `run_all.sh`;
  - everything passes.

**Next:** enemy interaction with operations (strikes on staging, sabotage, ambush of
cargo, stranded units).

## 2026-12-04: Session 15, v0.15 enemy action against crossing operations

**Built** (in `ops.js`): `opThreats(G, op)` is a pure read of the world, used by both
the sim and the UI. `enemyHour` runs before each operation's hourly step.
- **Air:** enemy bombers (radius 2,500 km, weight 1.5), drones (1,200 km, 1), and
  fighters (900 km, 0.6), measured to either end or the midpoint of the line. Air defense
  in the operating army (1.2 each) and allied fighters in range (0.8 each) cancel it
  out.
  - Strikes come at p = min(0.25, 0.02 × net) per hour. Each one knocks 15–35% off the
    depots, can hit vehicles on the line, and can damage cranes and ropeways.
  - When the depots reach 0% during haul or descend, the operation goes back to "Build
    staging depots" and pays again.
  - Depots build up during staging and repair slowly afterwards.
- **Landing zone:** enemy ground units in the destination stop "Descend and reassemble"
  (halted, with a reason), and the vehicles waiting at the top take fire. Enemies next to
  the landing zone ambush the descent.
- **Sabotage:** enemy special forces within two borders of either end. Work stops for
  12–30 h and may damage a rig.
- **Stranded:** if the start province falls, vehicles on the line can't go back
  (calling off refuses). They lose 1.2–2.2% strength per hour. The operation is lost if
  none survive.
- **Push through** (`pushThrough`): everything on the line comes straight down at up to
  70% strength, into battle if the landing zone is held.
- **Logging:** each operation keeps its last 12 events. Strikes and ambushes add one log
  line per 12 h; the rest are always logged.
- **Emergent:** the AI does no special planning. Its aircraft, troops, and special
  forces near the line create the threat by being there.

**UI:**
- the operation card shows the threat level (none, low, high, severe), depot %, a
  plain-language list of dangers, the last three incidents, and Push through (red when
  stranded);
- the map line flashes red and reads "Under attack" or "Stranded!";
- red toasts and sounds for strikes, depots lost, ambushes, sabotage, stranding, and
  loss.

**Tests:** sim checks for air threat, strikes, depots destroyed, air-defense cover, a
held landing zone and then clearing it, sabotage, stranding with attrition and refused
recall, and pushing through. The hostile units belong to the US, because Haiti can be
conquered mid-test; each hour re-declares the war. Also a new UI check,
`tests/ui/op_threats.py`. Everything passes. Note: under severe, uncovered air threat the
depots fall faster than they're rebuilt and the haul never starts (intended: bring air
defense).

**Next:** rivers and bridges.

## 2026-12-04: Session 16, v0.16 rivers and bridges

**Built:** `game/js/bridges.js` (no DOM).
- **Static rule** (`terrain.js` `edgeRule`):
  - river borders (`mv.riverX`) have road bridges by default where the two provinces
    average at least 4 people per km², or a named bridge (`mv.br`: named, road, or none);
  - only bridgeless rivers slow movement (as before);
  - `mv.big` = Natural Earth rank ≤ 5 (Oder, upper Mississippi, Danube, and similar).
  - Results: 2,012 river borders: 22 named, 1,886 road bridges, 104 with none (Guyana,
    Congo, Bhutan, and similar).
- **Blown bridges:** `S.bridges[key]` is the source of truth, synced onto both directed
  edges as `e.blown` (`syncBridges` runs in `makeG`, so it survives save and load).
  `moveMul`:
  - major river: vehicles 0 (0.6 with a Bridging Unit), foot 0.4 (boats);
  - smaller river: vehicles 0.3 (fords; 0.8 with pontoons), foot 0.6.
  - `blockReason` gives "Bridges blown: <river>" with a full explanation, so route
    previews show it. Pathfinding detours over other standing bridges.
- **Demolition** (`demolish`): you must hold the near bank and have land troops there.
- **Air strikes** (`strike`): needs war and enemy-held ground on either bank, plus
  bombers (2,500 km) or drones (1,200 km) in range.
  - Odds: 0.35 + 0.12 × aircraft − 0.12 × enemy air defense on either bank, between
    0.1 and 0.9.
  - One attempt per 24 h per bridge.
- **Assault crossings:** a land army arriving over a river with no standing bridge,
  straight into enemy ground troops, is flagged for 24 h (`a.ford`). It deals 60% damage
  and takes 150%.
- **AI:** while at war, an AI army on its own river bank blows the bridges when enemy
  land forces stand across them (60% per day on major rivers, 30% on smaller ones). This
  is basic; the fuller doctrine is the "AI terrain doctrine" item.

**UI:**
- the province panel's "Rivers & bridges" section lists each river border (river →
  neighbour, small marker, state: major bridge, road bridges, blown, or none), with Blow
  (your bank) or Air strike (enemy bank, at war), disabled with the reason when not
  possible;
- broken-span icons on the map from 0.8× zoom;
- red toasts and sound when someone else blows bridges near you.

**Tests:**
- sim: Oder bridged with no slowdown; remote rivers slow; troops needed; German
  engineers blow the Oder bridges; tanks stop, pontoons cross, infantry by boat;
  pathfinding avoids the crossing; blown state survives save and load; assault crossing;
  US bombers drop a Polish bridge; the AI blows bridges in front of an enemy;
- the session 5 battle test was made robust (AI reinforcements could walk in during its
  two-hour window);
- UI: `tests/ui/bridges.py` (Iowa: blow the Mississippi bridges; armor to Illinois
  detours via Wisconsin);
- everything passes.

**Next:** persistent military infrastructure (build roads, bridges, tunnels, rail; repair
blown bridges).

## 2026-12-04: Session 17, v0.17 persistent military infrastructure

**Built:** `game/js/works.js` (no DOM).
- **Work types:**
  - **Military road** (30 days; 40 steel, 10 oil, $2B): opens a roadless mountain border
    to vehicles (×0.35) and ends exposure; elsewhere +15%. Over mountains it needs
    Mountain Engineering.
  - **Tunnel** (120 days; 120 steel, 20 oil, $8B; needs Rapid Tunneling): vehicles
    ×0.85, foot ×0.9, sheltered. Meant to stay open in winter once seasons land.
  - **Bridge** (12 days; halved on small rivers; −40% with Pontoon Bridging): rebuilds
    blown bridges (`clearBlown`) or bridges a river that never had one.
  - **Railway** (45 days; 60 steel, 4 oil, $3B): vehicles ×1.25. Links between two of
    your provinces add 5% of their combined money output as trade (`railIncome`, applied
    in `daily`).
  - Severity-3 mountains take 1.5× as long; Rapid Tunneling makes roads and tunnels 30%
    faster.
- **Rules:**
  - you must hold the near province; the far side must be yours or an ally's;
  - Engineers must hold position there, and more engineers work faster, up to 2×;
  - work halts without them and is lost if the province is overrun;
  - cost is paid up front.
- **Storage:** works are in `S.works[key]`, synced to both directed edges as `e.wk`
  (`syncWorks` in `makeG`, so they survive save and load).
  - `terrain.js` `moveMul` applies `worksMove()` overrides; `exposed()`, `blockReason`,
    and the `ops.js` eligibility check respect built roads and tunnels.
  - Works stay with the ground: anyone holding the province uses them.
- **Damage:**
  - `strikeWork`: needs war and bombers or drones; odds 0.3 + 0.1 × aircraft (up to 8) −
    0.12 × enemy air defense, once a day. Roads, railways, and bridges are destroyed;
    tunnel portals close for 30 days.
  - `sabotageWorks` (daily): enemy special forces at either end cut a road or railway for
    3–7 days (cut works give no bonus and no trade).

**UI:**
- the province panel's "Military works" section lists the works on each border (with
  "(cut)" where damaged) and Strike buttons when at war;
- construction cards with progress, halts, and Stop work;
- "Build on a border": per-neighbour buttons for whatever makes sense there, with a time
  and cost tooltip or the reason it's disabled;
- the map draws railways (with sleepers), military roads (brown), tunnel portals,
  construction (animated dashes with %), and red where cut;
- toasts and sounds for completions, strikes, and sabotage.

**Tests:** sim checks for the Kunlun road (closed → engineers required → advances →
halts without crew → built → armor routes over it, no exposure), the tunnel, save and
reload, bombing the tunnel portals, rail speed, rail trade income, rail sabotage, and
rebuilding the Oder bridges. Also a new UI check, `tests/ui/works.py` (Colorado →
Kansas railway). Everything passes.

**Next:** climate and seasons.

## 2026-12-04: Session 18, v0.18 climate and seasons

**Built:** `game/js/seasons.js` (no DOM). Seasons are derived from the date (`START_DATE`
plus `S.t`) and latitude, so nothing new is saved.
- **Winter:** `winter(lat, doy)` peaks mid-January in the north and mid-July in the
  south. The snowline is 4,500 m under 23°, 3,800 m to 30°, then 2,000 − 20 m per degree
  (900 m minimum).
- **Pass closures:** a mountain border's crossing height is 0 when a named road tunnel
  exists (Mont Blanc, Fréjus, Gotthard…); otherwise the lowest named road crossing or the
  border's pass height. Deep winter (above 0.45) and above the snowline: closed to
  vehicles, foot ×0.5 with exposure unless the army has Cold-Weather Equipment or a
  ropeway. Shoulder seasons slow it.
  - December: 406 borders closed (Zoji La, Khunjerab, Great St Bernard Pass, Simplon
    Pass road…; Brenner and the tunnels stay open). April: 0. July: 32 (the southern
    Andes).
- **Mud:** rasputitsa from day 75–130 and 285–330 in continental and subarctic lowlands
  plus the East European plain north of 44° (Ukraine and southern Russia), and wet seasons
  in South and Southeast Asia (Jun–Sep), the Sahel (Jun–Sep), and the southern tropics
  (Dec–Mar). Effect: vehicles ×(1 − m), foot ×(1 − 0.4m) entering the province.
- **Edges:** `updateSeasons(G)` refreshes `e.sn = {sv, sf, mv, mf, closed, why, snow,
  mud}` on every land edge once a day (and in `makeG`).
  - `moveMul`: a tunnel skips the snow part, never the mud.
  - `exposed()` adds snowed passes; `blockReason` gives "Snowed shut"; a crossing
    operation is allowed over a snowed-shut road pass.
- **Weather wear** (daily, land armies):
  - cold (polar, ice, or subarctic/highland/continental in deep winter) 2%/day × cold
    without Cold-Weather Equipment;
  - heat (desert in summer under 40°) 1.5%/day without Desert Equipment, vehicles ×1.3;
  - at home (winter quarters) wear and healing are halved; abroad, armies under weather
    wear don't heal;
  - never below 20% strength.

**UI:**
- the date bar shows the season at your capital ("Dec 4, 2026 · Winter");
- a province "Season" row with effects (mud, cold, heat, with or without gear, and the
  number of passes snowed shut);
- snowflakes on snowed-shut crossings from 1.2× zoom (named crossings at their real
  spot);
- route previews and orders explain the closure.

**Tests:**
- sim: Zoji La shut in January and open in July; the closure explained; foot can
  struggle over; Brenner open; Aosta–Valais open through the road tunnels; rasputitsa
  into Kursk; monsoon in Bihar; cold wear in Tibet and Cold-Weather Equipment preventing
  it; desert heat; the daily tick applying wear to an army in enemy country;
- the infrastructure tests now check the Kunlun road in summer, that it's snowed shut in
  January, and that the tunnel stays open in January;
- UI: `tests/ui/seasons.py`;
- everything passes.

**Next:** Supply lines.

## 2026-12-05: Session 19, v0.19 supply lines

**Built:** `game/js/supply.js` (no DOM).
- **Sources:** home ground only, meaning provinces held by you or an ally whose original
  country is you or an ally (`W.provinces[p].c`). Conquered ground carries supply but
  doesn't create it.
- **Flow** (`supplyMap`): a Dijkstra pass through provinces you or allies hold, reaching
  one step into the province beyond. Edge cost (`edgeCost`) is km ÷ truck speed (the
  `moveMul` vehicle factor, so terrain, winter closures, mud, blown bridges, and works all
  count):
  - pack trail (km ÷ foot × 6) where trucks can't go;
  - railway ×0.4; desert +50% × desert share;
  - sea ×1.6, from your own ports only.
  - Range is 900 supply-km (Logistics Networks ×1.25); level = 1 − cost ÷ range.
  - Enemy-held provinces block it, so encircled armies are cut off.
- **Forward depots** (`buildDepot`: 6 steel, $0.4B, 2 days, in held non-home ground,
  `S.depots[p]`): a depot still connected at 10% or more becomes a fresh source at 85%.
  Depots vanish if the province is lost. They're stored separately from buildings, so
  saves stay compatible.
- **Daily** (`dailySupply`, called after season wear): sets `a.sup`, `a.supKm`, and
  `a.supHow` on land armies.
  - Home ground = 1.
  - Cost outside home ground: oil (0.04 per vehicle + 0.01 per unit) × (1 + distance ÷
    range), money $0.003B per unit × the same. A nation with no oil caps vehicle armies
    at 30%.
- **Below 50% supply:**
  - −(0.5 − s) × 4% strength per day (floor 10%) and no healing;
  - combat fire ×(0.5 + s) (`supplyFire`);
  - vehicle armies move ×(0.4 + 1.2s) (`supplySpeed`, in `armySpeed`);
  - a log line, toast, and alert when one of your armies drops below 50%.

**UI:** a Supply row in the army panel (%, route km, and how it's carried, or "cut
off"), an explanation when out of supply, a warning triangle on out-of-supply counters
(yours always, others from 1.5× zoom), and "Forward supply" with a Build depot button in
conquered provinces.

**Tests:**
- sim: supply thins with depth (Kharkiv 0.83 → Poltava 0.58 → Cherkasy 0.34 → Vinnytsya
  0.09); a depot lifts Vinnytsya to 0.60; retaking Poltava cuts off the pocket; a cut-off
  army loses strength, fights weaker, and its vehicles slow; home armies are fully
  supplied; pack trails cost ×30;
- UI: `tests/ui/supply.py`;
- everything passes.

**Notes:** the AI doesn't yet weigh supply when attacking; that belongs to the AI terrain
doctrine item.

**Next:** AI terrain doctrine.

## 2026-12-05: Session 20, v0.20 AI terrain doctrine

**Built** (in `ai.js`, wartime army loop):
- **Merging:** half of all days, idle land armies in the same province merge, so fresh
  engineers, rigs, and tanks end up in one army.
- **Supply:** an army below 35% supply in non-own land falls back (`fallBack`: breadth-
  first through held ground to the nearest province at 60% supply or more). Attack
  targets are skipped when the target's supply level is under 20% and it isn't next to
  our own ground.
- **Crossing operations** (`tryOperation`): an army with engineers whose border to the
  enemy is roadless, and for which `opProblem` passes, starts `startOp` by itself (logged).
- **Impossible routes:** `enemyTargets` returns ranked targets (lightly defended first,
  capitals preferred, +2 for mountain or blown-bridge borders). The AI tries up to 5
  with `moveArmy` and takes the first that routes.
- **Defensive posture** (`doctrine`): when its strength is under 0.6× the enemies',
  armies spread over `chokePoints` (our provinces facing the enemy across a mountain or
  major-river border, weighted by enemy troops opposite) and hold.
- **Bridges:** besides blowing them in front of an enemy massing across, the AI blows
  them behind itself when falling back (out of supply, or more than twice outnumbered
  next door).
- **Recruitment:** on a front mostly closed by mountains (`blockedFront`, cached daily),
  engineers ×3, cranes 1.5, helicopters 1, ropeways 1, armor less. A front with blown
  bridges adds Bridging Units.
- **Building:** at war, 35% of building picks go to forts on the top 4 choke points.
- **Peace:** engineers rebuild blown bridges in home territory.
- **Performance:** supply maps are cached per nation per day (`supplyMapCached`, shared
  with `dailySupply`); choke and front scans are cached daily; friendly nations are
  computed once per supply map (alliance checks were 15% of CPU). A 7-war world now
  runs about 148 ms per game day (123 ms before doctrine, 198 ms without the fixes).

**Tests:** sim checks for the blocked-front check; a Chinese army with engineers and a
crane in Xinjiang starting an operation into Ladakh by itself; an out-of-supply Russian
army in Cherkasy falling back (to Kiev at 0.71 supply); outnumbered Nepal holding its
passes and not attacking into China. Everything passes, including all UI checks.

**Next:** terrain visuals (terrain map mode, pass and bridge icons, an operation
overlay).

## 2026-12-05: Session 21, v0.21 terrain and supply map modes

**Built:**
- Two new map modes, **Terrain** and **Supply**, in the bottom-right switcher.
- **Terrain mode:** each province is a land-cover-weighted blend (`COVER_RGB`), browned
  where mud is in season and frosted where it's deep winter and cold
  (`provSeason`).
  - Borders are drawn by kind: mountains dark red, hills tan, rivers blue
    (`terrainBorders()`, built once from shared arcs and `e.terr`).
  - National borders get thinner in this mode.
- **Supply mode:** your `supplyMapCached` levels. Home ground (yours or allied) is pale
  green; reachable ground runs red → amber → green by level; out of reach is grey.
- A legend (`#legend`) appears in these two modes. Both modes redraw once per game day,
  since seasons and supply change daily.
- Already in place from earlier sessions: relief shading (v0.4), pass and tunnel icons
  (session 10), blown-bridge icons (v0.16), crossing-operation haul lines (v0.14),
  military works (v0.17), and snowflakes on closed passes (v0.18).
- Test: `tests/ui/map_modes.py` (Russia: terrain over Europe in winter, then supply after
  conquering a chain of Ukrainian provinces). The full terrain-mode redraw takes about
  85 ms headless. Everything passes.

**Next:** CHECKPOINT (mountain campaign playtest).

## 2026-12-05: Session 22, CHECKPOINT: mountain campaign

Phase 1.5 is complete. The checkpoint is marked done and a playtest note with a suggested
scenario and checklist is in FEEDBACK.md (non-blocking, per the player's standing
instruction). Next: Phase 2, starting with ocean sea zones.

## 2026-12-05: Session 23, v0.22 ocean sea zones

**Built:**
- **`tools/build_seas.py`** (new build step, after terrain) generates **3,565 sea zones**:
  - a grid of ~400 km cells (40 map units) that are at least 35% water;
  - neighbours link only where water really meets across the cell edge, so there's no
    hopping over Panama or Suez; zones also link across the date line;
  - straits and canals the grid is too coarse to see are linked by hand: Bosporus and
    Dardanelles, Danish Straits, Åland Sea, Bab-el-Mandeb, Suez, Hormuz, Panama, Kerch;
  - leftover splinter cells join the main ocean; the Caspian stays a landlocked sea;
  - zone names come from Natural Earth's named seas (`ne_10m_geography_marine_polys`, now
    in `fetch_data.sh`);
  - 1,204 of 1,206 coastal provinces link to the zones their coast touches.
- **Movement graph** (`state.js buildWorld`):
  - zones are nodes at ids `W.P .. W.NN-1` after the land provinces (`p.zone`);
  - direct coast-to-coast sea links over 150 km are dropped in favour of zones; short hops
    (straits, nearby islands) and fixed bridges and tunnels stay;
  - old world files without zones keep the old links.
- **Fleets** sail only on water and can hold a zone. **Armies** cross on transports at
  380 km a day (New York to Brittany: 18 zones, about 18 days).
  - Transports can't wait at sea: if stopped, they make for the nearest friendly coast
    (`landfall`).
  - Enemy warships in a zone stop convoys passing through. Troops at sea can't fire back
    and take ×1.5 damage.
- **Supply by sea:**
  - convoy lanes are cheap per km (×0.08), and loading or landing costs 60 + half the
    shore leg;
  - Hawaii held by an enemy can be reached from California at 40%;
  - an **enemy fleet in a zone blockades it**, and supply can't pass.
- **AI fleets** (`fleetOrders`):
  - at war, hunt enemy ships and convoys within 10 zones that they can take on;
  - otherwise blockade the sea off an enemy port;
  - when below half strength, return to a port.
  - The AI's target search can also cross up to 3 sea zones to an enemy shore.
- **Map and UI:**
  - a faint zone grid shows at zoom 2.2 and above;
  - clicking open water selects the zone (highlighted cell) and opens a **Sea zone** panel:
    sea lanes open, held or blockaded, the coasts it washes, any strait, and the ships and
    convoys there;
  - right-click sends a fleet there; the long-press menu works on zones.
- **Fixed on the way:** AI armies cut off in *conquered* ground now fall back too, and can
  fight back through enemy ground to reach their supply (the old test passed by luck).
- **Tests:**
  - `sim.test.mjs` sea block: straits connect; the Caspian is landlocked; the Atlantic
    crossing; a fleet holds; a stranded convoy makes landfall; interception; supply by sea
    and blockade;
  - `tests/ui/sea_zones.py`;
  - `terrain.test.mjs` checks land provinces only.
  - Everything passes. Runs take about 140–170 ms per game day.

**Next (Phase 2):** naval combat depth (carriers, submarine ambush, blockades cutting trade income).

## 2026-12-05: Session 24, v0.23 naval combat

**Built** (`game/js/naval.js`):
- **Carrier Strike Group** unit (Carrier Strike Groups tech, needs a port).
  - Each hour its air wing strikes enemy forces on coasts within reach of its zone or port,
    and enemy ships in neighbouring zones.
  - Air defense on the coast blunts the strikes and, with fighters, shoots back.
  - It has a new map symbol; US-class navies start with some, and the AI builds them when rich.
- **Submarines:**
  - a submarine-only force is hidden, so convoys and fleets don't stop for it;
  - they fire twice as hard for the first six hours of a sea battle;
  - fire from forces without ships does half damage to them.
- **Troops at sea count as ships when targeted**, so submarines and warships can sink troopships.
- **Blockades** (updated daily):
  - a port is shut when an enemy warship sits in a sea zone next to it (`S.blk`, `S.blkP`);
  - a nation loses up to 25% of income in proportion to its ports shut, and its trade-treaty
    bonus shrinks by the same share;
  - the player gets a warning and a log entry, and the province panel shows "Port blockaded".
- **AI** recruits naval groups, submarines and carriers when it has ports.
- **Tests:** a carrier strikes a coast; a convoy sails into hidden submarines and is sunk;
  California is blockaded and the blockade lifts.

## 2026-12-05: Session 25, v0.24 air missions

**Built** (`game/js/airwar.js`):
- **Missions** for air wings, flown every hour from their base within range (fighters
  1,300 km, drones 900, bombers 4,500):
  - patrol (also covers the neighbouring provinces), air superiority, strike, interdict;
  - air-to-air combat between wings over the same province;
  - air superiority (`S.airsup`): +15% ground fire for the side holding the sky, −10%
    for its enemy;
  - strikes are reduced by air defense (and by flying into enemy-held skies), and air
    defense hits the attackers;
  - interdiction (`G.interdict`) halves enemy speed, wears down armies on the move, and
    doubles enemy supply cost through the province.
- **AI air wings:**
  - keep a valid mission;
  - otherwise strike or sweep over their own battles in range, hit nearby invaders,
    interdict enemies on the move, or patrol the front or capital;
  - rebase home if their base is lost.
- **UI:**
  - an Air missions section in the wing panel (current mission, a button per mission,
    End mission; "Move" becomes "Rebase");
  - pick-a-province mode with a hint;
  - map: the selected wing's range ring (local km scale), and mission lines from base to
    target (yours coloured by mission, enemy strikes on you in red).
- **Performance fix:** sea zones had made failed AI pathfinding search the whole ocean
  (540 ms/day in the test). AI land orders now path on land unless the target was found
  across the sea, and skip the "why no route" analysis. The test is back to about
  150 ms/day.
- **Tests:** a strike out of range is refused; bombers strike; air defense blunts strikes
  and hits the bombers; interdiction halves movement; a fighter sweep wins air
  superiority. UI test `tests/ui/air.py`.

## 2026-12-05: Session 26, v0.25 drone swarms and loitering munitions

**Built:**
- **Drone Swarm** unit (Drone Swarms tech): hp 40, about $0.12B, no air base needed,
  800 km range.
  - Swarms on a strike or interdiction divide the target's air defense by
    1 + 0.25 × the number of swarms, for every friendly wing striking there.
  - They lose 3% of strength an hour on mission and take extra hits from air defense.
- **Loitering Munitions** unit (new tech `loiter1` after Strike Drones; drone powers start
  with it): about $0.08B, no base, 700 km range.
  - On a strike each one picks a single target by priority (air defense > artillery and
    armor > ships > mech and engineering), deals about 45 damage, and is used up.
  - Air defense shoots down 8% per launcher (at most 60%).
- New map symbols; the AI recruits both, more at war.
- **Tests:** swarms need no air base; loitering munitions hit air defense and artillery
  first and are spent; a six-swarm escort cuts bomber losses to air defense by more than half.

## 2026-12-05: Session 27, v0.26 missile system expansion

**Built** (`game/js/missiles.js`):
- **Three conventional missiles** with new research (Strategic branch): Cruise Missiles
  (`cm1`, which all high-income nations start with), Tactical Ballistic Missiles (`srbm1`)
  and Hypersonic Weapons (`hyp1`). The major powers and the regional missile states start
  with the ones they field.
- **Arsenal:** `n.msl` stocks are built from the Strategic tab (cost in money and steel).
- **Firing:** from any province the nation holds, if within range (ballistic is global with
  Ballistic Missiles), at forces or at infrastructure.
  - Flight times are 2 h, 1 h and none, and incoming missiles are announced.
  - Hits deal 18, 28 or 40 damage to random enemy units, or knock levels off buildings
    (air base first).
- **Interception per province:** Air Defense units of the owner and its allies within 300 km,
  plus Missile Defense levels, weighted by missile type (cruise up to 85%, ballistic 70%,
  hypersonic 30%).
- **Air defense map mode** with a legend: grey for open sky, blue for air-defense density,
  purple where missile defense also stops ballistic missiles. Each province panel has a
  "Missile defense" section with the exact odds and, at war, strike buttons (Fire 1, Fire 3,
  At infrastructure).
- **AI** builds missiles at war and fires them at the biggest enemy stacks in range.
- **Tests:** building the arsenal; ballistic missiles reach where cruise missiles can't;
  dense air defense stops cruise but not ballistic or hypersonic missiles; hypersonic
  missiles hit at once; cruise missiles land two hours later; an air base gets wrecked.
  UI test `tests/ui/missiles.py`.

## 2026-12-05: Session 28, v0.27 negotiation screen

**Built** (`game/js/negotiate.js`, the modal in `ui.js`, `negotiate()` in `claude.js`):
- **Deals:**
  - items are money, steel, oil, uranium, provinces and technologies, from either side,
    plus treaties (or peace);
  - `dealProblem` checks that each side has what it gives, that no capital is traded, and
    that treaties fit war or peace;
  - executing a deal moves the goods, cedes provinces (clearing occupation and queues),
    shares tech, signs the treaties and logs it.
- **Rule valuation** (`valueDeal`), in days of the other side's income:
  - goods at market prices;
  - provinces by GDP and population, their own homeland valued far higher, minus 60 days
    for each homeland province ceded;
  - shared tech is cheap unless the receiver is a rival;
  - treaties: a bonus if `ruleEvaluate` already agrees, otherwise a price;
  - plus opinion.
- **Rule counter-offers** ask for the shortfall in money, drop their costliest give, or ask
  for oil or steel.
- **Claude:** the leaders get the deal, both nations' profiles and their advisers'
  accounting, and reply with accept, reject or counter in an item grammar. Counter-offers
  are mapped back (provinces by name, tech by id or name) and validated, falling back to the
  rule counter.
- **UI:** "Negotiate a deal…" in a nation's diplomacy panel opens a two-column editor (You
  give / They give), with resource amounts, province pickers (border provinces first), a
  tech-sharing picker, treaty checkboxes, a live "Their advisers" line and an optional note.
  Replies show in the modal, with "Accept counter-offer" and "Edit it".
- **Tests:** money you don't have and capitals are refused; $3B for a trade agreement is
  accepted; asking for a province for nothing brings a counter-offer, and accepting it cedes
  the province; tech sharing; an unbalanced ask is valued negative. UI test
  `tests/ui/negotiate.py`.

## 2026-12-05: Session 29, v0.28 AI-to-AI diplomacy and world news

**Built** (`game/js/worlddip.js`, `addNews` in `state.js`):
- **Blocs** (`S.blocs`): NATO, CSTO and the EU (trade) at the start, plus new ones that form.
  Joining signs alliances (or trade treaties) with every member.
- **Weekly world diplomacy** (from the daily step):
  - opinion shifts from wars on allies and shared enemies;
  - members leave a bloc after a lasting war with a fellow member (7 days, or 14 for
    NATO, CSTO and the EU) or a collapse in relations with the leader, and blocs with fewer
    than two members dissolve;
  - friendly, threatened neighbours join alliance blocs;
  - new "<Region> Security Pact" blocs form among nations that fear the same stronger power
    and get along with each other;
  - strong nations make ultimatums to weak, hostile neighbours, who pay or refuse;
  - public statements are templated by situation (threat, war, friendship, defiance, pact).
- **News feed** (`S.news`, last 300): war and peace from `declareWar`/`makePeace`, plus all
  of the above.
- **World news tab:** an intelligence briefing (Claude digest via `briefing()`, or the top
  stories by rule), the list of blocs, and a feed filtered by kind (wars, blocs,
  statements, demands, peace), with an unread badge.
- **Tests:** blocs and news exist; neighbours of China made to fear it form a pact with
  mutual alliances; a member at war with a fellow member leaves; the feed records blocs and
  wars; the briefing builds. UI test `tests/ui/news.py`.

## 2026-12-05: Session 30, v0.29 AI personalities

**Built** (`game/js/personality.js`):
- **Leader outlooks:** hawk, dove, opportunist and isolationist, with multipliers for war,
  peace, treaties, military size, bloc joining and the price of peace.
  - Known starting outlooks for about 40 nations; the rest are deterministic draws.
  - The old hard-coded AGGRESSIVE list is gone; hawks now drive it.
- **Effects:**
  - **War:** AI war odds scale by outlook, and opportunists double them against weak or
    already-at-war targets. Hawks are also twice as likely to use nuclear weapons in
    desperation.
  - **Peace and treaties:** the odds of making peace and of signing trade and
    non-aggression treaties scale by outlook.
  - **Army size:** the upkeep cap scales by outlook.
  - **Blocs:** isolationists rarely join and slowly leave non-founding blocs.
  - **Deals:** negotiation prices peace by `peaceCost` and other treaties by 1/`treaty`.
  - **Claude:** the leader's outlook is in its profile.
- **Changes:**
  - Invasion rallies doves and isolationists to a hawk (30%).
  - Hawks fall after 120+ days of losing war at low stability.
  - Elections for about 80 democracies every four years, staggered: a mood made of
    stability and the war situation decides between re-election and an opposition outlook.
  - All of these go to the world news, under a new Politics filter.
- **Diplomacy panel:** a Leadership section with the outlook, its description, time in
  power, and the next election.
- **Tests:** leaders assigned; a dove prices peace cheaper than a hawk; trait ordering;
  an invaded dove turns hawk; an election after a losing war brings in a dove.

## 2026-12-05: Session 31, v0.30 United Nations

**Built** (`game/js/un.js`, a United Nations tab):
- **Security Council:** the five permanent members plus ten elected members, re-drawn every
  two years from nations with at least three provinces.
- **Resolutions:** condemnation (Assembly majority), ceasefire, sanctions regime and
  peacekeeping (Council: nine votes, no veto). Votes take three days and close hourly.
- **Votes** (`voteOf`): alliances and strong opinions decide; otherwise the sponsor's
  standing against the target's, the kind of resolution, and the leader's outlook (doves
  lean yes, isolationists abstain).
- **Effects:**
  - condemnation: −5 opinion from non-allies, −2 stability;
  - sanctions regime: members who voted yes cut trade, and the target's income falls 15%
    for 180 days;
  - ceasefire: the computer sides may make peace (by outlook); defying it for 30 days
    brings a sanctions vote on the side that started the war;
  - peacekeeping: a guarded line (`guarded()`) for 180 days. The AI won't cross it unless a
    hawk leads; crossing it costs −20 opinion worldwide and triggers a sanctions vote.
- **AI tabling:** condemnations 3–10 days into a war, ceasefire demands at 21–30 days,
  peacekeeping after a war of 20+ days ends.
- **UN tab:** the Council, votes under way with a projected tally and expected vetoes, your
  vote, sanctions and missions in force, recent results, and a form to table a resolution.
  A badge counts open votes you can cast. UN events go to the world news.
- **Tests:** a 15-member Council; Russia vetoes sanctions on Belarus; sanctions on a nation
  the world is furious with pass 15–0 and cut its income 15%; attacking across a UN line
  brings outrage and a sanctions vote. UI test `tests/ui/un.py`.

## 2026-12-05: Session 32, v0.31 espionage

**Built** (`game/js/spy.js`):
- **Fog of war** (`seen`): foreign armies are identified only near the viewer's provinces and
  armies (and their neighbours), with Recon Satellites, or with a network of 40+. Otherwise
  the map draws a "?" symbol and count with no echelon or strength bar, and the army panel
  shows only an "Unidentified force" card.
- **Arsenal knowledge** at a network of 30+ (warheads in the comparison, missile stocks in the
  Intelligence section).
- **Networks** (`S.spy.net`):
  - funding adds +12, delivered over four days and slowed by the target's
    counterintelligence;
  - daily decay grows with the target's counterintelligence;
  - counterintelligence = 12% base, +15% Cyber Defense, +5% Cyber Offense, plus funding
    ($0.3B for +15, decaying), capped at 80%.
- **Operations:** sabotage industry, fuel depots (−15% oil), unrest (−8 stability), steal tech
  (prerequisites respected).
  - Success odds scale with network size and the target's counterintelligence; each
    operation costs the network 5.
  - Exposure: 55% after a failure, 15% after a success, scaled by counterintelligence.
    Uncovering drops the network to 40%, costs −25 opinion with the target and −3 with
    everyone else, and goes to the news.
- **AI:** weekly, it builds networks in rivals and enemies and runs operations. The player
  hears about uncovered plots, and about "sabotage (cause unknown)" when one succeeds unseen.
- **UI:** an Intelligence section in each nation's diplomacy panel (network bar, their
  counterintelligence, arsenal when known, Recruit agents, operations with odds and cost),
  and Counterintelligence in the Nation tab.
- **Tests:** a distant army is unidentified without spies; funding grows a network; a network
  of 70 reveals armies and arsenal; fuel sabotage; tech theft; a failed plot is uncovered and
  rolled up. UI test `tests/ui/spy.py`.

## 2026-12-05: Session 33, v0.32 cyber warfare

**Built** (`game/js/cyber.js`):
- **Four attacks** with costs, durations and per-target cooldowns:
  - power grid: income −10% for 5 days;
  - banks: 2% of the treasury lost (up to $5B) and income −5% for 5 days;
  - military comms: forces fight at ×0.85 for 3 days;
  - logistics: supply legs ×1.5 and land movement ×0.8 for 4 days.
- **Offense and defense:**
  - offense comes from Cyber Defense (now the base for any cyber force), Cyber Offense and
    the new Advanced Persistent Threats (`cyber3`);
  - defense comes from Cyber Defense, the new Hardened Networks (`cyd2`) and funded
    reinforcement ($0.3B for +0.25, decaying);
  - success = 1.25 × offense / (offense + defense), clamped between 5% and 90%.
- **Attribution:** 35% of successes and 60% of failures are traced, scaled by the target's
  defense. A traced attack costs −20 opinion in peace (−8 at war) and makes the news. The
  player is told about attacks on them, with the attacker if traced.
- **Wiring:** income (`cyberIncomeLoss`), combat fire (`cyberFire`), supply cost
  (`cyberSupply`) and army speed (`cyberSpeed`). The AI attacks enemies daily (12% roll),
  and cyber powers sometimes hit bitter rivals in peace. The major cyber powers start with
  the new techs.
- **UI:** a Cyber operations section in each nation's diplomacy panel (their defense, the
  four attacks with odds and cost, any attacks they're under now), and a Cyber defense
  section in the Nation tab (strength, attacks on you with end dates, Reinforce button).
- **Tests:** US offense against Iran beats the reverse; all four attacks apply their effects;
  a traced attack makes the news; cooldown; funding defense; the effects wear off. UI test
  `tests/ui/cyber.py`.

**Batch complete:** 10 tasks this session (Phase 2: naval combat, air missions, drones,
missiles; Phase 3: negotiation, AI-to-AI diplomacy, personalities, UN, espionage, cyber).
The full sim, terrain and UI suites pass, at about 110–160 ms per game day.

**Next:** Internal politics (stability, protests, elections for the player, coups, war
weariness), then Peace deals, then the diplomacy checkpoint.

## 2026-12-05: Session 34, v0.33 internal politics

**Built** (`game/js/politics.js`):
- **Stability target** (`stabParts`): base 42; welfare; Cyber Defense and the med3 research
  perk; −4 per war; war weariness ×0.3; sanctions (−8 more under a UN regime); blockade;
  occupied homeland; debt; protests; mandate or lame duck. It replaces the old one-line formula.
- **War weariness** (`n.ww`): grows by 0.12 a day at war, plus losses (via `noteLosses` from
  combat) and occupied homeland; falls by 0.6 a day in peace.
- **Protests and riots** (`S.prot`):
  - they start in the largest cities below 35% stability, more often the lower it goes;
  - protests last 6 days at ×0.7 output; riots (below 20%) last 10 days at ×0.5 output and
    shrink GDP by 0.5% a day;
  - they show as orange or red "!" markers on the map, in the player's log, and in the news
    for other nations.
- **Player elections** for democracies every four years (`approval()`). A win gives a 180-day
  mandate (+6). A loss costs −15 stability and gives 180 days of hostile parliament (−6
  stability, −10% research).
- **Coups:** weekly in autocracies below 20% stability (3%, or 6% when losing a war). A new
  outlook takes over at 40% stability; for the player, about 20% of units are purged and 10%
  of the treasury is lost.
- **Nation tab:** a Home front section with stability, its target and causes, a war
  weariness bar, protests, the next election with approval, and mandate or parliament status.
- **Tests:** war weariness grows; target parts; riots at low stability; an unpopular
  democratic government loses its election; a coup in Myanmar.

## 2026-12-05: Session 35, v0.34 peace deals

**Built** (`game/js/peace.js`, plus negotiation and UI wiring):
- **New deal items:** puppet, reparations (5–30%) and demilitarized zone. They need a peace
  treaty in the same deal (adding one ticks peace automatically).
- **Puppets** (`S.peace.puppets`):
  - 8% of income in daily tribute;
  - they join their master's wars, and an attack on a puppet brings in its master;
  - the AI won't start wars while a puppet;
  - weekly 8% chance to break free when stability is above 50 and the master is less than
    1.6× stronger.
- **Reparations:** the share of gross income is paid daily for 365 days.
- **Demilitarized zones:** for 730 days the owner's armies are sent home and pathfinding
  won't let them back in.
- **Valuation:**
  - `desperation()` = occupied homeland × 800 − own occupation of the enemy × 300, plus
    weakness, in days of income;
  - a losing side no longer charges for the peace treaty itself;
  - puppet status costs 250 days, reparations share × 365, a DMZ 12.
- **Claude** negotiates in the same grammar (puppet, reparations with a share, demilitarize
  with a province name).
- **AI-to-AI:** when a losing computer nation makes peace, the winner takes reparations, or
  makes it a puppet if more than 60% of its homeland is lost.
- **UI:** "Peace terms" controls in the deal editor when at war (Puppet state, reparations
  share, demilitarize a border province), and a "Peace terms in force" section in the
  diplomacy panel.
- **Tests:** a puppet needs a peace treaty; a routed nation accepts puppet status and
  reparations; reparations in force; a puppet joins its master's war; a DMZ empties and
  can't be re-entered; Russia makes a routed nation its puppet. UI test `tests/ui/peace.py`.

## 2026-12-05: Session 36, CHECKPOINT: diplomacy depth

Phase 3 is complete. v0.34 is published, and a playtest note with a checklist is in
FEEDBACK.md (non-blocking, per the standing instruction). Next: Phase 4, starting with
nuclear doctrine.

## 2026-12-05: Session 37, v0.35 nuclear doctrine

**Built** (`game/js/nuclear.js`):
- **Doctrines** (`n.doc`): no first use, flexible response, launch on warning. Real-world
  starting choices; flexible response by default.
- **Changing doctrine** (`setDoctrine`): a 180-day cooldown; opinion shifts with the choice
  (+6 for no first use, −6 for launch on warning, −4 for abandoning no first use); news.
- **No first use** blocks `launchNukes` against anyone who hasn't used nuclear weapons
  (`S.nukeUsers`), and the AI's desperate first use respects it.
- **Launch on warning:** when a launch is detected, the target fires back immediately. The
  AI runs its retaliation step; the player's forces auto-retaliate at the attacker's capital.
- **AI war decisions** read the target's doctrine through `deterrence()`: 0.5, 0.9 or 1.0,
  ×0.6 when the attacker's arsenal is more than twice the target's.
- **Nuclear tab:** doctrine cards with an Adopt button; the nuclear powers list shows each
  doctrine (and arsenals only when known through intelligence).
- **Tests:** starting doctrines; China's no first use blocks a strike; deterrence ordering;
  North Korea launches on warning; the doctrine change cooldown.

## 2026-12-05: Session 38, v0.36 early warning and false alarms

**Built** (`nuclear.js`, `nukeCtx` in `sim.js`, an alarm modal):
- **New research:** Early Warning Radar (`ew1`, after Air Defense) and Early Warning
  Satellites (`ews`, after Recon Satellites and radar). The big powers start with them.
- **Detection** (`detection()`) is rolled at each launch (`m.det`). An undetected strike
  gets interception ×0.4, and launch on warning needs detection.
- **False alarms** (`weeklyAlarms`): 0.6% a week for nuclear powers with a nuclear rival
  (×1.3 with radar, ×0.6 with satellites).
  - Computer powers under launch on warning fire 30% of the time (10% with satellites),
    a mistaken launch that ignores no first use; the others stand down. Both outcomes go
    to the news.
  - For the player, `S.alarm` pauses the game and opens a modal (retaliate or stand down,
    with a satellite hint). Under launch on warning the forces fire after 2 game hours
    without an order (`alarmTick`).
- **Nuclear tab** shows early-warning coverage. `launchNukes` gained `{ retaliation }` so a
  perceived counter-strike isn't blocked by no first use.
- **Tests:** detection by tech; a false alarm is reported; standing down clears the alarm.
  UI test `tests/ui/nuclear.py` (doctrine cards, adopting no first use, alarm modal).

## 2026-12-05: Session 39, v0.37 second-strike survivability

**Built** (`nuclear.js`):
- **Basing** (`basing()`): sea (subs on patrol with Sea-Launched Deterrent), road-mobile
  (new research `mobile1`), silos (silo buildings plus a base, with new research `hard1`
  Hardened Silos), and stored.
- **Secure second strike** (`secondStrike()`), from survival rates of 95% (sea), 80%
  (mobile), 25% or 60% (silos) and 10% (stored).
- **Counterforce:** nuclear hits on silo provinces or the capital destroy silo and stored
  warheads (`counterforce()`), with a log line.
- **Deterrence:** ×0.6 when the target's secure second strike is under 5.
- **AI:** a hawkish, flexible-doctrine power with more than three times an enemy's arsenal
  may (1% a day) strike the enemy's capital and silos when the enemy's secure second strike
  is under 3.
- **Nuclear tab:** a "Basing and second strike" table (count, capacity, survival) and the
  secure second strike.
- **Tests:** Russia's mobile and silo basing (secure second strike ~717); British subs at
  sea raise its second strike; a strike on Israel's capital destroys stored and silo
  warheads.

## 2026-12-05: Session 40, v0.38 escalation ladder

**Built** (`nuclear.js`, `aiNuclearResponse` in `ai.js`, `escalationPlans` in `claude.js`,
nuke modal):
- **Yields:** `launchNukes(..., { yield: 'tactical' })` hits enemy forces at 0.75 × √hits
  (most units destroyed), kills 2% × √hits of civilians, and causes smaller fallout, GDP loss
  and opinion outrage. Strategic strikes are unchanged.
- **Rungs:** `S.esc` per pair, raised at launch by `rungOf` (tactical 2; strategic 3, or 4 for
  a city over 1.5M people or a capital). Each new rung goes to the news.
- **Answers:**
  - `ruleResponse`: tit for tat, +1 for hawks and launch on warning, doves 50% peace,
    outgunned powers without a second strike 60% peace;
  - the answer chooses the target (enemy forces for tactical; silos, air bases and ports
    for military; capital or big cities for cities) or sues for peace (an offer to the
    player; immediate peace between computer nations);
  - a "none" answer holds fire.
- **Claude:** with Claude on, the nuke modal gets each leader's decision and statement
  before the launch (`S.escPlan`, valid 24 h), and `aiNuclearResponse` follows it.
- **Nuke modal:** a tactical/strategic choice, the current rung, what each choice means,
  and the target's doctrine and second strike.
- **Tests:** a tactical strike wipes out an army and spares 97% of the city; rung 2 is
  recorded; a hawk escalates; a planned "none" holds fire.

## 2026-12-05: Session 41, v0.39 nuclear winter

**Built** (`nuclear.js`):
- **Soot index** `S.nw`: raised by every detonation (city size and yield matter); decays
  ×0.997 − 0.005 a day.
- **Effects:**
  - `winterFactor` (1 − (soot − 20)/150, floor 0.4) scales every nation's gross income,
    steel and oil;
  - `winterStab` (down to −15) is a part of the stability target;
  - a grey overlay on the map, growing with soot;
  - news and log entries at 20, 60 and 120.
- **Tests:** 30 burning cities bring winter (output ×0.43, stability −15); news; incomes fall.

## 2026-12-05: Session 42, v0.40 non-proliferation

**Built** (`nuclear.js`):
- **NPT membership** (`n.npt`); India, Pakistan, Israel and North Korea are outside it.
- `startProgram` replaces the old flat −15 opinion on researching Nuclear Program: members
  run it secretly, while non-members get the public reaction and a sanctions vote.
- **Weekly `weeklyNonProlif`:**
  - IAEA inspections every 90 days (25% chance, +25% if uranium is above 50);
  - spies with a network of 50+ uncover a program (20% a week);
  - exposure: −20 opinion everywhere, news, and a UN sanctions vote tabled through
    `nukeCtx().sanction` (the exposing nation, or the permanent member that likes the
    target least);
  - computer programs (0.2% a week for threatened, unarmed nations of tier ≤ 3 with
    $30B+) test a bomb after 540 days and become nuclear powers.
- **Nuclear tab:** an NPT section, whether the program is secret or public, and a
  "Withdraw from the NPT" button (`leaveNPT`).
- **Fixes:** a planned nuclear answer is no longer skipped by the chance roll; the missile
  infrastructure test fires 8 missiles so it doesn't flake.
- **Tests:** NPT membership; a secret program; the IAEA uncovers it and a sanctions vote
  follows; an 18-month program tests a bomb; US spies uncover a program.

## 2026-12-05: Session 43, v0.41 arms control

**Built** (`nuclear.js`, negotiation terms `arms_cap` and `arms_cut`):
- **Treaties** (`S.arms`): caps are set at signing (today's count, or 70% for a reduction).
  Signing adds +3 world opinion for both sides and makes the news.
- **Daily** (`armsDaily`): dismantling at 1% a day toward the cap; computer hawks with
  negative opinion cheat (+5 warheads, 30% per inspection). Inspections every 60 days catch
  a side more than 2 over its cap 70% of the time: the treaty collapses, −25 opinion, news.
- **Production** of warheads stops at the cap (`capOf`). New warhead upkeep: $0.0001B per
  warhead per day.
- **Valuation:** goodwill, the leader (dove +10, hawk −25) and the relative arsenal size.
- **UI:** arms treaties appear among the deal options when both sides are nuclear, and the
  Nuclear tab has an "Arms control" section with caps and the next inspection.
- **Tests:** a reduction caps Russia at 70%; dismantling; a cheat is caught; non-nuclear
  sides can't sign. The UI test checks the deal options and a counter-offer.

## 2026-12-05: Session 44, v0.42 world market

**Built** (`game/js/market.js`):
- **Prices** (`S.mkt.p`, 90-day history): each day the target is base × (demand/supply)^0.6,
  times an oil-war shock (+2% per OIL point of producers at war, up to +150%) and a blockade
  shock, clamped to 0.3–5× base and smoothed 15% a day. Supply and demand are summed in
  `daily()` from production, oil use, war count and warhead production.
- **Trading** (`trade`): a 6% spread; a capacity of base × √(GDP $B)/3 per good per day,
  ×(1 − 0.8 × blockade); a UN sanctions regime blocks it (`G.unRegime`). Net purchases
  raise the next day's demand.
- **AI trading:** buy oil and steel below 30 units, sell 2% of stocks above 3,000.
- **Negotiation** values goods at market price (`goodsValue`) instead of fixed prices.
- **Nation tab:** a World market section with prices, % against base, a 90-day sparkline,
  Buy and Sell buttons (10/100, or 1/5 for uranium) and today's capacity.
- **Tests:** prices tracked; buy and sell; capacity limit; an oil-producer war raises the
  price; UN sanctions block trading. UI test `tests/ui/economy.py`.

## 2026-12-06: Session 45, v0.43 development paths

**Built** (`game/js/devpath.js`):
- **Four paths** with a maturity ramp over 730 days and a size scale (`devScale`).
  `devEffects` feeds the economy step: income (tourism), steel, oil and uranium output, labs,
  research, development growth (manufacturing with trade partners), and stability
  (extraction, as a stability part).
- **Other effects:** Industry is 25% cheaper under manufacturing; a tech hub adds cyber
  defense.
- **AI** picks a path by endowment (5% chance a day until chosen).
- **Nation tab:** a "Development path" section with maturity, the effect scale, the four
  paths with descriptions, and Choose (a two-year lock).
- **Test fixes:** the world news feed is capped at 300 items, so tests now count new items
  from a marker; a comment inserted mid-line had swallowed the false-alarm test's setup; the
  oil-war price test only requires a rise.
- **Tests:** mature tourism +15% in peace and negative at war; the same path can't be
  chosen twice; a tech hub raises research; extraction raises oil and lowers stability;
  benefits start at zero; computer nations choose. The UI test covers choosing a path.

## 2026-12-06: Session 46, v0.44 debt and credit

**Built** (`game/js/debt.js`):
- **Credit:** `creditScore` gives a rating (AAA–D) and a rate of 2% + 0.12% per missing
  point (1% under the IMF). Debt is capped at 90% of GDP; borrowing is refused at CCC/D or
  in default.
- **Daily** (`debtDaily`): interest; default when money < −8 days of income (half the debt
  written off, a one-year ban, −20 stability as a news event, with a stability part for a
  year); IMF conditions enforced (welfare ≤ 5%, recruitment blocked in `canRecruit`,
  austerity −4 stability); AI borrowing, IMF and repayment.
- **Nation tab:** a "Debt and credit" section with debt and its share of GDP, rating, rate
  and daily interest; Borrow (2% and 10% of GDP) and Repay; an IMF offer card when
  eligible. The welfare slider respects the IMF cap.
- **Bug fix:** battle ids were not unique (they reused the stats counter), so a battle
  report could open the wrong battle. Battles now get their own counter, and the battle test
  is staged inland, away from carrier strikes.
- **Tests:** borrowing; the 90% cap; a downgrade; interest; default; no borrowing after
  default; an IMF loan with welfare capped; no recruitment under the IMF. The UI test covers
  the Debt section and borrowing.

**Batch complete:** 13 tasks this session (internal politics, peace deals, the Phase 3
checkpoint, the Phase 4 nuclear strategy tasks, and Phase 5's market, development paths and
debt). The full sim, terrain and UI suites pass, at about 150–190 ms per game day.

**Next:** Energy transition, then Sanctions 2.0, then the economy checkpoint.

## 2026-12-06: Session 47, v0.45 energy transition

**Built** (`game/js/energy.js`):
- **Civilian oil demand** `civOil` = gross × 0.6 × (1 − renewable share), burned daily
  after income and added to world oil demand.
- **Renewable share:** research (the existing Renewable Grid, plus new Grid Storage
  `energy2` and Next-Generation Nuclear Power `energy3`) and a new **Wind and Solar**
  building (`renew`, needs Renewable Grid). Farms count relative to the number of
  provinces, adding up to 50%; the total is capped at 90%.
- **Shortage** (`n.short`): up to −20% income and −10 stability (a stability part); it ends
  when oil is available again. The player gets log warnings.
- **Save migration:** building arrays are re-strided in `makeG` when new building kinds
  appear, so older saves keep their buildings.
- **AI:** oil importers with Renewable Grid build farms.
- **Nation tab:** an Energy section with the renewable share bar, oil burned per day, how
  long the stock lasts, and a shortage warning.
- **Tests:** farms cut Japan's oil need; running dry causes a shortage; buying oil ends it.
  The UI test checks the Energy section.

## 2026-12-06: Session 48, v0.46 population, migration and refugees

**Built** (`game/js/pop.js`):
- **Weekly growth** by tier with modifiers; GDP grows by 40% of population growth.
- **Economic migration:** tier 3–4 or unstable nations send about 0.004% of their people a
  week to the best-off, stable, peaceful neighbour or ally (`S.mig` net flows).
- **Refugees** (`S.ref[host][origin]`): 1.5% a day leave battle provinces. Half stay at
  home on safe ground; the rest go to the friendliest peaceful neighbour (by province
  adjacency or national border). Hosts pay $20 per refugee a day and take a stability
  part; the news marks 100k, 500k, 1M and 3M. Refugees return home 2% a day when their
  nation is at peace.
- **Nation tab:** a Population section with people, last week's migration, refugees
  sheltered (with cost and stability) and refugees abroad.
- **Tests:** a poor nation grows; civilians flee across the border; refugees go home after
  the war. The UI test checks the section.

## 2026-12-06: Session 49, CHECKPOINT: Haiti growth run

Phase 5 is complete.
- **Headless check:** a year as Haiti on the tourism path with no other input ran with no
  errors. GDP went from $15.9B to $21.8B a year, money from $0.5B to $4.7B, and stability
  from 40 to 55, with oil stocks building up and no shortage.
- **Playtest note:** a checklist is in FEEDBACK.md (non-blocking). v0.46 is published.

Next: Phase 6, starting with the ~150-tech tree view.

## 2026-12-06: Session 50, v0.47 research tree: 147 techs and a graph view

**Built:**
- **89 new techs** (generated in `data.js`, with an `fx` map of generic effects). They are
  read through `techFx(n, key)`, which is cached per nation by tech count.
  - **Wired effects:** attack and strength by class or type (`atkMult`, `maxHP`), land speed,
    income, steel, oil, research, growth, healing, upkeep, building cost, missile defense
    level, stability, population growth, cyber offense and defense, and spy odds.
  - **Branches:** Medicine and Diplomacy are merged into Society, giving eight branches.
- **Tree view** (`techTreeHTML`, `techLayout`): an SVG graph laid out by branch band and
  prerequisite depth, with curved prerequisite lines (green once researched).
  - Node states: researched, affordable (gold), available, locked.
  - Pan by drag, zoom with the wheel around the cursor or with +/−, tap to research (a click
    after a drag is ignored), and a tooltip with effects and needs.
  - A Tree/List toggle; the list view is unchanged.
- **Tests:** 147 techs in 8 branches with valid prerequisites; effects apply. New UI test
  `tests/ui/tech_tree.py` (147 nodes, zoom and pan, research from the graph);
  `research_eng.py` uses the list view.

## 2026-12-06: Session 51, v0.48 unit upgrade levels

**Built** (`game/js/upgrade.js`):
- **Ceilings:** `maxLevel` comes from class research chains (soft: Modern Infantry Kit,
  Integrated Soldier Systems, Infantry Doctrine II; hard: Composite Armor, Active Protection,
  Next-Gen Tanks; air: 4.5/5th/6th gen; naval: Aegis-class and its successors) and
  type-specific chains (artillery, drones, subs, air defense).
- **Combat:** ×(1 + 0.1 × level) to fire and ÷(1 + 0.08 × level) to damage taken.
- **Recruits** arrive at the nation's current level.
- **Refits** (`upgradeArmy`): 25% of money and 20% of steel per level per unit, in friendly
  land and not in battle. The AI refits in peacetime when it has $30B+.
- **Army panel:** stars per unit, "(can upgrade)", and a Refit button with its cost and the
  reason when unavailable.
- **Test fixes:** the refugee and refit tests choose their nations dynamically (earlier
  tests can leave Ukraine or Haiti without provinces); `refugeeDaily` guards missing
  locations.
- **Tests:** research raises the level; refit cost and levels; stronger units; no
  double refit. UI test `tests/ui/upgrade.py`.

## 2026-12-06: Session 52, v0.49 tech trading and stealing

**Built** (`game/js/techtrade.js`):
- **Diffusion** (`techCost`): −15% or −25% when allies or trade partners know a tech. Used by
  `buyTech` and shown on the graph ("partners know it").
- **Weekly AI tech transfers:** 4% per alliance treaty and 1.5% per trade treaty. Trade
  sales cost 6% of the tech's RP cost in $B. Nuclear weapons techs are never transferred.
- **Targeted theft:** `runOp(..., 'tech', techId)` steals the chosen tech; the Intelligence
  section has a "Steal:" picker of the target's techs that you can use.
- **Performance:** `neighborsOf` is cached per hour; sharing rates were tuned down after the
  first version spread techs too fast. The test runs at about 150 ms per game day.
- **Tests:** allies make a tech cheaper; computer allies share; spies steal the chosen tech.

## 2026-12-06: Session 53, v0.50 late tech

**Built:**
- **Techs:** `aicmd` (needs AI Intelligence Analysis and Hardened C2), `laser1` (needs
  Layered Air Defense), `space1` (needs Early Warning Satellites) and `space2` (needs
  `space1`).
- **Lasers:** `interceptChance` adds +25% against cruise, +8% ballistic and +5% hypersonic,
  and raises the cap by 10%. Air defense counts ×1.6 against drone, swarm and loitering
  munition strikes.
- **`game/js/space.js`** (`spaceUp`, `asatStrike`):
  - satellite benefits in `seen`, `knowsArsenal` and `detection` need working satellites;
  - an anti-satellite strike costs $2B, lasts 60 days and costs −15 opinion with the target
    and −4 worldwide; Resilient Satellites dodge it 60% of the time;
  - the AI strikes when it can (3% a day at war).
- **UI:** an "Anti-satellite strike" row in the Cyber operations section, and a note when the
  target's satellites are down.
- **Test fix:** the IMF test picks a nation that isn't already under a programme.
- **Tests:** lasers raise interception by 25 points; AI command raises attack; an
  anti-satellite strike cuts US launch detection from 98% to 70%; no repeat while they're
  down.

## 2026-12-06: Session 54, v0.51 world events

**Built:**
- **`game/js/events.js`:**
  - disasters (quake, hurricane, flood, drought, wildfire) chosen by real geography and land
    cover;
  - pandemics that spread over borders and trade routes until a vaccine arrives, softened by
    medical techs;
  - global financial crises;
  - revolutions in collapsing computer nations.
- **Wiring:**
  - the income multiplier, the stability breakdown ("World events") and the debt rate
    (+2% in a crisis);
  - a World events section in the World tab, with an "event" news filter.
- **Test fixes:** the supply-pocket tests no longer depend on earlier world drift. They
  normalise ring ownership and run three real days so the daily supply map is fresh.
- **Tests:**
  - a quake hits a seismic country;
  - a pandemic cuts income, and less so with medicine;
  - a crisis raises borrowing costs;
  - a revolution changes the leader;
  - a UI check that the World events panel lists the pandemic.

## 2026-12-06: Session 54, v0.52 the Meridian Chronicle

**Built:**
- **`game/js/chronicle.js`:** a monthly world review filed on the 1st, built from the
  month's facts, with a rule-based newspaper writer and capital-city datelines.
- **`chronicleClaude`:** Claude rewrites a review as a period digest when the player asks.
  After the first success, it does so automatically each month.
- **UI:** a newspaper panel in the World tab with month paging; datelines in the feed.
- **Tests:**
  - sim: a review is filed on the 1st, ends with the reader's nation and leads with the
    biggest story; datelines are right;
  - UI: `tests/ui/chronicle.py`.

## 2026-12-06: Session 54, v0.53 statistics

**Built:**
- **`game/js/stats.js`:** GDP, military power, territory and population for every nation;
  rankings; a weekly history thinned past 120 samples.
- **Statistics tab:** rank tiles, a history graph (you plus the top five) with a hover
  tooltip, and a ranking table with change since records began.
- **Tests:**
  - sim: the ranking is ordered, living nations have ranks, history is recorded and thinned
    with the latest sample kept, and a series ends at the current figure;
  - UI: `tests/ui/stats.py` (tiles, six lines, tooltip, switching measure, table, your row).

## 2026-12-06: Session 55, v0.54 achievements

**Built:**
- **`game/js/achievements.js`:** 28 goals measured from your starting point. Goals already
  met at the start are excluded.
- **Tallies:** battles won, peace deals and spy successes.
- **UI:** a daily check with a toast and log line, and an Achievements list with progress
  bars in the Statistics tab.
- **Tests:**
  - sim: the start is recorded; progress is finite; reaching goals awards them once and
    logs them; goals met at the start are excluded;
  - UI: the list renders in the Statistics tab.

## 2026-12-06: Session 55, v0.55 save slots, scenarios and save versions

**Built:**
- **Save slots:** 8 slots, local and cloud. Legacy saves become Slot 1. A new game no longer
  overwrites your world. Menu → Saved worlds lets you load, rename, delete or save as new,
  and the start screen lists your worlds.
- **Scenario editor:** start year (2026–2040, a projected world), tension (Détente to Brink
  of war) and AI aggression.
- **Save versioning:** format 2, with stepwise `MIGRATIONS`. Saves from newer builds and
  invalid saves are refused with a reason.
- **Tests:**
  - sim: a 2036 start grows India faster than the US, nations keep researching but get no
    free Bomb, the brink starts five wars, the calendar starts in 2036, détente softens
    rivalries, a v1 save upgrades and plays on, and newer or invalid saves are refused;
  - UI: `tests/ui/slots.py` (save as, a new Haiti 2033 brink world in its own slot, load
    back, and both listed after a reload).

## 2026-12-06: Session 55, v0.56 balance pass

**Built:**
- **`tools/balance.mjs`:** a headless harness. I ran more than 12 one-year worlds, including
  the Brink of war and 2036 scenarios. The table in DESIGN.md "Balance" lists what changed.
- **Fixes:**
  - GDP growth is now realistic (3–7% a year instead of 24–73%);
  - the runaway AI borrowing is fixed;
  - world prices are rescaled (saves migrate);
  - AI armies grow slowly in peace and ramp up gradually in war;
  - invaded nations mobilize, defend better at home and receive foreign aid;
  - idle AI surpluses go into research and development.
- **Tests:** both sim scenarios pass. The Haiti feedback note asked whether growth felt too
  fast: it was, and it is now ~6% a year with default budgets.

## 2026-12-06: Session 55, v0.57 bug bash

FEEDBACK.md holds only playtest invitations, with no reported bugs, so this session went
looking for bugs.

**Tools:**
- **`tools/fuzz.mjs`:** eight nations played for 120–200 days each, including Brink of war
  2033.
- **`tests/ui/sweep.py`:** every screen on five nations, desktop and phone, before and after
  defeat.

**Bugs fixed:**
- A fallen nation, including a defeated player who stays on to watch, could still sign
  treaties, declare wars, send gifts, and run spy, cyber and anti-satellite operations. That
  left treaties and wars with dead nations. All of these are now refused.
- The World news unread badge counted by list length, so it stuck at 0 once the 300-item
  feed was full. News items now carry ids and the badge counts by id.
- Test robustness: several sim test blocks depended on nations an earlier block may have
  conquered, now that the balance changes alter who survives. A `revive` helper gives them
  back their homeland first.

**Clean results:**
- the fuzzer finds no exceptions, invariant breaches or save round-trip failures;
- the sweep finds no page or console errors.

ROADMAP COMPLETE: every Phase item and this pass of the ongoing items are done.

## 2026-12-06: Session 56, the Citizens plan (design only)

- The player asked for a second layer: playing as people inside countries (industrialists,
  real-estate moguls, spies who betray their country, realistic trials) with several human
  players in one nation.
- **Written, with no code yet:**
  - **CITIZENS.md:** the full design;
  - **Phases 8–15 in ROADMAP.md:** 53 tasks and 4 playtest checkpoints. The order is solo
    citizen and companies, then semiconductors, then real estate and finance, then shared
    worlds, then espionage, then courts, then politics and society.

## 2026-12-06: Session 56, the office added to the Citizens plan

- The player asked for a limited office space, not an open world. You start at the bottom of
  a building in your headquarters city, own more floors as you grow, and move between them
  to get the feel of running a company.
- **Written, with no code yet:**
  - CITIZENS.md section 3a;
  - ROADMAP Phase 9b (9 tasks);
  - a courtroom and prison-cell view task in Phase 14.
- The roadmap now has 67 open items: 63 build tasks and 4 checkpoints.

## 2026-12-07: Session 56, time and pacing added to the Citizens plan

- **The player's brief:**
  - hyper-realistic durations, with both clocks shown (real time, and game time compared
    with real-world records);
  - about an hour of check-ins a day;
  - vacation autopilot for up to 7 days;
  - no limit on daily play, and never just waiting on timers.
- **Written, with no code yet:**
  - CITIZENS.md section 0;
  - six new tasks at the start of Phase 8;
  - the roadmap now has 73 open items: 69 tasks and 4 checkpoints.

## 2026-12-07: Session 57, v0.58 graphic overhaul

- The Citizens plan is tabled at the player's request.
- **New look** in the style of classic WWII browser strategy games (see DESIGN.md "Visual
  style"):
  - a painted terrain-under-colour map;
  - inked borders;
  - a textured ocean;
  - atlas-style labels;
  - building-cluster cities and star capitals;
  - illustrated unit tokens (NATO symbols are still an option in the menu);
  - gunmetal-and-brass panels;
  - a resource icon bar.
- **Tests:** 14 UI tests now match headings case-independently. All suites pass.

## 2026-12-07: Session 57, v0.59 handbook, tour, slow speeds, real-world news

- **Handbook:** a searchable in-game rulebook of 15 chapters, with tables taken from live data.
- **Guided tour:** 15 steps, with spotlights and steps that wait for clicks.
- **Slow speeds:** Real (1 game day = 1 real day) and ¼x. Time away is replayed at the
  slower speed. The calendar can be matched to today.
- **Real-world news:** a vocabulary of checked effects, decisions on anything touching your
  own nation, Claude conversion of pasted headlines, and a daily wire read from
  `feed/realworld`.
- **Tests:**
  - sim: effects that fit apply and ones that don't are skipped; no report applies twice;
    effects on the player wait for a decision; opting out works; economic and price shocks
    work; a feed applies only unseen items; nonsense effects are refused;
  - UI: `tests/ui/tour.py`.

## 2026-12-07: Session 58, v0.60 realistic forces, knock-on news, deleting worlds, renamed War

- **Realistic forces:**
  - map tokens show troops, aircraft and ships;
  - starting forces follow real orders of battle for about 80 militaries;
  - forces deploy by threat (border garrisons, a capital reserve, dispersed air bases and
    ports), with a weekly computer rebalance.
- **Real-world news:** knock-on effects through allies, trade partners, neighbours, and oil
  exporters versus importers.
- **Deleting worlds:** from the start screen (with a second click to confirm) and from
  Saved worlds, including the open world.
- **Renamed** to War.
- **Tests:**
  - sim tests now clear realistic garrisons out of staged scenarios;
  - new checks for force sizes, border garrisons, token labels, redeployment, and
    sanction and war ripples;
  - `slots.py` covers deletion.

## 2026-12-07: Session 59, v0.61 War as its own website

- **Website:** War can run on Cloudflare Pages with the steps in DEPLOY.md.
  - `functions/api/[[path]].js` handles accounts (salted PBKDF2, 60-day HttpOnly
    sessions), cloud saves in D1 (each player can reach only their own), a Claude proxy that
    keeps the Anthropic key on the server (with a per-player daily cap), and an admin-only
    news feed.
  - `game/js/web.js` gives the game the same `user`, `db` and `sample` capabilities as the
    artifact, so the game code is unchanged. It does nothing in the artifact or on GitHub Pages.
  - Sign-in box and account button (compact while playing).
- **Map data committed:** `world.json` and `relief.jpg` are now in git, so the site serves
  them straight from the repo.
- **Tools:** `tools/push_feed.mjs` sends real-world news to a site.
- **Tests:**
  - `tests/web/site.py` runs against `wrangler pages dev` with a mock Claude: sign up,
    save, Claude through the server, wrong password refused, sign in from a fresh browser
    and continue the world from the cloud, sign out;
  - API checks (by curl): other players' saves and feed writes are refused, the daily
    limit holds, and cross-site writes are refused.

## 2026-12-08: Session 60, Gemini as the website's AI

- The website's AI proxy now speaks to Google Gemini when `GEMINI_API_KEY` is set (free tier,
  default model `gemini-3.1-flash-lite`, JSON response mode), and to Claude otherwise.
- A full upstream quota (HTTP 429) is treated like the daily limit: the game falls back to its
  built-in AI.
- DEPLOY.md: Gemini first, and an all-free setup with the Cloudflare and Gemini free limits.
- Tests: the mock answers both APIs; `tests/web/site.py` passes with Gemini, and Claude
  still answers through the same route.

- The server now creates its database tables on first use, so setting up the site needs no
  SQL step. Tested against a brand-new empty database.

## 2026-12-08: Session 61, v0.62 Call of War-style controls and unit panel

- **Selection, as in Call of War:** left-click selects and left-drag pans (armies are no
  longer dragged with the mouse); hold the right button and draw round armies to lasso them
  (Shift + left drag and the Lasso button do the same; a nearly straight drag reads as a box);
  Shift-click adds or removes an army; right-click orders. Touch keeps marker dragging.
- **Attack:** route previews are green to move and red to attack (enemy ground or enemy forces),
  with "Move · time" / "Attack · time" tags and a crosshair cursor over targets. An Attack order
  mode only accepts enemy targets.
- **Unit panel:** docks bottom-left with an order bar (Move, Attack, Split, Merge, Stop,
  Province; Rebase for air). Groups get Move, Attack, Merge, Stop. Unit descriptions moved to
  tooltips, and the long help text went into the Handbook and tour.
- **Tests:** new `tests/ui/cow_controls.py` (select, pan, lasso, Shift-click, attack preview,
  Attack mode); `move_preview.py` now selects and right-clicks; `mobile.py` closes the province
  sheet that its double tap opened before tapping an army (it had been covering it).

## 2026-12-08: Session 62, v0.63 fog of war, routes, clearer tokens, research categories; Statecraft roadmap

- **Fog of war** (spy.js "Fog of war"): live sight only in and next to your ground and forces
  (drones two provinces out, air-mission target areas), through allies, and where your spy
  network is 40+. Recon Satellites photograph foreign forces once a game day (the Military
  Space Constellation every 6 hours); networks of 20+ report daily. Reports become faded
  "last seen" markers with their age, forgotten after three days or when your own eyes see the
  place empty. Battles show only where you can see or fight. Province panels list only forces
  you can see. Intel reports are kept off the save (the next pass after loading refills them).
- **Routes between provinces** once zoomed in, as in Call of War: pale roads where vehicles
  pass, red dotted tracks where only foot troops can, nodes at province centres.
- **Tokens:** plate shape by domain (square land, pointed-nose air, rounded-hull sea), larger
  silhouettes clipped to the plate, a star for special forces.
- **Research by category,** as in Call of War: ten tabs (Infantry, Armor, Artillery & Air
  Defense, Air, Naval, Engineering, Secret Weapons, Intelligence & Cyber, Economy, Society),
  tier columns, cards, a dot on tabs with something affordable; a wider drawer. Full tree
  and List views remain.
- **Handbook** updated for all of it.
- **Statecraft roadmap** (ROADMAP_STATECRAFT.md, Phases 16–25): government and agency
  loyalty, crime and cartels, immigration, laws, society and religion, media and propaganda,
  untrustworthy intelligence and false flags, regime change without annexation, terrorism,
  deeper economy, plus further ideas.
- **Tests:** sim fog checks (hidden, satellite marker, no early re-photo, expiry); the cyber
  expiry check now ignores new AI attacks; new `tests/ui/research_cats.py`; `tech_tree.py`
  opens the full tree.

## 2026-12-08: Session 63, v0.64 geographic map, deselect after orders, Statecraft Phase 16 (government)

- **Geographic map mode** (the new default, as in Call of War): provinces painted by land cover
  in a muted atlas palette, with a faint blue cast on your land and red on enemy land. Nations
  show through bold borders edged inside in the nation's colour (yours blue, enemies red).
  Political mode is still there.
- **Orders clear the selection**, as in Call of War. Shift-orders keep it for more waypoints.
- **Phase 16, government, cabinet and loyalty** (government.js; DESIGN.md "Government"):
  - regimes (democracy, hybrid, autocracy, theocracy, junta);
  - eight power blocs with regime-dependent influence;
  - legitimacy and public approval;
  - coup risk from the guns and rogue officers;
  - a seven-minister named cabinet with competence, loyalty and outlook (resignations over
    war or peace, leaks);
  - four security agencies with loyalty, competence and rogue cells (funding, purges,
    oversight);
  - placating blocs, opening up or tightening the system, and standing orders;
  - the daily brief, with confidence levels and sources.
  - New tabs: Daily brief and Government. A Handbook chapter.
- **Tests:**
  - sim: regimes, cabinet, legitimacy, coup risk, purge, appointment, a dove's resignation,
    opening up, the brief, and labour following welfare;
  - the oil-war test now checks the war premium (prices also move with supply and demand);
  - UI: new `tests/ui/government.py`; selection-clearing in `counters_groups`,
    `hover_waypoints` and `cow_controls`.

## 2026-12-08: Session 64, v0.65 Call of War-plain map, Statecraft Phase 17 (crime, drugs and cartels)

- **Geographic map without national colours:** terrain only, as in Call of War. Nations show
  by bold inked borders and names; armies by their tokens.
- **Phase 17** (crime.js; DESIGN.md "Crime and drugs"):
  - organised crime strength per nation, concentrated in border, coastal and big provinces;
  - 12 real drug corridors from producers through transit states to about 40 markets, with
    seizures along the way, price-driven resilience and displacement between routes;
  - trafficking revenue feeding cartels;
  - overdose deaths (US about 55–75k a year), homicides (Mexico about 25, Honduras about 30,
    US about 6) and corruption;
  - US guns flowing south;
  - prisons and their cost;
  - stability and bloc effects.
  - Player levers: police, border, treatment, anti-money-laundering, drug law, gun law, joint
    operations, extradition, terrorist designation, and lab strikes with or without consent
    (a sovereignty crisis).
  - The computer responds too, including hawkish designations and strikes.
  - A new Crime and drugs tab, a Crime map mode with animated routes, daily-brief items, and a
    Handbook chapter.
- **Tests:** sim (starting violence, overdose range, Mexico's take, seizures, treatment, guns
  south, consent, a strike without consent, stability); UI `tests/ui/crime.py`.

## 2026-12-08: Session 65, v0.66 Statecraft Phase 18 (borders and immigration)

- **migration.js** (DESIGN.md "Migration"):
  - push factors (poverty, war, instability, cartel violence, repression, collapse), with size
    damping and exit bans;
  - 14 real corridors with transit countries;
  - destination policy (open, managed, closed), asylum rules, amnesty and deportation drives;
  - border security shared with drugs; irregular crossings;
  - integration, the society's mood with per-country tolerance, growth, research and costs;
  - real diasporas and remittances; brain drain;
  - transit deals, refugee resettlement, weaponised border opening; AI responses.
  - Replaces the old simple economic migration. Asylum rules now scale refugee intake.
- **UI:** a Borders and migration tab, a Migration map mode with animated flows, brief items, and a
  Handbook chapter. Flows are computed at game start.
- **Calibration** (26 weeks):
  - US arrivals about 1 million a year;
  - Mexico emigration about 190k, Mexico remittances about $42B, India about $69B;
  - EU destinations 200–550k each.
- **Tests:**
  - sim: remittances, push, closing borders, a transit deal, mood, weaponised borders, asylum;
  - several existing checks made robust to RNG-sequence changes (coups changing leaders,
    regimes, a lucky interception);
  - UI `tests/ui/borders.py`.

## 2026-12-08: Session 66, v0.67 citizenship law and wider removal programmes (Phase 18 addition)

- **Citizenship by birth:** everyone born here, children of legal residents, or by descent only,
  starting from each country's real law.
  - Stricter laws keep the second generation foreign (counted), slow integration and reduce pull.
  - Where birthright citizenship is constitutional (US, Canada, Mexico, Brazil, Argentina), a
    democracy's change goes to the courts for about six months and may be struck down.
  - Abroad it barely registers; at home it reshuffles the blocs.
- **Foreign-born stocks** (citizens, residents, undocumented), from real numbers.
- **Removal programmes beyond the undocumented:**
  - removing non-citizen residents;
  - stripping and expelling foreign-born citizens (usually blocked by the courts in a
    democracy, allowed under less democratic regimes);
  - both have economic, research, bloc and diplomatic costs.
- **UI:** Borders tab rows for the law, pending court cases and the stocks. Handbook and
  DESIGN.md updated.
- **Tests:** sim (starting laws, the constitutional court path, the second generation, an
  immediate change elsewhere, removing residents, the courts blocking citizen-stripping, an
  autocracy proceeding); UI borders test.

## 2026-12-08: Session 67, v0.68 heavier fog of war, white tokens with black emblems

- **Heavier fog:** only forces in sight right now are drawn on the map. Satellite and agent
  reports no longer leave markers. They feed an estimate in the country's panel (Diplomacy, or
  the new "Intelligence on …'s forces" button on any of its provinces):
  - troops, aircraft and warships, ±12% from satellites or ±30% from agents, with a steady
    misreading that changes weekly;
  - the source and age of the report;
  - the largest concentrations, in words only.
  - The strength comparison is rounded unless your network there is 40+ or you are allied.
- **Tokens:** a white plate and a black emblem for everyone; the rim colour says whose it is
  (blue yours, green allies, red enemies, grey others).
- **Handbook** updated.

## 2026-12-08: Session 68, v0.69 Statecraft Phases 19-21 (laws, society and religion, media)

- **Laws and society tab** (`society.js`):
  - a law book in four categories (economy, rights, social and family, security), each law scored against the society's values;
  - democracies vote (21 days), hybrids vote (7 days), autocrats decree; courts strike down rights-curbing laws unless packed;
  - six value axes per country seeded from real differences, drifting yearly;
  - religion: state, neutral or secular, and funding;
  - social movements answered by granting, co-opting or suppressing;
  - emergency powers with a growing legitimacy cost.
- **Media tab** (`media.js`): press licensing, platforms, state media, two themes at a time, a named enemy, 60-day campaigns, war support per war (feeds war weariness in democracies), foreign broadcasting, covert influence and election meddling with exposure, a counter-disinformation agency.
- **Wiring:** stability gains a "Laws and society" part; protests damped by protest law and emergency powers; foreign meddling shifts elections (player and AI); the daily brief reports votes, rulings and exposures.
- **Tests:** a society/media sim block (votes pass and fail, courts and packing, themes, war support, meddling and exposure); UI tests `laws.py` and `media.py`.

## 2026-12-08: Session 69, v0.70 Statecraft Phases 22-25 (the roadmap is complete)

- **Incidents tab** (`incidents.js`): reports with confidence and a hidden truth (real, mistake, rogue faction, foreign false flag), inquiries that factions obstruct, leaks, history; acting on a lie hurts when it comes out; deliberate false flags with exposure risk; a justified war costs less abroad.
- **Interventions tab** (`intervene.js`): regime change into a client state under an occupation authority, purges, insurgency, reconstruction, elections, withdrawal; precision strikes and no-fly zones; bank cutoff and reserve seizure; proxies that can turn; failed states.
- **Security tab** (`terror.js`): invented armed groups with cells, sponsors and blowback; domestic extremism; watch lists, screening, raids, drone strikes; abuses and scandals; attacks as turning points that feed incidents.
- **Economy tab** (`living.js`): inflation, rates and central bank independence; unemployment, inequality, strikes; energy, food and housing prices and a cost-of-living index; health funding, lockdowns, closed borders, vaccination; corruption drives.
- **Wiring:** lasting approval modifier (`g.amod`); stability parts for terror and cost of living; income from isolation and living costs; pandemics respond to policy; five new real-world news effects.
- **Dock:** twenty tabs, compact on shorter screens.
- **Tests:** a Phases 22-25 sim block (the roadmap checkpoints) and `late_statecraft.py`.

## 2026-12-09: Session 70, v0.71 AI leaders (autonomous strategic reviews)

- `strategist.js`: every few game days, eight governments at a time are briefed on the world and the news and decide with the site's model (Gemini): assessment, goal, stances, posture and up to three actions from a catalogue that covers diplomacy, war and peace, espionage, covert influence, false flags, proxies, strikes, regime change, counter-terrorism, laws, media and the economy. Every action is validated by the game's own checks; refusals are fed back.
- The rule AI defers to a fresh plan: no random wars, fewer random spy operations, incident responses left to the review. Stances move opinions; postures drive recruitment; a focus orders the war effort.
- Budget: one request at a time, 20 s apart, every 3 game days, a daily budget (default 400) and a back-off when the provider's quota is used. The server's default `DAILY_LIMIT` rises to 1500 and the output cap to 8,000 tokens.
- Diplomacy tab: AI leaders panel (on/off, budget, status, run now, recent decisions); country panel: their intentions, gated by spy network or alliance.
- Tests: strategist sim block with a stand-in model; `ai_leaders.py`.

## 2026-12-09: Session 71, v0.72 Leaders who type back; the AI decides the big things

- `voice.js`: built-in replies that answer what the player wrote and give reasons; unprompted letters about the player's wars, sanctions, aid, attacks, peace and trade; signed by offices.
- The rule AI hands random wars to the next AI review when the AI is live; reviews see the player conversation and write messages.
- No Claude permission prompt in the Claude-hosted versions; the panel points to the website (Gemini) and offers Claude on request. "Claude" wording replaced by "the AI" on the website.
- Tests: writer, correspondence, hand-off; `ai_artifact.py`.

## 2026-12-09: Session 72, v0.73 Two docks, systems that feed each other, sign-in clarity

- Home affairs dock on the left, the world on the right; home panels open on the left. Mobile top bar no longer overlaps the date.
- Cross-system pass (DESIGN.md "How the systems feed each other").
- On the website when signed out, the AI leaders panel says to sign in (Gemini needs an account), instead of pointing to the website.
- Checked the live site from the player's Chrome: it loads; Gemini is available only after signing in.

## 2026-12-09: Session 73, v0.74 Cabinet reviews, the rulebook, computer countries that research

- Gemini now also runs home affairs: cabinet reviews alternate with foreign-policy reviews; one rulebook for competent government in every prompt.
- Found and fixed: computer countries never spent research points. They now research by priority, paced to one technology every 8–18 days.
- Tests: cabinet block; two older tests adjusted for countries that now research.

## 2026-12-09: Session 74, v0.75 The Frontier: war prompts, AGI to ASI, automation, the space race

- Call of War-style declare-war prompt on every way of ordering an attack on a country we are not at war with; Ctrl + right-click or the long-press menu to attack an ally.
- AI and Space research branches (28 technologies); `frontier.js` (automation, displacement, basic income and other policies, AGI/ASI and their risks); `cosmos.js` (six destinations, 46 sites, ships, colonies, space battles, landings, kinetic bombardment); AI and automation tab; Space tab with a system map.
- Computer countries research in rotation, race for space by real programme and economy size, and set AI policy; Gemini reviews can do both.
- ROADMAP_FRONTIER.md: F1–F7 done; F8–F13 next.

## 2026-12-09: Session 75, v0.76 The Frontier becomes a second base
- **A separate game beside Earth.** The planet button switches to the Frontier; Earth keeps running and can be played alone.
- **Surface maps** of the Moon, Mars, the asteroid belt, Europa and Titan, built around real features: 117 regions.
- **Surface economy and war:** materials, water ice, eight buildings, seven unit types, supply runs, life support, rules of engagement. Only crews (or assault frames after superintelligence) take ground.
- **Research-based design:** robots and drones for mass and the kill zone; people to hold ground; AI as orchestrator; humans keeping judgement over force (ROADMAP_FRONTIER.md, "Research").
- **Fixed:** garrisons of enemy regions now count as foes, so captures happen once the defenders fall.
- **Tests:** a surface-war block in `sim.test.mjs`; `tests/ui/frontier_mode.py`.

## 2026-12-09: Session 75 (cont.), v0.77 Command from the stars
- The Frontier opens on a living solar system; you command it from a flagship that travels between worlds in game time.
- Habitat rings and O'Neill cylinders; Near-Light Drive; visible colonies on the surface maps.
- Computer countries and Gemini reviews use flagships and stations.
- Earth's map views fold behind Show/Hide.
- Roadmap: other stars, faster than light, other universes (F14–F16).

## 2026-12-09: Session 75 (cont.), v0.78 The long road
- All the remaining Frontier phases: Earth and orbit (orbital drops, space solar power, the space elevator, orbital recon, anti-satellite fire on fleets), law in space (UN votes on three regimes, disputes, joint colonies, settlements in deals), life after superintelligence (AI rights, AI in government, augmentation, a four-day week, anti-machine protests), the outer system (Venus cloud cities, Ganymede, Callisto, Enceladus), AI arms control (a pause with inspections, sabotage, AI diplomats), other stars (probes, colony ships, light-speed orders), faster than light (jump gates, colonies that drift and break away) and other universes (brane arks).
- 14 new research topics; a Beyond view in the Frontier; new sections in the AI and Space tabs.

## 2026-12-09: Session 75 (cont.), v0.79 War among the stars, world maps, long plans and the war-room look
- F17: star fleets with sealed orders, colony defences, battles, landings, blockades, raiding branches, light-speed reports.
- F18: generated surface maps for star colonies and other universes, with their own physics.
- F19: long plans for computer countries (Gemini can write them), new actions and briefings, Frontier offers in diplomacy.
- New look: holographic war-room display; Earth-like provinces; colonies that visibly grow with buildings; medical centers; early-Earth style settlement.

## 2026-12-09: Session 75 (cont.), v0.80 Cities like Call of War, softer routes, planet maps that fit
- Cities are drawn as a sprawl of rooftops sized by population, with the name in letter-spaced capitals on a dark band; only real cities (100,000+ and capitals), smaller ones appearing as you zoom in.
- Routes between provinces are thin, pale and soft; province nodes are subtle.
- Planet maps no longer repeat at the edges: the whole surface fits on the war-room table in a glowing frame with latitude and longitude ticks; zoom and pan are kept to the map; province names no longer pile on top of each other.

## 2026-12-09: Session 75 (cont.), v0.81 Full audit
- **Fuzzing:** tools/fuzz.mjs now covers the Frontier and the long road (LATE=1 starts with every technology): 6 normal games of 400 days and 5 late games of 250–300 days on both editions, with invariants on sites, forces, fleets, flagships, stations, star colonies, universes and AI state, and a save reload check. No exceptions or broken invariants after the fixes below.
- **Click-everything test** (tests/ui/clickall.py): with every technology, every enabled button in every dock tab and every Frontier view is clicked (about 500 clicks, two nations): no page errors. Every UI test's full output was scanned for failures on both editions: none.
- **Fixed:** a breakaway colony retaken by force or reunited handed over every free region of its world; a flagship could be ordered to a generated world it cannot reach; an ark settled two worlds on arrival; zooming the solar-system or star map with the wheel jumped far in and lost the view; the guided tour could open over the Frontier; the Space tab drew the new worlds black and listed every region of each world (now settled ones and 8 free ones, the rest on the Frontier map).

## 2026-12-09: Session 75 (cont.), v0.82 Call of War controls and globes
- **Moving troops like Call of War:** click an army, its route and arrival time follow the mouse, click the map to send it (right-click and dragging still work; Shift adds waypoints; clicking the army again or Esc lets go; a Menu switch turns click-to-move off). Moving armies show a clear route with an arrowhead, red when attacking.
- **Route lines** back to the first style (pale dashes with a faint dark edge), lighter and with longer dashes.
- **Globes:** the Earth has a globe view (the 🌐 Globe button or G): turn it by dragging or with the arrow keys, zoom with the wheel, click to go down to the map at that spot. The flat map wraps east–west and the arrow keys pan it. Every planet of the Frontier is now a large holographic globe, turned the same way.
- **Fixed:** armies took a sea route for a hop to the next province (route choice now uses the real marching speed); a space-landing test depended on chance.

## 2026-12-09: Session 75 (cont.), v0.83 The globe is the map
- The Earth is now always a globe (WebGL): the arrow keys turn it, dragging moves your view across it, the wheel or a pinch zooms. Everything works on it: selecting and moving armies with the route following the mouse, clicking provinces, lassoing, cities, labels, battles, missions.
- How: the world is drawn once as a texture and the part in view again, sharp, as a detail texture (with the selection and hover); the globe is drawn by a shader on its own canvas under the map canvas, which carries the units, labels and routes through a globe-aware toScreen/toWorld. About 5 ms a frame.
- Planets work the same way: arrow keys turn, dragging moves the view.
- Without WebGL the flat map (which wraps east–west) is used.

## 2026-12-10: Session 75 (cont.), v0.84 Real time, faster wars, a flatter globe
- **Time is locked to the real clock.** The game date is today's real date and the hour is US Eastern time; a game hour is a real hour. The speed buttons and pause are gone (a LIVE badge sits by the date, which shows the real minute). New worlds start now; older saves are tied to the clock on load (today's date, scenario year kept) and missed hours are replayed as before. An early-warning alarm no longer pauses the game.
- **Armies are five times faster than real life** (`PACE` in data.js): marching, sailing and flying speeds, battle damage and the rate of taking ground, on Earth and on the Frontier surfaces. Economy, research, building and politics run at the real pace.
- **A flatter globe:** a point c degrees from the centre sits at r·sin(0.72c)/0.72, so the disc shows about 125° of the world around its centre and the land near the edge is less squashed (`FLAT` in globe.js, used by project, invert and the shader). Same for the planets.
- **The mouse turns the globe:** dragging grabs the place under the pointer and turns the globe under it (with a glide on release); the wheel zooms toward the pointer by turning, so the globe stays centred. Arrow keys still turn it. Clicks and selections are unchanged (a drag needs 5 px of movement). Planets work the same way.
- **Captured land is fully yours:** nation names are placed per connected piece of land, so conquests carry your name; the stripes in the old owner's colour are gone (except on the diplomatic map); the province panel says "Part of <you> · taken from <them>"; a fallen capital loses its star.
- Tests: sims adjusted for the faster pace (the crossing-operation test pins its bombers and holds Xinjiang; a battle is checked after one hour; the Atlantic crossing now takes 1.6–6 days). Test browsers may still fast-forward with `S.speed` (ignored outside automated browsers).

## 2026-12-10: Session 75 (cont.), v0.85 Security commander, faster days, munitions, creative mode
- **Game days every 5 real hours.** The simulation now runs 4.8 game hours per real hour (`RATE` in state.js), so income, research, building and diplomacy move 4.8 times faster than real life (5 times slower than the old 1x), while the calendar still shows the real Eastern date and time (`calMs`: game hour → real moment → ET wall clock; seasons and the monthly chronicle follow it). Armies keep exactly 5x the real pace (`PACE` = 25/24 on top of the rate). Saves made at another rate are re-anchored on load.
- **Security commander** (security.js, Military tab, on by default): handles threats with a deadline the player hasn't answered. Early-warning alarm (2 game hours ≈ 25 real min): holds fire and keeps forces on alert, overriding launch on warning, for one more game day, then stands down if no missiles came. **Ultimatums** (new): a far stronger, hostile neighbour demands money within one game day (5 real hours), or may declare war; the commander opens talks to buy a game day at a time (up to 4, a little goodwill each), then follows the standing order (pay if under 10% of the treasury, or refuse). Prompts show the real time left; the Diplomacy inbox and Military list open threats.
- **Munitions** (new resource, top bar): a national stock used up in battle (artillery twice as fast); the arms industry refills it to a reserve (8 per formation) from steel and money, and at war, short of steel, buys abroad at six times the price. Out of munitions, armies fire at half strength. **Fuel:** vehicles, aircraft and ships burn oil while moving.
- Fixed: the energy shortage never cut income (the line that applied it had been swallowed by a comment).
- **Creative mode** (new game → Mode): the player's stocks never run out; building and training are instant (Menu toggle); achievements off.
- Tests: sim checks for the commander (4 postponements then the standing order; alarm held without a launch; paying ends an ultimatum) and creative mode; new UI test security_creative.
- v0.85.1: **Flat map option** (Menu → Map, remembered in the browser): the flat map centred on your own country, zoomed out to a little over one world across so what lies past each edge also shows on the other side (as China, the Americas are visible). Switching back brings the globe. New UI test flat_map.

## 2026-12-10: Session 75 (cont.), v0.86 Play modes for a sit-down session
- **New world screen:** Pace (Live / Session), Balance (Realistic / Fair), Challenge (none or one of six).
- **Session pace** (`SESSION_RATE` = 288 game hours per real hour: a game day every 5 real minutes): the world pauses when you leave (re-anchored on return, no catch-up) and keeps its own calendar from the real date and time it began (`S.cal0`). Badge SESSION by the date.
- **Fair balance** (balance.js): economy, stocks and forces pulled toward the median of the 40 largest economies on a log scale (A = 0.7). `n.fair` multiplies daily output; armies are topped up or trimmed at the start. Ireland x1.6, USA x0.1.
- **Challenges** (challenges.js): Hold the Strait (TWN), The 38th Parallel (KOR), Baltic Shield (LTU), Unify the Balkans (SRB), Liberate Kuwait (USA), Celtic Tiger (IRL); progress in Operations; win/lose notice.
- **Operations tab** (missions.js): missions (take, hold, build, raise, research, ties; 3 active; rewards in days of income, research, general experience) and covert missions in three phases (steal tech, sabotage, unrest).
- **Decision cards** (cards.js): 18 kinds, every 4 real minutes in a session (2.5 hours live), floating card on the map; unanswered → the cautious default.
- **Battle command and generals** (command.js): battle panel with 3 orders per battle (barrage +50% fire, reserves −25% damage taken, air support +30%, fighting retreat); every player army has a named general (Brigadier → Field Marshal, +5% fire per rank); wins and losses counted.
- **Presentation:** cities grow with their economy and building (cranes while building), war fronts glow and march, news band of headlines, war-room ambience (generated music, Menu), the time away told as a story, session recap with a goal for next time.
- Tests: sim checks for all of the above; new UI test play_modes.
- v0.86.1: **Session clock on real ET:** a session world still runs fast (a game day every 5 real minutes, paused while away) but the clock shows real Eastern date and time, like Live. **Unit infographics:** recruit buttons show five small bars (damage vs infantry, armor, air, ships; toughness); Military → Unit guide compares every unit with bars (with your technology; Show all units dims the ones not researched); an army's panel shows its Firepower by target and its toughness. New UI test unit_guide.
- v0.87: **Call of War–style building.** Province panel leads with Under way (construction and production now run side by side: one building and one unit at a time, each line in order), with real time left, Rush and Cancel (full refund before work starts, half after); Construction cards per building (icon, level, pips, effect, cost chips with icons, real build time). Buildings appear on the map as icons above each province's units when zoomed in, with a progress ring while building. **Works** (roads, bridges, railways, tunnels) no longer need Engineers (they speed work up to 2.5x), are much faster (road 6, bridge 2, rail 8, tunnel 20 game days), pause during fighting, and are shown as cards per neighbour. **Home page** (Menu → Home): dotted turning globe under a starfield, real ET clock, drifting headlines, your worlds (continue, delete, new); session worlds pause while it's open. New UI test cow_build.
- v0.88: **Painted art, Call of War style** (art.js, no files): every building in three levels (factory with smoking chimneys, hospital, bunkers, lab with dish, airfield, harbour with cranes, silo, wind and solar; road, tunnel, bridge, railway) and a portrait for every unit. Used on construction cards, the Under way list, works cards, recruit buttons, the unit guide and army rosters, and on the map: each province's buildings stand above its unit stack when zoomed in (yours from mid zoom, others' closer in), with level badges and a progress bar while building. **Province panel:** quick-jump tabs (Under way, Build, Recruit, Roads & bridges, Province), what the province makes each game day with resource icons, morale bar. **Unit guide** cards show cost and real build time. **Map:** shell bursts around battles; the real time left on each of your armies' routes at its destination.
- v0.89 (in progress): Call of War look. Campaign map palette (parchment land, muted forests, grey-blue sea, inked province lines); city rings with yield and size chips; armies drawn as figures (soldiers, tanks, planes, ships) on a side-coloured disc with a cream strength badge, unit emblem and health bar (Menu → Unit markers: Figures / Plates / NATO); unit emblems from game-icons.net (CC BY 3.0); city sprites composed from Kenney isometric building tiles (CC0); shaded unit art.


## 2026-12-12: Campaign-map visual polish
- Continued the v0.89 Call of War-inspired map pass. City rings now communicate territorial ownership at a glance: each city uses its province owner's colour, while active capitals use the campaign-map brass accent. The ring keeps a subtle cream inner edge so it remains legible over the relief and city art.
- Existing figures/plates/NATO unit-marker options, unit-type art, city sprites, resource/size chips, parchment terrain palette, and inked borders were retained.
- Validation: source change reviewed, but simulation/UI tests and browser screenshots could not be run in this environment because the GitHub host could not be reached from the local test container. Artifact publishing is pending because no artifact publisher is available in this session.

## 2026-12-12: v0.90 campaign presentation pass
- Updated the global visual language in `game/index.html`: dark olive command-room chrome, brass dividers and highlights, deeper ocean backdrop, dimensional buttons, stronger panel hierarchy, and coordinated home screen, unit bar, tabs, and mobile styling.
- Polished city ownership rings in `game/js/map.js`: layered outlines, improved contrast and shadow, and a dashed brass outer halo for capitals.
- Polished troop figures in `game/js/map.js`: stronger shadowed unit bases, double-rim faction discs, clearer selected-state gold, and framed strength/identity plates.
- Preserved the existing illustrated infantry, armor, artillery, aircraft and naval silhouettes, city sprites, map relief, ownership colours, fog of war, and gameplay interactions.
- Validation: source files and insertion points were reviewed, but browser visual regression, gameplay tests, and live Cloudflare deployment were not available to verify in this session.


## 2026-12-12: v0.91 campaign-map realism pass

- Strengthened city markers toward the supplied reference: a heavier dark perimeter, larger territory halo, faction-colour ring, inset cream highlight, and clearer brass capital halo.
- Enlarged the illustrated battlefield miniatures and refined their ground bases and cast shadows so troops and vehicles read more like physical pieces on the terrain.
- Preserved existing unit artwork, city sprites, selection, ownership, health and strength indicators, fog of war, movement and combat mechanics.
- Used the user-provided Call of War screenshot as visual direction; no proprietary screenshot assets were copied.
- Browser visual regression and live Cloudflare deployment have not been verified.


## 2026-12-12: Map art refinement

- Reworked city perimeters to use a single fine ownership outline with a restrained translucent wash; removed the heavy stacked black/cream rings and oversized faction-colour fill that made cities read like target markers.
- Reworked illustrated army markers to sit directly on the terrain with a small ground shadow. Removed the large faction-coloured oval bases and simplified the strength label to a compact dark field tag with a narrow owner-colour tab.
- Kept the existing city artwork, illustrated unit artwork, ownership data, selection, health/supply indicators, fog of war, and movement behaviour. No external art pack was added; the existing in-repository artwork remains in use.
- Scope intentionally limited to map city/unit rendering; the wider interface styling was not changed in this pass.
- Browser screenshot/regression testing and live Cloudflare deployment were not verified.

## 2026-12-15: v0.90 unit roster from the owner's reference sheet
- The owner's unit sheet (made with Astra) is cut into 46 named unit sprites plus 23 spares: transparent PNGs in `game/assets/units/<category>/` (ground 10, infantry 9, air 8, naval 7, artillery 6, special 6, extra 23).
- `game/data/units.json`: id, name, category, image, size, ground anchor, movement, domain, role, the game unit type it belongs to and its map formation; `gameTypes` maps each existing unit type to its design (infantry → standard infantry, armor → main battle tank, mech → IFV, artillery → self-propelled artillery, airdef → SAM launcher, fighter → fighter jet, bomber → bomber, heli → transport helicopter, navy → destroyer, carrier, sub, drone/swarm → drone, loiter → cruise missile, militia → advancing rifleman, sof → recon soldier, engineer → engineer).
- art.js loads the roster (`unitSprite`, `rosterUnits`); panels show the sprites uncropped; the map draws them without stretching, feet on the disc, infantry as a group of three. The earlier 3D unit renders are gone except the bridging, crane and ropeway rigs, which the sheet doesn't cover.
- Placeholders (need their own pictures): anti-aircraft infantry (reuses the anti-tank soldier), mortar (reuses the field gun), amphibious assault ship (reuses a warship). Not on the sheet: bridging unit, crane rig, ropeway rig, drone swarm.
- New UI test roster.py.

## Territorial control branch playtest

- Ground forces now capture weighted sites and consolidate control before the existing ownership, liberation and elimination rules run. Infrastructure changes supply, defensive bonuses, rail income and local output. Diplomacy clears obsolete fronts. Older saves initialize site records on load, including partial capture credit.
- Selection opens inspection. Move and Attack preview routes, Hold stops orders, and Cancel or Escape exits targeting. Site controls allow automatic or prioritized capture. Reports show military control, political ownership, site weights and the occupation meter.
- Added an original terrain atlas and 144 district sprites, including 19 regional sets. Districts use the original province geography regardless of the occupying faction. All existing vehicle files remain unchanged. The map uses geographic samples for secondary objectives, so exact locations and architectural details need local review.
- Browser checks exposed a duplicate route-preview handler, idle panel refreshes replacing controls, a dispatch blocking drawer actions, and two Security views with the same method name. All four issues were corrected. The headless campaign fixture now isolates lingering fallout from earlier scenarios when checking output per unit of GDP and tests fallout separately.
- [Checklist, playtest instructions, limitations, regional gallery and screenshots](docs/territory/README.md). The changes are for review on the branch. No merge to main.
- Validation passed for the USA 60-day and Haiti 30-day simulation runs, terrain, regional assets, occupation and local D1 save/reload with a mock provider. Both control and statecraft failures passed their focused reruns. The button audit exceeded the original timeout and passed separately with 247 USA and 223 Nigeria actions. The browser runner was edited during its first run and exited with a shell error after the last original test. The saved runner passed syntax and targeted execution. The entire runner has not been repeated in a single final pass.
- Globe gestures now reuse terrain detail and limit terrain resolution while preserving high-density counters. At 1440 × 900 with a 2× device scale the final software Chromium benchmark measured 50 ms median and 1,016.6 ms p95 across 362 frames. Stalls remain. Concurrent test load varied, so these timings do not establish a hardware speedup.

## 2026-12-17 · Command and city campaign · PR #10
- Worked from the reverted main and the gameplay/watchfloor checklist. Reused the campaign map for radar and the province camera for lots. No changes to vehicle art, map data or clock.
- Added linked recruitment and support, foreign garrison orders, strategic facility capacity and national interceptor reserves. Version 4 reads prior saves. Existing armies and paid orders keep their composition.
- Verified USA 60 days, Haiti 30 days, targeted Chromium paths, and local Pages/D1 sign-in and save reload with a mock provider. The AI probe test now uses a fixed decision draw after a probabilistic failure on Haiti.
- See ROADMAP_COMMAND.md for playtest paths and limits. The website is the release target. Separate artifact publish pending.

## 2026-12-26 · AT-25/28 district services and observation
- Implemented district-based legal service suspension/reversal, command disruption, forward-depot eligibility and strongest-only fortification protection. Existing hospital, renewable power and secure-runway rules remain in use.
- Battle observation now has coverage-gated schematic low-light and thermal views, saved damage/control event labels, camera-follow and reduced-motion handling. Observation cannot advance time or expose extra contacts.
- Verified code commit `993fffd7c9342681dac1a24b953cd783868ddb6a`: [Node and syntax](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52052798987) and [desktop](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52052799100) passed. The first desktop run failed on the sensor fixture; rerun with explicit no-sensor/live-sensor setup passed. USA 60-day simulation passed locally; Haiti's two pre-existing morale/output failures are not yet resolved. Both new focused regressions passed.
- Attacking: 32/40 verified. AT-29/30 next. 27 City Fronts boxes and three Frontier Next items are still open (some city boxes include overlapping or physical-device verification); Citizens untouched. Review PR #14 only; no main merge or publication.

- Follow-up: reproduced the original two Haiti failures at the exact pre-AT-25/28 snapshot (`9c1c710` local copy of remote `5303316`); Haiti’s prior conquest/relocation invalidated the old assumption of an owned core capital. Corrected only the test fixture: an independent intact country, equal starting morale, real daily morale updates and the same output comparisons, with a separate explicit fallout check. The long-running stress scenario is still executed for the original duration. Local `node tests/sim.test.mjs 60 USA` and `node tests/sim.test.mjs 30 HTI` both now print ALL OK. Added the explicit Haiti run to the cloud verify workflow. No production changes in this follow-up.
- The Haiti fixture correction passed [cloud verification](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52053182873) and [desktop verification](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52053182874) at `7374a22`.

## 2026-12-26 · AT-29 battle replay and reports
- Recorded real operation control changes and manual city orders on the campaign clock; reports summarize tactical hours, manual orders, paused autonomous assignments, observed damage, displacement, evacuation and patients. Existing saves retain their prior records.
- Same-seed regression completed an automatic assault in 66 hours and an intervention assault in 83 hours, with eight tactical hours under manual authority and a distinct saved report. These are scenario outcomes, not guaranteed assault durations. The test saves/reloads at first contact and verifies actual occupation rather than fabricating an outcome.
- Recovery regression confirms damage, wounded, evacuation and interrupted services persist through occupation and reload. Browser assay checks saved action and authority records.
- Code commit `f5bba1428db9f083e32eb90e299d244e4304b4f0` passed [full simulation and syntax verification](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52053472807), including USA 60 days and Haiti 30 days, and [desktop verification](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52053472845). Focused replay, recovery, operations, attacking, raid, support and commanders tests passed locally.
- Attacking now 33/40. Remaining AT-30–36. City Fronts and Frontier still have open checklist work; Citizens untouched. Draft PR #14 only. No main merge or live publication.
