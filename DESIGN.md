# War — Design (formerly Iron Meridian)

A Call of War-style grand strategy game set in the present day. Single player against AI
nations on a real world map. It never ends: there is no "conquer the world" win
condition, and peace that holds for years of game time is a valid way to play.

## Pillars

1. **Feels like Call of War.** Click provinces on a big map, build, recruit, drag armies
   across borders, and watch them move in real time.
2. **Modern depth.** Drones, cyber, satellites, missile defense, carrier groups, and nuclear
   weapons with real deterrence logic.
3. **Diplomacy first.** Every AI nation is a character. You can write to any nation in your
   own words, and Claude decides how that nation responds: accept, counter, ignore,
   threaten, or attack. It weighs the situation, the nation's personality, and its memory
   of you.
4. **No time gates.** Research is bought with research points produced by your economy and
   budget, so you unlock techs as soon as you can afford them. Construction and recruitment
   take short real times and can be rushed with money. There is no premium currency.
5. **Endless world.** Real-time clock with catch-up. When you come back, the world has
   moved on, and you get a "while you were away" briefing.

## Starting options

Any real sovereign nation (about 186) is playable. Two are featured:
- **United States:** a realistic superpower with a huge economy, global alliances, a
  nuclear triad, and many commitments.
- **Haiti:** start from almost nothing (tiny economy, no real army). Grow through
  development, trade, and diplomacy.

## Map

- Natural Earth admin-1 provinces (about 2,800), with tiny ones merged into regions. The
  projection is Natural Earth.
- Province stats: population and GDP are split from the country's real totals, weighted
  by real city populations and area.
- Land adjacency comes from shared borders. Sea routes link coastal provinces up to about
  1,100 km apart, and remote islands always get at least two routes.
- Built by `tools/build_map.mjs` → `game/data/world.json`.

## Time

- Time runs on the real clock (US Eastern): 1 real hour = 1 game hour, no speed control or pause (v0.84). Armies march, fight and take ground 5x faster than real life (`PACE`).
- The sim ticks every game hour. Catch-up runs the missed ticks on load. During catch-up
  the AI uses rule-based decisions. Claude-driven decisions resume once the player is
  back.

## Economy

Resources: **Money** ($B), **Manpower**, **Steel**, **Oil**, **Uranium**, and **Research
Points (RP)**.
- Province output scales with GDP, population, buildings, stability, and occupation
  status. Steel, oil, and uranium come from real producer countries.
- Budget sliders: Military / Research / Development / Welfare.
  - Research → RP.
  - Development → GDP growth (this is how Haiti grows).
  - Welfare → stability.

## Buildings (per province, levels 1–3)

| Building | Effect |
|---|---|
| Industry | more money and steel |
| Infrastructure | faster movement, higher GDP growth |
| Hospital | troops heal faster here |
| Fortifications | defense bonus |
| Research Lab | more RP |
| Air Base | needed to base and launch aircraft and drones |
| Naval Port | needed to build naval groups |
| Missile Silo | stores and launches missiles |

## Units

| Unit | Notes |
|---|---|
| Infantry | |
| Mechanized | |
| Armor | |
| Artillery | |
| Air Defense | |
| Special Forces | |
| Fighter Squadron | |
| Strike Drones | |
| Bomber Wing | |
| Naval Group | |
| Submarine | |

Units have HP and soft, hard, and air attack values and defense. Armies are stacks of
units. Combat resolves every tick in contested provinces. Healing is faster in your own
provinces and much faster with hospitals.

## Terrain and environment (player directive, 2026-12-03)

Terrain is a real obstacle that has to be engineered through, not a speed multiplier.
Moving armor across the Dolomites should be an **operation**: you research the means,
build the equipment and infrastructure, pay for it, and spend days doing it, and the
enemy can catch you halfway. Whenever a feature touches the environment, ask "what would
a real army actually have to do here?" and model that, not "-30% speed".

- **Real terrain data per province and per border crossing.** Elevation and relief, slope,
  rivers and their width, forest and jungle, desert, marsh, permafrost and ice, and urban
  areas, all drawn from real geographic data. Mountain borders carry real named passes
  (Brenner, Khyber, Simplon, Salang, Torugart and so on), each with altitude and existing
  roads, rail, or tunnels.
- **Hard limits by unit class.** Infantry and special forces can cross high mountains on
  foot, slowly and with losses. Tanks, mechanized units, and artillery cannot cross where
  there is no road, bridge, or tunnel. Without the right engineering, the route simply
  doesn't exist for them.
- **Crossings are operations.** Example: armor over a high pass with no road takes
  - research: mountain engineering, cable cars and ropeways, heavy cranes, pulley and
    winch systems, heavy-lift helicopters;
  - built equipment: engineer battalions, crane and winch rigs, a staging depot on each
    side;
  - a multi-stage, multi-day operation: survey, set up staging, haul units across in
    batches, descend, reassemble. It costs steel, oil, and money, and the units in transit
    are exposed and can be struck, sabotaged, or trapped.
- **Rivers.** Bridges are real assets that can be blown up. Crossing without one takes
  pontoon bridges, amphibious vehicles, or an assault crossing under fire.
- **Infrastructure you build lasts.** Military roads, bridges, tunnels, and railways built
  for a crossing stay on the map, speed up later crossings and trade, and can be bombed,
  sabotaged, or captured.
- **Climate, weather, and seasons.** Winter closes high passes, monsoon mud stops
  vehicles, desert heat and sand wear out equipment, and cold causes frostbite losses
  without the right gear. These come from real latitude and climate.
- **Supply.** Fuel, ammunition, and food have to flow along routes through this terrain.
  Units cut off or at the end of a long mountain supply line lose strength.
- **The AI respects it too.** AI nations plan crossings, defend passes and bridges, and
  blow bridges when they retreat.

## Nuclear

- The nine real nuclear states start with approximate real arsenals. Other nations can
  research a nuclear program, but that has diplomatic costs.
- Delivery systems: silo ICBMs, SLBMs (survivable second strike), and bombers.
- Missile defense tech gives an interception chance.
- An impact causes population loss, destroyed buildings, wrecked units, and long-lasting
  fallout. Every nation's opinion of the attacker drops sharply, and sanctions follow.
- The AI weighs deterrence: nuclear-armed targets are far less likely to be attacked, and
  a nuclear strike against a nuclear power usually draws retaliation.

## Diplomacy

- Opinion runs from -100 to 100 between every pair of nations.
- Treaties: Non-aggression pact, Trade agreement (income bonus for both), Military access,
  Defensive alliance, Ceasefire, and Peace.
- Actions: Declare war, Sanctions, Aid (gift money), Demand (provinces or money), and
  Ultimatum.
- Initial world: real blocs (NATO, CSTO, etc.) and approximate real tensions.
- **Claude AI** (artifact `sample` capability) does three things:
  - reads player messages and proposals and returns a reply in the nation's voice plus
    structured decisions (accept or reject, opinion change, counter-offer, war);
  - runs periodic strategic reviews for nations engaged with the player;
  - writes unprompted messages (warnings, offers, threats).

  If Claude is unavailable, a rule-based fallback takes over.

## Saving

Saves use the artifact `db` capability under the player's private path, with
gzip+base64 state. The browser's localStorage is the fallback. The game autosaves every
few minutes and on tab hide.

## Code layout

```
game/index.html      UI shell and styles
game/js/data.js      static tables: units, buildings, techs, blocs, nukes, resources
game/js/state.js     new game, save and load
game/js/sim.js       pure simulation (no DOM; runs in Node for tests)
game/js/ai.js        rule AI and Claude-driven diplomacy
game/js/map.js       canvas renderer, camera, picking
game/js/ui.js        panels, modals, start screen
game/js/main.js      bootstrap, loop, catch-up
game/data/world.json map and country data
tests/sim.test.mjs   headless simulation test
tools/               data build scripts
```

## Seas

The oceans are a grid of about 3,500 sea zones, each roughly 400 km across and named after
the real sea it lies in.
- **Fleets** sail zone to zone and can hold a zone.
- **Armies** cross on transports from the coast at about 380 km a day. They can't fight
  back at sea, and they can't linger there.
- **Straits and canals** (Bosporus, Danish Straits, Suez, Panama, Hormuz, Bab-el-Mandeb)
  are the only ways between some seas, so they are natural choke points.
- **Enemy warships** in a zone stop convoys and blockade it, cutting supply by sea through it.
- **Carrier strike groups** (Carrier Strike Groups tech) launch air strikes every hour on
  enemy forces on coasts within reach of their zone, and on ships in the zones next to it.
  Coastal air defense and fighters shoot back.
- **Submarines** are hidden: ships and convoys sail on into them without stopping. They strike
  twice as hard in the first six hours of a sea battle, and aircraft find them hard to hit.
- **Blockade:** an enemy warship off one of your ports shuts it. Up to a quarter of a
  nation's income rides on sea trade, so it loses that in proportion to the ports shut, and
  its trade treaties are worth less.

## Air war

Air wings stay at a base in your or allied territory and fly missions within range: fighters
about 1,300 km, drones 900 km, bombers 4,500 km. Missions resolve every hour.
- **Patrol** intercepts enemy aircraft over a province and its neighbours.
- **Air superiority** sweeps the sky. The side that dominates it gets +15% in the ground
  battles below, and the other side −10%.
- **Strike** bombs enemy forces in a province.
- **Interdiction** halves enemy movement through a province, wears down armies on the
  move, and doubles the cost of enemy supply through it.

Air defense and enemy fighters make strikes costly. Moving a wing to a new base ends its mission.
- **Drone swarms** (Drone Swarms tech) and **loitering munitions** (new Loitering Munitions
  tech) are cheap, truck-launched air units that need no air base.
  - A swarm striking a province saturates its air defense, so everything on its side striking
    there gets through better. It wears itself out as it strikes.
  - Each loitering munition on a strike hunts one high-value target and is used up. Air
    defense comes first, then artillery and armor.

## Missiles

Conventional missiles are built into a national arsenal and fired from any province you hold
at an enemy province in range. A missile can be aimed at the forces there or at its
infrastructure (air bases, ports, silos, industry, forts).

| Missile | Range | Speed | Stopped by |
|---|---|---|---|
| Cruise | 2,000 km | arrives in 2 hours | air defense, easily |
| Ballistic | 2,500 km, or global with Ballistic Missiles | arrives in 1 hour | mostly missile defense |
| Hypersonic | 3,500 km | arrives at once | almost nothing |

Each province's coverage depends on its owner's (and allies') Air Defense units within
300 km, plus national Missile Defense. The Air defense map mode shows this coverage, and
each province panel lists the exact odds.

## Negotiation

Any government can be offered a deal of several items. Each side can put in money, steel,
oil, uranium, provinces (never a capital) and technology, and both sides can agree treaties
(or peace) in the same deal. While you build the offer, the panel shows how the other
side's advisers see it: likely acceptable, or short by about $X.

With Claude, their leaders accept, refuse, or come back with a counter-offer that changes the
items. Counter-offers are checked against what each side actually has before you can accept
them. Without Claude, a rule model values the deal in days of the other side's income:
- giving up its own homeland costs heavily;
- treaties it doesn't want have to be paid for;
- goodwill or grudges count too.

The rule model's counter-offers ask for the shortfall in money or goods.

## The world acts on its own

The computer nations deal with each other every week:
- **Opinions shift.** Fighting someone's ally makes enemies, and a shared enemy makes friends.
- **Blocs change.** Alliance blocs (NATO and CSTO to start, plus the EU as a trade bloc)
  take in threatened, friendly neighbours. They lose members who fall out with the leader or
  fight a lasting war with a fellow member, and they dissolve when too few remain.
- **New pacts form.** Nations that fear the same stronger neighbour form a new security pact
  against it.
- **Demands are made.** Strong nations make ultimatums to weak, hostile neighbours, who pay
  up or defy them.
- **Governments speak publicly.** They issue warnings, peace demands and declarations of
  friendship.

All of this, and every war and peace, goes into the **World news** tab. The tab also lists
the blocs and has an intelligence briefing button: Claude writes a short digest of what
matters for you, or the top stories are listed when Claude is off.

## Leaders

Every government has an outlook: **hawk**, **dove**, **opportunist** or **isolationist**.
Where the real government is well known, it starts with a matching outlook; otherwise the
outlook is drawn by lot. The outlook scales how readily the AI:
- goes to war (opportunists pounce on weak or distracted targets);
- makes peace;
- signs treaties and joins blocs (isolationists also drift out of them);
- spends on the military;
- prices peace in a deal.

Leaders change in three ways:
- An invaded dove or isolationist government may give way to a hawk (a rally around the flag).
- A long war that is going badly brings down a hawk.
- Democracies hold elections every four years. Stability and a winning war keep the
  incumbent; a losing war elects a dove.

Changes appear in the world news, and the diplomacy panel shows each nation's leader and
next election. Claude's leaders see their own outlook in their profile.

## United Nations

The Security Council is the five permanent members (with veto) and ten elected members,
drawn every two years. A Council resolution needs nine yes votes and no veto; a General
Assembly vote needs a simple majority. Votes stay open for three days.

| Resolution | Body | Effect if it passes |
|---|---|---|
| Condemnation | Assembly | World opinion of the target falls; its stability dips |
| Ceasefire | Council | Both sides are called to stop. Computer governments mostly comply (doves readily, hawks rarely). Defying it for 30 days brings a sanctions vote on the aggressor |
| Sanctions regime | Council | Members cut trade with the target and its income falls 15%, for 180 days |
| Peacekeeping | Council | Blue helmets on a border after a war, for 180 days. The AI won't attack across the line unless led by a hawk; anyone who does faces world outrage and a sanctions vote |

Computer nations table condemnations and ceasefire demands after wars of aggression, and
peacekeeping after long wars end. Nations vote by alliances, opinion, and their leader's
outlook. The player can table any resolution and vote in the Assembly, and in the Council
when they hold a seat.

## Espionage and the fog of war

You see foreign forces in detail only near your own ground and armies, or with Recon
Satellites, or with a spy network of 40 or more in that country. Elsewhere a force shows only
as an unidentified "?" counter.

**Spy networks** (0–100) grow while you fund them ($0.2B per recruiting drive). They decay
slowly and are worn down by the target's counterintelligence. A network of 30 tells you the
target's arsenal.

**Operations** need a minimum network, cost money, and can fail:
- sabotage industry;
- burn fuel depots;
- stir unrest;
- steal technology.

A failed operation is likely to be uncovered (a successful one rarely is). An uncovered plot
is public news: the target's opinion of you falls by 25 and the network is rolled up.

**Counterintelligence** comes from Cyber Defense research and from funding. Computer nations
spy on their rivals and enemies too, including you.

## Cyber warfare

Nations with Cyber Defense research can attack another nation's networks, in war or peace:

| Target | Effect | Lasts |
|---|---|---|
| Power grid | income −10% | 5 days |
| Banks | 2% of the treasury lost (up to $5B), income −5% | 5 days |
| Military comms | its forces fight at −15% | 3 days |
| Logistics | supply costs +50%, armies move −20% | 4 days |

- **Success:** depends on offense (Cyber Defense, Cyber Offense, Advanced Persistent Threats)
  against defense (Cyber Defense, Hardened Networks, funding).
- **Cooldown:** each kind of attack has a few days' cooldown per target.
- **Attribution:** attacks can be traced back, failures more often. Attribution costs opinion,
  more in peacetime, and makes the news.
- **AI:** computer nations attack their enemies and, with Cyber Offense, sometimes bitter rivals.

## Home front

Stability moves toward a target built from several parts:
- welfare spending and research perks;
- wars and war weariness;
- sanctions (and UN regimes), blockades, and occupied homeland;
- debt, protests, and an election mandate or a hostile parliament.

The Nation tab lists each part. **War weariness** grows while at war, faster with losses and
occupied homeland, and fades in peace.

**Protests:** below 35% stability, protests break out in the largest cities and cut their
output by 30%. Below 20% they become riots: output falls by half and GDP shrinks.

**Elections:** democracies vote every four years, including the player's. Approval comes from
stability, war weariness and the treasury.
- A win gives a mandate: +6 stability for six months.
- A loss gives a hostile parliament: −15 stability at once, then −6 stability and −10%
  research for six months.

**Coups:** unstable autocracies (below 20%) risk a coup, more so when losing a war. A
computer nation gets a new junta. For the player, a coup purges a fifth of the army and
loots the treasury.

## Peace deals

A peace treaty is negotiated like any other deal. Conquered provinces stay with whoever
holds them unless the deal returns them. The losing side can also give:
- **Puppet status:** it pays 8% of its income as tribute, follows its master into every
  war, and cannot start wars of its own. It may break free when it grows stable and strong
  relative to its master.
- **Reparations:** 5–30% of its income for a year.
- **Demilitarized zones:** border provinces where its armies may not stand for two years.

A side that is being routed (much of its homeland occupied, or far weaker) values ending the
war highly and accepts harsh terms. Computer nations impose terms on each other too:
reparations after a clear defeat, or puppet status after a rout.

## Nuclear strategy

**Doctrine.** Each nuclear power declares one of three doctrines, and computer nations read
it when deciding whether to attack:
- **No first use** (China, India): it will never strike first. A conventional attack on it
  is less risky (deterrence 0.5), and adopting it raises world opinion.
- **Flexible response** (most powers): it may strike first if losing badly (deterrence 0.9).
- **Launch on warning** (North Korea): it fires back the moment missiles are detected,
  before they land (deterrence 1.0). Adopting it lowers world opinion, and a false alarm
  can trigger a launch.

A much larger arsenal weakens the deterrence an attacker feels. The player picks a doctrine
in the Nuclear tab and can change it every 180 days.

**Early warning.** Each launch is detected with a chance of 30%, plus 40% with Early
Warning Radar and 25% with Early Warning Satellites.
- An undetected strike gets little interception (missile defense at 40%) and can't trigger
  launch on warning.
- Nuclear powers facing a nuclear rival get occasional false alarms. More sensors mean more
  alarms, though satellites filter many out.
- A computer power under launch on warning may fire on a false alarm.
- When the player gets a false alarm, the game pauses on a choice: retaliate or stand down.
  Satellites hint that it is false. Under launch on warning, staying silent for two hours
  means the missiles fly.

**Second strike.** Warheads are based where there is capacity, filled in this order:

| Basing | Capacity | Share that survives a first strike |
|---|---|---|
| Missile submarines at sea (Sea-Launched Deterrent) | 16 per sub on patrol | 95% |
| Road-mobile launchers (new research) | grows with the size of the homeland | 80% |
| Silos | 20 per silo, plus 30 with Ballistic Missiles | 25%, or 60% with Hardened Silos |
| Stored, at the capital | whatever is left | 10% |

Strikes on silo provinces or the capital destroy warheads on the ground. The surviving
warheads are the nation's **secure second strike**:
- An arsenal with a small secure second strike deters less.
- A hawkish power with a far bigger arsenal may try a disarming first strike on a nuclear
  enemy that has no secure second strike.

**Escalation ladder.** Each pair of nations climbs five rungs:
0. Conventional war
1. Nuclear alert
2. Tactical use (battlefield weapons on the forces in a province: armies shattered, the city
   mostly spared, smaller world outrage)
3. Strategic strikes on military targets
4. Strikes on cities

Computer leaders answer at a rung of their choosing:
- by default tit for tat;
- hawks and launch-on-warning states one rung higher;
- doves often sue for peace, as does an outgunned power with no secure second strike.

When the player orders a nuclear strike and Claude is on, the target and its nuclear-armed
allies first decide their answer with Claude: none, tactical, military targets, cities, or
peace. They also issue a public statement.

**Nuclear winter.** Strategic hits put soot into the stratosphere: 1 per warhead on a city of
over a million, 0.4 elsewhere, 0.1 for tactical weapons. Soot clears slowly, over years.
- Past 20 soot, every nation's money, steel and oil output shrinks, down to 40% at worst.
- Stability falls by up to 15.
- The map darkens.
- The news marks the thresholds: darkening skies, a deepening winter, then global famine.

**Non-proliferation.** Every nation is in the NPT except India, Pakistan, Israel and North
Korea.
- **Secret programs:** a member that starts a nuclear program keeps it secret.
- **Exposure:** IAEA inspections every 90 days may uncover it (more likely with a large
  uranium stock), and so may a foreign spy network of 50 or more.
- **Consequences:** an exposed program costs −20 opinion everywhere and brings a UN sanctions
  vote. Leaving the NPT makes a program public, at a smaller opinion cost, but it still brings
  the sanctions vote.
- **Computer programs:** threatened, unarmed computer nations (hawks especially) sometimes
  start one. A program that survives 18 months tests a bomb.

**Arms control.** Two nuclear powers can include an **arms cap** (freeze both arsenals) or an
**arms reduction** (cut 30%) in a deal.
- Production stops at the cap, and cuts dismantle warheads toward it. Warheads cost upkeep,
  so cuts save money.
- Signing raises world opinion of both sides.
- Inspectors verify every 60 days. Computer hawks that distrust the other side may cheat; a
  side caught over its cap ends the treaty, and the other side's opinion of it drops by 25.
- Doves welcome these treaties, hawks resist them, and the smaller arsenal is keener.

## Economy

**World market.** Steel, oil and uranium trade at world prices.
- **Prices** follow world supply against demand (war eats steel; net buying counts). Oil
  rises when producers are at war, and all prices rise with blockades. Prices are smoothed
  day to day.
- **Trading:** nations buy at +6% and sell at −6%.
- **Volume:** daily trade capacity grows with the economy. Blockaded ports cut it, and a UN
  sanctions regime shuts a nation out entirely.
- **Computer nations** cover shortages and sell big surpluses.
- **Deals** value goods at today's price.

**Development paths.** A nation can commit to one path of growth:
- **Tourism:** up to +15% income in peace and stability, more for coastal nations. War
  reverses it.
- **Manufacturing:** +40% steel, faster growth with trade partners, and cheaper factories.
- **Tech hub:** +35% research, +50% from labs, and stronger cyber defense.
- **Resource extraction:** +60% oil and uranium, +30% steel, and a little less stability.

Benefits mature over two years and are largest for small economies (×1 under $300B a year,
×0.6 under $2T, ×0.35 above). A nation can switch every two years. Computer nations choose
by their endowment: oil or uranium for extraction, wealth for a tech hub, a coast for
tourism, and manufacturing otherwise.

**Debt and credit.** Nations borrow at a rate set by their credit rating (AAA to D), which
falls with debt against GDP, instability, wars, defaults, and an empty treasury. Interest is
paid daily, and lenders stop at about 90% of GDP.

**Default:** a nation that runs out of money with debts it cannot service defaults. Half the
debt is written off, but it is shut out of the markets for a year and stability falls 20.

**IMF:** before that point, the IMF offers about 10% of GDP at 1% for a year, on conditions:
- welfare capped at 5%;
- no new recruitment;
- some stability lost to austerity.

Computer nations borrow when short, accept the IMF when broke, and repay when flush.

**Energy.** Every economy burns oil in proportion to its output: 0.6 units per $1B a day.
Renewables and nuclear power cover part of that demand:
- Renewable Grid +10%, Grid Storage +10%, Next-Generation Nuclear +15%;
- Wind and Solar farms (a building) up to +50% more, scaled to the size of the country;
- 90% at most in all.

A nation that runs out of oil has an energy shortage: up to −20% output and −10 stability.
It lasts until oil is bought or produced. Oil-importing computer nations buy on the market
and build farms.

**Population.**
- **Growth:** populations grow weekly, faster in poorer nations (0.3% a year for the richest
  tier up to 2.4% for the poorest). Instability, battles, fallout and nuclear winter slow it,
  and a growing population adds some GDP.
- **Migration:** people leave poor or unstable nations for richer, stable neighbours or allies.
- **Refugees:** civilians flee provinces where battles are fought, 1.5% a day. Half head to
  safe ground at home, and the rest go to the most welcoming peaceful neighbour. Hosts pay
  to shelter them and lose stability (up to −8). Refugees go home, 2% a day, once their
  country is at peace.

## Research

There are 147 techs in eight branches: Land, Engineering, Air, Sea, Strategic, Economy,
Society (medicine, diplomacy, civic life) and Intel. Besides the unlocks, techs carry small
generic effects:
- attack and strength by unit class or type;
- army speed;
- income, steel and oil output, research and development growth;
- stability, healing and population growth;
- upkeep and building costs;
- missile defense, cyber offense and defense, and covert operations.

The Research tab opens on a zoomable graph: one band per branch, columns by depth, lines to
prerequisites. Drag to pan, scroll to zoom, and tap a tech to buy it. A list view is still
available.

**Unit upgrades.** Research raises the level each unit type can reach, from 0 to 3. Each
level gives +10% attack and −8% damage taken. New units arrive at the current level, and
units already in the field can be refitted for a quarter of their price per level. A refit
must happen in friendly territory and out of battle. Computer nations refit in peacetime.

**Technology flows.** A tech is cheaper to research when allies or trade partners already
have it: −15%, or −25% when three or more do.
- **Between computer nations:** allies share techs, and trade partners sell them, every week.
- **Deals:** technology can be traded in any negotiated deal.
- **Theft:** spies can steal a specific technology you choose (network of 60+).

**Late tech.**
- **AI-Assisted Command:** +8% attack for all forces and +5% army speed.
- **Directed-Energy Air Defense:** lasers raise cruise-missile interception by a quarter and
  make air defense 60% deadlier to drones, swarms and loitering munitions.
- **Military Space Constellation:** reveals every army, adds 10% launch detection, and gives
  air and artillery +5%.
- **Anti-satellite strikes** (in war, $2B): the target loses its satellites' benefits for
  60 days (overhead intelligence, early-warning satellites, the constellation). The debris
  angers everyone. With Resilient Satellites, 60% of such strikes fail.

## World events

`game/js/events.js` runs weekly (`weeklyEvents`) and rolls for events the player doesn't control.

- **Natural disasters** happen about 0.8 times a week worldwide, each in a province of over
  200k people that fits the hazard:
  - earthquakes in seismic countries;
  - hurricanes on coasts inside the real cyclone basins;
  - floods along rivers;
  - droughts in dry steppe or desert below 40°;
  - wildfires in mid-latitude forest.

  Severity is 0.3–1. A disaster kills people (quakes hit hardest), cuts that province's GDP
  by up to 15%, and severe ones damage infrastructure. The country loses 3 stability for a
  month. Friendly nations may send relief money (+3 opinion).
- **Pandemics** have a 0.3% weekly chance to start in a mid-tier or larger nation. They
  spread to neighbours and trade partners (18% a week each) until a vaccine arrives after
  220 days, or 140 if anyone has advanced medicine. A hit nation loses up to 8% of its
  income, some stability and a little population. Medical techs and public health cut all
  of this.
- **Global financial crises** have a 0.4% weekly chance and last 90–180 days. They cost 6% of
  income (×1.4 for debtors), 3 stability, and +2% on borrowing rates.
- **Revolutions:** a computer nation below 15 stability has a 2% weekly chance of a
  revolution. It brings a new leader personality, stability resets to 45, and each alliance
  has a 50% chance to break.
- **Surfaces:**
  - `eventLoss` feeds the income multiplier;
  - `eventStab` shows as "World events" in the stability breakdown;
  - the World tab shows active events and has an "event" news filter.

## Chronicle

`game/js/chronicle.js` files "The Meridian Chronicle", a monthly world review.

- **When:** on the first day of each month, `chronicleDaily` compares a snapshot taken at the
  start of the month with the world now. The first entry covers the opening weeks; a review
  needs at least 20 days.
- **Facts** (`gatherFacts`):
  - wars declared, peace deals and nuclear news;
  - the top three provincial gainers and losers;
  - nations wiped out;
  - politics, world events and blocs;
  - the reader's provinces, treasury and stability changes, and current enemies.
- **Rule writer** (`writeChronicle`) leads with the biggest story: a fallen nation, then
  nuclear news, then new wars, then peace, then events. It writes three paragraphs: war and
  conquest, the wider world, and the home front.
- **Claude writer** (`chronicleClaude` in claude.js) rewrites the review in the style of a
  mid-century newspaper digest, using only the facts given. It runs when the player presses
  "Have Claude write this review". After the first success, new reviews are written by
  Claude automatically.
- **Feed:** news items now carry a capital-city dateline ("PARIS —"), as wire reports do.
- **UI:** a newspaper panel in the World tab with a masthead, month paging (‹ ›), and a
  "Written by Claude" tag. A toast announces each new issue.

## Statistics

`game/js/stats.js` and the Statistics tab in the dock (bar-chart icon).

- **Measures** (`nationStats`):
  - **GDP:** the sum of owned provinces' GDP, in $B;
  - **Military power:** every unit's mean attack, scaled by health, plus health/40, as for
    `nationStrength`;
  - **Territory:** provinces held;
  - **Population:** millions.
- **Rankings** (`ranking`, `rankOf`) cover living nations only.
- **History:** `recordStats` runs weekly and stores every nation's four figures, rounded.
  Past 120 samples, every other sample is dropped, which keeps the latest; the history
  keeps its full span at half the resolution, so saves stay small.
- **UI:**
  - four rank tiles that also select the measure;
  - a line graph of you (always blue, thicker) and the five current leaders, with a hover
    crosshair and tooltip and a legend;
  - a ranking table (top 15 plus your row) with change since records began, which also
    serves as the table view of the graph.

## Achievements

`game/js/achievements.js`. There is no win condition, so achievements are personal goals
measured against where your nation began.

- **Goals:** 28 achievements in four groups.
  - **Economy:** GDP +25% and ×2, top 10 and #1 GDP, an AAA rating, a war chest of half a
    year's GDP, half the grid on renewables.
  - **Military:** 1 and 25 battles won, 5 and 25 provinces held beyond your start, a
    foreign capital taken, top 10 and #1 military, a ★★★ unit, the Bomb.
  - **Diplomacy:** a peace agreement, 5 alliances, 10 trade deals, liked by 30 nations,
    10 successful spy operations, 100,000 refugees sheltered.
  - **Nation:** stability 80, 50 and 100 techs, satellites in orbit, 1 and 5 years in
    office.
- **Starting point:** `achStart` records it on the first day: GDP, ranks, warheads, and the
  list of goals already met (`pre`). Those goals are hidden and can't be earned, so the US
  can't "become the largest economy".
- **Counters:** `S.tally` counts battles won (battle end), peace deals (`makePeace`) and
  successful spy operations (`runOp`).
- **Checking:** `checkAchievements` runs daily. Each goal is awarded once and stored with its
  game hour in `S.ach`; it writes a log line and emits `achievement`, which the UI shows as
  a toast with a fanfare.
- **UI:** an Achievements section in the Statistics tab, grouped by category, with progress
  bars and the date each was earned.

## Saves, slots and versions

- **Slots** (`main.js`): up to 8 worlds. Slot `main` keeps the original storage keys, so a save
  from before slots appears as "Slot 1".
  - **Storage:** browser keys `im-save[-id]` with the index in `im-slots`; when signed in,
    cloud docs `save[_id]` and `chunk…`, with the index in doc `slots`.
  - **Saving:** the open world autosaves into its own slot.
  - **New slots:** starting a new game, importing a save code, or "Save as new slot" takes a
    fresh slot. When all 8 are full, the oldest slot that isn't open is reused.
  - **UI:** Menu → Saved worlds… lets you load, rename or delete slots (not the open one). The
    start screen lists every world with Continue.
- **Versions** (`state.js`): `S.v` is the save format version (`VERSION` in data.js, now 2).
  - `migrateState` runs each `MIGRATIONS[v]` step in turn up to the current version and
    records the original versions in `S.migrated`.
  - It refuses a save from a newer build, or something that isn't a world, with a reason,
    rather than guessing.
  - `makeG` always migrates, so every load path is covered.
  - **v1 → v2:** adds `scn`, `start`, `tally` and `ach`. The history, chronicle and
    achievement start-point build themselves lazily.
- **To change the save shape:** bump `VERSION`, add the step to `MIGRATIONS`, and extend the
  sim test that loads a v1 save.

## Scenarios

`game/js/scenario.js`, set from the start screen's Scenario section.

- **Start year:** 2026 to 2040.
  - The calendar starts on 3 Dec of that year: `START_DATE` is now set per game through
    `setStart(S.start)`.
  - Province GDP and population grow by income tier: 1.8% to 4.5% a year for GDP and 0.2%
    to 2.5% for population. Treasuries and stocks scale with them.
  - Each nation researches 0.5 to 4 techs a year, cheapest available first, but never
    Nuclear Program, Warhead Production or Ballistic Missiles.
- **Tension:**
  - Détente: hostility × 0.35;
  - Present day: as is;
  - Rising tensions: hostility × 1.5 and friendship × 0.8;
  - Brink of war: as Rising tensions, plus the rivalries at −80 or worse (Russia–Ukraine,
    Israel–Iran, China–Taiwan, the Koreas, US–North Korea) start at war.
- **AI aggression:** Peaceful, Normal, Aggressive or Warlike (0.5 to 2), stored as the same
  `S.aggr` the Menu slider changes.
- **Labels:** `scenarioLabel` appears on slots, in the Menu, and in the opening log line.

## Balance

`tools/balance.mjs [days] [seed] [player] [scenario-json]` plays the world headlessly with a
quiet player nation and prints JSON: wars, peace deals, fallen nations, provinces moved, and
by income tier the median GDP growth, stability, cash/GDP, army growth and debt/GDP.

**First pass, three seeds, one year each:**

| Problem found | Cause | Change |
|---|---|---|
| World GDP +33% a year (poorest tier +73%) | development investment ×1.5, plus 2% base growth | `GROWTH_K` 0.11 and `BASE_GROWTH` 1.2%: rich nations now grow ~3% and poor ones ~6% |
| 37 of 38 poorest nations deep in debt (84% of GDP), 4–5 defaults and 7 IMF programmes a year | the AI borrowed whenever its treasury was below a flat $1B | borrows only when short relative to income (and below 30% debt/GDP unless broke); repays sooner. Now ~1 default and 1 IMF programme a year |
| Big producers earned 2–4× their GDP selling stock (Russia +$14B a day) | world prices ~10–20× too high | prices: steel $1.5M, oil $3M, uranium $40M a unit; saves are rescaled in the v1→v2 migration |
| AI armies never changed in peacetime, then tripled in a month at war | recruitment only when threatened, up to 6 units a day | peacetime: a slow trickle (≤4% of income on upkeep). War: 1 unit a day, or 3 when the homeland is invaded |
| Ukraine fell to Russia in 30–60 days in every run | defenders had no reserves, money or home advantage | general mobilization (+0.4% of population on attack, manpower ×4 while occupied), +15% defence on home soil, weekly aid from friends of the victim (up to $1B each) |
| AI treasuries piled up (Russia $1.4T after a war) | nothing to spend on | a peacetime surplus above 40 days' income goes into research and development |

**Result (normal tension):**
- 0–2 wars a year, most ending in peace;
- no nation destroyed in most runs;
- stability steady, and about one revolution, one default and one IMF programme a year.

"Brink of war" with Warlike AI is deliberately dramatic: five wars and four or five fallen
nations in the first year.

**Units:** a value-per-cost check (offence × durability over money, resources, manpower and
half a year's upkeep) left the unit table unchanged. Militia and drones are cheap but limited
by manpower or spent in use, and the air and air-defence units are priced for their own
roles.

## Bug bash tools

- **`tools/fuzz.mjs [days] [player] [seed] [scenario-json]`** plays a nation with six random
  actions a day: recruit, build, research, move, split, war, peace, treaties, gifts, spies,
  cyber, trade, debt, refits, budgets and the odd nuclear strike. Every day it checks the
  world's invariants:
  - finite and in-range treasuries and stability;
  - valid owners and army locations;
  - no empty armies;
  - no treaties or wars with fallen nations;
  - logs within their caps.

  It also exercises the statistics, achievement and chronicle read-outs, and reloads the
  save at the end.
- **`tests/ui/sweep.py`** opens every dock tab, map mode, a province, an army, a foreign
  nation, the menu and saved worlds. It runs for five nations (large, tiny, landlocked, at
  war, isolated) on desktop and phone sizes, during a war and after the nation falls, and
  fails on any page or console error.

## Visual style (v0.58 overhaul)

The player asked for a look closer to classic browser WWII strategy games such as Call of
War. This is an original treatment of that style: no assets or layouts are copied.

- **Map:**
  - Political mode washes each nation's colour (earthier, mid-tone) over a muted
    version of the province's land cover, so forests, farmland and desert read through
    the borders.
  - National borders are inked: a soft dark band plus a crisp line. Province borders are
    dashed when zoomed in.
  - The ocean is a deep teal gradient with a light ripple texture, a shallow-water band
    and a dark shoreline.
  - Country names are atlas-style: bold, widely spaced, with a parchment halo.
  - Cities are small building clusters. Capitals get a gold star on a dark roundel. Names
    sit on dark plates.
- **Units** (`symbols.js` `drawToken`):
  - Illustrated tokens: a bevelled plate in the owner's colour, rimmed by affiliation
    (gold for you, green for allies, red for enemies, dark for others), with a cream
    silhouette of the leading unit type: soldier, tank, APC, gun, anti-aircraft, plane,
    drone, ship, carrier or submarine.
  - A dark count plate and a health bar sit beside it.
  - NATO symbols remain available: Menu → Unit markers. The choice is stored in
    `localStorage` under `im-units`.
- **Chrome:**
  - Gunmetal panels with brass trim and bevels. Brass is the primary-button and
    active-state colour, and section headings are in uppercase brass.
  - Illustrated resource icons in the top bar.
  - Black Ops One for the title.
  - The Chronicle stays newsprint, and the tech tree is a dark blueprint.
- **Tests** match section headings by `textContent`, because CSS uppercasing changes
  `innerText`.

## Real-world news

`game/js/realnews.js` lets real headlines shape a world.

- **Items:** a news item is `{ id, date, headline, summary, source, url, events }`. Its
  events use a fixed vocabulary:

  | Effect | Range |
  |---|---|
  | tension | −40..40 |
  | stability | −15..10 |
  | economy | −10..+5% output for 7–365 days (via `eventLoss`) |
  | disaster | quake, hurricane, flood, drought or wildfire, in an optional named province |
  | sanction, treaty, war, peace | between two nations |
  | leader | a new government outlook |
  | price | oil, steel or uranium, −50..80% |
  | note | news only |

- **Checks:** `problem()` tests each effect against the world as it is now, which may have
  diverged from reality. It skips, with a reason, fallen nations, a peace between nations
  not at war, existing treaties and similar cases.
- **The player's own nation:** effects that touch it follow the player's setting (`S.real.mine`):
  - `ask` (default) holds the effect in `S.real.pending` for a decision in World news;
  - `auto` applies it;
  - `never` skips it.
- **News:** each item appears as a "Real world" story with its source.
- **The daily wire:**
  - A scheduled Claude task searches the day's news and writes items to the shared
    database document `feed/realworld` as `{ j: JSON.stringify({ updated, items }) }`.
  - Each signed-in world reads it on load and every 15 minutes (`main.js` `pullFeed`) and
    applies unseen items, oldest first.
- **Pasting a headline:** World news → Real-world news → paste → Claude (`headlineToItem`)
  proposes effects, which the player reviews before applying.

## The real clock (v0.84; replaces the speed buttons)

- Game time is locked to real US Eastern time. `S.rt0` is the real moment of game hour 0; the loop ticks until
  `S.t = floor((now - S.rt0) · RATE / 1 h)`, at most 40 ticks a frame, and `map.frac` is the fraction of the current hour.
- The calendar shows the real ET date and hour: `alignClock` sets `S.start` from `Intl` (America/New_York), so it also
  follows daylight saving. `S.yoff` keeps a scenario's year (1936 stays 1936, with today's month and day).
- New worlds start at the current real hour (after one settling day); saves from before v0.84 are tied to the clock
  on load. Time away is replayed up to 400 days; anything older is skipped.
- v0.85: the simulation runs `RATE` = 4.8 game hours per real hour (a game day every 5 real hours); `S.rt0`/`S.rate`
  anchor it, and `calMs(t)` maps a game hour to its real moment and Eastern date for display, seasons and the
  chronicle. `PACE = 25/24` (data.js) on army speeds, battle damage and occupation keeps armies at 5x the real pace.
- Security commander (security.js): see the Handbook chapter. Munitions: `AMMO` in data.js; fuel on the move: `FUEL`.
- Automated test browsers may set `S.speed > 1` to fast-forward (navigator.webdriver only).

## Handbook and guided tour

- **Handbook** (dock, book icon; `handbook.js`): 15 searchable chapters covering every
  system. The unit, building and missile tables and the tech count are generated from game
  data.
- **Guided tour** (`tutorial.js`): 15 steps with a brass spotlight on each part of the
  screen. Two steps wait for the player to click a province and an army. Any step can be
  skipped.
- **When it runs:** offered once after the first new game (never to automated test
  browsers), and always available from the Handbook and the Menu.

## Forces and deployment (v0.60)

`game/js/forces.js` sets each unit's real size and where it starts.

- **A unit is a formation, not a soldier.** Sizes per unit:

  | Unit | Size |
  |---|---|
  | Infantry brigade group | ~10,000 troops |
  | Armor | ~6,000 troops and 120 tanks |
  | Fighter wing | ~72 jets |
  | Naval group | ~6 warships |
  | Carrier strike group | a carrier and 5 escorts |
  | Submarine flotilla | ~4 boats |

  The rest are in `KIT`. Map tokens show troops (34k), aircraft (108✈) or ships (6⚓), and
  panels give troops, aircraft and ships with what each formation holds.
- **Starting forces** follow approximate real orders of battle for about 80 militaries
  (`FORCES`: active ground forces, combat aircraft, major warships, carriers, submarines;
  public IISS-style figures, rounded). Other nations use the old formula. Examples: the US
  about 584k ground troops, 2,000 jets and 254 ships; India 1.1M troops; Germany 56k.
- **Deployment** (`deployWeights` and `allocate`):
  - each land border province is weighted by the threat across it: hostility (war 4,
    hostile 2, unfriendly 1.2, ally 0.05) × the neighbour's strength relative to yours;
  - a quarter goes to a reserve at the capital;
  - island nations spread over their biggest cities;
  - formations are dealt round-robin, so every garrison has combined arms;
  - air wings split over up to four bases (air bases are added where needed), and fleets
    over up to three ports far apart.
- **Upkeep in peacetime:** every week a computer nation rebalances its idle garrisons
  toward the plan, moving up to three formations (`ai.js` `redeploy`).
- **Results:** South Korea starts with about 250k on the DMZ, Ukraine 160k on its eastern
  border, Pakistan 110k in the north, and China 230k in Tibet.

## Real-world news: knock-on effects (v0.60)

After each direct effect, `ripple()` spreads it:

| Event | Knock-on effects |
|---|---|
| Tension of ±8 or more | Each side's allies shift 35% of it against the other side |
| Sanctions | The target loses 2% of output for 120 days; its trade partners 0.6%; the sanctioner 0.3%; the target resents the sanctioner's allies |
| War | Neighbours lose 2 stability and 1% of output for 60 days; trade partners 0.5%; allies line up (−15 and −10 opinion); oil rises up to 25% when the belligerents are producers |
| Peace | Neighbours +1 stability; trade picks up; oil eases 6% between producers |
| Economic shock | Trade partners take a quarter of it, neighbours an eighth |
| Disaster | Neighbours −0.3% for 30 days; friends' goodwill; oil +5% when a major producer is hit |
| Unrest (−6 or worse) | Neighbours −1 stability |
| A new hawk or dove leader | Neighbours grow wary or are reassured |
| Oil price | Exporters gain up to 5% of output, importers lose up to 4%, for 60 days |

Ripples spare the player's own nation unless real-world news is set to "Let it happen". A
decision the player accepts carries its ripples.

## Name

The game is now called **War**. The newspaper is The World Chronicle. Storage keys keep
their `im-` prefix, so existing saves still load.

## Government (Statecraft Phase 16)

`game/js/government.js`. Each nation has `n.gov = { regime, blocs, cabinet, agencies, approval, legit, orders }`.

- **Regimes:** democracy (personality.js's list), hybrid, autocracy, theocracy and junta, from a starting table. A coup makes an AI nation a junta. Opening up or tightening control moves one step along democracy, hybrid and autocracy, at a cost of stability −15 and a reshuffle of the blocs.
- **Blocs:** military, security, business, labor, clergy, media, youth and regions, each 0..100. Their weekly targets come from wars, losses, war weariness, agency funding, purges, growth, sanctions, debt, welfare, research and development spending, occupation and protests. Each moves 12% of the way to its target per week. `INFLUENCE[regime]` weights them, and legitimacy is the weighted mean. Legitimacy adds `(legit − 55) / 4` to stability, plus up to ±5 for Interior's competence.
- **Public approval:** made from stability, war weariness, wars, the treasury and media mood. It drives elections, with +30 points for managed elections in hybrids. Elections follow `holdsElections` (democracy or hybrid); AI elections are skipped for non-democracies.
- **Coup risk per week:** applies outside democracies. It rises with military and security approval under 40, stability under 25, and rogue officers, and falls with domestic security's competence. The cap is 20%.
- **Cabinet:** seven roles, each tied to a bloc. Effects:
  - Finance: income ±4%.
  - Interior: stability.
  - Defence: war weariness ×(1.25 − 0.4 × competence).
  - Ministers leak when loyalty is under 25.
  - `onDecision(war|peace)` makes clashing outlooks resign at loyalty 70 or less.
- **Agencies:** foreign, domestic, military and police. Each has loyalty (following funding and legitimacy), competence (following funding) and a rogue share (growing below loyalty 50; purge ×0.25; oversight −1% a week). Funding costs 0.5% of output per agency per level. Effects:
  - foreign: spy operations ×(0.85 + 0.3 × competence × (1 − rogue));
  - domestic: counter-intelligence ±;
  - police: protest chance ×(1.25 − 0.5 × competence);
  - military: the brief's confidence on satellite reports.
- **Daily brief:** `S.brief`, built once a game day, or when the tab opens on a new day. It holds threats near the player's ground (live sightings, or satellite and agent reports with their age), the government's standing, low blocs, coup risk, rogue agencies, empty or disloyal posts, protests, an upcoming election, the treasury, and the three most important world stories of the last three days.
- **Standing orders:** `solvent` (on by default) trims research and development spending when the treasury is below $2B. `defend` (off by default) runs the computer's weekly redeploy on the player's idle land armies.

## Crime and drugs (Statecraft Phase 17)

`game/js/crime.js`. `S.crime = { nat: [...per nation], cw: { corridor: weight }, flow: { corridor: { base, seized, delivered } } }`.

**Per nation:** `str` (0..100), `police`, `border` and `treat` (0..2), `aml`, `law` (prohibition, decrim or legal), `gun` (loose, moderate or strict), `rev` ($B a year), `od` (overdose deaths a year), `hom` (homicides per 100k), `corr`, `prison` (per 100k), `joint`, `desig` and `extr`.

**Markets and corridors:**

- `MARKETS` gives retail $B a year and the synthetic share for about 40 nations.
- `CORRIDORS` lists 12 routes, each with producers and weights, transit states, destinations, and the share of each destination's supply.

**Weekly flow:**

1. Base value = Σ over destinations of market × share × corridor weight × (1 − legal share).
2. Pass = Π over producers and transit of (1 − seize rate), × (1 − the destinations' market-weighted seize rate). Seize rate = (0.03 + 0.05 × border + 0.03 × police + 0.08 if joint ops) × (1 − 0.6 × corruption), capped at 0.6.
3. Delivered = base × pass^0.5 (inelastic demand). The traffickers' cut is 20% of base × pass^0.3.
4. The cut is split 40% to producers (by weight) and 60% to transit states (rising toward the last one).
5. A corridor seized above 35% loses weight to its siblings (0.4 to 1.6).

**Strength target:**

- target = start × 0.6 + 18 × log10(1 + 2 × revenue), minus 6 per police level above 1, 10 for joint operations, 3 for an extradition treaty and 3 for a legal market;
- strength moves 5% a week toward it;
- anti-money-laundering in the markets takes up to 15% of revenue, and each designation 8%.

**Violence and corruption:**

- Homicides = base(country) × gun factor (loose 1.3, moderate 1, strict 0.85) + 0.5 × (str/10)² × guns south (Americas: US loose 1.25, moderate 1.1) × 1.3 during a crackdown.
- Corruption = str/100 × (1.1 − 0.5 × the Justice minister's competence). Income × (1 − 0.08 × corruption).

**Overdoses and costs:**

- Overdoses = synthetic $B delivered × 1000 × treatment factor (1 − 0.18 × treat, × 0.8 decrim, × 0.85 legal) / 0.82 + delivered $B × 60. This puts the US at about 55–75k.
- Stability: −(hom − 4)/3 − (overdoses per 100k − 15)/4, capped at −12.
- Costs: police, border and treatment as a share of output, plus prisons at $40k per prisoner a year.

**Actions:**

- `jointOps` needs the partner's opinion of you to be 20 or more, and $2B. It lasts 90 days, with a crackdown violence spike.
- `extradition` needs an opinion of 10 or more.
- `designate` costs −15 opinion.
- `strike` needs a designation and $3B. With consent, crime −12. Without it, crime −9, the target's opinion −45, the world's −4, the target rallies, and a hawkish target declares war 25% of the time.

**AI:** raises police and border and treatment by need. A hawkish government with more than 18 overdoses per 100k designates neighbouring cartel states (strength 45 or more) and strikes 3% of weeks.

## Migration (Statecraft Phase 18)

`game/js/migration.js`. `S.migr = { nat: [...], flows: { 'i>j': people a year } }`. Each nation has:

| Field | Meaning |
|---|---|
| `pol` | Policy: open, managed or closed |
| `asy` | Asylum rules: generous, standard or restrictive |
| `prog` | Programme: none or deportation; `amnestyT` marks an amnesty in force |
| `dia` | Diaspora: real starting stocks, in millions |
| `irr` | People living there without status |
| `integ` | Integration, 0.2..0.9 |
| `inW`, `outW`, `skIn`, `skOut`, `irrIn` | This week's arrivals, departures, skilled in and out, and irregular arrivals |
| `remIn` | Remittances received, $B a year |
| `deal`, `opened`, `quota`, `mood` | Transit deals, borders opened toward a target, refugee resettlement quota, the society's mood |

**Push.** Weekly emigration rate = 0.00004 × size damping (min(1, (30M/pop)^0.75)) × (poverty by tier + 1.5 at war + (40 − stability)/15 + (homicides − 10)/10 + 0.6 × repression by regime + 1 for collapse). The skilled share is 0.1, plus 0.12 × repression, plus small extras. No exit from PRK, TKM or ERI.

**Routes.** `ROUTES` is the real corridor table: origins → destinations with weights, plus transit countries. Without a corridor, emigrants go to richer neighbours whose capitals lie under 2,500 km away.

**Who gets in.** Each destination is weighted by pull: tier × policy (open 1.25, managed 1, closed 0.6) × stability × programme. Each transit country stops 0.05 + 0.05 × its border level, plus 0.45 under a hold deal (capped at 0.85). Admitted legally: the skilled + the rest × ACCEPT (1, 0.6 or 0.2) + quota/52. Irregular arrivals get past the border with probability 1 − (0.15 + 0.2 × border), capped at 0.85.

**Effects.**

- **Growth:** capital GDP × (1 + (arrivals × (0.6 + integration) − departures × 0.5)/pop × 0.25).
- **Research:** +0.00004 per skilled arrival, −0.00006 per skilled departure.
- **Remittances:** diaspora × $3,800 a year.
- **Costs:** $8k per irregular arrival, $2k per arrival.
- **Integration:** +0.004 × policy factor (managed 1.2) − 0.4 × the annual inflow rate.
- **Mood** (decays 10% a week): + (annual inflow rate − tolerance) × 100 × (1.2 − integration). Tolerance defaults to 0.6%; it is 0.9% for the USA, 2% for Canada and 3–6% for the Gulf. Mood moves the regions, labour and the clergy, and stability by −min(8, 2 × mood + emptying-out).

**Levers.**

- Policy changes reshuffle the blocs (business +, regions − when opening).
- Asylum rules scale how many refugees a host takes in, in `refugeeDaily`.
- Amnesty runs for a year.
- Deportation removes 1% of `irr` a week at $15k each.
- `holdDeal` buys a year of a transit country holding migrants: it costs scale with that country's population, and its opinion of you rises 10.
- `openBorder` lasts 60 days: arrivals × 1.4 toward the target, transit stops largely suspended, the target's opinion −30, the world's −3.
- `takeRefugees` moves 50k from a host: the host +12 opinion, the world +1, regions −3.

**AI.** Under a sour mood, open → managed → closed. A rich nation under strain may buy a transit deal. Hawkish or opportunist transit countries may open their border toward rivals.

**Citizenship and removal (added to Phase 18):**

- **Starting citizenship law:** `cit` is `birth` (most of the Americas), `resident` (the UK, Germany, Australia, France, etc.) or `descent` (everyone else).
- **Starting stocks:** foreign-born `nat` (citizens) and `res` (residents) come from real stocks, with defaults of 10% of the population for rich nations and 2% for others.
- **Second generation:** births to the foreign-born (1.2% a year) stay foreigners under `descent` (all of them) or `resident` (half), and are counted in `gen2` and `res`.
- **Pull and integration:** a stricter law cuts pull to ×0.96 (resident) or ×0.92 (descent), and integration speed to ×0.9 or ×0.75.
- **Changing the law** (`changeCitizenship`) shifts the blocs: tighter means regions + and clergy +, media −, youth − and business −.
- **Constitutional cases:** where it is in the constitution (USA, CAN, MEX, BRA, ARG) under a democracy or hybrid, the change is pending for 180 days. It is then upheld with probability 0.35 + 0.2 (a hardline or hawk Justice minister) + (approval − 50)/200 + 0.3 (hybrid). If struck down, legitimacy −3.
- **Removal programmes:**
  - `residents` removes 1.2% of `res` a week, plus the undocumented;
  - `firstgen` also removes 0.8% of `nat` a week, and in a democracy the courts block it 70% of the time.
- **Costs of removal:** $15k a removal, capital GDP × (1 − k/pop × 0.6), and research loss. Removed people go to the route origins. Home countries' opinion −15 (−30 for `firstgen`), democracies −4 (−8), stability −4 (−8), and a bloc reshuffle.

## Laws and society (Statecraft Phases 19 and 20)

`game/js/society.js`. `S.soc.nat[i] = { val, religion, state, fund, laws, pending, moves, packed, emergT }`.

- **Values** (`val`, 0–100): religiosity, progressive vs traditional, individualism, trust in institutions, nationalism, tolerance of outsiders. Seeded by region with per-country overrides; they drift about half a point a year from prosperity, education, laws, the media (`mediaDrift`) and migration.
- **Laws** (`LAWS`, four categories): economy, rights, social and family, security. Each option carries stances (`p` progressive, `l` liberty, `r` religious, `s` state) that `lawFit` scores against the society's values, bloc reactions, and economic effects.
- **Passage:** democracies vote after 21 days, hybrids after 7 (`odds`: approval, legitimacy, fit, blocs; hybrids get +0.45); autocracies decree. In a democracy the courts strike down rights-curbing laws (`con`) 65% of the time, 15% once packed (`packCourts`: legitimacy −6, media and youth angry).
- **Effects:** misfit laws cost stability (`societyStab`) and the blocs that disagree; protest and emergency laws damp protests (`protestDamp`); abroad, like-minded nations warm and opposed ones cool; curbing liberty cools the democracies. Emergency powers drain legitimacy faster the longer they last; democratic courts end them after about 90 days.
- **Religion:** main faith, state religion / neutral / secular, funding (0–2). Shared state religions warm governments to each other.
- **Movements** (`MOVES`: labour, faith, youth, nation, separatist) grow from bloc grievances; `answerMove` grants (a law change), co-opts (money, halves strength) or suppresses (legitimacy and democracies' opinion, may radicalise).

## Media (Statecraft Phase 21)

`game/js/media.js`. `S.media.nat[i] = { free, state, lic, plat, themes, enemy, camp, bcast, ops, counter, trust, exposed }`.

- **Landscape:** press freedom, outlet licensing (free / pressured / controlled), platforms (open / throttled / banned), state media 0–2. `reach` (0.2–1.2) scales how much messaging lands.
- **Themes** (two at a time) feed value drift; heavy control erodes trust.
- **Campaigns** (60 days, ~1.5 days' income): rally for war against the named enemy, calm the country, blame outsiders.
- **War support** (`warSupport`): 50 base, +22 defending, +12 enemy image, +20 rally campaign, nationalism, minus war weariness (more with a free press). `wearSupport` multiplies war-weariness growth in democracies and hybrids (1.5 − support/100).
- **Abroad:** broadcasting warms open-platform publics; covert influence ops (−stability, −trust, −youth) and election meddling (`meddleShift` ±0.12 to the incumbent, less with the target's counter-disinformation agency). Exposure 2–10% a week: target opinion −30, democracies −3.

## Incidents (Statecraft Phase 22)

`game/js/incidents.js`. `S.inc.list[]`: `{ kind, acc, vic, truth, by, fac, conf, src, reveal, known, acted, inv, found, near }`.

- **Truths:** real, mistake, rogue (a faction of the victim's own agencies; likelier with rogue officers), foreign (a third country hostile to the accused), staged (a deliberate false flag).
- **Reports:** about one every 10–20 weeks for the player, from nations at war with it or below −40 opinion. Confidence overlaps between true and false reports; military intelligence competence narrows the noise. `border` and `mass` only for neighbours.
- **Acting:** war, limited strike, sanctions, condemnation. `justified(G, a, b)` (a recent report, confidence ≥ 0.5) cuts the world's penalty for declaring war from −8 to −2.
- **Inquiries:** $0.5B, approval −2, 20–45 days; obstructed by the faction (+30 days, 35% chance of the wrong finding).
- **The truth comes out** through an inquiry, a leak (1% + press freedom + disloyal ministers, weekly) or history (4–20 months). Acting on a lie: legitimacy −12, approval −14, democracies −12 (×1.5 if an inquiry had said so). An exposed false flag: legitimacy −30, approval −25, world −30, 60% of alliances end, peace with the accused, a snap election (democracies) or a 35% coup chance. Exposure risk from agency competence, loyalty, rogue share and press freedom (`ffRisk`).
- **AI:** neighbours accuse each other; a hawk may go to war on a confident report.

## Interventions (Statecraft Phase 23)

`game/js/intervene.js`. `S.interv = { occ, nfz, swift, frozen, proxies, failed, broke, griev }`.

- **Regime change** (`rcProblem`): at war, holding the starting capital, the enemy holding ≤ 60% of its core. Peace; provinces returned; army dissolved; access treaty; a puppet (`S.peace.puppets`); occupation authority (junta). Optional purge (+18 insurgency).
- **Insurgency** weekly: +0.6, +1.4 purge, +0.35 per hostile neighbour, divided society; −1.2 per occupier land unit per province (max 2.5), −0.6 as a client, time. Attacks wound units and add war weariness at home. Elections after 60 days (fair if insurgency < 40). Leaving with insurgency > 50: 4% a week the client falls.
- **Precision strikes** (leadership, nuclear and chemical sites, air force, navy) need jets, drones or two air units; success 65% ± tech and air defence; 14-day cooldown. No-fly zones damage the target's air units weekly.
- **Strangling:** SWIFT-style cutoff −12% income (more with allies), cancels trade with you and your allies; reserve seizure takes 35% of the treasury (half to you). Autocracies under 20% stability may collapse (5% a week) or dig in.
- **Proxies:** rebels, opposition (meddling), coup (one roll), separatists. Exposure 15% (coup 40%). Proxies may turn (grievance against the sponsor feeds terror groups).
- **Failed states:** eight weeks under 12% stability. Corruption rises, new armed groups, the region's opinion of whoever broke it falls.

## Terrorism (Statecraft Phase 24)

`game/js/terror.js`. `S.terror = { groups[], nat[], attacks[] }`. Groups have invented names, a motive, a home, foes, cells (0–10 per country), strength, a leader, maybe a sponsor.

- **Protection** `ctEff`: surveillance law, watch lists, screening, domestic security competence, scaled by state capacity (tier).
- **Attacks:** weekly chance cells × strength / 2500 × (1 − protection); small, major or mass. Domestic extremism from nationalism, intolerance, migration mood, recession, distrust and unemployment.
- **Effects:** stability, values (nationalism up, tolerance down), approval (a rally if prepared, blame if not, through `g.amod`), 60 days in which tougher laws are popular, and Phase 22 incidents (a sponsor accused, or a rogue/mistaken link to an enemy).
- **Counter-terrorism:** watch lists and screening (cost and abuses), raids (special forces; sovereignty cost abroad), drone strikes (30% civilian casualties: grievance). Abuses surface as scandals, likelier with a free press.

## Daily life (Statecraft Phase 25)

`game/js/living.js`. `S.econ.nat[i] = { infl, base, rate, cb, unemp, nat, ineq, energy, food, house, subs, health, lock, border, vacc, strike, drive, growth, col }`.

- **Inflation** moves toward a target (base, oil price, wars, sanctions, isolation, debt, the rate). An independent bank sets the rate at inflation + 1.5; a captured one keeps it low (the player sets it).
- **Unemployment** follows the rate and growth against trend; **inequality** follows taxes, the minimum wage, welfare and corruption.
- **Prices:** energy (oil, shortages, the energy law, subsidies), food (inflation, drought, war, sanctions, subsidies), housing (arrivals, growth, rates, the housing law). The **cost of living** index (0–60) costs approval and stability; strikes (−6% income) and protests follow.
- **Health:** extra funding, lockdowns (pandemic damage ×0.45, output −7%), closed borders (75% of spread blocked), vaccination drives.
- **Corruption** is crime.js's `corr`: a genuine drive (−0.012 a week for six months) or a purge (rivals gone, security pleased).
- **Approval:** `publicApproval` adds `livingApproval` and `g.amod`, a lasting modifier from shocks that fades 10% a week.
- **Real-world news** gains `overdose`, `surge`, `strike`, `inflation` and `attack` effects.

## AI leaders (strategic reviews)

`game/js/strategist.js`, driven from `main.js`'s frame loop with the model from `claude.js` (`aiAsk`): Gemini through `/api/claude` on the website, Claude inside a Claude artifact (off by default there, since it spends the player's own usage).

- **Cadence:** one request at a time; at least `gapSec` (20 s) of real time and `everyDays` (3) game days apart; only while the clock runs. A daily budget (default 400, counted per Pacific day in localStorage; the server allows `DAILY_LIMIT`, default 1500). A 429 from the provider pauses reviews for 5 minutes, doubling to an hour.
- **Batch** (`pickBatch`, 8): size of the economy, days since the last review, wars, recent news about the country (real-world news counts triple), queued crises (incidents, war declared), neighbours of the player and nuclear powers. Reviewed less than 4 days ago: skipped.
- **Briefing** (`briefNation`, `worldBrief`): economy, politics, society and laws, media, military and doctrine, wars and how they go, terror, occupations, open incidents, the ten countries that matter (opinions both ways, relative strength, treaties, sanctions), news about the country, last plan and refused actions; the world's headlines and real-world news. About 7,000 tokens for eight governments.
- **Answer:** assessment, goal, stance (up to six countries), posture, up to three actions from `ACTIONS`, a message to the player. `execute` validates each with the same checks the player faces; refusals are reported in the next briefing.
- **Effects:** a plan lasts 45 days. Stances pull opinion by 2 a week. Mobilise or stand down sets the rule AI's threat level; `focus_front` orders its enemies. While a plan stands, the rule AI starts no wars at random, rarely runs spy operations of its own, and leaves incident responses to the review. Armies, battles, peace among losing AIs and nuclear retaliation remain rule-based.
- **What the player sees:** decisions in the Diplomacy tab (covert ones only with a spy network of 40+ or an alliance); a country's intentions in its panel (aim with a network of 15+, full assessment and stances with 40+ or an alliance).

## Leaders who type back (voice.js) and who decides what

- **The AI (Gemini on the website)** makes the big decisions for the governments it reviews: war, peace, alliances, sanctions, covert operations, false flags, proxies, strikes, regime change. When the rule AI's dice would start a war and the AI is live (`S.strat.live`, set each frame from `isLive`), the rule AI queues the government for its next review with a note (`S.strat.consider`), and the review decides. Replies to the player's messages and proposals always go to the AI when it is available (`talk`, `negotiate`).
- **The rule AI** keeps what it does well: armies and battles every hour, nuclear retaliation, routine treaties, peace among AIs, and everything when the AI is off, out of budget or out of quota.
- **voice.js** writes when the AI doesn't: replies that answer each topic the player raised (peace, trade, alliance, aid, threats, nuclear, migration, drugs, terrorism, a third country), refusals with reasons, and unprompted letters (warnings to an aggressor from the victim's friends, solidarity when the player is attacked, protests at sanctions, thanks for aid, condolences after an attack, peace feelers, trade proposals, border warnings), at most three a day. Signed by an office, never a named person.
- **Reviews** see the conversation with the player and recent events between them, and write `message_to_player` in that voice.
- **Inside Claude** the page cannot reach the website, so the Gemini key cannot be used there. The game no longer asks for Claude access at start; the Diplomacy panel links to the website and offers "Use Claude here instead".

## Layout: home and the world

Two docks: home affairs on the left (daily brief, nation, government, economy, laws, media, security, crime, borders, research, statistics), the world on the right (diplomacy, news, the UN, incidents, interventions, military, nuclear, log, handbook). A home panel opens on the left beside its buttons (the selection panel moves aside); a world panel opens on the right.

## How the systems feed each other (v0.73 pass)

- Unemployment and inequality feed cartel recruitment (crime strength), extremism and emigration; prices out of reach and hyperinflation push people to leave; terror attacks push people to leave and keep tourists and investors away (−1.5% income for four weeks after a major attack, −5% for eight after a mass-casualty one).
- Joblessness and the cost of living turn labour and the young; high inflation turns business. Corruption erodes trust in institutions.
- Corruption has a lasting part (`corrAdj`) that anti-corruption drives cut, a free press slowly reduces, and sanctions-busting and state collapse raise, plus a baseline by development level.
- The law book shapes the press: censorship and total surveillance chill it, protected speech frees it.
- Markets price inflation, a captured central bank, a bank cutoff and state failure into the credit rating, which sets borrowing costs.
- Instability feeds inflation (capital flight); food prices hurt 1.7× more in poorer countries.
- A proven chemical attack, airliner shoot-down or state sponsorship of terror brings sanctions from up to four democracies.

## Cabinet reviews and the rulebook (v0.74)

- `RULEBOOK` (strategist.js) is in every AI prompt: interests first; grow the economy for the long term; arm in proportion to real threats; research what the country needs; sound money; laws that fit the society; diplomacy before force; answer the news in proportion; be consistent.
- Reviews alternate: foreign policy, then a **cabinet review** (`pickCabinet`: big economies first, then countries in trouble; each country at most every 30 game days). The cabinet sees its books (income, treasury, debt, credit rating, budget, research points), the economy, stability drags, blocs, society and misfit laws, crime, migration, terror, buildings, hostile neighbours and the next research options per branch. It answers with a budget (each share 0–0.4, total ≤ 0.7), army aim (grow/hold/shrink), research branch order, building order, development path and up to three domestic actions (laws, religion, media, economy, counter-terrorism, crime policy, migration policy).
- `n.policy` lasts 120 days; `aiDaily` follows it for the budget, research, buildings, army growth and path.
- **Built-in government** (no AI, or between reviews): computer countries now research (they never did before), by the situation (war: land, air, engineering; peace: economy and society first), at a realistic pace of one technology every 8–18 days by development level. Budgets react to debt and instability.

## The Frontier (v0.75; ROADMAP_FRONTIER.md)

- **Orders:** `UI.command` is the one path for move orders. A destination owned by a country we are not at war with (and have no alliance or access with), or another country's army, opens `warPrompt`. `forceAttack` (Ctrl + right-click, or the long-press menu's "Attack") does the same for allies.
- **frontier.js** (`S.fr.nat[i]`): automation level `auto`, displaced `disp`, new jobs `newJobs`, policies (compute, retrain, robotax, ubi, safety, reg), `risk`. Weekly: automation moves 2.5% of the way to the ceiling per week at base speed; displacement is 45% of automation (−12% a retraining level); new jobs are 18% (+7% a retraining level). Feeds `living.js`: unemployment +0.6 × net displaced, inequality +0.12 × automation, and the joblessness penalty to approval × (1 − 0.3 × basic income level). Income × `aiIncomeMult`, research × `aiResearchMult`.
- **cosmos.js** (`S.cos`): `sites` (body, name, resource, owner, level, population in thousands, defense, orbital defense level), `fleets` (owner, at, dest, eta, ships, order), `ports`.
  - `dailyCosmos`: arrivals and orders, battles, growth and yields.
  - `aiCosmos`: weekly decisions for computer countries.
  - Travel times run over a body graph; the fusion drive multiplies them by 0.33.
  - Battles: each ship is lost each day with probability 0.35 × enemy firepower ÷ total (half that for torch ships).
  - Landings: landers × 10 attack against garrison + 20 per orbital defense level + 8 per settlement level.
- **AI reviews:** `frontierFacts` (AI level, automation, policy, risk, space reach, free sites, rivals, ships it can build) is in both briefings; the `ai_policy` and `space` actions are in the catalogue; the rulebook's fourth rule covers the races.

### The Frontier surfaces (v0.76, F8)
- **Separate mode:** `frontview.js` draws `#fmap` and the `#fbar`/`#fpanel` HUD; `body.frontier` hides Earth's map, docks, modes and panels. `main.js` draws whichever map is active; `ui.refresh` refreshes the Frontier panel. The simulation runs both worlds every tick either way.
- **frontmap.js:** `surface(b)` is a cached hex grid (offset pointy rows, wrapping east–west) split into regions by nearest real feature. Region `k` on body `b` is the cosmos site with `s.b === b && s.k === k`; older saves gain the new sites on load.
- **frontwar.js:** `S.cos.troops` (forces), `fres` (materials, ice), `roe`. Hourly: movement (terrain-scaled) and merging; every 6 hours: battles. Fire falls on enemy units, and on the garrison (`s.def`) of an enemy region when no units defend it. A region changes hands only when one side's holders (crews, assault frames) stand alone there and the garrison is at 1 or less. Daily: construction, production, life support.

### Command from the stars (v0.77, F9)
- **starcmd.js** (`S.cos.flag[i]`, `S.cos.stations`): flagship `{ name, at, dest, from, t0, eta }`; `flagClass` picks the best class the research allows; `presence(G, i, b)` is the class's command bonus where the flagship is idle. It multiplies Frontier firepower (`frontwar.firepower`) by 1 + presence and cuts build times by 2 × presence. Stations `{ k, at, o, pop, done, open }` grow 1% a day to a cap (ring 20k, cylinder 1M) and pay 0.0015 $B and 0.01 research per thousand people a day.
- **System view** (`frontview.drawSys`): a not-to-scale top-down solar system; positions come from `sysPos(o, t)` with real orbital periods. Click a world for its panel; right-click to send the flagship.
- **Colony art** is drawn into the cached surface layer (`colony`, `struct`); the layer's signature includes each site's level, buildings and project, so it redraws when they change.

### The late game and the long road (v0.78, F9b–F16)
- **endgame.js** (`S.eg`): `law` (regime, vote history), `pact` (members), `probes`, `surv` (who surveyed which star), `ships`, `worlds` (star colonies: owner, focus, pending orders with arrival time, drift), `gates`, `unis` (universes: physics key, generated worlds), `cd` (cooldowns), `viol` (last breach). Daily (`dailyEnd`): arrivals, colony growth and yield, drift and independence, universes. Weekly (`weeklyEnd`): post-superintelligence politics and anti-machine protests, pact inspections. AI (`aiEnd`).
- **Hooks:** `sim.buyTech` refuses paused research for pact members; `frontier.js` carries the new policies (income, research, displacement, compute cap); `living.js` inequality (+1.5 a level of augmentation); `spy.sightSet` adds enemy provinces under orbital recon; `frontwar` (disputes on new outposts, breaches when arming, the elevator on supply runs); `cosmos` (yields × regime, joint-colony share, breaches on orbital strikes); `negotiate` ('site' deal items, AI diplomats' edge); `starcmd` (elevator discount).
- **Compressed time:** probes take 30 days a light-year, near-light ships 8, orders 6; gated systems 2 days. The game says so.

### War among the stars, world maps, long plans, the war-room look (v0.79, F17–F19)
- **starwar.js:** world maps (`registerWorld`, `ensureWorldMap`, `syncWorlds`: definitions in `S.eg.dyn`, generated from a seed by `WTYPES`; dynamic bodies are added to `cosmos.BODIES` with `dyn: true` and kept out of fleet travel, the Space tab and AI colonising), physics on universe worlds (`physMove`, `physBuild`), star fleets (`S.eg.sf`), battles, landings, blockades, branch fleets and raids, light-speed reports (`S.eg.rep`, `S.eg.seen`), long plans (`S.eg.plans`), Frontier offers (`jointcol`, `sitepeace`) and the race briefing.
- **Look:** `frontview.projection(b)` builds a per-body pixel map of provinces (a domain-warped Voronoi of the region seeds; also used for clicks) and an elevation field; `layer()` colours it (contours, grid, owner tint, borders) when ownership changes; colonies, labels, forces and the war-room frame (`hud`) are drawn each frame.
- **Colonies:** the medical center (`med`) heals crews and brings settlers; a settlement becomes a colony at 4 buildings and a city at 9 with a medical center. Outposts no longer need a neighbouring region of ours.
