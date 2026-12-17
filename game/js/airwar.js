// Air missions (no DOM; runs in Node). DESIGN.md "Air war".
// Air wings stay at their base (an own or allied province) and fly missions within range:
//  - patrol:      fighters over one of your provinces intercept enemy aircraft over it and its neighbours
//  - superiority: a fighter sweep that fights enemy aircraft over the target; whoever dominates the sky
//                 there gets +15% in ground battles below (the other side -10%)
//  - strike:      bombs and missiles on enemy forces in the target province; air defense and patrolling
//                 fighters there make it costly
//  - interdict:   attacks roads and railways: enemy armies moving through the province move at half speed
//                 and take losses; enemy supply through it costs twice as much
// Missions resolve every hour. Aircraft are lost to air defense and to enemy fighters.
import { UNITS } from './data.js';
import { addLog, newArmy } from './state.js';

export const MISSIONS = {
  patrol: { name: 'Patrol', verb: 'patrolling over', own: true, desc: 'Fighters intercept enemy aircraft over this province and its neighbours' },
  superiority: { name: 'Air superiority', verb: 'fighting for the skies over', desc: 'Sweep enemy aircraft from the sky; the side that dominates gets +15% in ground battles there' },
  strike: { name: 'Strike', verb: 'striking', enemy: true, desc: 'Bomb enemy forces in the province. Air defense and enemy fighters there shoot back' },
  interdict: { name: 'Interdict', verb: 'interdicting', desc: 'Hit roads and railways: enemy armies move at half speed and take losses; enemy supply through here costs double' },
};
export const RANGE = { fighter: 1300, drone: 900, bomber: 4500, heli: 450, swarm: 800, loiter: 700 }; // km from base
const PRIORITY = { airdef: 6, artillery: 5, armor: 5, carrier: 5, navy: 4, mech: 3, crane: 3, bridging: 3, engineer: 2 }; // what loitering munitions hunt first
let emitFn = null; export function setAirEmitter(f) { emitFn = f; }
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const pn = (G, p) => G.W.provinces[p].n;
const airUnits = a => a.u.filter(u => UNITS[u.t].cls === 'air');
export const isAir = a => a.u.length && a.u.every(u => UNITS[u.t].cls === 'air');
export function airRange(a) { const r = a.u.map(u => RANGE[u.t] ?? 1000); return r.length ? Math.min(...r) : 0; }

export function missionProblem(G, a, kind, p) {
  const { S, W } = G; if (!MISSIONS[kind]) return 'Unknown mission';
  if (!isAir(a)) return 'Only air wings fly missions';
  if (p == null || p < 0 || p >= W.P) return 'Pick a province on land';
  if (a.path.length) return 'The wing is still flying to its base';
  const base = S.prov.o[a.loc]; if (!(base === a.o || G.allied(a.o, base))) return 'The wing needs a base in your or allied territory';
  const d = W.dist(a.loc, p); const r = airRange(a); if (d > r) return `Out of range: ${Math.round(d).toLocaleString()} km, the wing reaches ${r.toLocaleString()} km`;
  const o = S.prov.o[p];
  if (MISSIONS[kind].own && !(o === a.o || G.allied(a.o, o))) return 'Patrols fly over your own or allied ground';
  if (MISSIONS[kind].enemy && !G.atWar(a.o, o) && !S.armies.some(x => x.loc === p && G.atWar(a.o, x.o))) return 'Nothing to strike there: no enemy forces or enemy territory';
  if (kind === 'superiority' && !a.u.some(u => UNITS[u.t].atk[2] > 3)) return 'Needs fighters';
  // [Claude] Only aircraft that can intercept are suitable for a patrol.
  if (kind === 'patrol' && !canPatrol(a)) return 'Needs fighters: these aircraft cannot intercept';
  return null;
}
export function setMission(G, a, kind, p) {
  const why = missionProblem(G, a, kind, p); if (why) return { ok: false, msg: why };
  a.mis = { k: kind, p, t: G.S.t }; return { ok: true, msg: `${MISSIONS[kind].name}: ${pn(G, p)}` };
}
export function clearMission(a) { if (a.mis) a.mis = null; }

// [Claude] Release 1 · patrols and expendable drones.
// Suitable for a patrol: a wing with aircraft that fight other aircraft.
export const canPatrol = a => isAir(a) && a.u.some(u => UNITS[u.t].atk[2] > 3);
// Expendable drones are spent on their target: loitering munitions and swarms.
export const EXPENDABLE = new Set(['loiter', 'swarm']);
export const expendables = a => a.u.filter(u => EXPENDABLE.has(u.t) && u.hp > 0.5);
const expRange = units => Math.min(...units.map(u => RANGE[u.t] ?? 700));
// Enemy forces a launch from this army can reach. visible(x) is the caller's fog check.
export function droneTargets(G, a, visible = () => true) {
  const { S, W } = G, list = expendables(a); if (!list.length || a.path.length) return [];
  const r = expRange(list);
  return S.armies.filter(x => x.u.length && G.atWar(a.o, x.o) && x.loc < W.P && visible(x))
    .map(x => ({ army: x, km: W.dist(a.loc, x.loc), value: Math.max(...x.u.map(u => PRIORITY[u.t] || 1)) }))
    .filter(t => t.km <= r).sort((p, q) => q.value - p.value || p.km - q.km);
}
export function launchProblem(G, a, target) {
  const { S, W } = G;
  if (!expendables(a).length) return 'No expendable drones in this force';
  if (a.path.length) return 'Halt the force before launching';
  if (a.loc >= W.P) return 'Drones launch from land';
  const base = S.prov.o[a.loc]; if (!(base === a.o || G.allied(a.o, base))) return 'Launch from your own or allied territory';
  if (!target || !S.armies.includes(target) || !target.u.length) return 'Target lost';
  if (!G.atWar(a.o, target.o)) return 'Only forces you are at war with';
  const d = W.dist(a.loc, target.loc), r = expRange(expendables(a));
  if (d > r) return `Out of range: ${Math.round(d).toLocaleString()} km, the drones reach ${r.toLocaleString()} km`;
  return null;
}
// Detach the expendable drones into their own flight and send it at one force.
// The flight follows its target while in range and is spent on it.
export function launchDrones(G, a, target) {
  const why = launchProblem(G, a, target); if (why) return { ok: false, msg: why };
  const { S } = G, spend = expendables(a);
  let flight = a;
  if (spend.length < a.u.length) {
    flight = newArmy(S, a.o, a.loc, []);
    flight.u = spend; a.u = a.u.filter(u => !spend.includes(u));
  }
  flight.mis = { k: 'strike', p: target.loc, t: S.t, target: target.id };
  return { ok: true, army: flight, msg: `${spend.length} drone${spend.length > 1 ? 's' : ''} launched at ${nm(G, target.o)} forces in ${pn(G, target.loc)}` };
}

// hourly
export function airMissions(G) {
  const { S, W } = G; const hits = new Map(); const hit = (p, o, d) => { const k = p + '|' + o; hits.set(k, (hits.get(k) || 0) + d); };
  const M = [];
  for (const a of S.armies) if (a.mis) {
    if (a.mis.target != null) { // [Claude] a drone flight follows its target, or stands down when it is gone
      const t = S.armies.find(x => x.id === a.mis.target && x.u.length);
      if (!t || !G.atWar(a.o, t.o) || W.dist(a.loc, t.loc) > airRange(a)) { if (a.o === S.player) addLog(S, 'war', `Drone flight from ${pn(G, a.loc)} lost its target and stood down.`, { p: a.loc }); a.mis = null; continue; }
      a.mis.p = t.loc;
    }
    if (missionProblem(G, a, a.mis.k, a.mis.p)) { if (a.o === S.player) addLog(S, 'war', `An air wing broke off its ${MISSIONS[a.mis.k].name.toLowerCase()} mission over ${pn(G, a.mis.p)}: ${missionProblem(G, a, a.mis.k, a.mis.p)}.`, { p: a.mis.p }); a.mis = null; continue; }
    M.push(a);
  }
  G.interdict = new Map(); const sup = {}; S.airsup = sup;
  if (!M.length) return;
  // who is in the sky over each province: patrols cover their province and its neighbours
  const over = new Map(); const add = (p, a) => { let l = over.get(p); if (!l) over.set(p, l = []); l.push(a); };
  for (const a of M) { add(a.mis.p, a); if (a.mis.k === 'patrol') for (const e of W.edges[a.mis.p]) if (e.to < W.P) add(e.to, a); }
  // air combat: each wing's air-to-air fire is spread over the enemy aircraft over the same province
  const dmg = new Map();
  for (const [p, list] of over) {
    if (list.length < 2) continue;
    for (const A of list) {
      const foes = list.filter(B => G.atWar(A.o, B.o)); if (!foes.length) continue;
      const fire = airUnits(A).reduce((t, u) => t + UNITS[u.t].atk[2] * (0.5 + 0.5 * u.hp / UNITS[u.t].hp), 0) * 0.3 * (G.hasT(A.o, 'jet2') ? 1.2 : 1);
      const tg = foes.flatMap(B => airUnits(B)); if (!tg.length) continue;
      for (const u of tg) dmg.set(u, (dmg.get(u) || 0) + fire / tg.length * UNITS[u.t].def);
    }
  }
  for (const [u, d] of dmg) u.hp -= d;
  // superiority: air-to-air power left over each province
  for (const [p, list] of over) {
    const pow = new Map(); for (const A of list) { if (A.mis.k === 'strike' || A.mis.k === 'interdict') continue; const v = airUnits(A).reduce((t, u) => t + UNITS[u.t].atk[2] * u.hp / UNITS[u.t].hp, 0); pow.set(A.o, (pow.get(A.o) || 0) + v); }
    const ranked = [...pow].sort((x, y) => y[1] - x[1]); if (!ranked.length || ranked[0][1] < 5) continue;
    const rival = ranked.slice(1).filter(([o]) => G.atWar(o, ranked[0][0])).reduce((t, [, v]) => t + v, 0);
    if (ranked[0][1] > rival * 1.5) sup[p] = ranked[0][0];
  }
  // strikes and interdiction
  for (const a of M) {
    const k = a.mis.k; if (k !== 'strike' && k !== 'interdict') continue; const p = a.mis.p;
    const aimed = a.mis.target != null ? S.armies.find(x => x.id === a.mis.target && x.loc === p) : null;
    const foes = aimed ? [aimed] : S.armies.filter(x => x.loc === p && G.atWar(a.o, x.o)); // [Claude] a drone flight hits only its target
    // drone swarms over the target saturate its air defense for everyone on our side striking there
    const swarms = M.filter(b => b.mis.p === p && (b.mis.k === 'strike' || b.mis.k === 'interdict') && (b.o === a.o || G.allied(a.o, b.o))).reduce((t, b) => t + b.u.filter(u => u.t === 'swarm').length, 0);
    const lasers = G.hasT(S.prov.o[p], 'laser1') && airUnits(a).some(u => ['drone', 'swarm', 'loiter'].includes(u.t)) ? 1.6 : 1; // lasers shred drones
    const ad = foes.reduce((t, x) => t + x.u.filter(u => u.t === 'airdef').length, 0) * lasers / (1 + 0.25 * swarms);
    const owner = S.prov.o[p]; const deny = sup[p] != null && G.atWar(sup[p], a.o) ? 0.5 : 1; // flying into enemy-held skies
    const pow = airUnits(a).filter(u => u.t !== 'loiter').reduce((t, u) => { const U = UNITS[u.t]; return t + (U.atk[0] + U.atk[1]) * 0.5 * (0.5 + 0.5 * u.hp / U.hp); }, 0) * (G.hasT(a.o, 'drone2') && a.u.some(u => u.t === 'drone') ? 1.2 : 1);
    const eff = Math.max(0.2, 1 - 0.12 * ad) * deny;
    if (k === 'strike' && foes.length) {
      const units = foes.flatMap(x => x.u.map(u => [x, u])); const per = pow * 0.3 * eff / units.length;
      for (const [x, u] of units) { const d = per * (UNITS[u.t].cls === 'air' ? 0.3 : UNITS[u.t].cls === 'naval' ? 0.6 : 1) * UNITS[u.t].def; u.hp -= d; hit(p, a.o, d); }
    }
    if (k === 'interdict' && G.atWar(a.o, owner) || k === 'interdict' && foes.length) {
      let s = G.interdict.get(p); if (!s) G.interdict.set(p, s = new Set()); s.add(a.o);
      const moving = foes.filter(x => x.path.length); const units = moving.flatMap(x => x.u.map(u => [x, u]));
      for (const [, u] of units) { const d = pow * 0.12 * eff / units.length; u.hp -= d; hit(p, a.o, d); }
    }
    // loitering munitions: each one picks a single high-value target and is used up
    if (k === 'strike' && foes.length) for (const u of a.u) {
      if (u.t !== 'loiter' || u.hp <= 0.5) continue;
      const pool = foes.flatMap(x => x.u).filter(v => v.hp > 0.5); if (!pool.length) break;
      const best = Math.max(...pool.map(v => PRIORITY[v.t] || 1)); const cand = pool.filter(v => (PRIORITY[v.t] || 1) === best); const v = cand[Math.floor(G.rnd() * cand.length)];
      u.hp = 0; if (G.rnd() < Math.min(0.6, 0.08 * ad)) continue; // shot down on the way in
      const d = 45 * (UNITS.loiter.atk[UNITS[v.t].cls === 'hard' ? 1 : 0] / 11) * UNITS[v.t].def; v.hp -= d; hit(p, a.o, d);
    }
    // swarms spend themselves as they strike
    if (k === 'strike' || k === 'interdict') for (const u of a.u) if (u.t === 'swarm') u.hp -= UNITS.swarm.hp * 0.03;
    // losses to air defense on the ground
    if (ad) { const live = airUnits(a).filter(u => u.hp > 0.5); for (const u of live) u.hp -= Math.min(5, 0.3 * ad) / live.length * (u.t === 'swarm' ? 1.5 : 1); }
    if (a.o === S.player && a.mis.t === S.t - 1 && k === 'strike') addLog(S, 'war', `Your air wing is striking ${foes.length ? nm(G, foes[0].o) + ' forces' : 'targets'} in ${pn(G, p)}.`, { p });
  }
  if (hits.size) emitFn?.(G, { type: 'hits', hits: [...hits].map(([k, d]) => { const [p, o] = k.split('|').map(Number); return { loc: p, o, d }; }) });
  for (const a of S.armies) a.u = a.u.filter(u => u.hp > 0.5);
  S.armies = S.armies.filter(a => a.u.length);
}
// effects used elsewhere
export function airFire(G, o, loc) { const s = G.S.airsup?.[loc]; if (s == null) return 1; return s === o || G.allied(s, o) ? 1.15 : G.atWar(s, o) ? 0.9 : 1; }
export function interdicted(G, o, p) { const s = G.interdict?.get(p); if (!s) return false; for (const x of s) if (G.atWar(x, o)) return true; return false; }

// map: km -> map units near a province (the projection stretches with latitude)
export function kmScale(W, p) {
  let s = 0, n = 0; for (const e of W.edges[p]) { if (e.to >= W.P) continue; const q = W.provinces[e.to], pr = W.provinces[p]; const km = W.dist(p, e.to); if (km > 5) { s += Math.hypot(q.x - pr.x, q.y - pr.y) / km; n++; } }
  return n ? s / n : 4000 / 40000;
}
