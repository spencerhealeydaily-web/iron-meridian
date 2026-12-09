// Borders and immigration (no DOM; runs in Node). ROADMAP_STATECRAFT.md Phase 18, DESIGN.md "Migration".
// - People leave for reasons: poverty, instability, war, cartel violence, repression, collapse. The skilled leave
//   first when a country represses or stagnates (brain drain).
// - They follow real corridors (Central America and Mexico to the US, the Sahel and North Africa across the
//   Mediterranean, the Middle East through Turkey, South Asia to the Gulf, Central Asia to Russia, Venezuela to its
//   neighbours, Ukraine to Poland and Germany...), through transit countries that can be paid to hold them back.
// - Each destination sets a policy (open, managed or closed), asylum rules and an enforcement programme. Border
//   security (the same level as for drugs) catches irregular crossings.
// - Effects cut both ways: workers, growth and research for the receiver (more once integrated), costs at first,
//   a society that sours if change comes faster than it can absorb; remittances home and brain drain for the sender.
// - Diplomacy: pay a transit country to hold migrants back, take a refugee quota, or open your border on purpose to
//   pressure a neighbour.
import { addLog, addNews } from './state.js';

export const POLICY = { open: 'Open', managed: 'Managed (quotas by skill and family)', closed: 'Closed' };
export const ASYLUM = { generous: 'Generous', standard: 'Standard', restrictive: 'Restrictive' };
export const PROGRAMS = { none: 'None', amnesty: 'Amnesty (a path to legal status)', deport: 'Deport the undocumented', residents: 'Remove non-citizen residents', firstgen: 'Strip and remove foreign-born citizens' };
// citizenship by birth: unconditional (most of the Americas), only for children of legal residents (the UK, Germany,
// Australia, France), or by descent only (most of Europe, Asia, Africa and the Gulf)
export const CITIZEN = { birth: 'Everyone born here', resident: 'Children of legal residents', descent: 'By descent only' };
const BIRTH = ['USA', 'CAN', 'MEX', 'BRA', 'ARG', 'URY', 'PRY', 'BOL', 'PER', 'ECU', 'VEN', 'CHL', 'GTM', 'HND', 'SLV', 'NIC', 'CRI', 'PAN', 'CUB', 'JAM', 'BLZ', 'GUY', 'TTO', 'DMA', 'LCA', 'VCT', 'GRD', 'ATG', 'BRB', 'FJI', 'TZA', 'LSO', 'TCD'];
const RESIDENT = ['GBR', 'IRL', 'AUS', 'NZL', 'DEU', 'FRA', 'PRT', 'ESP', 'BEL', 'NLD', 'GRC', 'ZAF', 'COL', 'DOM', 'HTI', 'IND', 'MYS', 'THA', 'KHM'];
// where birthright citizenship is written into the constitution, changing it is a fight in the courts
const CONSTITUTIONAL = ['USA', 'CAN', 'MEX', 'BRA', 'ARG'];
// foreign-born residents, millions, and the share of them who are citizens (real orders of magnitude)
const FB0 = { USA: [47, 0.5], DEU: [16, 0.45], SAU: [13, 0.02], RUS: [11.6, 0.6], GBR: [10, 0.5], ARE: [8.7, 0.01], FRA: [9, 0.5], CAN: [8.4, 0.75], AUS: [7.7, 0.65], ESP: [7.2, 0.3], ITA: [6.4, 0.2], TUR: [6, 0.3], UKR: [5, 0.8], KAZ: [3.7, 0.7], THA: [3.6, 0.1], MYS: [3.4, 0.1], JOR: [3.4, 0.2], KWT: [3.1, 0.02], IND: [4.8, 0.8], PAK: [3.3, 0.4], CHE: [2.8, 0.3], NLD: [2.4, 0.6], SWE: [2.1, 0.65], AUT: [2, 0.4], QAT: [2.2, 0.01], ARG: [2.3, 0.5], COL: [2.9, 0.1], JPN: [2.8, 0.1], KOR: [1.8, 0.2], CHL: [1.6, 0.2], IRN: [2.8, 0.05], BEL: [2.2, 0.5], OMN: [2.4, 0.02], SGP: [2.5, 0.3], ZAF: [2.9, 0.2], NGA: [1.3, 0.2] };
const DEPORT_COST = 15e3;
const ACCEPT = { open: 1, managed: 0.6, closed: 0.2 }; // share of arrivals admitted legally
const PULL = { open: 1.25, managed: 1, closed: 0.6 };
const P0 = { JPN: 'closed', KOR: 'managed', CHN: 'closed', PRK: 'closed', HUN: 'closed', SWE: 'open', CAN: 'managed', IRL: 'open', SAU: 'managed', ARE: 'managed', QAT: 'managed', KWT: 'managed', OMN: 'managed', BHR: 'managed', SGP: 'managed', MYS: 'managed' };
// how much yearly inflow (share of the population) a society absorbs before it sours: the Gulf runs on foreign workers
const TOL = { ARE: 0.06, QAT: 0.06, KWT: 0.05, BHR: 0.05, SAU: 0.03, OMN: 0.04, SGP: 0.025, CAN: 0.02, AUS: 0.018, NZL: 0.015, USA: 0.009, CHE: 0.012, LUX: 0.02 };
const A0 = { DEU: 'generous', SWE: 'generous', CAN: 'generous', NLD: 'generous', NOR: 'generous', HUN: 'restrictive', JPN: 'restrictive', POL: 'restrictive', AUS: 'restrictive', DNK: 'restrictive', SAU: 'restrictive', ARE: 'restrictive' };
// people born there and living abroad, millions (real orders of magnitude): they send money home
const DIASPORA = { IND: 18, MEX: 11, RUS: 10, CHN: 10, SYR: 8, BGD: 7, PAK: 6, UKR: 6, PHL: 6, AFG: 6, VEN: 7, POL: 4, IDN: 4.5, EGY: 3.5, NGA: 1.7, GTM: 1.4, HND: 1, SLV: 1.6, HTI: 1.7, COL: 3, MAR: 3, DZA: 2, TUR: 3.5, ROU: 4, GBR: 4.5, DEU: 4, ITA: 3, VNM: 3, KOR: 2.5, BRA: 2, CUB: 1.7, DOM: 1.6, UZB: 2, TJK: 1, KGZ: 0.8, ETH: 1, SOM: 2, SDN: 2, IRQ: 2, IRN: 1.5, NPL: 2.5, LKA: 2, KAZ: 4 };
// where emigrants go: origin → [destinations, weights], and the transit countries on the way
export const ROUTES = [
  { from: ['MEX', 'GTM', 'HND', 'SLV', 'NIC', 'HTI', 'CUB', 'DOM', 'ECU', 'COL'], to: { USA: 0.85, CAN: 0.05, ESP: 0.1 }, via: ['MEX', 'GTM'], name: 'Americas to the United States' },
  { from: ['VEN'], to: { COL: 0.4, PER: 0.2, BRA: 0.1, CHL: 0.1, ECU: 0.05, USA: 0.1, ESP: 0.05 }, via: [], name: 'The Venezuelan exodus' },
  { from: ['MLI', 'NER', 'NGA', 'SEN', 'GIN', 'GMB', 'CIV', 'BFA', 'TCD', 'SDN', 'ERI', 'SOM', 'ETH'], to: { ITA: 0.3, ESP: 0.25, FRA: 0.25, DEU: 0.15, GBR: 0.05 }, via: ['LBY', 'MAR', 'TUN', 'NER'], name: 'Across the Sahara and the Mediterranean' },
  { from: ['MAR', 'DZA', 'TUN'], to: { FRA: 0.45, ESP: 0.3, ITA: 0.15, BEL: 0.1 }, via: [], name: 'North Africa to Europe' },
  { from: ['SYR', 'IRQ', 'AFG', 'IRN'], to: { DEU: 0.45, SWE: 0.1, AUT: 0.1, GRC: 0.1, GBR: 0.1, TUR: 0.15 }, via: ['TUR', 'GRC'], name: 'The Middle East through Turkey' },
  { from: ['UKR', 'BLR', 'MDA'], to: { POL: 0.45, DEU: 0.3, CZE: 0.15, ITA: 0.1 }, via: [], name: 'Eastern Europe westward' },
  { from: ['ROU', 'BGR', 'POL', 'HRV', 'SRB', 'ALB'], to: { DEU: 0.4, GBR: 0.2, ITA: 0.15, ESP: 0.15, AUT: 0.1 }, via: [], name: 'Within Europe' },
  { from: ['IND', 'PAK', 'BGD', 'NPL', 'LKA'], to: { ARE: 0.25, SAU: 0.25, QAT: 0.1, KWT: 0.08, OMN: 0.05, GBR: 0.1, USA: 0.1, CAN: 0.07 }, via: [], name: 'South Asia to the Gulf and the West' },
  { from: ['PHL', 'IDN', 'VNM'], to: { SAU: 0.25, ARE: 0.15, USA: 0.25, JPN: 0.1, KOR: 0.1, MYS: 0.15 }, via: [], name: 'Southeast Asian workers abroad' },
  { from: ['UZB', 'TJK', 'KGZ', 'TKM'], to: { RUS: 0.75, KAZ: 0.15, TUR: 0.1 }, via: [], name: 'Central Asia to Russia' },
  { from: ['EGY', 'JOR', 'LBN', 'YEM', 'SDN'], to: { SAU: 0.4, ARE: 0.15, KWT: 0.1, QAT: 0.1, ITA: 0.1, USA: 0.1, GBR: 0.05 }, via: [], name: 'Arab workers to the Gulf and the West' },
  { from: ['TUR'], to: { DEU: 0.6, NLD: 0.1, FRA: 0.1, AUT: 0.1, GBR: 0.1 }, via: [], name: 'Turkish emigrants to Western Europe' },
  { from: ['CHN', 'KOR', 'TWN'], to: { USA: 0.45, CAN: 0.2, AUS: 0.2, GBR: 0.15 }, via: [], name: 'East Asian professionals', skilled: 0.5 },
  { from: ['ZWE', 'MOZ', 'MWI', 'COD', 'AGO'], to: { ZAF: 0.8, GBR: 0.2 }, via: [], name: 'Southern Africa to South Africa' },
];

const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
const M = G => G.S.migr;
const popOf = (G, i) => G.W.coreProvs[i].reduce((t, p) => t + (G.S.prov.o[p] === i ? G.S.prov.pop[p] : 0), 0) || 1;
const NO_EXIT = new Set(['PRK', 'TKM', 'ERI']);
const REPRESSIVE = { autocracy: 1, theocracy: 1.2, junta: 1.3, hybrid: 0.4, democracy: 0 };

export function initMigration(G) {
  const { S, W } = G; if (S.migr) return false;
  const nat = S.nations.map((n, i) => {
    const c = W.codes[i]; const rich = n.tier <= 1;
    const pop = popOf(G, i); const [fbM, natSh] = FB0[c] || [pop / 1e6 * (rich ? 0.1 : 0.02), rich ? 0.45 : 0.3]; const fb = Math.round(fbM * 1e6);
    const irr0 = Math.round(rich ? pop * (c === 'USA' ? 0.033 : 0.01) : 0);
    return { pol: P0[c] || (rich ? 'managed' : n.tier === 2 ? 'managed' : 'closed'), asy: A0[c] || 'standard', prog: 'none', progT: 0,
      cit: BIRTH.includes(c) ? 'birth' : RESIDENT.includes(c) ? 'resident' : 'descent', nat: Math.round(fb * natSh), res: Math.max(0, fb - Math.round(fb * natSh) - irr0), gen2: 0, removed: 0,
      dia: Math.round((DIASPORA[c] || 0) * 1e6), irr: irr0, integ: rich ? 0.6 : 0.5,
      inW: 0, outW: 0, skIn: 0, skOut: 0, remIn: 0, remOut: 0, deal: {}, opened: {}, quota: 0, mood: 0 };
  });
  S.migr = { nat, flows: {} }; return true;
}
export const migOf = (G, i) => M(G)?.nat[i];
// why people leave i: a weekly emigration rate, and the share of them who are skilled
export function push(G, i) {
  const { S } = G; const n = S.nations[i]; const crime = S.crime?.nat[i];
  const pov = ({ 1: 0.1, 2: 0.6, 3: 1.4, 4: 2 })[n.tier] ?? 1;
  const war = S.wars.some(w => w[0] === i || w[1] === i) ? 1.5 : 0;
  const unstable = Math.max(0, 40 - n.stab) / 15;
  const violence = crime ? Math.max(0, crime.hom - 10) / 10 : 0;
  const repress = REPRESSIVE[n.gov?.regime] ?? 0.3;
  const collapse = n.money < 0 || n.defaulted > S.t ? 1 : 0;
  const e = S.econ?.nat?.[i]; const hardship = e ? Math.max(0, e.unemp - 8) / 8 + Math.max(0, e.col - 15) / 25 + (e.infl > 40 ? 1 : 0) : 0; // no jobs, prices out of reach, money worthless
  const fear = S.terror ? Math.max(0, (S.terror.nat[i]?.ext || 0) - 30) / 40 + ((S.terror.attacks || []).filter(a => a.i === i && S.t - a.t < 24 * 120 && a.size !== 'small').length) * 0.3 : 0;
  const pop = popOf(G, i); const size = Math.min(1, Math.pow(30e6 / pop, 0.75)); // giant countries send a smaller share of their people
  const rate = 0.00004 * size * (pov + war + unstable + violence + repress * 0.6 + collapse + hardship + fear);
  const skilled = Math.min(0.6, 0.1 + repress * 0.12 + (n.tier >= 2 ? 0.05 : 0) + (n.budget?.res < 0.05 ? 0.05 : 0));
  return { rate, skilled, why: Object.entries({ poverty: pov, war, instability: unstable, 'cartel violence': violence, repression: repress * 0.6, 'economic collapse': collapse, 'no jobs and high prices': hardship, 'terror': fear }).filter(([, v]) => v > 0.2).sort((a, b) => b[1] - a[1]).map(([k]) => k) };
}
function routeOf(G, c) { return ROUTES.find(r => r.from.includes(c)); }
// how attractive j is to migrants this week
function pull(G, j) { const n = G.S.nations[j]; const m = M(G).nat[j]; return (({ 1: 3, 2: 1.6, 3: 0.7, 4: 0.3 })[n.tier] ?? 1) * PULL[m.pol] * (n.stab > 45 ? 1 : 0.5) * (m.prog === 'deport' ? 0.7 : m.prog === 'residents' ? 0.5 : m.prog === 'firstgen' ? 0.35 : m.amnestyT > G.S.t ? 1.2 : 1) * ({ birth: 1, resident: 0.96, descent: 0.92 })[m.cit || 'birth']; }
// share of attempts through a transit country that are stopped (its border, plus any deal to hold them)
function transitStop(G, t, dest) { const c = G.S.crime?.nat[t]; const m = M(G).nat[t]; const base = 0.05 + (c?.border ?? 1) * 0.05; return Math.min(0.85, base + (Object.keys(m.deal).some(d => m.deal[d] > G.S.t && (+d === dest || dest == null)) ? 0.45 : 0)); }

// ---- weekly: who leaves, where they go, and what it does ----
export function migrationWeekly(G, ctx, dry) { // dry: work out this week's flows without applying them (a new game's first look)
  const { S, W } = G; const K = M(G); if (!K) return; const N = W.N; const net = S.mig = new Array(N).fill(0); const P = S.player;
  for (const m of K.nat) { m.inW = 0; m.outW = 0; m.skIn = 0; m.skOut = 0; m.irrIn = 0; }
  K.flows = {};
  for (let i = 0; i < N; i++) {
    const n = S.nations[i]; if (!n.alive) continue; const pop = popOf(G, i); const p = push(G, i); let out = pop * p.rate; if (out < 50) continue;
    const c = W.codes[i]; if (NO_EXIT.has(c)) continue; const r = routeOf(G, c); // some regimes don't let anyone out
    // destinations: the corridor if there is one, else richer stable neighbours and allies
    let dests = r ? Object.entries(r.to).map(([d, w]) => [W.cidx[d], w]).filter(([j]) => j != null && j !== i && S.nations[j]?.alive) : [];
    if (!dests.length) dests = ctx.neighbors(i).filter(j => S.nations[j].alive && S.nations[j].tier < n.tier && n.cap != null && S.nations[j].cap != null && W.dist(n.cap, S.nations[j].cap) < 2500).map(j => [j, 1]); // real neighbours, not an overseas territory
    if (!dests.length) continue;
    // opened borders: a country can wave migrants through toward a target it wants to pressure
    for (const t of Object.keys(K.nat[i].opened)) if (K.nat[i].opened[t] > S.t) { out *= 1.4; dests = dests.concat([[+t, 2]]); }
    let wsum = 0; const ws = dests.map(([j, w]) => { const v = w * pull(G, j) * (G.atWar(i, j) ? 0 : 1); wsum += v; return [j, v]; }); if (!wsum) continue;
    for (const [j, v] of ws) {
      if (!v) continue; let k = out * v / wsum;
      const via = (r?.via || []).map(x => W.cidx[x]).filter(t => t != null && t !== i && t !== j && S.nations[t]?.alive);
      for (const t of via) { const stop = transitStop(G, t, j); k *= 1 - stop * (K.nat[t].opened[j] > S.t ? 0.1 : 1); }
      const md = K.nat[j]; const sk = k * (r?.skilled ?? p.skilled);
      const legal = Math.min(k, sk + (k - sk) * ACCEPT[md.pol] + (md.pol !== 'closed' ? md.quota / 52 : 0));
      const irregular = Math.max(0, k - legal) * (1 - Math.min(0.85, 0.15 + (S.crime?.nat[j]?.border ?? 1) * 0.2)); // what gets past the border
      const arrive = legal + irregular; if (arrive < 1) continue;
      md.inW += arrive; md.irrIn += irregular; md.skIn += sk; K.nat[i].outW += arrive; K.nat[i].skOut += sk; if (!dry) { md.irr += irregular; K.nat[i].dia += arrive; }
      const key = i + '>' + j; K.flows[key] = (K.flows[key] || 0) + arrive * 52; // a year at this rate
      if (!dry) move(G, i, j, arrive); net[i] -= arrive; net[j] += arrive;
    }
  }
  if (dry) { for (const m of K.nat) m.remIn = m.dia * 3800 / 1e9; return; }
  // stocks, money and moods
  for (let i = 0; i < N; i++) {
    const n = S.nations[i]; const m = K.nat[i]; if (!n.alive) continue; const pop = popOf(G, i); const g = n.gov;
    // deportation drives send people back (to the countries their diaspora came from; simplified to the stock shrinking)
    // removal programmes, from the undocumented up to foreign-born citizens; those removed go back along the routes
    const removeOut = k => { if (k <= 0) return; m.removed += k; n.money -= k * DEPORT_COST / 1e9; const cap = n.cap; if (cap != null) { S.prov.pop[cap] = Math.max(0, S.prov.pop[cap] - k); S.prov.gdp[cap] *= 1 - k / pop * 0.6; }
      const origins = ROUTES.filter(r => r.to[W.codes[i]]).flatMap(r => r.from).map(c => W.cidx[c]).filter(j => j != null && S.nations[j]?.alive && j !== i); for (const j of origins) { const cp = S.nations[j].cap; if (cp != null) S.prov.pop[cp] += k / origins.length; } };
    if (m.prog === 'deport' || m.prog === 'residents' || m.prog === 'firstgen') { const k = Math.round(m.irr * 0.01); m.irr -= k; removeOut(k); }
    if (m.prog === 'residents' || m.prog === 'firstgen') { const k = Math.round(m.res * 0.012); m.res -= k; removeOut(k); n.rp -= k * 0.00003; }
    if (m.prog === 'firstgen') { const k = Math.round(m.nat * 0.008); m.nat -= k; removeOut(k); n.rp -= k * 0.00005; }
    // citizenship law: under descent-only rules, the children born here to foreign parents stay foreigners
    { const born = (m.res + m.irr + m.nat) * 0.012 / 52; if (m.cit !== 'birth') { const stay = born * (m.cit === 'descent' ? 1 : 0.5); m.gen2 += stay; m.res += stay; } }
    if (m.citPending && S.t >= m.citPending.t) settleCitizenship(G, i);
    if (m.prog === 'amnesty' && m.amnestyT > S.t) { const k = Math.round(m.irr * 0.03); m.irr -= k; m.integ = Math.min(0.9, m.integ + 0.002); }
    // integration: managed policies integrate best; fast inflows strain it
    const rate = m.inW * 52 / pop; m.integ = Math.max(0.2, Math.min(0.9, m.integ + 0.004 * (({ open: 0.8, managed: 1.2, closed: 0.6 })[m.pol]) * ({ birth: 1, resident: 0.9, descent: 0.75 })[m.cit || 'birth'] - rate * 0.4 - (m.prog === 'residents' ? 0.003 : m.prog === 'firstgen' ? 0.008 : 0)));
    m.nat += m.inW * 0.004; // naturalisations
    // economy: arrivals add workers (more once integrated); the skilled add research; the skilled leaving costs both
    const cap = n.cap; if (cap != null) S.prov.gdp[cap] *= 1 + (m.inW * (0.6 + m.integ) - m.outW * 0.5) / pop * 0.25;
    n.rp += (m.skIn * 0.00004 - m.skOut * 0.00006) * Math.sqrt(Math.max(1, n.tier === 1 ? 4 : 1));
    // remittances: the diaspora sends money home ($B a week), paid from the economies it lives in
    m.remIn = m.dia * 3800 / 1e9; n.money += m.remIn / 52;
    // costs: new arrivals need housing, language and schools at first; asylum seekers more
    n.money -= m.irrIn * 8e3 / 1e9 + m.inW * 2e3 / 1e9;
    // mood: change faster than the society can absorb sours the regions and labour, pleases business
    const shock = Math.max(0, rate - (TOL[W.codes[i]] ?? 0.006)) * 100 * (1.2 - m.integ); m.mood = +(m.mood * 0.9 + shock).toFixed(2);
    if (g) { if (m.mood > 0.3) { g.blocs.regions = clamp(g.blocs.regions - m.mood * 0.6); g.blocs.labor = clamp(g.blocs.labor - m.mood * 0.4); g.blocs.clergy = clamp(g.blocs.clergy - m.mood * 0.2); } if (m.inW > pop * 0.0001) g.blocs.business = clamp(g.blocs.business + 0.3); if (m.skOut > pop * 0.00002) g.blocs.youth = clamp(g.blocs.youth - 0.5); }
  }
  aiMigration(G); briefMigration(G);
}
function move(G, i, j, k) {
  const { S, W } = G; const src = W.coreProvs[i].filter(p => S.prov.o[p] === i).sort((a, b) => S.prov.pop[b] - S.prov.pop[a])[0];
  const dsts = W.coreProvs[j].filter(p => S.prov.o[p] === j).sort((a, b) => S.prov.gdp[b] - S.prov.gdp[a]).slice(0, 3); if (src == null || !dsts.length) return;
  const kk = Math.min(k, S.prov.pop[src] * 0.01); S.prov.pop[src] -= kk; for (const d of dsts) S.prov.pop[d] += kk / dsts.length;
}
// stability: a society unsettled by fast change, a country emptying out
export function migrationStab(G, i) { const m = migOf(G, i); if (!m) return 0; const pop = popOf(G, i); return -Math.min(8, Math.round(m.mood * 2 + Math.max(0, m.outW * 52 / pop - 0.01) * 200)); }

// ---- the computer ----
function aiMigration(G) {
  const { S, W } = G; const K = M(G);
  S.nations.forEach((n, i) => {
    if (!n.alive || i === S.player) return; const m = K.nat[i];
    if (m.mood > 1.5 && m.pol === 'open') m.pol = 'managed'; else if (m.mood > 2.5 && m.pol === 'managed' && n.lead?.type !== 'dove') m.pol = 'closed';
    // a rich destination under pressure pays the transit countries to hold migrants back
    if (m.mood > 1 && n.tier === 1 && n.money > 20 && G.rnd() < 0.05) { const r = ROUTES.find(x => x.to[W.codes[i]] && x.via.length); const t = r && W.cidx[r.via[0]]; if (t != null && t !== i && !(K.nat[t].deal[i] > S.t) && !dealProblem(G, i, t)) holdDeal(G, i, t); }
    // a hostile transit country with leverage may open its border toward a rival
    if ((n.lead?.type === 'hawk' || n.lead?.type === 'opportunist') && G.rnd() < 0.004) { const r = ROUTES.find(x => x.via.includes(W.codes[i])); const t = r && Object.keys(r.to).map(c => W.cidx[c]).find(j => j != null && G.op(i, j) < -30); if (t != null) openBorder(G, i, t); }
  });
}
function briefMigration(G) { /* items are produced on demand by migrationBrief */ }
export function migrationBrief(G) {
  const { S } = G; const P = S.player; const m = migOf(G, P); if (!m) return []; const out = []; const pop = popOf(G, P);
  if (m.inW * 52 > pop * 0.004) out.push({ cat: 'home', conf: 'moderate', src: 'Border agency', text: `About ${fmt(m.inW * 52)} people a year are arriving${m.irrIn > m.inW * 0.3 ? `, ${Math.round(m.irrIn / m.inW * 100)}% of them irregularly` : ''}. Integration ${Math.round(m.integ * 100)}%.` });
  if (m.mood > 0.5) out.push({ cat: 'home', conf: 'moderate', src: 'Interior ministry', text: 'Communities say change is coming faster than they can absorb it. The regions and labour are turning.' });
  if (m.skOut * 52 > pop * 0.0005) out.push({ cat: 'home', conf: 'moderate', src: 'Education ministry', text: `Brain drain: about ${fmt(m.skOut * 52)} doctors, engineers and graduates leave each year.` });
  for (const [t, until] of Object.entries(M(G).nat).flatMap(([j, x]) => Object.entries(x.opened).filter(([d, u]) => +d === P && u > S.t).map(([d, u]) => [+j, u]))) out.push({ cat: 'intel', conf: 'high', src: 'Border agency', text: `${nm(G, t)} is waving migrants toward our border to pressure us.` });
  return out;
}
const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + ' million' : n >= 1e3 ? Math.round(n / 1e3) + ',000' : String(Math.round(n));

// ---- levers ----
export function setPolicy(G, i, k, v) {
  const m = migOf(G, i); const g = G.S.nations[i].gov; const was = m[k];
  if (k === 'pol' && POLICY[v]) { m.pol = v; if (g && v !== was) { const d = ['closed', 'managed', 'open'].indexOf(v) - ['closed', 'managed', 'open'].indexOf(was); g.blocs.business = clamp(g.blocs.business + 4 * d); g.blocs.regions = clamp(g.blocs.regions - 4 * d); g.blocs.youth = clamp(g.blocs.youth + 2 * d); g.blocs.labor = clamp(g.blocs.labor - 2 * d); } }
  else if (k === 'asy' && ASYLUM[v]) { m.asy = v; if (v !== was) for (let j = 0; j < G.W.N; j++) if (j !== i && G.S.nations[j].gov?.regime === 'democracy') G.addOp?.(j, i, v === 'restrictive' ? -2 : v === 'generous' ? 2 : 0); }
  else if (k === 'prog' && (v === 'residents' || v === 'firstgen')) { if (was === v) return { ok: true }; return removalDrive(G, i, v); }
  else if (k === 'prog' && PROGRAMS[v]) { m.prog = v === 'amnesty' ? 'none' : v; if (v === 'amnesty') { m.amnestyT = G.S.t + 24 * 365; if (g) { g.blocs.business = clamp(g.blocs.business + 5); g.blocs.regions = clamp(g.blocs.regions - 8); g.blocs.youth = clamp(g.blocs.youth + 5); } }
    if (v === 'deport' && was !== 'deport' && g) { g.blocs.regions = clamp(g.blocs.regions + 6); g.blocs.business = clamp(g.blocs.business - 6); g.blocs.media = clamp(g.blocs.media - 4); for (let j = 0; j < G.W.N; j++) if (j !== i && G.S.nations[j].gov?.regime === 'democracy') G.addOp?.(j, i, -2); } }
  else if (k === 'cit' && CITIZEN[v]) return changeCitizenship(G, i, v);
  else if (k === 'quota') m.quota = Math.max(0, Math.min(500000, +v || 0));
  return { ok: true };
}
// pay a transit country to hold migrants back for a year
export function dealProblem(G, a, t) { const cost = dealCost(G, a, t); if (a === t) return 'That is you'; if (G.atWar(a, t)) return 'You are at war'; if (M(G).nat[t].deal[a] > G.S.t) return 'A deal is already in force'; if (G.op(t, a) < -20) return `${nm(G, t)} won't deal with you`; if (G.S.nations[a].money < cost) return `Needs $${cost.toFixed(1)}B`; return null; }
export const dealCost = (G, a, t) => Math.max(1, Math.round(Math.sqrt(popOf(G, t) / 1e6) * 0.8 * 10) / 10);
export function holdDeal(G, a, t) {
  const why = dealProblem(G, a, t); if (why) return { ok: false, msg: why }; const cost = dealCost(G, a, t);
  G.S.nations[a].money -= cost; G.S.nations[t].money += cost; M(G).nat[t].deal[a] = G.S.t + 24 * 365; G.addOp?.(t, a, 10);
  addNews(G.S, { kind: 'diplo', a, b: t, head: `${nm(G, a)} pays ${nm(G, t)} to hold migrants back`, text: `$${cost}B for a year of tighter borders and camps. Critics call it outsourcing the problem.` });
  return { ok: true, msg: `${nm(G, t)} will hold migrants bound for you for a year ($${cost}B): crossings through it fall sharply.` };
}
// open your border toward a target: migrants are waved through for 60 days (pressure, at a cost in reputation)
export function openProblem(G, a, t) { if (a === t) return 'That is you'; if (M(G).nat[a].opened[t] > G.S.t) return 'Already open toward them'; if (!ROUTES.some(r => r.via.includes(G.W.codes[a]) || r.from.includes(G.W.codes[a]))) return 'No migration route runs through your country'; return null; }
export function openBorder(G, a, t) {
  const why = openProblem(G, a, t); if (why) return { ok: false, msg: why };
  M(G).nat[a].opened[t] = G.S.t + 24 * 60; G.addOp?.(t, a, -30); for (let j = 0; j < G.W.N; j++) if (j !== a && j !== t) G.addOp?.(j, a, -3);
  addNews(G.S, { kind: 'diplo', a, b: t, head: `${nm(G, a)} opens the way to ${nm(G, t)}`, text: `Border guards in ${nm(G, a)} wave migrants toward ${nm(G, t)}. ${nm(G, t)} calls it a hybrid attack.` });
  if (t === G.S.player) addLog(G.S, 'war', `${nm(G, a)} is using migrants against us: they are being waved toward our border.`);
  return { ok: true, msg: `For 60 days your border guards wave migrants toward ${nm(G, t)}. ${nm(G, t)}'s opinion of you −30, the world's −3.` };
}
// take refugees off an overburdened host's hands
export function takeRefugees(G, a, host, k, ref) {
  const { S } = G; const H = ref; const from = H[host]; if (!from) return { ok: false, msg: 'They shelter no refugees' };
  let left = k; for (const o of Object.keys(from)) { const x = Math.min(left, from[o]); from[o] -= x; left -= x; if (from[o] <= 0) delete from[o]; if (!left) break; }
  const moved = k - left; if (!moved) return { ok: false, msg: 'Nothing to take' };
  const cap = S.nations[host].cap, mine = S.nations[a].cap; S.prov.pop[cap] = Math.max(0, S.prov.pop[cap] - moved); S.prov.pop[mine] += moved;
  M(G).nat[a].irrIn += 0; M(G).nat[a].inW += moved; S.nations[a].money -= moved * 10e3 / 1e9; G.addOp?.(host, a, 12); for (let j = 0; j < G.W.N; j++) if (j !== a && j !== host) G.addOp?.(j, a, 1);
  const g = S.nations[a].gov; if (g) g.blocs.regions = clamp(g.blocs.regions - 3);
  return { ok: true, msg: `Resettled ${fmt(moved)} refugees from ${nm(G, host)}. ${nm(G, host)} is grateful (+12); some at home grumble.` };
}
// asylum rules decide whether a country takes in people fleeing war next door
export const asylumAccepts = (G, host) => { const m = migOf(G, host); if (!m) return 1; return ({ generous: 1, standard: 0.8, restrictive: 0.3 })[m.asy]; };

// ---- citizenship law ----
// changing who is a citizen at birth. Where it is in the constitution (the US 14th Amendment, Canada, Mexico, Brazil,
// Argentina) a democracy must win in the courts first: the change is pending for six months and may be struck down.
// Most of the world gives citizenship by descent or residence, so abroad it barely registers; at home it splits the blocs.
export function changeCitizenship(G, i, v) {
  const { S, W } = G; const m = migOf(G, i); const g = S.nations[i].gov; if (m.cit === v) return { ok: false, msg: 'That is already the law' };
  if (m.citPending) return { ok: false, msg: 'A change is already before the courts' };
  const tighter = ['birth', 'resident', 'descent'].indexOf(v) > ['birth', 'resident', 'descent'].indexOf(m.cit);
  if (g) { const d = tighter ? 1 : -1; g.blocs.regions = clamp(g.blocs.regions + 4 * d); g.blocs.clergy = clamp(g.blocs.clergy + 2 * d); g.blocs.media = clamp(g.blocs.media - 4 * d); g.blocs.youth = clamp(g.blocs.youth - 4 * d); g.blocs.business = clamp(g.blocs.business - 2 * d); }
  const court = CONSTITUTIONAL.includes(W.codes[i]) && (g?.regime === 'democracy' || g?.regime === 'hybrid');
  if (court) { m.citPending = { to: v, t: S.t + 24 * 180 }; addNews(S, { kind: 'politics', a: i, head: `${nm(G, i)} moves to change birthright citizenship`, text: `The change runs against the constitution as the courts have read it. Legal challenges were filed within hours; a final ruling is expected in about six months.` });
    return { ok: true, msg: `Citizenship by birth: ${CITIZEN[v]}. It is in the constitution, so the courts will rule within about six months. They may strike it down.` }; }
  m.cit = v; addNews(S, { kind: 'politics', a: i, head: `${nm(G, i)} changes its citizenship law`, text: `Citizenship by birth: ${CITIZEN[v].toLowerCase()}.` });
  return { ok: true, msg: `Citizenship by birth is now: ${CITIZEN[v]}. Abroad few notice${tighter ? ': most of the world already works this way' : ''}. At home ${tighter ? 'the regions approve; the media and the young don\'t' : 'the media and the young approve; the regions don\'t'}.` };
}
function settleCitizenship(G, i) {
  const { S } = G; const m = migOf(G, i); const g = S.nations[i].gov; const want = m.citPending.to; m.citPending = null;
  const just = g?.cabinet?.justice; const odds = 0.35 + (just && ['hardliner', 'hawk'].includes(just.out) ? 0.2 : 0) + (g ? (g.approval - 50) / 200 : 0) + (g?.regime === 'hybrid' ? 0.3 : 0);
  if (G.rnd() < odds) { m.cit = want; addNews(S, { kind: 'politics', a: i, head: `Courts uphold ${nm(G, i)}'s new citizenship law`, text: `Citizenship by birth is now: ${CITIZEN[want].toLowerCase()}.` }); if (i === S.player) addLog(S, 'diplo', `The courts upheld the citizenship change: ${CITIZEN[want]}.`); }
  else { if (g) { g.legit = Math.max(0, g.legit - 3); g.blocs.regions = clamp(g.blocs.regions - 3); } addNews(S, { kind: 'politics', a: i, head: `Courts strike down ${nm(G, i)}'s citizenship change`, text: 'The ruling keeps the existing law. The government vows to try again.' }); if (i === S.player) addLog(S, 'war', 'The courts struck down the citizenship change: the old law stands.'); }
}
// removal drives beyond the undocumented: legal residents, then foreign-born citizens. The second is extreme almost
// everywhere: in a democracy the courts are likely to stop it, and the world reacts like it does to persecution.
function removalDrive(G, i, v) {
  const { S, W } = G; const m = migOf(G, i); const g = S.nations[i].gov; const n = S.nations[i];
  const origins = [...new Set(ROUTES.filter(r => r.to[W.codes[i]]).flatMap(r => r.from))].map(c => W.cidx[c]).filter(j => j != null && j !== i);
  const demo = j => S.nations[j].gov?.regime === 'democracy';
  if (v === 'firstgen' && g?.regime === 'democracy' && G.rnd() < 0.7) {
    if (g) { g.legit = Math.max(0, g.legit - 4); g.blocs.media = clamp(g.blocs.media - 6); }
    addNews(S, { kind: 'politics', a: i, head: `Courts block ${nm(G, i)}'s plan to strip citizenship`, text: 'Judges ruled that citizens cannot be stripped of citizenship and expelled for where they were born.' });
    return { ok: false, msg: 'The courts blocked it: in a democracy, citizens cannot be stripped of citizenship for where they were born. A less democratic system (Government tab) would not stop you.' };
  }
  m.prog = v; const heavy = v === 'firstgen' ? 2 : 1;
  if (g) { g.blocs.business = clamp(g.blocs.business - 12 * heavy); g.blocs.media = clamp(g.blocs.media - 8 * heavy); g.blocs.youth = clamp(g.blocs.youth - 6 * heavy); g.blocs.regions = clamp(g.blocs.regions + 6); g.blocs.labor = clamp(g.blocs.labor + 2); g.blocs.security = clamp(g.blocs.security + 3); }
  n.stab = Math.max(0, n.stab - 4 * heavy);
  for (const j of origins) G.addOp?.(j, i, -15 * heavy);
  for (let j = 0; j < W.N; j++) if (j !== i && demo(j)) G.addOp?.(j, i, -4 * heavy);
  addNews(S, { kind: 'politics', a: i, head: v === 'firstgen' ? `${nm(G, i)} begins stripping and expelling foreign-born citizens` : `${nm(G, i)} begins removing legal residents`, text: v === 'firstgen' ? 'Human rights groups and many governments condemn it. Neighbours brace for arrivals.' : 'Residents without citizenship, some here for decades, are losing their status. Their home countries protest.' });
  return { ok: true, msg: v === 'firstgen' ? `Foreign-born citizens are being stripped of citizenship and removed (about 0.8% a week). Business, the media and the young turn on you, their home countries are furious (−30) and the democracies condemn it (−8).` : `Non-citizen residents are losing their status and being removed (about 1.2% a week, plus the undocumented). Business and the media turn on you; their home countries protest (−15) and the democracies frown (−4).` };
}
