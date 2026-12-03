// Terrain movement rules (no DOM; runs in Node). Terrain is an obstacle to engineer
// through, not just a speed debuff: heavy vehicles simply cannot cross a mountain border
// that has no road. See DESIGN.md "Terrain and environment".
import { UNITS } from './data.js';

// How each land unit moves. Engineers and other future foot units default to 'foot'.
export const MOBILITY = { militia: 'foot', infantry: 'foot', sof: 'foot', mech: 'vehicle', armor: 'vehicle', artillery: 'vehicle', airdef: 'vehicle' };
export const mobilityOf = t => UNITS[t]?.mob || MOBILITY[t] || (UNITS[t]?.cls === 'soft' ? 'foot' : 'vehicle');
// an army moves like its most restricted unit
export function armyMobility(a) { return a.u.some(u => UNITS[u.t].cls !== 'air' && UNITS[u.t].cls !== 'naval' && mobilityOf(u.t) === 'vehicle') ? 'vehicle' : 'foot'; }

// Static rule for one land border, worked out once from the terrain data (buildWorld).
// Returns { road, v, f, att, why, label }:
//   road   a road crosses here (a named road crossing, or an ordinary road over a low saddle)
//   v, f   speed multiplier for vehicles / foot troops; v = 0 means vehicles cannot cross
//   att    foot troops lose strength while crossing (high, trackless, cold)
//   why    plain-language reason vehicles are blocked (when v = 0)
export function edgeRule(W, from, to, terr) {
  if (!terr) return { road: true, v: 1, f: 1, att: false, why: null, label: 'open' };
  const T = W.terrain; const P = W.provinces;
  const named = terr.cross.map(i => T.crossings[i]);
  const namedRoad = named.find(c => c.road); const namedBridge = named.find(c => c.k === 'bridge' && c.road);
  const rangeName = terr.range >= 0 ? T.ranges[terr.range] : null;
  const sev = terr.sev; const mountain = terr.kind === 2 || sev >= 2;
  // Where roads exist: over hills; wherever the border dips below 1,800 m (a low saddle or a coastal strip);
  // inside one country up to 4,600 m (national highway networks: the Andes, Afghanistan, Tibet's interior);
  // high international borders only where a named road crossing exists.
  const domestic = P[from].c === P[to].c;
  const road = !!namedRoad || sev <= 1 || terr.pass < 1800 || (domestic && terr.pass < 4600);
  let v = 1, f = 1, att = false, why = null;
  if (mountain) {
    const high = sev >= 3 || (namedRoad ? namedRoad.el : terr.pass) > 3000;
    if (!road) { v = 0; why = `no road over ${rangeName ? 'the ' + rangeName : 'these mountains'} (lowest crossing ~${terr.pass.toLocaleString()} m)`; }
    else v = high ? 0.3 : 0.45;
    f = road ? (high ? 0.45 : 0.6) : (high ? 0.3 : 0.5);
    att = !road && (high || terr.pass > 2500);
  } else if (sev === 1) { v = 0.8; f = 0.85; }
  if (terr.kind === 3 || terr.rr >= 0) { // river on or near the border
    const big = terr.rr >= 0 && terr.rr <= 3;
    if (!namedBridge) { v *= big ? 0.6 : 0.8; f *= big ? 0.7 : 0.85; }
  }
  // what you drive into: the destination province's ground
  const lc = P[to].t?.lc; const cov = n => lc ? lc[T.cover.indexOf(n)] / 100 : 0;
  const ground = (vm, fm, share) => { v *= 1 - (1 - vm) * share; f *= 1 - (1 - fm) * share; };
  ground(0.55, 0.75, cov('jungle')); ground(0.5, 0.7, cov('wetland')); ground(0.4, 0.6, cov('ice'));
  ground(0.8, 0.9, cov('tundra')); ground(1, 0.85, cov('desert')); ground(0.8, 0.9, cov('urban'));
  if (v > 0) v = Math.max(0.15, v); f = Math.max(0.15, f);
  const label = mountain ? (road ? (namedRoad ? namedRoad.n : 'mountain road') : 'no road') : sev === 1 ? 'hills' : terr.kind === 3 ? 'river' : 'open';
  return { road, v: +v.toFixed(3), f: +f.toFixed(3), att, why, label };
}

// Speed multiplier for an army on an edge; 0 = cannot cross. mob: 'foot' | 'vehicle'
export function moveMul(e, mob) { if (e.sea || !e.mv) return 1; return mob === 'vehicle' ? e.mv.v : e.mv.f; }

// Readable reason an army can't take this edge (or null if it can)
export function blockReason(W, a, from, e) {
  if (e.sea || !e.mv || armyMobility(a) !== 'vehicle' || e.mv.v > 0) return null;
  const heavy = [...new Set(a.u.filter(u => mobilityOf(u.t) === 'vehicle').map(u => UNITS[u.t].name))].join(', ');
  return { from, to: e.to, short: `No road${e.terr.range >= 0 ? ': ' + W.terrain.ranges[e.terr.range] : ''}`, msg: `${heavy} can't cross from ${W.provinces[from].n} into ${W.provinces[e.to].n}: ${e.mv.why}. Foot troops can go; heavy units need a road or a crossing operation.` };
}
