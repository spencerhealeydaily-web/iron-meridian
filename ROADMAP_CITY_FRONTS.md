# Iron Meridian · One province, one target, a city inside

## Resume here
Start with the first unchecked item. Read ROADMAP_COMMAND.md for the features shipped in PR #10. This follow-up replaces the wall display, close strategic zoom and local objective flow. Check current main, working changes, branches and open PRs before editing. Base at planning time was 06ac40b. Preserve the ordinary map's vehicle art, existing campaigns, orders and simulation clock. Check a box only after testing the player path. Record evidence and outstanding problems below.

## Reconciliation with the later fixed-aerial design (2026-12-26)
The checked **Fixed aerial cities and combined operations** section below is the current design authority. Earlier requirements to animate decorative traffic, replace roofs by construction stage and draw separate vehicles/buildings in the tactical city were superseded by stable original aerial artwork and transparent roof controls. Do not restore those obsolete visuals merely to satisfy an old checkbox. The new review re-ran `aerial.test.mjs`, `cityfronts.test.mjs`, and `districts.test.mjs`: all 29 scene types/reflections, all 2,788 land provinces, navigable objectives, stable roof geometry, and six-/ten-hour control rules passed. The original 3.1 is closed as superseded and 3.4 as already implemented. Other requirements retain precise open work below; this is not a new visual rollout or physical-phone verification.

## What the player should experience
Select Texas on a clean campaign map. Austin, Dallas and Houston are labels. Texas has one command marker. Order a force to it, then keep playing elsewhere or follow its approach. On arrival, open **Inside Province** to see the same city the defender has spent time building. The rail depot, hospital and fortified center all matter. Send one formation down the center and another around the flank. A contested junction can cut off the first group. The ownership banner explains exactly what still needs to be held. When the battle ends, the victor inherits the city, including its damage.

**Design proposal** — Each province owns one persistent city scene representing its settlements and infrastructure. A place name can lead to a distinctive neighborhood within that scene. A province with several famous cities still has one strategic target, one economy and one ownership decision. Friendly cities can be opened at any time. Enemy interiors respect intelligence limits. The numbers below are initial playtest values.

## Release 1 · Two maps with different jobs
- [x] **1.1 Flat wall display.** Use the earlier claude/release-1 wallmap.js as a visual reference. Open directly into a flat 1980s command display with a near-black navy background, fine cyan coastlines, dim grid, green phosphor traces and restrained amber alerts. Keep it flat at every zoom. Avoid a globe flash on entry. Respect reduced motion.
- [x] **1.2 Square counters.** Render one small outlined square per visible force or cluster. Use color plus outline patterns for allegiance, a second outline for selection and a compact count for stacks. No troop pictures, vehicle sprites, silhouettes or building artwork on the wall. Put composition in a text readout on selection. Give small squares generous touch targets and a stack picker.
- [x] **1.3 Keep real orders.** Reuse campaign selection, movement, attack confirmation, waypoints, Hold, patrol and drone orders. Animate committed friendly paths until arrival or cancellation. Enforce visibility before drawing, picking or listing contacts. Restore the prior camera, projection and selection when leaving. Keep the regular map's art and globe preference intact.
- [x] **1.4 Quiet strategic zoom.** On the ordinary map emphasize borders, national colors, readable front lines and army strength. Closer zoom adds settlement names, fine rivers, faint roads and subtle terrain. Suppress buildings, lots, local control shapes, building hit areas and labels at every campaign zoom. Keep labels collision-free on phones.
- [x] **1.5 Explicit entry.** Selecting a province shows its name, owner, battle status and Inside Province action. Scrolling and pinching never enter the city. Preserve Operations search, selected province and camera on Back, Escape and touch return. Keep alerts and orders reachable with a drawer open.
- [x] **Check** — Compare identical saves on wall, flat and globe views. Inspect Texas at minimum and maximum zoom. Verify square-only contacts, no invisible building clicks, unchanged vehicle art outside the wall, and a complete round trip on desktop and phone. Verified by PR #24 (wall, flat, globe, Texas zoom, anchor hitboxes, unchanged vehicle art and same-seed automatic outcomes); desktop Chromium and touch emulation, not physical hardware.

## Release 2 · One strategic objective and a playable Texas prototype
- [x] **2.1 Separate the scales.** Inventory map picks, order previews, AI targets, dispatches and saved site references. Give every land province one stable strategic anchor inside its boundary on reachable ground. Handle islands, enclaves, narrow borders, ports and tiny provinces. Use labels for additional towns. Keep sea zones separate.
- [x] **2.2 One destination.** Clicking the marker, open province ground or a settlement routes the same strategic order. Preview time, passage and war consequences. Preserve entry direction for the local approach. Remove all paths that let a strategic click target an individual building or bypass consent.
- [x] **2.3 Arrival.** Friendly arrivals join the garrison. Hostile arrivals create or join a single local front. Notify the player with Enter battle and Follow automatically. Keep the campaign running without forcing a camera change. Repeated arrivals add reinforcements to that front. Arrival alone never transfers ownership.
- [x] **2.4 Build one complete example first.** Texas gets a civic center, freight interchange, hospital, industrial quarter, two approaches, defensive positions and connected roads. Let the owner upgrade a real facility and the attacker contest it. Complete a battle, reload and return to the map before expanding the art library.
- [x] **Check** — Send two armies from different directions. Expect one marker, two entry positions, one battle and one ownership event. Cancel one march before arrival. Repeat without opening the city and compare results under the same orders. Verified by PR #24: separate origin columns converge on the single strategic gate required by the later fixed-aerial rule (not two gate markers), one front/battle/transfer, cancellation and same-seed off-screen parity.

## Release 3 · A city the player can build and recognize
- [x] **3.1 Art direction (superseded by fixed aerial surveys).** Use the supplied image for the elevated three-quarter camera, layered streets, landscaped blocks, roof silhouettes and visual hierarchy. Create an original modern city with a civic focal point, bridges, plazas, trees, service alleys, construction cranes and moving traffic. Keep roofs legible and interactive when they overlap. Give every playable structure its own footprint and selectable area. Later design intentionally replaces overlapping sprites, cranes and animated traffic with original aerial images and selectable surveyed roofs.
- [x] **3.2 Permanent layout.** Generate districts once from stable province and settlement IDs, terrain, waterways, coast, population and existing levels. Hand-author signature locations. Preserve streets and building IDs across upgrades, reloads and occupation. Keep presentation randomness separate from campaign randomness.
- [x] **3.3 Distinct cities.** Philadelphia gets brick rowhouses, a formal street grid, civic clock tower and river freight yards. Boston gets an irregular harbor, narrow streets, brownstones, a green common and waterfront research campus. Texas gets broad arterials, a shaded civic square and rail yards. Give each different road connections and local choices as well as different architecture. The three layouts are representative game districts. Further real-world street surveys remain in the device follow-ups.
- [x] **3.4 World coverage (regional surveys).** Build regional kits for dense ports, inland capitals, mountain towns, islands, dry regions and rural provinces. Vary street plans, materials, rooflines, skyline, water and vegetation. Size small settlements appropriately. Validate every province has a reachable center and useful build space. An occupier changes flags, never the local architectural identity. Verified coverage and stable geometry for all 2,788 provinces; more individual surveys remain a separate task.
- [x] **3.5 Premade and upgradeable.** Load existing facilities at their paid levels. Show eligible empty parcels. Select a structure for current output, next-level benefit, price, resources, time and restrictions. Support build, upgrade, queue, cancel, rush and repair through the shared economy. Show foundations, scaffolding, finished additions, visible damage and restoration. Prevent duplicate orders between panels. **Revised visual requirement:** levels alter stats only; fixed survey remains unchanged. Continue validating the facility/economy and repair paths. **Verified under fixed-survey design:** all 12 parcels are premade, with unchanged geometry/art; paid levels, construction time, cancel/rush, duplicate/stale order rejection, save/load accounting and repair passed in [CI 52318657761](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52318657761). The superseded empty-lot and visible addition requirements are not reinstated.
- [x] **3.6 Cover the complete catalog.** Provide a placement rule, artwork per level, civilian or military effect, occupation effect and fallback for every entry in BUILDINGS. Include industry, infrastructure, hospitals, forts, labs, air bases, eligible ports, silos, wind and solar, steel mills and munitions factories. Keep research, shoreline and resource requirements. Add a catalog test that fails when a future facility lacks a mapping. Fixed aerial rooftops replace per-level artwork; catalog mapping and gameplay-effect tests still required. **Verified:** explicit facility rules, placement/shoreline checks, tier and control/operation tests in `tests/facilityCatalog.test.mjs`; full suite and browser defense/assault checks passed in [CI 52316510007](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52316510007).
- [x] **3.7 Defenses.** Add upgradeable bunkers as local fortification positions, with capacity, a defended approach, visible garrison, condition and repair cost. Make a bypass possible. Keep the existing fort bonus from applying twice. Give defenders a peacetime deployment screen and a way to move reserves. **Verified:** bunker capacity and overflow, upgraded endurance, site-local protection/bypass, displayed garrison, repair and deployment with a reserve, and no double fort bonus passed full simulations and touch-emulated Chromium ([CI 52318281576](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52318281576)). Physical-hardware testing remains a separate open item.
- [x] **Check** — Compare the three signature scenes with labels off. Upgrade a level-one hospital, cancel another build, save mid-construction, reload and finish. Confirm changed art, output and a single charge. Capture the city and verify the street plan survives.

## Release 4 · Fight through the city
- [x] **4.1 Local movement.** Connect entrances, intersections, bridges, buildings and cover in a traversable street network. Map incoming armies to credible entrances (the later design has a single strategic gate, with local approach routes). Show travel time, blocked links, current orders and reachable objectives before confirmation. Keep units in exactly one place while entering, moving, retreating or reinforcing. **Verified under single strategic gate design:** connected local streets, per-objective reachability and travel time, queued inner objectives behind a hostile gate, blocked approach reporting, and read-only route preview before confirmation. Cityfronts, territory, street and Chromium defense/assault passed ([CI 52322599117](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52322599117)).
- [x] **4.2 Player orders.** Select an army or linked formation. Offer advance, hold, reinforce, flank, fall back and withdraw. Support multi-select and a reserve. Draw moving local routes and progress. Let the player change orders mid-battle without resetting progress already earned. Keep attached support together.
- [x] **4.3 Consequences.** A held depot sustains connected forces. A junction opens a shorter route. A bunker protects its assigned approach. A functioning hospital supports recovery. An isolated group loses support gradually. Display the cause of each change. Avoid awarding control for civilian casualties or destruction.
- [x] **4.4 Flanking.** Reward coordinated arrivals from separate connected streets. A second stack on the same approach gives no flank bonus. Limit stacking, show a threatened flank and let defenders reposition or counterattack. Give engineers a role in restoring broken connections. **Verified:** distinct arrival streets trigger one bounded flank bonus; same street never does. Combined stationary land firepower per faction/district is capped at 12 unit-equivalents without preventing reinforcements, crowding is visible, defenders can reposition, and engineers restore actual street closure links. Full simulation and Chromium defense/assault passed ([CI 52320475037](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52320475037)).
- [x] **4.5 Weighted capture.** Start the Texas test with civic center 30, transport hub 20, supply depot 20, defenses 15 and industrial district 15. Normalize to 100 for other layouts. Show each weight and holding faction. Contested sites grant no new control. Require the center, a connected approach and at least 70 points for six continuous game hours. Reset the hold if any condition fails. Upgrading a building cannot move the victory threshold mid-battle.
- [x] **4.6 Resolve ownership once.** Replace the old presence shortcut for converted fronts. Show a reason such as “65/70 held · depot contested.” Allow recapture, relief, negotiated peace and withdrawal. Handle undefended cities with automatic occupation over time. Resolve allied claims deterministically. Transfer buildings, repairs, supply, queued work and garrisons once. Update borders and news immediately. **Verified:** stable simultaneous-arrival claimant, idempotent capture, intact paid building progress without duplicate refunds, surviving garrisons, saved repair damage, one ownership event and one immediate capture-news item. Recruitment contracts still end on factory loss. Existing occupation, recapture, peace, withdrawal and legacy front tests passed, along with the new focused test and Chromium facility/defense flows ([CI 52320624912](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52320624912)).
- [x] **Check** — Test a direct assault, a two-sided flank, a defense that cuts the attacking route, a contested center at hour five, a failed assault, an unopposed occupation and recapture. Verify no instant flip, duplicate units or duplicate income.

## Release 5 · AI, saves and worldwide rollout
- [x] **5.1 Equal rules.** Use one simulation for manual orders, automatic command, AI and off-screen battles. Teach AI to choose entry routes, defend valuable sites, budget upgrades, reinforce, counter a flank and withdraw. Let players take over and hand back control without restarting a battle. Apply identical fog of war and supply limits.
- [x] **5.2 Existing campaigns.** Version the save and migrate format 4 and older supported saves. Map old site IDs, priorities, local marches, occupation progress, construction and damage to stable district IDs. Preserve spent resources, linked formations and the clock. If a live front cannot convert safely, finish it under its saved rules. Keep an untouched test copy for rollback. **Verified:** save format 5 migrates supported versions 1–4, retains the actual serialized district order, paid work, army movement and priority indices, formations, damage history and clock. Untagged live fronts stay on legacy rules. Original packed v4 fixture remains untouched and save growth stays below 10%; full Node/USA/Haiti and Chromium checks passed ([CI 52322108647](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52322108647)). Retain original v4 save for rollback; older builds cannot read new v5 saves. Real-player rollout remains a separate unchecked task.
- [x] **5.3 Performance.** Load detailed art only inside the selected city. Persist compact changes to a reproducible layout. Simulate active fronts without drawing them. Benchmark map panning, city entry, memory, long offline catch-up, concurrent battles and chunked cloud saves against the current build.
- [x] **5.4 Rollout.** Gate incomplete city rules behind a campaign setting during development. Test Texas, Philadelphia and Boston first, then representative regions, then all land provinces. Validate old campaigns and new campaigns before switching the default. Preserve a compatible rollback path.

## Verification and handoff
- [x] Run npm test and explicit USA 60-day and Haiti 30-day simulations. Add assertions for anchor uniqueness, route privacy, local connectivity, capture timing, allied claims, automatic command parity, migration and save size. Verified on integrated review revision bd4848b; full Node, USA 60-day and Haiti 30-day, Chromium and focused regression checks all passed (CI 52324554803).
- [x] Extend tests/ui/watchfloor.py, residence.py, atlas.py, localcity.py, border_orders.py, marching.py and territory.py. Run the browser suite with Chromium. Update obsolete building-on-map expectations and keep equivalent checks inside the city. Capture desktop and touch screenshots, including 390 × 844. **Verified:** all seven named scenarios ran in Chromium; fixed old local-army selector, watchfloor server startup, explicit textured atlas mode, and the exact nine current order types. Existing residence, local-city and marching assertions retained; desktop and 390 × 844 touch-emulated screenshots uploaded to the run ([CI 52322231411](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52322231411)). Physical mobile remains separate.
- [x] Test local Pages/D1 registration, save, fresh-browser reload and sign-out with a mock provider. Reload during a flank and during construction. Verify no lost progress or double charges.
- [x] For each playable release record commit, PR, verification result, Cloudflare preview, screenshots, remaining risks and next unchecked task. After publication verify the changed files and repeat the Texas path on https://iron-meridian-2jw.pages.dev/ in a fresh guest campaign. Record the production result before closing the release.

### Implementation guide
| Area | Start in game/js |
| --- | --- |
| Wall mode, return and camera | residence.js, atlas.js, map.js |
| Strategic commands and route preview | ui.js, march.js, map.js |
| Interior, streets and architecture | localcity.js, districts.js, architecture.js, streetlife.js, art.js |
| Control, movement and services | battlefield.js, territory.js, sim.js, services.js, supply.js |
| Catalog, AI and persistence | data.js, ai.js, state.js, main.js |

**Handoff status** — Planning only. No implementation or deployment in this change. Start at 1.1. The supplied city image is a conversation reference. The written art direction above stands on its own.

### City Fronts test log
- [x] 33363c3 · [Map preview](https://ea32d25a.iron-meridian-2jw.pages.dev) · Chromium passed cityfronts, residence, atlas, border_orders, marching, development, territory and services. All land anchors tested inside the rendered polygon. Waypoint, drone and patrol regression checks remain open.
- [x] Release 3 partial · All 2,788 land provinces passed the parcel, stable order and road connectivity tests. The browser test entered Texas, upgraded and cancelled steel production, assigned troops, returned on mobile and inspected both northeastern cities. The towns represent settlements within a province. Fine architectural detail, damage and repairs remain open.
- [x] Texas pilot · The cityfronts browser scenario opened a battle on a phone, followed the next front automatically, and joined reinforcements without a second alert. Local city, border orders and residence passed. The simulator held 80 points without a junction and correctly refused transfer, reset on a contested center, kept weights through a fort upgrade, reloaded at hour three and switched owners at hour six.
- [x] Release 4 partial · Texas grants +20% firepower for four hours of overlapping arrivals on different final streets. Tests cover shared streets, different streets, expiration, departure and the cap. Engineers, supply isolation and a complete defensive deployment interface remain open.
- [x] Simulation baseline · npm test including USA 60 days and a separate 30-day Haiti simulation passed. Repeat when changing combat. Existing battles keep legacy capture rules. New Texas fronts use the pilot automatically. Other provinces use the original control rules. Use disposable preview campaigns while testing.
- [x] Release 1 orders and entry · Chromium selected a contact, moved, added a waypoint and issued Hold on the wall. A second round trip kept the selected province and returned from Inside Province with Escape. The [deployed test](https://20897e9b.iron-meridian-2jw.pages.dev) passed watchfloor.py including Operations search, visible patrol controls, drone dispatch, mobile navigation and foreign deployment.
- [x] Release 2 map picking · The Texas diamond, visible settlement dots, labels and clear ground all returned the same province ID without a building index. The browser test distinguishes a stack hit from clear ground. Border order checks passed.
- Review captures from Chromium in [docs/city-fronts](docs/city-fronts). The test adds armies and facilities to a paused campaign. Use the [branch preview](https://gameplay-city-fronts.iron-meridian-2jw.pages.dev) for testing. Main remains unchanged.

### Playable city and conference revision
- [x] One building per plot. Owned cities start with a Capitol, farm and sawmill. Tap service plots inside the walls or choose among five producers outside. Upgrade the Capitol to open land and raise the level cap. Districts & orders retains strategic facilities and troop orders.
- [x] Real-time resource accrual, one shared builder, paid upgrades, cancellation, speed-ups, vault protection, barracks training and infirmary recovery. Verified with tests/borough.test.mjs and tests/ui/borough.py on desktop and phone.
- [x] Original civic building sheet, region-specific scenery, walls and pedestrians. Additional visual models for each individual level remain open.
- [x] Verify streamlined field orders, room directory and consent before war.
- [x] Commander, Israel summit, alliance gate and defense review tested in Chromium with simulated speech recognition. A live microphone, cloud model replies and authenticated preview saves remain unverified.

### City defense and assault revision
- [x] One strategic attack point per land province. Hostile land columns enter at the same gate from all directions. An inner target queues behind the gate fight.
- [x] The owner can open **Inside Province → Defend**, select a local army, choose a building or open position and press **Hold**. Troops take time to move. **Auto** hands the formation back to the commander.
- [x] Defenders can prepare up to four positions before the battle. **Fortify** spends city resources. A bunker absorbs 35% of incoming damage for 12 contested hours. Roadblocks delay entry for four hours. A trap disrupts one column for three hours. Engineers halve clearing time and disarm traps. Repair worn defenses between fights.
- [x] Fight in the city that was built. All 12 plots and the gate accept orders. Squad markers, moving routes, condition, strength and smoke show the battle. **Districts** still covers additional regional facilities.
- [x] Extend the Texas victory rules to new fronts worldwide. Hold the gate (20), Capitol (30) and enough other objectives for 70 points for six continuous campaign hours. The depot adds 20. Garrison and economic plots add 15 each. A contested fight interrupts the hold. Previously saved legacy battles retain their capture rules.
- [x] Exercise damage, clearing, save continuity, entry directions, resource charges and ownership change in tests/strongpoints.test.mjs. Exercise real border crossing, fortification and mobile battle re-entry in tests/ui/defenses.py.
- [x] Further work for 3.7 and 4.3 includes bunker upgrades, automatic AI construction budgets, street closures that reroute traffic, and persistent structural damage to buildings. **Verified:** weekly AI budget, tiered bunker repairs, street closure rerouting, and saved district damage/restoration in focused Node tests and browser defense/assault checks ([CI 52316510007](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52316510007)).

### Satellite map, interactive city and decisions

> **Historical satellite work.** The [complete graphics overhaul](ROADMAP_WORLD_MAP_AND_BATTLES.md#complete-graphics-overhaul) supersedes the satellite entries below. Use illustrated terrain at every zoom level, including the globe.
- [x] Geographic view streams historical [NASA GIBS](https://www.earthdata.nasa.gov/data/tools/gibs) Blue Marble and annual Landsat WELD true color imagery, reprojected onto flat and globe views. Higher zoom requests finer tiles. The local Earth image remains underneath where coverage or networking fails. The Situation Room retains its tactical display.
- [x] Render an interactive three-dimensional city on WebGL 2 with procedural streets, regional materials, rooftop equipment, landscaping, civic buildings, port scenery, shadows and traffic. Local copies of Three.js r160 and its MIT license are in game/vendor. The city layout is illustrative. Real parcel surveys and photorealistic building scans remain out of scope for this build.
- [x] Drag or pinch, use the wheel, right-drag or Shift-drag to orbit, and use the rotate, tilt and Fit controls. Pick a building or label, then switch to defense and issue orders. The previous view remains available automatically without WebGL 2. Software rendering and reduced motion suppress continuous animation.
- [x] Review high-impact choices with a cabinet member, ask about alternatives or consequences, then reconsider or confirm and sign. Seven actions require review. A written exchange is available when speech recognition is unsupported. Defense release stays voice-only.
- [x] Ten decision types create a 48-hour follow-up. Support, stability and loan repayment change in the simulation. Check the daily brief for pending and completed reports, including decisions that expired.
- [x] Exercise NASA tile loads in tests/ui/satellite.py, camera interactions in tests/ui/borough.py, speech interlocks in tests/ui/conference.py and timeouts, repayment and delayed consequences in tests/cabinet.test.mjs.
- [ ] Further testing with a physical microphone and touch hardware. Expand the library of regional landmarks and replace generic streets with locally surveyed layouts.

### Object controls, surface detail and city defenses
- [x] Remove floating captions in the Executive Office, Situation Room, construction view and district landscape. Retain accessible button names, keyboard focus and selected position details.
- [x] Use the desk lamp for daily briefings, window for cabinet, left and right conference chairs for adviser and commander, and the brass globe for the geographic map.
- [x] Reuse cached NASA parent and child tiles while zooming. Exercise both directions with pending downloads in tests/satellite.test.mjs.
- [x] Apply CC0 photographic surfaces to the 3D city, add commercial blocks, surveyed sites, trees and working cranes. Keep the 2D fallback.
- [x] Reinforce bunkers to withstand 12, 18 or 24 combat hours. Repair damage before upgrading. Retain the original 35% protection. Test costs, repairs and saved levels.
- [ ] Continue city realism with regional building meshes, varied road layouts and higher detail close-up vegetation. Verify physical mobile hardware.

### Province camera and materials
- [x] Apply depth-based ambient occlusion, sun shadows across the city, atmospheric perspective and camera-dependent glazing. Cap the drawing buffer on high-resolution screens.
- [x] Add photographic leaf clusters, paved walks and roof tile materials. Vary roof colours and profiles by architectural region. Detail the civic dome, vehicle gates and construction staging areas.
- [x] Extend close inspection to 7.5×. Keep build and battle coordinates, keyboard controls, original military art and the non-WebGL fallback intact.
- [ ] Replace the regular street grid with local road patterns and add more region-specific landmarks. Verify performance on physical phones.

### Bird’s-eye province view
- [x] Open on one of four original generated aerial scenes. These are fictional settings shared by climate and region, not geographic imagery of specific municipalities.
- [x] Connect the twelve saved lots and the gate to locations in each scene. Use the same road network for route previews, local traffic and the rotatable 3D model. Keep campaign movement times and ownership rules.
- [x] Keep direct selection, construction, defense and mobile controls. Offer aerial mode without WebGL. Exercise the road networks in tests/aerial.test.mjs and the fallback with NO_WEBGL=1 in tests/ui/borough.py.
- [x] Expand beyond four backgrounds, especially for polar regions. The 3D model represents the same road layout and sites with simplified surrounding buildings. Decorative aerial scenery is static.

### Worldwide aerial coverage
- [x] Apply the four shared environments to owned, foreign and contested land provinces. Foreign reconnaissance opens the existing objective orders and leaves city production and inventory alone.
- [x] Check all 13 objectives in all 2,788 land provinces in tests/aerial.test.mjs. Exercise all four regions, the gate, district return and read-only foreign saves in tests/ui/aerial.py.

### Regional cities and visible construction
- [x] Add 24 original aerial environments for 28 total. Choose regional artwork using geography and US state preferences. Keep each province stable across visits.
- [x] Align the capital, gate and construction plots with each new image. Reflect roads and plots with the scene.
- [x] Check all 6,639 neighboring pairs. 2,495 share base artwork and 503 also share its orientation.
- [x] Show work in progress, completed buildings and upgrades in aerial view with and without WebGL. Test speed-up, cancellation and touch controls.

### Construction fitted to aerial sites
- [x] Measure frontage, depth and orientation for nine buildable lots in each of 28 base environments. Reflect selection and artwork together.
- [x] Add five regional building sheets and nine landscaped courtyards. Match local exposure, pavement and camera color grading.
- [x] Show foundations, partially raised structures and completed facilities. Keep upgrade wings inside the compound and preserve painted landmarks.
- [x] Check parcel bounds and separation, mirrored positions, construction stages, speed-up and upgrade rendering.

### Missile results and overseas deployments
- [x] Show operational silos, launch depots, mobile launchers, forts and air bases on the campaign map. Base access follows current treaties.
- [x] Draw missile and air transport routes on both the globe and the flat map. Report impact counts, interceptions and damage. Save the last 40 player-related outcomes.
- [x] Offer Airlift from army controls, destination bases, field orders and High Command. Quote deployment time, waves, oil and cost before departure.
- [x] Charge for flights, reserve runway capacity and divert when a landing field closes. Give hosted garrisons lower fees and supply support at operational bases.
- [x] Exercise in-flight save and load, loss of landing rights, simultaneous hits and interceptions, depleted stock, and browser orders on desktop and phone layouts.

### National offices and city defense
- [x] Keep the US dome view and add executive interiors for Beijing, London, Paris, Moscow, Tokyo and New Delhi. Use regional interiors elsewhere and display national desk flags where country data permits.
- [x] Open a closer view from each window. Restore the Situation Room door in both directions, restrict interactions to the current room and give the world map and operations table persistent controls.
- [x] Remove Capitol prerequisites on lots and building levels. Each Capitol upgrade adds 10% to local production and service effectiveness and increases builder speed.
- [x] Add a dedicated Washington aerial survey and country-specific civic wings at national seats. Hold a current capital for ten hours. Wartime loss costs 20 stability and 12% of cash reserves and disrupts income and research for 14 days.
- [x] Add fortresses to existing bunkers, traps and roadblocks. Show deployed defenses and moving formations from above.
- [x] Check vehicle and infantry approaches against modeled lot boundaries, use route distance for arrival time and use the final approach for flanking.
- [x] Test both orientations of 29 layouts, 14 office interiors, gate combat, four national seats and builder upgrades.
- [x] Expand the regional library with individual national surveys and offices for more countries.
- [x] Trace secondary buildings in each aerial image for individual collision geometry. 287 additional individual roof candidates have rectangular collision bounds. Small or low-contrast decorative roofs can still be missed.

### Aerial building artwork
- [x] Replace pedestal sprites and the drawn construction crane with six regional sheets of oblique city blocks. Match local exposure, warmth, grade, camera magnification and mirrored lots.
- [x] Add nine separate architectural wings for upgrades and utility yards. Preserve the original Capitol, farm and sawmill landmarks.
- [x] Redraw the bunker, fortress, roadblock and tank for the defense view.
- [x] Inspect the building and street edges at multiple zoom levels, including the crane behind the East Asian barracks.
- [x] Check all 2,610 lot and level combinations in Chromium, construction timing, touch navigation and defensive placements.

## Missile readiness and overseas movement
- [x] Standard campaign starts with research-scaled conventional stocks, US domestic fields and allied garrisons. Deterrent patrols use existing submarine formations. Britain and France start without capital silos.
- [x] Deveselu and Redzikowo each have a local 24-cell defensive magazine tied to host control, alliance and US resupply.
- [x] Conventional orders check mobile and naval groups for access, combat, supply and equipment cooldown. Players and AI use the same launch resolver.
- [x] Military and Strategic Forces open the deployment roster, map locations and army details. Airlift quotes compare travel time against the surface route.
- [x] Existing campaigns keep their buildings, forces and stocks. Shield state defaults to full on first use. No positions are live deployment data.

## Conversations, facilities and controls
- [x] Separate saved call histories for each leader and commander, local follow-up responses, revised unsigned offers and opt-in hands-free calls in supported browsers.
- [x] Remove office hover captions and the desk flag while retaining accessible object names. Use national accents, the seat of government and regional interiors.
- [x] Existing aerial facilities upgrade in place. Preserve old investments, pending orders and levels after capture. Use regional scenery rather than surveyed individual buildings.
- [x] Searchable Forces menu for armies, aircraft, fleets and conventional missile reviews. Extra platform pins appear on the defense layer.

## Survey buildings and army selection
- [x] Use the aerial image itself for upgradeable buildings. Map transparent controls to existing rooftops in all 29 scenes and their reflections. Facility levels only affect statistics. Defensive works remain visible.
- [x] Keep land troop selection compact with direct orders, optional army details and a shortcut to the current province. Carry the selected formation into local orders.

## Fixed aerial cities and combined operations

- [x] Use the original 29 regional surveys and reflected rooftop coordinates for 2,788 provinces. Keep the image unchanged through all five levels. Preserve existing upgrades, pending jobs and captured facilities.
- [x] Remove city traffic and separate building, vehicle and defense pictures. Show control, troop counts, defense names and routes on the tactical view. Keep support sites separate from capture areas.
- [x] Require both gate and Capitol within 7 of 13 secure areas for six consecutive hours. National seats require 9 for ten hours. Reset the clock on interruption. Preserve legacy encounters without city rules.
- [x] Accept requests for air bases, launch infrastructure and ports through the province and civic center. Recheck rights, relations and funding after a 12-hour host review. Refund the sponsor if the host cancels.
- [x] Bind conventional and strategic launches to fleet readiness. Persist ammunition use with individual vessels, including after a save. Let blockades interrupt port service. Give carriers a choice between coastal air cover and offensive patrol.
- [x] Add runway requirements, range, fuel, reporting delays, partial coverage, refueling and report expiry to reconnaissance. Keep submarine locations out of aerial estimates.
- [x] Show launch origin, distance, elapsed game time, impact, interception and recalls. Keep the defense conference before strategic release.
- [x] Test fixed artwork across five levels, legacy cities, touch controls, gate combat, capital occupation, access withdrawal, sponsored refunds, carrier cover, sea launches and intelligence aging.

### Review branch · district effects (2026-12-26)
AT-25/28 passed Node and cloud desktop verification (`993fffd`); 3.7 now uses strongest applicable local/strategic fortification cover, while 4.3 uses district capture-in-progress to suspend connected services. Battle observation links saved damage and control events to the city scene. The remaining 3.7, 4.3 and higher-level City Fronts items remain open pending their full stated requirements. No production or physical-device verification.

### Local city verification · 321d7cf

- Compared the label-free 3D camera in Texas, Pennsylvania and Massachusetts. tests/ui/signatureCities.py captures the views. tests/signatureCities.test.mjs verifies upgrade cost, cancellation, reload, recovery tier and layout across capture. Aerial surveys keep their artwork.
- tests/cityfronts.test.mjs now contests the center at hour five and checks recapture after a second full hold. The suite checks all 2,788 land layouts. Local orders, ownership, multi-arrival, street closure, assault and save migration have focused regressions.
- Classic weighted capture can be selected at campaign creation. Saved fronts keep their individual rule tags. Local Pages and D1 with the mock provider restored two approaches and a paid upgrade in a fresh browser with identical balances and queue, then signed out.
- These checks are local. Physical devices, secondary collision surveys, further regional artwork and public rollout remain open.

### Software checks · 46bdb5a

- Group orders share the campaign march and site indices with single orders. A partially traveled leg stays queued ahead of a changed objective. The two-formation reserve and auto controls passed in Chromium. The Node fixture checks fallback, separate approaches and withdrawal.
- Secure junctions restore the main route, with the same closures in the camera and simulation. Automatic defenders respond to visible position and flank pressure instead of reading the next enemy destination. All forces use the same gate, supply and local combat rules. The existing strategic AI handles relief and withdrawal. Integrated offscreen and visible tests passed.
- The city views add Pennsylvania brick pairs, a clock tower and freight depot, Massachusetts brownstones, clinical wing and common, and Texas sidings and shade. Ottawa and Canberra have original illustrated government districts and matching offices. These are stylized illustrations. 19,344 routes across 31 scenes and both orientations passed vehicle and foot clearance checks. 372 closure detours were exercised.
- Performance comparison in Chromium with software rendering. Baseline d67d2a7 vs 321d7cf, one run each. Flat pan averaged 325 vs 279 ms per full redraw. City entry was 776 vs 610 ms. JS heap after entry was 129 vs 135 MB. Four initial fronts across a day took 759 vs 702 ms. Week catch-up took 3838 vs 3327 ms. Packing and unpacking three 190k-character chunks took 646 vs 578 ms, excluding network time. These samples are sensitive to shared CPU load. Real device timings are outstanding.

### Public release · 2026-12-28

[PR 14](https://github.com/spencerhealeydaily-web/iron-meridian/pull/14) merged as ee359ee. Both the [preview](https://gameplay-roadmap-completion.iron-meridian-2jw.pages.dev/) and [public website](https://iron-meridian-2jw.pages.dev/) matched the 66 changed game files and passed tests/ui/releaseSmoke.py at 1366 × 768 and 1920 × 1080. The next outstanding check requires a physical microphone and touchscreen. See [progress](PROGRESS.md) for screenshots, limits and performance data.
