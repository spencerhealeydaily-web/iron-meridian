// Deeper economy and daily life (no DOM; runs in Node). ROADMAP_STATECRAFT.md Phase 25, DESIGN.md "Daily life".
// - Inflation and interest rates, set by a central bank that is independent (it follows inflation) or captured (you
//   set the rate; cheap money now, inflation later). Unemployment, inequality, strikes and cost-of-living protests.
// - Prices people feel: energy (world oil, shortages, subsidies), food (droughts, war, sanctions, subsidies) and
//   housing (growth, arrivals, rates, the housing law). Together with inflation they make a cost-of-living index
//   that feeds approval and stability directly.
// - Public health: hospital capacity and health funding; pandemic policy (lockdown, closed borders, vaccination
//   drives); overdoses come from crime.js.
// - Corruption (crime.js's corruption level): officials skim and contracts go to cronies. An anti-corruption drive can
//   be genuine or a cover for purging rivals.
// Figures are approximate starting points (late 2026), not live data.
import { addLog, addNews } from './state.js';
import { displacedPts, ubiRelief, frOf } from './frontier.js';

const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
// approval changes that last: publicApproval (government.js) adds g.amod, which fades about 10% a week
const bumpApproval = (g, d) => { if (!g) return; g.approval = clamp(g.approval + d); g.amod = Math.max(-40, Math.min(40, (g.amod || 0) + d)); };
const E = G => G.S.econ;
const WEEK = 24 * 7;
const INFL0 = { 1: 2.6, 2: 3, 3: 4.5, 4: 7, 5: 11 };
const INFL_X = { VEN: 120, ARG: 35, TUR: 38, IRN: 35, ZWE: 50, LBN: 30, EGY: 22, NGA: 24, PAK: 12, SDN: 90, SSD: 70, MMR: 25, ETH: 20, GHA: 18, RUS: 8, UKR: 10, HTI: 25, SYR: 40, YEM: 25, MWI: 25, AGO: 20, JPN: 2.2, CHN: 0.8, CHE: 1, SAU: 2, BRA: 5, IND: 4, COL: 5, MEX: 4.2 };
const UNEMP0 = { 1: 4.5, 2: 5.5, 3: 7.5, 4: 9, 5: 11 };
const UNEMP_X = { ESP: 11, GRC: 9.5, ZAF: 32, ITA: 6.5, FRA: 7.4, USA: 4.3, DEU: 3.4, JPN: 2.5, MEX: 2.7, BRA: 6.6, IND: 7.8, TUR: 8.6, IRN: 8, EGY: 6.5, NGA: 5, ARG: 7.5, COL: 9, CHN: 5.1, KOR: 2.8, RUS: 2.4, POL: 2.9, NLD: 3.8, GBR: 4.8, SAU: 3.5 };
const GINI_X = { ZAF: 63, BRA: 52, COL: 54, MEX: 44, USA: 41, GBR: 33, DEU: 31, FRA: 31, SWE: 29, NOR: 27, DNK: 28, FIN: 27, JPN: 33, KOR: 31, CHN: 37, IND: 33, RUS: 36, TUR: 44, SAU: 46, NGA: 35, ARG: 42, CHL: 43, ISR: 38, AUS: 34, CAN: 32, ITA: 35, ESP: 34, POL: 29, UKR: 26, EGY: 32, IRN: 40 };
const GINI_SUB = { 'South America': 47, 'Central America': 48, Caribbean: 44, 'Southern Africa': 56, 'Eastern Africa': 42, 'Middle Africa': 43, 'Western Africa': 39, 'Northern Africa': 34, 'Western Asia': 38, 'Southern Asia': 34, 'South-Eastern Asia': 38, 'Eastern Asia': 34, 'Central Asia': 32, 'Eastern Europe': 32, 'Northern Europe': 29, 'Western Europe': 30, 'Southern Europe': 33 };
const CAPTURED = ['TUR', 'VEN', 'ARG', 'IRN', 'ZWE', 'SDN', 'SSD', 'MMR', 'PRK', 'SYR', 'BLR', 'LBN', 'HTI'];
export const CB = { indep: 'Independent central bank', captured: 'Central bank under government control' };
export const POLICIES = { lock: { none: 'Open', lockdown: 'Lockdown' } };
export const DRIVES = { genuine: 'Genuine anti-corruption drive', purge: 'Anti-corruption drive as a purge of rivals' };

export function initLiving(G) {
  const { S, W } = G; if (S.econ) return false;
  const nat = S.nations.map((n, i) => {
    const c = W.codes[i]; const ctry = W.countries[c] || {}; const infl = INFL_X[c] ?? INFL0[n.tier] ?? 6; const unemp = UNEMP_X[c] ?? UNEMP0[n.tier] ?? 8;
    const reg = n.gov?.regime; const cb = CAPTURED.includes(c) || reg === 'junta' || (reg === 'autocracy' && n.tier >= 3) ? 'captured' : 'indep';
    const ineq = GINI_X[c] ?? GINI_SUB[ctry.sub] ?? 38;
    return { infl, base: INFL_X[c] ? infl * 0.85 : INFL0[n.tier] ?? 6, rate: clamp(infl + (cb === 'indep' ? 1.5 : -1), 0, 80), cb, unemp, nat: unemp, ineq, ineq0: ineq, energy: 100, food: 100, house: 100, subs: { energy: 0, food: 0 }, health: 0, lock: 'none', border: false, vacc: 0, strike: 0, drive: null, driveCool: 0, growth: 0, gdpPrev: 0, col: 0 };
  });
  S.econ = { nat }; return true;
}
export const econOf = (G, i) => E(G)?.nat[i];
const neutral = e => e.base + 1.5;
// pain from prices people pay (0..60)
export function costOfLiving(e) { return clamp(Math.max(0, e.infl - 3) * 1.1 + Math.max(0, e.energy - 100) * 0.25 + Math.max(0, e.food - 100) * 0.35 * (e.poor ? 1.7 : 1) + Math.max(0, e.house - 100) * 0.15, 0, 60); } // where food is half the household budget, bread prices topple governments
// income multiplier: tight money, high inflation, strikes, lockdowns
export function livingMult(G, i) { const e = econOf(G, i); if (!e) return 1; const tx = G.S.terror?.nat?.[i]?.shock; const terror = tx && tx.until > G.S.t ? tx.m : 0; return Math.max(0.5, 1 - Math.max(0, e.rate - neutral(e)) * 0.004 - Math.max(0, e.infl - 10) * 0.002 - (e.strike > G.S.t ? 0.06 : 0) - (e.lock === 'lockdown' ? 0.07 : 0) - terror); } // terror: tourists and investors stay away for a while
export function livingStab(G, i) { const e = econOf(G, i); if (!e) return 0; return -Math.round(e.col / 6) - Math.round(Math.max(0, e.unemp - e.nat) * 0.6) - (e.strike > G.S.t ? 3 : 0); }
export function livingApproval(G, i) { const e = econOf(G, i); if (!e) return 0; return -e.col * 0.25 - Math.max(0, e.unemp - e.nat) * 0.8 * (1 - ubiRelief(G, i)) + (e.drive?.k === 'genuine' && e.drive.until > G.S.t ? 3 : 0); }
// pandemic damage multiplier for events.js: lockdowns, health funding and vaccination drives soften it
export function pandemicFactor(G, i) { const e = econOf(G, i); if (!e) return 1; return (e.lock === 'lockdown' ? 0.45 : 1) * (1 - e.health * 0.12) * (e.vacc > G.S.t ? 0.6 : 1); }
export const closedBorders = (G, i) => !!econOf(G, i)?.border;

export function weeklyLiving(G, ctx = {}) {
  const { S, W } = G; const K = E(G); if (!K) return;
  const oilIdx = (S.mkt?.p?.oil ?? 0.003) / 0.003; const dis = S.ev?.dis || [];
  for (let i = 0; i < W.N; i++) {
    const n = S.nations[i]; const e = K.nat[i]; if (!n.alive) continue; const g = n.gov; const laws = S.soc?.nat[i]?.laws || {};
    const gdp = n._gdpNow || 0; e.growth = e.gdpPrev ? clamp(gdp / e.gdpPrev - 1, -0.05, 0.05) : 0; e.gdpPrev = gdp; const yrGrowth = e.growth * 52 * 100;
    const wars = S.wars.filter(w => w[0] === i || w[1] === i).length; const sanc = (S.sanctions || []).filter(s => s[1] === i).length; const strangled = (S.interv?.swift || []).some(s => s[1] === i);
    // inflation
    e.poor = n.tier >= 3;
    const tgt = e.base + Math.max(0, 35 - n.stab) * 0.08 + 4 * (oilIdx - 1) + 1.5 * Math.min(wars, 3) + 1.5 * Math.min(sanc, 4) + (strangled ? 6 : 0) + (n.money < 0 ? 4 : 0) + (n.defaulted > S.t ? 10 : 0) - clamp(0.6 * (e.rate - neutral(e)), -10, 10) + (e.strike > S.t ? 0.5 : 0);
    e.infl = clamp(e.infl + (tgt - e.infl) * 0.08, -2, 500);
    // the central bank
    if (e.cb === 'indep') e.rate = clamp(e.rate + (e.infl + 1.5 - e.rate) * 0.25, 0, 80);
    else if (i !== S.player) e.rate = clamp(e.rate + (Math.max(0, e.infl - 4) - e.rate) * 0.2, 0, 80); // a captured bank keeps money cheap
    // jobs and inequality
    e.gT = e.gT == null ? yrGrowth : e.gT + (yrGrowth - e.gT) * 0.03; // growth against its own trend
    const uT = e.nat + clamp(0.3 * (e.rate - neutral(e)), -2, 4) - clamp(yrGrowth - e.gT, -10, 10) * 0.35 + (e.strike > S.t ? 0.5 : 0) + (e.lock === 'lockdown' ? 3 : 0) - (wars ? 0.5 : 0) + (strangled ? 2 : 0) + displacedPts(G, i) * 0.6; // automation: displaced workers, net of new kinds of work
    e.unemp = clamp(e.unemp + (uT - e.unemp) * 0.1, 0.5, 45);
    const iT = e.ineq0 + (laws.tax === 'low' ? 2 : laws.tax === 'high' ? -2 : 0) + (laws.wage === 'high' ? -1.5 : laws.wage === 'none' ? 1.5 : 0) - ((n.budget?.wel ?? 0.08) - 0.08) * 40 + (S.crime?.nat?.[i]?.corr || 0) * 6 + (frOf(G, i)?.auto || 0) * 0.12 + (frOf(G, i)?.augment || 0) * 1.5 - (frOf(G, i)?.ubi || 0) * 4 - (frOf(G, i)?.robotax || 0) * 2; // automation rewards the owners of capital
    e.ineq = clamp(e.ineq + (iT - e.ineq) * 0.01, 20, 70);
    // prices
    const eT = 100 * (0.6 + 0.4 * oilIdx) * (1 + (n.short || 0) * 0.5) * (laws.energy === 'green' ? 1.05 : 1) - e.subs.energy * 12;
    e.energy = e.energy + (eT - e.energy) * 0.2;
    const drought = dis.some(d => d.i === i && d.kind === 'drought' && d.until > S.t) ? 15 : 0;
    const fT = 100 * (1 + Math.max(0, e.infl - 3) / 150) * (wars ? 1.05 : 1) * Math.pow(1.04, Math.min(sanc, 4)) + drought - e.subs.food * 12;
    e.food = e.food + (fT - e.food) * 0.15;
    const m = S.migr?.nat?.[i]; const pop = W.coreProvs[i].reduce((t, p) => t + (S.prov.o[p] === i ? S.prov.pop[p] : 0), 0) || 1;
    const arrivals = m ? m.inW * 52 / pop * 1000 : 0; // per thousand people a year
    const hT = 100 + arrivals * 2 + Math.max(0, yrGrowth - (e.gT ?? 0)) * 3 - (laws.housing === 'subsidised' ? 5 : laws.housing === 'rentcap' ? 10 : 0) - clamp((e.rate - neutral(e)) * 1.5, -8, 15);
    e.house = clamp(e.house + (hT - e.house) * 0.02, 60, 200);
    e.col = costOfLiving(e);
    // subsidies and health funding cost money; lockdowns cost output (livingMult)
    const inc = G._inc?.[i] || 0; n.money -= inc * 7 * ((e.subs.energy + e.subs.food) * 0.015 + e.health * 0.01);
    // strikes and cost-of-living protests
    if (g && e.strike <= S.t && g.blocs.labor < 40 && e.col > 10 && G.rnd() < 0.03 * e.col / 15) {
      e.strike = S.t + WEEK * (2 + Math.floor(G.rnd() * 2)); addNews(S, { kind: 'politics', a: i, head: `General strike in ${nm(G, i)}`, text: `Unions walk out over ${e.infl > 8 ? 'prices' : 'wages'}. Ports, rail and factories stop.` });
      if (i === S.player) addLog(S, 'war', `General strike: income −6% for two or three weeks. Labour wants relief on prices or wages (Economy tab, or the minimum wage in Laws and society).`);
    }
    if (e.col > 22 && G.rnd() < 0.03 * e.col / 25) ctx.protest?.(i, false);
    // the economy moves politics: joblessness and prices turn labour and the young; corruption eats trust
    if (g) { const jobless = Math.max(0, e.unemp - e.nat - 1); if (jobless || e.col > 15) { g.blocs.labor = clamp(g.blocs.labor - jobless * 0.15 - Math.max(0, e.col - 15) * 0.02); g.blocs.youth = clamp(g.blocs.youth - jobless * 0.1); } else { g.blocs.labor = clamp(g.blocs.labor + 0.1); } if (e.infl > 15) g.blocs.business = clamp(g.blocs.business - 0.2); }
    { const v = S.soc?.nat[i]?.val; const cr = S.crime?.nat?.[i]?.corr || 0; if (v && cr > 0.25) v.trust = clamp(v.trust - (cr - 0.25) * 0.08); }
    // corruption drives
    const c = S.crime?.nat?.[i];
    if (e.drive && e.drive.until > S.t && c) { const d = e.drive.k === 'genuine' ? 0.012 : 0.003; c.corrAdj = Math.max(-0.3, (c.corrAdj || 0) - d); c.corr = Math.max(0, c.corr - d); }
    if (c && c.corr > 0.3 && g) g.blocs.business = clamp(g.blocs.business + 0.15); // contracts to cronies keep some of business happy
    // AI: a bad cost-of-living crisis gets subsidies; lockdowns in a pandemic
    if (i !== S.player) { if (e.col > 25 && e.subs.food < 1 && n.money > inc * 30) e.subs.food = 1; const pan = S.ev?.pan; e.lock = pan && pan.hit.includes(i) && n.tier <= 3 && G.rnd() < 0.5 ? 'lockdown' : pan && pan.hit.includes(i) ? e.lock : 'none'; }
  }
}

// ---- the player's levers ----
export function setLiving(G, i, k, v) {
  const e = econOf(G, i); const { S } = G; const n = S.nations[i]; const g = n.gov;
  if (k === 'cb') { if (!CB[v] || v === e.cb) return { ok: false, msg: 'No change' }; e.cb = v; if (g) { g.blocs.business = clamp(g.blocs.business + (v === 'indep' ? 6 : -8)); } if (v === 'captured') for (let j = 0; j < G.W.N; j++) if (j !== i && S.nations[j].gov?.regime === 'democracy') G.addOp(j, i, -1);
    return { ok: true, msg: v === 'indep' ? 'The central bank is independent again: it will set rates to bring inflation down. Markets approve.' : 'The central bank now answers to you. Markets are nervous: rates are yours to set.' }; }
  if (k === 'rate') { if (e.cb !== 'captured') return { ok: false, msg: 'The central bank is independent' }; e.rate = clamp(+v, 0, 80); return { ok: true }; }
  if (k === 'subE' || k === 'subF') { const key = k === 'subE' ? 'energy' : 'food'; e.subs[key] = Math.max(0, Math.min(2, +v)); return { ok: true }; }
  if (k === 'health') { e.health = Math.max(0, Math.min(2, +v)); return { ok: true }; }
  if (k === 'lock') { if (!POLICIES.lock[v]) return { ok: false, msg: 'No such policy' }; e.lock = v; if (g && v === 'lockdown') { g.blocs.business = clamp(g.blocs.business - 6); g.blocs.youth = clamp(g.blocs.youth - 3); } return { ok: true, msg: v === 'lockdown' ? 'Lockdown: the pandemic does far less damage, but output falls 7% and business is unhappy.' : 'The country reopens.' }; }
  if (k === 'border') { e.border = !!v; if (v) for (const j of G.neighbors?.(i) || []) G.addOp(j, i, -2); return { ok: true, msg: v ? 'Borders closed to travel: the pandemic is much less likely to reach us.' : 'Borders reopened.' }; }
  if (k === 'vacc') { const cost = Math.max(0.5, (G._inc?.[i] || 0.2) * 10); if (n.money < cost) return { ok: false, msg: `Needs $${cost.toFixed(1)}B` }; if (!S.ev?.pan) return { ok: false, msg: 'There is no pandemic' }; if (!n.techs.includes('med1')) return { ok: false, msg: 'Needs Medicine research' }; n.money -= cost; e.vacc = S.t + 24 * 120; return { ok: true, msg: `Vaccination drive: $${cost.toFixed(1)}B. The pandemic does 40% less damage for four months.` }; }
  return { ok: false, msg: 'No such setting' };
}
export function driveProblem(G, i, k) { const e = econOf(G, i); if (!DRIVES[k]) return 'No such drive'; if (e.drive?.until > G.S.t) return 'A drive is already under way'; if (e.driveCool > G.S.t) return 'Too soon after the last one'; return null; }
export function corruptionDrive(G, i, k) {
  const why = driveProblem(G, i, k); if (why) return { ok: false, msg: why }; const { S, W } = G; const e = econOf(G, i); const g = S.nations[i].gov;
  e.drive = { k, until: S.t + WEEK * 26 }; e.driveCool = S.t + 24 * 365;
  if (g) { if (k === 'genuine') { g.blocs.business = clamp(g.blocs.business - 6); g.blocs.regions = clamp(g.blocs.regions - 4); g.legit = Math.min(100, g.legit + 3); }
    else { g.blocs.security = clamp(g.blocs.security + 6); g.blocs.regions = clamp(g.blocs.regions - 8); g.blocs.media = clamp(g.blocs.media - 4); g.purgedRivals = S.t + WEEK * 52; g.legit = Math.max(0, g.legit + (g.regime === 'democracy' ? -4 : 2)); for (let j = 0; j < W.N; j++) if (j !== i && S.nations[j].gov?.regime === 'democracy') G.addOp(j, i, -2); } }
  addNews(S, { kind: 'politics', a: i, head: k === 'genuine' ? `${nm(G, i)} launches an anti-corruption drive` : `Arrests of ${nm(G, i)}'s officials: anti-corruption or a purge?`, text: k === 'genuine' ? 'Prosecutors are given a free hand; ministers and governors are under investigation.' : 'Most of those arrested happen to be the leader\'s rivals.' });
  return { ok: true, msg: k === 'genuine' ? 'A genuine drive: corruption falls over six months. Business and the regional bosses are nervous.' : 'Your rivals are behind bars; the security services are pleased. Corruption barely changes.' };
}
export function livingBrief(G) {
  const { S } = G; const P = S.player; const e = econOf(G, P); if (!e) return []; const out = [];
  if (e.col > 15) out.push({ cat: 'econ', conf: 'high', src: 'Statistics office', text: `Cost of living is biting: inflation ${e.infl.toFixed(1)}%, energy ${Math.round(e.energy - 100) >= 0 ? '+' : ''}${Math.round(e.energy - 100)}%, food ${Math.round(e.food - 100) >= 0 ? '+' : ''}${Math.round(e.food - 100)}%, housing ${Math.round(e.house - 100) >= 0 ? '+' : ''}${Math.round(e.house - 100)}% (Economy tab).` });
  if (e.unemp > e.nat + 2) out.push({ cat: 'econ', conf: 'high', src: 'Statistics office', text: `Unemployment has risen to ${e.unemp.toFixed(1)}%.` });
  if (e.cb === 'captured' && e.infl > 15) out.push({ cat: 'econ', conf: 'moderate', src: 'Finance ministry', text: `Inflation is ${e.infl.toFixed(0)}% and the rate only ${e.rate.toFixed(1)}%. Raising rates would cost jobs now and save them later.` });
  return out;
}
