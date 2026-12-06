// Population (no DOM; runs in Node). DESIGN.md "Economy".
//  - Growth: poorer nations grow faster; instability, war on the ground, fallout and nuclear winter slow it
//  - Migration: people leave poor or unstable nations for richer, stable ones nearby (or allies)
//  - Refugees: civilians flee provinces where battles are fought, first to safe ground at home, then abroad.
//    Hosts pay to shelter them and feel the strain (stability); refugees go home once the war is over
import { addLog, addNews } from './state.js';
import { techFx } from './data.js';

const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const GROW = { 1: 0.003, 2: 0.008, 3: 0.015, 4: 0.024 }; // annual, by income tier
const R = G => (G.S.ref ||= {}); // R[host][origin] = refugees sheltered
export const refugeesIn = (G, i) => Object.values(R(G)[i] || {}).reduce((t, x) => t + x, 0);
export const refugeesFrom = (G, i) => Object.values(R(G)).reduce((t, h) => t + (h[i] || 0), 0);
export const nationPop = (G, i) => G.W.coreProvs[i].reduce((t, p) => t + (G.S.prov.o[p] === i ? G.S.prov.pop[p] : 0), 0) + refugeesIn(G, i) * 0;
// the strain refugees put on a host: stability penalty and daily cost ($B)
export function refugeeStrain(G, i) { const r = refugeesIn(G, i); if (!r) return { stab: 0, cost: 0 }; const pop = Math.max(1, G.W.coreProvs[i].reduce((t, p) => t + (G.S.prov.o[p] === i ? G.S.prov.pop[p] : 0), 0)); return { stab: -Math.min(8, Math.round(r / pop * 150)), cost: r * 2e-8 }; }

// daily: refugees flee battles, go home after wars, cost their hosts
export function refugeeDaily(G, ctx) {
  const { S, W } = G; const H = R(G);
  for (const loc of G.btl) {
    if (loc == null || loc >= W.P) continue; const owner = S.prov.o[loc]; const core = W.cidx[W.provinces[loc].c]; const pop = S.prov.pop[loc]; if (pop < 1e4) continue;
    const flee = Math.round(pop * 0.015); S.prov.pop[loc] -= flee;
    // safe ground of their own nation (no battle, not occupied), else the most welcoming peaceful neighbour
    const home = W.coreProvs[core].filter(p => S.prov.o[p] === core && !G.btl.has(p)).sort((a, b) => S.prov.pop[b] - S.prov.pop[a])[0];
    if (home != null && G.rnd() < 0.5) { S.prov.pop[home] += flee; continue; }
    const hosts = [...new Set(W.provinces[loc].nb.map(q => S.prov.o[q]).concat(ctx.neighbors(core)))].filter(h => h != null && h !== core && S.nations[h].alive && !G.atWar(h, core) && !S.wars.some(w => w[0] === h || w[1] === h));
    const host = hosts.sort((a, b) => (S.op[b * W.N + core] - S.op[a * W.N + core]))[0];
    if (host == null) { if (home != null) S.prov.pop[home] += flee; continue; }
    (H[host] ||= {})[core] = (H[host][core] || 0) + flee; const cap = S.nations[host].cap; S.prov.pop[cap] += flee;
    const tot = refugeesIn(G, host); const was = tot - flee;
    for (const m of [100000, 500000, 1000000, 3000000]) if (was < m && tot >= m) { addNews(S, { kind: 'politics', a: host, b: core, head: `${nm(G, host)} now shelters ${m >= 1e6 ? m / 1e6 + ' million' : m / 1000 + ',000'} refugees`, text: `Civilians fleeing the fighting in ${nm(G, core)} keep crossing into ${nm(G, host)}.` }); if (host === S.player) addLog(S, 'diplo', `Refugees: you now shelter over ${m.toLocaleString()} people from ${nm(G, core)}. They cost money and strain stability.`); }
  }
  // costs, and returns home when the origin is at peace
  for (const [h, orig] of Object.entries(H)) {
    const host = +h; S.nations[host].money -= refugeeStrain(G, host).cost;
    for (const [o, k] of Object.entries(orig)) {
      const origin = +o; if (S.wars.some(w => w[0] === origin || w[1] === origin) || !S.nations[origin].alive) continue;
      const back = Math.ceil(k * 0.02); orig[o] -= back; const cap = S.nations[host].cap; S.prov.pop[cap] = Math.max(0, S.prov.pop[cap] - back);
      const homeP = S.nations[origin].cap; S.prov.pop[homeP] += back; if (orig[o] <= 0) delete orig[o];
    }
    if (!Object.keys(orig).length) delete H[h];
  }
}

// weekly: natural growth and economic migration
export function popWeekly(G, ctx) {
  const { S, W } = G; const wf = ctx.winter;
  const netMig = S.mig = new Array(W.N).fill(0);
  for (let i = 0; i < W.N; i++) {
    const n = S.nations[i]; if (!n.alive) continue;
    const g = (GROW[n.tier] || 0.01) * (n.stab < 30 ? 0.5 : 1) * wf * (1 + techFx(n, 'pop'));
    for (const p of W.coreProvs[i]) if (S.prov.o[p] === i) { const k = (1 + g / 52) * (G.btl.has(p) ? 0.999 : 1) * (S.prov.fall[p] > 20 ? 0.998 : 1); const before = S.prov.pop[p]; S.prov.pop[p] = Math.round(before * k); S.prov.gdp[p] *= 1 + (k - 1) * 0.4; }
    // migration: poverty and instability push; richer, stable neighbours and allies pull
    if (n.tier >= 3 || n.stab < 35) {
      const pop = W.coreProvs[i].reduce((t, p) => t + (S.prov.o[p] === i ? S.prov.pop[p] : 0), 0); const out = Math.round(pop * 0.00004 * (n.tier >= 3 ? 1 : 0.5) * (n.stab < 35 ? 2 : 1));
      const dests = ctx.neighbors(i).concat(S.treaties.filter(t => t.type === 'alliance' && (t.a === i || t.b === i)).map(t => t.a === i ? t.b : t.a)).filter(j => S.nations[j].alive && S.nations[j].tier < n.tier && S.nations[j].stab > 45 && !G.atWar(i, j));
      const j = dests.sort((a, b) => S.nations[a].tier - S.nations[b].tier || S.nations[b].stab - S.nations[a].stab)[0];
      if (j != null && out > 0) { const src = W.coreProvs[i].filter(p => S.prov.o[p] === i).sort((a, b) => S.prov.pop[b] - S.prov.pop[a])[0]; const dst = W.coreProvs[j].filter(p => S.prov.o[p] === j).sort((a, b) => S.prov.gdp[b] - S.prov.gdp[a])[0];
        if (src != null && dst != null) { const k = Math.min(out, S.prov.pop[src] * 0.01); S.prov.pop[src] -= k; S.prov.pop[dst] += k; S.prov.gdp[dst] *= 1 + k / Math.max(1, S.prov.pop[dst]) * 0.3; netMig[i] -= k; netMig[j] += k; } }
    }
  }
}
