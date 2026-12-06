// Statistics (no DOM; runs in Node). DESIGN.md "Statistics".
// Current national figures and rankings (GDP, military power, territory, population)
// and a weekly history of them for every nation, thinned as it grows so saves stay small.
import { UNITS } from './data.js';

export const METRICS = {
  gdp: { name: 'GDP', unit: '$B', fmt: x => x >= 1000 ? `$${(x / 1000).toFixed(2)}T` : `$${x.toFixed(x < 10 ? 2 : 0)}B` },
  mil: { name: 'Military power', unit: 'pts', fmt: x => Math.round(x).toLocaleString() },
  land: { name: 'Territory', unit: 'provinces', fmt: x => `${Math.round(x)}` },
  pop: { name: 'Population', unit: 'M', fmt: x => x >= 1000 ? `${(x / 1000).toFixed(2)}B` : `${x.toFixed(x < 10 ? 1 : 0)}M` },
};
const MAX = 120; // samples kept; past this every other sample is dropped (resolution halves)

const strength = a => a.u.reduce((s, x) => { const U = UNITS[x.t]; return U ? s + x.hp / U.hp * (U.atk[0] + U.atk[1]) * 0.5 + x.hp / 40 : s; }, 0);
// every nation's current figures
export function nationStats(G) {
  const { S, W } = G; const N = W.N; const z = () => new Array(N).fill(0);
  const out = { gdp: z(), mil: z(), land: z(), pop: z() };
  for (let p = 0; p < W.P; p++) { const o = S.prov.o[p]; if (o == null) continue; out.gdp[o] += S.prov.gdp[p] / 1000; out.land[o]++; out.pop[o] += S.prov.pop[p] / 1e6; }
  for (const a of S.armies) out.mil[a.o] += strength(a);
  return out;
}
// nations ranked on a metric: [{ i, v, rank }], living nations only
export function ranking(G, key, st = nationStats(G)) {
  return st[key].map((v, i) => ({ i, v })).filter(x => G.S.nations[x.i].alive).sort((a, b) => b.v - a.v).map((x, k) => ({ ...x, rank: k + 1 }));
}
export const rankOf = (G, key, i, st) => ranking(G, key, st).find(x => x.i === i)?.rank ?? null;

const H = G => (G.S.hist ||= { t: [], gdp: [], mil: [], land: [], pop: [] });
// weekly: one sample of every nation's figures
export function recordStats(G) {
  const h = H(G); const st = nationStats(G); h.t.push(G.S.t);
  const r = k => k === 'gdp' ? x => Math.round(x * 10) / 10 : k === 'pop' ? x => Math.round(x * 100) / 100 : Math.round;
  for (const k of Object.keys(METRICS)) h[k].push(st[k].map(r(k)));
  if (h.t.length > MAX) for (const k of ['t', ...Object.keys(METRICS)]) h[k] = h[k].filter((_, j) => j % 2 === 0 || j === h[k].length - 1);
  return h;
}
// one nation's history on a metric: [[t, v], ...]
export const series = (G, key, i) => { const h = H(G); return h.t.map((t, j) => [t, h[key][j][i] ?? 0]); };
export const history = G => H(G);
// change over the recorded history, as a fraction (null without two samples)
export function growth(G, key, i) { const s = series(G, key, i); if (s.length < 2 || !s[0][1]) return null; return s.at(-1)[1] / s[0][1] - 1; }
