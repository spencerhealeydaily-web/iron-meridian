// The simulation runs 4.8 game hours per real hour (state.js RATE: a game day every 5 real hours). Armies march,
// fight and take ground PACE times faster than that, so they move exactly five times the real pace.
export const PACE = 25 / 24;
// Munitions (shells, missiles, small-arms rounds): a stock each nation keeps, made by its arms industry from steel
// and money, and used up in battle. Per formation per game day of fighting, by class; artillery fires twice as much.
export const AMMO = { use: { soft: 3, hard: 4, air: 3, naval: 4 }, arty: 2, reserve: 8, perSteel: 1, cost: 0.01, buy: 0.06, out: 0.5 }; // buy: $B per unit imported when steel runs short (at war)
// Fuel: oil burned per game hour on the move, per formation (vehicles, aircraft, ships); foot troops burn none.
export const FUEL = { hard: 0.012, air: 0.03, naval: 0.02 };
// Static game tables. Pure data — no DOM.

export const VERSION = 4; // save format version: bump it and add a step to MIGRATIONS (state.js) whenever saved state changes shape
export const RES = ['money', 'manpower', 'steel', 'oil', 'uranium', 'rp'];
export const RES_LABEL = { money: 'Money', manpower: 'Manpower', steel: 'Steel', oil: 'Oil', uranium: 'Uranium', rp: 'Research' };

// Unit classes: soft (infantry-like), hard (armored), air, naval
// atk: [vsSoft, vsHard, vsAir, vsNaval]; def multiplies incoming damage (lower = tougher)
export const UNITS = {
  militia:  { name: 'Militia',          cls: 'soft',  hp: 60,  atk: [3, 0.6, 0, 0],   def: 1.15, spd: 90,  cost: { money: 0.03, manpower: 4, steel: 0 },   days: 1,   upkeep: 0.0003, tech: null,       sym: 'MIL' },
  infantry: { name: 'Infantry',         cls: 'soft',  hp: 100, atk: [6, 2, 0.5, 0],   def: 1.0,  spd: 110, cost: { money: 0.25, manpower: 10, steel: 2 },  days: 2,   upkeep: 0.0015, tech: null,       sym: 'INF' },
  mech:     { name: 'Mechanized',       cls: 'soft',  hp: 120, atk: [7, 4, 0.8, 0],   def: 0.85, spd: 190, cost: { money: 0.6, manpower: 10, steel: 6, oil: 3 }, days: 3, upkeep: 0.004, tech: 'mech1',   sym: 'MEC' },
  armor:    { name: 'Armor',            cls: 'hard',  hp: 150, atk: [8, 9, 0.3, 0],   def: 0.6,  spd: 170, cost: { money: 1.2, manpower: 6, steel: 14, oil: 6 }, days: 4, upkeep: 0.008, tech: 'armor1',  sym: 'ARM' },
  artillery:{ name: 'Artillery',        cls: 'soft',  hp: 80,  atk: [10, 5, 0, 1],    def: 1.1,  spd: 100, cost: { money: 0.5, manpower: 6, steel: 6 },  days: 3,   upkeep: 0.003, tech: 'arty1',    sym: 'ART' },
  airdef:   { name: 'Air Defense',      cls: 'soft',  hp: 80,  atk: [1, 0.5, 12, 0],  def: 1.0,  spd: 130, cost: { money: 0.9, manpower: 4, steel: 6 },  days: 3,   upkeep: 0.005, tech: 'ad1',      sym: 'AD' },
  sof:      { name: 'Special Forces',   cls: 'soft',  hp: 70,  atk: [9, 3, 0.5, 0],   def: 0.8,  spd: 160, cost: { money: 0.5, manpower: 2, steel: 1 },  days: 3,   upkeep: 0.003, tech: 'sof1',     sym: 'SOF' },
  fighter:  { name: 'Fighter Squadron', cls: 'air',   hp: 90,  atk: [2, 1, 12, 2],    def: 0.9,  spd: 1800,cost: { money: 2.5, manpower: 1, steel: 6, oil: 6 }, days: 5, upkeep: 0.015, tech: 'jet1',    sym: 'FTR', base: 'airbase' },
  drone:    { name: 'Strike Drones',    cls: 'air',   hp: 50,  atk: [7, 7, 0, 3],     def: 1.2,  spd: 900, cost: { money: 0.35, manpower: 0.5, steel: 2 }, days: 2, upkeep: 0.002, tech: 'drone1', sym: 'UAV', base: 'airbase' },
  swarm:    { name: 'Drone Swarm',      cls: 'air',   hp: 40,  atk: [8, 6, 0, 2],     def: 1.4,  spd: 700, cost: { money: 0.12, manpower: 0.2, steel: 1 }, days: 1, upkeep: 0.0008, tech: 'drone2', sym: 'SWM', desc: 'Hundreds of cheap drones launched from trucks (no air base). Saturates air defense so every strike gets through better; spends itself as it strikes' },
  loiter:   { name: 'Loitering Munitions', cls: 'air', hp: 30, atk: [10, 12, 0, 1],  def: 1.2,  spd: 600, cost: { money: 0.08, manpower: 0.1, steel: 0.5 }, days: 1, upkeep: 0.0004, tech: 'loiter1', sym: 'LM', desc: 'One-way attack drones: on a strike mission each one hunts a single high-value target (air defense, armor, artillery) and is used up' },
  bomber:   { name: 'Bomber Wing',      cls: 'air',   hp: 110, atk: [12, 10, 0, 6],   def: 1.0,  spd: 1500,cost: { money: 4, manpower: 1, steel: 8, oil: 10 }, days: 6, upkeep: 0.02, tech: 'bomber1',  sym: 'BMB', base: 'airbase' },
  navy:     { name: 'Naval Group',      cls: 'naval', hp: 220, atk: [5, 4, 6, 10],    def: 0.7,  spd: 650, cost: { money: 3, manpower: 4, steel: 20, oil: 8 }, days: 8, upkeep: 0.02, tech: 'navy1',   sym: 'NAV', base: 'port' },
  carrier:  { name: 'Carrier Strike Group', cls: 'naval', hp: 260, atk: [6, 6, 14, 8], def: 0.7, spd: 600, cost: { money: 9, manpower: 6, steel: 35, oil: 14 }, days: 14, upkeep: 0.05, tech: 'navy2', sym: 'CVN', base: 'port', desc: 'Its air wing strikes enemy forces on coasts within reach of its sea zone, and ships next to it. Coastal air defense shoots back' },
  sub:      { name: 'Submarine',        cls: 'naval', hp: 130, atk: [0, 0, 0, 16],    def: 0.6,  spd: 600, cost: { money: 2.5, manpower: 1, steel: 10, uranium: 1 }, days: 8, upkeep: 0.015, tech: 'sub1', sym: 'SUB', base: 'port', desc: 'Hidden: ships sail into it unawares. Strikes double in the first hours of a sea battle; aircraft struggle to find it' },
  // Engineering (DESIGN.md "Terrain and environment"): mob = how they move over terrain; desc = what they're for
  engineer: { name: 'Engineers',          cls: 'soft',  hp: 90,  atk: [3, 2, 0.3, 0],   def: 1.0,  spd: 120, cost: { money: 0.35, manpower: 6, steel: 3 }, days: 2, upkeep: 0.002, tech: 'eng1', sym: 'ENG', mob: 'foot', desc: 'Armies with engineers cross hills, rivers and mountain roads 25% faster. Needed for crossing operations' },
  bridging: { name: 'Bridging Unit',      cls: 'hard',  hp: 90,  atk: [0.5, 0.5, 0, 0], def: 0.9,  spd: 150, cost: { money: 0.6, manpower: 3, steel: 10, oil: 3 }, days: 3, upkeep: 0.003, tech: 'bridge1', sym: 'BRG', mob: 'vehicle', desc: 'Pontoon and bridge-layer vehicles: rivers stop slowing the army' },
  crane:    { name: 'Crane & Winch Rig',  cls: 'hard',  hp: 80,  atk: [0, 0, 0, 0],     def: 0.8,  spd: 90,  cost: { money: 0.9, manpower: 3, steel: 16, oil: 4 }, days: 4, upkeep: 0.004, tech: 'crane1', sym: 'CRN', mob: 'vehicle', desc: 'Hauls vehicles over roadless mountains in a crossing operation' },
  ropeway:  { name: 'Ropeway Rig',        cls: 'soft',  hp: 60,  atk: [0, 0, 0, 0],     def: 0.9,  spd: 90,  cost: { money: 0.4, manpower: 3, steel: 6 }, days: 3, upkeep: 0.002, tech: 'rope1', sym: 'RPW', mob: 'foot', desc: 'Mule-portable cableway: no exposure losses on high crossings; moves light loads in operations' },
  heli:     { name: 'Heavy-Lift Helicopters', cls: 'air', hp: 80, atk: [0, 0, 0, 0],    def: 1.0,  spd: 900, cost: { money: 2.2, manpower: 1, steel: 6, oil: 6 }, days: 5, upkeep: 0.012, tech: 'hlift1', sym: 'HLC', base: 'airbase', desc: 'Flies vehicles over mountains in a crossing operation, one or two per day' },
};
// Attached support is delivered with the lead. A specialist rig already
// includes its own crew, so attachments are deliberately non-recursive.
export const SUPPORT = {
  engineer:['infantry'], bridging:['engineer'], crane:['engineer'],
  ropeway:['engineer'], carrier:['navy']
};
export const UNIT_ORDER = Object.keys(UNITS);
const CLS_IDX = { soft: 0, hard: 1, air: 2, naval: 3 };
export const clsIdx = c => CLS_IDX[c];

// Buildings (levels 0-3). cost per next level (multiplied by level+1 and price factor)
export const BUILDINGS = {
  industry: { name: 'Industry',        desc: '+25% money and +steel output per level',  cost: 0.6, days: 3 },
  infra:    { name: 'Infrastructure',  desc: '+20% move speed, +GDP growth per level',  cost: 0.5, days: 3 },
  hospital: { name: 'Hospital',        desc: 'Holder and allies heal +4% HP/day per level, with extra care on site',      cost: 0.4, days: 2 },
  fort:     { name: 'Fortifications',  desc: '+15% defense per level, slower capture', cost: 0.5, days: 3 },
  lab:      { name: 'Research Lab',    desc: '+research points per level',              cost: 0.6, days: 3 },
  airbase:  { name: 'Air Base',        desc: 'Build and base aircraft and drones',      cost: 0.8, days: 4 },
  port:     { name: 'Naval Port',      desc: 'Build naval groups and submarines',       cost: 0.8, days: 4, coast: true },
  silo:     { name: 'Missile Silo',    desc: 'Hardened launch site for strategic missiles', cost: 2.0, days: 6, tech: 'icbm' },
  renew:    { name: 'Wind and Solar',  desc: 'Covers part of the nation\'s energy demand: less oil to buy', cost: 0.7, days: 4, tech: 'energy1' },
  // Append only. Older saves store a flat, fixed-width row for each province.
  steelmill: { name: 'Steel mill', desc: '+0.5 base steel per day per level', cost: 0.7, days: 3, steel: 0.5 },
  munitions: { name: 'Munitions factory', desc: '+1 domestic munitions capacity per day per level. Uses steel and money until reserves are full.', cost: 0.8, days: 4, capacity: 1 },
};
export const BLD_ORDER = Object.keys(BUILDINGS);

// Research tree: no timers. Buy with RP when prerequisites are met.
export const TECHS = [
  // Land
  { id: 'mech1',   br: 'Land', name: 'Mechanized Infantry',    cost: 30,  req: [],          eff: 'Unlocks Mechanized units' },
  { id: 'armor1',  br: 'Land', name: 'Main Battle Tanks',      cost: 40,  req: [],          eff: 'Unlocks Armor' },
  { id: 'arty1',   br: 'Land', name: 'Rocket Artillery',       cost: 30,  req: [],          eff: 'Unlocks Artillery' },
  { id: 'sof1',    br: 'Land', name: 'Special Operations',     cost: 45,  req: ['mech1'],   eff: 'Unlocks Special Forces' },
  { id: 'land2',   br: 'Land', name: 'Modern Body Armor',      cost: 80,  req: ['mech1'],   eff: 'Soft units +15% HP' },
  { id: 'armor2',  br: 'Land', name: 'Active Protection',      cost: 120, req: ['armor1'],  eff: 'Armor +20% attack' },
  { id: 'land3',   br: 'Land', name: 'Networked Battlefield',  cost: 220, req: ['land2', 'armor2'], eff: 'All land units +15% attack' },
  // Engineering: terrain is something you engineer through (DESIGN.md "Terrain and environment")
  { id: 'eng1',    br: 'Engineering', name: 'Combat Engineering',       cost: 30,  req: [],         eff: 'Unlocks Engineer battalions. Armies with engineers cross hills, rivers and mountain roads 25% faster' },
  { id: 'mtn1',    br: 'Engineering', name: 'Mountain Engineering',     cost: 60,  req: ['eng1'],   eff: 'Vehicles move 30% faster on mountain roads. Needed for mountain crossing operations' },
  { id: 'bridge1', br: 'Engineering', name: 'Pontoon Bridging',         cost: 45,  req: ['eng1'],   eff: 'Unlocks Bridging units: rivers no longer slow an army that brings one' },
  { id: 'crane1',  br: 'Engineering', name: 'Heavy Cranes & Winches',   cost: 80,  req: ['mtn1'],   eff: 'Unlocks Crane & Winch rigs, which haul vehicles over roadless mountains in a crossing operation' },
  { id: 'rope1',   br: 'Engineering', name: 'Military Ropeways',        cost: 70,  req: ['mtn1'],   eff: 'Unlocks Ropeway rigs: move infantry, artillery and supplies over roadless mountains; no exposure losses for armies that bring one' },
  { id: 'hlift1',  br: 'Engineering', name: 'Heavy-Lift Helicopters',   cost: 120, req: ['mtn1'],   eff: 'Unlocks Heavy-Lift Helicopter squadrons that fly vehicles over mountains in a crossing operation' },
  { id: 'tunnel1', br: 'Engineering', name: 'Rapid Tunneling',          cost: 160, req: ['crane1'], eff: 'Crossing operations finish 30% faster' },
  { id: 'cold1',   br: 'Engineering', name: 'Cold-Weather Equipment',   cost: 40,  req: [],         eff: 'No strength loss on high, trackless crossings; snow, ice and tundra slow foot troops less' },
  { id: 'desert1', br: 'Engineering', name: 'Desert Equipment',         cost: 40,  req: [],         eff: 'Heat and sand no longer slow foot troops in deserts' },
  // Air
  { id: 'jet1',    br: 'Air', name: '4th-Gen Fighters',        cost: 50,  req: [],          eff: 'Unlocks Fighter Squadrons' },
  { id: 'drone1',  br: 'Air', name: 'Strike Drones',           cost: 35,  req: [],          eff: 'Unlocks Strike Drones' },
  { id: 'bomber1', br: 'Air', name: 'Strategic Bombers',       cost: 110, req: ['jet1'],    eff: 'Unlocks Bomber Wings' },
  { id: 'jet2',    br: 'Air', name: '5th-Gen Stealth',         cost: 200, req: ['jet1'],    eff: 'Air units +25% attack, harder to hit' },
  { id: 'drone2',  br: 'Air', name: 'Drone Swarms',            cost: 120, req: ['drone1'],  eff: 'Unlocks Drone Swarms; drones +30% attack' },
  { id: 'loiter1', br: 'Air', name: 'Loitering Munitions',     cost: 60,  req: ['drone1'],  eff: 'Unlocks Loitering Munitions (one-way attack drones)' },
  // Sea
  { id: 'navy1',   br: 'Sea', name: 'Blue-Water Navy',         cost: 60,  req: [],          eff: 'Unlocks Naval Groups' },
  { id: 'sub1',    br: 'Sea', name: 'Attack Submarines',       cost: 90,  req: ['navy1'],   eff: 'Unlocks Submarines' },
  { id: 'navy2',   br: 'Sea', name: 'Carrier Strike Groups',   cost: 180, req: ['navy1'],   eff: 'Unlocks Carrier Strike Groups; Naval Groups +25% attack; carrier air wings +20%' },
  // Strategic
  { id: 'ad1',     br: 'Strategic', name: 'SAM Networks',       cost: 40,  req: [],         eff: 'Unlocks Air Defense units' },
  { id: 'md1',     br: 'Strategic', name: 'Missile Defense I',  cost: 120, req: ['ad1'],    eff: '15% chance to intercept each incoming warhead' },
  { id: 'md2',     br: 'Strategic', name: 'Missile Defense II', cost: 260, req: ['md1'],    eff: '+15% interception' },
  { id: 'md3',     br: 'Strategic', name: 'Space-Based Interceptors', cost: 500, req: ['md2', 'sat1'], eff: '+15% interception' },
  { id: 'nuke1',   br: 'Strategic', name: 'Nuclear Program',    cost: 300, req: [],         eff: 'Start enrichment. World powers will notice.' },
  { id: 'nuke2',   br: 'Strategic', name: 'Warhead Production', cost: 400, req: ['nuke1'],  eff: 'Build warheads from uranium' },
  { id: 'cm1',     br: 'Strategic', name: 'Cruise Missiles',       cost: 70,  req: [],         eff: 'Build and fire conventional cruise missiles (2,000 km)' },
  { id: 'srbm1',   br: 'Strategic', name: 'Tactical Ballistic Missiles', cost: 110, req: ['cm1'], eff: 'Conventional ballistic missiles (2,500 km; global with Ballistic Missiles): too fast for most air defense' },
  { id: 'hyp1',    br: 'Strategic', name: 'Hypersonic Weapons',    cost: 260, req: ['srbm1'],  eff: 'Hypersonic missiles: strike at once, nearly impossible to intercept' },
  { id: 'ew1',     br: 'Strategic', name: 'Early Warning Radar',   cost: 80,  req: ['ad1'],    eff: 'Detect missile launches more often: better interception, and launch on warning works' },
  { id: 'ews',     br: 'Strategic', name: 'Early Warning Satellites', cost: 140, req: ['sat1', 'ew1'], eff: 'See launches from space: near-certain detection, and satellites help tell a false alarm from a real attack' },
  { id: 'mobile1', br: 'Strategic', name: 'Road-Mobile Launchers', cost: 160, req: ['icbm'],  eff: 'Missiles on trucks hidden across the country: most survive a first strike' },
  { id: 'hard1',   br: 'Strategic', name: 'Hardened Silos',        cost: 100, req: ['icbm'],   eff: 'Silo-based missiles far more likely to survive a strike' },
  { id: 'icbm',    br: 'Strategic', name: 'Ballistic Missiles', cost: 250, req: ['nuke1'],  eff: 'Missile silos; launch anywhere' },
  { id: 'slbm',    br: 'Strategic', name: 'Sea-Launched Deterrent', cost: 350, req: ['icbm', 'sub1'], eff: 'Survivable second strike' },
  // Economy
  { id: 'econ1',   br: 'Economy', name: 'Industrial Automation', cost: 40,  req: [],        eff: 'Money +10%' },
  { id: 'econ2',   br: 'Economy', name: 'Semiconductors',        cost: 110, req: ['econ1'], eff: 'Money +10%, RP +10%' },
  { id: 'econ3',   br: 'Economy', name: 'AI Industry',           cost: 300, req: ['econ2'], eff: 'Money +15%, RP +20%' },
  { id: 'logi1',   br: 'Economy', name: 'Logistics Networks',    cost: 50,  req: [],        eff: 'Land movement +15%' },
  { id: 'energy1', br: 'Economy', name: 'Renewable Grid',        cost: 80,  req: ['econ1'], eff: 'Unlocks Wind and Solar farms; 10% of energy from renewables; military oil need −30%' },
  { id: 'energy2', br: 'Economy', name: 'Grid Storage',          cost: 130, req: ['energy1'], eff: 'Batteries smooth the grid: +10% of energy from renewables' },
  { id: 'energy3', br: 'Economy', name: 'Next-Generation Nuclear Power', cost: 200, req: ['energy2'], eff: 'Small modular reactors: +15% of energy without oil' },
  { id: 'dev1',    br: 'Economy', name: 'Development Banks',     cost: 25,  req: [],        eff: 'Development budget +40% effective' },
  // Medicine
  { id: 'med1',    br: 'Society', name: 'Field Hospitals',      cost: 25,  req: [],        eff: 'All troops heal +2%/day anywhere' },
  { id: 'med2',    br: 'Society', name: 'Trauma Medicine',      cost: 80,  req: ['med1'],  eff: 'Hospitals +50% effective' },
  { id: 'med3',    br: 'Society', name: 'Regenerative Medicine', cost: 200, req: ['med2'], eff: 'Units heal +3%/day; welfare +stability' },
  // Intel & Cyber
  { id: 'sat1',    br: 'Intel', name: 'Recon Satellites',       cost: 90,  req: [],         eff: 'Photograph foreign forces once a game day: last-seen markers on the map' },
  { id: 'cyber1',  br: 'Intel', name: 'Cyber Defense',          cost: 60,  req: [],         eff: 'Stability +5; basic cyber defense and the ability to mount cyber attacks' },
  { id: 'cyber2',  br: 'Intel', name: 'Cyber Offense',          cost: 150, req: ['cyber1'], eff: 'Stronger cyber attacks; enemies at war with you −10% money' },
  { id: 'cyd2',    br: 'Intel', name: 'Hardened Networks',      cost: 110, req: ['cyber1'], eff: 'Much stronger cyber defense' },
  { id: 'cyber3',  br: 'Intel', name: 'Advanced Persistent Threats', cost: 260, req: ['cyber2'], eff: 'Elite cyber offense (and some defense)' },
  // Diplomacy
  { id: 'dip1',    br: 'Society', name: 'Soft Power',          cost: 30,  req: [],        eff: 'Opinion of you drifts +' },
  { id: 'dip2',    br: 'Society', name: 'Global Trade Network', cost: 90, req: ['dip1'],  eff: 'Trade agreements +50% income' },
  // ---- expansion: generic effects (fx) read through techFx() ----
  { id: 'aicmd', br: 'Strategic', name: "AI-Assisted Command", cost: 380, req: ['ai_int', 'c2'], eff: "AI battle management: all forces +8% attack, armies +5% faster", fx: { 'atk.soft': 0.08, 'atk.hard': 0.08, 'atk.air': 0.08, 'atk.naval': 0.08, 'spd.land': 0.05 } },
  { id: 'laser1', br: 'Air', name: "Directed-Energy Air Defense", cost: 360, req: ['ad2'], eff: "Lasers burn down drones and cruise missiles: air defense +30%, much better interception of cruise missiles, drones suffer", fx: { 'atk.airdef': 0.3 } },
  { id: 'space1', br: 'Strategic', name: "Military Space Constellation", cost: 340, req: ['ews'], eff: "Satellites for targeting and communications: photograph foreign forces every 6 game hours, better launch detection, +5% air and artillery attack", fx: { 'atk.air': 0.05, 'atk.artillery': 0.05 } },
  { id: 'space2', br: 'Strategic', name: "Resilient Satellites", cost: 280, req: ['space1'], eff: "Hardened, manoeuvring satellites: anti-satellite strikes on you fail more often", fx: {} },
  { id: 'inf2', br: 'Land', name: "Modern Infantry Kit", cost: 50, req: ['mech1'], eff: "Infantry and mechanized +8% attack", fx: { 'atk.soft': 0.08 } },
  { id: 'inf3', br: 'Land', name: "Integrated Soldier Systems", cost: 110, req: ['inf2'], eff: "Infantry and mechanized +10% attack, +5% strength", fx: { 'atk.soft': 0.1, 'hp.soft': 0.05 } },
  { id: 'nvg', br: 'Land', name: "Night Vision", cost: 70, req: ['inf2'], eff: "Land units +6% attack", fx: { 'atk.soft': 0.06, 'atk.hard': 0.06 } },
  { id: 'arty2', br: 'Land', name: "Precision Artillery", cost: 90, req: ['arty1'], eff: "Artillery and rockets +15% attack", fx: { 'atk.artillery': 0.15 } },
  { id: 'arty3', br: 'Land', name: "Long-Range Fires", cost: 160, req: ['arty2'], eff: "Artillery +15% attack", fx: { 'atk.artillery': 0.15 } },
  { id: 'apsys', br: 'Land', name: "Active Protection Systems", cost: 130, req: ['armor2'], eff: "Armor +12% strength", fx: { 'hp.hard': 0.12 } },
  { id: 'armor3', br: 'Land', name: "Next-Gen Tanks", cost: 220, req: ['apsys'], eff: "Armor +15% attack", fx: { 'atk.armor': 0.15 } },
  { id: 'mob1', br: 'Land', name: "Motorized Logistics", cost: 60, req: ['mech1'], eff: "Land armies move +5% faster", fx: { 'spd.land': 0.05 } },
  { id: 'mob2', br: 'Land', name: "Tactical Airmobility", cost: 140, req: ['mob1'], eff: "Land armies move +7% faster", fx: { 'spd.land': 0.07 } },
  { id: 'sof2', br: 'Land', name: "Special Forces Command", cost: 120, req: ['inf2'], eff: "Special forces +20% attack", fx: { 'atk.sof': 0.2 } },
  { id: 'urb1', br: 'Land', name: "Urban Warfare Doctrine", cost: 90, req: ['inf2'], eff: "Land units +5% strength", fx: { 'hp.soft': 0.05, 'hp.hard': 0.05 } },
  { id: 'mtn2', br: 'Land', name: "Mountain Divisions", cost: 100, req: ['mtn1'], eff: "Land units +5% attack", fx: { 'atk.soft': 0.05 } },
  { id: 'eng2', br: 'Engineering', name: "Combat Engineering Corps", cost: 70, req: [], eff: "Building costs \u22125%", fx: { bld: 0.05 } },
  { id: 'eng3', br: 'Engineering', name: "Prefabricated Construction", cost: 120, req: ['eng2'], eff: "Building costs \u22128%", fx: { bld: 0.08 } },
  { id: 'eng4', br: 'Engineering', name: "Robotic Construction", cost: 220, req: ['eng3'], eff: "Building costs \u221210%", fx: { bld: 0.1 } },
  { id: 'rail2', br: 'Engineering', name: "High-Speed Rail", cost: 150, req: ['eng2'], eff: "Development growth +8%; armies move +3% faster", fx: { grow: 0.08, 'spd.land': 0.03 } },
  { id: 'port2', br: 'Engineering', name: "Container Ports", cost: 100, req: ['eng2'], eff: "Income +2%", fx: { inc: 0.02 } },
  { id: 'grid2', br: 'Engineering', name: "Smart Grid", cost: 130, req: ['eng3'], eff: "Income +2%, research +3%", fx: { inc: 0.02, rp: 0.03 } },
  { id: 'forts2', br: 'Engineering', name: "Hardened Bunkers", cost: 110, req: ['eng2'], eff: "Land units +4% strength", fx: { 'hp.soft': 0.04, 'hp.hard': 0.04 } },
  { id: 'mine2', br: 'Engineering', name: "Deep Mining", cost: 90, req: ['eng2'], eff: "Steel output +10%", fx: { steel: 0.1 } },
  { id: 'mine3', br: 'Engineering', name: "Automated Mines", cost: 180, req: ['mine2'], eff: "Steel output +12%", fx: { steel: 0.12 } },
  { id: 'drill1', br: 'Engineering', name: "Horizontal Drilling", cost: 100, req: ['eng2'], eff: "Oil output +10%", fx: { oil: 0.1 } },
  { id: 'drill2', br: 'Engineering', name: "Offshore Platforms", cost: 170, req: ['drill1'], eff: "Oil output +12%", fx: { oil: 0.12 } },
  { id: 'jet3', br: 'Air', name: "Fifth-Generation Fighters", cost: 200, req: ['jet2'], eff: "Aircraft +12% attack", fx: { 'atk.air': 0.12 } },
  { id: 'jet4', br: 'Air', name: "Sixth-Generation Fighters", cost: 320, req: ['jet3'], eff: "Aircraft +12% attack", fx: { 'atk.air': 0.12 } },
  { id: 'stealth1', br: 'Air', name: "Stealth Coatings", cost: 170, req: ['jet2'], eff: "Aircraft +10% strength", fx: { 'hp.air': 0.1 } },
  { id: 'awacs', br: 'Air', name: "Airborne Early Warning", cost: 120, req: ['jet1'], eff: "Aircraft +6% attack", fx: { 'atk.air': 0.06 } },
  { id: 'tank1', br: 'Air', name: "Aerial Refuelling", cost: 90, req: ['jet1'], eff: "Aircraft +5% strength", fx: { 'hp.air': 0.05 } },
  { id: 'pgm1', br: 'Air', name: "Precision Guided Munitions", cost: 100, req: ['jet1'], eff: "Bombers and drones +10% attack", fx: { 'atk.bomber': 0.1, 'atk.drone': 0.1 } },
  { id: 'pgm2', br: 'Air', name: "Stand-Off Weapons", cost: 190, req: ['pgm1'], eff: "Bombers +15% attack", fx: { 'atk.bomber': 0.15 } },
  { id: 'heli2', br: 'Air', name: "Attack Helicopter Upgrades", cost: 110, req: ['jet1'], eff: "Helicopters +15% attack", fx: { 'atk.heli': 0.15 } },
  { id: 'ucav', br: 'Air', name: "Combat Drone Swarms Control", cost: 170, req: ['drone2'], eff: "Drones, swarms and loitering munitions +12% attack", fx: { 'atk.drone': 0.12, 'atk.swarm': 0.12, 'atk.loiter': 0.12 } },
  { id: 'ew2', br: 'Air', name: "Electronic Warfare Pods", cost: 140, req: ['jet2'], eff: "Aircraft +6% strength", fx: { 'hp.air': 0.06 } },
  { id: 'ad2', br: 'Air', name: "Layered Air Defense", cost: 150, req: ['ad1'], eff: "Air defense +20% attack", fx: { 'atk.airdef': 0.2 } },
  { id: 'navy3', br: 'Sea', name: "Integrated Naval Combat Systems", cost: 190, req: ['navy2'], eff: "Ships +12% attack", fx: { 'atk.naval': 0.12 } },
  { id: 'aegis', br: 'Sea', name: "Fleet Air Defense", cost: 150, req: ['navy2'], eff: "Ships +10% strength", fx: { 'hp.naval': 0.1 } },
  { id: 'sub2', br: 'Sea', name: "Air-Independent Propulsion", cost: 130, req: ['sub1'], eff: "Submarines +15% attack", fx: { 'atk.sub': 0.15 } },
  { id: 'sub3', br: 'Sea', name: "Quiet Nuclear Submarines", cost: 230, req: ['sub2'], eff: "Submarines +15% attack and strength", fx: { 'atk.sub': 0.15, 'hp.sub': 0.15 } },
  { id: 'asw1', br: 'Sea', name: "Anti-Submarine Warfare", cost: 120, req: ['navy1'], eff: "Ships +6% attack", fx: { 'atk.navy': 0.06 } },
  { id: 'amph1', br: 'Sea', name: "Amphibious Assault Ships", cost: 110, req: ['navy1'], eff: "Land armies +3% speed", fx: { 'spd.land': 0.03 } },
  { id: 'cvn2', br: 'Sea', name: "Electromagnetic Catapults", cost: 220, req: ['navy2'], eff: "Carriers +15% attack", fx: { 'atk.carrier': 0.15 } },
  { id: 'mine_n', br: 'Sea', name: "Naval Mines", cost: 80, req: ['navy1'], eff: "Ships +5% strength", fx: { 'hp.naval': 0.05 } },
  { id: 'shipyd', br: 'Sea', name: "Modern Shipyards", cost: 100, req: ['navy1'], eff: "Upkeep \u22123%", fx: { upk: 0.03 } },
  { id: 'usv', br: 'Sea', name: "Unmanned Surface Vessels", cost: 160, req: ['navy2', 'drone1'], eff: "Ships +8% attack", fx: { 'atk.naval': 0.08 } },
  { id: 'ssbn2', br: 'Sea', name: "Next-Gen Missile Submarines", cost: 260, req: ['slbm'], eff: "Submarines +10% strength", fx: { 'hp.sub': 0.1 } },
  { id: 'md4', br: 'Strategic', name: "Boost-Phase Interception", cost: 320, req: ['md3'], eff: "Missile defense +1 level (extra 15% intercept)", fx: { md: 1 } },
  { id: 'cm2', br: 'Strategic', name: "Stealth Cruise Missiles", cost: 150, req: ['cm1'], eff: "Air defense less effective against your missiles (+8% attack for air units)", fx: { 'atk.air': 0.04 } },
  { id: 'c2', br: 'Strategic', name: "Hardened Command and Control", cost: 140, req: ['ew1'], eff: "Stability +2", fx: { stab: 2 } },
  { id: 'civdef', br: 'Strategic', name: "Civil Defense", cost: 90, req: [], eff: "Stability +2", fx: { stab: 2 } },
  { id: 'nukesafe', br: 'Strategic', name: "Warhead Safety and Security", cost: 110, req: ['nuke1'], eff: "Stability +1", fx: { stab: 1 } },
  { id: 'asat', br: 'Strategic', name: "Anti-Satellite Weapons", cost: 230, req: ['sat1'], eff: "Intelligence operations +10%", fx: { spy: 0.1 } },
  { id: 'mirv', br: 'Strategic', name: "Multiple Warheads (MIRV)", cost: 240, req: ['icbm'], eff: "Missile defense +0 (offensive): stability +1", fx: { stab: 1 } },
  { id: 'dual', br: 'Strategic', name: "Dual-Capable Aircraft", cost: 130, req: ['nuke1', 'jet1'], eff: "Aircraft +4% attack", fx: { 'atk.air': 0.04 } },
  { id: 'bunk', br: 'Strategic', name: "Continuity of Government", cost: 150, req: ['civdef'], eff: "Stability +3", fx: { stab: 3 } },
  { id: 'glide', br: 'Strategic', name: "Hypersonic Glide Vehicles", cost: 300, req: ['hyp1'], eff: "Missile defense +1 level", fx: { md: 1 } },
  { id: 'econ4', br: 'Economy', name: "Digital Economy", cost: 260, req: ['econ3'], eff: "Income +6%", fx: { inc: 0.06 } },
  { id: 'fin1', br: 'Economy', name: "Modern Banking", cost: 70, req: ['econ1'], eff: "Income +3%", fx: { inc: 0.03 } },
  { id: 'fin2', br: 'Economy', name: "Capital Markets", cost: 140, req: ['fin1'], eff: "Income +3%, development +5%", fx: { inc: 0.03, grow: 0.05 } },
  { id: 'fin3', br: 'Economy', name: "Fintech", cost: 220, req: ['fin2'], eff: "Income +4%", fx: { inc: 0.04 } },
  { id: 'agri1', br: 'Economy', name: "Mechanized Agriculture", cost: 60, req: [], eff: "Stability +1, population growth +10%", fx: { stab: 1, pop: 0.1 } },
  { id: 'agri2', br: 'Economy', name: "Green Revolution", cost: 120, req: ['agri1'], eff: "Stability +2, population growth +10%", fx: { stab: 2, pop: 0.1 } },
  { id: 'agri3', br: 'Economy', name: "Vertical Farming", cost: 230, req: ['agri2'], eff: "Stability +2 (food security)", fx: { stab: 2 } },
  { id: 'trade2', br: 'Economy', name: "Free Trade Zones", cost: 110, req: ['econ1'], eff: "Income +2%, development +5%", fx: { inc: 0.02, grow: 0.05 } },
  { id: 'logi2', br: 'Economy', name: "Global Logistics", cost: 150, req: ['trade2'], eff: "Income +2%, upkeep \u22123%", fx: { inc: 0.02, upk: 0.03 } },
  { id: 'auto1', br: 'Economy', name: "Industrial Automation", cost: 180, req: ['econ2'], eff: "Steel output +10%, income +2%", fx: { steel: 0.1, inc: 0.02 } },
  { id: 'ai_econ', br: 'Economy', name: "AI Productivity", cost: 300, req: ['auto1'], eff: "Income +5%, research +5%", fx: { inc: 0.05, rp: 0.05 } },
  { id: 'tour1', br: 'Economy', name: "Tourism Marketing", cost: 60, req: ['econ1'], eff: "Income +1%", fx: { inc: 0.01 } },
  { id: 'med4', br: 'Society', name: "Gene Therapy", cost: 260, req: ['med3'], eff: "Troops heal +2% a day, population growth +10%", fx: { heal: 0.02, pop: 0.1 } },
  { id: 'pubh', br: 'Society', name: "Public Health System", cost: 80, req: ['med1'], eff: "Stability +2, population growth +5%", fx: { stab: 2, pop: 0.05 } },
  { id: 'edu1', br: 'Society', name: "Universal Schooling", cost: 60, req: [], eff: "Research +4%", fx: { rp: 0.04 } },
  { id: 'edu2', br: 'Society', name: "Research Universities", cost: 130, req: ['edu1'], eff: "Research +6%", fx: { rp: 0.06 } },
  { id: 'edu3', br: 'Society', name: "Science Megaprojects", cost: 240, req: ['edu2'], eff: "Research +8%", fx: { rp: 0.08 } },
  { id: 'media1', br: 'Society', name: "Public Broadcasting", cost: 70, req: [], eff: "Stability +2", fx: { stab: 2 } },
  { id: 'media2', br: 'Society', name: "Information Resilience", cost: 150, req: ['media1', 'cyber1'], eff: "Stability +2, cyber defense +0.3", fx: { stab: 2, cyd: 0.3 } },
  { id: 'law1', br: 'Society', name: "Rule of Law", cost: 90, req: [], eff: "Stability +2, income +1%", fx: { stab: 2, inc: 0.01 } },
  { id: 'wel2', br: 'Society', name: "Social Safety Net", cost: 120, req: ['law1'], eff: "Stability +3", fx: { stab: 3 } },
  { id: 'dip3', br: 'Society', name: "Soft Power Institutes", cost: 140, req: ['dip2'], eff: "Income +1% (cultural exports), stability +1", fx: { inc: 0.01, stab: 1 } },
  { id: 'dip4', br: 'Society', name: "Global Mediation Corps", cost: 220, req: ['dip3'], eff: "Stability +2", fx: { stab: 2 } },
  { id: 'vet1', br: 'Society', name: "Veterans Care", cost: 90, req: ['med1'], eff: "Troops heal +1% a day", fx: { heal: 0.01 } },
  { id: 'humint2', br: 'Intel', name: "Deep-Cover Agents", cost: 110, req: [], eff: "Covert operations +10% success", fx: { spy: 0.1 } },
  { id: 'humint3', br: 'Intel', name: "Agent Networks Abroad", cost: 200, req: ['humint2'], eff: "Covert operations +10% success", fx: { spy: 0.1 } },
  { id: 'sigint', br: 'Intel', name: "Signals Intelligence", cost: 120, req: ['sat1'], eff: "Covert operations +5%, cyber offense +0.3", fx: { spy: 0.05, cyo: 0.3 } },
  { id: 'crypto', br: 'Intel', name: "Quantum-Resistant Encryption", cost: 190, req: ['cyd2'], eff: "Cyber defense +0.6", fx: { cyd: 0.6 } },
  { id: 'osint', br: 'Intel', name: "Open-Source Intelligence", cost: 60, req: [], eff: "Covert operations +5%", fx: { spy: 0.05 } },
  { id: 'ci2', br: 'Intel', name: "Counter-Intelligence Bureau", cost: 100, req: ['cyber1'], eff: "Stability +1, cyber defense +0.3", fx: { stab: 1, cyd: 0.3 } },
  { id: 'zeroday', br: 'Intel', name: "Zero-Day Exploit Stockpile", cost: 210, req: ['cyber2'], eff: "Cyber offense +0.6", fx: { cyo: 0.6 } },
  { id: 'psyops', br: 'Intel', name: "Influence Operations", cost: 150, req: ['osint'], eff: "Covert operations +8%", fx: { spy: 0.08 } },
  { id: 'quant', br: 'Intel', name: "Quantum Computing", cost: 320, req: ['crypto'], eff: "Research +5%, cyber offense +0.5", fx: { rp: 0.05, cyo: 0.5 } },
  { id: 'ai_int', br: 'Intel', name: "AI Intelligence Analysis", cost: 260, req: ['sigint'], eff: "Covert operations +10%", fx: { spy: 0.1 } },

  // ---- the Frontier (ROADMAP_FRONTIER.md): artificial intelligence to superintelligence; space to the outer moons ----
  { id: 'ai1', br: 'AI', name: 'Frontier AI Models', cost: 250, req: ['edu2'], eff: 'Large models across the economy: automation begins (AI and automation tab). Research +5%', fx: { rp: 0.05 } },
  { id: 'compute1', br: 'AI', name: 'Hyperscale Compute', cost: 350, req: ['ai1'], eff: 'Gigawatt data centres: automation can reach 20% of work. Income +2%', fx: { inc: 0.02 } },
  { id: 'agents', br: 'AI', name: 'Autonomous AI Agents', cost: 450, req: ['compute1'], eff: 'AI that does whole jobs: automation up to 35%. Research +10%', fx: { rp: 0.1 } },
  { id: 'align1', br: 'AI', name: 'AI Alignment Research', cost: 300, req: ['ai1'], eff: 'Halves the risk of AI systems going wrong' },
  { id: 'agi', br: 'AI', name: 'Artificial General Intelligence', cost: 900, req: ['agents'], eff: 'Machines as capable as people at almost any task: research ×1.5, automation up to 55%. The world will take notice.' },
  { id: 'align2', br: 'AI', name: 'Interpretability and Control', cost: 600, req: ['align1', 'agents'], eff: 'Read and steer what AI systems think: risk falls again' },
  { id: 'recurse', br: 'AI', name: 'Recursive Self-Improvement', cost: 1100, req: ['agi'], eff: 'AI that improves AI: research ×2, automation up to 70%. Risk rises without alignment.' },
  { id: 'asi', br: 'AI', name: 'Artificial Superintelligence', cost: 1600, req: ['recurse'], eff: 'Beyond human ability in everything: research ×3, automation up to 85%, faster growth. Unaligned, it can turn on you.' },
  { id: 'align3', br: 'AI', name: 'Provably Aligned Superintelligence', cost: 1200, req: ['align2', 'asi'], eff: 'Superintelligence that stays on our side: AI risk ends' },
  { id: 'retrain', br: 'AI', name: 'National Retraining Programs', cost: 200, req: ['ai1'], eff: 'Retraining policy available: fewer workers displaced by automation' },
  { id: 'robotax', br: 'AI', name: 'Compute and Robot Taxation', cost: 300, req: ['agents'], eff: 'Tax automation to fund the displaced' },
  { id: 'ubi', br: 'AI', name: 'Universal Basic Income Systems', cost: 350, req: ['agents'], eff: 'Universal basic income policy available' },
  { id: 'bci', br: 'AI', name: 'Brain-Computer Interfaces', cost: 1200, req: ['agi'], eff: 'Human augmentation policy: smarter workers and researchers, but a new divide between the augmented and the rest' },
  { id: 'aineg', br: 'AI', name: 'AI Diplomats', cost: 900, req: ['agi'], eff: 'Your negotiators are machines: deals lean your way, more so with superintelligence' },
  { id: 'postscar', br: 'AI', name: 'Post-Scarcity Economy', cost: 1500, req: ['asi', 'ubi'], eff: 'Superintelligent production: income +25%, stability +5, automation up to 95%', fx: { inc: 0.25, stab: 5 } },
  { id: 'launch1', br: 'Space', name: 'Reusable Rockets', cost: 200, req: [], eff: 'Cheap access to orbit: build a spaceport and launch ships (Space tab)' },
  { id: 'orbit1', br: 'Space', name: 'Orbital Stations', cost: 350, req: ['launch1'], eff: 'Crewed stations in Earth orbit: build transports and fleets there' },
  { id: 'lunar1', br: 'Space', name: 'Lunar Landers', cost: 400, req: ['orbit1'], eff: 'Found outposts on the Moon' },
  { id: 'isru', br: 'Space', name: 'In-Situ Resource Use', cost: 450, req: ['lunar1'], eff: 'Colonies make their own water, air and fuel: they grow faster and produce more' },
  { id: 'lunar2', br: 'Space', name: 'Lunar Industry', cost: 500, req: ['isru'], eff: 'Factories and helium-3 mines on the Moon: colonies yield +50%' },
  { id: 'ntr', br: 'Space', name: 'Nuclear Thermal Propulsion', cost: 600, req: ['orbit1'], eff: 'Reach Mars in about a month' },
  { id: 'mars1', br: 'Space', name: 'Mars Colonization', cost: 800, req: ['ntr', 'isru'], eff: 'Found colonies on Mars' },
  { id: 'belt1', br: 'Space', name: 'Asteroid Mining', cost: 900, req: ['mars1'], eff: 'Claim the asteroid belt: metal beyond anything on Earth' },
  { id: 'fusion', br: 'Space', name: 'Fusion Drive', cost: 1400, req: ['belt1', 'compute1'], eff: 'Transit times cut by two thirds; reach Europa and Titan' },
  { id: 'terra', br: 'Space', name: 'Terraforming Engines', cost: 2000, req: ['fusion', 'asi'], eff: 'Colonies grow twice as fast and hold far more people' },
  { id: 'oneill', br: 'Space', name: "O'Neill Cylinders", cost: 1800, req: ['lunar2', 'fusion'], eff: 'Rotating space habitats for up to a million people: build them in orbit from the Frontier' },
  { id: 'nearlight', br: 'Space', name: 'Near-Light Drive', cost: 3200, req: ['sfleet2', 'asi'], eff: 'Ships and the flagship cross the solar system in days; the first step to other stars' },
  { id: 'sbsp', br: 'Space', name: 'Space-Based Solar Power', cost: 700, req: ['orbit1'], eff: 'Solar power satellites beam energy down: +3% income' },
  { id: 'orecon', br: 'Space', name: 'Orbital Recon Network', cost: 650, req: ['sfleet1'], eff: 'With a station or a fleet in Earth orbit, you see every province of the countries you are at war with, live' },
  { id: 'elevator', br: 'Space', name: 'Space Elevator', cost: 1600, req: ['sbsp', 'belt1'], eff: 'Cargo climbs to orbit cheaply: supply runs bring twice as much and stations cost 30% less' },
  { id: 'aerostat', br: 'Space', name: 'Venus Cloud Cities', cost: 1100, req: ['mars1', 'isru'], eff: 'Floating cities 50 km up in the Venusian clouds, where the air is Earth-like in pressure and temperature' },
  { id: 'outer', br: 'Space', name: 'Outer Moons Expeditions', cost: 1500, req: ['fusion'], eff: 'Ganymede, Callisto and Enceladus open to settlement' },
  { id: 'probes', br: 'Space', name: 'Interstellar Probes', cost: 2200, req: ['fusion', 'agi'], eff: 'Light-sail probes to nearby stars: survey them before anyone settles there' },
  { id: 'warp', br: 'Space', name: 'Warp Field Theory (speculative)', cost: 4000, req: ['nearlight', 'asi'], eff: 'Speculative physics: the first step past light speed' },
  { id: 'gate', br: 'Space', name: 'Jump Gates (speculative)', cost: 5000, req: ['warp'], eff: 'Gates at your stars: two days between gated systems; colonies stay in touch' },
  { id: 'brane', br: 'Space', name: 'Brane Drive (science fiction)', cost: 8000, req: ['gate', 'terra'], eff: 'Arks that cross into other universes, each with its own laws of physics' },
  { id: 'sfleet1', br: 'Space', name: 'Orbital Warships', cost: 450, req: ['orbit1'], eff: 'Armed spacecraft: fight in space and escort colony ships' },
  { id: 'sland', br: 'Space', name: 'Orbital Drop Troops', cost: 400, req: ['sfleet1'], eff: 'Landers that carry troops to seize colonies' },
  { id: 'kinetic', br: 'Space', name: 'Kinetic Bombardment', cost: 600, req: ['sfleet1'], eff: 'Warships in Earth orbit can strike provinces of nations you are at war with' },
  { id: 'olaser', br: 'Space', name: 'Orbital Laser Platforms', cost: 700, req: ['sfleet1', 'laser1'], eff: 'Missile defense +1 level from orbit', fx: { md: 1 } },
  { id: 'sfleet2', br: 'Space', name: 'Torch Warships', cost: 1200, req: ['fusion', 'sfleet1'], eff: 'Fusion warships: three times the firepower of the first generation' },
];
export const TECH_BY_ID = Object.fromEntries(TECHS.map(t => [t.id, t]));
export const BRANCHES = ['Land', 'Engineering', 'Air', 'Sea', 'Strategic', 'Economy', 'Society', 'Intel', 'AI', 'Space'];

// Military spending as % of GDP (game values, approximate). Default 1.4.
export const MIL_PCT = { USA: 3.4, RUS: 6, CHN: 1.7, IND: 2.4, SAU: 7, ISR: 5, PRK: 22, IRN: 2.5, PAK: 3, UKR: 20, KOR: 2.8, TUR: 2, GBR: 2.3, FRA: 2.1, DEU: 2, JPN: 1.4, POL: 4, GRC: 3, EGY: 1.2, DZA: 4.5, MAR: 3.5, TWN: 2.5, VNM: 2.3, BRA: 1.1, AUS: 2, CAN: 1.4, ITA: 1.5, ESP: 1.3, IRQ: 3.5, SYR: 4, OMN: 6, ARE: 5, KWT: 5, QAT: 5, JOR: 4.5, LBN: 3, ARM: 4, AZE: 5, BLR: 2, KAZ: 1, COL: 3, MMR: 3, LTU: 3, LVA: 3, EST: 3, FIN: 2.3, SWE: 2, NOR: 2, SGP: 3, ERI: 10, ETH: 1, NGA: 0.6, CUB: 3 };
// Unit effectiveness per $ by income group (cheaper labor/equipment)
export const PPP = { '1. High income: OECD': 1, '2. High income: nonOECD': 1.2, '3. Upper middle income': 2, '4. Lower middle income': 2.8, '5. Low income': 3.5 };
export const PRICE = { '1. High income: OECD': 1, '2. High income: nonOECD': 0.9, '3. Upper middle income': 0.6, '4. Lower middle income': 0.4, '5. Low income': 0.25 };

// Starting tech by income tier, plus specific extras
export const TECH_TIER = {
  1: ['mech1', 'armor1', 'arty1', 'jet1', 'drone1', 'navy1', 'ad1', 'cm1', 'econ1', 'logi1', 'med1', 'dip1', 'cyber1', 'dev1', 'sof1', 'eng1', 'mtn1', 'bridge1', 'hlift1', 'cold1', 'desert1'],
  2: ['mech1', 'armor1', 'arty1', 'jet1', 'drone1', 'navy1', 'ad1', 'econ1', 'med1', 'eng1', 'bridge1'],
  3: ['mech1', 'armor1', 'arty1', 'ad1', 'jet1', 'drone1', 'eng1'],
  4: ['mech1', 'arty1'],
  5: [],
};
export const TECH_EXTRA = {
  USA: ['hard1', 'ew1', 'ews', 'cyd2', 'cyber3', 'srbm1', 'hyp1', 'loiter1', 'bomber1', 'jet2', 'sub1', 'navy2', 'md1', 'md2', 'sat1', 'econ2', 'econ3', 'land2', 'armor2', 'land3', 'drone2', 'cyber2', 'dip2', 'med2', 'nuke1', 'nuke2', 'icbm', 'slbm', 'energy1', 'ai1', 'launch1'],
  RUS: ['mobile1', 'hard1', 'ew1', 'ews', 'cyber3', 'srbm1', 'hyp1', 'loiter1', 'bomber1', 'sub1', 'md1', 'md2', 'sat1', 'land2', 'armor2', 'cyber2', 'nuke1', 'nuke2', 'icbm', 'slbm', 'econ1'],
  CHN: ['mobile1', 'hard1', 'ew1', 'ews', 'cyd2', 'cyber3', 'srbm1', 'hyp1', 'loiter1', 'bomber1', 'jet2', 'sub1', 'navy2', 'md1', 'sat1', 'econ2', 'econ3', 'land2', 'armor2', 'drone2', 'cyber2', 'nuke1', 'nuke2', 'icbm', 'slbm', 'energy1', 'ai1', 'launch1'],
  GBR: ['ew1', 'cyd2', 'sub1', 'navy2', 'sat1', 'econ2', 'land2', 'armor2', 'cyber2', 'nuke1', 'nuke2', 'icbm', 'slbm', 'md1'],
  FRA: ['hard1', 'ew1', 'ews', 'sub1', 'navy2', 'sat1', 'econ2', 'land2', 'armor2', 'cyber2', 'nuke1', 'nuke2', 'icbm', 'slbm', 'bomber1', 'md1'],
  IND: ['mobile1', 'ew1', 'cm1', 'srbm1', 'sub1', 'sat1', 'land2', 'nuke1', 'nuke2', 'icbm', 'slbm', 'md1', 'navy1'],
  PAK: ['mobile1', 'cm1', 'srbm1', 'nuke1', 'nuke2', 'icbm', 'jet1', 'drone1'],
  ISR: ['ew1', 'cyd2', 'cyber3', 'srbm1', 'loiter1', 'md1', 'md2', 'sat1', 'land2', 'armor2', 'land3', 'drone2', 'cyber2', 'nuke1', 'nuke2', 'icbm', 'jet2', 'sub1', 'econ2'],
  PRK: ['mobile1', 'cyber1', 'cm1', 'srbm1', 'nuke1', 'nuke2', 'icbm', 'armor1', 'sub1', 'navy1', 'cyber2'],
  JPN: ['ew1', 'sub1', 'navy2', 'md1', 'md2', 'sat1', 'econ2', 'econ3', 'land2', 'armor2'],
  KOR: ['srbm1', 'sub1', 'md1', 'sat1', 'econ2', 'econ3', 'land2', 'armor2'],
  DEU: ['econ2', 'land2', 'armor2', 'sub1', 'md1'],
  TUR: ['cm1', 'srbm1', 'loiter1', 'drone2', 'land2', 'sub1'],
  IRN: ['cm1', 'srbm1', 'loiter1', 'drone1', 'drone2', 'nuke1', 'ad1', 'sub1', 'navy1', 'cyber1', 'cyber2'],
  TWN: ['cm1', 'econ2', 'econ3', 'md1', 'ad1'],
  UKR: ['cm1', 'loiter1', 'drone1', 'drone2', 'ad1', 'land2'],
};

// Real mountain and high-altitude specialists (Alpine troops, Himalayan and Andean forces)
export const TECH_TERRAIN = {
  CHE: ['eng1', 'mtn1', 'rope1', 'cold1', 'bridge1'], AUT: ['eng1', 'mtn1', 'cold1'], ITA: ['eng1', 'mtn1', 'rope1', 'cold1', 'bridge1'],
  FRA: ['mtn1', 'cold1'], DEU: ['mtn1'], NOR: ['eng1', 'cold1'], FIN: ['eng1', 'cold1'], SWE: ['eng1', 'cold1'],
  IND: ['eng1', 'mtn1', 'cold1', 'hlift1', 'bridge1'], PAK: ['eng1', 'mtn1', 'cold1'], CHN: ['crane1', 'rope1'], NPL: ['eng1', 'mtn1', 'cold1'],
  BTN: ['mtn1', 'cold1'], RUS: ['crane1'], CHL: ['eng1', 'mtn1', 'cold1'], ARG: ['eng1', 'mtn1'], PER: ['eng1', 'mtn1'], BOL: ['mtn1'],
  GEO: ['eng1', 'mtn1'], ARM: ['eng1', 'mtn1'], AFG: ['mtn1'], IRN: ['eng1', 'mtn1'], TUR: ['eng1', 'mtn1', 'cold1'], CAN: ['cold1'],
  ISR: ['eng1', 'desert1'], SAU: ['desert1'], EGY: ['eng1', 'desert1'], ARE: ['desert1'], DZA: ['desert1'],
};

// Approximate stockpiles (public estimates, rounded). Game uses these as available warheads.
export const NUKES = { RUS: 5450, USA: 5180, CHN: 600, FRA: 290, GBR: 225, IND: 180, PAK: 170, ISR: 90, PRK: 50 };

// Resource specializations (share boosts)
export const OIL = { SAU: 10, RUS: 8, USA: 8, IRQ: 9, IRN: 7, ARE: 8, KWT: 9, CAN: 6, VEN: 7, NOR: 6, QAT: 8, NGA: 5, LBY: 7, KAZ: 5, DZA: 5, AGO: 6, BRA: 3, MEX: 3, CHN: 2, OMN: 7, AZE: 6, GBR: 2, COL: 3, ECU: 3, EGY: 2, MYS: 3, IDN: 2, GAB: 5, COG: 5, SSD: 6, TKM: 5 };
export const URANIUM = { KAZ: 10, CAN: 7, AUS: 7, NAM: 8, NER: 7, RUS: 5, UZB: 5, USA: 3, CHN: 3, UKR: 3, ZAF: 3 };
export const STEEL = { CHN: 10, IND: 6, JPN: 6, USA: 5, RUS: 6, KOR: 6, DEU: 5, TUR: 5, BRA: 5, IRN: 4, UKR: 4, ITA: 3, TWN: 4, VNM: 3, MEX: 3, FRA: 2, ESP: 2, POL: 2, AUS: 4, ZAF: 2, CAN: 2, SWE: 2 };

// Blocs and starting treaties
export const NATO = ['USA', 'CAN', 'GBR', 'FRA', 'DEU', 'ITA', 'ESP', 'PRT', 'NLD', 'BEL', 'LUX', 'DNK', 'NOR', 'ISL', 'POL', 'CZE', 'SVK', 'HUN', 'ROU', 'BGR', 'GRC', 'TUR', 'HRV', 'SVN', 'ALB', 'MNE', 'MKD', 'EST', 'LVA', 'LTU', 'FIN', 'SWE'];
export const CSTO = ['RUS', 'BLR', 'KAZ', 'KGZ', 'TJK', 'ARM'];
export const EU = ['FRA', 'DEU', 'ITA', 'ESP', 'PRT', 'NLD', 'BEL', 'LUX', 'DNK', 'POL', 'CZE', 'SVK', 'HUN', 'ROU', 'BGR', 'GRC', 'HRV', 'SVN', 'EST', 'LVA', 'LTU', 'FIN', 'SWE', 'AUT', 'IRL', 'CYP', 'MLT'];
export const EXTRA_ALLIANCES = [['USA', 'JPN'], ['USA', 'KOR'], ['USA', 'AUS'], ['USA', 'PHL'], ['AUS', 'NZL'], ['CHN', 'PRK'], ['RUS', 'PRK'], ['SAU', 'ARE'], ['SAU', 'BHR']];
export const EXTRA_TRADE = [['USA', 'MEX'], ['USA', 'CAN'], ['CAN', 'MEX'], ['CHN', 'RUS'], ['CHN', 'PAK'], ['JPN', 'AUS'], ['IND', 'JPN'], ['USA', 'ISR'], ['USA', 'SAU'], ['BRA', 'ARG'], ['USA', 'DOM'], ['HTI', 'DOM'], ['USA', 'HTI']];
// Approximate starting tensions (game values)
export const TENSIONS = [
  ['USA', 'RUS', -45], ['USA', 'CHN', -25], ['USA', 'PRK', -85], ['USA', 'IRN', -75], ['USA', 'CUB', -40], ['USA', 'VEN', -45],
  ['ISR', 'IRN', -95], ['IND', 'PAK', -75], ['CHN', 'TWN', -80], ['KOR', 'PRK', -85], ['JPN', 'PRK', -70], ['JPN', 'CHN', -30],
  ['RUS', 'UKR', -95], ['ARM', 'AZE', -60], ['SAU', 'IRN', -45], ['CHN', 'IND', -30], ['GRC', 'TUR', -20], ['SRB', 'KOS', -60],
  ['ETH', 'ERI', -50], ['MAR', 'DZA', -45], ['VEN', 'GUY', -50], ['RUS', 'POL', -60], ['RUS', 'GBR', -55], ['RUS', 'EST', -55],
  ['RUS', 'LTU', -55], ['RUS', 'LVA', -55], ['RUS', 'FIN', -40], ['CHN', 'PHL', -40], ['CHN', 'VNM', -20], ['ISR', 'LBN', -60],
  ['ISR', 'SYR', -60], ['SDN', 'SSD', -40], ['AFG', 'PAK', -40], ['RWA', 'COD', -50], ['GBR', 'ARG', -20],
  ['USA', 'GBR', 70], ['USA', 'CAN', 65], ['USA', 'JPN', 60], ['USA', 'ISR', 60], ['USA', 'KOR', 60], ['USA', 'AUS', 65], ['USA', 'MEX', 30],
  ['RUS', 'BLR', 70], ['CHN', 'PAK', 60], ['CHN', 'RUS', 45], ['CHN', 'PRK', 40], ['RUS', 'IRN', 40], ['FRA', 'DEU', 70],
  ['IND', 'USA', 30], ['IND', 'RUS', 30], ['UKR', 'POL', 50], ['UKR', 'USA', 40], ['HTI', 'DOM', -10], ['HTI', 'USA', 25], ['HTI', 'CAN', 30], ['HTI', 'FRA', 15],
];
// Leader personality seeds for Claude prompts (game flavor, not real people)
export const PERSONA = {
  USA: 'superpower that guards its alliances and global trade; pragmatic but quick to act against threats',
  RUS: 'proud great power, suspicious of NATO, values strength and spheres of influence, uses nuclear signaling',
  CHN: 'patient rising superpower, prioritizes economic growth and territorial claims, avoids open war unless core interests are threatened',
  GBR: 'Atlantic power closely tied to the US, defends international order',
  FRA: 'independent-minded European power with its own nuclear deterrent, protective of Africa ties',
  DEU: 'economic powerhouse, cautious about military action, prefers diplomacy and EU unity',
  JPN: 'cautious, defensive-minded, closely allied with the US, wary of China and North Korea',
  IND: 'non-aligned rising power, protective of sovereignty, rival of Pakistan',
  PAK: 'security-focused state centered on rivalry with India, close to China',
  ISR: 'small, highly capable state that strikes pre-emptively against existential threats',
  IRN: 'revolutionary regional power, uses proxies, deeply hostile to Israel and the US',
  PRK: 'isolated, paranoid regime that relies on nuclear threats and brinkmanship',
  KOR: 'prosperous democracy living under constant threat from the north',
  TUR: 'ambitious regional power balancing between East and West',
  SAU: 'oil-rich kingdom, rival of Iran, buys influence and weapons',
  HTI: 'poor, fragile but resilient nation seeking stability and development',
  UKR: 'determined nation fighting for survival and western integration',
  BRA: 'large non-aligned democracy focused on development and regional leadership',
};

// summed generic effects of a nation's techs (cached by tech count)
const _fx = new WeakMap();
export function techFx(n, key) {
  let c = _fx.get(n); if (!c || c.k !== n.techs.length) { c = { k: n.techs.length, v: {} }; for (const id of n.techs) { const f = TECH_BY_ID[id]?.fx; if (f) for (const [k, x] of Object.entries(f)) c.v[k] = (c.v[k] || 0) + x; } _fx.set(n, c); }
  return c.v[key] || 0;
}
