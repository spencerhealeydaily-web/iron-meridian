import {carrierReady} from './fleetDuty.js';
// Naval warfare (no DOM; runs in Node). DESIGN.md "Seas".
//  - Carrier strike groups: their air wings hit enemy forces on the coasts next to the carrier's sea zone
//    (or port) every hour, and enemy ships in neighbouring zones. Air defense on the coast shoots back.
//  - Submarines: hidden. Convoys and fleets don't see a submarine-only force and sail into it; in the first
//    hours of a sea battle submarines strike twice as hard (ambush). Aircraft find them hard to hit.
//  - Blockades: an enemy warship in a sea zone off one of your ports shuts it. A nation earns less as more
//    of its ports are shut (sea trade), and trade treaties are worth less.
import { UNITS } from './data.js';
import { getB, addLog } from './state.js';

let emitFn = null; export function setNavalEmitter(f) { emitFn = f; }
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const isSub = a => a.u.length && a.u.every(u => UNITS[u.t].cls === 'naval' && u.t === 'sub');
export const hiddenSubs = isSub; // a submarine-only force is not seen by passing ships

// coasts a carrier at `loc` can reach: from a sea zone, its shores and neighbouring zones; from a port, the
// port itself, its neighbours and the zones off it
function reach(G, loc) {
  const { W } = G; const out = new Set();
  for (const e of W.edges[loc]) { out.add(e.to); if (e.to >= W.P && loc < W.P) for (const f of W.edges[e.to]) if (f.to < W.P) out.add(f.to); }
  out.delete(loc); return out;
}

// hourly: carrier air strikes
export function carrierStrikes(G) {
  const { S, W } = G; const hits = []; let dmgDone = new Map();
  for (const a of S.armies) {
    const cv = a.u.filter(u=>carrierReady(S,u)); if (!cv.length || a.path.length || a.screen) continue;
    const targets = [];
    for (const p of reach(G, a.loc)) for (const b of S.armies) if (b.loc === p && G.atWar(a.o, b.o)) targets.push(b);
    if (!targets.length) continue;
    for(const u of cv){
      u.sorties=(u.sorties||0)+1;
      if(u.sorties>=4){u.deckUntil=S.t+3;u.sorties=0;}
    }
    const power = cv.reduce((s, u) => s + 2.5 * (0.5 + 0.5 * u.hp / UNITS.carrier.hp), 0) * (G.hasT?.(a.o, 'navy2') ? 1.2 : 1);
    const units = targets.flatMap(b => b.u.map(u => [b, u])); const per = power / units.length;
    for (const [b, u] of units) {
      const ad = b.loc < W.P ? S.armies.filter(x => x.loc === b.loc && (x.o === b.o || G.allied(x.o, b.o))).reduce((t, x) => t + x.u.filter(v => v.t === 'airdef').length, 0) : 0;
      const sub = u.t === 'sub' ? 0.4 : 1; const d = per * sub * Math.max(0.25, 1 - 0.15 * ad); u.hp -= d;
      dmgDone.set(b.loc, (dmgDone.get(b.loc) || 0) + d);
    }
    // coastal air defense and enemy fighters shoot back at the air wing
    const ad = targets.reduce((t, b) => t + b.u.filter(v => v.t === 'airdef' || v.t === 'fighter').length, 0);
    if (ad) for (const u of cv) u.hp -= Math.min(4, 0.35 * ad) / cv.length;
    if (a.o === S.player && !a._cvLog) { a._cvLog = S.t; addLog(S, 'battle', `Carrier aircraft are striking ${nm(G, targets[0].o)} forces in ${W.provinces[targets[0].loc].n}.`, { p: targets[0].loc }); }
    for (const [loc, d] of dmgDone) hits.push({ loc, o: a.o, d }); dmgDone = new Map();
  }
  if (hits.length) emitFn?.(G, { type: 'hits', hits });
  for (const a of S.armies) a.u = a.u.filter(u => u.hp > 0.5);
  S.armies = S.armies.filter(a => a.u.length);
}

// fire multiplier for a unit in a battle at `loc` that began at `t0`
export function navalFire(G, u, loc, t0) { return u.t === 'sub' && loc >= G.W.P && G.S.t - t0 < 6 ? 2 : 1; }
// damage multiplier for a target unit hit by an attacker of class `cls`
export function navalTaken(u, attackerHasShips) { return u.t === 'sub' && !attackerHasShips ? 0.5 : 1; }

// daily: which ports are blockaded. S.blk[i] = share of nation i's ports shut, S.blkP = list of shut ports
export function updateBlockades(G) {
  const { S, W } = G; if (!W.seas) { S.blk = []; S.blkP = []; return; }
  const shut = new Set();
  for (const a of S.armies) {
    if (a.loc < W.P || !a.u.some(u => UNITS[u.t].cls === 'naval')) continue;
    for (const e of W.edges[a.loc]) if (e.to < W.P && getB(S, e.to, 'port') > 0 && G.atWar(a.o, S.prov.o[e.to])) shut.add(e.to);
  }
  const ports = new Array(W.N).fill(0), blocked = new Array(W.N).fill(0);
  for (let p = 0; p < W.P; p++) if (getB(S, p, 'port') > 0) { const o = S.prov.o[p]; ports[o]++; if (shut.has(p)) blocked[o]++; }
  const prev = S.blk || [];
  S.blk = ports.map((n, i) => n ? +(blocked[i] / n).toFixed(3) : 0); S.blkP = [...shut];
  const P = S.player; if (S.blk[P] > 0 && !(prev[P] > 0)) { const msg = `Enemy warships are blockading ${blocked[P]} of your ${ports[P]} port${ports[P] > 1 ? 's' : ''}: sea trade is falling. Sink or drive them off.`; addLog(S, 'war', msg); emitFn?.(G, { type: 'blockade', msg }); }
  if (!(S.blk[P] > 0) && prev[P] > 0) addLog(S, 'war', 'The blockade of your ports has been lifted.');
}
// income multiplier lost to blockade: up to a quarter of the economy rides on sea trade
export const blockadeLoss = (G, i) => 0.25 * (G.S.blk?.[i] || 0);
