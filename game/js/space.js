// Space assets (no DOM; runs in Node). DESIGN.md "Research".
// Recon satellites, early-warning satellites and a military constellation give a nation eyes and ears in orbit.
// A nation with anti-satellite weapons can strike an enemy's satellites in war: for 60 days the victim loses
// what they gave it (seeing every army, early-warning satellites, constellation bonuses). The debris angers
// everyone. Resilient Satellites make such strikes likely to fail.
import { addLog, addNews } from './state.js';

const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
export const spaceUp = (G, i) => !(G.S.spaceDown?.[i] > G.S.t);
export const hasSpace = (G, i, t) => G.hasT(i, t) && spaceUp(G, i); // a satellite tech that works only while its satellites are up
export function asatProblem(G, a, b) {
  if (!G.S.nations[a]?.alive || !G.S.nations[b]?.alive) return 'Only a living government can do that';
  if (!G.hasT(a, 'asat')) return 'Needs Anti-Satellite Weapons research';
  if (!G.atWar(a, b)) return 'Only in war';
  if (!['sat1', 'ews', 'space1'].some(t => G.hasT(b, t))) return 'They have no military satellites';
  if (!spaceUp(G, b)) return 'Their satellites are already down';
  if (G.S.nations[a].money < 2) return 'Needs $2B';
  return null;
}
export function asatStrike(G, a, b) {
  const why = asatProblem(G, a, b); if (why) return { ok: false, msg: why };
  const { S, W } = G; S.nations[a].money -= 2;
  if (G.hasT(b, 'space2') && G.rnd() < 0.6) { if (a === S.player) addLog(S, 'war', `The anti-satellite strike on ${nm(G, b)} failed: their satellites manoeuvred clear.`); return { ok: true, success: false, msg: 'Their resilient satellites dodged the strike' }; }
  (S.spaceDown ||= {})[b] = S.t + 24 * 60;
  for (let j = 0; j < W.N; j++) if (j !== a) S.op[j * W.N + a] = Math.max(-100, S.op[j * W.N + a] - (j === b ? 15 : 4));
  addNews(S, { kind: 'war', a, b, head: `${nm(G, a)} destroys ${nm(G, b)}'s military satellites`, text: `Anti-satellite missiles have blinded ${nm(G, b)} in orbit for weeks. The debris field threatens satellites of every nation.` });
  if (b === S.player) addLog(S, 'war', `${nm(G, a)} destroyed our military satellites: no overhead intelligence or early-warning satellites for 60 days.`);
  return { ok: true, success: true, msg: `${nm(G, b)}'s satellites are down for 60 days` };
}
