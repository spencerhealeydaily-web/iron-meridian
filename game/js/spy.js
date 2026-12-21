// Espionage (no DOM; runs in Node). DESIGN.md "Espionage".
// Each nation can build a spy network inside another (0..100). Networks grow while funded, decay slowly,
// and are worn down by the target's counterintelligence. They bring:
//  - intel: with a network of 40+ you see that nation's armies anywhere, live; with 20+ you get a daily report of
//    where they are. With 30+ you know its arsenal (warheads, missiles). See "Fog of war" below
//  - operations: sabotage industry, fuel depots or morale, or steal technology. Each one can fail, and a
//    failed operation can be uncovered: the plot becomes public, opinion collapses, and the network is rolled up
// Counterintelligence (Cyber Defense research and funding) slows hostile networks and uncovers their plots.
import { orbitEyes } from './endgame.js';
import { TECH_BY_ID, techFx } from './data.js';
import { spaceUp } from './space.js';
import { addLog, addNews, getB, setB } from './state.js';
import { spyMult, ciBonus } from './government.js';
import { personnel, aircraftOf, shipsOf } from './forces.js';

export const OPS = {
  industry: { name: 'Sabotage industry', need: 40, cost: 0.4, base: 0.6, desc: 'Wreck a factory: one level of Industry in a major province' },
  fuel:     { name: 'Hit fuel depots',   need: 35, cost: 0.3, base: 0.65, desc: 'Burn 15% of their oil reserves' },
  unrest:   { name: 'Stir unrest',       need: 30, cost: 0.25, base: 0.6, desc: 'Fund protests and leaks: stability −8' },
  tech:     { name: 'Steal technology',  need: 60, cost: 0.6, base: 0.45, desc: 'Copy one technology they have and you lack' },
};
const NET_COST = 0.2, CI_COST = 0.3;
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
let emitFn = null; export function setSpyEmitter(f) { emitFn = f; }
const net = G => (G.S.spy ||= { net: {}, fund: {}, ci: {} });
const key = (a, b) => a + ':' + b;
export const level = (G, a, b) => net(G).net[key(a, b)] || 0;
// counterintelligence 0..1: research plus funded effort
export function ci(G, b) { return Math.max(0, Math.min(0.8, 0.12 + (G.hasT(b, 'cyber1') ? 0.15 : 0) + (G.hasT(b, 'cyber2') ? 0.05 : 0) + (net(G).ci[b] || 0) / 200 + ciBonus(G, b))); }

// ---- Fog of war ----
// Live sight: your own ground and the provinces your forces stand in, plus their neighbours; drones (in an
// army) and air missions see two provinces out; allies share what they see; and a spy network of 40+ in a
// nation shows its forces anywhere. Satellites are not a live feed: Recon Satellites photograph foreign forces
// once a game day (a Military Space Constellation every 6 game hours), and a spy network of 20+ reports once a
// day. Those reports leave "last seen" markers that age and fade. Everything else is hidden.
const EYES = ['drone', 'swarm', 'loiter'];
let vis = null;
export function sightSet(G, viewer) {
  const { S, W } = G; if (vis && vis.state===S && vis.t === S.t && vis.v === viewer && vis.n === S.armies.length) return vis.set;
  const set = new Set(); const ring = (p, r) => { set.add(p); if (r <= 0) return; for (const e of W.edges[p] || []) { set.add(e.to); if (r > 1) for (const f of W.edges[e.to] || []) set.add(f.to); } };
  const friend = o => o === viewer || G.allied(o, viewer);
  for (let p = 0; p < W.P; p++) { const o = S.prov.o[p]; if (o != null && friend(o)) ring(p, 1); }
  for (const x of S.armies) if (friend(x.o)) { ring(x.loc, x.u.some(u => EYES.includes(u.t)) ? 2 : 1); if (x.path?.length) set.add(x.path[0]); if (x.mis && x.mis.k!=='recon') ring(x.mis.p, 1); }
  if (orbitEyes(G, viewer)) for (let p = 0; p < W.P; p++) { const o = S.prov.o[p]; if (o != null && o >= 0 && G.atWar(viewer, o)) set.add(p); } // orbital recon
  vis = { state:S,t: S.t, v: viewer, n: S.armies.length, set }; return set;
}
export const inSight = (G, viewer, p) => sightSet(G, viewer).has(p);
// can `viewer` see army `a` right now?
export function seen(G, viewer, a) {
  if (a.o === viewer || G.allied(a.o, viewer)) return true;
  if (level(G, viewer, a.o) >= 40) return true;
  const set = sightSet(G, viewer); return set.has(a.loc) || (a.path?.length > 0 && set.has(a.path[0]));
}
// satellite and spy reports: last-known positions of forces out of sight (kept for the player only)
export const SAT_EVERY = G => G.hasT(G.S.player, 'space1') ? 6 : 24;
export function updateIntel(G) {
  const { S } = G; const P = S.player; const I = G.intel = (S.observations ??= { sat: -1, spy: -1, at: {} });
  if (I.last === S.t) return I; I.last = S.t;
  const sats = G.hasT(P, 'sat1') && spaceUp(G, P); const every = SAT_EVERY(G);
  const satPass = sats && Math.floor(S.t / every) !== I.sat; if (satPass) I.sat = Math.floor(S.t / every);
  const spyPass = Math.floor(S.t / 24) !== I.spy; if (spyPass) I.spy = Math.floor(S.t / 24);
  const live = new Set();
  for (const a of S.armies) {
    if (a.o === P || G.allied(a.o, P)) continue;
    const vis = seen(G, P, a); if (vis) live.add(a.id);
    const exposed=vis?a.u:a.u.filter(u=>u.t!=='sub');
    if (exposed.length&&(vis || satPass || (spyPass && level(G, P, a.o) >= 20))) I.at[a.id] = { o: a.o, loc: a.loc, u: exposed.map(u => ({ t: u.t, hp: u.hp })), t: S.t, by: vis ? 'sight' : satPass ? 'satellite' : 'agents' };
  }
  const set = sightSet(G, P);
  for (const [id, g] of Object.entries(I.at)) { // forget reports that are old, or that our own eyes now contradict
    if (live.has(+id)) continue;
    if (S.t - g.t > 72 || set.has(g.loc)) delete I.at[id]; // gone from where we're looking, or three days stale
  }
  return I;
}
// last-known reports of forces not in sight now: [{ id, o, loc, u, t, by }]
export function ghosts(G) { const I = updateIntel(G); const now = new Set(G.S.armies.filter(a => seen(G, G.S.player, a)).map(a => a.id)); return Object.entries(I.at).filter(([id]) => !now.has(+id)).map(([id, g]) => ({ id: +id, ...g })); }
export const knowsArsenal = (G, viewer, o) => o === viewer || (G.hasT(viewer, 'sat1') && spaceUp(G, viewer)) || level(G, viewer, o) >= 30;

export function fundProblem(G, a, b) { if (a === b) return 'That is you'; if (G.S.nations[a].money < NET_COST) return `Needs $${NET_COST}B`; if (level(G, a, b) >= 100) return 'The network is as large as it can get'; return null; }
// funding: +12 network over the next days (paid now)
export function fundNetwork(G, a, b) {
  const why = fundProblem(G, a, b); if (why) return { ok: false, msg: why };
  G.S.nations[a].money -= NET_COST; const N = net(G); N.fund[key(a, b)] = (N.fund[key(a, b)] || 0) + 12;
  return { ok: true, msg: `Agents recruited in ${nm(G, b)}: the network grows over the coming days` };
}
export function fundCI(G, a) { const n = G.S.nations[a]; if (n.money < CI_COST) return { ok: false, msg: `Needs $${CI_COST}B` }; n.money -= CI_COST; const N = net(G); N.ci[a] = Math.min(100, (N.ci[a] || 0) + 15); return { ok: true, msg: 'Counterintelligence stepped up' }; }

export function opChance(G, a, b, k) { return Math.max(0.05, Math.min(0.95, OPS[k].base * (0.5 + level(G, a, b) / 100) * (1 - ci(G, b) * 0.7) * (1 + techFx(G.S.nations[a], 'spy')) * spyMult(G, a))); }
export function opProblem(G, a, b, k) {
  const O = OPS[k]; if (!O) return 'Unknown operation'; if (a === b) return 'That is you'; if (!G.S.nations[a]?.alive || !G.S.nations[b]?.alive) return 'Only a living government can do that';
  if (level(G, a, b) < O.need) return `Needs a network of ${O.need} (yours: ${Math.round(level(G, a, b))})`;
  if (G.S.nations[a].money < O.cost) return `Needs $${O.cost}B`;
  if (k === 'tech' && !G.S.nations[b].techs.some(t => !G.S.nations[a].techs.includes(t))) return 'They have nothing you lack';
  return null;
}
export function runOp(G, a, b, k, techId) {
  const why = opProblem(G, a, b, k); if (why) return { ok: false, msg: why };
  const { S, W } = G; const n = S.nations[a], t = S.nations[b]; n.money -= OPS[k].cost;
  const N = net(G); const ok = G.rnd() < opChance(G, a, b, k); let what = '';
  if (ok) {
    if (k === 'industry') { const ps = W.coreProvs[b].filter(p => S.prov.o[p] === b && getB(S, p, 'industry') > 0).sort((x, y) => S.prov.gdp[y] - S.prov.gdp[x]); const p = ps[0]; if (p != null) { setB(S, p, 'industry', getB(S, p, 'industry') - 1); what = `a factory in ${W.provinces[p].n} was wrecked`; } else what = 'no factory worth hitting was found'; }
    if (k === 'fuel') { const lost = t.oil * 0.15; t.oil -= lost; what = `${Math.round(lost)} oil went up in flames`; }
    if (k === 'unrest') { t.stab = Math.max(0, t.stab - 8); what = 'protests broke out across the country'; }
    if (k === 'tech' && techId && t.techs.includes(techId) && !n.techs.includes(techId)) { n.techs.push(techId); what = `the plans for ${TECH_BY_ID[techId]?.name || techId} were copied`; }
    else if (k === 'tech') { const c = t.techs.filter(x => !n.techs.includes(x) && (TECH_BY_ID[x]?.req || []).every(r => n.techs.includes(r))); const pick = c.length ? c[Math.floor(G.rnd() * c.length)] : t.techs.find(x => !n.techs.includes(x)); if (pick) { n.techs.push(pick); what = `the plans for ${TECH_BY_ID[pick]?.name || pick} were copied`; } }
    N.net[key(a, b)] = Math.max(0, level(G, a, b) - 5); // every operation risks agents
  }
  // a failed operation may be uncovered (and a successful one, more rarely)
  const exposed = G.rnd() < (ok ? 0.15 : 0.55) * (0.5 + ci(G, b));
  if (exposed) uncover(G, a, b, k);
  const msg = ok ? `${OPS[k].name}: success — ${what}.` : `${OPS[k].name}: the operation failed.`;
  if (a === S.player && ok) { S.tally ||= {}; S.tally.spy = (S.tally.spy || 0) + 1; }
  if (a === S.player) addLog(S, 'intel', msg + (exposed ? ' Our agents were caught and the plot is public.' : ''), { b });
  else if (b === S.player && ok && !exposed) addLog(S, 'intel', `Sabotage: ${what} (cause unknown).`, { a });
  return { ok: true, success: ok, exposed, msg: msg + (exposed ? ' Our agents were caught.' : '') };
}
function uncover(G, a, b, k) {
  const { S, W } = G; const N = net(G); N.net[key(a, b)] = level(G, a, b) * 0.4;
  const N2 = W.N; S.op[b * N2 + a] = Math.max(-100, S.op[b * N2 + a] - 25); for (let j = 0; j < N2; j++) if (j !== a && j !== b) S.op[j * N2 + a] = Math.max(-100, S.op[j * N2 + a] - 3);
  addNews(S, { kind: 'intel', a: b, b: a, head: `${nm(G, b)} uncovers a ${nm(G, a)} spy ring`, text: `${nm(G, b)} says it broke up a plot to ${OPS[k].name.toLowerCase()} and arrested agents working for ${nm(G, a)}.` });
  if (b === S.player) { addLog(S, 'intel', `Counterintelligence uncovered a ${nm(G, a)} plot to ${OPS[k].name.toLowerCase()}; their agents have been arrested.`, { a }); emitFn?.(G, { type: 'plot', a, k }); }
}

// daily: networks grow from funding, decay, and are worn by counterintelligence; the AI spies on its rivals
export function spyDaily(G) {
  const { S, W } = G; const N = net(G);
  for (const k of Object.keys(N.fund)) { const [a, b] = k.split(':').map(Number); const step = Math.min(N.fund[k], 3); N.fund[k] -= step; N.net[k] = Math.min(100, (N.net[k] || 0) + step * (1 - ci(G, b) * 0.6)); if (N.fund[k] <= 0) delete N.fund[k]; }
  for (const k of Object.keys(N.net)) { const [, b] = k.split(':').map(Number); N.net[k] = Math.max(0, N.net[k] - 0.15 - 0.4 * ci(G, b)); if (N.net[k] <= 0) delete N.net[k]; }
  for (const k of Object.keys(N.ci)) { N.ci[k] = Math.max(0, N.ci[k] - 0.3); if (!N.ci[k]) delete N.ci[k]; }
  if (S.t % (24 * 7) !== 0) return;
  // weekly AI espionage: rivals and enemies
  for (let a = 0; a < W.N; a++) {
    if (a === S.player || !S.nations[a].alive || S.nations[a].money < 5 || G.rnd() > 0.3) continue;
    if (S.strat?.plans?.[a] && S.t - S.strat.plans[a].t < 24 * 45 && G.rnd() < 0.7) continue; // mostly its strategic review's choice now
    const rivals = W.codes.map((c, i) => i).filter(b => b !== a && S.nations[b].alive && (G.atWar(a, b) || S.op[a * W.N + b] < -40));
    if (!rivals.length) continue;
    const b = rivals[Math.floor(G.rnd() * rivals.length)];
    if (level(G, a, b) < 60) fundNetwork(G, a, b);
    const ks = Object.keys(OPS).filter(k => !opProblem(G, a, b, k)); if (ks.length && G.rnd() < 0.5) runOp(G, a, b, ks[Math.floor(G.rnd() * ks.length)]);
  }
}

// What the player knows about nation o's forces, without putting them on the map: the forces in sight now, plus
// the latest satellite and agent reports, as rounded totals with an uncertainty. Shown in the country's panel.
export function intelEstimate(G, o) {
  const { S } = G; const P = S.player; const I = updateIntel(G); const live = S.armies.filter(a => a.o === o && seen(G, P, a));
  const rep = Object.entries(I.at).filter(([id, g]) => g.o === o && !live.some(a => a.id === +id)).map(([, g]) => g);
  const units = [...live.flatMap(a => a.u), ...rep.flatMap(g => g.u)];
  if (!units.length) return { known: false, live: 0, reports: 0 };
  const by = rep.some(g => g.by === 'agents') ? 'agents' : rep.some(g => g.by === 'satellite') ? 'satellite' : 'sight';
  const age = rep.length ? Math.max(...rep.map(g => S.t - g.t)) : 0;
  const indirect=rep.some(g=>g.by==='agents');
  const base=rep.length?(indirect ? .30 : .12):.05;
  const err=Math.min(.65,base+.08*Math.floor(age/12));
  const reason=(indirect?'Indirect agent reporting':rep.length?'Dated positions':'Current contact')+
    (age>=12?' · uncertainty increases every 12 hours without confirmation':'');
  const bias = 1 + (((o * 2654435761 + Math.floor(S.t / 168)) >>> 0) % 1000 / 1000 - 0.5) * err * 2; // a steady misreading, changing weekly
  const round = x => { const v = x * bias; return v >= 1e5 ? Math.round(v / 1e4) * 1e4 : v >= 1e4 ? Math.round(v / 1e3) * 1e3 : Math.round(v / 100) * 100; };
  // where they are massed, in words only: the largest groups by region
  const groups = new Map(); for (const a of live) groups.set(a.loc, (groups.get(a.loc) || 0) + a.u.length); for (const g of rep) groups.set(g.loc, (groups.get(g.loc) || 0) + g.u.length);
  const top = [...groups.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([loc, k]) => ({ loc, k }));
  return { known: true, troops: round(personnel(units)), air: Math.round(aircraftOf(units) * bias), ships: Math.round(shipsOf(units) * bias), err, reason, by, age, live: live.length, reports: rep.length, top };
}
