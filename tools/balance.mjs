// Headless balance harness: node tools/balance.mjs [days=365] [seed=1] [player=ISL] [scenario-json]
// Plays the world with no player input (a quiet player nation) and prints macro statistics as JSON:
// wars, conquest, collapse, growth by income tier, stability, treasuries, debt, armies, events.
import fs from 'fs';
import { buildWorld, createGame } from '../game/js/state.js';
import { makeG, advance, nationStrength } from '../game/js/sim.js';
import { nationStats } from '../game/js/stats.js';

const days = +(process.argv[2] || 365), seed = +(process.argv[3] || 1), player = process.argv[4] || 'ISL';
const scn = process.argv[5] ? JSON.parse(process.argv[5]) : null;
const W = buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json', import.meta.url))));
const S = createGame(W, player, seed, scn); const G = makeG(W, S);
const med = a => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
const r2 = x => Math.round(x * 100) / 100;
const st0 = nationStats(G); const o0 = S.prov.o.slice(); const mil0 = S.nations.map((n, i) => nationStrength(G, i)); const stab0 = S.nations.map(n => n.stab);
const counts = { wars: 0, peace: 0, nuclear: 0, events: 0, revolutions: 0, elections: 0 };
const t0 = Date.now(); const timeline = [];
for (let d = 1; d <= days; d++) {
  const n0 = (S.news || []).length; const last = S.news?.at(-1);
  advance(G, 24);
  const fresh = (S.news || []).filter(n => n.t > S.t - 24);
  for (const n of fresh) {
    if (n.kind === 'war' && / declares war on /.test(n.head)) counts.wars++;
    if (n.kind === 'peace') counts.peace++;
    if (n.kind === 'nuclear') counts.nuclear++;
    if (n.kind === 'event') counts.events++;
    if (n.kind === 'politics' && /^Revolution/.test(n.head)) counts.revolutions++;
  }
  if (d % 30 === 0) timeline.push({ d, wars: S.wars.length, dead: S.nations.filter(n => !n.alive).length, moved: S.prov.o.filter((o, p) => o !== o0[p]).length });
}
const st1 = nationStats(G); const alive = S.nations.map((n, i) => i).filter(i => S.nations[i].alive);
const byTier = {};
for (const i of alive) { const t = S.nations[i].tier; const b = byTier[t] ||= { n: 0, growth: [], stab: [], cash: [], mil: [], debt: [] };
  b.n++; b.growth.push(st1.gdp[i] / Math.max(1e-9, st0.gdp[i]) - 1); b.stab.push(S.nations[i].stab); b.cash.push(S.nations[i].money / Math.max(0.01, st1.gdp[i])); b.mil.push(nationStrength(G, i) / Math.max(0.1, mil0[i])); b.debt.push((S.nations[i].debt || 0) / Math.max(0.01, st1.gdp[i])); }
const tiers = Object.fromEntries(Object.entries(byTier).map(([t, b]) => [t, { n: b.n, gdpGrowth: r2(med(b.growth)), stab: Math.round(med(b.stab)), cashToGDP: r2(med(b.cash)), milGrowth: r2(med(b.mil)), debtToGDP: r2(med(b.debt)), inDebt: b.debt.filter(x => x > 0.01).length }]));
const conq = {}; for (let p = 0; p < W.P; p++) if (S.prov.o[p] !== o0[p] && S.prov.o[p] != null) conq[W.codes[S.prov.o[p]]] = (conq[W.codes[S.prov.o[p]]] || 0) + 1;
const out = {
  days, seed, player, scn: S.scn, msPerDay: Math.round((Date.now() - t0) / days),
  counts, activeWars: S.wars.length, dead: S.nations.map((n, i) => n.alive ? null : W.codes[i]).filter(Boolean),
  provincesMoved: S.prov.o.filter((o, p) => o !== o0[p]).length, topConquerors: Object.entries(conq).sort((a, b) => b[1] - a[1]).slice(0, 8),
  stabLow: alive.filter(i => S.nations[i].stab < 25).length, stabMeanChange: Math.round(alive.reduce((t, i) => t + S.nations[i].stab - stab0[i], 0) / alive.length),
  defaults: S.nations.filter(n => n.defaulted > 0).length, imf: S.nations.filter(n => n.imf).length,
  worldGDPGrowth: r2(st1.gdp.reduce((a, b) => a + b, 0) / st0.gdp.reduce((a, b) => a + b, 0) - 1),
  tiers, timeline,
};
console.log(JSON.stringify(out));
