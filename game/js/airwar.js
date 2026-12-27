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
import {surveyMission} from './recon.js';
import {runway} from './airbridge.js';
import {seen} from './spy.js';
import { addLog, newArmy } from './state.js';

export const MISSIONS = {
  recon:{name:'Reconnaissance',verb:'surveying',desc:'Fly one reconnaissance pass from a secure runway. A dated report goes to Military.'},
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
  if(kind==='recon'){
    if(!Number.isInteger(p)||p<0||p>=W.NN)return 'Select a province or sea zone';
    if(!runway(G,a.o,a.loc))return 'Move to a secure air base first';
    if(!a.u.some(u=>['fighter','drone','swarm'].includes(u.t)))return 'Needs fighters or reconnaissance drones';
    if(a.u.some(u=>u.turnaround>S.t))return 'Reconnaissance wing refueling';
    if(p<W.P&&S.prov.o[p]!==a.o&&!G.atWar(a.o,S.prov.o[p])&&!G.allied(a.o,S.prov.o[p]))return 'No overflight rights over neutral territory';
  }else if (p == null || p < 0 || p >= W.P) return 'Pick a province on land';
  if (a.path.length) return 'The wing is still flying to its base';
  const base = S.prov.o[a.loc]; if (kind!=='recon'&&!(base === a.o || G.allied(a.o, base))) return 'The wing needs a base in your or allied territory';
  const d = W.dist(a.loc, p); const r = airRange(a); if (d > r) return `Out of range: ${Math.round(d).toLocaleString()} km, the wing reaches ${r.toLocaleString()} km`;
  const o = S.prov.o[p];
  if (MISSIONS[kind].own && !(o === a.o || G.allied(a.o, o))) return 'Patrols fly over your own or allied ground';
  if (MISSIONS[kind].enemy && !G.atWar(a.o, o) && !S.armies.some(x => x.loc === p && G.atWar(a.o, x.o))) return 'Nothing to strike there: no enemy forces or enemy territory';
  if ((kind === 'patrol' || kind === 'superiority') && !a.u.some(u => UNITS[u.t].atk[2] > 3)) return 'Needs fighters';
  return null;
}
export function setMission(G, a, kind, p) {
  const why = missionProblem(G, a, kind, p); if (why) return { ok: false, msg: why };
  if(kind==='recon'){
    const hours=2+Math.ceil(G.W.dist(a.loc,p)/800);
    const fuel=hours*a.u.length;
    if(G.S.nations[a.o].oil<fuel)return {ok:false,msg:'Reconnaissance needs '+fuel+' oil'};
    G.S.nations[a.o].oil-=fuel;
    a.mis={k:kind,p,t:G.S.t,due:G.S.t+hours,fuel,count:a.u.length};
    return {ok:true,msg:'Report in '+hours+' h · '+fuel+' oil committed'};
  }
  a.mis = { k: kind, p, t: G.S.t }; return { ok: true, msg: `${MISSIONS[kind].name}: ${pn(G, p)}` };
}
export function clearMission(a) { if (a.mis) a.mis = null; }

// Detach a single expendable aircraft. The parent keeps its existing orders.
export function droneTargets(G,a) {
  if(!a || !isAir(a) || !a.u.some(u=>u.t==='loiter' && u.hp>.5) || a.mis?.targetId!=null) return [];
  const flight={...a,u:[{t:'loiter'}]};
  return G.S.armies.filter(x=>x.u.length && G.atWar(a.o,x.o) && seen(G,a.o,x)
    && !missionProblem(G,flight,'strike',x.loc));
}
export function dispatchDrone(G,a,id) {
  const target=droneTargets(G,a).find(x=>x.id===id);
  if(!target || !G.S.armies.includes(a)) return {ok:false,msg:'Target or aircraft unavailable'};
  const flight=a.u.length===1?a:newArmy(G.S,a.o,a.loc,[]);
  if(flight!==a) flight.u=a.u.splice(a.u.findIndex(u=>u.t==='loiter' && u.hp>.5),1);
  flight.mis={k:'strike',p:target.loc,t:G.S.t,targetId:id};
  return {ok:true,msg:'Drone dispatched to '+pn(G,target.loc)};
}

// hourly
export function airMissions(G) {
  const { S, W } = G; const hits = new Map(); const hit = (p, o, d) => { const k = p + '|' + o; hits.set(k, (hits.get(k) || 0) + d); };
  const M = [];
  for (const a of S.armies) if (a.mis) {
    if(a.mis.targetId!=null && !S.armies.some(x=>x.id===a.mis.targetId && x.loc===a.mis.p && G.atWar(a.o,x.o) && seen(G,a.o,x))) {
      if(a.o===S.player) addLog(S,'war','Drone recalled. Target lost.',{p:a.loc});
      clearMission(a);
      continue;
    }
    if (missionProblem(G, a, a.mis.k, a.mis.p)) { if (a.o === S.player) addLog(S, 'war', `An air wing broke off its ${MISSIONS[a.mis.k].name.toLowerCase()} mission over ${pn(G, a.mis.p)}: ${missionProblem(G, a, a.mis.k, a.mis.p)}.`, { p: a.mis.p }); a.mis = null; continue; }
    if(a.mis.k==='recon'){surveyMission(G,a);continue;}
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
  // Individual linked sorties get their own outcome. Never copy hidden
  // opposing formations or inferred enemy losses into the player's report.
  for(const a of M)if(a.mis.supportId!=null)a.mis.supportDamage=0;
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
    const foes = S.armies.filter(x => x.loc === p && G.atWar(a.o, x.o));
    // drone swarms over the target saturate its air defense for everyone on our side striking there
    const swarms = M.filter(b => b.mis.p === p && (b.mis.k === 'strike' || b.mis.k === 'interdict') && (b.o === a.o || G.allied(a.o, b.o))).reduce((t, b) => t + b.u.filter(u => u.t === 'swarm').length, 0);
    const lasers = G.hasT(S.prov.o[p], 'laser1') && airUnits(a).some(u => ['drone', 'swarm', 'loiter'].includes(u.t)) ? 1.6 : 1; // lasers shred drones
    const ad = foes.reduce((t, x) => t + x.u.filter(u => u.t === 'airdef').length, 0) * lasers / (1 + 0.25 * swarms);
    const owner = S.prov.o[p]; const deny = sup[p] != null && G.atWar(sup[p], a.o) ? 0.5 : 1; // flying into enemy-held skies
    const pow = airUnits(a).filter(u => u.t !== 'loiter').reduce((t, u) => { const U = UNITS[u.t]; return t + (U.atk[0] + U.atk[1]) * 0.5 * (0.5 + 0.5 * u.hp / U.hp); }, 0) * (G.hasT(a.o, 'drone2') && a.u.some(u => u.t === 'drone') ? 1.2 : 1);
    const eff = Math.max(0.2, 1 - 0.12 * ad) * deny;
    if (k === 'strike' && foes.length) {
      const units = foes.flatMap(x => x.u.map(u => [x, u])); const per = pow * 0.3 * eff / units.length;
      for (const [x, u] of units) { const d = per * (UNITS[u.t].cls === 'air' ? 0.3 : UNITS[u.t].cls === 'naval' ? 0.6 : 1) * UNITS[u.t].def; u.hp -= d; hit(p, a.o, d); if(a.mis.supportId!=null)a.mis.supportDamage+=d; }
    }
    if (k === 'interdict' && G.atWar(a.o, owner) || k === 'interdict' && foes.length) {
      let s = G.interdict.get(p); if (!s) G.interdict.set(p, s = new Set()); s.add(a.o);
      const moving = foes.filter(x => x.path.length); const units = moving.flatMap(x => x.u.map(u => [x, u]));
      for (const [, u] of units) { const d = pow * 0.12 * eff / units.length; u.hp -= d; hit(p, a.o, d); if(a.mis.supportId!=null)a.mis.supportDamage+=d; }
    }
    // loitering munitions: each one picks a single high-value target and is used up
    if (k === 'strike' && foes.length) for (const u of a.u) {
      if (u.t !== 'loiter' || u.hp <= 0.5) continue;
      const pool = foes.filter(x=>a.mis.targetId==null || x.id===a.mis.targetId).flatMap(x => x.u).filter(v => v.hp > 0.5); if (!pool.length) break;
      const best = Math.max(...pool.map(v => PRIORITY[v.t] || 1)); const cand = pool.filter(v => (PRIORITY[v.t] || 1) === best); const v = cand[Math.floor(G.rnd() * cand.length)];
      u.hp = 0; if (G.rnd() < Math.min(0.6, 0.08 * ad)) continue; // shot down on the way in
      const d = 45 * (UNITS.loiter.atk[UNITS[v.t].cls === 'hard' ? 1 : 0] / 11) * UNITS[v.t].def; v.hp -= d; hit(p, a.o, d); if(a.mis.supportId!=null)a.mis.supportDamage+=d;
    }
    // swarms spend themselves as they strike
    if (k === 'strike' || k === 'interdict') for (const u of a.u) if (u.t === 'swarm') u.hp -= UNITS.swarm.hp * 0.03;
    // losses to air defense on the ground
    if (ad) { const live = airUnits(a).filter(u => u.hp > 0.5); for (const u of live) u.hp -= Math.min(5, 0.3 * ad) / live.length * (u.t === 'swarm' ? 1.5 : 1); }
    if (a.o === S.player && a.mis.t === S.t - 1 && k === 'strike') addLog(S, 'war', `Your air wing is striking ${foes.length ? nm(G, foes[0].o) + ' forces' : 'targets'} in ${pn(G, p)}.`, { p });
  }
  for(const a of M)if(a.mis.supportId!=null){
    const p=a.mis.p,k=a.mis.k,enemySky=sup[p]!=null&&G.atWar(a.o,sup[p]);
    const intercepted=a.u.some(u=>dmg.has(u))||enemySky;
    a.mis.supportOutcome=k==='superiority'&&sup[p]===a.o?{status:'Delivered',detail:'Air cover established for this campaign hour'}:
      a.mis.supportDamage>0?{status:'Hit reported',detail:'Wing reports contact and hits; ground damage not independently confirmed'}:
      intercepted?{status:'Intercepted',detail:'Wing reports hostile air contact; support not confirmed'}:
      k==='strike'?{status:'Missed',detail:'Sortie completed without a reported hit'}:{status:'Unconfirmed',detail:'No confirmed air cover established'};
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
