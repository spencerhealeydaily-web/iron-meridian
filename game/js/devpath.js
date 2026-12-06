// Development paths (no DOM; runs in Node). DESIGN.md "Economy".
// A nation can commit to one path of development. Its benefits build up over two years (maturity) and are
// largest for smaller economies; switching starts over, and is allowed every two years.
//  - tourism:       more income in peace and stability, especially for coastal nations; war and unrest wreck it
//  - manufacturing: more steel, faster growth with trade partners, cheaper factories
//  - techhub:       more research and stronger cyber defense
//  - extraction:    much more oil, uranium and steel to sell, at some cost to stability
import { addNews, addLog } from './state.js';
import { OIL, URANIUM } from './data.js';

export const PATHS = {
  tourism: { name: 'Tourism', desc: 'Up to +15% income in peace and stability, more for coastal nations. War and protests empty the hotels.' },
  manufacturing: { name: 'Manufacturing', desc: '+40% steel, +25% development growth with trade partners, Industry built 25% cheaper.' },
  techhub: { name: 'Tech hub', desc: '+35% research, +50% from labs, stronger cyber defense. A tempting target for spies.' },
  extraction: { name: 'Resource extraction', desc: '+60% oil, uranium and steel output to sell on the world market. A little less stability.' },
};
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
export const pathOf = (G, i) => G.S.nations[i].dev || null;
// strength of the path's effects now: maturity (0..1 over two years) × a bonus for smaller economies
export function devScale(G, i) {
  const n = G.S.nations[i]; if (!n.dev) return 0; const m = Math.min(1, (G.S.t - n.dev.t) / (24 * 730));
  const gdp = (G.S.lastDaily?.[i]?.gdp || G.W.countries[G.W.codes[i]].gdp || 0) / 1000; // $B/yr
  return m * (gdp < 300 ? 1 : gdp < 2000 ? 0.6 : 0.35);
}
export function choosePath(G, i, k) {
  const { S } = G; const n = S.nations[i]; if (!PATHS[k]) return { ok: false, msg: 'Unknown path' };
  if (n.dev?.k === k) return { ok: false, msg: 'Already on that path' };
  if (n.dev && S.t - n.dev.t < 24 * 730) return { ok: false, msg: `You can change path ${Math.ceil((n.dev.t + 24 * 730 - S.t) / 24)} days from now` };
  n.dev = { k, t: S.t };
  if (i !== S.player && G.rnd() < 0.3) addNews(S, { kind: 'politics', a: i, head: `${nm(G, i)} bets on ${PATHS[k].name.toLowerCase()}`, text: `${nm(G, i)} has launched a national plan to grow through ${PATHS[k].name.toLowerCase()}.` });
  return { ok: true, msg: `Development path: ${PATHS[k].name}. Its benefits build up over two years.` };
}
// effects, read by the economy step
export function devEffects(G, i, ctx) {
  const n = G.S.nations[i]; const k = n.dev?.k; const s = devScale(G, i); const out = { income: 0, steel: 1, oil: 1, uranium: 1, rp: 1, labs: 1, growth: 1, stab: 0 };
  if (!k || !s) return out;
  if (k === 'tourism') { const calm = ctx.wars ? 0 : n.stab > 50 ? 1 : n.stab / 50; out.income = 0.15 * s * calm * (0.5 + 0.5 * ctx.coastal) - (ctx.wars ? 0.05 * s : 0); }
  if (k === 'manufacturing') { out.steel = 1 + 0.4 * s; out.growth = 1 + 0.25 * s * Math.min(1, ctx.trades / 4); }
  if (k === 'techhub') { out.rp = 1 + 0.35 * s; out.labs = 1 + 0.5 * s; }
  if (k === 'extraction') { out.oil = out.uranium = 1 + 0.6 * s; out.steel = 1 + 0.3 * s; out.stab = -Math.round(3 * s); }
  return out;
}
export const industryDiscount = (G, i) => pathOf(G, i)?.k === 'manufacturing' ? 0.75 : 1;
export const cyberBonus = (G, i) => pathOf(G, i)?.k === 'techhub' ? 0.5 * devScale(G, i) : 0;

// computer nations choose by what they have: oil or uranium to extract, a coast for tourists, wealth for tech
export function aiPaths(G) {
  const { S, W } = G;
  for (let i = 0; i < W.N; i++) {
    const n = S.nations[i]; if (i === S.player || !n.alive || n.dev || G.rnd() > 0.05) continue;
    const code = W.codes[i]; const core = W.coreProvs[i]; const coastal = core.length ? core.filter(p => W.provinces[p].coast).length / core.length : 0;
    const k = (OIL[code] || 0) >= 5 || (URANIUM[code] || 0) >= 5 ? 'extraction' : n.tier <= 1 ? 'techhub' : coastal > 0.5 && n.tier >= 3 ? 'tourism' : 'manufacturing';
    choosePath(G, i, k);
  }
}
