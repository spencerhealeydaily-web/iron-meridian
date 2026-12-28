// The race into space (no DOM; runs in Node). ROADMAP_FRONTIER.md F5-F6, DESIGN.md "Space".
// - A second map: Earth orbit, the Moon, Mars, the asteroid belt, Europa and Titan, each with real named sites that
//   start empty. Research opens each body (Lunar Landers, Mars Colonization, Asteroid Mining, Fusion Drive).
// - A spaceport launches transports (colonists), landers (troops), warships and torch warships. Fleets travel between
//   bodies in days or weeks; the Fusion Drive cuts that by two thirds.
// - A transport founds an outpost on a free site; it grows into a colony and a city with In-Situ Resource Use,
//   Lunar Industry and Terraforming. Sites yield money, research and steel.
// - In war, fleets fight where they meet; landers seize enemy sites whose garrison and orbital defenses they beat;
//   warships in Earth orbit with Kinetic Bombardment strike provinces on Earth.
import { addLog, addNews, getB, setB } from './state.js';
import { BLD_ORDER } from './data.js';
import { FEATURES } from './frontmap.js';
import { initFront } from './frontwar.js';
import { yieldMult, breach } from './endgame.js';
import { battleSide, recordFleetBattle } from './fleetBattle.js';
import { dailyTrade } from './spaceTrade.js';

const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const DAY = 24;
export const BODIES = {
  leo: { name: 'Earth orbit', need: 'orbit1', x: 0 },
  luna: { name: 'The Moon', need: 'lunar1', x: 1 },
  mars: { name: 'Mars', need: 'mars1', x: 2 },
  belt: { name: 'Asteroid belt', need: 'belt1', x: 3 },
  europa: { name: 'Europa', need: 'fusion', x: 4 },
  titan: { name: 'Titan', need: 'fusion', x: 5 },
  venus: { name: 'Venus', need: 'aerostat', x: 6 },
  ganymede: { name: 'Ganymede', need: 'outer', x: 7 },
  callisto: { name: 'Callisto', need: 'outer', x: 8 },
  enceladus: { name: 'Enceladus', need: 'outer', x: 9 },
};
const LINKS = { 'leo|luna': 3, 'leo|mars': 30, 'luna|mars': 28, 'mars|belt': 25, 'leo|belt': 55, 'belt|europa': 40, 'europa|titan': 45, 'belt|titan': 70, 'leo|venus': 28, 'mars|venus': 40, 'europa|ganymede': 4, 'ganymede|callisto': 5, 'titan|enceladus': 5 };
const SITES = {
  luna: [['Shackleton Crater', 'ice'], ['Peary Crater', 'ice'], ['Malapert Massif', 'ice'], ['Mare Tranquillitatis', 'he3'], ['Mare Imbrium', 'he3'], ['Oceanus Procellarum', 'he3'], ['Mare Serenitatis', 'metal'], ['Mare Crisium', 'metal'], ['Aitken Basin', 'rare'], ['Tycho', 'metal'], ['Copernicus', 'rare'], ['Aristarchus Plateau', 'rare']],
  mars: [['Jezero Crater', 'ice'], ['Gale Crater', 'rare'], ['Olympus Mons', 'metal'], ['Valles Marineris', 'rare'], ['Hellas Basin', 'ice'], ['Elysium Planitia', 'metal'], ['Utopia Planitia', 'ice'], ['Arcadia Planitia', 'ice'], ['Tharsis', 'metal'], ['Argyre Basin', 'ice'], ['Syrtis Major', 'metal'], ['Isidis Planitia', 'rare'], ['Acidalia Planitia', 'ice'], ['Meridiani Planum', 'metal'], ['Noachis Terra', 'rare'], ['Promethei Terra', 'ice']],
  belt: [['Ceres', 'ice'], ['Vesta', 'metal'], ['Pallas', 'metal'], ['Hygiea', 'ice'], ['16 Psyche', 'rare'], ['Eunomia', 'metal'], ['Juno', 'metal'], ['Interamnia', 'ice']],
  europa: [['Conamara Chaos', 'ice'], ['Thera Macula', 'ice'], ['Pwyll Crater', 'rare'], ['Tyre', 'ice'], ['Agenor Linea', 'rare']],
  titan: [['Kraken Mare', 'ice'], ['Ligeia Mare', 'ice'], ['Shangri-La', 'rare'], ['Xanadu', 'metal'], ['Selk Crater', 'rare']],
};
export const RES = { ice: 'Water ice', he3: 'Helium-3', metal: 'Metals', rare: 'Rare elements', null: 'Regolith' };
export const SHIPS = {
  transport: { name: 'Transport', cost: 3, steel: 200, need: 'orbit1', desc: 'Carries colonists: founds an outpost on a free site' },
  lander: { name: 'Troop lander', cost: 4, steel: 150, need: 'sland', atk: 10, desc: 'Lands troops to seize an enemy site' },
  warship: { name: 'Warship', cost: 8, steel: 400, need: 'sfleet1', pow: 10, desc: 'Fights in space; with Kinetic Bombardment, strikes Earth from orbit' },
  torch: { name: 'Torch warship', cost: 20, steel: 900, need: 'sfleet2', pow: 30, desc: 'Fusion-driven: three warships of firepower' },
};
export const LEVELS = ['Empty', 'Outpost', 'Colony', 'City'];
const C = G => G.S.cos;
// countries with real space programmes today; others join once they are rich enough
export const SPACE_POWERS = new Set(['USA', 'CHN', 'RUS', 'IND', 'JPN', 'FRA', 'DEU', 'GBR', 'ITA', 'ESP', 'KOR', 'ISR', 'IRN', 'ARE', 'CAN', 'AUS', 'BRA', 'TUR', 'SAU']);
export const spacePower = (G, i) => SPACE_POWERS.has(G.W.codes[i]) || (G.S.nations[i].tier <= 2 && (G._inc?.[i] || 0) > 3);

export function initCosmos(G) {
  const { S } = G; let fresh = false;
  if (!S.cos) { const sites = []; let id = 0; for (const [b, list] of Object.entries(SITES)) list.forEach(([name, r], k) => sites.push({ id: id++, b, k, name, r, o: -1, lvl: 0, pop: 0, def: 0, odef: 0, since: 0 })); S.cos = { sites, fleets: [], ports: {}, next: 1, strikeCd: {}, built: {} }; fresh = true; }
  // every surface region is a site (the named landing sites keep their ids; the rest follow)
  const K = S.cos; for (const [b, F] of Object.entries(FEATURES)) F.forEach(([name, , , r], k) => { if (!K.sites.some(s => s.b === b && s.k === k)) K.sites.push({ id: K.sites.length, b, k, name, r: r || null, o: -1, lvl: 0, pop: 0, def: 0, odef: 0, since: 0 }); });
  initFront(G); return fresh;
}
export const sitesOf = (G, b) => C(G).sites.filter(s => s.b === b);
export const siteById = (G, id) => C(G).sites[id];
export const portOf = (G, i) => !!C(G)?.ports[i];
export const canReach = (G, i, b) => !!BODIES[b] && !BODIES[b].dyn && G.hasT(i, BODIES[b].need);
// travel days between two bodies (shortest route); the fusion drive cuts it by two thirds
export function travel(G, i, a, b) {
  if (a === b) return 0; const dist = { [a]: 0 }; const q = [a]; const edges = Object.entries(LINKS).map(([k, d]) => [...k.split('|'), d]);
  while (q.length) { const x = q.shift(); for (const [u, v, d] of edges) for (const [p, r] of [[u, v], [v, u]]) if (p === x && (dist[r] == null || dist[x] + d < dist[r])) { dist[r] = dist[x] + d; q.push(r); } }
  return dist[b] == null ? Infinity : Math.max(1, Math.round(dist[b] * (G.hasT(i, 'fusion') ? 0.33 : 1) * (G.hasT(i, 'nearlight') ? 0.15 : 1)));
}
const fleetAt = (G, i, b) => C(G).fleets.find(f => f.o === i && f.at === b && !f.dest);
const empty = () => ({ transport: 0, lander: 0, warship: 0, torch: 0 });
export const power = f => (f.ships.warship || 0) * 10 + (f.ships.torch || 0) * 30;
const count = f => Object.values(f.ships).reduce((a, b) => a + b, 0);

// ---- the spaceport and shipbuilding ----
export const PORT_COST = 20;
export function portProblem(G, i) { if (!G.hasT(i, 'launch1')) return 'Needs Reusable Rockets research'; if (portOf(G, i)) return 'Already built'; if (G.S.nations[i].money < PORT_COST) return `Needs $${PORT_COST}B`; return null; }
export function buildPort(G, i) { const why = portProblem(G, i); if (why) return { ok: false, msg: why }; G.S.nations[i].money -= PORT_COST; C(G).ports[i] = G.S.t; if (i !== G.S.player) addNews(G.S, { kind: 'econ', a: i, head: `${nm(G, i)} opens a spaceport`, text: 'Reusable rockets put it in the space race.' }); return { ok: true, msg: 'The spaceport is open: build ships in Earth orbit.' }; }
export function shipProblem(G, i, k, n = 1) { const s = SHIPS[k]; const N = G.S.nations[i]; if (!s) return 'No such ship'; if (!portOf(G, i)) return 'Build a spaceport first'; if (!G.hasT(i, s.need)) return `Needs ${({ orbit1: 'Orbital Stations', sland: 'Orbital Drop Troops', sfleet1: 'Orbital Warships', sfleet2: 'Torch Warships' })[s.need]} research`; if (N.money < s.cost * n) return `Needs $${s.cost * n}B`; if ((N.steel ?? 0) < s.steel * n) return `Needs ${s.steel * n} steel`; return null; }
export function buildShips(G, i, k, n = 1) {
  const why = shipProblem(G, i, k, n); if (why) return { ok: false, msg: why }; const s = SHIPS[k]; const N = G.S.nations[i]; N.money -= s.cost * n; N.steel -= s.steel * n;
  let f = fleetAt(G, i, 'leo'); if (!f) C(G).fleets.push(f = { id: C(G).next++, o: i, at: 'leo', dest: null, eta: 0, ships: empty(), order: null });
  f.ships[k] += n; return { ok: true, msg: `${n} ${s.name.toLowerCase()}${n > 1 ? 's' : ''} launched into Earth orbit.` };
}

// ---- moving fleets ----
export function sendProblem(G, i, fid, b, what) { const f = C(G).fleets.find(x => x.id === fid && x.o === i); if (!f) return 'No such fleet'; if (f.dest) return 'Already under way'; if (!BODIES[b]) return 'No such destination'; if (b === f.at) return 'Already there'; if (b !== 'leo' && !canReach(G, i, b)) return `Needs ${({ lunar1: 'Lunar Landers', mars1: 'Mars Colonization', belt1: 'Asteroid Mining', fusion: 'Fusion Drive' })[BODIES[b].need]} research`; const ships = pickShips(f, what); if (!count({ ships })) return 'No ships of that kind here'; return null; }
const pickShips = (f, what) => what === 'transport' ? { ...empty(), transport: f.ships.transport } : what === 'war' ? { ...empty(), warship: f.ships.warship, torch: f.ships.torch, lander: f.ships.lander } : { ...f.ships };
export function sendFleet(G, i, fid, b, what = 'all', order = null) {
  const why = sendProblem(G, i, fid, b, what); if (why) return { ok: false, msg: why }; const f = C(G).fleets.find(x => x.id === fid); const ships = pickShips(f, what); const days = travel(G, i, f.at, b);
  for (const k of Object.keys(ships)) f.ships[k] -= ships[k]; const g = { id: C(G).next++, o: i, at: f.at, dest: b, t0: G.S.t, eta: G.S.t + days * DAY, ships, order };
  C(G).fleets.push(g); if (!count(f)) C(G).fleets.splice(C(G).fleets.indexOf(f), 1);
  return { ok: true, msg: `Under way to ${BODIES[b].name}: arrives in ${days} day${days > 1 ? 's' : ''}.` };
}

// ---- on a body: founding outposts, landing troops, defenses ----
export function colonizeProblem(G, i, sid) { const s = siteById(G, sid); if (!s) return 'No such site'; if (s.o !== -1) return 'Already claimed'; if (!canReach(G, i, s.b)) return 'Not reachable yet'; const f = fleetAt(G, i, s.b); if (!f || !f.ships.transport) return `Bring a transport to ${BODIES[s.b].name}`; return null; }
export function colonize(G, i, sid) {
  const why = colonizeProblem(G, i, sid); if (why) return { ok: false, msg: why }; const s = siteById(G, sid); const f = fleetAt(G, i, s.b); f.ships.transport--; if (!count(f)) C(G).fleets.splice(C(G).fleets.indexOf(f), 1);
  Object.assign(s, { o: i, lvl: 1, pop: 1, def: 5, since: G.S.t }); s.bl ||= {}; if (!G.S.cos.sites.some(x => x !== s && x.o === i && x.b === s.b)) { s.bl.pad = Math.max(1, s.bl.pad || 0); const r = (G.S.cos.fres[i] ||= { mat: 0, ice: 0 }); r.mat += 60; r.ice += 30; } // the first settlers land on their own pad with a starter kit
  const firstHere = !sitesOf(G, s.b).some(x => x.o !== -1 && x !== s); addNews(G.S, { kind: 'econ', a: i, head: `${nm(G, i)} ${firstHere ? 'lands the first settlers on' : 'founds an outpost on'} ${BODIES[s.b].name}`, text: `${s.name}: ${RES[s.r].toLowerCase()}.` });
  if (firstHere && s.b !== 'luna') for (let j = 0; j < G.W.N; j++) if (j !== i && G.S.nations[j].alive) G.addOp(j, i, G.allied(i, j) ? 2 : -1);
  return { ok: true, msg: `Outpost founded at ${s.name}.` };
}
export function invadeProblem(G, i, sid) { const s = siteById(G, sid); if (!s) return 'No such site'; if (s.o === -1 || s.o === i) return 'Not an enemy site'; if (!G.atWar(i, s.o)) return 'Only in war'; const f = fleetAt(G, i, s.b); if (!f || !f.ships.lander) return 'Bring troop landers'; const foe = C(G).fleets.filter(x => x.at === s.b && !x.dest && G.atWar(i, x.o)).reduce((t, x) => t + power(x), 0); if (foe > power(f)) return 'Their warships control the orbit: win the space battle first'; return null; }
export function invade(G, i, sid) {
  const why = invadeProblem(G, i, sid); if (why) return { ok: false, msg: why }; const { S } = G; const s = siteById(G, sid); const f = fleetAt(G, i, s.b); const was = s.o;
  const atk = f.ships.lander * SHIPS.lander.atk * (1 + (G.hasT(i, 'asi') ? 0.5 : G.hasT(i, 'agi') ? 0.2 : 0)); const def = s.def + s.odef * 20 + s.lvl * 8;
  if (atk * (0.8 + G.rnd() * 0.4) > def) { const lost = Math.ceil(f.ships.lander * def / Math.max(1, atk)); f.ships.lander = Math.max(0, f.ships.lander - lost); Object.assign(s, { o: i, def: 5, odef: 0, pop: Math.max(1, Math.round(s.pop * 0.7)) });
    addNews(S, { kind: 'war', a: i, b: was, head: `${nm(G, i)} seizes ${s.name} on ${BODIES[s.b].name} from ${nm(G, was)}`, text: 'Troops landed from orbit and took the settlement.' }); if (was === S.player) addLog(S, 'war', `${nm(G, i)} has seized our ${LEVELS[s.lvl].toLowerCase()} at ${s.name} (${BODIES[s.b].name}).`);
    return { ok: true, won: true, msg: `${s.name} is ours. ${lost} lander${lost === 1 ? '' : 's'} lost.` }; }
  f.ships.lander = 0; s.def = Math.max(1, s.def - atk * 0.3); if (!count(f)) C(G).fleets.splice(C(G).fleets.indexOf(f), 1);
  if (was === S.player) addLog(S, 'war', `We threw back ${nm(G, i)}'s landing at ${s.name} (${BODIES[s.b].name}).`); return { ok: true, won: false, msg: `The landing at ${s.name} failed: every lander lost.` };
}
export const ODEF_COST = 6;
export function fortify(G, i, sid) { const s = siteById(G, sid); if (!s || s.o !== i) return { ok: false, msg: 'Not ours' }; if (s.odef >= 3) return { ok: false, msg: 'Fully defended' }; if (G.S.nations[i].money < ODEF_COST) return { ok: false, msg: `Needs $${ODEF_COST}B` }; G.S.nations[i].money -= ODEF_COST; s.odef++; return { ok: true, msg: `Orbital defenses at ${s.name}: level ${s.odef}.` }; }

// ---- striking Earth from orbit ----
export function orbitalProblem(G, i, p) { const { S, W } = G; if (!G.hasT(i, 'kinetic')) return 'Needs Kinetic Bombardment research'; const f = fleetAt(G, i, 'leo'); if (!f || !(f.ships.warship + f.ships.torch)) return 'Needs warships in Earth orbit'; const o = S.prov.o[p]; if (p == null || p >= W.P || o == null) return 'Choose a province'; if (!G.atWar(i, o)) return 'Only against a country you are at war with'; if ((C(G).strikeCd[i] || 0) > S.t) return 'Reloading: one strike every 3 days'; return null; }
export function orbitalStrike(G, i, p) {
  const why = orbitalProblem(G, i, p); if (why) return { ok: false, msg: why }; const { S, W } = G; const o = S.prov.o[p]; C(G).strikeCd[i] = S.t + 3 * DAY; breach(G, i, `It struck ${W.provinces[p].n} from orbit.`);
  let hit = 0; for (const a of S.armies) if (a.loc === p && a.o !== i && G.atWar(i, a.o)) for (const u of a.u) if (G.rnd() < 0.45) { u.hp -= 60; hit++; }
  for (const a of S.armies) a.u = a.u.filter(u => u.hp > 0); S.armies = S.armies.filter(a => a.u.length);
  for (const k of BLD_ORDER) { const v = getB(S, p, k); if (v > 0 && G.rnd() < 0.5) setB(S, p, k, v - 1); }
  S.prov.gdp[p] *= 0.97; S.nations[o].stab = Math.max(0, S.nations[o].stab - 2); for (let j = 0; j < W.N; j++) if (j !== i && j !== o) G.addOp(j, i, -2);
  addNews(S, { kind: 'war', a: i, b: o, head: `${nm(G, i)} strikes ${W.provinces[p].n} from orbit`, text: 'Tungsten rods fell at many times the speed of sound.' });
  if (o === S.player) addLog(S, 'war', `${nm(G, i)} bombarded ${W.provinces[p].n} from orbit.`);
  return { ok: true, msg: `Kinetic strike on ${W.provinces[p].n}: ${hit} units hit, buildings damaged.` };
}

// ---- daily: arrivals, battles, colony growth and yields ----
export function dailyCosmos(G) {
  const { S, W } = G; const K = C(G); if (!K) return;
  for (const f of [...K.fleets]) if (f.dest && f.eta <= S.t) { // arrival: merge into the fleet already there, then carry out the order
    const b = f.dest; const here = fleetAt(G, f.o, b); if (here) { for (const k of Object.keys(f.ships)) here.ships[k] += f.ships[k]; K.fleets.splice(K.fleets.indexOf(f), 1); } else { f.at = b; f.dest = null; }
    const fl = fleetAt(G, f.o, b); if (f.o === S.player) addLog(S, 'diplo', `Our fleet has reached ${BODIES[b].name}.`);
    if (f.order?.k === 'colonize') { let sid = f.order.site; if (siteById(G, sid).o !== -1) { const alt = sitesOf(G, b).find(x => x.o === -1); if (f.o === S.player) addLog(S, 'diplo', `${siteById(G, sid).name} was claimed before our settlers arrived${alt ? `: they settled ${alt.name} instead` : ' and nothing else is free here'}.`); sid = alt?.id; } if (sid != null) colonize(G, f.o, sid); }
    if (f.order?.k === 'invade') invade(G, f.o, f.order.site); if (fl) fl.order = null;
  }
  // space battles where enemies meet
  for (const b of Object.keys(BODIES)) {
    const here = K.fleets.filter(f => f.at === b && !f.dest && power(f) > 0); if (here.length < 2) continue;
    const observed = here.filter(f => f.o === S.player || G.atWar(S.player, f.o));
    const involved = observed.some(f => f.o === S.player) && observed.some(f => f.o !== S.player);
    const before = involved ? observed.map(f => battleSide(f.o, f.ships)) : [];
    for (const f of here) { const foe = here.filter(x => G.atWar(f.o, x.o)); if (!foe.length) continue; const fp = foe.reduce((t, x) => t + power(x), 0); const p = fp / (fp + power(f)) * 0.35;
      for (const k of ['warship', 'torch', 'lander', 'transport']) { let lost = 0; for (let n = 0; n < f.ships[k]; n++) if (G.rnd() < p * (k === 'torch' ? 0.5 : 1)) lost++; f.ships[k] -= lost; }
      if (f.o === S.player && G.rnd() < 0.5) addLog(S, 'war', `Battle in ${BODIES[b].name} against ${nm(G, foe[0].o)}'s fleet.`); }
    if (involved) recordFleetBattle(K, S.player, b, S.t, 0, before, observed.map(f => battleSide(f.o, f.ships)));
    for (const f of here) if (!count(f)) K.fleets.splice(K.fleets.indexOf(f), 1);
  }
  // colonies grow and yield
  for (const s of K.sites) {
    if (s.o < 0) continue; const n = S.nations[s.o]; if (!n?.alive) { Object.assign(s, { o: -1, lvl: 0, pop: 0, def: 0, odef: 0 }); continue; }
    const g = (G.hasT(s.o, 'isru') ? 1.6 : 1) * (G.hasT(s.o, 'terra') ? 2 : 1) * (s.r === 'ice' ? 1.2 : 1); const cap = [0, 8, 60, 500][s.lvl];
    s.pop = Math.min(cap, s.pop * (1 + 0.006 * g) + 0.03);
    if (s.lvl === 1 && s.pop >= 7 && G.hasT(s.o, 'isru')) { s.lvl = 2; s.def += 10; if (s.o === S.player) addLog(S, 'diplo', `${s.name} (${BODIES[s.b].name}) has grown into a colony.`); }
    if (s.lvl === 2 && s.pop >= 55 && (s.b === 'luna' ? G.hasT(s.o, 'lunar2') : G.hasT(s.o, 'terra'))) { s.lvl = 3; s.def += 20; addNews(S, { kind: 'econ', a: s.o, head: `${s.name} on ${BODIES[s.b].name} becomes a city`, text: `${nm(G, s.o)}'s largest settlement beyond Earth.` }); }
    s.def = Math.min(s.lvl * 15 + 5, s.def + 0.2);
    const mult = (s.b === 'luna' && G.hasT(s.o, 'lunar2') ? 1.5 : 1) * [0, 1, 2.5, 6][s.lvl] * yieldMult(G);
    const co = s.co != null && S.nations[s.co]?.alive && G.allied(s.o, s.co) ? S.nations[s.co] : null; if (co) { co.money += 0.02 * mult; co.rp += 0.15 * mult; } // a joint colony: the partner shares in it
    n.money += ({ he3: 0.05, rare: 0.06, metal: 0.03, ice: 0.02 }[s.r] ?? 0.01) * mult; n.rp += ({ rare: 0.6, ice: 0.3, he3: 0.2, metal: 0.2 }[s.r] ?? 0.1) * mult; if (s.r === 'metal') n.steel = (n.steel || 0) + 8 * mult;
  }
  dailyTrade(G);
}
export function cosmosSummary(G, i) { const K = C(G); if (!K) return { sites: 0, pop: 0, ships: 0 }; const mine = K.sites.filter(s => s.o === i); return { sites: mine.length, pop: Math.round(mine.reduce((t, s) => t + s.pop, 0)), ships: K.fleets.filter(f => f.o === i).reduce((t, f) => t + count(f), 0), bodies: [...new Set(mine.map(s => s.b))] }; }
export function cosmosBrief(G) {
  const { S } = G; const P = S.player; const K = C(G); if (!K) return []; const out = [];
  for (const f of K.fleets) if (f.dest && G.atWar(P, f.o) && K.sites.some(s => s.o === P && s.b === f.dest)) { out.push({ cat: 'intel', conf: 'moderate', src: 'Space command', text: `${nm(G, f.o)}'s fleet is heading for ${BODIES[f.dest].name}, where we have settlements: arrives in ${Math.ceil((f.eta - S.t) / DAY)} days.` }); break; }
  return out;
}

// ---- computer governments in the race ----
export function aiCosmos(G, i) {
  const { S } = G; const n = S.nations[i]; if (i === S.player || !n.alive || !spacePower(G, i) || !G.hasT(i, 'launch1')) return; const K = C(G); const budget = n.money * 0.1; if (budget < 4) return;
  if (!portOf(G, i)) { if (n.money > PORT_COST * 3) buildPort(G, i); return; }
  // colonise: nearest reachable body with free sites, ice and helium-3 first
  const order = ['luna', 'mars', 'venus', 'belt', 'europa', 'ganymede', 'callisto', 'titan', 'enceladus'].filter(b => canReach(G, i, b));
  const target = order.map(b => sitesOf(G, b).filter(s => s.o === -1).sort((a, c) => ({ ice: 0, he3: 1, rare: 2, metal: 3 }[a.r] ?? 5) - ({ ice: 0, he3: 1, rare: 2, metal: 3 }[c.r] ?? 5))[0]).find(Boolean);
  for (const f of K.fleets) if (f.o === i && !f.dest && f.at !== 'leo' && f.ships.transport) { const free = sitesOf(G, f.at).find(x => x.o === -1); if (free) colonize(G, i, free.id); else if (f.at !== 'leo' && canReach(G, i, order.find(bb => sitesOf(G, bb).some(x => x.o === -1)) || 'x')) sendFleet(G, i, f.id, order.find(bb => sitesOf(G, bb).some(x => x.o === -1)), 'transport'); } // idle settlers go to work
  const mine = K.sites.filter(s => s.o === i).length; const inFlight = K.fleets.some(f => f.o === i && f.dest && f.order?.k === 'colonize');
  const most = Math.max(1, Math.min(10, Math.round(1 + (G._inc?.[i] || 0) / 2.5))); // the size of a programme follows the size of the economy
  if (target && !inFlight && mine < most) { const leo = fleetAt(G, i, 'leo'); if (!leo?.ships.transport) { if (!shipProblem(G, i, 'transport')) buildShips(G, i, 'transport'); } else sendFleet(G, i, leo.id, target.b, 'transport', { k: 'colonize', site: target.id }); }
  // war: build warships and landers, take enemy sites, strike from orbit
  const foes = (G.enemies?.(i) || []); if (foes.length && G.hasT(i, 'sfleet1')) {
    const leo = fleetAt(G, i, 'leo'); if (!leo || power(leo) < 30) { if (!shipProblem(G, i, G.hasT(i, 'sfleet2') ? 'torch' : 'warship')) buildShips(G, i, G.hasT(i, 'sfleet2') ? 'torch' : 'warship'); }
    if (G.hasT(i, 'kinetic') && fleetAt(G, i, 'leo') && power(fleetAt(G, i, 'leo')) && G.rnd() < 0.3) { const tgt = foes.map(e => S.nations[e].cap).find(p => p != null && !orbitalProblem(G, i, p)); if (tgt != null) orbitalStrike(G, i, tgt); }
    const prize = K.sites.filter(s => s.o >= 0 && foes.includes(s.o) && canReach(G, i, s.b)).sort((a, c) => c.lvl - a.lvl)[0];
    if (prize && G.hasT(i, 'sland')) { const leo2 = fleetAt(G, i, 'leo'); if (leo2 && leo2.ships.lander < 4) { if (!shipProblem(G, i, 'lander')) buildShips(G, i, 'lander'); } else if (leo2 && power(leo2) >= 20) sendFleet(G, i, leo2.id, prize.b, 'war', { k: 'invade', site: prize.id }); }
  }
  for (const s of K.sites) if (s.o === i && s.odef < 2 && s.lvl >= 2 && foes.length && n.money > ODEF_COST * 4) fortify(G, i, s.id);
}
