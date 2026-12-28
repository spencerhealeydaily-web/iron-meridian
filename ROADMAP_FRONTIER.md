# Roadmap: the Frontier (AGI, ASI and a multi-planetary race)

The game never ends, so the long game needs somewhere to go. After the present day comes the race for artificial general intelligence and superintelligence, and the race to settle the solar system, all while running a nation on Earth: wars, economy, elections and people put out of work by machines.

**Pacing target.** A competent player leading a major power reaches the Moon in about 3 months of game time, general intelligence in 3 to 5 months, and Mars in about 6 months. Smaller nations get there later, through alliances, trade and stolen plans. Computer countries race on the same rules: in a test year, 19 countries reached the Moon, 12 got Mars research and China was first to general intelligence.

## F1. Orders like Call of War (done, v0.75)
- [x] Ordering an army into a country you are not at war with (by right-click, drag, move mode or the long-press menu) asks "Declare war on X?". The prompt lists who will likely join them, how the world will see it (justified, betrayal or aggression), their strength and their nuclear weapons. Yes declares war and the army moves; Cancel keeps the peace.
- [x] Allies' land is passage. To attack an ally on purpose, use Ctrl + right-click or the long-press menu's "Attack". The prompt warns of betrayal, and the alliance ends.
- [x] Right-clicking another country's army also asks first.

## F2. The research tree goes on (done, v0.75)
- [x] **AI branch** (13 technologies):
  - capability: Frontier AI Models → Hyperscale Compute → Autonomous Agents → General Intelligence → Recursive Self-Improvement → Superintelligence;
  - alignment: AI Alignment Research → Interpretability and Control → Provably Aligned Superintelligence;
  - society: Retraining, Robot Taxation, Universal Basic Income, Post-Scarcity Economy.
- [x] **Space branch** (15 technologies):
  - getting there: Reusable Rockets → Orbital Stations → Lunar Landers → In-Situ Resource Use → Lunar Industry;
  - further out: Nuclear Thermal Propulsion → Mars Colonization → Asteroid Mining → Fusion Drive → Terraforming;
  - military: Orbital Warships → Drop Troops, Kinetic Bombardment, Orbital Lasers, Torch Warships.
- [x] Costs set to the pacing target.
- [x] The US and China start with frontier AI and reusable rockets.

## F3. AI and the economy (done, v0.75)
- [x] **Automation** rises toward a ceiling set by research (10% of all work up to 95%). Compute investment and open regulation make it faster; restrictive regulation caps it at half of all work.
- [x] **Gains:** income up to +60% at full automation; research ×1.5 with general intelligence, ×2 with self-improving AI, ×3 with superintelligence.
- [x] **Costs:** workers are displaced, net of the new kinds of work AI creates. That raises unemployment and inequality, angers labour and the young, and grows labour movements.
- [x] **Policies:**
  - retraining: fewer displaced, more new jobs;
  - robot and compute tax: revenue, slower adoption, unhappy business;
  - universal basic income: removes 30–60% of the political pain of joblessness and wins labour, but costs 3–6% of income;
  - compute investment, safety spending and regulation.

## F4. General intelligence and superintelligence (done, v0.75)
- [x] The first country to reach AGI or ASI alarms the world: rivals' opinion of it falls.
- [x] **Risk** grows with capability unless alignment research, safety spending and regulation contain it. Incidents escalate with risk:
  - AI sabotage: days of income lost;
  - a runaway system: weeks of income lost, stability falls, angry neighbours;
  - loss of control of a superintelligence: two months of income, stability −25, legitimacy −15, the world alarmed.
- [x] Provably Aligned Superintelligence ends the risk.

## F5. Space: a second map to claim (done, v0.75)
- [x] **Six destinations:** Earth orbit, the Moon (12 sites), Mars (16), the asteroid belt (8), Europa (5) and Titan (5). All are real places with resources: water ice, helium-3, metals, rare elements.
- [x] **Ships:** a spaceport launches transports, troop landers, warships and torch warships.
- [x] **Travel times:** Moon 3 days, Mars 30, belt 25 from Mars. The Fusion Drive cuts them by two thirds.
- [x] **Settlements:** a transport founds an outpost. It grows into a colony (needs In-Situ Resource Use) and then a city (needs Lunar Industry on the Moon, Terraforming elsewhere). Settlements yield money, research and steel.
- [x] **Space tab:** a system map showing claimed sites and fleets, a card for every site, the spaceport and fleets, and the race standings.

## F6. War in space and from space (done, v0.75)
- [x] Fleets of countries at war fight where they meet.
- [x] Troop landers seize enemy settlements whose garrison and orbital defenses they beat, once the orbit is clear. Landing on a country you are not at war with brings up the declare-war prompt.
- [x] Kinetic bombardment: warships in Earth orbit strike enemy provinces on Earth (units and buildings), one strike every 3 days.
- [x] Orbital laser platforms add a missile-defense level on Earth.

## F7. Computer countries in the race (done, v0.75)
- [x] **Research:** space powers (countries with real programmes today, or rich ones) put AI and Space in their research rotation.
- [x] **Space:** they build spaceports and settle the best free sites, with a programme sized to their economy. In war they build fleets and landers, take enemy settlements and strike from orbit.
- [x] **AI policy:** they fund compute, retrain and pay a basic income when displacement bites, and fund safety when risk rises.
- [x] **Gemini reviews** see each country's place in both races and can order space and AI-policy actions; the rulebook tells them how.

## F8. The Frontier as a second base (done, v0.76)
- [x] **A separate game beside Earth,** like a builder base: the planet button in the top bar switches between Earth and the Frontier. Earth keeps running while you are away, and a player who only wants Earth can ignore the Frontier for good.
- [x] **Surface maps** (`frontmap.js`): hex maps of the Moon (32 regions), Mars (40), the asteroid belt (14 asteroids linked by transfer hops), Europa (15) and Titan (16), split around real named features at their real latitude and longitude. Terrain (plains, highlands, craters, canyons, polar ice, hydrocarbon seas, asteroids) sets defence and movement.
- [x] **Its own economy** (`frontwar.js`): materials and water ice. Habitats, mines, ice mines, helium-3 extractors, fabricators, landing pads, comms relays and defence batteries. Supply runs turn Earth money into materials at a landing pad. Crews drink water ice; without it they sicken.
- [x] **Forces** grounded in the research below: crewed troops, robot rovers, drone swarms, railgun batteries, point-defense lasers, AI command nodes and, after superintelligence, autonomous assault frames.
- [x] **Call of War controls:** drag, zoom, click to select, right-click to move or attack; moving into a nation at peace asks whether to declare war.
- [x] **Rules of engagement:** human in the loop, on the loop (default) or full autonomy.
- [x] **Computer countries** build, supply, raise forces, expand into free regions and attack rivals on the same world. Gemini reviews can order supply runs and set the rules of engagement.

## Research: what war looks like when the Frontier opens
The design follows the evidence of 2026, not science fiction that writes soldiers out.
- **Machines give the mass, and the front is a kill zone.** In Ukraine, ground robots now carry supplies, evacuate the wounded and increasingly attack; Ukraine contracted about 25,000 of them in the first half of 2026 and aims for robots to carry all front-line supplies. Drones see everything within 15 to 40 km of the line and hit what moves. In the game: rovers and drone swarms are cheap and fast, swarms hit hardest, and point-defense lasers and defence batteries (counter-drone) blunt them.
- **People still take and hold ground.** The same reporting is consistent: robots reduce the infantry needed but do not replace it; soldiers are still needed to clear positions and hold ground. In the game, only crews can capture a region (until superintelligence brings autonomous assault frames); drones wear a garrison down but cannot claim it.
- **AI orchestrates.** Sensor networks and AI targeting tie the machines together. In the game, an AI command node lifts every autonomous unit with it (+25%, +50% with superintelligence) and a comms relay keeps them linked.
- **Humans keep judgement over force, by policy.** US policy (DoD Directive 3000.09, 2023) requires that autonomous weapons let commanders exercise "appropriate levels of human judgment over the use of force". Scholars argue the speed of autonomy will strain that rule. In the game, the rules of engagement trade speed and punch against mistakes that anger democracies and raise AI risk.
- **Why the Moon matters.** Military writing on cislunar space points to the Lagrange points, the lunar water ice (fuel and radiation shielding) and the advantage of launching from the Moon's shallow gravity well, while others argue keeping people alive in space is too costly for military presence. In the game: ice regions double ice output, helium-3 pays Earth, and crews are costly and need life support.

## F9. Command from the stars (done, v0.77)
- [x] **The Frontier opens on the solar system** (EVE-style): the Sun, the planets and moons moving with game time, the asteroid belt, the Earth–Moon L5 point, every fleet in flight and every flagship. Ownership shows as coloured arcs round each world. Earth stays the home map.
- [x] **A flagship you command from:** commission it at a spaceport and send it between worlds by right-clicking them. The voyage takes real game days and the stars drift while it is under way. Where it is, your forces fight better (+10% to +30%) and buildings and stations go up faster. Research refits it: command corvette, cruiser, torch carrier, world-ship, starship.
- [x] **Stations:** habitat rings (from Orbital Stations) and O'Neill cylinders (new research) in Earth orbit, at L5 and in orbit round each world where you hold ground. Built from Frontier materials and money, they fill with people, pay and research.
- [x] **Visible colonies:** claimed regions show domes, towers, solar fields, mines, ice rigs, helium-3 crawlers, factories, landing pads, relays, turrets and scaffolding, joined by roads, growing with the settlement.
- [x] **Near-Light Drive** (new research): transits are about seven times faster; the flagship becomes a starship.
- [x] **Computer countries and Gemini reviews** commission flagships, move them to where the fighting or their colonies are, and build stations.
- [x] Earth's map views fold away behind a Show/Hide button.

## F9b. Earth and orbit together (done, v0.78)
- [x] Troop landers in Earth orbit drop infantry onto enemy provinces (Space tab, "Earth from orbit").
- [x] Space-Based Solar Power (+3% income); Space Elevator (supply runs ×2, stations −30%).
- [x] Orbital Recon Network: with a fleet or station in Earth orbit, every enemy province is in sight (fog of war, spy.js).
- [x] Anti-satellite fire on enemy ships in Earth orbit.

## F10. Law in space (done, v0.78)
- [x] Three regimes put to UN votes: the Outer Space Treaty (default), peaceful use only (arming the Frontier or striking from orbit is a breach that costs opinion everywhere), property rights (settlements pay 25% more; countries without a space programme resent it).
- [x] Disputed borders: claiming a region next to a non-ally's costs their opinion.
- [x] Joint colonies with allies; settlements traded in deals (negotiate.js "Add settlement").

## F11. Life after superintelligence (done, v0.78)
- [x] Policies in the AI tab: rights for AI minds, AI in government, human augmentation (Brain-Computer Interfaces), a four-day week.
- [x] The owners of AI pull away (their share of income is shown; augmentation widens inequality).
- [x] Anti-machine protests where joblessness is high and there is no basic income.

## F12. The outer system (done, v0.78)
- [x] Venus cloud cities (Venus Cloud Cities research) and Ganymede, Callisto and Enceladus (Outer Moons Expeditions), with surface maps of real features, on the system map and in the Space tab.

## F13. AI arms control (done, v0.78)
- [x] A pause on superintelligence: members cannot research self-improving AI or superintelligence, compute is capped, inspections catch cheats; leaving angers members. The AI leader joins only if worried.
- [x] Sabotage of rivals' data centres (traced back sometimes). AI Diplomats research: smarter negotiators get better deals.

## F14. Other stars (done, v0.78)
- [x] The Beyond view: the Sun and six real nearby stars (Alpha Centauri, Barnard's Star, Wolf 359, Epsilon Eridani, Tau Ceti, TRAPPIST-1) with their known or likely worlds.
- [x] Interstellar probes survey a star; colony ships built at an O'Neill cylinder settle its worlds. Orders travel at light speed, so colonies run on standing orders (grow, industry, science). Voyage times are compressed for play.

## F15. Faster than light (done, v0.78; speculative physics, flagged in game)
- [x] Warp Field Theory, then Jump Gates: two days between gated systems, orders arrive at once.
- [x] Ungated colonies drift apart and may declare independence; a gate lets you try to win them back.

## F16. Other universes (done, v0.78; science fiction, flagged in game)
- [x] The Brane Drive: arks built at an O'Neill cylinder cross into generated universes, each with its own physics (stronger gravity, long-lived stars, bright dark matter, thin matter, faster light) that changes what its worlds pay and discover. They settle themselves once the ark arrives.

## The war room look (done, v0.79)
- [x] The Frontier is shown as holograms on the war-room table of your flagship (or your O'Neill cylinder): glass panels, scanlines, corner brackets and a readout of where you are watching from.
- [x] Surfaces are drawn as provinces like Earth's, smooth shapes around the real features, with elevation contours and a projection grid instead of hexes. Ground you hold glows in your colour.
- [x] Colonies are visible: a beacon when zoomed out; zoomed in, domes, then a spire, then towers, ringed by everything built there (habitats, mines, ice rigs, factories, pads, relays, turrets, the new medical centers) and solar fields, joined by roads.
- [x] Settlement is like early Earth: crews can found an outpost in any free province they can walk to, not only next to their own; what you build grows the colony (houses and hospitals bring settlers; enough buildings make a colony, then a city).

## F17. War among the stars (done, v0.79)
- [x] Warships and landers sent to other stars with sealed orders (attack, blockade, escort); they cannot be recalled.
- [x] Colony defences that grow with population, and a "defend" standing order.
- [x] Battles at a star, landings that seize enemy or breakaway colonies, blockades that stop a colony's output.
- [x] Breakaway branches arm themselves and raid their old masters; they can be retaken by force.
- [x] News from far stars reaches each country only at light speed (at once through a gate); the Beyond view shows how old the last report is.

## F18. Maps for new worlds (done, v0.79)
- [x] Every star-colony world and every world in another universe gets a surface map, generated by world type (ocean world, tidally locked world, super-Earth, ice world, desert world), with the same game as the Moon and Mars.
- [x] A universe's physics changes the rules on its worlds (stronger gravity slows movement and costs more to build; thin matter makes building cheaper; faster light speeds movement).
- [x] Beyond › star › world navigation with a way back; maps are rebuilt from the save.

## F19. AI leaders who plan the long road (done, v0.79)
- [x] Every space power keeps a long-term plan (stars to reach, space-law stance, the AI pause) and its officials are held to it; Gemini reviews can write it ("long_plan").
- [x] Their catalogue has colony ships, gates, arks, star fleets, standing orders and joint colonies; their briefings show the race beyond Earth, their own colonies and, through spies, rivals' plans.
- [x] Allies invite you into joint colonies; losing enemies offer a settlement for peace.

## Next — implemented on Frontier review branch
- [x] Space combat you can watch: fleet battles drawn on the system and star maps. Recorded actual encounters appear immediately in the solar system and only when intelligence arrives in the distant-star view; reduced motion is supported.
- [x] Trade between worlds: shipping lanes, cargo and piracy. Recurring solar-system freight contracts reserve a transport and optional escort, load paid cargo, advance on campaign time, face hostile fleet interception and return reserved vessels when canceled. Interstellar commercial freight is not introduced by this release.
- [x] Your flagship's own war room as a scene you can walk around. A walkable command deck with collision and functional solar, long-range, fleet and status consoles is accessible from the commissioned flagship.

Verification (2026-12-28): [GitHub Actions 52314533512](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52314533512) passed full Node/USA, Haiti and the Chromium Frontier player flow. Focused regressions: `fleetBattle.test.mjs`, `flagshipRoom.test.mjs`, `spaceTrade.test.mjs`. Tested revision `18b6f9f`; production publication pending review-branch reconciliation.
