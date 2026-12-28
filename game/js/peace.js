// Peace terms (no DOM; runs in Node). DESIGN.md "Peace deals".
// A peace deal can carry terms beyond provinces and money, each given by one side to the other:
//   { k: 'puppet' }      the giver becomes the receiver's puppet: tribute (8% of income), alliance and
//                        access, it follows its master into wars and cannot start its own; it may break free
//   { k: 'repar', v }    reparations: the giver pays share v (5..30%) of its income for a year
//   { k: 'dmz', p }      the giver keeps no armies in its province p for two years
// Provinces conquered in the war stay with whoever holds them unless the deal gives them back.
// Computer winners impose terms on computer losers when wars end (reparations, a puppet after a rout).
import {willingness} from './warAims.js';
import { addLog, addNews } from './state.js';

const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
export const PEACE_KINDS = ['puppet', 'repar', 'dmz'];
const pz = G => (G.S.peace ||= { puppets: {}, repar: [], dmz: {} });

export const masterOf = (G, i) => G.S.peace?.puppets?.[i] ?? null;
export const puppetsOf = (G, m) => Object.entries(G.S.peace?.puppets || {}).filter(([, v]) => v === m).map(([k]) => +k);
export const dmzOf = (G, p) => { const d = G.S.peace?.dmz?.[p]; return d && d.until > G.S.t ? d : null; };
export const reparationsOf = (G, i) => (G.S.peace?.repar || []).filter(r => (r.from === i || r.to === i) && r.until > G.S.t);

export function peaceLabel(G, it) {
  if (it.k === 'puppet') return 'becoming a puppet state';
  if (it.k === 'repar') return `reparations of ${Math.round(it.v * 100)}% of income for a year`;
  if (it.k === 'dmz') return `a demilitarized ${G.W.provinces[it.p].n}`;
  return '?';
}
// problems with a peace item given by `from` to `to`
export function peaceProblem(G, from, to, it, terms) {
  const { S } = G;
  if (!terms.includes('peace')) return 'Puppets, reparations and demilitarized zones come only with a peace treaty';
  if (it.k === 'puppet' && (masterOf(G, from) != null || puppetsOf(G, from).length)) return `${nm(G, from)} cannot become a puppet now`;
  if (it.k === 'repar' && !(it.v >= 0.05 && it.v <= 0.3)) return 'Reparations run from 5% to 30% of income';
  if (it.k === 'dmz' && S.prov.o[it.p] !== from) return `${nm(G, from)} does not hold that province`;
  return null;
}
// value to the receiving side's counterpart `ai` (days of ai income): what the giver loses
export function peaceDays(G, ai, it, aiGives) {
  const sign = aiGives ? -1 : 1;
  if (it.k === 'puppet') return sign * 250;
  if (it.k === 'repar') return sign * it.v * 365 * (aiGives ? 1 : 0.6);
  if (it.k === 'dmz') return sign * 12;
  return 0;
}
// how badly ai is losing to b: days of income it would pay to stop (0 if it isn't losing)
export function desperation(G, ai, b, strength) {
  const { S, W } = G; const occ = i => { const c = W.coreProvs[i]; return c.length ? c.filter(p => S.prov.o[p] !== i).length / c.length : 0; };
  const ratio = strength(ai) / (strength(b) + 1);
  return Math.max(0, Math.max(0,willingness(G,ai,b)-35) + occ(ai) * 800 - occ(b) * 300 + (ratio < 1 ? (1 - ratio) * 120 : 0));
}

export function applyPeaceItem(G, from, to, it) {
  const { S } = G; const P = pz(G);
  if (it.k === 'puppet') { P.puppets[from] = to; addNews(S, { kind: 'peace', a: to, b: from, head: `${nm(G, from)} becomes a puppet of ${nm(G, to)}`, text: `Under the peace terms, ${nm(G, from)} will pay tribute to ${nm(G, to)} and follow it into war.` }); }
  if (it.k === 'repar') P.repar.push({ from, to, share: it.v, until: S.t + 24 * 365 });
  if (it.k === 'dmz') { P.dmz[it.p] = { o: from, other: to, until: S.t + 24 * 730 }; for (const a of S.armies) if (a.o === from && a.loc === it.p) a._dmzOut = true; }
}

// daily: reparations and tribute flow; armies leave demilitarized zones; puppets may break free (weekly)
export function peaceDaily(G, ctx) {
  const { S, W } = G; const P = pz(G); const inc = i => (G._inc?.[i] || 0);
  P.repar = P.repar.filter(r => r.until > S.t);
  for (const r of P.repar) { const amt = inc(r.from) * r.share; S.nations[r.from].money -= amt; S.nations[r.to].money += amt; }
  for (const [k, m] of Object.entries(P.puppets)) { const i = +k; if (!S.nations[i].alive || !S.nations[m].alive) { delete P.puppets[k]; continue; } const amt = inc(i) * 0.08; S.nations[i].money -= amt; S.nations[m].money += amt; }
  for (const [k, d] of Object.entries(P.dmz)) { if (d.until <= S.t || S.prov.o[+k] !== d.o) { delete P.dmz[k]; continue; } for (const a of S.armies) if (a.o === d.o && a.loc === +k && !a.path.length) ctx.sendHome(a); }
  if (S.t % (24 * 7) === 0) for (const [k, m] of Object.entries(P.puppets)) {
    const i = +k; const n = S.nations[i];
    if (n.stab > 50 && ctx.strength(m) < ctx.strength(i) * 1.6 && G.rnd() < 0.08) {
      delete P.puppets[k]; S.op[m * W.N + i] = Math.max(-100, S.op[m * W.N + i] - 30);
      addNews(S, { kind: 'peace', a: i, b: m, head: `${nm(G, i)} breaks free of ${nm(G, m)}`, text: `${nm(G, i)} has renounced its status as a puppet of ${nm(G, m)}.` });
      if (m === S.player || i === S.player) addLog(S, 'diplo', `${nm(G, i)} is no longer a puppet of ${nm(G, m)}.`);
    }
  }
}
// a computer winner's terms when a war between computer nations ends
export function aiTerms(G, winner, loser) {
  const { S, W } = G; const core = W.coreProvs[loser]; const lost = core.length ? core.filter(p => S.prov.o[p] !== loser).length / core.length : 0;
  const items = [];
  if (lost > 0.6 && masterOf(G, loser) == null && !puppetsOf(G, loser).length && masterOf(G, winner) == null) items.push({ k: 'puppet' });
  else if (lost > 0.1) items.push({ k: 'repar', v: Math.min(0.3, 0.05 + lost * 0.4) });
  for (const it of items) applyPeaceItem(G, loser, winner, it);
  if (items.length) addNews(S, { kind: 'peace', a: winner, b: loser, head: `${nm(G, winner)} imposes terms on ${nm(G, loser)}`, text: items.map(it => peaceLabel(G, it)).join('; ') + '.' });
}
