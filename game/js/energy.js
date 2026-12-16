// Energy (no DOM; runs in Node). DESIGN.md "Economy".
// Every economy burns oil for power and transport, in proportion to its size. Renewables (wind and solar
// farms, grid storage, new nuclear power) cover a growing share of that demand, cutting the oil a nation
// must produce or buy. A nation that runs out of oil suffers an energy shortage: output and stability fall
// until it buys more on the world market or builds its way out.
import { operates } from './territory.js';
import { getB } from './state.js';
import { addLog } from './state.js';

export const OIL_PER_B = 0.6; // oil units burned per $1B of daily output, before renewables
// share of energy demand met without oil (0..0.9)
export function renewShare(G, i) {
  const { S, W } = G; let farms = 0; for (const p of W.coreProvs[i]) if (S.prov.o[p] === i && operates(S,p,'renew')) farms += getB(S, p, 'renew') || 0;
  const per = W.coreProvs[i].length ? farms / Math.max(4, W.coreProvs[i].length * 0.6) : 0; // farms relative to the size of the country
  return Math.min(0.9, (G.hasT(i, 'energy1') ? 0.1 : 0) + (G.hasT(i, 'energy2') ? 0.1 : 0) + (G.hasT(i, 'energy3') ? 0.15 : 0) + Math.min(1, per) * 0.5); // farms everywhere cover at most half
}
export const civOil = (G, i, gross) => gross * OIL_PER_B * (1 - renewShare(G, i));
// daily, after income: burn the oil; if there isn't enough, an energy shortage hits tomorrow's output
export function burn(G, i, gross) {
  const n = G.S.nations[i]; const need = civOil(G, i, gross); n._oilCiv = need;
  if (n.oil >= need) { n.oil -= need; if (n.short) { n.short = 0; if (i === G.S.player) addLog(G.S, 'diplo', 'The energy shortage is over.'); } return; }
  const frac = need > 0 ? 1 - Math.max(0, n.oil) / need : 0; n.oil = 0;
  if (!n.short && i === G.S.player) addLog(G.S, 'war', 'ENERGY SHORTAGE: we have run out of oil. Output and stability are falling: buy oil on the world market or build renewables.');
  n.short = Math.min(1, frac);
}
export const shortageLoss = (G, i) => 0.2 * (G.S.nations[i].short || 0);
