// Fair balance (new game → Balance: Fair). The real world is very unequal: a small nation like Ireland would take
// years to matter. In a fair world every nation's economy and forces are pulled toward those of a typical
// mid-sized power, on a log scale: x' = x^(1-A) · T^A (A = 0.7), where T is the median of the 40 largest economies.
// Small nations gain a great deal, giants shrink, and the order of nations is kept. The economic factor
// (n.fair) multiplies daily output (money, manpower, steel, oil, uranium, research labs) for the whole game;
// stocks and armies are rescaled once at the start.
import { UNITS } from './data.js';
import { newArmy } from './state.js';

export const FAIR_A = 0.7; // how far to pull toward the middle: 0 = the real world, 1 = everyone the same
const pull = (x, T) => Math.pow(Math.max(x, 1e-6), 1 - FAIR_A) * Math.pow(T, FAIR_A);
const median = a => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };

export function applyFair(W, S) {
  const N = S.nations.length; const gdp = new Array(N).fill(0);
  for (let p = 0; p < W.P; p++) { const o = S.prov.o[p]; if (o != null && o >= 0) gdp[o] += S.prov.gdp[p] || 0; }
  const size = i => S.armies.reduce((t, a) => t + (a.o === i ? a.u.length : 0), 0);
  const order = [...Array(N).keys()].filter(i => S.nations[i].alive !== false && gdp[i] > 0).sort((a, b) => gdp[b] - gdp[a]);
  const top = order.slice(0, 40); const Tg = median(top.map(i => gdp[i])); const Ta = Math.max(4, median(top.map(size)));
  for (const i of order) {
    const n = S.nations[i]; const f = Math.max(0.05, Math.min(40, pull(gdp[i], Tg) / gdp[i]));
    n.fair = +f.toFixed(4);
    n.money *= f; n.steel *= f; n.oil *= f; n.manpower *= f; if (n.uranium) n.uranium *= Math.min(f, 3);
    // forces: add formations like the ones the nation has, or trim the largest armies
    const have = size(i); const want = Math.max(2, Math.round(pull(Math.max(1, have), Ta)));
    if (want > have) {
      const land = S.armies.filter(a => a.o === i && a.u.some(u => UNITS[u.t].cls === 'soft' || UNITS[u.t].cls === 'hard'));
      const pool = land.flatMap(a => a.u.map(u => u.t)); if (!pool.length) pool.push('infantry');
      let add = want - have; const home = n.cap ?? W.coreProvs[i]?.[0]; let k = 0;
      while (add > 0 && home != null) { const m = Math.min(add, 6); newArmy(S, i, home, Array.from({ length: m }, () => pool[(k++) % pool.length])); add -= m; }
    } else if (want < have) {
      let cut = have - want; const mine = S.armies.filter(a => a.o === i).sort((a, b) => b.u.length - a.u.length);
      while (cut > 0) { const a = mine.find(x => x.u.length > 1); if (!a) break; a.u.pop(); cut--; mine.sort((x, y) => y.u.length - x.u.length); }
    }
  }
}
