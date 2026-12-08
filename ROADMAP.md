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

## Citizens edition

This branch is **War: Citizens**: the classic game (merged in from `main`) plus the phases
below. See AGENT_INSTRUCTIONS.md "Two editions".

## Phase 8: Citizens, the foundation (solo first; see CITIZENS.md)

- [ ] Realism calibration (CITIZENS.md section 0): give every duration its real-world
      length, for both layers. This covers buildings, units, research, nuclear programmes,
      mobilization and peace talks. Re-run the balance tool so wars, growth and research
      still work at real-world pace
- [ ] Two clocks everywhere: real time first, game time in brackets, on every timer, plus
      real-world records on major milestones (hedge fund, chip generations, towers,
      nuclear tests)
- [ ] A "Today" screen: what needs you, with deadlines of at least half a real day, sized so
      about an hour of check-ins a day runs a country or a business well
- [ ] Never just waiting: long projects in stages with decisions and events at each, room
      for many projects at once, and crash programmes (pay more and take on risk to go
      faster, within real limits)
- [ ] Autopilot and vacation mode: standing orders always run, plus up to 7 real days of
      vacation with a posture, red lines and who may decide what; a return briefing; others
      see you are away in shared worlds
- [ ] Fair to casual and heavy players: autopilot reaches about 80% of attentive play, and
      extra play gives an edge rather than dominance; the balance tool compares autopilot
      runs with active play

- [ ] Citizens design written into DESIGN.md: data model (characters, companies, facilities,
      sectors, cases), and save format v3 with a migration from v2
- [ ] Sector model: split each nation's GDP into about 14 sectors from real sector shares,
      plus estimates for the strategic sectors (semiconductors, defence, rare earths…);
      "Industry" map mode
- [ ] Computer-run incumbents: fictional companies per sector per nation, with market share
      and facilities on the map; a name generator per country, for people and firms
- [ ] Characters: nation, archetype, age, skills (business, politics, tradecraft, command,
      charisma, integrity), reputation, health, and a "Me" panel
- [ ] Start screen: choose Head of state or Citizen, then an archetype. The AI governs when no
      human holds the head-of-state seat. Solo players may run several characters and
      switch between them
- [ ] Personal finance: cash, domestic and offshore accounts, salary and dividends, personal
      tax, net worth, and a world rich list
- [ ] Standing orders: rules a character follows while the player is away, and a personal
      briefing on return
- [ ] CHECKPOINT: solo citizen playtest (a US industrialist and a Haitian developer)

## Phase 9: Companies

- [ ] Founding a company: sector, headquarters, capital, registration time and cost by
      ease of doing business, licences for restricted sectors (defence, banking, nuclear,
      media)
- [ ] Facilities: build fabs, factories, refineries, mines, towers, ports and data centres in
      provinces, constrained by terrain, infrastructure, power grid, water, workforce,
      education and port access; construction time
- [ ] Supply chains: inputs and outputs per sector; new world goods (chips, rare earths,
      specialist equipment) on the world market
- [ ] Sales and competition: domestic demand per sector, exports through trade deals,
      sanctions and tariffs, prices and quality moving market share between all companies,
      human or computer
- [ ] Company finance: profit and loss, balance sheet, loans, bonds, dividends, corporate tax
      into the national treasury, bankruptcy
- [ ] Company research ladders: chip process nodes with yields, the pharma pipeline, software
- [ ] Staff: executives (computer-run or players) with salaries, loyalty and access; insiders
      are where leaks come from
- [ ] The state and business: subsidies, government procurement (the army buys from domestic
      defence firms), export controls, nationalization and bribery pressure by regime type
- [ ] War and disaster: facilities damaged by strikes, seized under occupation, hit by
      disasters and pandemics; insurance; relocation

## Phase 9b: The office (a place, not an open world; CITIZENS.md 3a)

- [ ] Office view: a side-on cutaway of the headquarters building drawn on canvas, a lift
      panel to move between your floors, other floors closed, the real city behind the
      windows (local time, season, weather), one button to switch between map and office,
      phone portrait layout
- [ ] Buildings by city: realistic building types for each city's size and country (low-rise
      to supertall), floor plates, rent from the city's economy; choose the headquarters
      city when founding
- [ ] Space and headcount: each floor holds a set number of staff, so growth needs space.
      Steps: a suite, a whole floor, several floors, buying the building, and building your
      own tower (a real-estate project, so another player can be your landlord or builder)
- [ ] Rooms with real effects: open plan, engineering lab, clean-room pilot line, trading
      floor, server room, legal, security office and secure room, cafeteria, boardroom,
      executive office. Quality tiers (bare, standard, premium) affect morale, recruiting
      and prestige
- [ ] A living office: staff figures scaled to headcount, working the city's local hours.
      World events appear in the building (remote work in pandemics, damage from disasters
      or war, blackout curtains, strikes, reporters, police raids, visitors in reception)
- [ ] Your desk as the hub: the computer for dashboards, the phone for calls with contacts
      voiced by Claude, the inbox, the window
- [ ] The boardroom: meetings with players or computer-run contacts, where deals are signed;
      listening devices planted by visitors, and security sweeps
- [ ] Single-room spaces for archetypes without a company: campaign office, newsroom, law
      office, intelligence station
- [ ] UI tests for the office: moving between floors, renting and buying space, room
      effects, events showing up, phone portrait

## Phase 10: Semiconductors, the flagship industry

- [ ] The chip ladder: 28nm to 2nm, multi-billion-dollar fabs, yields, ultra-pure water and
      power needs, a few nations controlling the equipment
- [ ] Chips as a strategic good: advanced units and late technologies need chips; shortages
      slow military production and growth; a chip export-control tool for heads of state
- [ ] Concentration risk: a war or blockade against a chip-making nation shocks world supply,
      prices and every army that depends on it

## Phase 11: Real estate and finance

- [ ] Land prices per province (GDP, population growth, infrastructure, distance to cities,
      war and disaster risk) and a land-price map mode
- [ ] Property development: permits and zoning (slow, or bribable), construction, homes,
      offices, retail, logistics and hotels, rents against vacancies
- [ ] Property cycles: mortgages and interest rates linked to national debt, bubbles and
      crashes tied to financial-crisis events, war and refugee effects
- [ ] Stock exchanges for the major economies: listings, initial offerings, trading,
      indexes, market capitalization; players owning parts of each other's companies
- [ ] Mergers, acquisitions and hostile takeovers; the financier archetype (bank or fund,
      lending, investing)
- [ ] Balance pass for the citizen economy: headless runs with computer-run citizens
      (extend tools/balance.mjs)
- [ ] CHECKPOINT: playtest the full solo business game

## Phase 12: Shared worlds (multiplayer)

- [ ] Hosting: create a shared world, share it (organization members or invited guests),
      lobby, seat claims (one head of state per nation, citizens unlimited), world rules
      (executions, one or several characters per person, purges, catch-up limit)
- [ ] Clock lease: exactly one open browser runs the simulation; lease renewal and handover
      when that player leaves
- [ ] Command queue: other players' orders go through the database and are applied by the
      clock-holder; chunked snapshots plus live updates over the room channel
- [ ] When nobody is online: the world waits, then catches up within limits; speed set by the
      host or a vote; per-player briefings of what happened while they were away
- [ ] Private storage per player: secret allegiance, offshore accounts, inbox; an honest
      trust-model note in the lobby
- [ ] Between players: presence, chat, private messages, and binding contracts the game
      enforces (share sales, loans, supply deals, payments)
- [ ] Multiplayer tests: two and three browsers in Playwright, including clock handover,
      conflicting orders and reconnecting
- [ ] CHECKPOINT: multiplayer playtest with 2–3 people in one country

## Phase 13: Espionage and treason by citizens

- [ ] Secret allegiance: choose it when creating a character, or be recruited by a foreign
      handler (money, ideology, kompromat). The handler is that nation's computer
      intelligence service or its human head of state
- [ ] Clearance and access from roles: who can see what (company research, army positions,
      nuclear status, war plans)
- [ ] Covert actions: steal research for a foreign firm or state, leak state secrets (feeding
      the existing intelligence and fog of war), sabotage, insider trading, influence
      operations, recruiting others
- [ ] Traces: every act may leave evidence (offshore payments, unexplained wealth, foreign
      contacts, canary traps), shaped by tradecraft, the size of the act and the target's
      counter-intelligence budget
- [ ] Counter-intelligence against people: suspicion scores, surveillance warrants,
      informants, financial audits, player whistleblowers, journalists' investigations
- [ ] Endings: arrest, defection or exfiltration, being turned into a double agent, spy swaps
      between governments

## Phase 14: Courts and justice

- [ ] Legal systems per country from real indices: rule of law, judicial independence, jury
      or bench, common or civil law, military tribunals, death penalty, show trials
- [ ] Criminal code: treason, espionage, bribery, fraud, insider trading, tax evasion,
      sanctions evasion, money laundering, antitrust, war profiteering; sentencing
      guidelines by country
- [ ] The case pipeline in game time: investigation, charges and arrest, bail, discovery,
      plea bargaining (cooperate, name your handler), trial, verdict, sentence, appeals,
      pardon or commutation by the head of state
- [ ] Evidence and verdict odds: strength, admissibility, lawyer quality, judicial
      independence, political pressure
- [ ] Trials on screen: a court docket and live trial view, with proceedings written by
      Claude using only the case facts. Defendants choose a plea and whether to testify;
      player lawyers pick defence or prosecution strategies
- [ ] The courtroom and the cell: trials staged in a single courtroom view (bench, dock,
      witness box, gallery), and a prison-cell view for jailed characters
- [ ] Prison and aftermath: sentences in game time, limited play from prison (appeals,
      deals), asset seizure, executions only if the world rules allow, heirs inheriting what
      was not seized
- [ ] Civil courts: lawsuits between companies (research theft, breach of contract) and
      antitrust cases
- [ ] CHECKPOINT: a spy-and-trial playtest (one player runs a chip firm while secretly
      spying; another runs counter-intelligence)

## Phase 15: Citizen politics and society

- [ ] Parties, campaign donations and lobbying that move the policies heads of state set
      (tariffs, subsidies, taxes, export controls)
- [ ] Running for office: player candidates in elections, and the winner takes the
      head-of-state seat; in authoritarian states, patronage, purges and coups by officers
- [ ] Media: journalists' investigations moving reputation, markets and court cases;
      scandals
- [ ] Corruption: bribes for permits and contracts, with traces and prosecution
- [ ] Ageing, illness, retirement and death; heirs and successors; family dynasties
- [ ] Computer-run citizens act on the same rules, including spying and corruption, and
      Claude voices them in conversation
- [ ] Citizen achievements, rich list and power rankings; business and court pages in the
      Meridian Chronicle
- [ ] Final citizens balance pass and bug bash (extend the fuzzer and the UI sweep to
      characters, companies and cases)

## Statecraft (Phases 16–25)

Governing the country, not only fighting: crime and cartels, immigration, laws, society and religion,
media and propaganda, intelligence you can't fully trust (including false flags), regime change without
annexation, terrorism, and a deeper economy. The full plan is in [ROADMAP_STATECRAFT.md](ROADMAP_STATECRAFT.md).
Not started; it applies to both editions.

## Ongoing (do between phases)
- [x] Balance pass: run headless simulations and tune unit stats, economy, and AI aggression
- [x] Bug bash from FEEDBACK.md
- [x] Save format migration and versioning
