# Roadmap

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
- [ ] Better unit counters: NATO-style symbols, stack split and merge UI, select multiple armies with box drag
- [ ] Map visuals: terrain shading from elevation data (Natural Earth shaded relief, downsampled), coastlines glow, city dots and names by zoom level
- [ ] Combat feedback: battle markers, damage floaters, battle report modal
- [ ] Sound design hooks (optional, muted by default)
- [ ] Performance: offscreen cache of base map per zoom level, so 60fps while panning on laptops
- [ ] Mobile layout: bottom sheet panels, touch pan/pinch zoom, long-press for province menu
- [ ] **CHECKPOINT:** playtest feel

## Phase 2: Oceans and air
- [ ] Ocean sea-zone tiles (generated grid of sea regions) replacing coastal links. Navies move on sea zones, and transports carry armies
- [ ] Naval combat: carrier groups project air power, submarines ambush, blockades cut trade income
- [ ] Air missions: patrol, strike, interdiction, and air superiority over a province. Range rings drawn from air bases
- [ ] Drone swarms and loitering munitions as cheap, attritable strike units
- [ ] Missile system expansion: cruise missiles, ballistic missiles, hypersonics, and per-province air-defense coverage maps

## Phase 3: Deep diplomacy
- [ ] Negotiation screen: multi-item deals (provinces, money, resources, treaties, tech sharing) with counter-offers from Claude
- [ ] AI-to-AI diplomacy: blocs form and break, AI nations message each other, and the player sees world news
- [ ] AI personalities: leader profiles (hawk, dove, opportunist, isolationist) that shift with events and elections
- [ ] United Nations: resolutions, votes, sanctions regimes, peacekeeping missions
- [ ] Espionage: spy networks, intel on enemy armies and arsenals, sabotage, uncovering plots
- [ ] Cyber warfare: attacks on infrastructure and economy, and cyber defense tech
- [ ] Internal politics: stability, protests, elections (democracies), coups (unstable states), and war weariness
- [ ] Peace deals: annex provinces, puppets, reparations, demilitarized zones
- [ ] **CHECKPOINT:** playtest diplomacy depth

## Phase 4: Nuclear strategy depth
- [ ] Nuclear doctrine choice (no first use, flexible response, launch on warning) that AI nations read and react to
- [ ] Early warning satellites and radar, plus false-alarm events
- [ ] Second-strike survivability: SSBN patrols, road-mobile launchers, hardened silos
- [ ] Escalation ladder: tactical vs strategic weapons, and AI escalation reasoning via Claude
- [ ] Nuclear winter (global production penalty when many detonations happen)
- [ ] Non-proliferation: inspections, the NPT, sanctions for programs, and secret programs uncovered by spies
- [ ] Arms control treaties: caps, reductions, verification

## Phase 5: Economy and development
- [ ] Trade routes and a global market: buy and sell resources with prices that react to supply, war, and blockades
- [ ] Development paths for small nations: tourism, manufacturing, tech hub, resource extraction
- [ ] Debt and credit: borrow, default risk, IMF-style bailouts with conditions
- [ ] Energy transition: renewables reduce oil dependence
- [ ] Population growth and migration, plus refugee flows from war zones
- [ ] **CHECKPOINT:** playtest a Haiti growth run

## Phase 6: Research expansion
- [ ] Expand to ~150 techs in 8 branches with visual tree view (zoomable graph)
- [ ] Unit upgrade levels unlocked by research, with existing units upgraded at a cost
- [ ] Tech trading and stealing via espionage
- [ ] Late tech: AI-assisted command, directed-energy air defense, space assets

## Phase 7: World simulation and long game
- [ ] World events: disasters, pandemics, financial crises, regime changes
- [ ] Historical-style news feed and monthly world summary written by Claude
- [ ] Statistics screens: GDP rank, military rank, history graphs
- [ ] Achievements and milestones (no win condition, but personal goals)
- [ ] Multiple save slots and a scenario editor (start from a different year or tension level)

## Ongoing (do between phases)
- [ ] Balance pass: run headless simulations and tune unit stats, economy, and AI aggression
- [ ] Bug bash from FEEDBACK.md
- [ ] Save format migration and versioning
