# Roadmap

[World Map & Interactive Battle Roadmap](ROADMAP_WORLD_MAP_AND_BATTLES.md) · **Approved graphics overhaul.** Follow the [original South Texas art target](docs/world-map/South-Texas-Art-Target.png) from tactical view to globe. Replace all legacy map assets, including cities and units. Retire NASA and all other satellite imagery at every zoom level. Battle mechanics remain proposals.

[Province combat roadmap](ROADMAP_FLANKING.md) · Coordinated attacks, route selection and balance checks.

**Current expansion** · [The Finishing Touches](THE_FINISHING_TOUCHES.md) tracks the ten releases and the next unfinished task.

Each item is sized for one work session (about 1–2 hours of focused building).

**Status markers:**
- `[ ]` todo
- `[~]` in progress (see PROGRESS.md for where it stopped)
- `[x]` done
- `[!]` blocked, needs the player

**Rules:**
- Work top to bottom unless FEEDBACK.md says otherwise. Player feedback always comes first.
- **CHECKPOINT** items mean: stop, publish, and ask the player to playtest before
  continuing.

## Phase 0: First playable (session 1)
- [x] World map data pipeline (admin-1 provinces, adjacency, sea routes, population and GDP)
- [x] Canvas map with pan, zoom, and province selection; country borders
- [x] Nation picker: US, Haiti featured, any real country selectable
- [x] Economy: resources, budget sliders, province output
- [x] Buildings, including hospitals
- [x] Units, armies, movement, combat, healing, occupation
- [x] Research tree bought with RP (no timers)
- [x] Diplomacy: opinions, treaties, war, and Claude-written replies to player messages
- [x] Nuclear basics: arsenals, launch, missile defense, fallout, world reaction
- [x] Real-time clock with catch-up and "while you were away" briefing
- [x] Save to artifact database, with localStorage fallback
- [x] **CHECKPOINT:** player playtests v0.1

## Phase 1: Feel and polish
- [x] Unit movement polish: smooth interpolation, path preview while dragging, right-click to move
- [x] Better unit counters: NATO-style symbols, stack split and merge UI, select multiple armies with box drag
- [x] Map visuals: terrain shading from elevation data (Natural Earth shaded relief, downsampled), coastlines glow, city dots and names by zoom level
- [x] Combat feedback: battle markers, damage floaters, battle report modal
- [x] Sound design hooks (optional, muted by default)
- [x] Performance: offscreen cache of base map per zoom level, so 60fps while panning on laptops
- [x] Mobile layout: bottom sheet panels, touch pan/pinch zoom, long-press for province menu
- [x] **CHECKPOINT:** playtest feel

## Phase 1.5: Real terrain and engineering (player directive; see DESIGN.md "Terrain and environment")
Terrain is an obstacle you engineer through, not a speed debuff. Read the DESIGN section
before starting any item here.
- [x] Terrain data pipeline: per-province elevation and relief, slope, land cover (forest, jungle, desert, marsh, ice, urban), major rivers with widths, and climate zone, all from real open datasets. Store per border edge: what separates the two provinces (mountain range, river, open ground) and its severity
- [x] Named mountain passes and crossings: a curated table of real passes, tunnels, and major bridges (altitude, road, rail, tunnel) attached to border edges, shown on the map
- [x] Hard traversal rules: per unit class, which edges are passable as-is, which need infrastructure, and which need an operation. Pathfinding respects them, and route previews explain why a route is blocked ("Armor can't cross the Dolomites without a road or lift operation")
- [x] Engineering research branch: mountain engineering, ropeways and cable cars, heavy cranes and winch systems, pontoon bridging, tunneling, heavy-lift helicopters, cold-weather and desert equipment
- [x] Engineer units and equipment: engineer battalions, crane and winch rigs, bridging units, heavy-lift helicopter squadrons, built and paid for like other units
- [x] Crossing operations: plan an operation on a hard edge; it runs in stages (survey, staging depots, haul in batches, descend, reassemble) over real days, costs steel, oil, and money, and leaves units in transit exposed. Operations panel with progress and a timeline
- [x] Enemy interaction with operations: strikes on staging areas, sabotage, ambush of units mid-crossing, and units left stranded if the operation is broken
- [x] Rivers and bridges: bridges as map assets, blowing them, pontoon crossings, and assault crossings under fire with heavy losses
- [x] Persistent military infrastructure: build roads, bridges, tunnels, and rail on edges. They last, speed later moves and trade, and can be bombed, sabotaged, or captured
- [x] Climate and seasons: real seasons by latitude. Winter closes high passes, monsoon mud stops vehicles, and heat, cold, and sand cause attrition and equipment wear without the right gear
- [x] Supply lines: fuel, ammo, and food flow through terrain from depots. Out-of-supply and over-extended units weaken. Mountain and desert supply is costly
- [x] AI terrain doctrine: AI plans and runs crossing operations, fortifies passes and bridges, blows bridges when retreating, and avoids impossible routes
- [x] Terrain visuals: relief shading, pass and bridge icons, an operation overlay, and a terrain map mode
- [x] **CHECKPOINT:** playtest a mountain campaign (for example Italy vs Austria through the Alps)

## Phase 2: Oceans and air
- [x] Ocean sea-zone tiles (generated grid of sea regions) replacing coastal links. Navies move on sea zones, and transports carry armies
- [x] Naval combat: carrier groups project air power, submarines ambush, blockades cut trade income
- [x] Air missions: patrol, strike, interdiction, and air superiority over a province. Range rings drawn from air bases
- [x] Drone swarms and loitering munitions as cheap, attritable strike units
- [x] Missile system expansion: cruise missiles, ballistic missiles, hypersonics, and per-province air-defense coverage maps

## Phase 3: Deep diplomacy
- [x] Negotiation screen: multi-item deals (provinces, money, resources, treaties, tech sharing) with counter-offers from Claude
- [x] AI-to-AI diplomacy: blocs form and break, AI nations message each other, and the player sees world news
- [x] AI personalities: leader profiles (hawk, dove, opportunist, isolationist) that shift with events and elections
- [x] United Nations: resolutions, votes, sanctions regimes, peacekeeping missions
- [x] Espionage: spy networks, intel on enemy armies and arsenals, sabotage, uncovering plots
- [x] Cyber warfare: attacks on infrastructure and economy, and cyber defense tech
- [x] Internal politics: stability, protests, elections (democracies), coups (unstable states), and war weariness
- [x] Peace deals: annex provinces, puppets, reparations, demilitarized zones
- [x] **CHECKPOINT:** playtest diplomacy depth

## Phase 4: Nuclear strategy depth
- [x] Nuclear doctrine choice (no first use, flexible response, launch on warning) that AI nations read and react to
- [x] Early warning satellites and radar, plus false-alarm events
- [x] Second-strike survivability: SSBN patrols, road-mobile launchers, hardened silos
- [x] Escalation ladder: tactical vs strategic weapons, and AI escalation reasoning via Claude
- [x] Nuclear winter (global production penalty when many detonations happen)
- [x] Non-proliferation: inspections, the NPT, sanctions for programs, and secret programs uncovered by spies
- [x] Arms control treaties: caps, reductions, verification

## Phase 5: Economy and development
- [x] Trade routes and a global market: buy and sell resources with prices that react to supply, war, and blockades
- [x] Development paths for small nations: tourism, manufacturing, tech hub, resource extraction
- [x] Debt and credit: borrow, default risk, IMF-style bailouts with conditions
- [x] Energy transition: renewables reduce oil dependence
- [x] Population growth and migration, plus refugee flows from war zones
- [x] **CHECKPOINT:** playtest a Haiti growth run

## Phase 6: Research expansion
- [x] Expand to ~150 techs in 8 branches with visual tree view (zoomable graph)
- [x] Unit upgrade levels unlocked by research, with existing units upgraded at a cost
- [x] Tech trading and stealing via espionage
- [x] Late tech: AI-assisted command, directed-energy air defense, space assets

## Phase 7: World simulation and long game
- [x] World events: disasters, pandemics, financial crises, regime changes
- [x] Historical-style news feed and monthly world summary written by Claude
- [x] Statistics screens: GDP rank, military rank, history graphs
- [x] Achievements and milestones (no win condition, but personal goals)
- [x] Multiple save slots and a scenario editor (start from a different year or tension level)

## Citizens edition (Phases 8–15)

The Citizens layer (play people inside countries: companies, the office, real estate,
multiplayer, spies, courts, politics) is built in the **War: Citizens** edition on branch
`citizens`. Its ROADMAP holds the 73 tasks. The classic game on this branch stays the simpler
nation-only game. See AGENT_INSTRUCTIONS.md "Two editions".

## Statecraft (Phases 16–25)

Governing the country, not only fighting: crime and cartels, immigration, laws, society and religion,
media and propaganda, intelligence you can't fully trust (including false flags), regime change without
annexation, terrorism, and a deeper economy. The full plan is in [ROADMAP_STATECRAFT.md](ROADMAP_STATECRAFT.md).
Not started; it applies to both editions.

## Ongoing (do between phases)
- [x] Balance pass: run headless simulations and tune unit stats, economy, and AI aggression
- [x] Bug bash from FEEDBACK.md
- [x] Save format migration and versioning
