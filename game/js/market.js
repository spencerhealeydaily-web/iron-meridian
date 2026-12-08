// The global market (no DOM; runs in Node). DESIGN.md "Economy".
// Steel, oil and uranium trade at world prices that move every day with supply and demand. Wars that hit
// big producers and blockades of sea lanes push prices up. Nations buy and sell at a spread; how much they
// can move a day depends on their economy and on open sea lanes (blockaded ports cut it). A UN sanctions
// regime shuts a nation out of the market. Computer nations trade to cover shortages and sell surpluses.
import { OIL } from './data.js';
import { addLog } from './state.js';

export const GOODS = ['steel', 'oil', 'uranium'];
// $B per unit. Balance pass (v0.56): prices were ~10-20x too high, so big producers earned two to four times their GDP
// selling surplus stock. Now Russia's oil sales are worth about $0.7B a day, close to its real exports.
export const BASE = { steel: 0.0015, oil: 0.003, uranium: 0.04 };
const SPREAD = 0.06;
const mk = G => (G.S.mkt ||= { p: { ...BASE }, h: { steel: [], oil: [], uranium: [] } });
export const price = (G, k) => mk(G).p[k] ?? BASE[k];
export const buyPrice = (G, k) => price(G, k) * (1 + SPREAD), sellPrice = (G, k) => price(G, k) * (1 - SPREAD);
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';

// units a nation can trade per day: grows with its economy; blockades and sanctions choke it
export function capacity(G, i, k) {
  const { S } = G; const d = S.lastDaily?.[i]; const gdp = (d?.gdp || G.W.countries[G.W.codes[i]].gdp || 1000) / 1000; // $B/yr
  if (G.unRegime?.(i)) return 0;
  const base = { steel: 40, oil: 40, uranium: 2 }[k] * Math.sqrt(Math.max(1, gdp)) / 3;
  return Math.max(1, Math.round(base * (1 - 0.8 * (S.blk?.[i] || 0))));
}
const used = (G, i, k) => { const M = mk(G); const day = Math.floor(G.S.t / 24); if (M.day !== day) { M.day = day; M.used = {}; } return M.used[i + k] || 0; };
export function tradeProblem(G, i, k, q) {
  const n = G.S.nations[i]; if (!GOODS.includes(k) || !(q !== 0)) return 'Nothing to trade';
  if (G.unRegime?.(i)) return 'UN sanctions shut you out of the world market';
  const cap = capacity(G, i, k) - used(G, i, k); if (Math.abs(q) > cap) return `Only ${Math.max(0, Math.round(cap))} ${k} more can be moved today${G.S.blk?.[i] ? ' (blockaded ports)' : ''}`;
  if (q > 0 && n.money < q * buyPrice(G, k)) return `Needs $${(q * buyPrice(G, k)).toFixed(2)}B`;
  if (q < 0 && n[k] < -q) return `You have only ${Math.floor(n[k])} ${k}`;
  return null;
}
// q > 0 buys, q < 0 sells
export function trade(G, i, k, q) {
  const why = tradeProblem(G, i, k, q); if (why) return { ok: false, msg: why };
  const n = G.S.nations[i]; const M = mk(G); used(G, i, k); M.used[i + k] = (M.used[i + k] || 0) + Math.abs(q);
  const pr = q > 0 ? buyPrice(G, k) : sellPrice(G, k); n.money -= q * pr; n[k] += q;
  M.flow = M.flow || { steel: 0, oil: 0, uranium: 0 }; M.flow[k] += q; // net buying pushes tomorrow's price
  return { ok: true, msg: `${q > 0 ? 'Bought' : 'Sold'} ${Math.abs(q)} ${k} at $${(pr * 1000).toFixed(1)}M each` };
}

// the war premium on oil: producers at war (1 = none)
export function oilWarShock(G) { const { S, W } = G; const w = S.wars.reduce((t, [a, b]) => t + (OIL[W.codes[a]] || 0) + (OIL[W.codes[b]] || 0), 0); return 1 + Math.min(1.5, w * 0.02); }
// daily: prices follow supply and demand, war and blockade shocks; computer nations trade
export function marketDaily(G, prod, use) {
  const { S, W } = G; const M = mk(G);
  const wars = S.wars; const oilWar = wars.reduce((t, [a, b]) => t + (OIL[W.codes[a]] || 0) + (OIL[W.codes[b]] || 0), 0); // producers at war
  const blk = (S.blk || []).reduce((t, x) => t + x, 0) / Math.max(1, (S.blk || []).filter(x => x > 0).length || 1);
  for (const k of GOODS) {
    const sup = Math.max(1e-6, prod[k]), dem = Math.max(1e-6, use[k] + Math.max(0, (M.flow?.[k] || 0)));
    let target = BASE[k] * Math.pow(dem / sup, 0.6);
    if (k === 'oil') target *= 1 + Math.min(1.5, oilWar * 0.02);
    target *= 1 + Math.min(0.5, blk * 0.3);
    target = Math.max(BASE[k] * 0.3, Math.min(BASE[k] * 5, target));
    const before = M.p[k]; M.p[k] = before * 0.85 + target * 0.15;
    (M.h[k] ||= []).push(+M.p[k].toFixed(4)); if (M.h[k].length > 90) M.h[k].shift();
    if (M.p[k] > BASE[k] * 2 && before <= BASE[k] * 2 && S.player != null) addLog(S, 'diplo', `World ${k} prices have doubled.`);
  }
  M.flow = { steel: 0, oil: 0, uranium: 0 };
  // computer nations: buy what they lack, sell big surpluses
  for (let i = 0; i < W.N; i++) {
    const n = S.nations[i]; if (i === S.player || !n.alive || G.rnd() > 0.3) continue;
    if (n.oil < 30 && n.money > 5) { const q = Math.min(capacity(G, i, 'oil'), 40); if (q > 0) trade(G, i, 'oil', q); }
    if (n.steel < 30 && n.money > 5) { const q = Math.min(capacity(G, i, 'steel'), 40); if (q > 0) trade(G, i, 'steel', q); }
    for (const k of ['oil', 'steel']) if (n[k] > 3000) { const q = Math.min(capacity(G, i, k), Math.floor(n[k] * 0.02)); if (q > 0) trade(G, i, k, -q); }
  }
}
// spending power check used by deals: the value of goods at today's price
export const goodsValue = (G, k, v) => (k === 'money' ? v : v * price(G, k));
