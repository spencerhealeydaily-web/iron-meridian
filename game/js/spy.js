// Espionage (no DOM; runs in Node). DESIGN.md "Espionage".
// Each nation can build a spy network inside another (0..100). Networks grow while funded, decay slowly,
// and are worn down by the target's counterintelligence. They bring:
//  - intel: with a network of 40+ (or Recon Satellites) you see that nation's armies anywhere; otherwise you
//    see only forces near your own ground and armies. With 30+ you know its arsenal (warheads, missiles)
//  - operations: sabotage industry, fuel depots or morale, or steal technology. Each one can fail, and a
//    failed operation can be uncovered: the plot becomes public, opinion collapses, and the network is rolled up
// Counterintelligence (Cyber Defense research and funding) slows hostile networks and uncovers their plots.
import { TECH_BY_ID, techFx } from './data.js';
import { spaceUp } from './space.js';
import { addLog, addNews, getB, setB } from './state.js';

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
export function ci(G, b) { return Math.min(0.8, 0.12 + (G.hasT(b, 'cyber1') ? 0.15 : 0) + (G.hasT(b, 'cyber2') ? 0.05 : 0) + (net(G).ci[b] || 0) / 200); }

// can `viewer` see army `a` in detail?
let vis = null;
export function seen(G, viewer, a) {
  const { S, W } = G; if (a.o === viewer || G.allied(a.o, viewer)) return true;
  if (((G.hasT(viewer, 'sat1') || G.hasT(viewer, 'space1')) && spaceUp(G, viewer)) || level(G, viewer, a.o) >= 40) return true; // eyes in orbit (unless shot down)
  if (!vis || vis.t !== S.t || vis.v !== viewer) { // provinces we watch: our ground, our armies, and their neighbours
    const set = new Set(); const add = p => { set.add(p); if (p < W.P) for (const q of W.provinces[p].nb) set.add(q); };
    for (let p = 0; p < W.P; p++) if (S.prov.o[p] === viewer) add(p);
    for (const x of S.armies) if (x.o === viewer) add(x.loc);
    vis = { t: S.t, v: viewer, set };
  }
  return vis.set.has(a.loc);
}
export const knowsArsenal = (G, viewer, o) => o === viewer || (G.hasT(viewer, 'sat1') && spaceUp(G, viewer)) || level(G, viewer, o) >= 30;

export function fundProblem(G, a, b) { if (a === b) return 'That is you'; if (G.S.nations[a].money < NET_COST) return `Needs $${NET_COST}B`; if (level(G, a, b) >= 100) return 'The network is as large as it can get'; return null; }
// funding: +12 network over the next days (paid now)
export function fundNetwork(G, a, b) {
  const why = fundProblem(G, a, b); if (why) return { ok: false, msg: why };
  G.S.nations[a].money -= NET_COST; const N = net(G); N.fund[key(a, b)] = (N.fund[key(a, b)] || 0) + 12;
  return { ok: true, msg: `Agents recruited in ${nm(G, b)}: the network grows over the coming days` };
}
export function fundCI(G, a) { const n = G.S.nations[a]; if (n.money < CI_COST) return { ok: false, msg: `Needs $${CI_COST}B` }; n.money -= CI_COST; const N = net(G); N.ci[a] = Math.min(100, (N.ci[a] || 0) + 15); return { ok: true, msg: 'Counterintelligence stepped up' }; }

export function opChance(G, a, b, k) { return Math.max(0.05, Math.min(0.95, OPS[k].base * (0.5 + level(G, a, b) / 100) * (1 - ci(G, b) * 0.7) * (1 + techFx(G.S.nations[a], 'spy')))); }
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
    const rivals = W.codes.map((c, i) => i).filter(b => b !== a && S.nations[b].alive && (G.atWar(a, b) || S.op[a * W.N + b] < -40));
    if (!rivals.length) continue;
    const b = rivals[Math.floor(G.rnd() * rivals.length)];
    if (level(G, a, b) < 60) fundNetwork(G, a, b);
    const ks = Object.keys(OPS).filter(k => !opProblem(G, a, b, k)); if (ks.length && G.rnd() < 0.5) runOp(G, a, b, ks[Math.floor(G.rnd() * ks.length)]);
  }
}
