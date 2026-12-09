// Bug-bash fuzzer: node tools/fuzz.mjs [days=90] [player=USA] [seed=1]   (LATE=1: start with every technology and favour Frontier actions)
// Plays a nation with random actions (recruit, build, research, move, split, war, peace, deals, spies,
// cyber, trade, debt, upgrades, nukes now and then) and checks world invariants every game day.
// Prints every exception and invariant breach with the day it happened, then a summary line.
import fs from 'fs';
import { buildWorld, createGame, packState, unpackState } from '../game/js/state.js';
import * as sim from '../game/js/sim.js';
import { UNITS, TECHS, BLD_ORDER, BUILDINGS } from '../game/js/data.js';
import * as spy from '../game/js/spy.js'; import * as cyber from '../game/js/cyber.js'; import * as debt from '../game/js/debt.js';
import * as mkt from '../game/js/market.js'; import * as upg from '../game/js/upgrade.js'; import { nationStats } from '../game/js/stats.js';
import { achProgress } from '../game/js/achievements.js';
import * as CO from '../game/js/cosmos.js'; import * as FW from '../game/js/frontwar.js'; import * as FM from '../game/js/frontmap.js'; import * as SC from '../game/js/starcmd.js'; import * as EG from '../game/js/endgame.js'; import * as SW from '../game/js/starwar.js'; import * as FR from '../game/js/frontier.js'; import * as NG from '../game/js/negotiate.js'; import { chronicles, writeChronicle } from '../game/js/chronicle.js';

const days = +(process.argv[2] || 90), player = process.argv[3] || 'USA', seed = +(process.argv[4] || 1);
const W = buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json', import.meta.url))));
const S = createGame(W, player, seed, process.argv[5] ? JSON.parse(process.argv[5]) : null); const G = sim.makeG(W, S); const P = S.player;
let r = seed * 7919; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; const pick = a => a[Math.floor(rnd() * a.length)];
const problems = new Map(); const note = (k, d) => { if (!problems.has(k)) { problems.set(k, d); console.log(`day ${Math.floor(S.t / 24)}: ${k}${d ? ' — ' + d : ''}`); } };
const fin = x => typeof x === 'number' && Number.isFinite(x);

function invariants() {
  S.nations.forEach((n, i) => {
    for (const k of ['money', 'manpower', 'steel', 'oil', 'uranium', 'rp', 'stab']) if (!fin(n[k])) note(`non-finite ${k}`, `${W.codes[i]} ${n[k]}`);
    if (n.stab < -0.01 || n.stab > 100.01) note('stability out of range', `${W.codes[i]} ${n.stab}`);
    if (n.debt != null && (!fin(n.debt) || n.debt < -1e-6)) note('bad debt', `${W.codes[i]} ${n.debt}`);
    for (const k of ['steel', 'oil', 'uranium', 'manpower']) if (n[k] < -0.5) note(`negative ${k}`, `${W.codes[i]} ${n[k].toFixed(2)}`);
    if (n.alive && !S.prov.o.includes(i)) note('alive with no provinces', W.codes[i]);
  });
  for (let p = 0; p < W.P; p++) { const o = S.prov.o[p]; if (o != null && (o < 0 || o >= W.N || !S.nations[o])) note('bad owner', `${p} ${o}`); if (!fin(S.prov.gdp[p]) || S.prov.gdp[p] < 0) note('bad province gdp', `${W.provinces[p].n} ${S.prov.gdp[p]}`); if (!fin(S.prov.pop[p]) || S.prov.pop[p] < 0) note('bad province pop', `${W.provinces[p].n} ${S.prov.pop[p]}`); }
  for (const a of S.armies) {
    if (!S.nations[a.o]) note('army of unknown nation', a.id);
    if (!(a.loc >= 0) || a.loc >= W.NN || !Number.isInteger(a.loc)) note('army at invalid location', `${a.id} ${a.loc}`);
    if (!a.u.length) note('empty army kept', a.id);
    for (const u of a.u) { if (!UNITS[u.t]) note('unknown unit type', u.t); if (!fin(u.hp)) note('non-finite unit hp', `${u.t} ${u.hp}`); }
    if (a.path && a.path.some(q => !(q >= 0))) note('bad path', `${a.id} ${a.path}`);
  }
  for (const t of S.treaties) if (!S.nations[t.a]?.alive || !S.nations[t.b]?.alive) note('treaty with a fallen nation', `${t.type} ${W.codes[t.a]}-${W.codes[t.b]}`);
  for (const w of S.wars) if (!S.nations[w[0]]?.alive || !S.nations[w[1]]?.alive) note('war with a fallen nation', `${W.codes[w[0]]}-${W.codes[w[1]]}`);

  // the Frontier and the long road
  const K = S.cos; if (K) {
    K.sites.forEach((x, i) => { if (x.id !== i) note('site id out of step', `${i} ${x.id}`); if (!(x.o === -1 || (x.o >= 0 && x.o < W.N))) note('bad site owner', `${x.name} ${x.o}`); if (!fin(x.pop) || x.pop < 0 || !fin(x.def)) note('bad site numbers', `${x.name} ${x.pop} ${x.def}`); if (!(x.lvl >= 0 && x.lvl <= 3)) note('bad site level', `${x.name} ${x.lvl}`); for (const [b2, n2] of Object.entries(x.bl || {})) if (!FW.FBLD[b2] || !(n2 >= 0 && n2 <= 3)) note('bad building', `${x.name} ${b2} ${n2}`); if (!CO.BODIES[x.b]) note('site on an unknown body', x.b); });
    for (const t of K.troops || []) { const M = FM.surface(t.b); if (!M) { note('troops on a body with no map', t.b); continue; } if (!(t.loc >= 0 && t.loc < M.regions.length)) note('troops at a bad region', `${t.b} ${t.loc}`); if (!t.u.length) note('empty force kept'); for (const u of t.u) if (!FW.FUNITS[u.t] || !fin(u.hp)) note('bad surface unit', `${u.t} ${u.hp}`); if (t.path.some(q => !(q >= 0 && q < M.regions.length))) note('bad surface path', t.path); }
    for (const f of K.fleets) { if (!CO.BODIES[f.at] || (f.dest && (!CO.BODIES[f.dest] || !fin(f.eta)))) note('fleet at an unknown body', `${f.at} ${f.dest}`); for (const [k2, n2] of Object.entries(f.ships)) if (!(n2 >= 0) || !Number.isInteger(n2)) note('bad ship count', `${k2} ${n2}`); }
    for (const [i, r2] of Object.entries(K.fres || {})) if (!fin(r2.mat) || !fin(r2.ice) || r2.mat < -0.5 || r2.ice < -0.5) note('bad frontier resources', `${W.codes[i]} ${r2.mat} ${r2.ice}`);
    for (const st of K.stations || []) if (!fin(st.pop) || !SC.ORBITS[st.at] || !SC.STATIONS[st.k]) note('bad station', JSON.stringify(st));
    for (const [i, f] of Object.entries(K.flag || {})) if (!CO.BODIES[f.at] || (f.dest && (!CO.BODIES[f.dest] || !fin(f.eta)))) note('flagship at an unknown body', `${W.codes[i]} ${f.at} ${f.dest}`);
  }
  const E = S.eg; if (E) { for (const x of E.worlds) { if (!(x.o === -1 || (x.o >= 0 && x.o < W.N)) || !fin(x.pop) || !fin(x.drift)) note('bad star colony', JSON.stringify(x).slice(0, 120)); } for (const f of E.sf || []) for (const n2 of Object.values(f.ships)) if (!(n2 >= 0)) note('bad star fleet', JSON.stringify(f)); for (const u of E.unis) for (const w2 of u.worlds) if (!fin(w2.pop)) note('bad universe world', u.name); if (!EG.REGIMES[E.law.regime]) note('bad space law', E.law.regime); }
  if (S.fr) S.fr.nat.forEach((x, i) => { for (const k2 of ['auto', 'disp', 'newJobs', 'risk']) if (!fin(x[k2])) note(`non-finite AI ${k2}`, W.codes[i]); });
  if ((S.log || []).length > 400 || (S.news || []).length > 300) note('log or news grew past its cap');
}

const mine = () => S.armies.filter(a => a.o === P);
const myProvs = () => { const l = []; for (let p = 0; p < W.P; p++) if (S.prov.o[p] === P) l.push(p); return l; };
const actions = [
  () => { const p = pick(myProvs()); const t = pick(Object.keys(UNITS)); sim.recruit(G, P, p, t); },
  () => { const p = pick(myProvs()); sim.build(G, P, p, pick(BLD_ORDER)); },
  () => { const t = pick(TECHS); sim.buyTech(G, P, t.id); },
  () => { const a = pick(mine()); if (!a) return; const nb = W.provinces[a.loc]?.nb || []; const q = pick(nb.length ? nb : [a.loc]); sim.moveArmy(G, a, q); },
  () => { const a = pick(mine()); if (!a) return; const far = Math.floor(rnd() * W.P); sim.moveArmy(G, a, far); },
  () => { const a = pick(mine()); if (a && a.u.length > 1) sim.splitArmy(G, a, [0]); },
  () => { const j = Math.floor(rnd() * W.N); if (j !== P && S.nations[j].alive && rnd() < 0.3) sim.declareWar(G, P, j, 'fuzz'); },
  () => { const e = sim.enemiesOf(G, P); if (e.length) sim.makePeace(G, P, pick(e)); },
  () => { const j = Math.floor(rnd() * W.N); if (j !== P) sim.addTreaty(G, P, j, pick(['trade', 'nap', 'alliance'])); },
  () => { const j = Math.floor(rnd() * W.N); if (j !== P) sim.gift(G, P, j, rnd() * 2); },
  () => { const j = Math.floor(rnd() * W.N); if (j !== P) spy.fundNetwork(G, P, j); },
  () => { const j = Math.floor(rnd() * W.N); if (j !== P) spy.runOp(G, P, j, pick(Object.keys(spy.OPS))); },
  () => { const j = Math.floor(rnd() * W.N); if (j !== P) cyber.cyberAttack(G, P, j, pick(Object.keys(cyber.ATTACKS))); },
  () => { mkt.trade(G, P, pick(mkt.GOODS), Math.round((rnd() - 0.5) * 40) || 1); },
  () => { if (rnd() < 0.5) debt.borrow(G, P, rnd() * 10); else debt.repay(G, P, rnd() * 5); },
  () => { const a = pick(mine()); if (a) upg.upgradeArmy(G, a); },
  () => { const n = S.nations[P]; n.budget = { res: rnd() * 0.3, dev: rnd() * 0.3, wel: rnd() * 0.2 }; },
  // the late game, reached quickly: research a random available technology now and then
  () => { if (rnd() < 0.6) { const av = TECHS.filter(t => !S.nations[P].techs.includes(t.id) && t.req.every(q => S.nations[P].techs.includes(q))); const t = pick(av); if (t) S.nations[P].techs.push(t.id); } S.nations[P].money += 20; },
  () => { CO.buildPort(G, P); CO.buildShips(G, P, pick(Object.keys(CO.SHIPS)), 1 + Math.floor(rnd() * 3)); },
  () => { CO.buildPort(G, P); CO.buildShips(G, P, 'transport', 1); const leo = S.cos.fleets.find(f => f.o === P && f.at === 'leo' && !f.dest && f.ships.transport); const s2 = pick(S.cos.sites.filter(x => x.o === -1 && CO.canReach(G, P, x.b))); if (leo && s2) CO.sendFleet(G, P, leo.id, s2.b, 'transport', { k: 'colonize', site: s2.id }); },
  () => { const f = pick(S.cos.fleets.filter(x => x.o === P && !x.dest)); if (f) CO.sendFleet(G, P, f.id, pick(Object.keys(CO.BODIES)), pick(['all', 'transport', 'war']), null); },
  () => { const s2 = pick(S.cos.sites.filter(x => x.o === -1)); if (s2) CO.colonize(G, P, s2.id); },
  () => { const s2 = pick(S.cos.sites.filter(x => x.o >= 0 && x.o !== P)); if (s2) CO.invade(G, P, s2.id); },
  () => { const mineS = S.cos.sites.filter(x => x.o === P); const s2 = pick(mineS); if (s2) FW.buildHere(G, P, s2.id, pick(Object.keys(FW.FBLD))); if (s2) FW.raise(G, P, s2.id, pick(Object.keys(FW.FUNITS)), 1 + Math.floor(rnd() * 2)); S.cos.fres[P] ||= { mat: 0, ice: 0 }; S.cos.fres[P].mat += 30; S.cos.fres[P].ice += 10; },
  () => { const t = pick((S.cos.troops || []).filter(x => x.o === P)); if (!t) return; const M = FM.surface(t.b); const k2 = Math.floor(rnd() * M.regions.length); const w = FW.moveProblem(G, P, t.id, k2); if (w === 'not-at-war') { const s2 = FW.regionSite(G, t.b, k2); if (rnd() < 0.3) sim.declareWar(G, P, s2.o, 'fuzz'); } FW.moveTroops(G, P, t.id, k2); },
  () => { const t = pick((S.cos.troops || []).filter(x => x.o === P)); if (t) { FW.splitTroops(G, P, t.id, [pick(t.u).t]); const s2 = FW.regionSite(G, t.b, t.loc); if (s2) FW.foundOutpost(G, P, s2.id); } },
  () => { FW.supplyRun(G, P, 1 + Math.floor(rnd() * 3)); FW.setROE(G, P, pick(['in', 'on', 'out'])); },
  () => { SC.commission(G, P); SC.flagGo(G, P, pick(Object.keys(CO.BODIES))); SC.buildStation(G, P, pick(Object.keys(SC.STATIONS)), pick(Object.keys(SC.ORBITS))); },
  () => { const k2 = pick(['ubi', 'retrain', 'robotax', 'compute', 'safety', 'aiRights', 'aiGov', 'augment', 'week4']); FR.setFrontier(G, P, k2, Math.floor(rnd() * 3)); },
  () => { const r2 = rnd(); if (r2 < 0.3) EG.proposeLaw(G, P, pick(Object.keys(EG.REGIMES))); else if (r2 < 0.5) EG.joinPact(G, P); else if (r2 < 0.6) EG.leavePact(G, P); else EG.sabotage(G, P, Math.floor(rnd() * W.N), 1); },
  () => { const e = sim.enemiesOf(G, P); if (e.length) { const t = pick(e); const pr = W.coreProvs[t].filter(q => S.prov.o[q] === t); if (pr.length) EG.orbitalDrop(G, P, pick(pr)); EG.asatFleet(G, P, t); } },
  () => { const al = S.nations.map((n, j) => j).filter(j => j !== P && sim.allied(G, P, j)); const s2 = pick(S.cos.sites.filter(x => x.o === P)); if (s2 && al.length) EG.shareSite(G, P, s2.id, pick(al)); },
  () => { const st = pick(Object.keys(EG.STARS)); EG.launchProbe(G, P, st); EG.sendColony(G, P, st, Math.floor(rnd() * 3)); EG.buildGate(G, P, st); EG.launchArk(G, P); },
  () => { const x = pick(S.eg?.worlds.filter(y => y.o === P) || []); if (x) EG.setFocus(G, P, x.id, pick(Object.keys(EG.FOCUS))); const y = pick(S.eg?.worlds.filter(z => z.o === -1) || []); if (y) EG.reunite(G, P, y.id); },
  () => { SW.sendStarFleet(G, P, pick(Object.keys(EG.STARS)), pick(Object.keys(SW.ORDERS)), 1 + Math.floor(rnd() * 2), Math.floor(rnd() * 2)); },
  () => { const j = Math.floor(rnd() * W.N); const s2 = pick(S.cos.sites.filter(x => x.o === j)); if (s2 && j !== P && S.nations[j].alive) { const d = { give: [], get: [{ k: 'site', sid: s2.id }], terms: [] }; if (!NG.dealProblem(G, j, d)) NG.valueDeal(G, j, d); } },
  () => { const e = sim.enemiesOf(G, P); if (e.length && S.nations[P].warheads > 0 && rnd() < 0.05) sim.launchNukes(G, P, pick(e), 1); },
];
const t0 = Date.now(); let errors = 0;
const LATE = process.env.LATE === '1'; if (LATE) { for (const t of TECHS) if (!S.nations[P].techs.includes(t.id)) S.nations[P].techs.push(t.id); S.nations[P].money += 5000; }
const lateActs = actions.slice(actions.findIndex(f => String(f).includes('TECHS.filter')));
for (let d = 0; d < days; d++) {
  for (let k = 0; k < 6; k++) { const f = LATE && rnd() < 0.75 ? pick(lateActs) : pick(actions); if (LATE) S.nations[P].money = Math.max(S.nations[P].money, 800); try { f(); } catch (e) { errors++; note('exception in action', (e.stack || String(e)).split('\n').slice(0, 3).join(' | ')); } }
  try { sim.advance(G, 24); } catch (e) { errors++; note('exception in the simulation', (e.stack || String(e)).split('\n').slice(0, 4).join(' | ')); break; }
  try { invariants(); if (d % 30 === 29) { nationStats(G); achProgress(G); for (const c of chronicles(G)) writeChronicle(G, c.facts); } } catch (e) { errors++; note('exception in a read-out', (e.stack || String(e)).split('\n').slice(0, 3).join(' | ')); }
  if (!S.nations[P].alive && !problems.has('fell')) { problems.set('fell', 1); console.log(`day ${d}: ${player} has fallen; continuing as an observer`); }
}
// the save round-trips
try { const json = JSON.stringify(S); const S2 = JSON.parse(json); const G2 = sim.makeG(W, S2); sim.advance(G2, 24); for (const key of Object.keys(S2.eg?.dyn || {})) if (!FM.surface(key)) note('a world map is missing after reload', key); } catch (e) { errors++; note('save does not reload', String(e)); }
console.log(JSON.stringify({ reached: { techs: S.nations[P].techs.length, sites: S.cos?.sites.filter(x => x.o === P).length, troops: (S.cos?.troops || []).filter(x => x.o === P).length, stations: (S.cos?.stations || []).filter(x => x.o === P).length, starColonies: S.eg?.worlds.filter(x => x.o === P).length, universes: S.eg?.unis.filter(x => x.o === P).length, worldMaps: Object.keys(S.eg?.dyn || {}).length, starFleets: (S.eg?.sf || []).length } }));
console.log(JSON.stringify({ player, seed, days, problems: [...problems.keys()].filter(k => k !== 'fell').length, errors, msPerDay: Math.round((Date.now() - t0) / days) }));
