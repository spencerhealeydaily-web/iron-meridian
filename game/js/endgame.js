// The late game and the long road (no DOM; runs in Node). ROADMAP_FRONTIER.md F9b–F16, DESIGN.md "The Frontier".
// - F9b Earth and orbit: troops dropped from orbit, space solar power, the space elevator, orbital recon, anti-satellite
//   fire on fleets in Earth orbit.
// - F10 Law in space: votes on the Outer Space Treaty's regime, disputes over neighbouring claims, joint colonies with
//   allies, settlements traded in deals (negotiate.js).
// - F11 Life after superintelligence: AI rights, AI in government, human augmentation, a four-day week, the owners of AI
//   pulling away, protests against machines (policies live in frontier.js).
// - F13 AI arms control: a pact to pause the race, inspections, sabotage of rivals' data centres, AI diplomats.
// - F14 Other stars: probes survey nearby stars; colony ships built at O'Neill cylinders settle their worlds; orders
//   reach them only at light speed, so they run on standing orders.
// - F15 Faster than light (speculative): warp research and jump gates; ungated colonies drift apart and may break away.
// - F16 Other universes (science fiction): brane arks cross into universes with other laws of physics.
// Interstellar voyage times are compressed for play (a light-year is a month for probes, eight days near light speed).
import { addLog, addNews } from './state.js';
import { BODIES, portOf } from './cosmos.js';
import { fres } from './frontwar.js';
import { frOf } from './frontier.js';
import { newArmy } from './state.js';
import { surface } from './frontmap.js';
import * as SW from './starwar.js';

const DAY = 24;
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const synced = new WeakSet();
const hashSeed = str => [...str].reduce((t, c) => (t * 31 + c.charCodeAt(0)) >>> 0, 7);
export function initEnd(G) { const S = G.S; S.eg ||= {}; const E = S.eg; E.sf ||= []; E.rep ||= []; E.seen ||= {}; E.plans ||= {}; E.dyn ||= {}; E.law ||= { regime: 'ost', last: -1e9, hist: [] }; E.pact ||= { members: [], since: 0 }; E.cd ||= {}; E.probes ||= []; E.surv ||= {}; E.worlds ||= []; E.ships ||= []; E.gates ||= []; E.unis ||= []; E.next ||= 1; E.viol ||= {}; if (!synced.has(E) && S.cos) { synced.add(E); SW.syncWorlds(G); } return E; }
const EG = G => initEnd(G);
const cd = (G, k, days) => { const E = EG(G); if ((E.cd[k] || -1e9) > G.S.t) return Math.ceil((E.cd[k] - G.S.t) / DAY); if (days) E.cd[k] = G.S.t + days * DAY; return 0; };

// ================= F9b Earth and orbit =================
const fleetLeo = (G, i) => G.S.cos?.fleets.find(f => f.o === i && f.at === 'leo' && !f.dest);
export function dropProblem(G, i, p) {
  const { S } = G; if (!G.hasT(i, 'sland')) return 'Needs Orbital Drop Troops research'; const f = fleetLeo(G, i); if (!f?.ships.lander) return 'Needs troop landers in Earth orbit (Space tab)';
  const t = S.prov.o[p]; if (t == null || t < 0 || !G.atWar(i, t)) return 'Only onto a country you are at war with'; return null;
}
export function orbitalDrop(G, i, p) {
  const why = dropProblem(G, i, p); if (why) return { ok: false, msg: why }; const f = fleetLeo(G, i); const n = Math.min(3, f.ships.lander); f.ships.lander -= n;
  const units = []; for (let k = 0; k < n; k++) units.push('infantry', 'infantry'); const a = newArmy(G.S, i, p, units); a.dropped = G.S.t;
  addNews(G.S, { kind: 'war', a: i, b: G.S.prov.o[p], head: `${nm(G, i)} drops troops from orbit onto ${G.W.provinces[p].n}`, text: 'Landers came down behind the front line.' });
  return { ok: true, msg: `${units.length} infantry units dropped from orbit onto ${G.W.provinces[p].n}.` };
}
// live sight of every province of an enemy, from a station or a fleet in Earth orbit (spy.js)
export const orbitEyes = (G, i) => G.hasT(i, 'orecon') && (!!fleetLeo(G, i) || (G.S.cos?.stations || []).some(s => s.o === i && s.at === 'leo' && s.open));
export function asatProblem(G, i, t) { if (!G.hasT(i, 'asat')) return 'Needs Anti-Satellite Weapons research'; if (!G.atWar(i, t)) return 'Only against a country you are at war with'; const f = fleetLeo(G, t); if (!f || !((f.ships.warship || 0) + (f.ships.torch || 0) + (f.ships.transport || 0))) return 'They have no ships in Earth orbit'; if (G.S.nations[i].money < 3) return 'Needs $3B'; const w = cd(G, 'asat' + i); return w ? `Reloading: ${w} days` : null; }
export function asatFleet(G, i, t) {
  const why = asatProblem(G, i, t); if (why) return { ok: false, msg: why }; G.S.nations[i].money -= 3; cd(G, 'asat' + i, 3); const f = fleetLeo(G, t); let hit = 0;
  for (const k of ['warship', 'torch', 'transport', 'lander']) for (let n = f.ships[k] || 0; n > 0 && hit < 2; n--) if (G.rnd() < (k === 'torch' ? 0.35 : 0.7)) { f.ships[k]--; hit++; }
  if (hit) addNews(G.S, { kind: 'war', a: i, b: t, head: `${nm(G, i)} shoots down ${hit} of ${nm(G, t)}'s ships in Earth orbit`, text: 'Debris from the strike now circles the planet.' });
  return { ok: true, msg: hit ? `${hit} ship${hit > 1 ? 's' : ''} destroyed in orbit.` : 'The interceptors missed.' };
}
export const sbspMult = (G, i) => G.hasT(i, 'sbsp') ? 0.03 : 0;
export const elevator = (G, i) => G.hasT(i, 'elevator');

// ================= F10 Law in space =================
export const REGIMES = {
  ost: { name: 'Outer Space Treaty', desc: 'Use, not ownership. Taking another country\'s settlement is condemned.' },
  strict: { name: 'Peaceful use only', desc: 'No weapons beyond Earth: raising armed forces on the Frontier or striking from orbit is a breach.' },
  claims: { name: 'Property rights', desc: 'Settlements are owned outright: they pay 25% more, and countries without a space programme resent it.' },
};
export const regime = G => EG(G).law.regime;
export function lawProblem(G, i, v) { if (!REGIMES[v]) return 'No such regime'; if (regime(G) === v) return 'Already the law'; const w = cd(G, 'law'); if (w) return `The UN will not vote again for ${w} days`; return null; }
export function proposeLaw(G, i, v) {
  const why = lawProblem(G, i, v); if (why) return { ok: false, msg: why }; const { S, W } = G; cd(G, 'law', 120); let yes = 0, no = 0;
  const space = j => (S.cos?.sites || []).some(s => s.o === j) || G.hasT(j, 'launch1');
  for (let j = 0; j < W.N; j++) { const n = S.nations[j]; if (!n.alive) continue; let sc = j === i ? 5 : G.op(j, i) / 25 + (G.allied(i, j) ? 1 : 0);
    if (v === 'claims') sc += space(j) ? 1.2 : -1.2; if (v === 'strict') sc += space(j) ? -0.8 : 1; if (v === 'ost') sc += 0.3; if (n.lead?.type === 'dove' && v === 'strict') sc += 0.6; if (n.lead?.type === 'hawk' && v === 'strict') sc -= 0.6;
    if (sc > 0) yes++; else no++; }
  const pass = yes > no; const E = EG(G); E.law.hist.push({ t: S.t, by: i, v, yes, no, pass }); if (pass) E.law.regime = v;
  addNews(S, { kind: 'politics', a: i, head: `UN ${pass ? 'adopts' : 'rejects'} "${REGIMES[v].name}" for space (${yes}–${no})`, text: REGIMES[v].desc });
  if (pass && v === 'claims') for (let j = 0; j < W.N; j++) if (!space(j)) for (let k = 0; k < W.N; k++) if (space(k)) G.addOp(j, k, -1);
  return { ok: true, pass, msg: `${pass ? 'Adopted' : 'Rejected'}: ${yes} for, ${no} against.` };
}
// a breach of the peaceful-use regime: once a month at most, everyone notices
export function breach(G, i, what) {
  if (regime(G) !== 'strict') return; const E = EG(G); if ((E.viol[i] || -1e9) > G.S.t - 30 * DAY) return; E.viol[i] = G.S.t;
  for (let j = 0; j < G.W.N; j++) if (j !== i && G.S.nations[j].alive) G.addOp(j, i, -4);
  addNews(G.S, { kind: 'politics', a: i, head: `${nm(G, i)} breaches the peaceful-use treaty in space`, text: what });
}
export const yieldMult = G => regime(G) === 'claims' ? 1.25 : 1;
// claims next to another country's are disputed: neighbours who are not allies resent it
export function dispute(G, i, s) {
  const M = surface(s.b); if (!M) return []; const K = G.S.cos; const who = new Set();
  for (const k of M.regions[s.k].adj) { const x = K.sites.find(y => y.b === s.b && y.k === k); if (x && x.o >= 0 && x.o !== i && !G.allied(i, x.o)) who.add(x.o); }
  for (const j of who) { G.addOp(j, i, -3); if (j === G.S.player) addLog(G.S, 'diplo', `${nm(G, i)} has claimed ${s.name}, next to our settlement: a disputed border on ${BODIES[s.b].name}.`); }
  return [...who];
}
export function shareProblem(G, i, sid, j) { const s = G.S.cos.sites[sid]; if (!s || s.o !== i) return 'Not ours'; if (!G.allied(i, j)) return 'Only with an ally'; if (s.co === j) return 'Already shared'; return null; }
export function shareSite(G, i, sid, j) { const why = shareProblem(G, i, sid, j); if (why) return { ok: false, msg: why }; const s = G.S.cos.sites[sid]; s.co = j; G.addOp(j, i, 6); return { ok: true, msg: `${s.name} is now a joint colony with ${nm(G, j)}: they share its output and defend it.` }; }

// ================= F11 Life after superintelligence =================
export const ownersShare = (G, i) => { const x = frOf(G, i); return x ? Math.round(clamp(x.auto * (0.6 - x.robotax * 0.15 - x.ubi * 0.1) - (x.week4 || 0) * 3, 0, 80)) : 0; };
export function weeklySociety2(G) {
  const { S, W } = G;
  for (let i = 0; i < W.N; i++) {
    const n = S.nations[i]; const x = frOf(G, i); if (!n.alive || !x) continue; const g = n.gov;
    if (x.aiGov && g) { g.blocs.business = clamp(g.blocs.business + 0.05 * x.aiGov); g.blocs.labor = clamp(g.blocs.labor - 0.04 * x.aiGov); g.blocs.religious != null && (g.blocs.religious = clamp(g.blocs.religious - 0.05 * x.aiGov)); x.risk = clamp(x.risk + 0.3 * x.aiGov); }
    if (x.aiRights) { x.risk = clamp(x.risk - 0.6 * x.aiRights); if (g?.blocs.religious != null) g.blocs.religious = clamp(g.blocs.religious - 0.05 * x.aiRights); }
    if (x.week4 && g) { g.blocs.labor = clamp(g.blocs.labor + 0.2); g.blocs.youth = clamp(g.blocs.youth + 0.1); g.blocs.business = clamp(g.blocs.business - 0.08); }
    // the machine-breakers: displaced people with no basic income turn on the machines
    const net = Math.max(0, x.disp - x.newJobs); if (net > 6 && x.auto > 30 && (x.ubi || 0) < 1 && G.rnd() < 0.035) {
      addNews(S, { kind: 'unrest', a: i, head: `Protests against the machines in ${nm(G, i)}`, text: 'Crowds wreck delivery robots and blockade data centres; organisers demand jobs or a basic income.' });
      G.startProtest?.(i, G.rnd() < 0.3); if (i === S.player) addLog(S, 'politics', 'Anti-machine protests: people put out of work by automation are in the streets. A basic income or retraining would take the heat out.'); }
  }
}

// ================= F13 AI arms control =================
const PAUSED = new Set(['recurse', 'asi']);
export const inPact = (G, i) => EG(G).pact.members.includes(i);
export const pactBlocks = (G, i, id) => inPact(G, i) && PAUSED.has(id);
const aiLeader = G => { const { S, W } = G; let best = -1, bs = -1; for (let j = 0; j < W.N; j++) { if (!S.nations[j].alive) continue; const s = (G.hasT(j, 'asi') ? 4 : G.hasT(j, 'recurse') ? 3 : G.hasT(j, 'agi') ? 2 : G.hasT(j, 'agents') ? 1 : 0) * 100 + (frOf(G, j)?.auto || 0); if (s > bs) { bs = s; best = j; } } return best; };
export function pactProblem(G, i) { if (!G.hasT(i, 'ai1')) return 'Needs Frontier AI Models research'; if (inPact(G, i)) return 'Already in the pact'; return null; }
// propose (or join) the pause: those who sign cannot research self-improving AI or superintelligence, cap compute at
// "subsidised", and accept inspections. The AI leader signs only if it is worried; laggards sign gladly.
export function joinPact(G, i) {
  const why = pactProblem(G, i); if (why) return { ok: false, msg: why }; const { S, W } = G; const E = EG(G); const first = !E.pact.members.length; E.pact.members.push(i); if (first) E.pact.since = S.t;
  const x = frOf(G, i); if (x && x.compute > 1) x.compute = 1; const lead = aiLeader(G); const joined = [];
  if (first) for (let j = 0; j < W.N; j++) { if (j === i || !S.nations[j].alive || !G.hasT(j, 'ai1') || j === S.player) continue; const y = frOf(G, j); const lt = S.nations[j].lead?.type;
    const want = (j === lead ? (y?.risk > 30 || lt === 'dove') : true) && (G.op(j, i) > -20 || lt === 'dove') && lt !== 'hawk'; if (want) { E.pact.members.push(j); if (y && y.compute > 1) y.compute = 1; joined.push(j); } }
  addNews(S, { kind: 'politics', a: i, head: first ? `${nm(G, i)} proposes a pause on superintelligence${joined.length ? `: ${joined.length} countries sign` : ''}` : `${nm(G, i)} joins the AI pause`, text: 'Signatories halt work on self-improving AI and accept inspections of their compute.' });
  return { ok: true, msg: first ? `The pact is open: ${joined.length} other countr${joined.length === 1 ? 'y signs' : 'ies sign'}.` : 'We have joined the pact.' };
}
export function leavePact(G, i) { const E = EG(G); if (!inPact(G, i)) return { ok: false, msg: 'Not in the pact' }; E.pact.members = E.pact.members.filter(j => j !== i); for (const j of E.pact.members) G.addOp(j, i, -8); addNews(G.S, { kind: 'politics', a: i, head: `${nm(G, i)} walks out of the AI pause`, text: 'The race is back on.' }); return { ok: true, msg: 'We have left the pact. Its members are angry.' }; }
function inspections(G) { const E = EG(G); for (const i of E.pact.members) { const x = frOf(G, i); if (x && x.compute > 1 && G.rnd() < 0.5) { x.compute = 1; for (const j of E.pact.members) if (j !== i) G.addOp(j, i, -10); addNews(G.S, { kind: 'politics', a: i, head: `Inspectors catch ${nm(G, i)} breaking the AI pause`, text: 'A hidden data centre was found running beyond the agreed cap.' }); } if (x) x.risk = clamp(x.risk - 0.8); } }
export function sabotageProblem(G, i, t) { if (i === t) return 'Not ourselves'; if (!G.hasT(i, 'ai1')) return 'Needs Frontier AI Models research'; if (!G.hasT(t, 'ai1')) return 'They have no frontier AI to sabotage'; if (G.S.nations[i].money < 4) return 'Needs $4B'; const w = cd(G, 'sab' + i); return w ? `Our teams regroup: ${w} days` : null; }
export function sabotage(G, i, t, defense = 1) {
  const why = sabotageProblem(G, i, t); if (why) return { ok: false, msg: why }; const { S } = G; S.nations[i].money -= 4; cd(G, 'sab' + i, 14);
  const ok = G.rnd() < clamp(0.6 - defense * 0.12, 0.1, 0.8); const caught = G.rnd() < (ok ? 0.3 : 0.6); const y = frOf(G, t);
  if (ok && y) { y.auto = Math.max(0, y.auto - 3); S.nations[t].rp = Math.max(0, (S.nations[t].rp || 0) * 0.7); y.risk = clamp(y.risk + 4); }
  if (caught) { G.addOp(t, i, -25); for (let j = 0; j < G.W.N; j++) if (j !== t && j !== i && S.nations[j].alive) G.addOp(j, i, -2); addNews(S, { kind: 'war', a: i, b: t, head: `${nm(G, i)} blamed for sabotage at ${nm(G, t)}'s AI data centres`, text: ok ? 'Training runs were wrecked and months of work lost.' : 'The attack failed and the saboteurs were traced.' }); }
  return { ok: true, hit: ok, caught, msg: `${ok ? 'Their training runs are wrecked' : 'The sabotage failed'}${caught ? ', and we were caught' : ', and no one knows it was us'}.` };
}
// AI diplomats: deals lean toward the side whose negotiator is smarter (days of the other side's income)
export const negotiatorEdge = (G, me, them) => { const v = i => G.hasT(i, 'aineg') ? (G.hasT(i, 'asi') ? 2 : 1) : 0; return (v(me) - v(them)) * 12; };

// ================= F14–F16 Other stars, faster than light, other universes =================
// real nearby stars and their known (or likely) planets; positions for the star map in light-years
export const STARS = {
  acen: { name: 'Alpha Centauri', ly: 4.37, x: -3.1, y: 3.0, worlds: [['Proxima b', 'ice'], ['Proxima d', 'metal'], ['Alpha Centauri A habitable zone', 'rare']] },
  barnard: { name: "Barnard's Star", ly: 5.96, x: 1.9, y: -5.6, worlds: [['Barnard b', 'metal'], ['Barnard c', 'metal']] },
  wolf: { name: 'Wolf 359', ly: 7.86, x: 6.8, y: 3.9, worlds: [['Wolf 359 b', 'ice']] },
  eri: { name: 'Epsilon Eridani', ly: 10.5, x: -7.4, y: -7.4, worlds: [['Epsilon Eridani b', 'rare'], ['Eridani asteroid belt', 'metal']] },
  tauceti: { name: 'Tau Ceti', ly: 11.9, x: 9.5, y: -7.2, worlds: [['Tau Ceti e', 'ice'], ['Tau Ceti f', 'ice']] },
  trappist: { name: 'TRAPPIST-1', ly: 40.7, x: -14, y: 13, worlds: [['TRAPPIST-1d', 'ice'], ['TRAPPIST-1e', 'ice'], ['TRAPPIST-1f', 'ice'], ['TRAPPIST-1g', 'ice']] },
};
const PROBE_DAYS = 30, SHIP_DAYS = 8; // per light-year, compressed for play
const gated = (G, i, st) => EG(G).gates.some(g => g.o === i && g.star === st && g.done <= G.S.t);
const hasCylinder = (G, i) => (G.S.cos?.stations || []).some(s => s.o === i && s.k === 'oneill' && s.open);
export const surveyed = (G, i, st) => !!EG(G).surv[i]?.[st];
export const voyageDays = (G, i, st, kind) => kind === 'probe' ? Math.round(STARS[st].ly * PROBE_DAYS) : gated(G, i, st) && EG(G).gates.some(g => g.o === i && g.done <= G.S.t && g.star !== st) ? 2 : Math.round(STARS[st].ly * SHIP_DAYS);
export const lightDelay = st => Math.round(STARS[st].ly * 6); // days for an order to arrive, compressed like the voyages
export function probeProblem(G, i, st) { if (!STARS[st]) return 'No such star'; if (!G.hasT(i, 'probes')) return 'Needs Interstellar Probes research'; if (!portOf(G, i)) return 'Needs a spaceport'; if (surveyed(G, i, st)) return 'Already surveyed'; if (EG(G).probes.some(p => p.o === i && p.star === st)) return 'A probe is on its way'; if (G.S.nations[i].money < 20) return 'Needs $20B'; return null; }
export function launchProbe(G, i, st) { const why = probeProblem(G, i, st); if (why) return { ok: false, msg: why }; G.S.nations[i].money -= 20; const d = voyageDays(G, i, st, 'probe'); EG(G).probes.push({ id: EG(G).next++, o: i, star: st, t0: G.S.t, eta: G.S.t + d * DAY }); return { ok: true, msg: `A light-sail probe is on its way to ${STARS[st].name}: ${d} days.` }; }
export const SHIP_COST = { money: 150, mat: 1500 };
export function colonyProblem(G, i, st, w) {
  const S0 = STARS[st]; if (!S0) return 'No such star'; if (!G.hasT(i, 'nearlight')) return 'Needs the Near-Light Drive'; if (!surveyed(G, i, st)) return 'Survey it with a probe first'; if (!hasCylinder(G, i)) return "Colony ships are built at an O'Neill cylinder";
  if (!S0.worlds[w]) return 'No such world'; const E = EG(G); if (E.worlds.some(x => x.star === st && x.w === w && x.o !== -1)) return 'Already settled'; if (E.ships.some(x => x.o === i && x.star === st && x.w === w)) return 'A ship is on its way';
  if (G.S.nations[i].money < SHIP_COST.money) return `Needs $${SHIP_COST.money}B`; if (fres(G, i).mat < SHIP_COST.mat) return `Needs ${SHIP_COST.mat} materials`; return null;
}
export function sendColony(G, i, st, w) { const why = colonyProblem(G, i, st, w); if (why) return { ok: false, msg: why }; G.S.nations[i].money -= SHIP_COST.money; fres(G, i).mat -= SHIP_COST.mat; const d = voyageDays(G, i, st, 'ship'); EG(G).ships.push({ id: EG(G).next++, o: i, star: st, w, t0: G.S.t, eta: G.S.t + d * DAY }); return { ok: true, msg: `A colony ship leaves for ${STARS[st].worlds[w][0]}: ${d} days.` }; }
export const FOCUS = { grow: 'Grow', industry: 'Industry', science: 'Science', defend: 'Defend' };
export function setFocus(G, i, id, f) { const x = EG(G).worlds.find(y => y.id === id && y.o === i); if (!x || !FOCUS[f]) return { ok: false, msg: 'No such colony' }; const d = gated(G, i, x.star) ? 0 : lightDelay(x.star); x.next = { f, at: G.S.t + d * DAY }; return { ok: true, msg: d ? `Order sent at light speed: it reaches ${x.name} in ${d} days.` : `Through the gate: ${x.name} has its orders.` }; }
export function gateProblem(G, i, st) { if (!G.hasT(i, 'gate')) return 'Needs Jump Gates research'; if (!EG(G).worlds.some(x => x.o === i && x.star === st)) return 'Needs a colony there'; if (EG(G).gates.some(g => g.o === i && g.star === st)) return 'Already gated'; if (G.S.nations[i].money < 200) return 'Needs $200B'; return null; }
export function buildGate(G, i, st) { const why = gateProblem(G, i, st); if (why) return { ok: false, msg: why }; G.S.nations[i].money -= 200; EG(G).gates.push({ o: i, star: st, done: G.S.t + 60 * DAY }); return { ok: true, msg: `A jump gate is being built at ${STARS[st].name}: 60 days.` }; }
export function reuniteProblem(G, i, id) { const x = EG(G).worlds.find(y => y.id === id); if (!x || x.o !== -1 || x.was !== i) return 'Not a branch of ours'; if (!gated(G, i, x.star)) return 'Needs a jump gate there'; if (G.S.nations[i].money < 50) return 'Needs $50B'; return null; }
export function reunite(G, i, id) { const why = reuniteProblem(G, i, id); if (why) return { ok: false, msg: why }; G.S.nations[i].money -= 50; const x = EG(G).worlds.find(y => y.id === id); if (G.rnd() < 0.55) { Object.assign(x, { o: i, name: x.name.replace(/^Free /, ''), drift: 20, bships: 0 }); SW.transferWorld(G, SW.worldKey(x), -1, i); if (!G.S.cos.sites.some(s => s.b === SW.worldKey(x) && s.o === i)) SW.landColony(G, SW.worldKey(x), i, 3); return { ok: true, msg: `${x.name} rejoins us.` }; } return { ok: true, msg: `${x.name} refuses. They have their own ways now.` }; }
// universes: generated, each with its own physics
export const PHYSICS = [
  { k: 'grav', name: 'Stronger gravity', desc: 'Dense worlds with thick air: they hold many people but ships climb out slowly.', pay: 1.2, sci: 0.9 },
  { k: 'stars', name: 'Long-lived stars', desc: 'Calm red suns that burn for trillions of years.', pay: 1.4, sci: 1 },
  { k: 'dark', name: 'Bright dark matter', desc: 'Dark matter that interacts: strange new chemistry for science.', pay: 0.9, sci: 1.8 },
  { k: 'thin', name: 'Thin matter', desc: 'Few heavy elements; little to mine but rich in new physics.', pay: 0.7, sci: 2.2 },
  { k: 'fast', name: 'Faster light', desc: 'Light is ten times faster here: colonies stay in touch.', pay: 1.2, sci: 1.3 },
];
const SYL = ['ka', 'ren', 'vos', 'tal', 'mir', 'ost', 'zen', 'ula', 'dra', 'ix', 'ae', 'lun', 'sor', 'phe', 'qua', 'nim'];
const nameGen = r => { const n = 2 + Math.floor(r() * 2); let s = ''; for (let k = 0; k < n; k++) s += SYL[Math.floor(r() * SYL.length)]; return s[0].toUpperCase() + s.slice(1); };
export const ARK = { money: 400, mat: 4000, days: 90 };
export function arkProblem(G, i) { if (!G.hasT(i, 'brane')) return 'Needs Brane Drive research'; if (!hasCylinder(G, i)) return "Arks are built at an O'Neill cylinder"; if (EG(G).unis.some(u => u.o === i && u.eta > G.S.t)) return 'An ark is already crossing'; if (G.S.nations[i].money < ARK.money) return `Needs $${ARK.money}B`; if (fres(G, i).mat < ARK.mat) return `Needs ${ARK.mat} materials`; return null; }
export function launchArk(G, i) {
  const why = arkProblem(G, i); if (why) return { ok: false, msg: why }; G.S.nations[i].money -= ARK.money; fres(G, i).mat -= ARK.mat; const E = EG(G); const r = G.rnd;
  const ph = PHYSICS[Math.floor(r() * PHYSICS.length)]; const nw = 4 + Math.floor(r() * 4); const u = { id: E.next++, o: i, name: `${nameGen(r)} universe`, ph: ph.k, t0: G.S.t, eta: G.S.t + ARK.days * DAY, worlds: Array.from({ length: nw }, () => ({ name: nameGen(r), pop: 0, settled: false })), seed: Math.floor(r() * 1e9) };
  E.unis.push(u); addNews(G.S, { kind: 'econ', a: i, head: `${nm(G, i)} launches an ark into another universe`, text: 'Physicists cannot agree whether it will ever be heard from again.' });
  return { ok: true, msg: `The ark crosses the brane: ${ARK.days} days to the ${u.name}.` };
}
export const physicsOf = u => PHYSICS.find(p => p.k === u.ph);

// ================= daily, weekly, the computer players =================
export function dailyEnd(G) {
  const { S } = G; const E = EG(G);
  for (const p of [...E.probes]) if (p.eta <= S.t) { (E.surv[p.o] ||= {})[p.star] = S.t; E.probes.splice(E.probes.indexOf(p), 1); addNews(S, { kind: 'econ', a: p.o, head: `${nm(G, p.o)}'s probe reaches ${STARS[p.star].name}`, text: `First close look at ${STARS[p.star].worlds.map(w => w[0]).join(', ')}.` }); }
  for (const sh of [...E.ships]) if (sh.eta <= S.t) { E.ships.splice(E.ships.indexOf(sh), 1); const taken = E.worlds.find(x => x.star === sh.star && x.w === sh.w && x.o !== -1); const [name, r] = STARS[sh.star].worlds[sh.w];
    if (taken) { if (sh.o === S.player) addLog(S, 'diplo', `Our colony ship found ${name} already settled; it holds in orbit.`); continue; }
    const old = E.worlds.find(x => x.star === sh.star && x.w === sh.w); if (old) E.worlds.splice(E.worlds.indexOf(old), 1);
    const nw = { id: E.next++, o: sh.o, star: sh.star, w: sh.w, name, r, pop: 10, since: S.t, drift: 0, f: 'grow', next: null }; E.worlds.push(nw);
    const key = SW.worldKey(nw); SW.ensureWorldMap(G, key, { name, type: SW.typeFor(r, nw.id * 7919 + sh.w), seed: hashSeed(key + name), star: sh.star, w: sh.w }); SW.landColony(G, key, sh.o, 2);
    addNews(S, { kind: 'econ', a: sh.o, head: `${nm(G, sh.o)} founds the first colony at ${STARS[sh.star].name}`, text: `${name}: ten thousand settlers, ${STARS[sh.star].ly} light-years from home.` }); }
  for (const x of E.worlds) { if (x.o < 0) continue; const n = S.nations[x.o]; if (!n?.alive) { x.o = -1; continue; }
    if (x.next && x.next.at <= S.t) { x.f = x.next.f; x.next = null; }
    x.pop = Math.min(2000, x.pop * (1 + (x.f === 'grow' ? 0.012 : 0.005)) + 0.1); const k = x.blockaded ? 0 : x.pop / 100 * (x.f === 'defend' ? 0.5 : 1); n.money += k * (x.f === 'industry' ? 0.25 : 0.08); n.rp += k * (x.f === 'science' ? 3 : 1);
    // drift: far colonies with no gate grow apart; past 100 they break away
    if (gated(G, x.o, x.star)) x.drift = Math.max(0, x.drift - 1); else if (S.t - x.since > 60 * DAY) x.drift += STARS[x.star].ly / 40 * (G.hasT(x.o, 'warp') ? 0.6 : 1);
    if (x.drift >= 100) { x.was = x.o; SW.transferWorld(G, SW.worldKey(x), x.o, -1); x.o = -1; x.name = 'Free ' + x.name; addNews(S, { kind: 'politics', a: x.was, head: `${x.name} declares independence from ${nm(G, x.was)}`, text: `After years of messages crawling across ${STARS[x.star].ly} light-years, the colonists govern themselves.` }); if (x.was === S.player) addLog(S, 'politics', `${x.name} has broken away. A jump gate there would let us try to win them back.`); } }
  for (const u of E.unis) { if (u.eta > S.t) continue; const n = S.nations[u.o]; if (!n?.alive) continue; const ph = physicsOf(u);
    const settle = k => { const w = u.worlds[k]; const key = `u${u.id}_${k}`; SW.ensureWorldMap(G, key, { name: w.name, type: ['ocean', 'super', 'eyeball', 'ice', 'desert'][(u.seed + k) % 5], seed: u.seed + k * 101, uni: u.id, w: k }); SW.landColony(G, key, u.o, 2); };
    if (!u.arrived) { u.arrived = true; u.worlds[0].settled = true; u.worlds[0].pop = 20; settle(0); addNews(S, { kind: 'econ', a: u.o, head: `${nm(G, u.o)}'s ark arrives in the ${u.name}`, text: `${ph.name}: ${ph.desc}` }); }
    if (S.t - u.eta >= 20 * DAY && (S.t - u.eta) % (20 * DAY) < DAY) { const nx = u.worlds.findIndex(w => !w.settled); if (nx >= 0) { u.worlds[nx].settled = true; u.worlds[nx].pop = 5; settle(nx); } }
    for (const w of u.worlds) if (w.settled) { w.pop = Math.min(3000, w.pop * 1.01 + 0.2); n.money += w.pop / 100 * 0.1 * ph.pay; n.rp += w.pop / 100 * 1.5 * ph.sci; } }
}
export function weeklyEnd(G) { weeklySociety2(G); inspections(G); }
export function aiEnd(G, i) {
  const { S } = G; if (i === S.player) return; const n = S.nations[i]; const x = frOf(G, i); const E = EG(G); const lt = n.lead?.type;
  // after superintelligence
  if (x && G.hasT(i, 'asi')) { const dem = n.gov?.regime === 'democracy'; if (!dem && !x.aiGov) x.aiGov = 1; if (dem && !x.aiRights && G.rnd() < 0.2) x.aiRights = 1; }
  if (x && G.hasT(i, 'bci') && !x.augment && G.rnd() < 0.2) x.augment = 1;
  if (x && G.hasT(i, 'agi') && !x.week4 && n.gov?.regime === 'democracy' && x.disp - x.newJobs > 8 && G.rnd() < 0.2) x.week4 = 1;
  // arms control: laggards and doves join a pact that exists; hawks sometimes sabotage the leader
  if (E.pact.members.length && !inPact(G, i) && !pactProblem(G, i) && lt !== 'hawk' && aiLeader(G) !== i && G.rnd() < 0.1) { E.pact.members.push(i); if (x && x.compute > 1) x.compute = 1; }
  if (lt === 'hawk' && G.hasT(i, 'ai1') && n.money > 40 && G.rnd() < 0.02) { const L = aiLeader(G); if (L >= 0 && L !== i && !G.allied(i, L) && !sabotageProblem(G, i, L)) sabotage(G, i, L, 1); }
  // the long road
  if (G.hasT(i, 'probes') && n.money > 80) { const st = Object.keys(STARS).find(s => !probeProblem(G, i, s)); if (st && G.rnd() < 0.25) launchProbe(G, i, st); }
  if (G.hasT(i, 'nearlight') && n.money > 300) for (const st of Object.keys(STARS)) { const w = STARS[st].worlds.findIndex((_, k) => !colonyProblem(G, i, st, k)); if (w >= 0 && G.rnd() < 0.3) { sendColony(G, i, st, w); break; } }
  if (G.hasT(i, 'gate') && n.money > 400) { const w = E.worlds.find(y => y.o === i && !gateProblem(G, i, y.star)); if (w && G.rnd() < 0.3) buildGate(G, i, w.star); }
  if (G.hasT(i, 'brane') && n.money > 900 && G.rnd() < 0.05 && !arkProblem(G, i)) launchArk(G, i);
  // space law: space powers want property rights, others want peaceful use
  if (!lawProblem(G, i, 'claims') && (S.cos?.sites || []).filter(s => s.o === i).length > 6 && G.rnd() < 0.01) proposeLaw(G, i, 'claims');
  else if (!lawProblem(G, i, 'strict') && lt === 'dove' && !G.hasT(i, 'launch1') && G.rnd() < 0.004) proposeLaw(G, i, 'strict');
}
export function endSummary(G, i) { const E = EG(G); return { law: REGIMES[E.law.regime].name, ai_pause: E.pact.members.length ? { members: E.pact.members.length, we_are_in: inPact(G, i) } : undefined, surveyed: Object.keys(E.surv[i] || {}), star_colonies: E.worlds.filter(x => x.o === i).length, universes: E.unis.filter(u => u.o === i).length }; }
