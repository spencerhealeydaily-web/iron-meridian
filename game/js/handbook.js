// The Handbook: the in-game rulebook (browser only; builds HTML). Opened from the dock's book icon.
// Numbers that live in the game data (units, buildings, missiles, research count) are read from it,
// so the tables stay true as the game changes. Prose rules follow DESIGN.md.
import { UNITS, BUILDINGS, TECHS } from './data.js';
import { MISSILES } from './missiles.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ul = items => `<ul class="hb">${items.map(x => `<li>${x}</li>`).join('')}</ul>`;
const fmt = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString();

function unitTable() {
  const rows = Object.entries(UNITS).filter(([, U]) => U.cls !== 'eng' || U.atk.some(Boolean) || true).map(([k, U]) => {
    const c = U.cost || {}; const cost = [c.money ? `$${fmt(c.money, 2)}B` : '', c.manpower ? `${fmt(c.manpower, 1)}k troops` : '', c.steel ? `${c.steel} steel` : '', c.oil ? `${c.oil} oil` : '', c.uranium ? `${c.uranium} U` : ''].filter(Boolean).join(', ');
    return `<tr><td>${esc(U.name)}</td><td>${esc(U.cls || '')}</td><td>${U.hp}</td><td>${(U.atk || []).slice(0, 3).join(' / ')}${U.atk?.[3] ? ` · sea ${U.atk[3]}` : ''}</td><td>${cost}</td><td>${U.days ?? '?'}</td></tr>`;
  });
  return `<table class="hbt"><tr><th>Unit</th><th>Class</th><th>Strength</th><th>Attack soft / hard / air</th><th>Cost</th><th>Days to build</th></tr>${rows.join('')}</table>`;
}
function buildingTable() {
  return `<table class="hbt"><tr><th>Building</th><th>Does</th><th>Cost per level</th><th>Days</th></tr>${Object.values(BUILDINGS).map(B => `<tr><td>${esc(B.name)}</td><td>${esc(B.desc)}</td><td>$${fmt(B.cost, 2)}B</td><td>${B.days}</td></tr>`).join('')}</table>`;
}
function missileTable() {
  return `<table class="hbt"><tr><th>Missile</th><th>Range</th><th>Stopped by</th></tr>${Object.entries(MISSILES).map(([k, M]) => `<tr><td>${esc(M.name || k)}</td><td>${M.range ? `${M.range.toLocaleString()} km` : '—'}</td><td>${k === 'cruise' ? 'air defense, easily' : k === 'ballistic' ? 'mostly missile defense' : k === 'hyper' || k === 'hypersonic' ? 'almost nothing' : ''}</td></tr>`).join('')}</table>`;
}

export const CHAPTERS = [
  { id: 'start', title: 'Getting started', body: () => `
    <p>You lead one of 186 real nations in a present-day world that never ends. There is no victory screen: you set your own goals. Grow rich, build alliances, deter your rivals, conquer, or keep the peace for decades. Every other nation is run by the computer, and their leaders answer your diplomacy through Claude.</p>
    ${ul(['<b>The map</b> is a globe that fills the screen. Drag it with the mouse (or a finger) or use the arrow keys to turn it; scroll or pinch to zoom. The globe is slightly flattened, so more land fits on screen. Prefer a flat map? Menu → Map switches to one centred on your country, which wraps round east–west so the rest of the world sits on both sides. Click a province to open its panel on the left.',
      '<b>The top bar</b> shows your resources and the date, which is the real date and US Eastern time.',
      '<b>The dock</b> on the right opens the big panels: Nation, Research, Diplomacy, World news, United Nations, Military, Nuclear, Statistics, Log and this Handbook.',
      'City locations and rivers use Natural Earth and additional <a href="https://www.geonames.org/">GeoNames</a> data (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), filtered and projected to game borders. Roads, neighborhoods and control sectors are simulated.',
      '<b>The map modes</b>, bottom right, recolour the map. <b>Geographic</b> (the default, as in Call of War) paints the land by what it is (forest, farmland, desert, tundra) with no national colours: nations show by their bold borders and names, and armies by their tokens. <b>Political</b> fills each nation with its colour; diplomatic, economic, terrain, supply and air defense show the rest.',
      '<b>Keys:</b> arrow keys turn the globe, Escape closes panels and cancels moves, M mutes the sound.'])}
    <p>New to the game? The guided tour (button above) walks you through your first few minutes.</p>` },
  { id: 'time', title: 'Time', body: () => `
    <p>The calendar is the real clock: the date shown is today's and the time is US Eastern time. Time can't be sped up or paused, and the world keeps running while you are away. When you come back, the game replays the time you missed and gives you a briefing.</p>
    ${ul(['<b>A game day passes every 5 real hours.</b> Income, research, building, diplomacy and politics run on game days, so “per day” in the top bar means per 5 real hours. Build and research times are in game days.',
      '<b>Armies are five times faster than real life.</b> Marching, sailing and flying, battles, and taking ground run at five times the real pace: a march that would take 5 days takes 1.',
      'Seasons follow the real calendar. Historical scenarios keep their year but use today\'s date.',
      'Time-critical threats (a possible missile launch, a war about to start) go to your security commander if you are away or don\'t answer in time: it takes the cautious holding action and leaves the real decision to you. See Military → Security commander.'])}` },
  { id: 'modes', title: 'Play modes: pace, balance, challenges', body: () => `
    <p>Three choices on the New world screen decide how a world plays.</p>
    ${ul(['<b>Pace: Live</b> runs on the real clock, day and night, whether you are there or not (a game day every 5 real hours). <b>Pace: Session</b> is for sitting down to play: a game day every 5 real minutes while you play, and the world pauses when you leave. The clock still shows real Eastern time; only the game runs faster.',
      '<b>Balance: Fair</b> pulls every nation toward a typical mid-sized power: small nations get more income, stocks and forces, giants get less, and the order of nations is kept. Ireland, say, starts level with Germany and Britain.',
      '<b>Challenges</b> are short scenarios with a goal and a deadline, made for a session: Hold the Strait (Taiwan), The 38th Parallel (South Korea), Baltic Shield (Lithuania), Unify the Balkans (Serbia), Liberate Kuwait (USA), Celtic Tiger (Ireland).'])}
    <p><b>Operations</b> (World → Operations) is the board for a session:</p>
    ${ul(['<b>Missions:</b> up to 3 at once, offered fresh every game day from your situation: take or hold a province, industrialize a city, raise formations, finish research, win over a nation. Each pays days of income, research points, and experience for a general.',
      '<b>Decisions:</b> a small matter comes up every few minutes in a session (every couple of hours live), shown in a card on the map. If you leave it, the cautious last choice is taken.',
      '<b>Covert missions:</b> steal technology, sabotage industry or stir unrest. Each plays out in three phases (infiltrate, act, get out); any can fail, and getting caught on the way out costs relations.',
      '<b>Battles:</b> while your troops fight, a panel lists your battles with up to 3 orders each: artillery barrage, commit reserves, air support, fighting retreat.',
      '<b>Generals:</b> every army has a named general who gains experience in battle and from missions, rising from Brigadier to Field Marshal; each rank adds 5% firepower.',
      '<b>Home</b> (Menu → Home): a calm screen with a turning globe, the real clock, headlines and your worlds; session worlds wait while it is open.',
      '<b>Sessions:</b> the Operations tab counts this session (days, ground, battles, missions); End session (or coming back after a break) shows a recap and a goal for next time. Menu → War-room ambience plays quiet music while sound is on.'])}` },
  { id: 'security', title: 'Security commander and creative mode', body: () => `
    <p>Some threats come with a deadline. An <b>early-warning alarm</b> gives you about 25 real minutes (2 game hours) to retaliate or stand down. An <b>ultimatum</b> from a far stronger, hostile neighbour gives you 5 real hours (one game day) to pay or refuse; refusing may mean war.</p>
    ${ul(['If you don\'t answer in time, your <b>security commander</b> (Military tab, on by default) takes the cautious holding action so the decision waits for you: it holds fire on an alarm and never launches on warning, and it opens talks to buy another game day on an ultimatum, up to 4 times (each costs a little goodwill).',
      'When the other side will wait no longer, the commander follows your standing order: pay if the sum is under 10% of the treasury, or always refuse.',
      'Open threats show in Military → Security commander and in the Diplomacy inbox, with the real time left. Coming back after time away, a notice points to any still waiting.',
      '<b>Creative mode</b> (new game → Mode): your treasury, troops, steel, oil, uranium, research points and munitions never run out, and building and training are instant (switch that off in the Menu). Achievements are off in creative worlds.'])}` },
  { id: 'economy', title: 'Economy and resources', body: () => `
    <p>Your resources are money ($ billions), troops (manpower), steel, oil, uranium and research points (RP). The top bar shows each one and its daily change.</p>
    ${ul(['<b>Income</b> comes from your provinces\' GDP, raised by Industry and stability and cut by war, blockades, sanctions, occupation, pandemics and crises.',
      '<b>The budget</b> (Nation tab) splits spending between research (RP), development (GDP growth) and welfare (stability). What is left pays for your army and buildings.',
      '<b>Growth</b> is realistic: about 3% a year for rich nations and 6% for poor ones on the default budget. Development spending grows poor economies fastest.',
      '<b>The world market</b> trades steel, oil and uranium at world prices that move with supply, demand and wars. You buy at +6% and sell at −6%.',
      '<b>Energy:</b> every economy burns oil. Renewables, storage, next-generation nuclear and Wind and Solar farms cover part of the demand. Running out of oil costs up to 20% of output.',
      '<b>Debt:</b> you can borrow at a rate set by your credit rating (AAA to D). Lenders stop near 90% of GDP. Run dry with debts you can\'t service and you default: half the debt is written off, but you are shut out of the markets for a year and stability falls by 20. The IMF offers a rescue first, with conditions.',
      '<b>Development paths</b> (Nation tab): tourism, manufacturing, a tech hub or resource extraction. Each matures over two years, and you can switch every two years.',
      '<b>Population</b> grows each week, people migrate toward richer, stable neighbours, and battles create refugees.'])}
    <h4>Buildings</h4><p>Tap a site for its upgrade, timing and cost. Roads, settlements and rural districts share infrastructure. Garrison strength rises with fortifications. Select <b>Upgrade across provinces</b> to fund up to three levels in multiple peaceful provinces. Choose a spending limit and review the queue before paying. Steel mills supply steel and munitions factories use steel and money to replenish stocks.</p>${buildingTable()}` },
  { id: 'military', title: 'Armies and units', body: () => `
    <p>Armies are stacks of units. Recruit units in a province you own (its panel, on the left). They join the province's queue and appear when trained. Aircraft need an Air Base, and ships need a Naval Port.</p>
    ${unitTable()}
    ${ul(['<b>Selecting:</b> left-click an army to select it. Shift-click adds or removes armies. Hold the <b>right</b> mouse button and draw round several armies to lasso them (Shift + left drag, or the Lasso button at the bottom right, does the same). Left-drag pans the map. Esc clears the selection.',
      '<b>Orders</b> · Select Move or Attack, then hover to preview a route and arrival time. Click or tap to confirm. Escape or Cancel leaves the current orders intact. Hold stops movement. Right-click orders directly. Shift adds a waypoint.',
      '<b>Map tokens:</b> the plate\'s shape gives the domain: square for land forces, a pointed nose for aircraft, a rounded hull for ships. The picture on it is the main unit type, and the number is troops, aircraft (✈) or ships (⚓).',
      '<b>Routes:</b> zoom in to see the links between provinces: a pale road where vehicles can go, a red dotted track where only foot troops can (mountains with no road).',
      '<b>Split and merge</b> from the army panel. Armies in the same province can be merged.',
      '<b>Refits:</b> research raises the level each unit type can reach (0 to 3: +10% attack and −8% damage taken per level). Refit in friendly territory, out of battle, for a quarter of the unit\'s price per level.',
      '<b>Healing</b> follows hospital control. A secure hospital adds 4% daily health per level for its holder and allies. Station troops there for another 4%, or 6% with local power. Wounded armies below 90% can choose Recover at hospital to return to automatic orders at 90%. Battles at the unit’s location or less than 50% supply stop healing. A contested hospital suspends its bonus.'])}` },
  { id: 'combat', title: 'Combat', body: () => `
    <p>Hostile land armies at the same objective fight every game hour until one side is destroyed or retreats. Battles show on the map; click one to follow it.</p>
    ${ul(['Each unit has attack values against soft targets (infantry), hard targets (armor and vehicles) and air, and a defense value. A mix of unit types beats a pile of one type.',
      'Defenders get +10% in their own or allied land, +15% per level of fortifications, and +15% more on home soil.',
      'Air superiority over a battle gives +15% to the side that has it and −10% to the other.',
      'Attacking across a river with no standing bridge is an assault crossing: heavy losses on the first day.',
      'Open a province and choose <b>View buildings on map</b>. Use Move to preview a march. An amber route requires a declaration of war. Check the countries involved and confirm or cancel. Tap a building to choose a land army or use a selected group. Attack and hold keeps troops there. Send a second army to the same building to reinforce it, or to a different site to take both at once.',
      'Choose <b>Capture province</b> to let troops move between buildings automatically. Each flag shows the current holder. Only secure capture areas count. Support sites affect supplies and operations. A capture bar tracks the current attempt. Supply shortages, forts and urban terrain slow capture.',
      'Hold a junction or port together with occupied factories, mines or labs to receive partial production. Losing either end interrupts deliveries. Select a location to see what it provides.',
      'Take the gate and Capitol, then secure enough of the remaining areas to reach 7 of 13. Hold them for six consecutive game hours. National capitals require 9 of 13 for ten hours. Losing control, interrupted supply or renewed fighting resets the clock.',
      'Capturing every province of a nation ends it. Take its capital and the rest of the world takes notice.'])}` },
  { id: 'terrain', title: 'Terrain, seasons and supply', body: () => `
    <p>Terrain is an obstacle to engineer through, not just a slowdown.</p>
    ${ul(['<b>Mountains:</b> tanks, mechanized units and artillery cannot cross a mountain border with no road, pass or tunnel. Infantry and special forces can, slowly and with losses. Named real passes (Brenner, Khyber, Simplon…) carry roads at real altitudes.',
      '<b>Engineering:</b> engineers build roads, tunnels, bridges and railways on borders. What they build stays on the map for whoever holds the ground. Heavy-lift operations (cranes, ropeways, helicopters) can haul vehicles over roadless ground: multi-day operations in stages, exposed to attack.',
      '<b>Rivers:</b> bridges let you cross freely. They can be blown up by your own troops or from the air. A major river with no bridge needs a Bridging Unit (pontoon bridges) for vehicles; foot troops go over in boats.',
      '<b>Seasons</b> follow the calendar and the latitude: winter snows close high passes, spring thaw and autumn rain bring mud, monsoons stop vehicles, and cold hurts troops without the right gear.',
      '<b>Munitions</b> (top bar) are a national stock of shells, missiles and rounds. Battles use them up, artillery fastest; your arms industry refills the stock to a reserve from steel and money (at war, short of steel, it buys abroad at a high price). With none left, every army fires at half strength.',
      '<b>Fuel:</b> vehicles, aircraft and ships burn oil while they move, on top of their daily upkeep. Without oil at home, armies beyond your borders run short of supply.',
      '<b>Building, Call of War style:</b> open a province of yours. Under way shows what is being built and trained (construction and production run side by side, one building at a time), with time left, Rush and Cancel (full refund before work starts, half after). Construction has a card per building with its level, effect, cost and real build time. Buildings stand on the map above each province when you zoom in, with their level on a badge and a progress bar while one goes up. The tabs at the top of the panel jump to each part; Province shows what it makes each game day and its morale.',
      '<b>Roads, bridges, railways and tunnels</b> are built from a province you hold toward a neighbour, no units needed; Engineers holding position there make it up to 2.5× faster.',
      '<b>Supply</b> comes from your own and allied land and is hauled forward through provinces you hold, over the real terrain. Below 50% supply an army fights weaker, slows, loses strength every day and cannot heal. Forward supply depots help. Overseas armies are supplied by sea unless an enemy fleet blockades the route. The Supply map mode shows your supply.'])}` },
  { id: 'sea-air', title: 'Navies, air power and missiles', body: () => `
    <p><b>Military construction</b> is available in the province panel and at your civic center. Request air bases, missile silos, munitions facilities and coastal ports. A foreign air base requires access, a 12-hour review and either an alliance or +25 host relations. The sponsor pays on approval. The host owns the base.</p>
    <p><b>Seas</b> are a grid of about 3,500 named sea zones. Fleets sail zone to zone and hold them. Armies cross on transports and can't fight at sea. Straits and canals (Bosporus, Suez, Panama, Hormuz…) are natural choke points. An enemy warship off your port blockades it and cuts your sea trade. Submarines are hidden, and carriers launch air strikes along coasts.</p>
    <p><b>Air wings</b> stay at an air base and fly missions within range: about 1,300 km for fighters, 900 km for drones and 4,500 km for bombers. Missions:</p>
    ${ul(['<b>Patrol:</b> intercept enemy aircraft over a province and its neighbours.', '<b>Air superiority:</b> win the sky over a battle.', '<b>Strike:</b> bomb enemy forces.', '<b>Interdiction:</b> slow and wear down enemy movement and supply.'])}
    <p><b>Fleet readiness</b> appears under Military. Station a fleet at sea and open a hostile province to choose a sea launch. Each naval group has four cells and each submarine has two. Firing consumes arsenal stock and cells. Allow six hours to reset and return to a secure home port to refill spent cells. A level-one port needs 12 hours. A blockade interrupts service. Carriers can switch from strikes to coastal air cover.</p>
    <p><b>Reconnaissance</b> requires a secure runway. Select a fighter or drone wing and pick a province or sea zone. Military shows the report after the flight. Defenses can limit coverage. Reports go stale after 12 hours and expire after 48. Submerged contacts remain unconfirmed.</p>
    <p>Other drone swarm and loitering missions can operate without an air base. Swarms saturate air defense, and loitering munitions hunt high-value targets.</p>
    <p><b>Conventional missiles</b> are built into a national arsenal and fired at forces or infrastructure in range.</p>${missileTable()}<p>The Air defense map mode shows each province's protection.</p>` },
  { id: 'research', title: 'Research', body: () => `
    <p>There are ${TECHS.length} technologies in eight branches: Land, Engineering, Air, Sea, Strategic, Economy, Society and Intel. Research has no timers: buy a tech with research points once its prerequisites are met. You earn RP from the research budget and Research Labs.</p>
    ${ul(['The Research tab opens <b>by category</b>, as in Call of War: Infantry, Armor, Artillery & Air Defense, Air, Naval, Engineering, Secret Weapons, Intelligence & Cyber, Economy and Society. Each shows its technologies in columns by tier; a dot on a tab means something there is affordable now. <b>Full tree</b> shows the whole zoomable graph, and <b>List</b> a plain list.',
      'Techs unlock units, buildings and abilities, and carry small bonuses: attack, speed, income, stability, healing and more.',
      'A tech is cheaper when allies or trade partners already have it (−15%, or −25% when three or more do). Techs can be traded in deals or stolen by spies.',
      'Late technologies include AI-assisted command, laser air defense and a military space constellation.'])}` },
  { id: 'diplomacy', title: 'Diplomacy', body: () => `
    <p>Every pair of nations has an opinion of each other, from −100 to 100. It moves with treaties, aid, threats, wars, and what you do to their friends.</p>
    ${ul(['<b>Talk:</b> open a nation (Diplomacy tab, or right-click its land) and write to its leader. With the AI on, leaders reply in their own voice and decide from their interests and personality: hawk, dove, opportunist or isolationist.',
      '<b>Deals:</b> offer money, goods, provinces (never a capital), technology and treaties in any mix. The panel shows how their advisers see the offer. They may accept, refuse or counter-offer.',
      '<b>Treaties:</b> trade agreements (income for both), non-aggression pacts, military access, defensive alliances, ceasefire and peace.',
      '<b>Pressure:</b> aid, sanctions, demands, ultimatums and declarations of war.',
      '<b>Peace deals</b> can return or cede provinces, make the loser a puppet, demand reparations, or create demilitarized zones.',
      '<b>The United Nations:</b> table condemnations, ceasefires, sanctions regimes and peacekeeping. The Security Council has vetoes.',
      '<b>The world acts on its own:</b> blocs grow and split, new pacts form against rising powers, and strong nations make demands. All of it is in World news.'])}` },
  { id: 'intel', title: 'Intelligence and cyber', body: () => `
    <p><b>Fog of war.</b> You see foreign forces live only in and next to your own ground and the provinces your forces stand in (drones see two provinces out, and an air mission shows its target area), through your allies' eyes, and anywhere in a country where your spy network is 40 or more. Everything else is hidden.</p>
    ${ul(['<b>Satellites are not a live feed.</b> Recon Satellites photograph foreign forces once a game day; a Military Space Constellation does it every 6 game hours. A spy network of 20+ sends a daily report on that country. These reports never put markers on the map: they become an estimate in the country\'s panel (Diplomacy, or the Intelligence button on any of its provinces): troops, aircraft and warships, give or take 12% from satellites or 30% from agents, how old the report is, and where the largest concentrations were.',
      'Battles are shown where you can see them, or where you fight.'])}
    ${ul(['<b>Spy networks</b> (0–100) grow while you fund them. At 30 you learn their arsenal. Operations need a minimum network and can fail: sabotage industry, burn fuel depots, stir unrest, or steal a technology you choose. A failed plot is likely to be exposed: their opinion of you drops by 25 and your network is rolled up.',
      '<b>Cyber attacks</b> (with Cyber Defense research) hit power grids, banks, military communications or logistics for a few days. Attacks can be traced back to you.',
      '<b>Anti-satellite strikes</b> blind an enemy in orbit for 60 days, and the debris angers everyone.'])}` },
  { id: 'nuclear', title: 'Nuclear weapons', body: () => `
    <p>The nine real nuclear powers start with approximate real arsenals. Anyone else can research a nuclear program, which in the NPT means a secret one that inspectors or spies may expose. Exposure brings world anger and a sanctions vote.</p>
    ${ul(['<b>Doctrine</b> (Nuclear tab): no first use, flexible response or launch on warning. Computer nations read it when deciding whether to attack you.',
      '<b>Early warning</b> radar and satellites detect launches. False alarms happen. On one, the game pauses and you choose to retaliate or stand down.',
      '<b>A secure second strike</b> (submarines at sea, road-mobile launchers, hardened silos) is what makes your arsenal a deterrent.',
      '<b>Escalation</b> runs from alert to tactical use, to strikes on military targets, to strikes on cities. Every step brings world outrage, and nuclear winter follows heavy use.',
      '<b>Arms control:</b> two nuclear powers can cap or cut their arsenals in a deal, with inspections.'])}` },
  { id: 'gov', title: 'Government and the daily brief', body: () => `
    <p>Every nation has a <b>regime</b>: democracy, hybrid regime, autocracy, theocracy or military junta. It decides who holds power and how you lose it: elections in democracies, managed elections in hybrids (hard to lose), and coups everywhere else.</p>
    ${ul(['<b>Power blocs</b> (Government tab): the military, the security services, business, labour, the clergy, the media, the young and the regional elites. Each approves of the government or not, and each matters more or less depending on the regime: in a junta the army is almost everything, in a democracy business, labour, the media and the regions weigh most. Their approval moves each week with what you do: wars, losses, welfare, research and development spending, sanctions, the economy, purges.',
      '<b>Legitimacy</b> is the influence-weighted approval of the blocs: whether those who matter accept your right to rule. It feeds stability. <b>Public approval</b> is what voters think, and decides elections.',
      '<b>Coups:</b> outside democracies, an angry army or security service, low stability and rogue officers raise the risk each week (shown on the Government tab). Placate the blocs that matter (each costs money and annoys a rival bloc), or purge.',
      '<b>The cabinet:</b> seven named ministers (Defence, Interior, Foreign Affairs, Finance, Intelligence, Health, Justice) with competence, loyalty and an outlook. A good Finance minister lifts income a few percent, Interior steadies the country, Defence slows war weariness. Doves and reformers may resign when you go to war, hawks and hardliners when you make peace. Disloyal ministers leak. Replace one from three candidates ($0.5B).',
      '<b>Security agencies:</b> foreign intelligence (spy operations), domestic security (counter-intelligence and coup-proofing), military intelligence (how reliable reports on enemy forces are) and the police (whether protests spread). Each has loyalty, competence and a share of rogue officers. Cut their funding or lose legitimacy and rogue cells grow. A purge clears them but costs competence and shakes the security services; an oversight reform roots them out slowly.',
      '<b>Standing orders:</b> what ministers do without asking, also while you\'re away. Finance can cut research and development before the treasury runs dry; Defence can move idle armies toward threatened borders each week.',
      '<b>Changing the system:</b> open up (toward democracy) or tighten control (toward autocracy). Either is a crisis: stability −15, and the blocs reshuffle.',
      '<b>The daily brief</b> (top of the side bar) arrives every game morning: threats near your borders, the home front, the economy and the world. Each item has a confidence (high, moderate or low) and a source. Satellite photos and agents\' reports can be out of date or wrong. Click an item with a place to see it on the map.'])}` },
  { id: 'crime', title: 'Crime, drugs and cartels', body: () => `
    <p>Organised crime has a strength (0–100) in every nation, concentrated in border, coastal and big-city provinces. It brings homicides, corruption (lost tax) and lower stability. Cartel states start strong: Mexico, Colombia, Honduras, Ecuador, Afghanistan, Myanmar and others.</p>
    ${ul(['<b>The drug trade</b> moves along real routes: Mexico to the United States (fentanyl, meth, heroin); Andean cocaine through Central America, the Caribbean, West Africa and Atlantic ports; Afghan heroin by the Balkan, Northern and Southern routes; the Golden Triangle; Dutch and Belgian synthetic labs. The <b>Crime</b> map mode draws them: thicker where more gets through, redder where more is seized.',
      '<b>Seizures</b> come from every country along a route and the buyers\' own borders: police, border security and joint operations. Corruption blunts them. Demand barely moves, so seizures mostly raise the price, and a route squeezed hard pushes trade onto the others.',
      '<b>Trafficking money</b> (about a fifth of retail) goes to producers and transit states and keeps their cartels strong. Banks that track money (anti-money-laundering) and terrorist designations take a cut of it.',
      '<b>Consumers pay</b> in overdose deaths (synthetics kill most), crime and political anger: rising overdoses turn the regions and labour against you. Treatment and decriminalisation save lives; a regulated legal market takes part of the trade from the cartels. Each choice pleases some blocs and angers others (the clergy, the young, the security services).',
      '<b>Guns:</b> loose American gun laws arm the cartels from Mexico to Colombia. Gun laws at home change your own homicide rate, and anger or please different blocs.',
      '<b>Abroad</b> (Crime and drugs tab): joint operations (they must trust you), extradition treaties, designating a country\'s cartels as terrorist organisations (they resent it), and strikes on labs. With consent, strikes are part of the partnership. Without it, they are a sovereignty crisis: their opinion of you collapses, the world disapproves, and a hawkish government may answer with war. The computer does this too: a hard-hit hawkish neighbour may designate and strike.',
      '<b>Prisons</b> cost about $40,000 per prisoner a year. Prohibition and heavy policing fill them.'])}` },
  { id: 'migration', title: 'Borders and migration', body: () => `
    <p>People leave for reasons: poverty, war, instability, cartel violence, repression, economic collapse. The skilled leave first from repressive or stagnant countries (brain drain). They follow real routes: Central America and Mexico to the United States, the Sahel and North Africa across the Mediterranean, the Middle East through Turkey, South Asia to the Gulf, Central Asia to Russia, Venezuela to its neighbours, Ukraine westward. Some regimes let no one out.</p>
    ${ul(['<b>Your policy</b> (Borders and migration tab): open, managed (quotas by skill and family) or closed. Closed borders don\'t stop people coming: more of them cross irregularly, and border security (the same level as against drugs) decides how many get through.',
      '<b>Asylum rules</b> (generous, standard, restrictive) decide how many people fleeing wars next door you take in. Restrictive rules turn many back and cost you a little with the democracies.',
      '<b>Programmes:</b> an amnesty gives status to those already here (business and the young approve; the regions don\'t); a deportation drive removes about 1% of the undocumented a week at about $15,000 each, pleasing the regions and angering business, the media and your partners.',
      '<b>Citizenship by birth:</b> everyone born here (most of the Americas, including the US), children of legal residents only (the UK, Germany, Australia, France) or by descent only (most of Europe, Asia, Africa and the Gulf). Under the stricter rules, children born to foreign parents stay foreigners, integration is slower and the country pulls fewer migrants. Abroad the change barely registers; at home the regions approve and the media and the young object (or the reverse). Where birthright citizenship is in the constitution (the US, Canada, Mexico, Brazil, Argentina), a democracy must win in the courts first: about six months, and they may strike it down.',
      '<b>Removing more than the undocumented:</b> you can also remove non-citizen residents, or strip foreign-born citizens of citizenship and expel them. Both hurt the economy and research, turn business, the media and the young against you, and anger the home countries and the democracies; the second is condemned almost everywhere, and in a democracy the courts will usually stop it.',
      '<b>Effects:</b> arrivals add workers and growth (more once integrated) and the skilled add research. New arrivals cost money at first, asylum seekers more. A society that changes faster than it can absorb sours: the regions, labour and the clergy turn, and stability falls. The Gulf states, built on foreign workers, absorb far more. Countries losing people lose output and research, but their diaspora sends money home: Mexico about $40B a year, India about $70B.',
      '<b>Migration diplomacy:</b> pay a transit country to hold migrants back for a year (as the EU does with Turkey and Libya); resettle refugees from an overburdened host (they are grateful); or, if migrants pass through your country, wave them toward a rival to pressure it, a hostile act the world notices. The computer does all of this too.',
      '<b>The Migration map mode</b> shades countries by net migration and draws the year\'s biggest flows.'])}` },
  { id: 'laws', title: 'Laws and society', body: () => `
    <p>Every country has a law book, a society with its own values, a religion and, sometimes, movements that want something from you (Laws and society tab).</p>
    <p>In Laws and society, enable the fictional influence scenario to investigate lobbying and draft bills. Write a title and text, then choose the binding game effect. Existing society laws go through the usual parliament or decree process. The record tracks votes and court challenges.</p>
    <p>In the scenario, pressure on two caucuses affects support for oversight. Evidence comes from independent inquiries. A civil ethics law and at least 70 evidence unlock court action. Constitutional amendments require 67 votes. An executive constitution also requires 65% public and military approval. Restoring elections requires 50% public and 40% military approval.</p>
    ${ul(['<b>Passing a law:</b> in a democracy parliament votes after about three weeks and may refuse (the tooltip shows the odds: approval, legitimacy and how far the law is from what people believe). A hybrid regime\'s parliament votes within a week and rarely refuses. An autocrat decrees.',
      '<b>The courts</b> in a democracy strike down most laws that curb protected rights (speech, protest, surveillance). Packing them makes that rare, but costs legitimacy and alarms the media, the young and the democracies abroad.',
      '<b>Fit:</b> each law is scored against your society\'s values. Laws far ahead of or behind your people cost stability and anger the blocs that disagree. Abroad, like-minded countries warm to you and opposed ones cool.',
      '<b>Values</b> (religiosity, progressive vs traditional, individualism, trust, nationalism, tolerance) start from real differences between countries and move about half a point a year: prosperity, education, the law, the media and migration push them.',
      '<b>Religion:</b> a state religion and funding please the clergy and raise religiosity; secularism pleases the young. Governments with the same state religion warm to each other.',
      '<b>Emergency powers</b> damp protests but drain legitimacy faster the longer they last; in a democracy the courts end them after about three months.',
      '<b>Movements</b> (labour, religious revival, youth, nationalist, separatist) grow from grievances. Give them what they want, co-opt their leaders with money, or suppress them, which costs legitimacy and may radicalise them.'])}` },
  { id: 'media', title: 'Media and propaganda', body: () => `
    ${ul(['<b>The landscape</b> (Media tab): press freedom, who owns the outlets (free, pressured, state-controlled), whether foreign platforms are open, and state media. Control extends your reach but costs press freedom, trust, the young and the democracies\' goodwill.',
      '<b>Themes:</b> up to two at a time (patriotism, faith, family, tolerance, progress, an enemy image) carried by news, series, films and influencers. They slowly shift your society\'s values, faster with more reach.',
      '<b>Campaigns</b> run 60 days: rally for war against a named enemy, calm the country, or blame outsiders.',
      '<b>War support</b> rises when you defend, name an enemy and rally the country, and falls with losses (faster under a free press). In a democracy an unpopular war wears the country down faster.',
      '<b>Abroad:</b> foreign-language broadcasting, covert influence campaigns that sap a rival\'s stability and trust, and election interference. Any of it can be exposed: their opinion of you −30, the democracies −3. A counter-disinformation agency blunts what others do to you and catches more of it.'])}` },
  { id: 'frontier', title: 'AI, automation and superintelligence', body: () => `
    ${ul(['<b>The AI branch</b> of research runs from frontier models to general intelligence and superintelligence, with alignment research and the policies a post-work economy needs.',
      '<b>Automation</b> (AI and automation tab) rises toward a ceiling your research sets. It makes the country richer and multiplies research, and it puts people out of work: unemployment and inequality rise, and labour and the young turn on you.',
      '<b>Share the gains:</b> retraining turns displaced workers into new kinds of work, a robot tax pays for it but slows adoption, and a universal basic income takes much of the anger out of joblessness, at a price.',
      '<b>The risk:</b> general intelligence and superintelligence go wrong without alignment research, safety spending or rules: sabotage, runaway systems, and at worst a loss of control. Provably Aligned Superintelligence ends the risk.',
      '<b>The race:</b> the first country to general or superintelligence alarms the rest.'])}` },
  { id: 'space', title: 'Space: the race for the solar system', body: () => `
    ${ul(['<b>The Space branch</b> opens the Moon, Mars, the asteroid belt, Europa and Titan. Build a spaceport (Space tab), launch transports and send them to found outposts on free sites. A major power can reach Mars in about six months.',
      '<b>Settlements</b> grow from outposts into colonies and cities, and yield money, research and steel. Water ice grows them fastest; helium-3 and rare elements pay best.',
      '<b>War in space:</b> warships fight fleets of countries you are at war with; troop landers seize enemy settlements whose defenses they beat once the orbit is yours; orbital defenses protect your own.',
      '<b>From orbit:</b> with Kinetic Bombardment, warships in Earth orbit strike enemy provinces; orbital lasers add a level of missile defense.'])}` },
  { id: 'frontierbase', title: 'The Frontier: your second base', body: () => `
    <p>The <b>🪐 Frontier</b> button in the top bar switches to a separate game on the Moon, Mars, the asteroid belt, Europa and Titan. Earth keeps running while you are there. If you only want Earth, you never have to open it.</p>
    ${ul(['<b>The solar system</b> is the first view: planets move with game time, and coloured arcs show who holds each world. Commission a <b>flagship</b> there and right-click a world to send it. The voyage takes game days; where it is, your forces fight better and build faster. Research refits it up to a starship.',
      '<b>Stations:</b> habitat rings and, later, O\'Neill cylinders in Earth orbit, at L5 or round worlds where you hold ground. They fill with people, pay and research.',
      '<b>The war room:</b> you watch the Frontier as holograms on your flagship\'s war-room table. Provinces glow in their owner\'s colour; zoom in on one of yours to see the colony and everything built there.',
      '<b>Settling:</b> like early Earth, crews can found an outpost in any free province they can reach. Habitats and medical centers bring settlers; with enough buildings an outpost becomes a colony, then a city.',
      '<b>Among the stars:</b> star colonies have maps of their own (open them from Beyond). Send warships there with sealed orders: attack, blockade or escort. News comes back at light speed.',
      '<b>Getting there:</b> settle your first site from the Space tab. Your first outpost on each world comes with a landing pad and starter supplies.',
      '<b>Materials and water ice</b> pay for everything. Mines, ice mines and supply runs from Earth (at a landing pad) bring them in. Every crew member drinks half a unit of ice a day.',
      '<b>Buildings:</b> habitats (room for 6 crew), mines, ice mines, helium-3 extractors (money for Earth), fabricators (make units), landing pads, comms relays (autonomous units fight better) and defence batteries.',
      '<b>Forces:</b> crewed troops, robot rovers, drone swarms, railgun batteries (they hit the next region too), point-defense lasers (they cut drone swarms down), AI command nodes and, after superintelligence, autonomous assault frames.',
      '<b>Only people take ground:</b> drones and robots wear a garrison down, but only crews (or assault frames) can claim or capture a region. Found outposts by marching crews into a free neighbouring region.',
      '<b>Controls:</b> each planet is a globe: drag it or use the arrow keys to turn it, the wheel zooms. Click a region or force; right-click (or the panel) to move or attack. Attacking a nation at peace asks whether to declare war.',
      '<b>Rules of engagement:</b> human in the loop (safer, slower), on the loop, or full autonomy (deadlier, but mistakes anger democracies and raise AI risk).'])}` },
  { id: 'longroad', title: 'The long road: other stars and beyond', body: () => `
    ${ul(['<b>Earth from orbit</b> (Space tab): drop troops from landers in Earth orbit onto enemy provinces; shoot at enemy ships in orbit; space solar power and the space elevator; orbital recon shows every enemy province.',
      '<b>Law in space</b> (Space tab): put a regime to a UN vote: the Outer Space Treaty, peaceful use only, or property rights. Share a colony with an ally, or trade settlements in a deal.',
      '<b>After superintelligence</b> (AI tab): rights for AI minds, AI in government, human augmentation and a four-day week. Watch the share of income going to the owners of AI, and anti-machine protests.',
      '<b>AI arms control</b> (AI tab): propose or join a pause on superintelligence, with inspections; sabotage a rival\'s data centres.',
      '<b>Beyond</b> (Frontier): send probes to nearby stars, then colony ships built at an O\'Neill cylinder. Far colonies get orders only at light speed and slowly drift apart; jump gates (speculative) keep them close. The Brane Drive (science fiction) sends arks into other universes with their own physics. Voyage times are compressed for play.'])}` },
  { id: 'aileaders', title: 'AI leaders', body: () => `
    <p>On the website, the other governments are run by an AI model (Gemini). Every few game days a batch of them reviews the world: the headlines, real-world news, their wars, economy, elections and the incidents involving them. Each then decides what to do, in character.</p>
    <p>Reviews alternate between foreign policy and home affairs. In a cabinet review a government sets its budget for research, development and welfare, decides whether its army should grow or shrink, picks what to research and build and its development path, and acts on prices, crime, migration and its laws. All of it follows one rulebook for competent government: invest for the long term, keep the books healthy, arm in proportion to real threats, fit laws to the society, diplomacy before force, and answer the news in proportion.</p>
    ${ul(['<b>What they can do</b> is what you can: war and peace, treaties, sanctions and aid, spying and covert influence, false flags, proxies, strikes, regime change, laws, media, the central bank. Each choice is checked against the same rules you face.',
      '<b>Their armies</b> still move and fight under the built-in AI, which reacts every hour.',
      '<b>Their intentions</b> show in a country\'s panel when your spy network there is strong enough, or when they are your ally.',
      '<b>A daily budget</b> (Diplomacy tab) keeps the game inside the AI\'s free quota. When the quota or the budget runs out, governments follow built-in rules until it resets, and still write back.',
      '<b>Inside Claude</b>, pages can\'t reach the website, so the Gemini-powered leaders live on the website version. Claude can stand in there if you choose it.'])}` },
  { id: 'incidents', title: 'Incidents and false flags', body: () => `
    <p>Intelligence is never certain (Incidents tab). Reports of a chemical attack, a missile strike, troops massing, a secret bomb programme or an airliner shot down arrive with a confidence level, and some are wrong.</p>
    ${ul(['<b>Why a report may be false:</b> a misreading or a source who lied; a rogue faction of your own agencies faking it to push you to war; another country staging it to set you against the accused.',
      '<b>Your choices:</b> go to war, a limited strike, sanctions or a condemnation; investigate first (real days, $0.5B and some political capital; the faction behind it will obstruct you); or set it aside.',
      '<b>The truth comes out</b> through an inquiry, a leak (likelier with a free press and disloyal ministers) or, months later, history. Acting on a lie costs legitimacy, approval and friends.',
      '<b>A false flag of your own</b> makes a war look justified for 60 days. If it is exposed, legitimacy collapses, allies leave and you face a tribunal and a snap election, or a coup.'])}` },
  { id: 'interv', title: 'Interventions abroad', body: () => `
    ${ul(['<b>Regime change</b> (Interventions tab): win the war, take the capital, dissolve the government. The country stays on the map as your client under an occupation authority. Hold elections after 60 days, then leave or stay.',
      '<b>Occupation:</b> purging the old regime feeds an insurgency, and so do foreign fighters and a divided society. Your troops, reconstruction contracts and time wear it down. Casualties come home as war weariness.',
      '<b>Precision campaigns:</b> strike the leadership, nuclear and chemical sites, the air force or the navy, or impose a no-fly zone. The state survives, and hates you.',
      '<b>Strangling a state:</b> cut it off from the banks and seize its reserves. The regime collapses or digs in; everyone else wonders if their money is safe with you.',
      '<b>Proxies:</b> arm rebels, fund the opposition, back a coup or separatists. They can be exposed, and they can turn on you.',
      '<b>Failed states</b> breed refugees, armed groups and smuggling, and the region remembers who broke them.'])}` },
  { id: 'security', title: 'Terrorism and security', body: () => `
    ${ul(['<b>Armed groups</b> (Security tab) have a home, cells in other countries, a cause and sometimes a state backer. Wars, occupations, strikes and proxies that turn make them grow.',
      '<b>Domestic extremism</b> grows from nationalism, intolerance, anger about migration, recession and distrust.',
      '<b>Protection</b> comes from surveillance law (Laws and society), watch lists, border screening and a competent domestic security service, and costs civil liberties. Abuses pile up and may come out in a scandal.',
      '<b>Raids and drone strikes</b> break up cells and kill leaders. Raids abroad violate sovereignty; drone strikes kill civilians often enough to recruit more fighters.',
      '<b>After a big attack</b> a prepared government gets a rally and an unprepared one the blame. For 60 days people want tougher laws.'])}` },
  { id: 'econ', title: 'Economy and daily life', body: () => `
    ${ul(['<b>Inflation and rates</b> (Economy tab): an independent central bank raises rates when prices rise; a bank under your control lets you keep money cheap, and inflation follows.',
      '<b>Prices people pay:</b> energy, food and housing add up to a cost of living that moves approval and stability. Subsidies help and cost money every week. A squeeze brings strikes and protests.',
      '<b>Jobs and inequality:</b> unemployment follows rates and growth; inequality follows taxes, the minimum wage, welfare and corruption.',
      '<b>Public health:</b> extra funding, lockdowns, closed borders and vaccination drives in a pandemic; overdoses come from the drug trade.',
      '<b>Corruption:</b> a genuine drive cuts it and scares the bosses; a fake one jails your rivals.',
      'Starting figures are approximate (late 2026).'])}` },
  { id: 'home', title: 'Stability, politics and world events', body: () => `
    ${ul(['<b>Stability</b> (0–100%) moves toward a target built from welfare, wars and war weariness, sanctions, occupation, debt, protests, elections and world events. The Nation tab lists every part.',
      'Below 35% protests cut city output, and below 20% they become riots. Unstable autocracies risk a coup.',
      '<b>Elections:</b> democracies, yours included, vote every four years. A win brings a mandate; a loss brings a hostile parliament.',
      '<b>World events:</b> earthquakes, hurricanes, floods, droughts and wildfires where they really happen, pandemics that spread until a vaccine arrives, global financial crises, and revolutions in collapsing states.',
      '<b>The World Chronicle</b> (World news) is a monthly newspaper review of the world. The AI can write it in a period style.'])}` },
  { id: 'real', title: 'Real-world news', body: () => `
    <p>Real headlines can shape your world. Each report becomes a handful of effects: tensions between nations, stability, economic shocks, disasters, sanctions, treaties, wars and ceasefires, changes of government, and commodity prices.</p>
    ${ul(['<b>The daily wire:</b> when it is set up and you are signed in, the game picks up new reports every 15 minutes.',
      '<b>Paste a headline</b> (World news → Real-world news) and the AI turns it into effects. You see them before anything changes.',
      '<b>Your world may have diverged:</b> each effect is checked against it. A ceasefire between two countries that are not at war in your world, or news about a nation you have conquered, is skipped, with the reason shown.',
      '<b>Your own nation</b> is never changed without your say. Choose <i>Ask me first</i> (the default), <i>Let it happen</i>, or <i>Keep my nation out</i>.',
      'It fits naturally: the game\'s calendar is always today\'s real date.'])}` },
  { id: 'laredo', title: 'Laredo · Training exercises', body: () => `
    <p>Take either side of a river crossing. Each exercise opens separately and keeps its orders outside your campaign. Pause the campaign first if you want to stop its clock.</p>
    <p><a href="drills/Laredo.html" target="_blank" rel="noopener">Crossing tabletop</a> · Try three openings or pass the screen between turns.</p>
    <p><a href="drills/Laredo-movement.html" target="_blank" rel="noopener">Movement</a> · Queue at the bridge or clear the orchard approach.</p>
    <p><a href="drills/Laredo-support.html" target="_blank" rel="noopener">Support and evacuation</a> · Find the convoy, verify reports and cover a withdrawal.</p>` },
  { id: 'goals', title: 'Statistics and achievements', body: () => `
    ${ul(['The Statistics tab ranks every nation by GDP, military power, territory and population, with graphs over time.',
      'There are 28 achievements, measured against where your nation started, so the United States can\'t earn "become the largest economy" on day one.'])}` },
  { id: 'saves', title: 'Saves, worlds and scenarios', body: () => `
    ${ul(['The game saves itself every 90 seconds: in the cloud when you are signed in, and always in this browser.',
      'Menu → <b>Saved worlds</b> holds up to 8 worlds. Load, rename, delete, or save as a new slot. Starting a new game takes a fresh slot.',
      '<b>Scenarios</b> (new game screen): start in a projected year up to 2040, at a tension level from Détente to Brink of war, with the computer nations\' aggression of your choice.',
      'Copy save code and Load save code move a world between browsers.'])}` },
];

export function handbookHTML(q = '', open = null) {
  const qq = q.trim().toLowerCase();
  const list = CHAPTERS.map(c => ({ c, html: c.body() })).filter(x => !qq || x.c.title.toLowerCase().includes(qq) || x.html.replace(/<[^>]+>/g, ' ').toLowerCase().includes(qq));
  let h = `<div class="kick">Handbook</div><h2 class="ttl">How War works</h2>`;
  h += `<div class="actions"><button class="btn-blue" data-act="tour">Take the guided tour</button></div>`;
  h += `<input type="search" id="hbq" placeholder="Search the rules" value="${esc(q)}" aria-label="Search the handbook" style="margin-top:10px">`;
  if (!list.length) h += `<p class="note">Nothing matches "${esc(q)}".</p>`;
  h += list.map(({ c, html }) => `<details class="hbc" data-ch="${c.id}" ${open === c.id || (qq && list.length <= 3) ? 'open' : ''}><summary>${esc(c.title)}</summary><div class="hbb">${html}</div></details>`).join('');
  return h;
}
