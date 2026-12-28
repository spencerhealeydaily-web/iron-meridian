// Supply lines (no DOM; runs in Node). DESIGN.md "Terrain and environment".
// Fuel, ammunition and food come from your own (and allied) territory. In friendly land an army is
// supplied by the country around it; once it pushes into enemy or neutral ground, supply has to be
// carried forward through provinces you hold, at truck pace over the real terrain:
//  - roadless mountains and snowed-shut passes mean pack trails (very costly), desert and mud cost more,
//    railways and military roads cost less; enemy-held provinces block it (encirclement)
//  - forward Supply Depots in held ground re-launch supply; overseas armies are fed by sea from your ports,
//    across the sea zones, unless an enemy fleet blockades a zone on the way
// Out of supply (below 50%) an army fights weaker, its vehicles slow for lack of fuel, it loses
// strength every day and cannot heal. Supplying armies far forward costs extra oil and money.
import { UNITS } from './data.js';
import { addLog } from './state.js';
import { moveMul } from './terrain.js';
import { interdicted } from './airwar.js';
import { cyberSupply } from './cyber.js';
import { siegeSupplyFactor } from './containment.js';
import {operates} from './territory.js';
import {localStreet} from './streets.js';
import {structurallyClosed} from './structuralDamage.js';

export const RANGE = 900;   // supply-km at which supply runs out (Logistics Networks: +25%)
export const DEPOT = { steel: 6, money: 0.4, hours: 48 };
const D_ = G => (G.S.depots ||= {});
const pn = (G, p) => G.W.provinces[p].n;

class Heap { constructor() { this.k = []; this.v = []; } get size() { return this.k.length; }
  push(k, v) { const K = this.k, V = this.v; let i = K.length; K.push(k); V.push(v); while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; }
  pop() { const K = this.k, V = this.v; const top = [K[0], V[0]]; const lk = K.pop(), lv = V.pop(); const n = K.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= lk) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = lk; V[i] = lv; } return top; } }

// cost in supply-km of hauling supply along one border, and a word for how it's carried
export function edgeCost(G, e, n) {
  if (e.zz) return { c: e.km * 0.08, how: 'sea' };          // convoys across open sea are cheap per km (across the Pacific: island-hop with depots)
  if (e.shore) return { c: 60 + e.km * 0.5, how: 'sea' };   // loading and landing over a beach or through a port
  if (e.sea) return { c: e.km * 1.6, how: 'sea' };
  const truck = moveMul(e, 'vehicle', n, { u: [] });
  let c, how;
  if (truck > 0) { c = e.km / Math.max(0.2, truck); how = truck < 0.5 ? 'mountain road' : 'road'; }
  else { const foot = moveMul(e, 'foot', n, { u: [] }); if (foot <= 0) return null; c = e.km / Math.max(0.1, foot) * 6; how = 'pack trail'; } // mules and porters
  const w = e.wk; if (w?.rail && !(w.cut && w.cutKind === 'rail')) { c *= 0.4; how = 'railway'; }
  const t = G.W.provinces[e.to].t; if (t) { const desert = t.lc[G.W.terrain.cover.indexOf('desert')] / 100; c *= 1 + 0.5 * desert; }
  return { c, how };
}

// Supply level 0..1 for every province, for one nation. Sources: its own and allied home provinces
// (cost 0). Supply moves on through provinces the nation holds, and reaches one step into any
// province beyond. Forward depots in held ground restart the count.
// Only uninterrupted transport links carry supplies through a province.
function networkIntact(S,p) {
  return operates(S,p,'infra');
}
export function supplyMap(G, nat, {excludeSource=-1,nominal=false}={}) {
  const { S, W } = G; const N = W.provinces.length; const n = S.nations[nat]; const range = RANGE * (n.techs.includes('logi1') ? 1.25 : 1);
  const fr = S.nations.map((_, o) => o === nat || !!G.allied?.(nat, o)); const friendly = o => o >= 0 && fr[o]; // once per map: alliance checks scan the treaty list
  const cost = new Float64Array(N).fill(Infinity), how = new Array(N).fill(null), from = new Int32Array(N).fill(-1); const h = new Heap();
  // sources: home ground only (your own or allies' original provinces, still in friendly hands). Conquered ground carries
  // supply forward but does not create it: that is what forward depots are for.
  const core = p => W.cidx[W.provinces[p].c];
  for (let p = 0; p < N; p++) if (p!==excludeSource && friendly(S.prov.o[p]) && networkIntact(S,p) && friendly(core(p)) && !(S.prov.occBy[p] >= 0 && S.prov.occBy[p] !== nat && S.prov.occ[p] > 0.5)) { cost[p] = 0; h.push(0, p); }
  const D = S.depots || {}; const cyb = nominal ? 1 : cyberSupply(G, nat); // hacked logistics make every leg dearer
  // blockade: an enemy fleet sitting in a sea zone cuts the sea lanes through it
  const blk = new Set(); if(!nominal) for (const x of S.armies) if (x.loc >= W.P && x.u.some(u => UNITS[u.t].cls === 'naval') && G.atWar?.(nat, x.o)) blk.add(x.loc);
  const run = () => {
    while (h.size) {
      const [c, u] = h.pop(); if (c > cost[u]) continue;
      if (c > range * 1.2 || u===excludeSource) continue;
      const sea = u >= W.P; if (sea && blk.has(u)) continue;
      const ou = S.prov.o[u]; if (!sea && !(friendly(ou) || ou === nat) && cost[u] > 0) continue; // supply passes only through ground you hold (or open sea)
      if(!sea && !networkIntact(S,u)) continue;
      for (const e of W.edges[u]) {
        if (e.sea && !sea && !(G.portOf?.(u, nat))) continue; // by sea only from your own ports
        const r = edgeCost(G, e, n); if (!r) continue; const nc = c + r.c * cyb * (!nominal && e.to < W.P && interdicted(G, nat, e.to) ? 2 : 1); // air interdiction doubles the cost
        if (nc < cost[e.to]) { cost[e.to] = nc; how[e.to] = r.how === 'road' && how[u] && how[u] !== 'road' ? how[u] : r.how; from[e.to] = u; h.push(nc, e.to); }
      }
    }
  };
  run();
  // forward depots: a depot still connected to home becomes a fresh source (85%)
  let again = false;
  for (const [k, d] of Object.entries(D)) { const p = +k; if (p===excludeSource || d.o !== nat || d.ready > S.t || S.prov.o[p] !== nat || !operates(S,p,'depot') || !networkIntact(S,p)) continue; if (cost[p] <= range * 0.9 && cost[p] > range * 0.15) { cost[p] = range * 0.15; h.push(cost[p], p); again = true; } } // still connected: it stocks up and sends supply on
  if (again) run();
  const lvl = new Float32Array(N); for (let p = 0; p < N; p++) lvl[p] = Number.isFinite(cost[p]) ? Math.max(0, Math.min(1, 1 - cost[p] / range)) : 0;
  return { lvl, cost, how, from, range };
}

// once per game day per nation: the AI and the daily supply step share it
export function supplyMapCached(G, nat) {
  const day = Math.floor(G.S.t / 24); if (G._smDay !== day) { G._smDay = day; G._sm = new Map(); }
  let m = G._sm.get(nat); if (!m) G._sm.set(nat, m = supplyMap(G, nat)); return m;
}
// Local support follows the same street closures as movement. Troops at the
// contested gate can receive carried supplies from outside, but once inside
// an unsecured or inaccessible gate cannot sustain a full strategic line.
export function localSupplyConnection(G,a,home=false) {
  const {S}=G,p=a.loc,f=S.fronts?.[p];
  if(f?.cityRules!==1)return null;
  const list=f.sites,loc=list[a.site??0]?a.site??0:0;
  const friendly=s=>s&&(s.owner===a.o||G.allied?.(a.o,s.owner))&&!s.contested&&s.by==null&&!structurallyClosed(S,p,s.kind);
  const reachable=i=>i===loc||!localStreet(G,p,{...a,site:loc},list,i)?.blocked;
  const gate=list.findIndex(s=>s.kind==='transport');
  const secured=gate>=0&&friendly(list[gate])&&reachable(gate);
  const atApproach=!home&&gate===loc&&!structurallyClosed(S,p,'transport');
  const external=secured||atApproach?1:.25;
  const available=list.reduce((n,s,i)=>n+(s.supply>0&&friendly(s)&&reachable(i)?s.supply:0),0);
  const depot=list.findIndex(s=>s.kind==='depot');
  const depotConnected=depot>=0&&friendly(list[depot])&&reachable(depot);
  return {external,available,reason:(secured?'Gate connected':atApproach?'At gate approach':'Local gate disconnected')+(depotConnected?' · depot connected':' · no connected depot')};
}
// Daily: every land army gets a.sup (0..1) and a short description; out of supply it wears down.
// Returns per-nation supply costs, which the economy deducts.
export function dailySupply(G, allied, hasPort) {
  const { S, W } = G; G.allied = (a, b) => allied(G, a, b); G.portOf = (p, nat) => S.prov.o[p] === nat && hasPort(S, p);
  const costs = {};
  for (const a of S.armies) {
    if (!a.u.length || !a.u.some(u => UNITS[u.t].cls === 'soft' || UNITS[u.t].cls === 'hard')) { a.sup = 1; delete a.supLocal; continue; }
    const owner = S.prov.o[a.loc], core = W.cidx[W.provinces[a.loc].c]; const fr = o => o === a.o || allied(G, a.o, o); const home = fr(owner) && fr(core); // conquered ground needs supplying
    const prev = a.sup ?? 1;
    const local=localSupplyConnection(G,a,home);
    if(local)a.supLocal=local.reason;else delete a.supLocal;
    if (home) {
      const output=S.fronts?.[a.loc]?.output ?? 1;
      a.sup=local?Math.min(1,output*local.external+Math.min(local.external===1?.4:.2,local.available)):output*(networkIntact(S,a.loc)?1:.65);
      a.supHow = null; a.supKm = 0;
    }
    else {
      const m = supplyMapCached(G, a.o);
      // Isolated troops can forage locally, but multiple captured facilities
      // cannot replace a severed line. Contested sites supply neither side.
      const available=local?.available??(S.fronts?.[a.loc]?.sites.reduce((n,s)=>n+(s.owner===a.o && !s.contested && s.by==null ? s.supply : 0),0) || 0);
      const external=m.lvl[a.loc]*(local?.external??1);
      const bonus=Math.min(external>0 && (!local || local.external===1) ? .4 : .2,available);
      a.sup = Math.min(1,+external.toFixed(2) + bonus); a.supKm = Number.isFinite(m.cost[a.loc]) ? Math.round(m.cost[a.loc]) : null; a.supHow = m.how[a.loc];
      // carrying it costs: oil for the trucks and the vehicles, money for everything
      const n = S.nations[a.o]; const far = 1 + (a.supKm ?? m.range) / m.range; const veh = a.u.filter(u => UNITS[u.t].cls === 'hard').length;
      const c = costs[a.o] ||= { oil: 0, money: 0 }; c.oil += (0.04 * veh + 0.01 * a.u.length) * far; c.money += 0.003 * a.u.length * far;
      if (n.oil <= 0 && veh) a.sup = Math.min(a.sup, 0.3); // no fuel at home, none at the front
    }
    if (owner===a.o) a.sup *= siegeSupplyFactor(S,a.loc,owner);
    if (a.sup < 0.5) { // hungry, short of ammunition and fuel
      for (const u of a.u) u.hp = Math.max(0.1 * maxOf(G, a.o, u.t), u.hp - (0.5 - a.sup) * 0.04 * maxOf(G, a.o, u.t)); // never below 10% from hunger alone
      if (prev >= 0.5 && a.o === S.player) { const msg = `An army in ${pn(G, a.loc)} is out of supply (${Math.round(a.sup * 100)}%): it will weaken every day until supply reaches it.`; addLog(S, 'supply', msg, { p: a.loc, a: a.o }); emitFn?.(G, { type: 'supply', o: a.o, army: a.id, msg }); }
    }
  }
  for (const [o, c] of Object.entries(costs)) { const n = S.nations[o]; n.oil = Math.max(0, n.oil - c.oil); n.money -= c.money; }
  return costs;
}
let maxOf = (G, o, t) => UNITS[t].hp; export function setMaxHP(f) { maxOf = f; }
let emitFn = null; export function setSupplyEmitter(f) { emitFn = f; }

// effects used by combat and movement
export const supplyFire = a => (a.sup ?? 1) >= 0.5 ? 1 : 0.5 + a.sup;          // 50%..100% fighting strength
export const supplySpeed = a => (a.sup ?? 1) >= 0.5 ? 1 : 0.4 + 1.2 * a.sup;  // vehicles without fuel crawl
export const supplied = a => (a.sup ?? 1) >= 0.5;

// ---------- forward supply depots ----------
export function depotProblem(G, nat, p) {
  const { S } = G; const n = S.nations[nat];
  if (S.prov.o[p] !== nat) return 'You must hold this province';
  if (D_(G)[p]?.o === nat) return 'There is already a depot here';
  if (S.prov.occBy[p] >= 0 && S.prov.occBy[p] !== nat && S.prov.occ[p] > 0) return 'Province under attack';
  if (n.steel < DEPOT.steel || n.money < DEPOT.money) return `Needs ${DEPOT.steel} steel and $${DEPOT.money}B`;
  return null;
}
export function buildDepot(G, nat, p) {
  const why = depotProblem(G, nat, p); if (why) return { ok: false, msg: why };
  const n = G.S.nations[nat]; n.steel -= DEPOT.steel; n.money -= DEPOT.money;
  D_(G)[p] = { o: nat, t: G.S.t, ready: G.S.t + DEPOT.hours };
  return { ok: true, msg: `Supply depot going up in ${pn(G, p)}: ready in 2 days` };
}
// depots fall with their province
export function tickDepots(G) { const D = D_(G); for (const k of Object.keys(D)) if (G.S.prov.o[+k] !== D[k].o) delete D[k]; }
