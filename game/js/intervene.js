// Ways to break a country without annexing it (no DOM; runs in Node). ROADMAP_STATECRAFT.md Phase 23, DESIGN.md "Interventions".
// - Regime change by invasion: hold the enemy's capital, dissolve its government, run an occupation authority, hold
//   elections for a friendly government, then leave or stay. The country stays independent on the map as a client.
// - Occupation and its aftermath: purging the old regime's officials and soldiers (it feeds the insurgency), an
//   insurgency fed by foreign fighters and sectarian splits, reconstruction contracts, casualties at home, years.
// - Precision campaigns without occupation: strike the leadership, nuclear and chemical sites, the air force or the
//   navy; impose a no-fly zone. The state is left standing, and angry.
// - Strangling a state: cut it off from the banks (SWIFT-style) and seize its central bank reserves until the regime
//   collapses or digs in.
// - Proxy and covert war: arm rebels, fund the opposition, back a coup, back separatists. Proxies may turn on you.
// - Failed states: long collapse breeds refugees, terrorism (terror.js) and warlords, and the world remembers who broke them.
import { addLog, addNews } from './state.js';
import { UNITS } from './data.js';

const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
// approval changes that last: publicApproval (government.js) adds g.amod, which fades about 10% a week
const bumpApproval = (g, d) => { if (!g) return; g.approval = clamp(g.approval + d); g.amod = Math.max(-40, Math.min(40, (g.amod || 0) + d)); };
const DAY = 24, WEEK = 24 * 7;
const X = G => (G.S.interv ||= { occ: {}, nfz: {}, swift: [], frozen: {}, proxies: [], failed: {}, broke: {}, next: 1 });
export const intervState = X;

// the capital the country started with (it may have moved)
export const homeCapital = (G, t) => { const W = G.W; const c = W.coreProvs[t]; return c.find(p => W.provinces[p].cap) ?? G.S.nations[t].cap; };
const unitsIn = (G, o, t, f = () => true) => G.S.armies.reduce((s, a) => s + (a.o === o && G.S.prov.o[a.loc] === t ? a.u.filter(f).length : 0), 0);
const unitsOf = (G, o, cls) => G.S.armies.reduce((s, a) => s + (a.o === o ? a.u.filter(u => UNITS[u.t].cls === cls).length : 0), 0);
const breaker = (G, t, a) => { X(G).broke[t] = a; };

// ---- regime change ----
export function rcProblem(G, a, t) {
  const { S, W } = G; if (a === t || !S.nations[t]?.alive) return 'Choose a country'; if (!G.atWar(a, t)) return 'Only in a war you are fighting';
  if (X(G).occ[t]) return 'Already under occupation';
  const cap = homeCapital(G, t); const o = S.prov.o[cap]; if (o !== a && !G.allied(o, a)) return `Take ${W.provinces[cap].city || W.provinces[cap].n || 'their capital'} first`;
  const core = W.coreProvs[t]; const held = core.filter(p => S.prov.o[p] === t).length / Math.max(1, core.length); if (held > 0.6) return 'Their army still holds most of the country';
  return null;
}
export function regimeChange(G, a, t, opts = {}) {
  const why = rcProblem(G, a, t); if (why) return { ok: false, msg: why }; const { S, W } = G; const n = S.nations[t];
  // end the war; give the country back to itself under an occupation authority
  for (const [x, y] of S.wars.filter(w => w.includes(t))) { const other = x === t ? y : x; if (other === a || G.allied(other, a)) G.makePeace(t, other); }
  for (const p of W.coreProvs[t]) if (S.prov.o[p] === a || G.allied(S.prov.o[p], a)) { S.prov.o[p] = t; S.prov.occ[p] = 0; S.prov.occBy[p] = -1; }
  if (S.prov.o[n.cap] !== t) n.cap = homeCapital(G, t);
  // the old army is dissolved
  let men = 0; for (const ar of S.armies) if (ar.o === t) { men += ar.u.length; ar.u = []; } S.armies = S.armies.filter(ar => ar.u.length);
  if (!S.treaties.some(x => x.type === 'access' && ((x.a === a && x.b === t) || (x.a === t && x.b === a)))) S.treaties.push({ a: t, b: a, type: 'access', t: S.t });
  (S.peace ||= { puppets: {}, repar: [], dmz: {} }).puppets[t] = a; // a client state: it follows its patron and pays tribute
  if (n.lead) { n.lead.type = 'dove'; n.lead.since = S.t; n.lead.elect = null; }
  if (n.gov) { n.gov.regime = 'junta'; for (const k of Object.keys(n.gov.blocs)) n.gov.blocs[k] = 40; n.gov.approval = 30; }
  n.stab = 28; n.ww = 0; G.addOp(t, a, 40);
  for (let j = 0; j < W.N; j++) if (j !== a && j !== t) G.addOp(j, a, S.nations[j].gov?.regime === 'democracy' ? -3 : -6);
  const purge = !!opts.purge;
  X(G).occ[t] = { by: a, phase: 'authority', since: S.t, purge, insurg: purge ? 30 : 12 + men * 0.5, recon: 0, deaths: 0, left: false };
  breaker(G, t, a);
  addNews(S, { kind: 'war', a, b: t, head: `${nm(G, a)} topples the government of ${nm(G, t)}`, text: `The regime is dissolved and an occupation authority takes over.${purge ? ' Officials and officers of the old regime are banned from public life.' : ''}` });
  if (a === S.player) addLog(S, 'war', `Regime change in ${nm(G, t)}: you run an occupation authority there. Keep troops in the country, fund reconstruction, then hold elections (Interventions tab).`);
  return { ok: true, msg: `The government of ${nm(G, t)} is dissolved. An occupation authority takes over: ${purge ? 'the purge of the old regime throws thousands of officers out of work' : 'the old civil service keeps working'}.` };
}
export function setPurge(G, a, t) { const o = X(G).occ[t]; if (!o || o.by !== a) return { ok: false, msg: 'Not yours' }; if (o.purge) return { ok: false, msg: 'Already purged' }; o.purge = true; o.insurg = clamp(o.insurg + 18); return { ok: true, msg: 'The old regime\'s officials and officers are banned from public life. Many of them have guns and nothing to lose.' }; }
export function reconProblem(G, a, t) { const o = X(G).occ[t]; if (!o || o.by !== a) return 'Not yours'; const cost = reconCost(G, t); if (G.S.nations[a].money < cost) return `Needs $${cost.toFixed(1)}B`; return null; }
export const reconCost = (G, t) => Math.max(1, (G._inc?.[t] || 0.5) * 30);
export function reconstruct(G, a, t) {
  const why = reconProblem(G, a, t); if (why) return { ok: false, msg: why }; const { S, W } = G; const o = X(G).occ[t]; const cost = reconCost(G, t);
  S.nations[a].money -= cost; o.recon += cost; o.insurg = clamp(o.insurg - 6 * (o.purge ? 0.7 : 1)); S.nations[t].stab = Math.min(100, S.nations[t].stab + 5);
  const g = S.nations[a].gov; if (g) g.blocs.business = clamp(g.blocs.business + 3); // contracts to your companies
  for (const p of W.coreProvs[t]) if (S.prov.o[p] === t) S.prov.gdp[p] *= 1.01;
  return { ok: true, msg: `Reconstruction contracts worth $${cost.toFixed(1)}B: power, water and jobs. The insurgency loses recruits; your contractors are pleased.` };
}
export function electProblem(G, a, t) { const o = X(G).occ[t]; if (!o || o.by !== a) return 'Not yours'; if (o.phase !== 'authority') return 'Elections already held'; if (G.S.t - o.since < DAY * 60) return 'Too soon: at least 60 days of occupation first'; return null; }
export function holdElections(G, a, t) {
  const why = electProblem(G, a, t); if (why) return { ok: false, msg: why }; const { S } = G; const o = X(G).occ[t]; const n = S.nations[t];
  const fair = o.insurg < 40; o.phase = 'client'; o.elected = S.t;
  if (n.gov) { n.gov.regime = 'democracy'; for (const k of Object.keys(n.gov.blocs)) n.gov.blocs[k] = 50; n.gov.approval = fair ? 55 : 40; }
  if (n.lead) { n.lead.type = G.rnd() < 0.7 ? 'dove' : 'opportunist'; n.lead.since = S.t; n.lead.elect = S.t + DAY * 1461; }
  G.addOp(t, a, fair ? 25 : 5); n.stab = Math.min(100, n.stab + (fair ? 10 : 2)); o.insurg = clamp(o.insurg + (fair ? -8 : 6));
  addNews(S, { kind: 'politics', a: t, head: `${nm(G, t)} votes`, text: fair ? `A new government friendly to ${nm(G, a)} wins elections observers call broadly free.` : `Elections held under fire; turnout is low and the insurgents call the result a puppet show.` });
  return { ok: true, msg: fair ? 'A friendly government is elected. It still needs your troops for a while.' : 'Elections held, but the insurgency is strong: the new government looks like your puppet.' };
}
export function leave(G, a, t) {
  const o = X(G).occ[t]; if (!o || o.by !== a) return { ok: false, msg: 'Not yours' }; const { S } = G;
  for (const ar of S.armies) if (ar.o === a && S.prov.o[ar.loc] === t) { ar.path = []; ar.loc = S.nations[a].cap; }
  S.treaties = S.treaties.filter(x => !(x.type === 'access' && ((x.a === a && x.b === t) || (x.a === t && x.b === a))));
  o.left = S.t || true; delete o.talks; o.weeklyCost=0; o.phase = o.phase === 'authority' ? 'abandoned' : o.phase;
  const msg = o.insurg > 45 ? `You leave ${nm(G, t)} with the insurgency strong. The government may not survive.` : `Your troops come home. ${nm(G, t)} stands on its own.`;
  addNews(S, { kind: 'politics', a, b: t, head: `${nm(G, a)} withdraws from ${nm(G, t)}`, text: msg }); return { ok: true, msg };
}
function weeklyOcc(G) {
  const { S, W } = G; const K = X(G);
  for (const [k, o] of Object.entries(K.occ)) {
    const t = +k; const a = o.by; const n = S.nations[t]; if (!n.alive || !S.nations[a].alive) { delete K.occ[k]; continue; }
    const core = W.coreProvs[t].length || 1; const troops = o.left ? 0 : unitsIn(G, a, t, u => UNITS[u.t].cls !== 'air' && UNITS[u.t].cls !== 'naval');
    occupationCosts(G,t,o,troops);
    const foreign = (G.neighbors?.(t) || []).filter(j => j !== a && G.op(j, a) < -30).length; const tol = S.soc?.nat[t]?.val.tol ?? 50;
    const d = 0.6 + (o.purge ? 1.4 : 0) + foreign * 0.35 + Math.max(0, 50 - tol) / 50 * 0.8 - Math.min(2.5, troops / core * 1.2) - (o.phase === 'client' ? 0.6 : 0) - Math.min(1, (S.t - o.since) / (DAY * 1500));
    o.insurg = clamp(o.insurg + d + (G.rnd() - 0.5));
    // attacks on the occupier: casualties at home
    if (troops && o.insurg > 5) { let hit = 0; for (const ar of S.armies) if (ar.o === a && S.prov.o[ar.loc] === t) for (const u of ar.u) if (G.rnd() < o.insurg / 400) { u.hp -= 8 + G.rnd() * 12; hit++; } const dead = Math.round(hit * (8 + G.rnd() * 15)); o.deaths += dead; const na = S.nations[a]; na.ww = Math.min(100, (na.ww || 0) + o.insurg / 120); for (const ar of S.armies) ar.u = ar.u.filter(u => u.hp > 0); S.armies = S.armies.filter(ar => ar.u.length);
      if (dead && a === S.player && G.rnd() < 0.3) addLog(S, 'war', `Insurgents in ${nm(G, t)}: ${dead} of our soldiers killed this week (${o.deaths} since the occupation began).`); }
    n.stab = clamp(n.stab - o.insurg / 60 + (troops ? 0.3 : 0), 0, 100);
    if (o.insurg > 70 && G.rnd() < 0.05) addNews(S, { kind: 'war', a: t, head: `Sectarian killings in ${nm(G, t)}`, text: 'Militias settle scores; the occupation authority cannot stop it.' });
    // after the troops leave: a weak government may fall
    if (o.left && o.insurg > 50 && G.rnd() < 0.04) { G.revolution(t); delete S.peace?.puppets?.[t]; G.addOp(t, a, -50); addNews(S, { kind: 'politics', a: t, b: a, head: `The government ${nm(G, a)} left behind in ${nm(G, t)} falls`, text: 'Insurgents take the capital.' }); delete K.occ[k]; continue; }
    if (o.insurg < 3 && S.t - o.since > DAY * 200) { addNews(S, { kind: 'politics', a: t, head: `${nm(G, t)} is calm`, text: `The insurgency is over. ${nm(G, t)} remains close to ${nm(G, a)}.` }); delete K.occ[k]; }
  }
}

// ---- precision campaigns without occupation ----
export const STRIKES = {
  leaders: { name: 'Leadership', desc: 'Kill or scatter the leadership. The state may fall into chaos.', cost: 3 },
  wmd: { name: 'Nuclear and chemical sites', desc: 'Destroy warheads, enrichment and stockpiles.', cost: 4 },
  air: { name: 'Air force', desc: 'Destroy aircraft on the ground.', cost: 2 },
  navy: { name: 'Navy', desc: 'Sink warships in port.', cost: 2 },
};
export function strikeProblem(G, a, t, k) {
  const { S } = G; const n = S.nations[a]; if (a === t || !S.nations[t]?.alive) return 'Choose a country'; if (!STRIKES[k]) return 'Choose a target';
  if (!(G.hasT(a, 'jet1') || G.hasT(a, 'drone1') || unitsOf(G, a, 'air') >= 2)) return 'Needs an air force (jets or drones)';
  const c = STRIKES[k].cost * Math.max(1, (G._inc?.[a] || 1) * 0.5); if (n.money < c) return `Needs $${c.toFixed(1)}B`; if ((X(G).cool?.[a + ':' + t] || 0) > S.t) return 'Your forces are still re-arming (14 days)'; return null;
}
export function precisionStrike(G, a, t, k) {
  const why = strikeProblem(G, a, t, k); if (why) return { ok: false, msg: why }; const { S, W } = G; const K = X(G); const tn = S.nations[t];
  S.nations[a].money -= STRIKES[k].cost * Math.max(1, (G._inc?.[a] || 1) * 0.5); (K.cool ||= {})[a + ':' + t] = S.t + DAY * 14;
  const ad = S.armies.reduce((s, ar) => s + (ar.o === t ? ar.u.filter(u => u.t === 'airdef').length : 0), 0); const tech = (G.hasT(a, 'jet2') ? 0.1 : 0) + (G.hasT(a, 'stealth1') ? 0.15 : 0); const p = clamp(0.65 + tech - ad * 0.02, 0.15, 0.95);
  const hit = G.rnd() < p; let msg = '';
  if (k === 'leaders') { if (hit) { G.revolution(t); tn.stab = Math.max(0, tn.stab - 15); msg = `The leadership of ${nm(G, t)} is dead or in hiding. A new and unpredictable government takes over.`; } else msg = 'The leaders survived. They will not forget.'; }
  if (k === 'wmd') { if (hit) { tn.warheads = Math.floor(tn.warheads * 0.4); tn.nukeProd = false; tn.uranium = 0; if (tn.prog) tn.prog = null; msg = `Nuclear and chemical sites in ${nm(G, t)} are destroyed. Their programme is set back years.`; } else msg = 'Most of the sites were buried too deep.'; }
  if (k === 'air' || k === 'navy') { const cls = k === 'air' ? 'air' : 'naval'; let lost = 0; for (const ar of S.armies) if (ar.o === t) ar.u = ar.u.filter(u => { if (UNITS[u.t].cls === cls && G.rnd() < (hit ? 0.6 : 0.2)) { lost++; return false; } return true; }); S.armies = S.armies.filter(ar => ar.u.length); msg = `${lost} ${cls === 'air' ? 'squadrons' : 'naval groups'} of ${nm(G, t)} destroyed.`; }
  G.addOp(t, a, -45); if (!G.atWar(a, t)) for (let j = 0; j < W.N; j++) if (j !== a && j !== t) G.addOp(j, a, S.nations[j].gov?.regime === 'democracy' ? -4 : -7);
  if (tn.lead && G.rnd() < 0.4) tn.lead.type = 'hawk'; breaker(G, t, a); X(G).griev = X(G).griev || {}; X(G).griev[a] = (X(G).griev[a] || 0) + 6;
  addNews(S, { kind: 'war', a, b: t, head: `${nm(G, a)} strikes ${nm(G, t)}'s ${STRIKES[k].name.toLowerCase()}`, text: msg });
  return { ok: true, msg: (hit ? '' : 'Partial success. ') + msg };
}
export function nfzProblem(G, a, t) { if (a === t || !G.S.nations[t]?.alive) return 'Choose a country'; if (unitsOf(G, a, 'air') < 3) return 'Needs at least 3 air units'; return null; }
export function toggleNfz(G, a, t) {
  const K = X(G); if (K.nfz[t]?.by === a) { delete K.nfz[t]; return { ok: true, msg: `No-fly zone over ${nm(G, t)} lifted.` }; }
  const why = nfzProblem(G, a, t); if (why) return { ok: false, msg: why }; K.nfz[t] = { by: a, since: G.S.t }; G.addOp(t, a, -30); breaker(G, t, a);
  addNews(G.S, { kind: 'war', a, b: t, head: `${nm(G, a)} imposes a no-fly zone over ${nm(G, t)}`, text: 'Any aircraft that takes off will be shot down.' });
  return { ok: true, msg: `No-fly zone over ${nm(G, t)}: their aircraft are grounded or shot down. It costs you about a day of income a week.` };
}

// ---- strangling a state ----
export function swiftProblem(G, a, t) { const { S } = G; if (a === t || !S.nations[t]?.alive) return 'Choose a country'; if (X(G).swift.some(s => s[0] === a && s[1] === t)) return 'Already cut off'; if ((G._inc?.[a] || 0) < 1) return 'Only a major financial power can do this'; return null; }
export function cutBanks(G, a, t) {
  const why = swiftProblem(G, a, t); if (why) return { ok: false, msg: why }; const { S, W } = G; X(G).swift.push([a, t, S.t]); G.addOp(t, a, -35); breaker(G, t, a);
  for (const x of [...S.treaties]) if (x.type === 'trade' && (x.a === t || x.b === t)) { const o = x.a === t ? x.b : x.a; if (o === a || G.allied(o, a)) G.cancelTreaty(o, t, 'trade'); }
  for (let j = 0; j < W.N; j++) if (j !== a && j !== t && !G.allied(j, a) && S.nations[j].gov?.regime !== 'democracy') G.addOp(j, a, -2); // everyone else wonders if they are next
  addNews(S, { kind: 'diplo', a, b: t, head: `${nm(G, t)} cut off from the world's banks`, text: `${nm(G, a)} and its allies bar ${nm(G, t)}'s banks from international payments.` });
  return { ok: true, msg: `${nm(G, t)}'s banks are cut off: trade with you and your allies ends and its income falls. Non-aligned countries take note.` };
}
export function restoreBanks(G, a, t) { const K = X(G); const n0 = K.swift.length; K.swift = K.swift.filter(s => !(s[0] === a && s[1] === t)); return K.swift.length < n0 ? { ok: true, msg: `${nm(G, t)} reconnected to international payments.` } : { ok: false, msg: 'Not cut off' }; }
export function seizeProblem(G, a, t) { const { S } = G; if (a === t || !S.nations[t]?.alive) return 'Choose a country'; if (X(G).frozen[t]) return 'Already seized'; if (S.nations[t].money <= 0.5) return 'They have no reserves left abroad'; return null; }
export function seizeReserves(G, a, t) {
  const why = seizeProblem(G, a, t); if (why) return { ok: false, msg: why }; const { S, W } = G; const n = S.nations[t]; const amt = n.money * 0.35;
  n.money -= amt; S.nations[a].money += amt * 0.5; X(G).frozen[t] = { by: a, amt, t: S.t }; n.stab = Math.max(0, n.stab - 6); G.addOp(t, a, -45); breaker(G, t, a);
  for (let j = 0; j < W.N; j++) if (j !== a && j !== t && !G.allied(j, a)) G.addOp(j, a, -4);
  addNews(S, { kind: 'diplo', a, b: t, head: `${nm(G, a)} seizes ${nm(G, t)}'s central bank reserves`, text: `$${amt.toFixed(1)}B frozen; half to be spent on reparations.` });
  return { ok: true, msg: `$${amt.toFixed(1)}B of ${nm(G, t)}'s reserves seized; you can draw on half. Central banks everywhere start moving money out of your reach.` };
}
export function strangleLoss(G, i) { const K = G.S.interv; if (!K) return 0; let x = 0; for (const [a, t] of K.swift) if (t === i) x += 0.12 + 0.03 * G.S.treaties.filter(y => y.type === 'alliance' && (y.a === a || y.b === a)).length / 4; return Math.min(0.35, x); }
function weeklyStrangle(G) {
  const { S } = G; const K = X(G);
  for (const t of new Set(K.swift.map(s => s[1]))) {
    const n = S.nations[t]; if (!n.alive) continue; const g = n.gov; const reg = g?.regime;
    if (n.stab < 20 && reg !== 'democracy' && G.rnd() < 0.05) { G.revolution(t); addNews(S, { kind: 'politics', a: t, head: `${nm(G, t)}'s regime collapses under sanctions`, text: 'Months of isolation emptied the shops and the treasury.' }); K.swift = K.swift.filter(s => s[1] !== t); continue; }
    if (g && reg !== 'democracy') { g.legit = Math.min(100, g.legit + 0.3); const v = S.soc?.nat[t]?.val; if (v) v.natl = clamp(v.natl + 0.2); } // digging in: a siege mentality
  }
  for (const [k, z] of Object.entries(K.nfz)) { const t = +k; const a = z.by; if (!S.nations[t].alive || !S.nations[a].alive) { delete K.nfz[k]; continue; } S.nations[a].money -= (G._inc?.[a] || 0) * 1; for (const ar of S.armies) if (ar.o === t) for (const u of ar.u) if (UNITS[u.t].cls === 'air') u.hp -= 25; for (const ar of S.armies) ar.u = ar.u.filter(u => u.hp > 0); S.armies = S.armies.filter(ar => ar.u.length); S.nations[t].stab = Math.max(0, S.nations[t].stab - 0.5); }
}

// ---- proxy and covert war ----
export const PROXY = {
  rebels: { name: 'Arm and train rebels', cost: 2, desc: 'A civil war that bleeds them. Rebels have their own goals.' },
  opposition: { name: 'Fund the opposition', cost: 1, desc: 'Their government loses approval and its next election.' },
  coup: { name: 'Back a coup', cost: 3, desc: 'One throw of the dice: officers you have bought move against the government.' },
  separ: { name: 'Back separatists', cost: 1.5, desc: 'A region rises; the country may break apart.' },
};
export function proxyProblem(G, a, t, k) { const { S } = G; if (a === t || !S.nations[t]?.alive) return 'Choose a country'; if (!PROXY[k]) return 'Choose an operation'; if (S.nations[a].money < PROXY[k].cost) return `Needs $${PROXY[k].cost}B`; if (k !== 'coup' && X(G).proxies.some(p => p.by === a && p.t === t && p.k === k && !p.turned)) return 'Already running'; return null; }
export function backProxy(G, a, t, k) {
  const why = proxyProblem(G, a, t, k); if (why) return { ok: false, msg: why }; const { S } = G; const K = X(G); const tn = S.nations[t]; S.nations[a].money -= PROXY[k].cost; breaker(G, t, a);
  const exposed = G.rnd() < (k === 'coup' ? 0.4 : 0.15); if (exposed) { G.addOp(t, a, -40); addNews(S, { kind: 'intel', a, b: t, head: `${nm(G, a)} caught backing ${k === 'coup' ? 'a coup plot' : k === 'rebels' ? 'rebels' : k === 'separ' ? 'separatists' : 'the opposition'} in ${nm(G, t)}`, text: 'Documents and captured weapons point to its intelligence service.' }); }
  if (k === 'coup') {
    const g = tn.gov; const p = clamp(0.12 + (g ? (50 - g.blocs.military) / 100 + (50 - g.legit) / 150 : 0.1) + (tn.stab < 35 ? 0.15 : 0), 0.05, 0.75);
    if (G.rnd() < p) { G.coup(t); G.addOp(t, a, 50); return { ok: true, msg: `The coup in ${nm(G, t)} succeeded. The new junta owes you.${exposed ? ' Your role is known.' : ''}` }; }
    if (g) g.legit = Math.min(100, g.legit + 5); return { ok: true, msg: `The coup in ${nm(G, t)} failed; the plotters are arrested.${exposed ? ' Your role is known.' : ''}` };
  }
  K.proxies.push({ id: K.next++, by: a, t, k, str: 20, loyal: 0.5 + G.rnd() * 0.4, since: S.t, turned: false });
  if (k === 'separ') { const mv = S.soc?.nat[t]?.moves; if (mv) { const m = mv.find(x => x.k === 'separ'); if (m) m.str = clamp(m.str + 25); else mv.push({ id: 9000 + K.next, k: 'separ', str: 35 }); } }
  return { ok: true, msg: `${PROXY[k].name} in ${nm(G, t)}: under way.${exposed ? ' It has already been exposed.' : ''}` };
}
export function dropProxy(G, a, id) { const K = X(G); const p = K.proxies.find(x => x.id === id && x.by === a); if (!p) return { ok: false, msg: 'No such operation' }; K.proxies.splice(K.proxies.indexOf(p), 1); if (G.rnd() < 0.3) { p.turned = true; K.turned = (K.turned || 0) + 1; (K.griev ||= {})[a] = ((K.griev ||= {})[a] || 0) + 10; return { ok: true, msg: 'You cut them off. Some of them feel betrayed.' }; } return { ok: true, msg: 'Support ended.' }; }
function weeklyProxies(G) {
  const { S } = G; const K = X(G);
  for (const p of [...K.proxies]) {
    const t = S.nations[p.t]; const a = S.nations[p.by]; if (!t.alive || !a.alive) { K.proxies.splice(K.proxies.indexOf(p), 1); continue; }
    a.money -= PROXY[p.k].cost * 0.05; p.str = clamp(p.str + 1.2 - (t.gov?.agencies.domestic.comp ?? 0.5) * 1.2 + (t.stab < 30 ? 0.8 : 0));
    if (p.k === 'rebels') { t.stab = Math.max(0, t.stab - p.str / 40); if (p.str > 50 && G.rnd() < 0.02) G.protest?.(p.t, true); if (p.str > 80 && G.rnd() < 0.03) { G.revolution(p.t); G.addOp(p.t, p.by, 30); addNews(S, { kind: 'war', a: p.t, head: `Rebels take power in ${nm(G, p.t)}`, text: `Armed by ${nm(G, p.by)}, they march into the capital.` }); K.proxies.splice(K.proxies.indexOf(p), 1); continue; } }
    if (p.k === 'opposition' && t.gov) { bumpApproval(t.gov, -(p.str / 100)); if (t.gov.regime === 'democracy' || t.gov.regime === 'hybrid') t.meddle = { by: p.by, want: 'oust', until: S.t + WEEK * 2 }; }
    if (p.k === 'separ') { t.stab = Math.max(0, t.stab - p.str / 60); }
    // proxies have their own goals: some turn on their sponsor
    if (G.rnd() < 0.006 * (1 - p.loyal) * p.str / 30) { p.turned = true; K.proxies.splice(K.proxies.indexOf(p), 1); (K.griev ||= {})[p.by] = (K.griev[p.by] || 0) + 15; K.turned = (K.turned || 0) + 1;
      addNews(S, { kind: 'intel', a: p.by, b: p.t, head: `${nm(G, p.by)}'s proxies in ${nm(G, p.t)} turn on their sponsor`, text: 'Fighters it armed now call it the enemy.' });
      if (p.by === S.player) addLog(S, 'war', `The ${p.k === 'rebels' ? 'rebels' : 'group'} we backed in ${nm(G, p.t)} have turned against us. Expect attacks on our people.`); }
  }
}

// ---- failed states ----
function weeklyFailed(G) {
  const { S, W } = G; const K = X(G);
  for (let i = 0; i < W.N; i++) {
    const n = S.nations[i]; if (!n.alive) { delete K.failed[i]; continue; }
    n._lowStab = n.stab < 12 ? (n._lowStab || 0) + 1 : Math.max(0, (n._lowStab || 0) - 2);
    if (!K.failed[i] && n._lowStab >= 8) { K.failed[i] = { since: S.t, by: K.broke[i] ?? null }; addNews(S, { kind: 'politics', a: i, head: `${nm(G, i)} is a failed state`, text: `The government no longer controls most of the country. Warlords, smugglers and armed groups fill the gap.${K.broke[i] != null ? ` Many blame ${nm(G, K.broke[i])}.` : ''}` }); }
    const f = K.failed[i]; if (!f) continue;
    if (n.stab > 30) { delete K.failed[i]; addNews(S, { kind: 'politics', a: i, head: `${nm(G, i)} recovers`, text: 'The state is back in control of most of its territory.' }); continue; }
    // warlords and smugglers: crime.js raises corruption in failed states (corrAdj)
    if (f.by != null && S.nations[f.by].alive && G.rnd() < 0.25) for (const j of G.neighbors?.(i) || []) if (j !== f.by) G.addOp(j, f.by, -1); // the region remembers
  }
}
export const isFailed = (G, i) => !!G.S.interv?.failed?.[i];
export const grievanceAgainst = (G, a) => G.S.interv?.griev?.[a] || 0;

export function weeklyIntervene(G) { weeklyOcc(G); weeklyStrangle(G); weeklyProxies(G); weeklyFailed(G); const g = X(G).griev; if (g) for (const k in g) g[k] *= 0.97; }
export function interveneBrief(G) {
  const { S } = G; const P = S.player; const out = []; const K = S.interv; if (!K) return out;
  for (const [k, o] of Object.entries(K.occ)) if (o.by === P) out.push({ cat: 'world', conf: 'moderate', src: 'Occupation authority', text: `${nm(G, +k)}: insurgency ${Math.round(o.insurg)}/100, ${o.deaths} of our soldiers killed so far${o.phase === 'authority' && S.t - o.since >= DAY * 60 ? '. Elections can be held.' : '.'}` });
  for (const [a, t] of K.swift) if (t === P) { out.push({ cat: 'world', conf: 'high', src: 'Central bank', text: `${nm(G, a)} has cut us off from international payments: income −${Math.round(strangleLoss(G, P) * 100)}%.` }); break; }
  return out;
}

// A municipal agreement trades authority for civilian access. It requires
// reconstruction or an elected local partner, then a week of negotiations.
export function negotiateRelief(G,a,t){
  const o=X(G).occ[t];
  if(!o||o.by!==a||o.left||o.talks||o.compact)return {ok:false,msg:'No occupation available for talks.'};
  if(!o.recon&&o.phase!=='client')return {ok:false,msg:'Fund reconstruction or hold elections first.'};
  o.talks=G.S.t+WEEK;
  return {ok:true,msg:'Municipal relief talks opened. Review progress in seven days.'};
}
export function occupationCosts(G,t,o,troops){
  const {S,W}=G,by=o.by;
  if(o.left){
    o.weeklyCost=0;
    o.displaced=Math.floor((o.displaced||0)*.75);
    return;
  }
  const week=Math.floor(S.t/WEEK);
  if(o.accounted===week)return;
  o.accounted=week;
  if(o.talks&&S.t>=o.talks){
    delete o.talks;
    o.compact=o.insurg<65;
    if(o.compact){o.insurg=clamp(o.insurg-8);G.addOp(t,by,6);}
    if(by===S.player)addLog(S,'diplo',nm(G,t)+(o.compact?' signed a municipal relief agreement.':' suspended talks amid heavy fighting.'),{b:t});
  }
  const pop=W.coreProvs[t].reduce((sum,p)=>sum+S.prov.pop[p],0);
  const strain=o.insurg/100;
  const returns=o.compact ? .28 : .04;
  o.displaced=Math.round(Math.min(pop*.2,(o.displaced||0)*(1-returns)+pop*.003*strain*(o.compact ? .2 : 1)));
  o.weeklyCost=(.01+troops*.002+o.displaced/1e6*.06)*(o.compact ? .65 : 1);
  S.nations[by].money-=o.weeklyCost;
  o.spent=(o.spent||0)+o.weeklyCost;
  if(!o.compact&&o.insurg>=20)G.addOp(t,by,-1);
}
