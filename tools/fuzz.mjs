// Bug-bash fuzzer: node tools/fuzz.mjs [days=90] [player=USA] [seed=1]
// Plays a nation with random actions (recruit, build, research, move, split, war, peace, deals, spies,
// cyber, trade, debt, upgrades, nukes now and then) and checks world invariants every game day.
// Prints every exception and invariant breach with the day it happened, then a summary line.
import fs from 'fs';
import { buildWorld, createGame, packState, unpackState } from '../game/js/state.js';
import * as sim from '../game/js/sim.js';
import { UNITS, TECHS, BLD_ORDER, BUILDINGS } from '../game/js/data.js';
import * as spy from '../game/js/spy.js'; import * as cyber from '../game/js/cyber.js'; import * as debt from '../game/js/debt.js';
import * as mkt from '../game/js/market.js'; import * as upg from '../game/js/upgrade.js'; import { nationStats } from '../game/js/stats.js';
import { achProgress } from '../game/js/achievements.js'; import { chronicles, writeChronicle } from '../game/js/chronicle.js';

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
  () => { const e = sim.enemiesOf(G, P); if (e.length && S.nations[P].warheads > 0 && rnd() < 0.05) sim.launchNukes(G, P, pick(e), 1); },
];
const t0 = Date.now(); let errors = 0;
for (let d = 0; d < days; d++) {
  for (let k = 0; k < 6; k++) { const f = pick(actions); try { f(); } catch (e) { errors++; note('exception in action', (e.stack || String(e)).split('\n').slice(0, 3).join(' | ')); } }
  try { sim.advance(G, 24); } catch (e) { errors++; note('exception in the simulation', (e.stack || String(e)).split('\n').slice(0, 4).join(' | ')); break; }
  try { invariants(); if (d % 30 === 29) { nationStats(G); achProgress(G); for (const c of chronicles(G)) writeChronicle(G, c.facts); } } catch (e) { errors++; note('exception in a read-out', (e.stack || String(e)).split('\n').slice(0, 3).join(' | ')); }
  if (!S.nations[P].alive && !problems.has('fell')) { problems.set('fell', 1); console.log(`day ${d}: ${player} has fallen; continuing as an observer`); }
}
// the save round-trips
try { const json = JSON.stringify(S); const S2 = JSON.parse(json); const G2 = sim.makeG(W, S2); sim.advance(G2, 24); } catch (e) { errors++; note('save does not reload', String(e)); }
console.log(JSON.stringify({ player, seed, days, problems: [...problems.keys()].filter(k => k !== 'fell').length, errors, msPerDay: Math.round((Date.now() - t0) / days) }));
