// World events (no DOM; runs in Node). DESIGN.md "World events".
// Every week the world may be struck by:
//  - natural disasters (earthquakes, hurricanes, floods, droughts, wildfires) that wreck a province
//  - pandemics that spread along borders and trade routes until a vaccine arrives; medical research blunts them
//  - global financial crises that cut incomes and raise borrowing costs for months
//  - revolutions in deeply unstable nations, which bring a new government
import { pandemicFactor, closedBorders } from './living.js';
import { addLog, addNews, getB, setB } from './state.js';
import { techFx } from './data.js';

const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const QUAKE = new Set(['JPN', 'IDN', 'TUR', 'IRN', 'CHL', 'PER', 'MEX', 'NPL', 'PAK', 'ITA', 'GRC', 'NZL', 'PHL', 'CHN', 'AFG', 'ECU', 'GTM', 'HTI', 'USA', 'TWN']);
const cov = (G, p, n) => { const lc = G.W.provinces[p].t?.lc; return lc ? lc[G.W.terrain.cover.indexOf(n)] / 100 : 0; };
// tropical cyclone basins: the Atlantic and Caribbean, the western Pacific, the Bay of Bengal, the south-west Indian Ocean
const STORMS = [[-100, -60, 10, 35], [100, 150, 8, 35], [78, 95, 10, 24], [30, 55, -26, -10], [-112, -95, 12, 25]];
const DISASTERS = {
  quake: { name: 'Earthquake', pick: (G, p) => QUAKE.has(G.W.provinces[p].c) },
  hurricane: { name: 'Hurricane', pick: (G, p) => { const q = G.W.provinces[p]; return q.coast && STORMS.some(([a, b, c, d]) => q.lon >= a && q.lon <= b && q.lat >= c && q.lat <= d); } },
  flood: { name: 'Floods', pick: (G, p) => G.W.edges[p].some(e => e.terr?.river) },
  drought: { name: 'Drought', pick: (G, p) => { const q = G.W.provinces[p]; return Math.abs(q.lat) < 40 && cov(G, p, 'desert') + cov(G, p, 'steppe') > 0.3; } },
  wildfire: { name: 'Wildfires', pick: (G, p) => { const q = G.W.provinces[p]; return Math.abs(q.lat) > 25 && Math.abs(q.lat) < 60 && cov(G, p, 'forest') > 0.25; } },
};
const PANDEMIC_NAMES = ['a new influenza strain', 'a novel coronavirus', 'a hemorrhagic fever', 'a drug-resistant pneumonia'];
const ev = G => (G.S.ev ||= { dis: [] });

// income lost to events for nation i
export function eventLoss(G, i) {
  const E = ev(G); let x = 0;
  if (E.pan && E.pan.hit.includes(i)) x += 0.08 * E.pan.sev * medFactor(G, i) * pandemicFactor(G, i);
  if (E.fin && E.fin.until > G.S.t) x += 0.06 * (G.S.nations[i].debt > 0 ? 1.4 : 1);
  for (const r of E.real || []) if (r.i === i && r.until > G.S.t) x += r.loss; // real-world economic news (realnews.js); negative = a boost
  return Math.max(-0.05, x);
}
export function eventStab(G, i) { const E = ev(G); let x = 0; if (E.pan && E.pan.hit.includes(i)) x -= Math.round(5 * E.pan.sev * medFactor(G, i) * pandemicFactor(G, i)); if (E.fin && E.fin.until > G.S.t) x -= 3; const d = E.dis.filter(d => d.i === i && d.until > G.S.t).length; return x - 3 * d; }
export const finCrisis = G => !!(ev(G).fin && ev(G).fin.until > G.S.t);
const medFactor = (G, i) => { const n = G.S.nations[i]; return (n.techs.includes('med2') ? 0.5 : 1) * (n.techs.includes('med3') ? 0.7 : 1) * (n.techs.includes('pubh') ? 0.8 : 1); };

export function weeklyEvents(G, ctx) {
  const { S, W } = G; const E = ev(G); E.dis = E.dis.filter(d => d.until > S.t); if (E.real) E.real = E.real.filter(r => r.until > S.t);
  // natural disasters: a few a month somewhere in the world
  const n = (G.rnd() < 0.6 ? 1 : 0) + (G.rnd() < 0.2 ? 1 : 0);
  for (let k = 0; k < n; k++) {
    const kinds = Object.keys(DISASTERS); const kind = kinds[Math.floor(G.rnd() * kinds.length)]; const D = DISASTERS[kind];
    let p = null; for (let tries = 0; tries < 40 && p == null; tries++) { const q = Math.floor(G.rnd() * W.P); if (S.prov.o[q] != null && S.prov.pop[q] > 2e5 && D.pick(G, q)) p = q; }
    if (p == null) continue; const i = S.prov.o[p]; const sev = 0.3 + G.rnd() * 0.7;
    const dead = Math.round(S.prov.pop[p] * (kind === 'quake' ? 0.002 : kind === 'hurricane' ? 0.0008 : 0.0003) * sev);
    S.prov.pop[p] -= dead; S.prov.gdp[p] *= 1 - 0.15 * sev; if (getB(S, p, 'infra') > 0 && sev > 0.6) setB(S, p, 'infra', getB(S, p, 'infra') - 1);
    E.dis.push({ i, p, kind, until: S.t + 24 * 30 });
    addNews(S, { kind: 'event', a: i, head: `${D.name} in ${W.provinces[p].n}, ${nm(G, i)}`, text: `${dead ? `About ${dead.toLocaleString()} people are dead. ` : ''}Damage is ${sev > 0.7 ? 'catastrophic' : sev > 0.45 ? 'severe' : 'serious'}.` });
    if (i === S.player) { addLog(S, 'war', `${D.name} in ${W.provinces[p].n}: ${dead.toLocaleString()} dead, output there down ${Math.round(15 * sev)}%. Stability will suffer for a month.`, { p }); ctx.emit({ type: 'disaster', p }); }
    // friends send relief
    for (let j = 0; j < W.N; j++) if (j !== i && j !== S.player && S.nations[j].alive && S.op[j * W.N + i] > 45 && S.nations[j].money > 20 && G.rnd() < 0.3) { const amt = Math.min(2, S.nations[j].money * 0.01); S.nations[j].money -= amt; S.nations[i].money += amt; S.op[i * W.N + j] = Math.min(100, S.op[i * W.N + j] + 3); }
  }
  // pandemics
  if (!E.pan && G.rnd() < 0.003) {
    const cand = W.codes.map((c, i) => i).filter(i => S.nations[i].alive && S.nations[i].tier >= 2); const o = cand[Math.floor(G.rnd() * cand.length)];
    E.pan = { name: PANDEMIC_NAMES[Math.floor(G.rnd() * PANDEMIC_NAMES.length)], o, t: S.t, sev: 0.6 + G.rnd() * 0.6, hit: [o], vac: S.t + 24 * (S.nations.some(x => x.techs.includes('med3')) ? 140 : 220) };
    addNews(S, { kind: 'event', a: o, head: `Outbreak: ${E.pan.name} in ${nm(G, o)}`, text: 'Health authorities warn it could spread across borders.' });
    if (o === S.player) addLog(S, 'war', `An outbreak of ${E.pan.name} has begun in our country. Medical research and a public health system will soften the blow.`);
  }
  if (E.pan) {
    if (S.t >= E.pan.vac) { addNews(S, { kind: 'event', head: 'A vaccine ends the pandemic', text: `Mass vaccination is bringing ${E.pan.name} under control after reaching ${E.pan.hit.length} countries.` }); if (E.pan.hit.includes(S.player)) addLog(S, 'diplo', 'A vaccine is ending the pandemic.'); E.pan = null; }
    else {
      const add = []; for (const i of E.pan.hit) for (const j of ctx.neighbors(i).concat(S.treaties.filter(t => t.type === 'trade' && (t.a === i || t.b === i)).map(t => t.a === i ? t.b : t.a))) if (!E.pan.hit.includes(j) && !add.includes(j) && !(closedBorders(G, j) && G.rnd() < 0.75) && G.rnd() < 0.18 * medFactor(G, j)) add.push(j);
      for (const j of add) { E.pan.hit.push(j); if (j === S.player) addLog(S, 'war', `The pandemic (${E.pan.name}) has reached our country: output and stability will fall until a vaccine arrives.`); }
      if (add.length > 3) addNews(S, { kind: 'event', head: `Pandemic spreads to ${E.pan.hit.length} countries`, text: `${E.pan.name} is now in ${add.slice(0, 4).map(j => nm(G, j)).join(', ')}${add.length > 4 ? ' and more' : ''}.` });
      for (const i of E.pan.hit) for (const p of W.coreProvs[i]) if (S.prov.o[p] === i) S.prov.pop[p] = Math.round(S.prov.pop[p] * (1 - 0.0002 * E.pan.sev * medFactor(G, i)));
    }
  }
  // global financial crisis
  if (!finCrisis(G) && G.rnd() < 0.004) { E.fin = { t: S.t, until: S.t + 24 * (90 + Math.floor(G.rnd() * 90)) }; addNews(S, { kind: 'event', head: 'Global financial crisis', text: 'Markets are crashing and credit is drying up. Incomes are falling worldwide; heavily indebted nations will suffer most.' }); addLog(S, 'war', 'A global financial crisis has begun: incomes fall and borrowing costs rise for months.'); }
  // revolutions in collapsing nations
  for (let i = 0; i < W.N; i++) { const m = S.nations[i]; if (!m.alive || i === S.player || m.stab >= 15 || G.rnd() > 0.02) continue; ctx.revolution(i); }
}
// a revolution: a new government, a calmer country, old alliances in doubt
export function revolution(G, i) {
  const { S, W } = G; const m = S.nations[i]; const was = m.lead?.type; const types = ['dove', 'hawk', 'opportunist', 'isolationist'].filter(t => t !== was); const type = types[Math.floor(G.rnd() * types.length)];
  if (m.lead) { m.lead.type = type; m.lead.since = S.t; } m.stab = 45; m.ww = 0;
  for (const t of [...S.treaties]) if (t.type === 'alliance' && (t.a === i || t.b === i) && G.rnd() < 0.5) S.treaties.splice(S.treaties.indexOf(t), 1);
  addNews(S, { kind: 'politics', a: i, head: `Revolution in ${nm(G, i)}`, text: `Mass uprisings have toppled the government of ${nm(G, i)}. The new regime is ${type === 'dove' ? 'conciliatory' : type === 'hawk' ? 'militant' : type === 'isolationist' ? 'inward-looking' : 'pragmatic'}, and some old alliances are in doubt.` });
}
export const activeEvents = G => ev(G);
