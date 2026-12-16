// Force sizes and deployment (no DOM; runs in Node). DESIGN.md "Forces and deployment".
// A unit on the map is a formation, not a soldier: an infantry unit is a brigade group of about 10,000 troops,
// a fighter unit a wing of about 72 jets. Starting forces follow approximate real orders of battle (active
// ground forces, combat aircraft and fleets, IISS-style public figures, rounded), and each nation deploys
// them where its threats are: border provinces facing hostile or stronger neighbours get the most, a
// reserve holds the capital, fleets split between ports and air wings between bases.
import { UNITS } from './data.js';

// what one unit is, in people and equipment
export const KIT = {
  militia: 'about 4,000 irregular fighters', infantry: 'about 10,000 soldiers', mech: 'about 10,000 soldiers and 150 fighting vehicles',
  armor: 'about 6,000 soldiers and 120 tanks', artillery: 'about 6,000 soldiers and 72 guns and rocket launchers', airdef: 'about 4,000 personnel and 36 launchers',
  sof: 'about 2,000 special operators', engineer: 'about 6,000 combat engineers', bridging: 'about 3,000 engineers and pontoon sets', crane: 'about 3,000 engineers and heavy cranes',
  ropeway: 'about 3,000 engineers and cable-car rigs', fighter: 'a wing of about 72 fighter jets', bomber: 'a wing of about 24 bombers', drone: 'about 36 strike drones',
  swarm: 'about 500 small attack drones', loiter: 'about 100 loitering munitions', heli: 'about 48 helicopters', navy: 'about 6 warships', carrier: 'a carrier and about 5 escorts', sub: 'about 4 submarines',
};
export const AIRCRAFT = { fighter: 72, bomber: 24, drone: 36, swarm: 500, loiter: 100, heli: 48 };
export const SHIPS = { navy: 6, carrier: 6, sub: 4 };
export const troopsOf = t => Math.round((UNITS[t]?.cost?.manpower || 0) * 1000);
// people in an army (land and sea crews; air wings count their personnel too)
export const personnel = units => units.reduce((s, u) => s + troopsOf(u.t) * Math.max(0.1, u.hp / (UNITS[u.t]?.hp || 1)), 0);
export const aircraftOf = units => units.reduce((s, u) => s + (AIRCRAFT[u.t] || 0), 0);
export const shipsOf = units => units.reduce((s, u) => s + (SHIPS[u.t] || 0), 0);
export const fmtK = n => n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e4 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n));
// the badge on a map token: troops for land armies, jets for air wings, ships for fleets
export function badge(units) {
  const cls = units.map(u => UNITS[u.t]?.cls); if (cls.length && cls.every(c => c === 'air')) return `${fmtK(aircraftOf(units))}✈`;
  if (cls.length && cls.every(c => c === 'naval')) return `${shipsOf(units)}⚓`;
  return fmtK(personnel(units));
}

// approximate real forces: [active ground forces in thousands, combat aircraft, major surface warships, carriers, submarines]
export const FORCES = {
  USA: [650, 2000, 120, 11, 68], CHN: [965, 1600, 140, 3, 60], RUS: [550, 1150, 60, 0, 58], IND: [1240, 650, 35, 2, 17], PRK: [1100, 400, 10, 0, 70],
  KOR: [420, 450, 25, 0, 19], PAK: [560, 400, 10, 0, 8], IRN: [500, 250, 10, 0, 19], TUR: [260, 300, 20, 0, 12], EGY: [310, 450, 12, 0, 8],
  VNM: [410, 80, 10, 0, 6], MMR: [300, 100, 5, 0, 2], IDN: [300, 100, 12, 0, 4], THA: [245, 100, 8, 0, 0], BRA: [215, 80, 10, 0, 7],
  JPN: [150, 330, 50, 0, 22], FRA: [118, 220, 20, 1, 9], GBR: [80, 150, 18, 2, 10], DEU: [63, 140, 11, 0, 6], ITA: [97, 160, 18, 1, 8],
  ISR: [126, 330, 7, 0, 5], UKR: [700, 60, 2, 0, 0], SAU: [175, 300, 10, 0, 0], IRQ: [180, 80, 0, 0, 0], SYR: [130, 100, 2, 0, 0],
  DZA: [130, 200, 8, 0, 6], MAR: [175, 80, 6, 0, 0], COL: [220, 20, 5, 0, 4], MEX: [160, 20, 8, 0, 0], ETH: [160, 20, 0, 0, 0],
  NGA: [100, 20, 5, 0, 0], POL: [130, 80, 3, 0, 1], GRC: [93, 220, 13, 0, 11], ESP: [75, 160, 11, 1, 2], TWN: [94, 400, 26, 0, 2],
  AFG: [150, 0, 0, 0, 0], AUS: [29, 100, 11, 0, 6], CAN: [23, 80, 12, 0, 4], PHL: [100, 20, 6, 0, 0], SDN: [100, 30, 0, 0, 0],
  ERI: [200, 5, 0, 0, 0], CUB: [38, 20, 2, 0, 0], VEN: [63, 30, 4, 0, 2], ARG: [43, 20, 6, 0, 2], CHL: [46, 40, 8, 0, 4],
  PER: [47, 30, 7, 0, 6], BLR: [30, 50, 0, 0, 0], AZE: [56, 30, 1, 0, 0], ARM: [40, 15, 0, 0, 0], KAZ: [30, 60, 0, 0, 0],
  UZB: [40, 40, 0, 0, 0], BGD: [160, 40, 6, 0, 2], LKA: [150, 10, 2, 0, 0], NPL: [95, 0, 0, 0, 0], KHM: [75, 0, 0, 0, 0],
  MYS: [80, 40, 6, 0, 2], SGP: [50, 100, 6, 0, 4], ZAF: [40, 25, 4, 0, 3], AGO: [100, 30, 0, 0, 0], COD: [135, 5, 0, 0, 0],
  YEM: [66, 10, 0, 0, 0], JOR: [86, 50, 0, 0, 0], LBN: [60, 0, 0, 0, 0], ARE: [44, 140, 6, 0, 0], OMN: [25, 30, 3, 0, 0],
  KWT: [11, 30, 0, 0, 0], QAT: [12, 90, 2, 0, 0], LBY: [30, 10, 0, 0, 0], TUN: [27, 15, 2, 0, 0], ROU: [36, 40, 3, 0, 0],
  HUN: [12, 15, 0, 0, 0], CZE: [12, 15, 0, 0, 0], NLD: [16, 40, 6, 0, 4], BEL: [9, 40, 2, 0, 0], SWE: [15, 90, 7, 0, 5],
  NOR: [8, 40, 5, 0, 6], FIN: [24, 60, 0, 0, 0], DNK: [8, 30, 5, 0, 0], PRT: [13, 25, 5, 0, 2], AUT: [13, 15, 0, 0, 0],
  CHE: [20, 30, 0, 0, 0], SRB: [13, 15, 0, 0, 0], BGR: [15, 15, 2, 0, 0], HRV: [9, 12, 0, 0, 0], GEO: [21, 0, 0, 0, 0],
  NZL: [5, 0, 2, 0, 0], KEN: [20, 15, 1, 0, 0], UGA: [45, 15, 0, 0, 0], TZA: [25, 15, 0, 0, 0], SOM: [20, 0, 0, 0, 0],
};
const MIX = { // land formation shares by income tier (1 rich … 5 poor)
  1: { infantry: 4, mech: 3, armor: 2, artillery: 2, airdef: 1.5, sof: 0.6, engineer: 0.5 },
  2: { infantry: 4, mech: 3, armor: 2, artillery: 2, airdef: 1.5, sof: 0.6, engineer: 0.5 },
  3: { infantry: 6, mech: 2, armor: 2, artillery: 2, airdef: 1, sof: 0.3, engineer: 0.3 },
  4: { militia: 3, infantry: 5, mech: 0.6, artillery: 1, airdef: 0.3 },
  5: { militia: 3, infantry: 5, mech: 0.6, artillery: 1 },
};
const share = (mix, n, has) => { const keys = Object.keys(mix).filter(has); const tot = keys.reduce((s, k) => s + mix[k], 0); const out = []; let left = n;
  keys.forEach((k, j) => { const m = j === keys.length - 1 ? left : Math.round(n * mix[k] / tot); for (let x = 0; x < m && left > 0; x++, left--) out.push(k); }); return out; };

// the formations a nation starts with. `fallback` is the old formula's count, for nations without real figures.
export function startingForces(code, tier, has, coastal, fallback) {
  const f = FORCES[code]; const pool = [];
  const landN = f ? Math.max(1, Math.round(f[0] * 1000 / 8500)) : Math.max(1, Math.round(fallback * 0.8));
  pool.push(...share(MIX[tier] || MIX[3], landN, t => has(t)));
  const jets = f ? f[1] : (tier <= 3 ? fallback * 6 : 0);
  const wings = jets >= 30 ? Math.max(1, Math.round(jets / 72)) : 0; if (wings) { const bomb = ['USA', 'RUS', 'CHN'].includes(code) ? Math.max(1, Math.round(wings * 0.08)) : 0; const dr = tier <= 3 && has('drone') ? Math.max(1, Math.round(wings * 0.15)) : 0;
    for (let k = 0; k < wings - bomb; k++) pool.push(has('fighter') ? 'fighter' : 'drone'); for (let k = 0; k < bomb; k++) if (has('bomber')) pool.push('bomber'); for (let k = 0; k < dr; k++) pool.push('drone'); }
  if (coastal) { const sf = f ? f[2] : (tier <= 3 ? fallback * 0.3 : 0); const g = Math.round(sf / 6); for (let k = 0; k < g; k++) pool.push('navy');
    if (f && f[3] && has('carrier')) for (let k = 0; k < f[3]; k++) pool.push('carrier'); if (f && f[4] && has('sub')) for (let k = 0; k < Math.max(1, Math.round(f[4] / 4)); k++) pool.push('sub'); }
  return pool;
}

// ---- deployment ----
// how much a nation fears each neighbour: hostility × the neighbour's strength relative to its own
export function threats(G, i, ctx) {
  const { S, W } = G; const out = new Map(); const myStr = ctx.strength(i) + 1;
  for (const j of ctx.neighbors(i)) {
    if (!S.nations[j]?.alive) continue; const o = S.op[i * W.N + j];
    let h = ctx.atWar(i, j) ? 4 : ctx.allied(i, j) ? 0.05 : o < -50 ? 2 : o < -25 ? 1.2 : o < 0 ? 0.6 : 0.25;
    const rel = Math.max(0.3, Math.min(3, (ctx.strength(j) + 1) / myStr)); out.set(j, h * rel);
  }
  return out;
}
// target share of land formations per province: borders by threat, a reserve at the capital
export function deployWeights(G, i, ctx) {
  const { S, W } = G; const n = S.nations[i]; const thr = threats(G, i, ctx); const mine = W.coreProvs[i].filter(p => S.prov.o[p] === i);
  const w = new Map(); let tot = 0;
  for (const p of mine) {
    let x = 0; for (const q of W.provinces[p].nb) { const o = S.prov.o[q]; if (o != null && o !== i) x += thr.get(o) || 0.05; }
    if (x > 0) { x = Math.sqrt(x) * (1 + Math.min(1, S.prov.pop[p] / 5e6) * 0.3); w.set(p, x); tot += x; }
  }
  const cap = n.cap != null && S.prov.o[n.cap] === i ? n.cap : mine[0];
  if (cap == null) return w;
  const reserve = Math.max(tot * 0.25, 0.5); w.set(cap, (w.get(cap) || 0) + reserve); tot += reserve;
  if (tot === 0) w.set(cap, 1);
  // no land borders (islands): spread over the biggest cities
  if (w.size === 1 && mine.length > 1) for (const p of [...mine].sort((a, b) => S.prov.pop[b] - S.prov.pop[a]).slice(1, 4)) w.set(p, 0.4);
  return w;
}
// split `count` formations over the weights (largest remainder), at most `cap` places, at least one each where weight is high
export function allocate(w, count, maxPlaces = 14) {
  const top = [...w.entries()].sort((a, b) => b[1] - a[1]).slice(0, Math.max(1, Math.min(maxPlaces, count))); const tot = top.reduce((s, [, x]) => s + x, 0) || 1;
  const exact = top.map(([p, x]) => [p, count * x / tot]); const out = new Map(exact.map(([p, v]) => [p, Math.floor(v)])); let left = count - [...out.values()].reduce((s, v) => s + v, 0);
  for (const [p] of [...exact].sort((a, b) => (b[1] % 1) - (a[1] % 1))) { if (left <= 0) break; out.set(p, out.get(p) + 1); left--; }
  for (const [p, v] of out) if (!v) out.delete(p); return out;
}

// Orders can include several domains. Only count formations accepting the order.
export function orderStrength(armies) {
  let troops=0, air=0, ships=0;
  for(const {u} of armies) {
    if(u.every(x=>UNITS[x.t].cls==='air')) air+=aircraftOf(u);
    else if(u.every(x=>UNITS[x.t].cls==='naval')) ships+=shipsOf(u);
    else troops+=personnel(u);
  }
  return [troops && Math.round(troops).toLocaleString('en-US')+' troops',
    air && air+' aircraft', ships && ships+' ships'].filter(Boolean).join(' · ');
}

// A bounded, representative column. No extra soldiers enter the simulation.
export function columnSize(units) {
  return Math.min(12,2+Math.ceil(Math.sqrt(personnel(units)/700)));
}
