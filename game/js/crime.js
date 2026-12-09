// Crime, drugs and cartels (no DOM; runs in Node). ROADMAP_STATECRAFT.md Phase 17, DESIGN.md "Crime and drugs".
// - Organised crime has a strength (0..100) in every nation, concentrated in its border, coastal and big-city
//   provinces. It brings violence (homicides), corruption (lost tax), and stability losses.
// - Drugs move along real-world corridors from producers (coca in the Andes, opium in Afghanistan and the Golden
//   Triangle, synthetics in Mexico, China's precursors, Dutch and Belgian labs) through transit states to consumer
//   markets. Each nation on the way seizes a share (police, border security, joint operations). Seizures raise prices,
//   so cartels lose less than the seizures suggest, and a squeezed corridor pushes trade onto the others.
// - Trafficking revenue feeds crime in producer and transit states. Consumers pay in overdose deaths (synthetics
//   kill most), crime and political pressure. Loose American gun laws arm the cartels to the south.
// - Responses: police, border security, anti-money-laundering, treatment, drug law (prohibition, decriminalisation,
//   legalisation), gun law; and abroad: joint operations, extradition, designating cartels as terrorists, and strikes
//   on labs, with the host's consent or without it (a sovereignty crisis).
import { addLog, addNews } from './state.js';

// retail drug markets, $B a year, and the share of synthetics (fentanyl, meth) that drive overdose deaths
export const MARKETS = { USA: [150, 0.6], CAN: [12, 0.5], MEX: [4, 0.4], GBR: [11, 0.2], DEU: [9, 0.2], FRA: [8, 0.15], ESP: [6, 0.1], ITA: [7, 0.1], NLD: [3, 0.2], BEL: [2, 0.2], POL: [2, 0.25], SWE: [1.5, 0.3], IRL: [1, 0.2], PRT: [1, 0.1], CHE: [1.5, 0.15], AUT: [1, 0.2],
  AUS: [8, 0.3], NZL: [1, 0.3], RUS: [10, 0.35], UKR: [2, 0.3], TUR: [2, 0.2], IRN: [4, 0.15], CHN: [8, 0.4], JPN: [2, 0.6], KOR: [1, 0.5], THA: [2, 0.5], VNM: [1, 0.4], PHL: [2, 0.5], IDN: [2, 0.4], MYS: [1, 0.4], IND: [3, 0.2], PAK: [2, 0.1],
  BRA: [8, 0.1], ARG: [3, 0.1], COL: [1.5, 0.1], CHL: [1, 0.1], ZAF: [2, 0.2], NGA: [1.5, 0.2], EGY: [1, 0.2], SAU: [1, 0.5] };
const EU = ['GBR', 'DEU', 'FRA', 'ESP', 'ITA', 'NLD', 'BEL', 'POL', 'SWE', 'IRL', 'PRT', 'CHE', 'AUT'];
// corridors: producers (weights), transit states in order, the markets they feed and the share of each market's supply
export const CORRIDORS = [
  { id: 'mexus', name: 'Mexico → United States (fentanyl, meth, heroin)', src: { MEX: 0.85, CHN: 0.15 }, via: [], to: ['USA', 'CAN'], share: 0.55 },
  { id: 'andesus', name: 'Andes → Central America → Mexico → United States (cocaine)', src: { COL: 0.6, PER: 0.25, BOL: 0.15 }, via: ['PAN', 'CRI', 'NIC', 'HND', 'GTM', 'MEX'], to: ['USA', 'CAN', 'MEX'], share: 0.35 },
  { id: 'caribus', name: 'Caribbean route (cocaine)', src: { COL: 0.7, VEN: 0.3 }, via: ['DOM', 'HTI', 'JAM'], to: ['USA'], share: 0.08 },
  { id: 'andeseu', name: 'Andes → Atlantic ports → Europe (cocaine)', src: { COL: 0.6, PER: 0.25, BOL: 0.15 }, via: ['ECU', 'BRA'], to: EU, share: 0.5 },
  { id: 'wafeu', name: 'Andes → West Africa → Europe (cocaine)', src: { COL: 0.6, VEN: 0.4 }, via: ['VEN', 'GNB', 'GIN', 'SEN', 'MLI', 'MAR'], to: EU, share: 0.12 },
  { id: 'balkan', name: 'Balkan route (Afghan heroin)', src: { AFG: 1 }, via: ['IRN', 'TUR', 'BGR', 'SRB', 'BIH', 'ALB'], to: [...EU, 'TUR', 'IRN'], share: 0.18 },
  { id: 'north', name: 'Northern route (Afghan heroin)', src: { AFG: 1 }, via: ['TJK', 'KGZ', 'KAZ'], to: ['RUS', 'UKR'], share: 0.55 },
  { id: 'south', name: 'Southern route (Afghan heroin)', src: { AFG: 1 }, via: ['PAK'], to: ['PAK', 'IND', 'NGA', 'ZAF'], share: 0.5 },
  { id: 'gtri', name: 'Golden Triangle (meth, heroin)', src: { MMR: 0.75, LAO: 0.25 }, via: ['THA'], to: ['CHN', 'THA', 'VNM', 'MYS', 'IDN', 'PHL', 'AUS', 'NZL', 'JPN', 'KOR', 'IND'], share: 0.6 },
  { id: 'eusyn', name: 'Dutch and Belgian synthetic labs (MDMA, amphetamine)', src: { NLD: 0.6, BEL: 0.4 }, via: [], to: [...EU, 'AUS'], share: 0.15 },
  { id: 'andesbr', name: 'Andes → Brazil and the Southern Cone (cocaine)', src: { BOL: 0.5, PER: 0.3, COL: 0.2 }, via: ['PRY'], to: ['BRA', 'ARG', 'CHL'], share: 0.8 },
  { id: 'andesaus', name: 'Andes → Pacific → Australia (cocaine)', src: { COL: 0.7, PER: 0.3 }, via: [], to: ['AUS', 'NZL'], share: 0.2 },
];
// starting strength of organised crime; base homicides per 100k (social factors beyond organised crime)
const START = { MEX: 58, COL: 52, VEN: 45, HND: 55, GTM: 48, SLV: 40, ECU: 50, PER: 32, BOL: 30, BRA: 38, JAM: 40, HTI: 50, DOM: 25, PAN: 28, CRI: 25, NIC: 25, PRY: 30,
  AFG: 48, MMR: 50, LAO: 32, THA: 22, PAK: 25, IRN: 18, TJK: 30, KGZ: 25, KAZ: 15, GNB: 45, GIN: 30, SEN: 15, MLI: 30, MAR: 18, NGA: 32, ZAF: 32,
  SRB: 25, BIH: 25, ALB: 30, MNE: 25, MKD: 20, BGR: 18, TUR: 20, ITA: 22, NLD: 18, BEL: 18, ESP: 14, RUS: 20, UKR: 18, USA: 12, CAN: 7, CHN: 12, PHL: 22, IDN: 15, MYS: 12 };
const HOM0 = { USA: 4.5, MEX: 6, BRA: 10, COL: 8, VEN: 15, HND: 12, SLV: 5, JAM: 20, ZAF: 25, NGA: 15, RUS: 5, CAN: 1.5, PHL: 4 };
const homBase = (G, i) => { const c = G.W.codes[i]; if (HOM0[c] != null) return HOM0[c]; const sub = G.W.countries[c]?.sub || ''; return /America|Caribbean/.test(sub) ? 5 : /Africa/.test(sub) ? 6 : /Europe/.test(sub) ? 0.9 : 2; };
// prisoners per 100k at the start (real orders of magnitude)
const PRISON0 = { USA: 530, RUS: 300, BRA: 380, SLV: 1000, CUB: 500, RWA: 600, TUR: 340, THA: 400, IRN: 230, CHN: 120, MEX: 170, COL: 200, GBR: 130, DEU: 70, FRA: 100, JPN: 35, IND: 35, AUS: 160, ZAF: 250, PHL: 200 };
export const GUN = { loose: 'Loose', moderate: 'Moderate', strict: 'Strict' };
const GUN0 = { USA: 'loose', YEM: 'loose', BRA: 'moderate', PAK: 'moderate', SRB: 'moderate', CHE: 'moderate', FIN: 'moderate', CAN: 'moderate', ZAF: 'moderate' };
export const DRUGLAW = { prohibition: 'Prohibition', decrim: 'Decriminalisation and treatment', legal: 'Regulated legal market' };
const DRUG0 = { PRT: 'decrim', NLD: 'decrim', CZE: 'decrim', CHE: 'decrim', CAN: 'legal', URY: 'legal', DEU: 'decrim' };

const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
const C = G => G.S.crime;
const idx = (G, c) => G.W.cidx[c];

// ---- setup ----
export function initCrime(G) {
  const { S, W } = G; if (S.crime) return false;
  const nat = S.nations.map((n, i) => {
    const c = W.codes[i]; const gun = GUN0[c] || (/America/.test(W.countries[c]?.sub || '') && c !== 'CAN' ? 'strict' : 'strict');
    return { str: START[c] ?? (8 + ((i * 37) % 7)), police: 1, border: 1, treat: 1, aml: ['USA', 'GBR', 'DEU', 'FRA', 'NLD', 'CHE', 'CAN', 'AUS', 'JPN', 'SGP'].includes(c), law: DRUG0[c] || 'prohibition', gun: c === 'USA' ? 'loose' : (GUN0[c] || 'strict'),
      rev: 0, od: 0, hom: 0, corr: 0, prison: PRISON0[c] || 120, joint: {}, desig: [], extr: [], crack: 0, odPrev: 0 };
  });
  S.crime = { nat, cw: Object.fromEntries(CORRIDORS.map(k => [k.id, 1])), flow: {}, t: S.t };
  weeklyCrime(G, true); return true;
}
// where crime concentrates inside a nation: border, coastal and big provinces
let _hot = null;
export function hotspots(G, i) {
  const { S, W } = G; _hot ||= new Map(); const key = i + ':' + W.coreProvs[i].length; if (_hot.has(key)) return _hot.get(key);
  const ps = W.coreProvs[i].map(p => { const pr = W.provinces[p]; const border = pr.nb.some(q => W.provinces[q].c && W.provinces[q].c !== pr.c); return { p, w: (border ? 2 : 1) * (pr.coast ? 1.4 : 1) * Math.sqrt(1 + (S.prov.pop[p] || 0) / 1e6) }; });
  const mx = Math.max(1e-9, ...ps.map(x => x.w)); const out = ps.map(x => ({ p: x.p, w: x.w / mx })).sort((a, b) => b.w - a.w); _hot.set(key, out); return out;
}
// crime strength in one province (0..100): the nation's strength, concentrated in its hotspots
export function provCrime(G, p) { const o = G.S.prov.o[p]; const c = C(G)?.nat[o]; if (!c) return 0; const h = hotspots(G, o).find(x => x.p === p); return clamp(c.str * (0.45 + 0.75 * (h?.w ?? 0.5))); }

// ---- how hard each nation hits trafficking passing through it (share seized) ----
export function seizeRate(G, i) {
  const c = C(G).nat[i]; if (!c) return 0; const joint = Object.values(c.joint).some(t => t > G.S.t) ? 0.08 : 0; const corrupt = c.corr;
  return Math.min(0.6, (0.03 + 0.05 * c.border + 0.03 * c.police + joint) * (1 - corrupt * 0.6));
}
const legalShare = c => c.law === 'legal' ? 0.3 : 0; // a legal market takes part of the trade away from criminals

// ---- weekly: flows, revenue, crime, violence, overdoses ----
export function weeklyCrime(G, quiet) {
  const { S, W } = G; const K = C(G); if (!K) return; const N = W.N; const P = S.player;
  const rev = new Array(N).fill(0), deliv = new Array(N).fill(0), synth = new Array(N).fill(0);
  K.flow = {};
  for (const k of CORRIDORS) {
    const route = [...Object.keys(k.src), ...k.via].map(c => idx(G, c)).filter(i => i != null && S.nations[i]?.alive);
    let base = 0; const dests = k.to.map(c => idx(G, c)).filter(i => i != null && S.nations[i]?.alive);
    for (const d of dests) { const m = MARKETS[W.codes[d]]; if (!m) continue; base += m[0] * k.share * K.cw[k.id] * (1 - legalShare(K.nat[d])); }
    if (!base) continue;
    let pass = 1; for (const i of route) pass *= 1 - seizeRate(G, i);
    const mw = d => (MARKETS[W.codes[d]]?.[0] || 0); const tot = dests.reduce((t, d) => t + mw(d), 0) || 1;
    const destSeize = dests.reduce((t, d) => t + seizeRate(G, d) * mw(d), 0) / tot; pass *= 1 - destSeize; // the buyers' own border and police
    const delivered = base * Math.pow(pass, 0.5); // demand is inelastic: seizures mostly raise the price
    const value = base * Math.pow(pass, -0.2) * Math.pow(pass, 0.5); // what traffickers make: price up, volume down
    K.flow[k.id] = { base: +base.toFixed(2), seized: +(1 - pass).toFixed(3), delivered: +delivered.toFixed(2) };
    for (const d of dests) { const m = MARKETS[W.codes[d]]; if (!m) continue; const part = m[0] * k.share * K.cw[k.id] * (1 - legalShare(K.nat[d])) / base * delivered; deliv[d] += part; synth[d] += part * m[1]; }
    // traffickers' cut (about a fifth of retail): 40% to the producers, 60% to the transit states (most to the last one)
    const cut = value * 0.2; const srcs = Object.entries(k.src).map(([c, w]) => [idx(G, c), w]).filter(([i]) => i != null);
    for (const [i, w] of srcs) rev[i] += cut * (k.via.length ? 0.4 : 1) * w;
    const vias = k.via.map(c => idx(G, c)).filter(i => i != null); vias.forEach((i, j) => { rev[i] += cut * 0.6 * (j + 1) / (vias.length * (vias.length + 1) / 2); });
    // displacement: a corridor squeezed hard loses part of its trade to the others
    K.cw[k.id] = +clamp(K.cw[k.id] + (0.35 - (1 - pass)) * 0.05, 0.4, 1.6).toFixed(3);
  }
  // money laundering: banks with tracking in the markets, and designations, cost the cartels part of their take
  const amlShare = EU.concat(['USA', 'CAN', 'AUS']).map(c => idx(G, c)).filter(i => i != null && K.nat[i]?.aml).length / (EU.length + 3);
  for (let i = 0; i < N; i++) {
    const n = S.nations[i]; const c = K.nat[i]; if (!n?.alive || !c) continue;
    const desig = K.nat.reduce((t, x, j) => t + (x.desig.includes(i) ? 1 : 0), 0);
    c.rev = +(rev[i] * (1 - amlShare * 0.15) * (1 - Math.min(0.3, desig * 0.08))).toFixed(2); // $B a year
    // crime strength heads toward a level set by trafficking money, minus enforcement; slow, 5% a week
    const jointNow = Object.values(c.joint).some(t => t > S.t); const extr = K.nat.some((x, j) => x.extr.includes(i)) || c.extr.length ? 3 : 0;
    const e = S.econ?.nat?.[i]; const jobless = e ? Math.max(0, e.unemp - 6) * 0.5 + Math.max(0, e.ineq - 40) * 0.15 : 0; // idle young men and inequality are the cartels' recruiting ground
    const target = (START[W.codes[i]] ?? 9) * 0.6 + 18 * Math.log10(1 + c.rev * 2) - (c.police - 1) * 6 - (jointNow ? 10 : 0) - extr - (c.law === 'legal' ? 3 : 0) + jobless;
    if (!quiet) c.str = +clamp(c.str + (clamp(target) - c.str) * 0.05).toFixed(2);
    c.crack = Math.max(0, (c.crack || 0) - 1); // weeks of crackdown left: fighting the cartels head-on raises violence for a while
    const usa = idx(G, 'USA'); const americas = /America|Caribbean/.test(W.countries[W.codes[i]]?.sub || '');
    const gunsSouth = americas && i !== usa && usa != null ? ({ loose: 1.25, moderate: 1.1, strict: 1 })[K.nat[usa].gun] : 1;
    const gunHome = ({ loose: 1.3, moderate: 1, strict: 0.85 })[c.gun];
    c.hom = +(homBase(G, i) * gunHome + 0.5 * Math.pow(c.str / 10, 2) * gunsSouth * (c.crack ? 1.3 : 1)).toFixed(1); // homicides per 100k a year
    // corruption: what organised crime buys, plus a lasting part that drives, a free press, sanctions-busting and collapse move (corrAdj)
    { const free = S.media?.nat?.[i]?.free ?? 50; const sanc = Math.min(4, (S.sanctions || []).filter(x => x[1] === i).length); const failed = S.interv?.failed?.[i] ? 0.004 : 0;
      c.corrAdj = clamp((c.corrAdj || 0) + (50 - free) * 0.00004 + sanc * 0.0006 + failed - (c.corrAdj || 0) * 0.01, -0.3, 0.5); }
    c.corr = +clamp(c.str / 100 * (1.1 - (n.gov?.cabinet?.justice?.comp ?? 0.6) * 0.5) + (c.corrAdj || 0) + ({ 1: 0.02, 2: 0.06, 3: 0.1, 4: 0.15 }[n.tier] ?? 0.1), 0, 0.9).toFixed(3);
    // overdoses: synthetics kill; treatment and decriminalisation save lives
    const pop = W.coreProvs[i].reduce((t, p) => t + (S.prov.pop[p] || 0), 0) || 1;
    const treatF = (1 - 0.18 * c.treat) * (c.law === 'decrim' ? 0.8 : c.law === 'legal' ? 0.85 : 1);
    c.odPrev = c.od; c.od = Math.round((synth[i] * 1000 * treatF / 0.82 + deliv[i] * 60) * (c.odBoost?.until > S.t ? c.odBoost.m : 1)); // a real-world overdose report (realnews.js)
    c.deliv = +deliv[i].toFixed(1);
    c.prison = Math.round((PRISON0[W.codes[i]] || 120) * (0.8 + 0.2 * c.police) * ({ prohibition: 1, decrim: 0.85, legal: 0.8 })[c.law]);
    // the bill: police, border, treatment, prisons ($40k per prisoner a year)
    const cost = (c.police * 0.002 + c.border * 0.0015 + c.treat * 0.001) * (G._inc?.[i] || 0) * 7 + c.prison / 1e5 * pop * 40e3 / 1e9 / 52;
    n.money -= cost; c.cost = +(cost / 7).toFixed(3);
    // politics: rising overdoses anger the regions and labour; violence frightens business
    const g = n.gov; if (g && c.odPrev && c.od > c.odPrev * 1.05) { g.blocs.regions = clamp(g.blocs.regions - 1.5); g.blocs.labor = clamp(g.blocs.labor - 1); }
    if (g && c.hom > 20) g.blocs.business = clamp(g.blocs.business - 1);
  }
  if (!quiet) { aiCrime(G); newsCrime(G); }
  K.t = S.t;
}
// stability, income and growth effects
export function crimeStab(G, i) { const c = C(G)?.nat[i]; if (!c) return 0; const pop = popOf(G, i); const od100k = c.od / pop * 1e5; return -Math.min(12, Math.round(Math.max(0, c.hom - 4) / 3 + Math.max(0, od100k - 15) / 4)); }
export const crimeIncome = (G, i) => { const c = C(G)?.nat[i]; return c ? 1 - c.corr * 0.08 : 1; };
const popOf = (G, i) => G.W.coreProvs[i].reduce((t, p) => t + (G.S.prov.pop[p] || 0), 0) || 1;
export const od100k = (G, i) => { const c = C(G)?.nat[i]; return c ? c.od / popOf(G, i) * 1e5 : 0; };

// ---- the computer's responses ----
function aiCrime(G) {
  const { S, W } = G; const K = C(G);
  S.nations.forEach((n, i) => {
    if (!n.alive || i === S.player) return; const c = K.nat[i]; const o = od100k(G, i);
    c.police = c.hom > 15 || c.str > 45 ? 2 : c.hom > 6 ? 1 : c.police;
    c.border = o > 12 ? 2 : c.border; c.treat = o > 15 ? 2 : c.treat;
    // a hard-hit superpower with a hawkish leader names the cartels next door as terrorists, then may strike
    if (o > 18 && n.lead?.type === 'hawk') {
      for (const j of neighborsOf(G, i)) { const cj = K.nat[j]; if (cj.str < 45 || c.desig.includes(j)) continue; designate(G, i, j); }
      for (const j of c.desig) if (G.rnd() < 0.03) strike(G, i, j);
    }
  });
}
const neighborsOf = (G, i) => { const s = new Set(); for (const p of G.W.coreProvs[i]) for (const q of G.W.provinces[p].nb) { const o = G.S.prov.o[q]; if (o != null && o !== i) s.add(o); } return [...s]; };
function newsCrime(G) {
  const { S } = G; const K = C(G); const P = S.player; const c = K.nat[P]; if (!c) return;
  if (c.odPrev && c.od > c.odPrev * 1.15) addLog(S, 'war', `Overdose deaths are rising: about ${c.od.toLocaleString()} a year at this rate.`);
}

// ---- policies and actions ----
export function setPolicy(G, i, k, v) {
  const c = C(G).nat[i]; const g = G.S.nations[i].gov; const was = c[k];
  if (['police', 'border', 'treat'].includes(k)) c[k] = Math.max(0, Math.min(2, v));
  else if (k === 'aml') { c.aml = !!v; if (g && c.aml && !was) g.blocs.business = clamp(g.blocs.business - 3); }
  else if (k === 'law' && DRUGLAW[v]) { c.law = v; if (g && v !== was) { const lib = v === 'prohibition' ? -1 : 1; g.blocs.clergy = clamp(g.blocs.clergy - 6 * lib); g.blocs.youth = clamp(g.blocs.youth + 6 * lib); g.blocs.security = clamp(g.blocs.security - 3 * lib); } }
  else if (k === 'gun' && GUN[v]) { c.gun = v; if (g && v !== was) { const tight = ['loose', 'moderate', 'strict'].indexOf(v) - ['loose', 'moderate', 'strict'].indexOf(was); g.blocs.regions = clamp(g.blocs.regions - 5 * tight); g.blocs.media = clamp(g.blocs.media + 3 * tight); g.blocs.youth = clamp(g.blocs.youth + 3 * tight); } }
  return { ok: true };
}
const opinion = (G, a, b) => G.op ? G.op(a, b) : 0;
export function jointProblem(G, a, b) { const c = C(G).nat[b]; if (a === b) return 'That is you'; if (G.atWar?.(a, b)) return 'You are at war'; if (c.joint[a] > G.S.t) return 'Joint operations already under way'; if (opinion(G, b, a) < 20) return `${nm(G, b)} won't let your forces in (their opinion of you: ${opinion(G, b, a)}; needs 20)`; if (G.S.nations[a].money < 2) return 'Needs $2B'; return null; }
export function jointOps(G, a, b) {
  const why = jointProblem(G, a, b); if (why) return { ok: false, msg: why };
  const K = C(G); G.S.nations[a].money -= 2; K.nat[b].joint[a] = G.S.t + 24 * 90; K.nat[b].crack = 13; K.nat[a].joint[b] = G.S.t + 24 * 90;
  addNews(G.S, { kind: 'crime', a, b, head: `${nm(G, a)} and ${nm(G, b)} launch joint operations against the cartels`, text: 'Three months of raids, seizures and arrests. Violence usually rises before it falls.' });
  return { ok: true, msg: `Joint operations with ${nm(G, b)} for three months: more seizures, cartel strength falls faster. Expect a spike in violence.` };
}
export function extraditionProblem(G, a, b) { const c = C(G).nat[a]; if (a === b) return 'That is you'; if (c.extr.includes(b)) return 'Already agreed'; if (opinion(G, b, a) < 10) return `${nm(G, b)} refuses (opinion of you ${opinion(G, b, a)}; needs 10)`; return null; }
export function extradition(G, a, b) { const why = extraditionProblem(G, a, b); if (why) return { ok: false, msg: why }; C(G).nat[a].extr.push(b); C(G).nat[b].extr.push(a); return { ok: true, msg: `Extradition treaty with ${nm(G, b)}: cartel bosses can be sent to stand trial in your courts.` }; }
export function designate(G, a, b) {
  const c = C(G).nat[a]; if (a === b || c.desig.includes(b)) return { ok: false, msg: 'Already designated' };
  c.desig.push(b); G.addOp?.(b, a, -15);
  addNews(G.S, { kind: 'crime', a, b, head: `${nm(G, a)} designates ${nm(G, b)}'s cartels as terrorist organisations`, text: `Their money is frozen wherever ${nm(G, a)}'s banks reach, and military action is now on the table. ${nm(G, b)} protests the slight to its sovereignty.` });
  return { ok: true, msg: `${nm(G, b)}'s cartels are now designated terrorist organisations: their finances are squeezed and strikes on their labs become possible. ${nm(G, b)} resents it (opinion −15).` };
}
export function strikeProblem(G, a, b) { const c = C(G).nat[a]; if (!c.desig.includes(b)) return 'Designate their cartels as terrorist organisations first'; if (G.S.nations[a].money < 3) return 'Needs $3B'; if ((c.struck?.[b] || 0) > G.S.t) return 'Strikes were carried out recently'; return null; }
export function strike(G, a, b) {
  const why = strikeProblem(G, a, b); if (why) return { ok: false, msg: why };
  const { S } = G; const K = C(G); const cb = K.nat[b]; const consent = cb.joint[a] > S.t;
  S.nations[a].money -= 3; (K.nat[a].struck ||= {})[b] = S.t + 24 * 30; cb.str = clamp(cb.str - (consent ? 12 : 9)); cb.crack = 9;
  if (consent) { addNews(S, { kind: 'crime', a, b, head: `Strikes on cartel labs in ${nm(G, b)}`, text: `With ${nm(G, b)}'s consent, ${nm(G, a)} struck drug labs and cartel camps.` }); return { ok: true, msg: `Labs struck with ${nm(G, b)}'s consent: cartel strength −12.` }; }
  // without consent: a sovereignty crisis
  G.addOp?.(b, a, -45); for (let j = 0; j < G.W.N; j++) if (j !== a && j !== b) G.addOp?.(j, a, -4);
  const nb = S.nations[b]; nb.stab = Math.min(100, nb.stab + 5); if (nb.gov) { nb.gov.blocs.military = clamp(nb.gov.blocs.military + 6); }
  addNews(S, { kind: 'crime', a, b, head: `${nm(G, a)} strikes cartels inside ${nm(G, b)} without permission`, text: `${nm(G, b)} calls it an act of aggression and recalls its ambassador. The world watches whether this becomes a war.` });
  if (a === S.player) addLog(S, 'war', `Unilateral strikes in ${nm(G, b)}: cartel strength −9, but ${nm(G, b)}'s opinion of you collapses (−45) and the world disapproves.`);
  if (b === S.player) addLog(S, 'war', `${nm(G, a)} has bombed targets inside our country without our permission!`);
  // a hawkish, strong enough victim may answer with force
  const hawk = nb.lead?.type === 'hawk'; if (hawk && G.rnd() < 0.25 && G.declareWar) G.declareWar(b, a, 'after unprovoked strikes on its soil');
  return { ok: true, msg: `Strikes carried out without ${nm(G, b)}'s consent: cartel strength −9. A sovereignty crisis: their opinion of you −45, the world's −4.` };
}
// the brief's crime items for the player
export function crimeBrief(G) {
  const { S, W } = G; const P = S.player; const K = C(G); if (!K) return [];
  const c = K.nat[P]; const out = [];
  const o = od100k(G, P); if (c.od > 500) out.push({ cat: 'home', conf: 'moderate', src: 'Health ministry', text: `Overdose deaths running at about ${c.od.toLocaleString()} a year (${o.toFixed(0)} per 100,000)${c.odPrev ? `, ${c.od >= c.odPrev ? 'up' : 'down'} ${Math.abs(Math.round((c.od / Math.max(1, c.odPrev) - 1) * 100))}% on last week` : ''}.` });
  if (c.hom > 10) { const hp = hotspots(G, P)[0]?.p; out.push({ cat: 'home', conf: 'high', src: 'National police', p: hp, text: `Cartel violence: ${c.hom.toFixed(0)} homicides per 100,000, worst in ${W.provinces[hp]?.n || 'the border provinces'}.` }); }
  if (c.rev > 1) out.push({ cat: 'home', conf: 'low', src: 'Financial intelligence', text: `Traffickers on our soil take in about $${c.rev.toFixed(1)}B a year. Corruption costs ${Math.round(c.corr * 8)}% of tax revenue.` });
  return out;
}
