import {availableAims,settleAim} from './warAims.js';
import {handover,occupationDay} from './occupation.js';
import {supportBeforeTick,supportAfterTick,holdForSupport,accountSupportOil} from './operationSupport.js';
import {burstPace,burstFuel,burstEffort} from './blitz.js';
import {checkAssaults,updateAssaults} from './assault.js';
import {orderFactor} from './stateBusiness.js';
import {contract,settleContract,noteDestroyed} from './serviceRecords.js';
import {personnel as postPersonnel} from './forces.js';
import {publicResponse,choice,consequence,warChoice,warRecord,peaceRecord} from './decisions.js';
import {resolveChecks} from './corroboration.js';
import {recoveryTick,serviceFactor} from './recovery.js';
import {officeTick} from './presidency.js';
import {openPort,escortCount,serviceFleets,offshore,spendCells} from './fleetDuty.js';
import {reviewBases} from './facilities.js';
import {resupplyShields} from './posture.js';
import {SUPPORT} from './data.js';
import { dailyIntegrity } from "./integrity.js";
import { hospital, occupiedProduction, serviceRules, localCommandFactor, localDefense } from './services.js';
import { flankBonus, entrySite, sites, refreshSites, operates, initFronts, clearFront, reconcile, tickFronts } from './territory.js';
import {stackFireFactor} from './strongpoints.js';
// Pure simulation: hourly ticks, daily economy, player/AI actions. No DOM.
import { UNITS, BUILDINGS, BLD_ORDER, TECH_BY_ID, OIL, URANIUM, STEEL, techFx, PACE, AMMO, FUEL } from './data.js';
import { rng, getB, setB, addLog, addNews, newArmy, fmtDate, migrateState, setStart } from './state.js';
import { weeklyDiplomacy, initBlocs } from './worlddip.js';
import { initLeaders, weeklyPolitics, onAttacked, isDemocracy } from './personality.js';
import { initGov, weeklyGov, onDecision, incomeMult, wearMult, agencyCost, dailyBrief, standingOrders, agencyShare } from './government.js';
import { ghosts, seen as seenBy, SAT_EVERY, updateIntel } from './spy.js';
import { initCrime, weeklyCrime, crimeIncome } from './crime.js';
import { initMigration, migrationWeekly } from './migration.js';
import { initSociety, weeklySociety } from './society.js';
import { initMedia, weeklyMedia, mediaDrift } from './media.js';
import { weeklyIncidents, justified } from './incidents.js';
import { weeklyIntervene, strangleLoss } from './intervene.js';
import { initTerror, weeklyTerror } from './terror.js';
import { initLiving, weeklyLiving, livingMult } from './living.js';
import { weeklyStrategy } from './strategist.js';
import { dailyCorrespondence } from './voice.js';
import { initFrontier, weeklyFrontier, aiFrontier, aiIncomeMult, aiResearchMult } from './frontier.js';
import { initCosmos, dailyCosmos, aiCosmos } from './cosmos.js';
import { aiDefenseWeek } from './aiCityDefense.js';
import { facilityRule, facilitySiteKind } from './facilityCatalog.js';
import { hourlyFront, dailyFront, aiFront } from './frontwar.js';
import { hourlyStar, dailyStar, aiStar } from './starcmd.js';
import { dailyEnd, weeklyEnd, aiEnd, pactBlocks } from './endgame.js';
import { dailyStarWar, aiStarWar } from './starwar.js';
import { startProtest, coup } from './politics.js';
import { redeploy } from './ai.js';
import { emergencySession, unDaily, onWar, unSanctionLoss, closeVotes, propose as unPropose } from './un.js';
import { spyDaily, setSpyEmitter } from './spy.js';
import { stabParts, homeFront, protestFactor, weeklyHomeFront, noteLosses, setPoliticsEmitter } from './politics.js';
import { peaceDaily, puppetsOf, masterOf } from './peace.js';
import {landFlights,supportBase} from './airbridge.js';
import {delivery,recordStrike,defense,defenseLevel,expend,replenish} from './strategic.js';
import { basing, initDoctrine, firstUseBlocked, noteUse, doctrineOf, detection, weeklyAlarms, alarmTick, counterforce, raise, rungOf, addSoot, winterFactor, winterDaily, initNPT, startProgram, weeklyNonProlif, armsDaily, capOf } from './nuclear.js';
import { marketDaily } from './market.js';
import { debtDaily, underIMF } from './debt.js';
import { burn, shortageLoss, civOil } from './energy.js';
import { refugeeDaily, popWeekly } from './pop.js';
import { techCost, weeklyTechTrade } from './techtrade.js';
import { weeklyEvents, eventLoss, revolution } from './events.js';
import { chronicleDaily } from './chronicle.js';
import { recordStats } from './stats.js';
import { moraleDaily, moraleOf, moraleFactor, scoreDaily, buildPaper, noteTransfer, noteBattleLoss } from './empire.js';
export { moraleOf } from './empire.js';
import { checkAchievements } from './achievements.js';
import { maxLevel, lvlAtk, lvlDef, upgradeArmy, upgradeProblem } from './upgrade.js';
import { devEffects, aiPaths, industryDiscount } from './devpath.js';
import { cyberDaily, setCyberEmitter, cyberIncomeLoss, cyberFire, cyberSpeed } from './cyber.js';
import { aiDaily, aiOnWarDeclared, aiNuclearResponse, neighborsOf } from './ai.js';
import { armyMobility, moveMul, blockReason, exposed } from './terrain.js';
import { tickOps } from './ops.js';
import { syncBridges, riverAssault, assaulting, setEmitter } from './bridges.js';
import { syncWorks, tickWorks, sabotageWorks, railIncome, setWorksEmitter } from './works.js';
import { updateSeasons, wearToday } from './seasons.js';
import { dailySupply, tickDepots, supplyFire, supplySpeed, setMaxHP, setSupplyEmitter } from './supply.js';
import { airMissions, airFire, interdicted, setAirEmitter } from './airwar.js';
import { tickMissiles, setMissileEmitter } from './missiles.js';
import { secTick, issueUltimatum } from './security.js';
import { CREATIVE } from './scenario.js';
import { cmdFire, cmdGuard, commandTick } from './command.js';
import { missionsTick } from './missions.js';
import { cardsTick } from './cards.js';
import { challengeTick } from './challenges.js';
import { carrierStrikes, navalFire, navalTaken, updateBlockades, blockadeLoss, hiddenSubs, setNavalEmitter } from './naval.js';

export const PRICE_T = [0, 1, 0.9, 0.6, 0.4, 0.25];
const NB = BLD_ORDER.length;

// G = { W, S, rnd, warSet, notify(fn) }
// Balance (tools/balance.mjs): with the default 12% development budget, rich nations grow about 2.5% a year and poor ones 6-8%
export const GROWTH_K = 0.11, BASE_GROWTH = 0.012;
export function makeG(W, S) {
  { const m = migrateState(S); if (!m.ok) throw new Error(m.reason); } setStart(S.start);
  const G = { W, S, rnd: rng(S), warSet: new Set(), listeners: [], btl: new Set(), btlT: new Map() };
  // Prior daily income drives decisions before the next economic update.
  // Older saves have no snapshot and retain their existing first-day fallback.
  if (Array.isArray(S.lastDailyIncome) && S.lastDailyIncome.length === W.N &&
      S.lastDailyIncome.every(Number.isFinite)) G._inc = S.lastDailyIncome;
  if (!S.op0) S.op0 = S.op.slice();
  { const K = BLD_ORDER.length, P = W.P, k0 = S.prov.b.length / P; if (k0 !== K && Number.isInteger(k0)) { const b = new Array(P * K).fill(0); for (let p = 0; p < P; p++) for (let j = 0; j < Math.min(k0, K); j++) b[p * K + j] = S.prov.b[p * k0 + j]; S.prov.b = b; } } // saves from before new building kinds
  refreshWars(G); syncBridges(G); syncWorks(G); updateSeasons(G); setMaxHP((G2, o, t) => maxHP(G2.S.nations[o], t)); setSupplyEmitter(emit); G.allied = (x, y) => allied(G, x, y); G.ultimatum = (i, amt) => issueUltimatum(G, i, amt, secCtx(G)); G.startProtest = (x, riot) => startProtest(G, x, riot); G.atWar = (x, y) => atWar(G, x, y); G.unRegime = i => unSanctionLoss(G, i) > 0; G.hasT = (o, t) => hasT(S.nations[o], t); setNavalEmitter(emit); setAirEmitter(emit); setMissileEmitter(emit); initBlocs(G); initLeaders(G); initGov(G, isDemocracy); G.op = (a, b) => op(G, a, b); G.addOp = (a, b, d) => addOp(G, a, b, d); G.declareWar = (a, b, r) => declareWar(G, a, b, r); G.makePeace = (a, b) => makePeace(G, a, b); G.sanction = (a, b) => sanction(G, a, b); G.cancelTreaty = (a, b, t) => cancelTreaty(G, a, b, t); G.coup = i => coup(G, i); G.revolution = i => revolution(G, i); G.neighbors = i => neighborsOf(G, i); G.enemies = i => enemiesOf(G, i); G.protest = (i, riot) => startProtest(G, i, riot); initCrime(G); if (initMigration(G) || !S.migr.flows || !Object.keys(S.migr.flows).length) migrationWeekly(G, { neighbors: i => neighborsOf(G, i) }, true); initSociety(G); initMedia(G); initTerror(G); initLiving(G); initFrontier(G); initCosmos(G); initDoctrine(G); initNPT(G); setSpyEmitter(emit); setCyberEmitter(emit); setPoliticsEmitter(emit); initFronts(G); G.portOf = (p, nat) => S.prov.o[p] === nat && getB(S, p, 'port') > 0 && operates(S,p,'port'); setEmitter(emit); setWorksEmitter(emit);
  return G;
}
export const secCtx = G => ({ op: (a, b) => op(G, a, b), addOp: (a, b, d) => addOp(G, a, b, d), gift: (a, b, x) => gift(G, a, b, x), declareWar: (a, b, why) => declareWar(G, a, b, why), strength: i => nationStrength(G, i), atWar: (a, b) => atWar(G, a, b), emit: ev => emit(G, ev) });
// creative mode (scenario.js): the player's stocks are kept full
export function creativeTopUp(G) { const n = G.S.nations[G.S.player]; if (!n?.alive) return; for (const [k, v] of Object.entries(CREATIVE)) if (!(n[k] >= v)) n[k] = v; }
export function emit(G, ev) { for (const f of G.listeners) try { f(ev); } catch (e) { console.error(e); } }

// ---------- relations ----------
export const op = (G, a, b) => G.S.op[a * G.W.N + b];
export function addOp(G, a, b, d) { const k = a * G.W.N + b; G.S.op[k] = Math.max(-100, Math.min(100, Math.round(G.S.op[k] + d))); }
export function refreshWars(G) { G.warSet = new Set(); for (const [a, b] of G.S.wars) { G.warSet.add(a * G.W.N + b); G.warSet.add(b * G.W.N + a); } }
export const atWar = (G, a, b) => G.warSet.has(a * G.W.N + b);
export const hasTreaty = (G, a, b, type) => G.S.treaties.some(t => t.type === type && ((t.a === a && t.b === b) || (t.a === b && t.b === a)));
export const allied = (G, a, b) => a === b || hasTreaty(G, a, b, 'alliance');
export const canPass = (G, o, owner) => o === owner || atWar(G, o, owner) || allied(G, o, owner) || hasTreaty(G, o, owner, 'access');
export const enemiesOf = (G, a) => G.S.wars.filter(w => w[0] === a || w[1] === a).map(w => (w[0] === a ? w[1] : w[0]));
export const treatiesOf = (G, a) => G.S.treaties.filter(t => t.a === a || t.b === a);
export const hasT = (n, id) => n.techs.includes(id);
export const nm = (G, i) => G.W.countries[G.W.codes[i]].name;
export const pn = (G, p) => G.W.provinces[p].n;

// ---------- unit helpers ----------
export function maxHP(n, t) { const u = UNITS[t]; return u.hp * (u.cls === 'soft' && hasT(n, 'land2') ? 1.15 : 1) * (1 + techFx(n, 'hp.' + u.cls) + techFx(n, 'hp.' + t)); }
export function atkMult(n, t) {
  const u = UNITS[t]; let m = 1;
  if ((u.cls === 'soft' || u.cls === 'hard') && hasT(n, 'land3')) m *= 1.15;
  if (t === 'armor' && hasT(n, 'armor2')) m *= 1.2;
  if (u.cls === 'air' && hasT(n, 'jet2')) m *= 1.25;
  if (t === 'drone' && hasT(n, 'drone2')) m *= 1.3;
  if (t === 'navy' && hasT(n, 'navy2')) m *= 1.25;
  return m * (1 + techFx(n, 'atk.' + u.cls) + techFx(n, 'atk.' + t)); // the expanded tree's generic effects
}
export function armyDomain(a) { const c = new Set(a.u.map(x => UNITS[x.t].cls)); if (c.size === 1 && c.has('air')) return 'air'; if (c.size === 1 && c.has('naval')) return 'naval'; return 'land'; }
// Accumulate exertion on units so splitting or merging cannot reset it.
export function fatigue(a){
  return a.u.reduce((sum,u)=>sum+(u.exertion||0),0)/Math.max(1,a.u.length);
}
export function armySpeed(G, a, sea, loc = a.loc) {
  const n = G.S.nations[a.o]; const dom = armyDomain(a);
  let s = Math.min(...a.u.map(x => UNITS[x.t].spd));
  if (dom === 'land') {
    s *= 1 + techFx(n, 'spd.land');
    if (sea) s = 380;
    else { s*=1-fatigue(a)/400; if (interdicted(G, a.o, loc) || (a.path?.[0] != null && interdicted(G, a.o, a.path[0]))) s *= 0.5; // roads under air attack
      s *= cyberSpeed(G, a.o); // logistics systems hacked
      s *= serviceFactor(G.S,loc); if (operates(G.S,loc,'infra') && (G.S.prov.o[loc] === a.o || allied(G, a.o, G.S.prov.o[loc]))) s *= 1 + 0.2 * getB(G.S, loc, 'infra'); if (hasT(n, 'logi1')) s *= 1.15; if (a.u.some(u => UNITS[u.t].cls === 'hard')) s *= supplySpeed(a); } // no fuel, no speed
  }
  return s * PACE; // km per game day (PACE: see data.js)
}
export function armyStrength(a) { return a.u.reduce((s, x) => s + x.hp / UNITS[x.t].hp * (UNITS[x.t].atk[0] + UNITS[x.t].atk[1]) * 0.5 + x.hp / 40, 0); }
export function nationStrength(G, i) { return G.S.armies.reduce((s, a) => s + (a.o === i ? armyStrength(a) : 0), 0); }

// ---------- pathfinding (Dijkstra in travel-days) ----------
class MinHeap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, val) {
    const k = this.k, v = this.v; let i = k.length; k.push(key); v.push(val);
    while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
    k[i] = key; v[i] = val;
  }
  pop() {
    const k = this.k, v = this.v; const top = [k[0], v[0]]; const lk = k.pop(), lv = v.pop(); const n = k.length;
    if (n) {
      let i = 0;
      for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= lk) break; k[i] = k[c]; v[i] = v[c]; i = c; }
      k[i] = lk; v[i] = lv;
    }
    return top;
  }
}
export function findPath(G, a, dest, opts = {}) {
  const { W, S } = G; const dom = armyDomain(a); const mob = dom === 'land' && !opts.ignoreTerrain ? armyMobility(a) : null;
  if (a.loc === dest) return [];
  const okNode = p => {
    if (dom === 'air') return true;
    if (p >= W.P) return !(opts.noSea && dom === 'land'); // open sea: fleets sail it, armies cross it on transports (noSea: stay on land)
    if (dom === 'naval' && !W.provinces[p].coast) return false;
    if (dom === 'naval') return true; // navies sail anywhere along coasts
    if (dom === 'land' && S.peace?.dmz?.[p] && S.peace.dmz[p].o === a.o && S.peace.dmz[p].until > S.t) return false; // a demilitarized zone of our own
    return canPass(G, a.o, S.prov.o[p]) || (opts.previewBorders && S.nations[S.prov.o[p]]?.alive);
  };
  if (!okNode(dest)) return null;
  const NN = W.NN || W.P; const dist = new Float64Array(NN).fill(Infinity), prev = new Int32Array(NN).fill(-1);
  const heap = new MinHeap(); heap.push(0, a.loc); dist[a.loc] = 0;
  const baseSpd = dom === 'land' ? armySpeed(G, a, false, a.loc) : Math.min(...a.u.map(x => UNITS[x.t].spd)) * PACE;
  while (heap.size) {
    const [d, u] = heap.pop();
    if (d > dist[u]) continue; if (u === dest) break;
    for (const e of W.edges[u]) {
      if (!okNode(e.to)) continue;
      if (dom === 'naval' && (W.seas ? !e.sea || e.fixed >= 0 : !e.sea && !(W.provinces[u].coast && W.provinces[e.to].coast))) continue; // ships stay on the water
      // entering enemy territory is fine, but don't path *through* enemy armies' provinces cheaply
      const tm = mob ? moveMul(e, mob, S.nations[a.o], a) : 1; if (tm <= 0) continue; // terrain: vehicles can't cross mountains without a road
      const spd = e.sea && dom === 'land' ? 380 * PACE : baseSpd * tm; // the marching speed (techs, roads, supply), so the route chosen is the quickest shown
      let nd = d + e.km / spd;
      if (opts.previewBorders && e.to<W.P && S.prov.o[u]!==S.prov.o[e.to] && !canPass(G,a.o,S.prov.o[e.to])) nd+=1000;
      if (dom === 'land' && e.sea && u < W.P && e.to >= W.P) nd += 0.6; // embarking takes time: go round by land unless the sea really is quicker
      if (dom === 'land' && S.prov.o[e.to] !== a.o && atWar(G, a.o, S.prov.o[e.to])) nd += 0.6 / PACE; // capture delay
      if (nd < dist[e.to]) { dist[e.to] = nd; prev[e.to] = u; heap.push(nd, e.to); }
    }
  }
  if (prev[dest] === -1) return null;
  const path = []; for (let p = dest; p !== a.loc; p = prev[p]) path.push(p);
  return path.reverse();
}

// ---------- actions ----------
// why there is no route: terrain (with the blocking border) or politics
export function routeBlock(G, a, dest) {
  const free = findPath(G, a, dest, { ignoreTerrain: true }); if (!free) return null;
  let loc = a.loc; for (const q of free) { const e = G.W.edges[loc].find(x => x.to === q); const r = e && blockReason(G.W, a, loc, e); if (r) return r; loc = q; }
  return null;
}
export function returnPort(G,a){
  if(a?.o!==G.S.player||!G.S.armies.includes(a)||armyDomain(a)!=='naval')return;
  const ports=[];
  for(let p=0;p<G.W.P;p++)if(openPort(G,a.o,p)&&G.W.provinces[p].coast)ports.push(p);
  ports.sort((p,q)=>G.W.dist(a.loc,p)-G.W.dist(a.loc,q));
  for(const p of ports){
    const path=findPath(G,a,p);
    if(path)return {p,path,hours:Math.ceil(pathDays(G,path[0]===a.path[0]?a:{...a,prog:0},path)*24)};
  }
}
export function moveArmy(G, army, dest, opts = {}) {
  let path = findPath(G, army, dest, opts.noSea ? { noSea: true } : {});
  if (!path && opts.noSea && opts.seaFallback) path = findPath(G, army, dest);
  if (!path && opts.quiet) return { ok: false, msg: 'No route' }; // the AI doesn't need the reason
  if (!path) { const tb = routeBlock(G, army, dest); return tb ? { ok: false, terrain: tb, msg: tb.msg } : { ok: false, msg: 'No route — you need war, an alliance or military access to enter that territory.' }; }
  delete army.burst;
  if (army.mis) army.mis=null;
  // An onward order along the same road should not send the column back.
  if (!path.length || path[0]!==army.path[0]) army.prog=0;
  army.priority=null; army.march=null; army.path = path; return { ok: true, msg: `${path.length} provinces` };
}
// queue a waypoint: route onward from the end of the current path
export function extendMove(G, army, dest) {
  if (!army.path.length) return moveArmy(G, army, dest);
  const end = army.path[army.path.length - 1]; if (end === dest) return { ok: true, msg: 'already headed there' };
  const more = findPath(G, { ...army, loc: end }, dest);
  if (!more) { const tb = routeBlock(G, { ...army, loc: end }, dest); return tb ? { ok: false, terrain: tb, msg: tb.msg } : { ok: false, msg: 'No route from the last waypoint — you need war, an alliance or military access to enter that territory.' }; }
  army.path = army.path.concat(more); return { ok: true, msg: `${army.path.length} provinces` };
}
// estimated game days to walk a path (ignores battles; adds the capture pause in enemy land)
export function pathDays(G, a, path) {
  const { W, S } = G; const dom = armyDomain(a); let loc = a.loc, d = 0, first = true;
  for (const to of path) {
    const e = W.edges[loc].find(x => x.to === to); if (!e) return Infinity;
    const tm = dom === 'land' ? moveMul(e, armyMobility(a), S.nations[a.o], a) || 0.01 : 1;
    d += Math.max(0, e.km - (first ? a.prog || 0 : 0)) / (armySpeed(G, a, e.sea, loc) * tm); first = false;
    if (dom === 'land' && S.prov.o[to] !== a.o && atWar(G, a.o, S.prov.o[to])) d += 0.6;
    loc = to;
  }
  return d;
}
// is the army standing still this tick even though it has orders? (capturing, or AI holding to fight)
export function armyHolds(G, a) {
  const S = G.S; const dom = armyDomain(a);
  if (dom === 'land' && S.prov.o[a.loc] !== a.o && atWar(G, a.o, S.prov.o[a.loc])) {
    const next=S.prov.o[a.path[0]];
    return next!==a.o && !(next!=null && allied(G,a.o,next));
  }
  if (dom === 'land' && a.loc < G.W.P && a.o !== S.player && S.armies.some(b => b.loc === a.loc && b !== a && atWar(G, a.o, b.o) && armyDomain(b) !== 'air')) return true;
  return false;
}
// progress along the current edge for drawing: the stored hourly value plus the part of the
// next tick that has already elapsed in real time (frac 0..1), so markers glide instead of hop
export function displayProg(G, a, frac) {
  if (!a.path.length) return 0;
  const e = G.W.edges[a.loc].find(x => x.to === a.path[0]); if (!e) return 0;
  if (!frac || armyHolds(G, a)) return Math.min(e.km, a.prog);
  const tm = armyDomain(a) === 'land' ? moveMul(e, armyMobility(a), G.S.nations[a.o], a) : 1;
  return Math.min(e.km, a.prog + armySpeed(G, a, e.sea) * tm * (a.burst?burstPace:1) / 24 * Math.max(0, Math.min(1, frac)));
}

export function bCost(G, nat, p, k, lvl = getB(G.S,p,k) + G.S.prov.q[p].filter(q=>q.k==='b' && q.id===k).length) {
  const n = G.S.nations[nat];
  const disc = (k === 'industry' ? industryDiscount(G, nat) : 1) * (1 - techFx(n, 'bld')); // manufacturing path; construction research
  return { money: BUILDINGS[k].cost * (lvl + 1) * PRICE_T[n.tier] * (1 + lvl * 0.5) * disc, steel: 4 * (lvl + 1) };
}
export function formation(t) { return [t,...(SUPPORT[t]||[])]; }
export function trainingHours(G,p,t) {
  const industry=p!=null && operates(G.S,p,'industry') ? getB(G.S,p,'industry') : 0;
  const o=G.S.prov.o[p];
  const surge=o===G.S.player&&industry&&G.S.wars.some(([a,b])=>a===o||b===o)&&
    formation(t).some(k=>G.S.replacementNeeds?.[k]>0);
  return (o===G.S.player?orderFactor(G,t):1)*formation(t).reduce((h,k)=>h+24*UNITS[k].days,0)/(1+.15*industry+.1*townLevel(G.S.boroughs?.[p],1)+(surge ? .25 : 0));
}
export function uCost(G,nat,t) {
  const c={};
  for(const k of formation(t)) for(const [r,v] of Object.entries(UNITS[k].cost)) c[r]=(c[r]||0)+v;
  c.money*=Math.sqrt(PRICE_T[G.S.nations[nat].tier]);
  return c;
}
function canPay(n, c) { return Object.entries(c).every(([k, v]) => (n[k] || 0) >= v - 1e-9); }
function pay(n, c) { for (const [k, v] of Object.entries(c)) n[k] -= v; }
export function missing(n, c) { return Object.entries(c).filter(([k, v]) => (n[k] || 0) < v - 1e-9).map(([k]) => k); }

// Check the construction footprint only. Capturing a town does not
// prevent upgrading a separate rail junction in the same province.
function constructionBlock(S,nat,p,k) {
  if (S.prov.o[p] !== nat) return 'Not your province';
  const kind = facilitySiteKind(k);
  const site=S.fronts?.[p]?.sites.find(s=>s.kind===kind);
  if (!site) return null;
  if (site.owner!==nat) return 'Site occupied';
  return site.contested || site.by!=null ? 'Site contested' : null;
}
import {effectiveLevel as townLevel,settle,occupiedCity} from './borough.js';
export function canBuild(G, nat, p, k) {
  const town=G.S.boroughs?.[p];
  if(town?.job && settle(town,Date.now()).job)return 'Builder busy in the city';
  const { S, W } = G; const n = S.nations[nat]; const b = BUILDINGS[k];
  if(!b || !facilityRule(k))return 'Unknown facility';
  const blocked=constructionBlock(S,nat,p,k);
  if (blocked) return blocked;
  if (getB(S, p, k) + S.prov.q[p].filter(q => q.k === 'b' && q.id === k).length >= 3) return 'Max level';
  if (b.coast && !W.provinces[p].coast) return 'Needs coastline';
  if (b.tech && !hasT(n, b.tech)) return `Needs ${TECH_BY_ID[b.tech].name}`;
  return null;
}
export function build(G, nat, p, k) {
  const err = canBuild(G, nat, p, k); if (err) return { ok: false, msg: err };
  const n = G.S.nations[nat]; const c = bCost(G, nat, p, k);
  if (!canPay(n, c)) return { ok: false, msg: 'Not enough ' + missing(n, c).join(', ') };
  pay(n, c); G.S.prov.q[p].push({ k: 'b', id: k, left: BUILDINGS[k].days * 24, tot: BUILDINGS[k].days * 24, c });
  return { ok: true };
}
export function canRecruit(G, nat, p, t) {
  const { S } = G; const n = S.nations[nat]; const u = UNITS[t];
  if (S.prov.o[p] !== nat) return 'Not your province';
  if (underIMF(G, nat)) return 'IMF conditions: no new recruitment until the loan programme ends';
  for(const k of formation(t)) {
    const tech=UNITS[k].tech;
    if(tech && !hasT(n,tech)) return 'Needs '+TECH_BY_ID[tech].name;
  }
  if (u.base && (getB(S, p, u.base) < 1 || !operates(S,p,u.base))) return `Needs ${BUILDINGS[u.base].name}`;
  if (S.prov.occBy[p] >= 0 && S.prov.occ[p] > 0) return 'Province under attack';
  if (S.prov.q[p].length >= 6) return 'Queue full';
  return null;
}
export function recruit(G, nat, p, t) {
  const err = canRecruit(G, nat, p, t); if (err) return { ok: false, msg: err };
  const n = G.S.nations[nat]; const c = uCost(G, nat, t);
  if (!canPay(n, c)) return { ok: false, msg: 'Not enough ' + missing(n, c).join(', ') };
  pay(n, c); const h = trainingHours(G,p,t);
  const order={k:'u',id:t,members:formation(t),left:h,tot:h,c};
  if(nat===G.S.player)contract(G.S,p,order);
  G.S.prov.q[p].push(order);
  return { ok: true };
}
// cancel a queued item: a full refund if work had not started, half once under way
export function cancelItem(G, nat, p, i) {
  const { S } = G; const q = S.prov.q[p]?.[i]; if (!q || S.prov.o[p] !== nat) return { ok: false, msg: 'Nothing to cancel' };
  const started = q.left < q.tot; const f = q.inherited?0:started ? 0.5 : 1; const n = S.nations[q.sponsor??nat];
  for (const [r, v] of Object.entries(q.c || {})) n[r] = (n[r] || 0) + v * f;
  settleContract(S,q,'Cancelled');
  S.prov.q[p].splice(i, 1);
  return { ok: true, msg: `Cancelled: ${q.k === 'b' ? BUILDINGS[q.id].name : UNITS[q.id].name} (${q.inherited?'no':started ? 'half' : 'full'} refund).` };
}
export function rushCost(G, nat, p, i = 0) {
  const q = G.S.prov.q[p][i];
  if (!q) return 0;
  const base = q.k === 'b' ? q.c?.money ?? bCost(G,nat,p,q.id,getB(G.S,p,q.id)).money : q.c?.money ?? uCost(G,nat,q.id).money;
  return Math.max(0.01, base * 0.6 * q.left / q.tot);
}
export function rush(G, nat, p, i = 0) {
  const q = G.S.prov.q[p][i];
  if (!q || G.S.prov.o[p]!==nat) return {ok:false,msg:'Nothing to rush'};
  const blocked = q.k==='b' && constructionBlock(G.S,nat,p,q.id);
  if (blocked) return {ok:false,msg:blocked};
  const c = rushCost(G, nat, p, i), n = G.S.nations[nat];
  if (n.money < c) return { ok:false, msg:'Not enough money' };
  n.money -= c;
  q.left = 0;
  finishItem(G,p,q);
  return {ok:true};
}

export function buyTech(G, nat, id) {
  const n = G.S.nations[nat]; const t = TECH_BY_ID[id];
  if (hasT(n, id)) return { ok: false, msg: 'Already researched' };
  if (!t.req.every(r => hasT(n, r))) return { ok: false, msg: 'Prerequisites missing' };
  if (pactBlocks(G, nat, id)) return { ok: false, msg: 'Paused by the AI pact you signed' };
  const cost = techCost(G, nat, id); // cheaper when allies and trade partners already know it
  if (n.rp < cost) return { ok: false, msg: `Need ${cost} RP` };
  n.rp -= cost; n.techs.push(id);
  if (id === 'nuke1') { startProgram(G, nat, nukeCtx(G)); return { ok: true }; }
  return { ok: true };
}

export function splitArmy(G, army, idxs) {
  if(army.raid)return null; // A limited patrol must keep its assigned group until it returns.
  const attached=new Set(idxs.map(i=>army.u[i]?.formation).filter(Boolean));
  const chosen=new Set(idxs);
  idxs=army.u.flatMap((u,i)=>chosen.has(i)||attached.has(u.formation)?[i]:[]);
  if (!idxs.length || idxs.length >= army.u.length) return null;
  const units = idxs.map(i => army.u[i]); army.u = army.u.filter((_, i) => !idxs.includes(i));
  const a = newArmy(G.S, army.o, army.loc, []); a.u = units; a.path = army.path.slice(); a.prog = army.prog;
  a.site=army.site??0;
  if(army.priority) a.priority={...army.priority};
  if(army.march) a.march={...army.march};
  return a; // split-off units keep the same orders
}
// split off counts per unit type, e.g. { armor: 2, infantry: 3 }; healthiest units go
export function splitCounts(G, army, counts) {
  const idx = []; for (const [t, n] of Object.entries(counts)) {
    const mine = army.u.map((u, i) => [u, i]).filter(([u]) => u.t === t).sort((x, y) => y[0].hp - x[0].hp).slice(0, Math.max(0, n | 0));
    idx.push(...mine.map(([, i]) => i));
  }
  return splitArmy(G, army, idx);
}
// one army per unit type; returns every resulting army (the original keeps the first type)
export function splitByType(G, army) {
  const types = [...new Set(army.u.map(u => u.t))]; const out = [army];
  for (const t of types.slice(1)) { const na = splitArmy(G, army, army.u.map((u, i) => u.t === t ? i : -1).filter(i => i >= 0)); if (na) out.push(na); }
  return out;
}
// can b be folded into a? same owner, same province, same domain, neither halfway along a road
const busyArmy = (G, a) => !!a.raid || !!G?.S.ops?.some(o => !o.done && o.army === a.id); // running a crossing operation
export function canMerge(a, b, G) { return !a.raid && !b.raid && !a.mis && !b.mis && a !== b && a.o === b.o && a.loc === b.loc && !a.march && !b.march && (a.site??0)===(b.site??0) && armyDomain(a) === armyDomain(b) && !a.prog && !b.prog && a.u.length && b.u.length && !busyArmy(G, b); }
export function mergeInto(G, a, b) {
  if (!canMerge(a, b, G)) return false;
  a.u.push(...b.u); b.u = []; G.S.armies = G.S.armies.filter(x => x.u.length); return true;
}
export function mergeAt(G, nat, loc) {
  const here = G.S.armies.filter(a => a.o === nat && a.loc === loc && !a.mis && !a.path.length && !a.march && !busyArmy(G, a));
  const byDom = {}; for (const a of here) (byDom[armyDomain(a)+"|"+(a.site??0)] ||= []).push(a);
  for (const list of Object.values(byDom)) { const [f, ...rest] = list; for (const r of rest) { f.u.push(...r.u); r.u = []; } }
  G.S.armies = G.S.armies.filter(a => a.u.length);
}

// Foreign aid (balance pass): friends of an invaded nation send money each week, unless they are friends of the invader too
export function warAid(G) {
  const { S, W } = G; S.aid ||= {};
  for (const w of S.wars) for (const [v, x] of [[w[0], w[1]], [w[1], w[0]]]) {
    if (!S.nations[v].alive || !W.coreProvs[v].some(p => S.prov.o[p] === x)) continue; // only nations whose homeland the enemy holds
    let tot = 0;
    for (let j = 0; j < W.N; j++) { const m = S.nations[j]; if (j === v || j === x || j === S.player || !m.alive || atWar(G, j, v) || m.money < 10 || op(G, j, v) < 25 || op(G, j, x) > 0) continue; const amt = Math.min(1, m.money * 0.004); m.money -= amt; S.nations[v].money += amt; tot += amt; }
    if (tot > 0) { const k = v + '|' + x; if (!S.aid[k]) addNews(S, { kind: 'war', a: v, head: `Foreign aid flows to ${nm(G, v)}`, text: `Friendly governments are sending money and arms to help ${nm(G, v)} resist ${nm(G, x)}.` }); S.aid[k] = (S.aid[k] || 0) + tot; if (v === S.player) addLog(S, 'diplo', `Foreign aid this week: $${tot.toFixed(1)}B from friendly governments.`); }
  }
}

// ---------- diplomacy actions ----------
export function declareWar(G, a, b, reason, selection) {
  const { S, W } = G; if (a === b || atWar(G, a, b) || !S.nations[b].alive || !S.nations[a].alive) return; // bug bash: a fallen nation cannot declare war
  const aim=a===S.player?availableAims(G,a,b).find(x=>x.kind===(selection?.kind||'peace')&&x.ally===selection?.ally):
    {kind:'home',label:'Defend national territory'};
  if(!aim)return;
  if(aim.kind==='independence')delete S.peace.puppets[a];
  const brokeNap = hasTreaty(G, a, b, 'nap');
  S.treaties = S.treaties.filter(t => !((t.a === a && t.b === b) || (t.a === b && t.b === a)));
  S.wars.push([a, b, S.t]); refreshWars(G);
  addOp(G, b, a, -60);
  const just = justified(G, a, b); // a recent incident blamed on b makes the war look justified
  for (let j = 0; j < W.N; j++) if (j !== a && j !== b) addOp(G, j, a, brokeNap ? -20 : just ? -2 : -8);
  addLog(S, 'war', `${nm(G, a)} declared war on ${nm(G, b)}${reason ? ` — ${reason}` : ''}.`, { a, b });
  addNews(S, { kind: 'war', a, b, head: `${nm(G, a)} declares war on ${nm(G, b)}`, text: reason ? `${nm(G, a)} went to war ${reason}.` : '' });
  { const nb = S.nations[b]; if (!(nb.mobT > S.t - 24 * 365)) { const pop = W.coreProvs[b].reduce((t, p) => t + (S.prov.o[p] === b ? S.prov.pop[p] : 0), 0); nb.manpower += pop * 0.004 / 1000; nb.mobT = S.t; addLog(S, b === S.player ? 'war' : 'diplo', `${nm(G, b)} orders a general mobilization: ${Math.round(pop * 0.004 / 1000)}k reservists called up.`, { a: b }); } } // balance pass: invaded nations call up their reserves
  warChoice(G,a,b,reason,brokeNap,just);
  const record=warRecord(S,a,b);
  if(record){record.aim=aim;record.objective=aim.label;consequence(S,record.id,aim.label);}
  if(brokeNap&&(a===S.player||b===S.player))emergencySession(G,a,b,'the broken nonaggression pact with '+nm(G,b),warRecord(S,a,b)?.id);
  emit(G, { type: 'war', a, b }); onAttacked(G, b, a); onWar(G, a, b); onDecision(G, a, 'war');
  for (const q of puppetsOf(G, a)) if (q !== b && !atWar(G, q, b)) declareWar(G, q, b, `following ${nm(G, a)} into war`); // puppets follow their master
  for (const q of puppetsOf(G, b)) if (q !== a && !atWar(G, q, a)) declareWar(G, a, q, `as ${nm(G, b)}'s puppet`);
  // defensive alliances
  for (const t of treatiesOf(G, b)) {
    if (t.type !== 'alliance') continue; const c = t.a === b ? t.b : t.a;
    if (c === a || atWar(G, c, a) || allied(G, c, a) || !S.nations[c].alive) continue;
    if (c === S.player || op(G, c, b) > 15) {
      S.wars.push([c, a, S.t]); refreshWars(G);
      if(c===S.player||a===S.player){
        warChoice(G,c,a,'defending '+nm(G,b),false,true);
        const allyRecord=warRecord(S,c,a);
        allyRecord.aim=c===S.player?{kind:'defense',ally:b}:{kind:'home'};
        allyRecord.objective=c===S.player?'Defend '+nm(G,b):'Defend national territory';
        consequence(S,allyRecord.id,allyRecord.objective);
      }
      addLog(S, 'war', `${nm(G, c)} joins the war against ${nm(G, a)} to defend its ally ${nm(G, b)}.`, { a: c, b: a }); }
  }
  aiOnWarDeclared(G, a, b);
}
export function makePeace(G, a, b) {
  const { S } = G; const before = S.wars.length;
  if(atWar(G,a,b))settleAim(G,a,b,true);
  S.wars = S.wars.filter(w => !((w[0] === a && w[1] === b) || (w[0] === b && w[1] === a))); refreshWars(G);
  if (S.wars.length !== before && (a === S.player || b === S.player)) { S.tally ||= {}; S.tally.peace = (S.tally.peace || 0) + 1; }
  if (S.wars.length !== before) { peaceRecord(S,a,b); onDecision(G, a, 'peace'); onDecision(G, b, 'peace'); }
  if (S.wars.length !== before) { addOp(G, a, b, 15); addOp(G, b, a, 15); addLog(S, 'peace', `${nm(G, a)} and ${nm(G, b)} signed a peace agreement.`, { a, b }); addNews(S, { kind: 'peace', a, b, head: `Peace between ${nm(G, a)} and ${nm(G, b)}`, text: `${nm(G, a)} and ${nm(G, b)} signed a peace agreement.` }); reconcile(G); expel(G, a, b); expel(G, b, a); }
}
// armies standing in territory they may no longer enter go home
function expel(G,a,b) {
  if(canPass(G,a,b)) return;
  for(const ar of G.S.armies) if(ar.o===a && G.S.prov.o[ar.loc]===b) {
    delete ar.billet;
    const home=G.S.nations[a].cap;
    ar.path=[]; ar.prog=0; ar.site=0; ar.march=null; ar.priority=null; ar.mis=null;
    if (!moveArmy(G, ar, home).ok) { ar.loc = home; ar.path = []; }
  }
}
// Consent comes from the campaign's diplomatic agreements. Never treat
// passage into a war zone as permission to station a garrison.
export function station(G,a) {
  const host=G.S.prov.o[a.loc];
  if(host==null || host===a.o || atWar(G,a.o,host) || !canPass(G,a.o,host)
      || armyDomain(a)!=='land' || a.path.length || a.march) return null;
  const fee=(supportBase(G,a.o,a.loc) ? .0015 : .003)*a.u.length;
  const staff=Math.floor(postPersonnel(a.u)*.05),needed=50*a.u.length;
  const ready=staff>=needed&&G.S.nations[a.o].money>=fee && (a.sup??1)>=.5;
  return {host,fee,ready,staff,needed,agreement:allied(G,a.o,host)?'Alliance':'Military access'};
}
export function servicePosts(G){
  const {S,W}=G,day=Math.floor(S.t/24);
  for(const a of S.armies){
    const post=station(G,a);
    if(!post){delete a.billet;continue;}
    if(a.billet?.day===day)continue;
    const n=S.nations[a.o],level=supportBase(G,a.o,a.loc);
    const funded=n.money>=post.fee,staffed=post.staff>=post.needed;
    const fuel=.01*a.u.length;
    const supplied=funded&&staffed&&level>0&&n.oil>=fuel;
    if(funded)n.money-=post.fee;
    if(supplied){
      n.oil-=fuel;a.sup=Math.min(1,(a.sup??1)+.15*level);
    }else if(!funded||!staffed){
      a.sup=Math.min(a.sup??1,.35);
      if(a.o!==S.player)moveArmy(G,a,n.cap,{quiet:true});
    }
    const status=!funded?'Unfunded':!staffed?'Understaffed':!level?'No local depot':supplied?'Resupplied':'No fuel';
    if(a.o===S.player&&a.billet?.status!==status&&(!funded||!staffed||level&&!supplied))
      addLog(S,'war',W.provinces[a.loc].n+' · Garrison #'+a.id+' · '+status,{p:a.loc});
    a.billet={day,p:a.loc,status,spent:funded?post.fee:0};
  }
}
export function addTreaty(G, a, b, type) {
  if (a === b || !G.S.nations[a]?.alive || !G.S.nations[b]?.alive || hasTreaty(G, a, b, type) || atWar(G, a, b)) return false; // bug bash: fallen nations sign nothing
  G.S.treaties.push({ a, b, type, t: G.S.t }); addOp(G, a, b, 8); addOp(G, b, a, 8);
  addLog(G.S, 'diplo', `${nm(G, a)} and ${nm(G, b)} signed: ${TREATY_NAME[type]}.`, { a, b }); return true;
}
export function cancelTreaty(G, a, b, type) {
  const n0 = G.S.treaties.length; G.S.treaties = G.S.treaties.filter(t => !(t.type === type && ((t.a === a && t.b === b) || (t.a === b && t.b === a))));
  if(G.S.treaties.length<n0 && ['access','alliance'].includes(type) && !canPass(G,a,b)){
    expel(G,a,b); expel(G,b,a);
  }
  if (G.S.treaties.length < n0) { addOp(G, b, a, -15); addLog(G.S, 'diplo', `${nm(G, a)} cancelled the ${TREATY_NAME[type]} with ${nm(G, b)}.`, { a, b }); }
}
export function gift(G, a, b, amt) { const n = G.S.nations[a]; if (!n.alive || !G.S.nations[b]?.alive) return 0; amt = Math.min(amt, n.money); if (amt <= 0) return 0; n.money -= amt; G.S.nations[b].money += amt; const inc = dailyIncome(G, b) || 0.01; addOp(G, b, a, Math.min(30, 4 + 10 * Math.sqrt(amt / inc))); addLog(G.S, 'diplo', `${nm(G, a)} sent $${fmtB(amt)} in aid to ${nm(G, b)}.`, { a, b }); return amt; }
export function sanction(G, a, b) { cancelTreaty(G, a, b, 'trade'); addOp(G, b, a, -20); G.S.sanctions = G.S.sanctions || []; if (!G.S.sanctions.some(s => s[0] === a && s[1] === b)) G.S.sanctions.push([a, b]); addLog(G.S, 'diplo', `${nm(G, a)} imposed sanctions on ${nm(G, b)}.`, { a, b }); }
export const TREATY_NAME = { nap: 'Non-Aggression Pact', trade: 'Trade Agreement', access: 'Military Access', alliance: 'Defensive Alliance' };

// ---------- nuclear ----------
export function nukeDelivery(G,a){return !!delivery(G,a);}
// hooks the nuclear module needs from the simulation
export function nukeCtx(G) {
  const { S } = G;
  const strike = (a, b) => { if (!atWar(G, a, b)) declareWar(G, a, b, 'after an early-warning alert'); const r = launchNukes(G, a, S.nations[b].cap, Math.min(S.nations[a].warheads, 2), { retaliation: true }); return r; }; // they believe they are already under attack
  const sanction = (i, why, by) => { const p5 = ['USA', 'GBR', 'FRA', 'RUS', 'CHN'].map(c => G.W.cidx[c]).filter(x => x !== i && !allied(G, x, i)); const sp = by != null && by !== i ? by : p5.sort((x, y) => op(G, x, i) - op(G, y, i))[0]; if (sp != null) unPropose(G, sp, 'sanctions', i, null, why); };
  return { sanction, emit: ev => emit(G, ev), mistake: (a, b) => strike(a, b), fire: b => strike(S.player, b) };
}
export function mdLevel(n) { return defenseLevel(n); }
export function launchNukes(G, a, target, w, opts = {}) {
  const { S } = G; const n = S.nations[a]; const to = S.prov.o[target];
  if (!atWar(G, a, to)) return { ok: false, msg: 'You can only strike a nation you are at war with.' };
  const sea=opts.fleet!=null?offshore(G,a,target,'strategic',w,opts.fleet)[0]:null;
  const origin=opts.fleet!=null?sea:delivery(G,a);
  if (!origin) return { ok: false, msg: 'No delivery system (needs Ballistic Missiles, SLBMs or bombers).' };
  const nfu = !opts.retaliation && firstUseBlocked(G, a, to); if (nfu) return { ok: false, msg: nfu };
  if(!Number.isInteger(w)||w<1||w>n.warheads) return { ok: false, msg: 'No warheads.' };
  if(origin.id!=null&&!spendCells(G,origin.id,w,true))return {ok:false,msg:'Submarine no longer ready or salvo too large'};
  noteUse(G, a);
  n.warheads -= w;
  const yld = opts.yield === 'tactical' ? 'tactical' : 'strategic';
  const m = { a, ...origin, km:Math.round(G.W.dist(origin.from,target)),t0:S.t, to: target, w, t1: S.t + 1, det: G.rnd() < detection(G, to), y: yld }; // seen coming?
  if(a===S.player)m.decision=choice(S,'Strategic release · '+pn(G,target),w+' '+yld+' warheads authorized','Risk of interception, retaliation and fallout.').id;
  raise(G, a, to, rungOf(G, to, target, yld));
  S.fx.push({ type: 'launch', from: m.from, to: target, at: Date.now() });
  // detection & world reaction at launch
  const tac = yld === 'tactical'; for (let j = 0; j < G.W.N; j++) if (j !== a) addOp(G, j, a, j === to ? (tac ? -50 : -80) : allied(G, j, to) ? (tac ? -30 : -50) : (tac ? -15 : -30)); // tactical use shocks the world less, but it still crosses the line
  for (const t of [...S.treaties]) if ((t.a === a || t.b === a) && t.type === 'trade') { const o = t.a === a ? t.b : t.a; if (op(G, o, a) < -40) cancelTreaty(G, o, a, 'trade'); }
  addLog(S, 'nuke', `☢ ${nm(G, a)} launched ${w} ${yld === 'tactical' ? 'tactical' : 'nuclear'} warhead${w > 1 ? 's' : ''} at ${pn(G, target)} (${nm(G, to)}).`, { a, b: to, p: target });
  emit(G, { type: 'nuke-launch', a, to, target, w });
  // the player's own strikes land right away (the animation shows the flight); AI launches arrive next hour
  let report;
  if (a === S.player) report=nukeImpact(G, m, 2600); else S.missiles.push(m);
  // launch on warning: the target fires back before the warheads land
  if (m.det && doctrineOf(G, to) === 'low' && S.nations[to].warheads > 0 && nukeDelivery(G, to) && !S._lowGuard) {
    S._lowGuard = true;
    try {
      if(to===S.player) addLog(S,'nuke','Warning received. Automatic release is locked pending a voice review with Defense.',{a:to,b:a});
      else aiNuclearResponse(G,a,to,1);
    }
    finally { S._lowGuard = false; }
  }
  return { ok: true,report };
}
function nukeImpact(G, m, fxDelay = 0) {
  const { S, W } = G; const p = m.to; const to = S.prov.o[p]; const tn = S.nations[to];
  const pInt = () => Math.min(0.6, 0.15 * defense(G,p).active) * (m.det === false ? 0.4 : 1); let hits = 0; // undetected: interceptors barely get a shot
  for (let i = 0; i < m.w; i++) { const chance=pInt(); if (G.rnd() >= (chance && expend(G,p) ? chance : 0)) hits++; }
  const intercepted = m.w - hits;
  const pop=S.prov.pop[p],fall=S.prov.fall[p],gdp=S.prov.gdp[p];
  if (hits > 0 && m.y === 'tactical') { // battlefield weapons: they shatter the forces there, the city mostly survives
    const s = Math.sqrt(hits); const dead = Math.round(S.prov.pop[p] * Math.min(0.08, 0.02 * s));
    S.prov.pop[p] -= dead; S.prov.gdp[p] *= 1 - Math.min(0.3, 0.06 * s); S.prov.fall[p] = Math.min(100, S.prov.fall[p] + 12 * s);
    let killed = 0; for (const ar of S.armies) if (ar.loc === p && atWar(G, m.a, ar.o)) for (const u of ar.u) { const before = u.hp; u.hp *= Math.max(0, 1 - 0.75 * s); if (u.hp <= 1 && before > 1) killed++; }
    S.armies = S.armies.filter(ar => (ar.u = ar.u.filter(u => u.hp > 1)).length);
    tn.stab = Math.max(0, tn.stab - 6); S.casualties = (S.casualties || 0) + dead;
    addLog(S, 'nuke', `☢ Tactical detonation at ${pn(G, p)}: ${killed} units destroyed, ${fmtPop(dead)} civilians killed${intercepted ? `, ${intercepted} intercepted` : ''}.`, { a: m.a, b: to, p });
    S.fx.push({ type: 'nuke', p, at: Date.now() + fxDelay, hits: hits * 0.3 }); addSoot(G, p, hits, 'tactical');
  } else if (hits > 0) {
    const s = Math.sqrt(hits);
    const dead = Math.round(S.prov.pop[p] * Math.min(0.7, 0.15 * s));
    S.prov.pop[p] -= dead; S.prov.gdp[p] *= 1 - Math.min(0.85, 0.22 * s);
    for (let k = 0; k < NB; k++) S.prov.b[p * NB + k] = Math.max(0, S.prov.b[p * NB + k] - Math.min(3, hits));
    S.prov.fall[p] = Math.min(100, S.prov.fall[p] + 40 * s);
    const cf = counterforce(G, to, p, hits); if (cf) addLog(S, 'nuke', `${cf} of ${nm(G, to)}'s warheads were destroyed on the ground in ${pn(G, p)}.`, { a: m.a, b: to, p });
    for (const q of W.provinces[p].nb) { S.prov.fall[q] = Math.min(100, S.prov.fall[q] + 8 * s); S.prov.pop[q] = Math.round(S.prov.pop[q] * 0.98); }
    for (const ar of S.armies) if (ar.loc === p) for (const u of ar.u) u.hp *= Math.max(0, 1 - 0.7 * s);
    S.armies = S.armies.filter(ar => (ar.u = ar.u.filter(u => u.hp > 1)).length);
    for(const q of S.prov.q[p])settleContract(S,q,'Destroyed');
    S.prov.q[p] = [];
    tn.stab = Math.max(0, tn.stab - 15);
    S.casualties = (S.casualties || 0) + dead;
    addLog(S, 'nuke', `☢ Detonation over ${pn(G, p)}: ${fmtPop(dead)} killed${intercepted ? `, ${intercepted} warhead${intercepted > 1 ? 's' : ''} intercepted` : ''}.`, { a: m.a, b: to, p });
    S.fx.push({ type: 'nuke', p, at: Date.now() + fxDelay, hits }); addSoot(G, p, hits, 'strategic');
  } else addLog(S, 'nuke', `All ${m.w} warheads aimed at ${pn(G, p)} were intercepted.`, { a: m.a, b: to, p });
  const effect=hits?fmtPop(pop-S.prov.pop[p])+' killed · fallout +'+Math.round(S.prov.fall[p]-fall)+' · GDP −'+Math.round(100*(gdp-S.prov.gdp[p])/(gdp||1))+'%':'No detonation or damage';
  consequence(S,m.decision,hits+' impacts · '+intercepted+' intercepted · '+effect);
  if(hits&&(m.a===S.player||to===S.player))emergencySession(G,m.a,to,'confirmed nuclear impacts at '+pn(G,p),m.decision);
  const report=recordStrike(G,m,hits,effect);
  emit(G, { type: 'nuke-impact', a: m.a, to, p, hits,report });
  aiNuclearResponse(G, m.a, to, hits, m.y);
  return report;
}

// ---------- simulation ----------
export function tick(G) {
  const { S } = G; S.t++;
  if(S.boroughs) for(const town of Object.values(S.boroughs)) if(town.job)settle(town,Date.now());
  reviewBases(G);serviceFleets(G);
  landFlights(G,event=>emit(G,event));
  supportBeforeTick(G);
  checkAssaults(G);
  for(const a of S.armies){
    if(armyDomain(a)!=='land')continue;
    const effort=a.burst?burstEffort:G.btl.has(a.loc)?3:a.loc<G.W.P&&(a.path.length||a.march)?1:-3;
    for(const u of a.u){
      if(effort<0&&!u.exertion)continue;
      u.exertion=Math.min(100,Math.max(0,(u.exertion||0)+effort));
    }
  }
  const btl0 = G.btl; moveArmies(G);
  tickFronts(G,armyDomain,transfer,()=>{
    combat(G); commandTick(G, btl0, G.btl); airMissions(G); carrierStrikes(G);
  });
  supportAfterTick(G);
  updateAssaults(G);
  if(S.t%SAT_EVERY(G)===0&&G.hasT(S.player,'sat1'))updateIntel(G);
  recoveryTick(G); resolveChecks(G); tickOps(G); tickWorks(G);
  const cre = S.scn?.creative; if (cre) creativeTopUp(G);
  for (let p = 0; p < G.W.P; p++) if (S.prov.q[p].length) processQueue(G, p, cre && S.cre?.instant !== false && S.prov.o[p] === S.player ? 1e9 : 1); // creative: instant building and training
  for (const m of S.missiles.filter(m => m.t1 <= S.t)) nukeImpact(G, m);
  tickMissiles(G);
  if (S.un) closeVotes(G);
  if (S.alarm || S.ult?.length) secTick(G, secCtx(G)); // the security commander: deadlines nobody answered
  if (S.alarm) alarmTick(G, nukeCtx(G));
  if (S.nations[S.player]?.alive && !S.over) { const pc = { emit: ev => emit(G, ev) }; missionsTick(G, pc); cardsTick(G, pc); if (S.t % 24 === 0) challengeTick(G, pc); } // the player's missions, decision cards and challenge
  S.missiles = S.missiles.filter(m => m.t1 > S.t);
  if (S.t % 24 === 0) { daily(G); chronicleDaily(G, { emit: ev => emit(G, ev) }); if (!S.scn?.creative) checkAchievements(G, { emit: ev => emit(G, ev) }); }
  const h = S.t % 24;
  for (let i = h; i < G.W.N; i += 24) if (S.nations[i].alive && i !== S.player) aiDaily(G, i);
  hourlyFront(G); hourlyStar(G); // the Frontier's surfaces: forces move, fight and take ground
  if (h === 0) { dailyCosmos(G); dailyFront(G); dailyStar(G); dailyEnd(G); dailyStarWar(G); } // space: fleets arrive, battles, colonies grow and yield; surface production
  if (h === 12) dailyCorrespondence(G); // leaders write to the player on their own (voice.js; quiet while the AI writes)
  officeTick(G);
}

// Two lines work at once in every province, as in Call of War: construction (one building at a time) and
// production (one unit at a time); each line takes its own queue in order.
function processQueue(G, p, dt = 0) {
  const Q = G.S.prov.q[p]; const b = Q.find(x => x.k === 'b'), u = Q.find(x => x.k !== 'b');
  for (const q of [b, u]) if (q) { q.left -= dt; if (q.left <= 0) finishItem(G, p, q); }
}
function finishItem(G, p, q) {
  const { S } = G; S.prov.q[p].splice(S.prov.q[p].indexOf(q), 1); const o = S.prov.o[p];
  if (q.k === 'b') {
    (S.siteOrder??={})[p]??=sites(G,p).map(s=>s.kind);
    setB(S, p, q.id, Math.min(3, getB(S, p, q.id) + 1));
    refreshSites(G,p);
    if (o === S.player||q.sponsor===S.player) addLog(S, 'build', `${BUILDINGS[q.id].name} level ${getB(S, p, q.id)} completed in ${pn(G, p)}.`, { p }); }
  else {
    const dom = UNITS[q.id].cls === 'air' ? 'air' : UNITS[q.id].cls === 'naval' ? 'naval' : 'land';
    settleContract(S,q,'Delivered');
    const members=q.members||[q.id];
    let ar = S.armies.find(a => a.o === o && a.loc === p && !a.path.length && !a.march && !a.site && armyDomain(a) === dom && !a.mis && !busyArmy(G,a) && a.u.length+members.length<=12);
    if (!ar) ar = newArmy(S, o, p, []);
    const group=members.length>1?{formation:S.nextFormation++}:{};
    for(const t of members) ar.u.push({t,hp:maxHP(S.nations[o],t),lv:maxLevel(S.nations[o],t),...group});
    if (o === S.player) addLog(S, 'build', `${UNITS[q.id].name} ready in ${pn(G, p)}.`, { p });
  }
}

function moveArmies(G) {
  const { S, W } = G;
  for (const a of S.armies) if (a.loc >= W.P && !a.path.length && armyDomain(a) === 'land') landfall(G, a); // transports can't wait at sea (and run from warships)
  for (const a of S.armies) {
    if (!a.path.length) continue;
    // hold to finish capturing an enemy province (land armies)
    const dom = armyDomain(a);
    if (armyHolds(G, a)||holdForSupport(G,a)) continue; // capturing, or AI holding while fighting
    // A route closed since the order was issued must stop before fuel is billed.
    const next = a.path[0]; const e = W.edges[a.loc].find(e => e.to === next);
    if (!e) { a.path = []; a.prog = 0; continue; }
    const mob = dom === 'land' ? armyMobility(a) : null; const tm = mob ? moveMul(e, mob, S.nations[a.o], a) : 1;
    if (mob && tm <= 0) { a.path = []; a.prog = 0; continue; } // orders made before terrain rules, or a road lost
    { const n = S.nations[a.o]; let f = 0; for (const u of a.u) f += FUEL[UNITS[u.t].cls] || 0; if (dom === 'land' && a.loc >= W.P) f = 0; /* carried on transports: the fleet's fuel */ if (f) {
      const before=n.oil;
      n.oil = Math.max(0, n.oil - f * PACE * (a.burst?burstFuel:1));
      if(a.o===S.player){
        accountSupportOil(G,a,before-n.oil);
        const record=S.assaults?.find(r=>r.ended==null&&r.dest===a.path.at(-1)&&r.ids.includes(a.id));
        if(record)record.oil+=before-n.oil;
      }
    } }
    a.prog += armySpeed(G, a, e.sea) * tm * (a.burst?burstPace:1) / 24;
    if (mob === 'foot' && exposed(e, S.nations[a.o], a)) for (const u of a.u) u.hp -= maxHP(S.nations[a.o], u.t) * 0.015 / 24; // exposure on a high, trackless crossing
    if (a.prog >= e.km) {
      const owner = S.prov.o[next];
      if (dom === 'land' && next < W.P && !canPass(G, a.o, owner)) { a.path = []; a.prog = 0; continue; }
      const index=dom==='land'?entrySite(G,a,a.loc,next):0;
      const foesThere = dom === 'land' && S.armies.some(b => b.loc === next && (b.site??0)===index && !b.march && atWar(G, a.o, b.o) && armyDomain(b) !== 'air');
      delete a.approach; delete a.disruptedUntil; a.loc = next; a.site=index; a.march=null; a.path.shift(); a.prog = 0;
      if(dom==='land' && next<W.P && atWar(G,a.o,owner)) {
        a.path=[];
        if(a.priority?.p!==next)a.priority=null;
      }
      if (foesThere) riverAssault(G, a, e, true); // straight off the river bank into defenders
      if (S.armies.some(b => b.loc === next && atWar(G, a.o, b.o) && !hiddenSubs(b))) a.path = []; // stop to fight (submarines lie hidden: ships sail on into them)
    }
  }
}

// a convoy left at sea (its way was blocked, or its landing province changed hands): nearest friendly coast
export function landfall(G, a) {
  const { S, W } = G; const seen = new Set([a.loc]); let fr = [a.loc];
  for (let d = 0; d < 40 && fr.length; d++) { const nx = []; const hits = [];
    for (const u of fr) for (const e of W.edges[u]) { if (seen.has(e.to)) continue; seen.add(e.to);
      if (e.to >= W.P) { if (!S.armies.some(b => b.loc === e.to && atWar(G, a.o, b.o) && armyDomain(b) === 'naval')) nx.push(e.to); continue; }
      const o = S.prov.o[e.to]; if (o === a.o || allied(G, a.o, o)) hits.push(e.to); }
    for (const p of hits.sort((x, y) => (S.prov.o[y] === a.o) - (S.prov.o[x] === a.o))) if (moveArmy(G, a, p).ok) return p;
    fr = nx; }
  return null;
}

function combat(G) {
  const { S, W } = G; const byLoc = new Map();
  for (const a of S.armies) { let l = byLoc.get(a.loc); if (!l) byLoc.set(a.loc, l = []); l.push(a); }
  const newBtl = new Set(); const dmg = new Map(); const dealt = new Map(); // dealt: 'loc|owner' -> damage done
  for (const [loc, list] of byLoc) {
    if (list.length < 2) continue;
    const owners = [...new Set(list.map(a => a.o))]; if (owners.length < 2) continue;
    const atSea = loc >= W.P;
    const participants=[];
    const localGarrison=new Map();
    for(const a of list)if(!atSea&&!a.march&&armyDomain(a)==='land'){
      const k=a.o+'|'+(a.site??0);
      localGarrison.set(k,(localGarrison.get(k)||0)+a.u.length);
    }
    for (const A of list) {
      const foes = list.filter(B => atWar(G, A.o, B.o) &&
        (atSea || armyDomain(A)!=='land' || armyDomain(B)!=='land' ||
          (!A.march && !B.march && (A.site??0)===(B.site??0))));
      if (!foes.length) continue;
      participants.push(A);
      if (atSea && armyDomain(A) === 'land') continue; // troops on transports can't fight ships
      const targets = foes.flatMap(B => B.u.map(u => [B, u]));
      const nA = S.nations[A.o]; const shells = (nA.ammo ?? 1) > 0 ? 1 : AMMO.out; // out of munitions: half fire
      { let use = 0; for (const u of A.u) use += AMMO.use[UNITS[u.t].cls] * (u.t === 'artillery' ? AMMO.arty : 1); if (nA.ammo != null) { const was = nA.ammo; nA.ammo = Math.max(0, nA.ammo - use / 24 * PACE); nA._ammoUsed = (nA._ammoUsed || 0) + Math.min(was, use / 24 * PACE); if (was > 0 && nA.ammo <= 0 && A.o === S.player) addLog(S, 'supply', 'OUT OF MUNITIONS: our forces are firing at half strength until the arms industry catches up. Keep steel and money flowing.'); } }
      const flank=S.fronts[loc]?.cityRules===1 && armyDomain(A)==='land'?flankBonus(A,list,S.t):0;
      const crowd=S.fronts[loc]?.cityRules===1&&!atSea&&!A.march&&armyDomain(A)==='land'?stackFireFactor(localGarrison.get(A.o+'|'+(A.site??0))):1;
      const r = crowd * cmdFire(G, A, loc) * shells * (0.85 + G.rnd() * 0.3) * (assaulting(G, A) ? 0.6 : 1) * supplyFire(A) * airFire(G, A.o, loc) * Math.min(cyberFire(G, A.o), atSea?1:localCommandFactor(S,loc,A.o)); // and who holds the sky, and whether its comms work // caught on the river bank; short of ammunition
      // fire per class
      const fire = [0, 0, 0, 0];
      const t0 = G.btlT.get(loc) ?? S.t; const ships = A.u.some(u => UNITS[u.t].cls === 'naval');
      for (const u of A.u) { const U = UNITS[u.t]; const eff = (0.5 + 0.5 * u.hp / maxHP(nA, u.t)) * atkMult(nA, u.t) * r * navalFire(G, u, loc, t0) * lvlAtk(u); /* submarines ambush; upgrade level */ for (let c = 0; c < 4; c++) fire[c] += U.atk[c] * eff; }
      const tcls = (B, u) => atSea && armyDomain(B) === 'land' ? 3 : ['soft', 'hard', 'air', 'naval'].indexOf(UNITS[u.t].cls); // troops at sea are targets as ships
      const cnt = [0, 0, 0, 0]; for (const [B, u] of targets) cnt[tcls(B, u)]++;
      for (const [B, u] of targets) {
        const c = tcls(B, u);
        let d = fire[c] / cnt[c] * UNITS[u.t].def * navalTaken(u, ships) * lvlDef(u);
        if(atSea&&u.t==='carrier'&&escortCount(B))d*=.8;
        const owner = S.prov.o[loc];
        if (atSea) { if (armyDomain(B) === 'land') d *= 1.5; } // a troopship going down takes everyone with it
        else if (B.o === owner || allied(G, B.o, owner)) d /= 1.1 * (W.provinces[loc].c === W.codes[B.o] ? 1.15 : 1); // defending your own homeland (balance pass)
        if (UNITS[u.t].cls === 'air' && hasT(S.nations[B.o], 'jet2')) d *= 0.8;
        if (assaulting(G, B) && UNITS[u.t].cls !== 'air') d *= 1.5;
        const post=S.fronts[loc]?.sites[B.site??0];
        if(flank && A.site===B.site && armyDomain(B)==='land') d*=1+flank;
        if(A.disruptedUntil>S.t)d*=.5;
        if(!atSea)d*=localDefense(S,loc,post,B.o,!B.march,armyDomain(B)==='land',B.o===owner||allied(G,B.o,owner),localGarrison.get(B.o+'|'+(B.site??0)));
        d /= cmdGuard(G, B, loc); // reserves committed, and the general's experience
        d *= PACE; // PACE: see data.js
        dmg.set(u, (dmg.get(u) || 0) + d); const key = loc + '|' + A.o; dealt.set(key, (dealt.get(key) || 0) + d);
      }
    }
    if (participants.length) { newBtl.add(loc); byLoc.set(loc,participants); }
  }
  for (const [u, d] of dmg) u.hp -= d;
  for (const loc of newBtl) if (!G.btl.has(loc)) {
    const sides = [...new Set(byLoc.get(loc).map(a => a.o))];
    if (sides.includes(S.player)) addLog(S, 'battle', `Battle in ${pn(G, loc)}: ${sides.map(o => nm(G, o)).join(' vs ')}.`, { p: loc });
    S.stats.battles++;
  }
  trackBattles(G, byLoc, newBtl, dealt, dmg);
  let lost = 0;
  for (const a of S.armies) { const before = a.u.length; if(a.o===S.player)noteDestroyed(S,a.u); a.u = a.u.filter(u => u.hp > 0.5); if (before > a.u.length) { noteLosses(S, a.o, before - a.u.length); noteBattleLoss(S, a.loc, a.o, before - a.u.length); } if (a.o === S.player) lost += before - a.u.length; }
  if (lost) addLog(S, 'loss', `${lost} of your unit${lost > 1 ? 's were' : ' was'} destroyed.`);
  S.armies = S.armies.filter(a => a.u.length);
  for (const loc of newBtl) if (!G.btl.has(loc)) G.btlT.set(loc, S.t); for (const loc of G.btlT.keys()) if (!newBtl.has(loc)) G.btlT.delete(loc);
  G.btl = newBtl; S.btl = [...newBtl];
}

// Battle records for fights the player is in: forces (peak per unit type), losses, damage.
// Active ones live in S.battles keyed by province; finished ones go to S.battleLog (last 30).
function trackBattles(G, byLoc, newBtl, dealt, dmg) {
  const S = G.S; const P = S.player; S.battles ||= {}; S.battleLog ||= [];
  const hits = [];
  for (const loc of newBtl) {
    const list = byLoc.get(loc); const taken = {};
    for (const a of list) for (const u of a.u) { const d = dmg.get(u); if (d) taken[a.o] = (taken[a.o] || 0) + d; }
    for (const [o, d] of Object.entries(taken)) hits.push({ loc, o: +o, d });
    if (!list.some(a => a.o === P)) continue;
    if (!S.battles[loc]) emit(G, { type: 'battle-start', loc });
    const b = S.battles[loc] ||= { id: (S.nextBid = (S.nextBid || 1000) + 1), loc, t0: S.t, t1: null, res: null, sides: {} }; // unique ids: the log looks battles up by id
    const alive = {};
    for (const a of list) {
      const sd = b.sides[a.o] ||= { peak: {}, lost: {}, dealt: 0, taken: 0 }; const al = alive[a.o] ||= {};
      for (const u of a.u) { if (u.hp > 0.5) al[u.t] = (al[u.t] || 0) + 1; else sd.lost[u.t] = (sd.lost[u.t] || 0) + 1; }
    }
    for (const [o, sd] of Object.entries(b.sides)) {
      sd.dealt += dealt.get(loc + '|' + o) || 0; sd.taken += taken[o] || 0; const al = alive[o] || {};
      for (const t of new Set([...Object.keys(al), ...Object.keys(sd.lost)])) sd.peak[t] = Math.max(sd.peak[t] || 0, (al[t] || 0) + (sd.lost[t] || 0));
    }
  }
  if (hits.length) emit(G, { type: 'hits', hits });
  for (const key of Object.keys(S.battles)) {
    const loc = +key; if (newBtl.has(loc)) continue;
    const b = S.battles[key]; delete S.battles[key]; b.t1 = S.t;
    const here = S.armies.filter(a => a.loc === loc && a.u.some(u => u.hp > 0.5));
    const mine = here.some(a => a.o === P || allied(G, a.o, P)); const foe = here.some(a => atWar(G, a.o, P));
    b.res = mine && !foe ? 'won' : foe && !mine ? 'lost' : 'ended';
    const sum = o => Object.values(o || {}).reduce((t, v) => t + v, 0); const me = b.sides[P] || {};
    const theirs = Object.entries(b.sides).filter(([o]) => atWar(G, +o, P)).reduce((t, [, sd]) => t + sum(sd.lost), 0);
    for(const key of Object.keys(b.sides)){
      const record=warRecord(S,P,+key);
      if(!record)continue;
      const enemyLoss=record.opposingLosses??={};
      for(const [t,count] of Object.entries(b.sides[key].lost))enemyLoss[t]=(enemyLoss[t]||0)+count;
      const lost=record.equipmentLost??={};
      for(const [t,count] of Object.entries(me.lost||{}))lost[t]=(lost[t]||0)+count;
    }
    if(b.res!=='ended'&&b.sides[P]){
      S.warHeadline={t:S.t,p:loc,result:b.res,lost:sum(me.lost),bid:b.id};
    }
    const msg = `${b.res === 'won' ? 'Victory' : b.res === 'lost' ? 'Defeat' : 'Battle over'} in ${pn(G, loc)}: you lost ${sum(me.lost)} unit${sum(me.lost) === 1 ? '' : 's'}, the enemy lost ${theirs}.`;
    if (b.res === 'won' && b.sides[P]) { S.tally ||= {}; S.tally.won = (S.tally.won || 0) + 1; }
    addLog(S, 'battle', msg, { p: loc, bid: b.id }); S.battleLog.push(b); if (S.battleLog.length > 30) S.battleLog.shift();
    emit(G, { type: 'battle-end', b, msg });
  }
}

export function transfer(G, p, to) {
  const { S, W } = G; const from = S.prov.o[p];
  if(from===to)return; // A repeated ownership notification is a no-op.
  // liberation: if the core owner is fighting the occupier, return it to them
  const core = G.W.cidx[W.provinces[p].c];
  if (core !== to && S.nations[core].alive && from !== core && (allied(G, to, core)) && atWar(G, core, from)) to = core;
  consequence(S,warRecord(S,from,to)?.id,nm(G,to)+' took '+pn(G,p)+'.');
  const cityCapture=S.fronts[p]?.cityRules===1;
  occupiedCity(S.boroughs?.[p],Date.now(),cityCapture);
  handover(G,p,from,to,core,cityCapture);
  const inherited=[];
  for(const q of S.prov.q[p]){
    if(cityCapture&&q.k==='b') {
      // Preserve prepaid physical construction, not the former owner's refund rights.
      const work={...q,inherited:true};delete work.sponsor;inherited.push(work);
    }else settleContract(S,q,'Factory lost');
  }
  clearFront(S,p); noteTransfer(S, p, from, to); S.prov.o[p] = to; S.prov.occ[p] = 0; S.prov.occBy[p] = -1; S.prov.q[p] = inherited;
  S.prov.gdp[p] *= 0.95;
  if(cityCapture)addNews(S,{kind:'war',a:to,b:from,p,head:nm(G,to)+' took '+pn(G,p),text:'City control transferred after occupation.'});
  const fn = S.nations[from];
  if (from === S.player || to === S.player) addLog(S, from === S.player ? 'loss' : 'capture', `${nm(G, to)} captured ${pn(G, p)} from ${nm(G, from)}.`, { p, a: to, b: from });
  if (fn.cap === p) {
    fn.stab = Math.max(0, fn.stab - 20);
    if(atWar(G,from,to)){
      fn.capitalShock=S.t+24*14;
      fn.money-=Math.max(0,fn.money)*.12;
      addLog(S,'war',nm(G,from)+' lost its capital at '+pn(G,p)+'. Treasury reserves down 12%, income and research disrupted for 14 days.',{a:to,b:from,p});
      emit(G,{type:'capital-fell',from,to,p});
    }
    const rest = W.provinces.filter(q => S.prov.o[q.id] === from);
    if (rest.length) { fn.cap = rest.sort((x, y) => S.prov.pop[y.id] - S.prov.pop[x.id])[0].id; addLog(S, 'war', `${nm(G, from)}'s capital fell. The government relocated to ${pn(G, fn.cap)}.`, { a: to, b: from }); }
  }
  if (!S.prov.o.includes(from)) eliminate(G, from, to);
  emit(G, { type: 'owner', p, from, to });
}
function eliminate(G, i, by) {
  const { S } = G; const n = S.nations[i]; n.alive = false;
  for(const enemy of enemiesOf(G,i))settleAim(G,i,enemy,false);
  S.armies = S.armies.filter(a => a.o !== i); S.wars = S.wars.filter(w => w[0] !== i && w[1] !== i); refreshWars(G);
  S.treaties = S.treaties.filter(t => t.a !== i && t.b !== i);
  addLog(S, 'war', `${nm(G, i)} has been conquered by ${nm(G, by)}.`, { a: by, b: i });
  if (i === S.player) S.over = true;
}

// ---------- daily economy ----------
function plantRate(S,p,kind) {
  const level=getB(S,p,kind);
  if (!level || !operates(S,p,kind)) return 0;
  return level*(kind==='steelmill' ? BUILDINGS.steelmill.steel : BUILDINGS.munitions.capacity);
}

// what one province makes in a day before national policies (the province panel shows it)
export function provOutput(G, p) {
  const { S, W } = G; const o = S.prov.o[p]; const n = S.nations[o]; if (!n) return {}; const code = W.codes[o]; const core = W.provinces[p].c === code;
  const f = (core ? 1 : 0.35) * (1 - S.prov.fall[p] * 0.009) * moraleFactor(moraleOf(G, p)) * (S.fronts?.[p]?.output ?? 1) * serviceFactor(S,p) * protestFactor(S, p) * (n.fair || 1); // province morale (empire.js), not national stability
  const ind = operates(S,p,'industry') ? getB(S, p, 'industry') : 0; const gdp = S.prov.gdp[p]; const sg = Math.sqrt(Math.max(0, gdp)) * (f / (n.fair || 1));
  return { money: gdp / 1000 * 0.3 / 365 * (1 + 0.25 * ind) * f, manpower: S.prov.pop[p] * 4.5e-5 / 1000 * f, steel: 0.004 * sg * (STEEL[code] || 1) * (1 + 0.5 * ind) * (n.fair || 1) + plantRate(S,p,'steelmill')*f, oil: 0.004 * sg * (OIL[code] || 0.4) * (n.fair || 1), uranium: URANIUM[code] ? 0.0015 * sg * URANIUM[code] : 0 };
}
export function dailyIncome(G, i) { return G._inc ? G._inc[i] : 0; }

// what the government model needs to know about a nation this week
export function govCtx(G) {
  const { S, W } = G;
  return {
    warsOf: i => enemiesOf(G, i).length,
    sancOn: i => (S.sanctions || []).filter(s => s[1] === i).length,
    occupied: i => { const c = W.coreProvs[i]; return c.length ? c.filter(p => S.prov.o[p] !== i).length / c.length : 0; },
    growth: i => { const n = S.nations[i]; const g = (n._gdpNow && n._gdpWk) ? n._gdpNow / n._gdpWk - 1 : 0; n._gdpWk = n._gdpNow; return Math.max(-0.05, Math.min(0.05, g)); },
    protests: i => W.coreProvs[i].filter(p => S.prot?.[p]?.until > S.t).length,
    // foreign forces near the player's ground: seen now, or last seen by satellites and agents
    threats: () => {
      const P = S.player; const mine = new Set(); for (let p = 0; p < W.P; p++) if (S.prov.o[p] === P) for (const q of W.provinces[p].nb) mine.add(q);
      const list = []; const size = u => { const k = u.length; return k >= 12 ? 'a corps-sized force' : k >= 6 ? 'a division-sized force' : k >= 3 ? 'a brigade' : 'a small force'; };
      for (const a of S.armies) if (a.o !== P && !allied(G, a.o, P) && mine.has(a.loc) && S.prov.o[a.loc] !== P && seenBy(G, P, a) && (atWar(G, a.o, P) || op(G, a.o, P) < -20 || a.u.length >= 8)) list.push({ o: a.o, loc: a.loc, size: size(a.u), n: a.u.length, by: 'sight', age: 0, atWar: atWar(G, a.o, P) });
      for (const g of ghosts(G)) if (mine.has(g.loc) && !allied(G, g.o, P) && (atWar(G, g.o, P) || op(G, g.o, P) < -20 || g.u.length >= 8)) list.push({ o: g.o, loc: g.loc, size: size(g.u), n: g.u.length, by: g.by, age: S.t - g.t, atWar: atWar(G, g.o, P) });
      return list.sort((a, b) => (b.atWar - a.atWar) || b.n - a.n);
    },
  };
}
// The same calculation drives the army dossier and the daily health tick.
export function recovery(G,a) {
  const {S,W}=G, p=a.loc, n=S.nations[a.o], owner=S.prov.o[p];
  const land=armyDomain(a)==='land' && p<W.P, f=S.fronts[p];
  const local=land && f?.sites[a.site??0];
  const stopped=reason=>({rate:0,reason});
  if(local ? (!a.march && local.contested) : G.btl.has(p)) return stopped('In battle');
  if((a.sup??1)<.5) return stopped('Supply below 50%');
  const friendly=owner===a.o || allied(G,a.o,owner);
  const h=p<W.P && hospital(G,p,a.o);
  const admitted=land && a.site>0 && h?.care && !a.march && !a.prog && !a.path.length &&
    (f ? h.index : sites(G,p).findIndex(s=>s.kind==='hospital'))===(a.site??0);
  if(a._wear && !friendly && !admitted) return stopped('Severe weather');
  let rate=(friendly?3:1)+(hasT(n,'med1')?2:0)+(hasT(n,'med3')?3:0)+techFx(n,'heal')*100;
  if(friendly && land && !f)rate+=townLevel(S.boroughs?.[p],8);
  rate+=(h?.care||0)+(admitted?h.admission:0);
  if(a._wear) rate*=.5;
  return {rate,admitted:!!admitted,reason:h?.reason,care:h?.care||0};
}

export function recoverArmies(G) {
  const {S}=G;
  for(const a of S.armies) {
    const n=S.nations[a.o], care=recovery(G,a);
    let current=0, full=0;
    for(const u of a.u) {
      const cap=maxHP(n,u.t);
      if(care.rate) u.hp=Math.min(cap,u.hp+cap*care.rate/100);
      current+=u.hp; full+=cap;
    }
    if(a.priority?.recover && (current>=full*serviceRules.release || !hospital(G,a.loc,a.o)?.care)) {
      a.priority=null; a.march=null;
      if(a.o===S.player) addLog(S,'supply',current>=full*serviceRules.release?'Recovery complete. Automatic orders resumed.':'Hospital unavailable. Automatic orders resumed.',{p:a.loc});
    }
  }
}

function daily(G) {
  const { S, W } = G; const N = W.N;
  const agg = Array.from({ length: N }, () => ({ money: 0, steel: 0, capacity: 0, oil: 0, uranium: 0, mp: 0, labs: 0, pop: 0, provs: 0, gdp: 0, mpCap: 0 }));
  moraleDaily(G); // per-province morale drifts toward its target (empire.js)
  for (let p = 0; p < W.P; p++) {
    const o = S.prov.o[p]; const A = agg[o]; const n = S.nations[o];
    const code = W.codes[o]; const core = W.provinces[p].c === code;
    const occF = core ? 1 : 0.35; const fallF = 1 - S.prov.fall[p] * 0.009; const stabF = moraleFactor(moraleOf(G, p)); // province morale (empire.js)
    const ind = operates(S,p,'industry') ? getB(S, p, 'industry') : 0; const gdp = S.prov.gdp[p];
    const f = occF * fallF * stabF * (S.fronts?.[p]?.output ?? 1) * serviceFactor(S,p) * protestFactor(S, p); // protests and riots cut output
    A.money += gdp / 1000 * 0.3 / 365 * (1 + 0.25 * ind) * f;
    const sg = Math.sqrt(Math.max(0, gdp)) * f;
    A.steel += 0.004 * sg * (STEEL[code] || 1) * (1 + 0.5 * ind) + plantRate(S,p,'steelmill')*f;
    A.capacity += plantRate(S,p,'munitions')*f;
    A.oil += 0.004 * sg * (OIL[code] || 0.4) * (hasT(n, 'energy1') ? 1.3 : 1);
    A.uranium += URANIUM[code] ? 0.0015 * sg * URANIUM[code] : 0;
    A.mp += S.prov.pop[p] * 4.5e-5 / 1000 * f; A.mpCap += S.prov.pop[p] * 0.02 / 1000 * (core ? 1 : 0.3);
    A.labs += (operates(S,p,'lab') ? getB(S, p, 'lab') : 0) * (fallF > 0.5 ? 1 : 0.3); A.pop += S.prov.pop[p]; A.provs++; A.gdp += gdp;
    if(S.fronts[p]) for(const shipment of occupiedProduction(S.fronts[p],S,p)) {
      const recipient=agg[shipment.o];
      recipient.steel+=shipment.steel;
      recipient.capacity+=shipment.capacity;
      recipient.labs+=shipment.labs;
    }
    // recovery
    if (S.prov.fall[p] > 0) S.prov.fall[p] = Math.max(0, S.prov.fall[p] * 0.996 - 0.02);
  }
  for (const [o, v] of Object.entries(railIncome(G))) agg[o].money += v; // railways between your provinces carry trade
  // the season: passes close, mud comes and goes, and cold or heat wears down armies without the right gear
  updateSeasons(G);
  for (const a of S.armies) {
    a._wear = 0; if (armyDomain(a) !== 'land' || a.loc >= W.P) continue; const n = S.nations[a.o]; const w = wearToday(W, a.loc, S.t, n); if (!w.total) continue;
    const owner = S.prov.o[a.loc]; const home = owner === a.o || allied(G, a.o, owner); a._wear = home ? 0.5 : 1; // winter quarters at home halve it
    for (const u of a.u) { const m = maxHP(n, u.t); const hard = UNITS[u.t].cls === 'hard' && w.hot ? 1.3 : 1; u.hp = Math.max(m * 0.2, u.hp - m * w.total * hard * a._wear); } // frostbite, heatstroke, equipment wear; never below 20%
  }
  // supply lines: who is supplied, at what cost, and the hunger of those who are not
  for(const [i,n] of S.nations.entries()) if(n.alive && (n.interceptors!=null || n.techs.includes('md1'))) {
    replenish(n,i===S.player?0:dailyIncome(G,i)*2);
  }
  resupplyShields(G);
  occupationDay(G);
  tickDepots(G); dailySupply(G, allied, (S2, p) => getB(S2, p, 'port') > 0 && operates(S2,p,'port'));
  servicePosts(G);
  updateBlockades(G);
  if (S.t % (24 * 7) === 0) { aiDefenseWeek(G); weeklyDiplomacy(G); weeklyPolitics(G); weeklyHomeFront(G); weeklyAlarms(G, nukeCtx(G)); weeklyNonProlif(G, nukeCtx(G)); weeklyTechTrade(G); weeklyEvents(G, { emit: ev => emit(G, ev), neighbors: i => neighborsOf(G, i), revolution: i => revolution(G, i) }); recordStats(G); warAid(G); } // blocs, demands, cables, elections: world news
  if (S.t % (24 * 7) === 0) { weeklyGov(G, govCtx(G)); weeklyCrime(G); weeklySociety(G, { ...govCtx(G), media: i => mediaDrift(G, i), protest: (i, riot) => startProtest(G, i, riot) }); weeklyMedia(G); weeklyIncidents(G); weeklyIntervene(G); weeklyTerror(G); weeklyLiving(G, { protest: (i, riot) => startProtest(G, i, riot) }); weeklyStrategy(G); weeklyFrontier(G); weeklyEnd(G); for (let i = 0; i < W.N; i++) if (i !== S.player && S.nations[i].alive) { aiFrontier(G, i); aiCosmos(G, i); aiFront(G, i); aiStar(G, i); aiEnd(G, i); aiStarWar(G, i); } } // power blocs, agencies and ministers; crime and the drug trade
  standingOrders(G, { weekly: S.t % (24 * 7) === 0, redeploy: () => { const mine = S.armies.filter(a => a.o === S.player && !a.path.length && armyDomain(a) === 'land' && !G.btl.has(a.loc)); redeploy(G, S.player, mine); return mine.filter(a => a.path.length).length; } });
  dailyIntegrity(G);
  dailyBrief(G, govCtx(G));
  unDaily(G); // UN votes, ceasefires, sanctions regimes, peacekeeping
  spyDaily(G); // spy networks and covert operations
  cyberDaily(G); // cyber attacks wear off; the AI attacks
  sabotageWorks(G, atWar);
  // upkeep
  const upk = new Array(N).fill(0), oilUse = new Array(N).fill(0);
  for (const a of S.armies.concat((S.airlifts||[]).map(f=>f.army))) for (const u of a.u) { const U = UNITS[u.t]; upk[a.o] += U.upkeep * Math.sqrt(PRICE_T[S.nations[a.o].tier]) * (1 - techFx(S.nations[a.o], 'upk')); oilUse[a.o] += (U.cost.oil || 0) * 0.03; }
  G._inc = S.lastDailyIncome = new Array(N).fill(0);
  const prod = { steel: 0, oil: 0, uranium: 0 }, use = { steel: 0, oil: 0, uranium: 0 };
  for (let i = 0; i < N; i++) {
    const n = S.nations[i]; if (!n.alive) continue; const A = agg[i];
    const core0 = W.coreProvs[i]; const DV = devEffects(G, i, { wars: enemiesOf(G, i).length, trades: G.S.treaties.filter(t => t.type === 'trade' && (t.a === i || t.b === i)).length, coastal: core0.length ? core0.filter(p => W.provinces[p].coast).length / core0.length : 0 });
    A.steel *= DV.steel * (1 + techFx(n, 'steel')); A.oil *= DV.oil * (1 + techFx(n, 'oil')); A.uranium *= DV.uranium; A.labs *= DV.labs; // the development path
    if (n.fair) { const f = n.fair; A.money *= f; A.steel *= f; A.oil *= f; A.mp *= f; A.mpCap *= f; A.labs *= f; A.uranium *= Math.min(f, 3); } // fair balance (balance.js)
    prod.steel += A.steel; prod.oil += A.oil; prod.uranium += A.uranium; use.oil += oilUse[i]; use.steel += A.steel * 0.85; use.uranium += A.uranium * 0.6 + (n.nukeProd ? 5 : 0);
    let mult = 1 + (hasT(n, 'econ1') ? 0.1 : 0) + (hasT(n, 'econ2') ? 0.1 : 0) + (hasT(n, 'econ3') ? 0.15 : 0);
    const trades = G.S.treaties.filter(t => t.type === 'trade' && (t.a === i || t.b === i)).length;
    mult += Math.min(0.3, trades * 0.03) * (hasT(n, 'dip2') ? 1.5 : 1) * (1 - (S.blk?.[i] || 0)); // blockaded ports carry less trade
    mult -= blockadeLoss(G, i) + unSanctionLoss(G, i) + cyberIncomeLoss(G, i); mult += DV.income + techFx(n, 'inc'); mult -= eventLoss(G, i); /* pandemics, financial crises */ mult -= shortageLoss(G, i); // energy shortage
    const sanc = (S.sanctions || []).filter(s => s[1] === i).length; mult -= Math.min(0.4, sanc * 0.04); mult -= strangleLoss(G, i); // cut off from the banks
    for (const e of enemiesOf(G, i)) if (hasT(S.nations[e], 'cyber2')) mult -= 0.1;
    const disrupted=n.capitalShock>S.t;
    if(disrupted)mult*=.75;
    mult *= incomeMult(G, i) * crimeIncome(G, i) * livingMult(G, i) * aiIncomeMult(G, i); // inflation, rates, strikes, lockdowns; automation: // a capable finance minister; corruption
    const wf = winterFactor(G); const gross = Math.max(0, A.money * mult * wf); G._inc[i] = gross; // nuclear winter shrinks every economy
    const b = n.budget; const free = Math.max(0, 1 - b.res - b.dev - b.wel);
    n.money += gross * free - upk[i];
    if (n.gov) n.money -= gross * agencyShare(n.gov); // the security agencies: 0.5% of output per agency per funding level
    if (n.gov) { n._gdpWk ??= A.gdp; n._gdpNow = A.gdp; }
    n.steel += A.steel * wf; n.oil += A.oil * wf - oilUse[i] * (hasT(n, 'energy1') ? 0.7 : 1); n.uranium += A.uranium;
    { // Factories raise domestic capacity but never expand the emergency import allowance.
      let units = 0; for (const a of S.armies) if (a.o === i) units += a.u.length; const want = Math.max(20, units * AMMO.reserve);
      n.ammo ??= want; const cap = 1 + A.steel * wf * 0.2; const make = Math.max(0, Math.min(cap + A.capacity*wf, want - n.ammo, n.steel / AMMO.perSteel, Math.max(0, n.money) / AMMO.cost));
      const imp = enemiesOf(G, i).length ? Math.max(0, Math.min(cap - make, want - n.ammo - make, Math.max(0, n.money - make * AMMO.cost) / AMMO.buy)) : 0; // at war, short of steel: buy shells abroad, dearly
      n.ammo += make + imp; n.steel -= make * AMMO.perSteel; n.money -= make * AMMO.cost + imp * AMMO.buy; n._ammoFlow = make + imp - (n._ammoUsed || 0); n._ammoUsed = 0;
    }
    burn(G, i, gross); use.oil += n._oilCiv || 0; // the civilian economy runs on oil (less with renewables)
    const invaded = enemiesOf(G, i).length > 0 && W.coreProvs[i].some(p => S.prov.o[p] !== i && atWar(G, S.prov.o[p], i)); // the homeland is under occupation: national mobilization
    n.manpower = Math.min(Math.max(n.manpower, A.mpCap), n.manpower + A.mp * (invaded ? 4 : 1));
    const rpMult = (1 + (hasT(n, 'econ2') ? 0.1 : 0) + (hasT(n, 'econ3') ? 0.2 : 0)) * (n.lameDuck > S.t ? 0.9 : 1); // a hostile parliament
    const rpGain = (disrupted ? .8 : 1)*(8 * Math.sqrt(gross * b.res) + A.labs * 1.5 + 0.3) * rpMult * DV.rp * (1 + techFx(n, 'rp')) * aiResearchMult(G, i); // general and superintelligence multiply research
    n.rp += rpGain;
    (S.flow ||= [])[i] = { money: gross * free - upk[i], manpower: A.mp, steel: A.steel, oil: A.oil - oilUse[i] * (hasT(n, 'energy1') ? 0.7 : 1), uranium: A.uranium, rp: rpGain, ammo: n._ammoFlow };
    // development: convergence growth for poorer nations
    const perCap = A.pop ? A.gdp * 1e6 / A.pop : 0;
    const conv = 1 + 2.5 * Math.max(0, 1 - perCap / 25000);
    const invest = gross * b.dev * (hasT(n, 'dev1') ? 1.4 : 1);
    const dGdp = invest * GROWTH_K * Math.pow(conv, 1.5) * 1000 * DV.growth * (1 + techFx(n, 'grow')); // $M of annual GDP added (balance pass: real-world growth rates)
    if (A.provs) { const ps = W.provinces.filter(q => S.prov.o[q.id] === i); const wsum = ps.reduce((s, q) => s + 1 + getB(S, q.id, 'infra'), 0); for (const q of ps) S.prov.gdp[q.id] = S.prov.gdp[q.id] * (1 + BASE_GROWTH / 365) + dGdp * (1 + getB(S, q.id, 'infra')) / wsum; }
    // stability
    const wars = enemiesOf(G, i).length;
    if(i===S.player)publicResponse(G);
    homeFront(G, i, wars); // war weariness, protests
    const target = stabParts(G, i, { wars, sanc, unSanc: unSanctionLoss(G, i) > 0 }).target;
    n.stab += Math.sign(target - n.stab) * Math.min(1.2, Math.abs(target - n.stab));
    if (n.oil < 0) { n.oil = 0; n.stab -= 0.5; }
    if (n.money < 0) { for (const a of S.armies) if (a.o === i) for (const u of a.u) u.hp -= 2; }
    // warheads
    if (hasT(n, 'nuke2') && n.nukeProd && n.uranium >= 5 && n.warheads < capOf(G, i)) { n.uranium -= 5; n.warheads++; } // arms treaties cap production
    if (n.warheads > 0) n.money -= n.warheads * 0.0001; // keeping warheads ready costs money
  }
  recoverArmies(G);
  winterDaily(G); armsDaily(G); aiPaths(G);
  use.steel *= 1 + 0.03 * S.wars.length; use.oil += prod.oil * 0.75; // war eats steel
  marketDaily(G, prod, use); // world prices; computer nations trade
  debtDaily(G); // interest, defaults, borrowing
  refugeeDaily(G, { neighbors: i => neighborsOf(G, i) }); // civilians flee battles; refugees go home after wars
  if (S.t % (24 * 7) === 0) popWeekly(G, { winter: winterFactor(G), neighbors: i => neighborsOf(G, i) }); // growth and migration
  peaceDaily(G, { sendHome: a => { a.path = []; if (!moveArmy(G, a, S.nations[a.o].cap).ok) a.loc = S.nations[a.o].cap; }, strength: i => nationStrength(G, i) }); // reparations, tribute, DMZs, puppets breaking free
  // opinion drift toward baseline; soft power
  const op0 = S.op0;
  for (let k = 0; k < S.op.length; k++) { const d = op0[k] - S.op[k]; if (d) S.op[k] += Math.abs(d) < 1 ? d : Math.round(d * 0.02) || Math.sign(d); }
  if (hasT(S.nations[S.player], 'dip1')) for (let j = 0; j < N; j++) if (j !== S.player && S.op[j * N + S.player] < 50 && !atWar(G, j, S.player) && G.rnd() < 0.3) S.op[j * N + S.player]++;
  S.lastDaily = agg.map(A => ({ money: A.money, pop: A.pop, gdp: A.gdp, provs: A.provs }));
  scoreDaily(G, i => nationStrength(G, i)); buildPaper(G); // score and ranking; the daily newspaper (empire.js)
}

// Run `hours` of simulation. Returns ticks run.
export function advance(G, hours, budgetMs = 1e9) {
  const t0 = Date.now(); let n = 0;
  while (n < hours && Date.now() - t0 < budgetMs) { tick(G); n++; }
  return n;
}

export const fmtB = v => { v = +v || 0; const a = Math.abs(v); return a >= 1000 ? (v / 1000).toFixed(1) + 'T' : a >= 1 ? v.toFixed(1) + 'B' : (v * 1000).toFixed(0) + 'M'; };
export const fmtPop = v => v >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? Math.round(v / 1e3) + 'K' : String(Math.round(v));
export { fmtDate };
