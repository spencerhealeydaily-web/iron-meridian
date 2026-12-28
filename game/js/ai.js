// Rule-based AI for all computer nations. Claude-driven reasoning lives in claude.js
// and layers on top of this for nations engaged with the player.
import { techCost } from './techtrade.js';
import { choosePath } from './devpath.js';
import { spacePower } from './cosmos.js';
import { hasBridge, demolish, isRiver } from './bridges.js';
import { deployWeights, allocate } from './forces.js';
import { opProblem, startOp } from './ops.js';
import { supplyMapCached } from './supply.js';
import { workProblem, startWork } from './works.js';
import { setMission, missionProblem, clearMission, airRange } from './airwar.js';
import { aiMissiles } from './missiles.js';
import { asatProblem, asatStrike } from './space.js';
import { upgradeArmy, upgradeProblem } from './upgrade.js';
import { trait, leaderOf } from './personality.js';
import { guarded } from './un.js';
import {willingness} from './warAims.js';
import { aiTerms, masterOf } from './peace.js';
import { deterrence, doctrineOf, usedNukes, secondStrike, ruleResponse, plannedResponse, escLevel, rungOf } from './nuclear.js';
import { UNITS, BUILDINGS, NUKES, TECHS } from './data.js';
import { getB, addLog } from './state.js';
import {
  op, addOp, atWar, allied, hasTreaty, enemiesOf, nationStrength, armyDomain, moveArmy, recruit, build, canRecruit, canBuild,
  station, formation, uCost, declareWar, makePeace, addTreaty, launchNukes, nukeDelivery, dailyIncome, hasT, nm, mergeAt, maxHP, splitArmy, buyTech,
} from './sim.js';


export function neighborsOf(G, i) {
  const { W, S } = G; const hr = S.t; if (G._nbT !== hr) { G._nbT = hr; G._nb = new Map(); } const c = G._nb.get(i); if (c) return c; // cached for the hour: ownership barely moves
  const set = new Set();
  for (let p = 0; p < W.P; p++) if (S.prov.o[p] === i) for (const q of W.provinces[p].nb) { const o = S.prov.o[q]; if (o !== i) set.add(o); }
  const out = [...set]; G._nb.set(i, out); return out;
}

// a cabinet review's home policy, if fresh (strategist.js)
const policyOf = (G, i) => { const p = G.S.nations[i].policy; return p && G.S.t - p.t < 24 * 120 ? p : null; };
export function aiDaily(G, i) {
  const { S, W } = G; const n = S.nations[i]; if (!n.alive) return;
  const plan = S.strat?.plans?.[i] && S.t - S.strat.plans[i].t < 24 * 45 ? S.strat.plans[i] : null; // a strategic review's decisions (strategist.js)
  const enemies = enemiesOf(G, i); if (plan?.focus != null && enemies.includes(plan.focus)) enemies.sort((a, b) => (b === plan.focus) - (a === plan.focus)); const war = enemies.length > 0;
  const income = dailyIncome(G, i) || 0.001;
  const pol = policyOf(G, i); // a cabinet review's home policy (strategist.js), if fresh
  if (pol?.budget) n.budget = { ...pol.budget };
  else { // built-in: invest in peacetime, pay for the war in wartime, steady the country when it shakes, borrow less when debt piles up
    const debtHeavy = (n.debt || 0) > income * 365 * 0.9; const shaky = n.stab < 40;
    n.budget = war ? { res: 0.08, dev: 0.05, wel: shaky ? 0.12 : 0.08 } : n.money > income * 40 ? { res: 0.25, dev: 0.3, wel: shaky ? 0.16 : 0.1 } : debtHeavy ? { res: 0.08, dev: 0.1, wel: shaky ? 0.1 : 0.06 } : { res: 0.12, dev: 0.15, wel: shaky ? 0.14 : 0.08 };
  }
  aiResearch(G, i, pol, war);
  if (pol?.path && n.dev?.k !== pol.path && (!n.dev || S.t - n.dev.t >= 24 * 730)) choosePath(G, i, pol.path);
  const myStr = nationStrength(G, i);
  const myProvs = []; for (let p = 0; p < W.P; p++) if (S.prov.o[p] === i) myProvs.push(p);
  if (!myProvs.length) return;

  // --- spending ---
  let upkeepShare = 0; for (const a of S.armies) if (a.o === i) for (const u of a.u) upkeepShare += UNITS[u.t].upkeep; upkeepShare /= income;
  const hostileNb = neighborsOf(G, i).filter(j => op(G, i, j) < -40 || op(G, j, i) < -40);
  let threat = hostileNb.reduce((m, j) => Math.max(m, nationStrength(G, j) / (myStr + 1)), 0);
  if (plan?.posture === 'mobilize') threat = Math.max(threat, 1.2); else if (plan?.posture === 'stand_down' && !war) threat = Math.min(threat, 0.5);
  const armyAim = pol?.army || 'hold'; // grow / hold / shrink, from the cabinet review
  const peaceBuild = !war && threat <= 0.9 && armyAim !== 'shrink' && upkeepShare < (armyAim === 'grow' ? 0.08 : 0.04) * trait(G, i, 'mil') && G.rnd() < (armyAim === 'grow' ? 0.05 : 0.012); // in peacetime, a standing army that grows slowly with the economy (balance pass)
  const wantArmy = war || threat > 0.9 || peaceBuild;
  const reserve = income * (war ? 2 : 6);
  let guard = 0; let raised = 0; const invadedHome = war && W.coreProvs[i].some(p => S.prov.o[p] !== i && enemies.includes(S.prov.o[p]));
  const maxRaise = invadedHome ? 3 : war ? 1 : 1; // war production ramps up slowly; a nation fighting for its homeland raises more (balance pass)
  while (n.money > reserve && guard++ < 6) {
    if (wantArmy && raised < maxRaise && upkeepShare < (war ? 0.35 : 0.15) * trait(G, i, 'mil')) { // hawks keep bigger armies
      const t = pickUnit(G, i); if (!t) break;
      const p = pickRecruitProv(G, i, t, myProvs); if (p == null) break;
      if (!recruit(G, i, p, t).ok) break; raised++; upkeepShare += formation(t).reduce((s,k)=>s+UNITS[k].upkeep,0) / income; if (peaceBuild && !war && threat <= 0.9) break; // one unit at a time in peacetime
    } else {
      const choice = pickBuilding(G, i, myProvs, pol?.build); if (!choice) break;
      if (!build(G, i, choice[0], choice[1]).ok) break;
    }
  }

  // --- bridges: blow them in front of an enemy massing across a river ---
  if (war) for (const a of S.armies) {
    if (a.o !== i || a.path.length) continue; const from = a.loc; if (S.prov.o[from] !== i) continue;
    for (const e of W.edges[from]) {
      if (!hasBridge(e) || e.blown) continue;
      const threat = S.armies.some(b => b.loc === e.to && atWar(G, i, b.o) && armyDomain(b) === 'land');
      // blow them when the enemy masses across the river, or when we're falling back and they're on our heels
      const behind = (a.sup ?? 1) < 0.5 || S.armies.some(b => W.edges[e.to].some(f => f.to === b.loc) && atWar(G, i, b.o) && armyDomain(b) === 'land' && b.u.length > a.u.length * 2);
      if ((threat || (behind && S.prov.o[e.to] !== i)) && G.rnd() < (e.mv.big ? 0.6 : 0.3)) demolish(G, i, from, e.to);
    }
  }
  // --- armies ---
  const busy = new Set((S.ops || []).filter(o => !o.done).map(o => o.army)); // armies running a crossing operation hold position
  let mine = S.armies.filter(a => a.o === i && !busy.has(a.id));
  if (war) {
    // terrain doctrine: supply, impossible routes, crossings, choke points (see doctrine() below)
    const D = doctrine(G, i, enemies, myStr);
    aiMissiles(G, i, enemies); // buy and fire conventional missiles
    if (G.rnd() < 0.03) for (const e of enemies) if (!asatProblem(G, i, e)) { asatStrike(G, i, e); break; } // blind the enemy in orbit
    if (G.rnd() < 0.5) for (const p of new Set(mine.filter(a => !a.path.length && armyDomain(a) === 'land').map(a => a.loc))) mergeAt(G, i, p); // fresh recruits join the army at the front (engineers, rigs and tanks together)
    mine = S.armies.filter(a => a.o === i && !busy.has(a.id)); // after merging
    for (const a of mine) {
      if (a.path.length) continue; if (G.btl.has(a.loc)) continue;
      const dom = armyDomain(a);
      if (dom === 'naval') { fleetOrders(G, a, enemies); continue; }
      if (dom === 'air') { airOrders(G, a, i, enemies); continue; }
      if (a.loc === n.cap && mine.filter(x => x.loc === n.cap && armyDomain(x) === 'land').length === 1 && mine.length > 2) continue; // keep a capital garrison
      // Keep a garrison until the objectives are secured or recaptured.
      const front=S.fronts?.[a.loc];
      if(front && (front.owner===i || atWar(G,i,front.owner)) && (a.sup??1)>=.35) continue;
      // out of supply in enemy land: fall back to where the supply line still reaches
      if ((a.sup ?? 1) < 0.35 && (S.prov.o[a.loc] !== i || W.cidx[W.provinces[a.loc].c] !== i)) { const back = fallBack(G, a, D.smap()); if (back != null && moveArmy(G, a, back, LAND).ok) continue; }
      // A neighboring reserve can reclaim an abandoned district or intercept
      // an invasion before it finishes. Send one relief column per province.
      if (S.prov.o[a.loc]===i && (a.sup??1)>=.5) {
        const relief=W.edges[a.loc].filter(e=>!e.sea && S.fronts?.[e.to]?.owner===i)
          .sort((x,y)=>S.prov.occ[y.to]-S.prov.occ[x.to])
          .find(e=>!mine.some(b=>armyDomain(b)==='land' && (b.path.at(-1)??b.loc)===e.to));
        if(relief && moveArmy(G,a,relief.to,LAND).ok) continue;
      }
      // a crossing operation, if this army is equipped for one and the way on is a roadless range
      if (tryOperation(G, a, enemies)) continue;
      // outnumbered: hold the passes and river lines instead of attacking
      if (D.defensive) { const c = D.takeChoke(a); if (c != null) { if (c !== a.loc) moveArmy(G, a, c, LAND); continue; } }
      // attack: try the best targets in turn; skip ones that can't be reached or supplied
      for (const target of enemyTargets(G, a, enemies).slice(0, 5)) {
        const sm = D.smap(); if (sm.lvl[target] < 0.2 && G.W.provinces[target].nb.every(q => S.prov.o[q] !== i)) continue; // too far to supply
        if (moveArmy(G, a, target, G._oversea?.has(target) ? QUIET : LAND).ok) break;
      }
    }
    // peace with other AIs
    for (const e of enemies) {
      const w = S.wars.find(w => (w[0] === i && w[1] === e) || (w[0] === e && w[1] === i)); const days = (S.t - w[2]) / 24;
      if (e === S.player) continue; // handled through diplomacy with the player
      const ratio = myStr / (nationStrength(G, e) + 1);
      if (days > 12 && (ratio < 0.5 || (ratio < 2 && days > 40)) && G.rnd() < 0.08 * trait(G, i, 'peace')) { makePeace(G, i, e); if (ratio < 0.5) aiTerms(G, e, i); } // doves settle sooner; the loser pays
    }
    // a disarming first strike: a hawk facing a nuclear enemy whose arsenal would not survive one
    if (n.warheads > 50 && nukeDelivery(G, i) && leaderOf(G, i) === 'hawk' && doctrineOf(G, i) !== 'nfu') {
      const e = enemies.find(e => S.nations[e].warheads > 0 && secondStrike(G, e) < 3 && n.warheads > S.nations[e].warheads * 3);
      if (e != null && G.rnd() < 0.01) { const silo = W.coreProvs[e].filter(p => S.prov.o[p] === e && getB(S, p, 'silo') > 0); for (const p of [S.nations[e].cap, ...silo].slice(0, 3)) launchNukes(G, i, p, Math.min(n.warheads, 4)); }
    }
    // desperate nuclear use
    if (n.warheads > 0 && nukeDelivery(G, i)) {
      const core = W.coreProvs[i]; const lost = core.filter(p => S.prov.o[p] !== i).length / core.length;
      if (lost > 0.4 && G.rnd() < 0.03 * (leaderOf(G, i) === 'hawk' ? 2 : 1)) {
        const e = enemies.find(e => S.nations[e].alive && (doctrineOf(G, i) !== 'nfu' || usedNukes(G, e))); // no first use, unless they already have
        if (e != null) { const targets = S.armies.filter(a => a.o === e && W.provinces[a.loc].c === W.codes[i] && S.prov.o[a.loc] !== i).sort((x, y) => y.u.length - x.u.length); // invaders holding our land
        const tp = targets[0]?.loc ?? S.nations[e].cap;
        if (atWar(G, i, S.prov.o[tp])) launchNukes(G, i, tp, Math.min(n.warheads, 1 + Math.floor(G.rnd() * 3))); }
      }
    }
  } else {
    // bring armies home, then keep the garrisons where the threats are (forces.js): a weekly rebalance
    for (const a of mine) if (!a.path.length && S.prov.o[a.loc] !== i && armyDomain(a) === 'land' && (!station(G,a)?.ready || n.money<reserve)) moveArmy(G, a, n.cap, { quiet: true, noSea: true, seaFallback: true });
    if ((Math.floor(S.t / 24) + i) % 7 === 0) {
      redeploy(G,i,mine);
      // Offer one nearby detachment to a threatened partner if affordable.
      if(n.money>reserve+1 && mine.length>4 && !mine.some(a=>station(G,a)||a.path.length)) {
        const partner=e=>{
          const host=S.prov.o[e.to];
          return e.to<W.P && host!==i && allied(G,i,host) && !atWar(G,i,host) && enemiesOf(G,host).length;
        };
        const a=mine.find(x=>x.loc!==n.cap && S.prov.o[x.loc]===i && !x.march && x.u.length<=4
          && armyDomain(x)==='land' && !S.ops?.some(op=>op.army===x.id && !op.done) && W.edges[x.loc].some(partner));
        if(a) {
          const dest=W.edges[a.loc].find(partner);
          moveArmy(G,a,dest.to,{quiet:true});
        }
      }
    }
    if (n.money > 30 && G.rnd() < 0.2) for (const a of mine) if (!upgradeProblem(G, a) && G.rnd() < 0.3) upgradeArmy(G, a); // refit the army in peacetime
    // repair blown bridges at home with whatever engineers are around
    for (const a of mine) { if (a.path.length || !a.u.some(u => u.t === 'engineer')) continue; for (const e of W.edges[a.loc]) if (e.blown && S.prov.o[e.to] === i && !workProblem(G, i, a.loc, e.to, 'bridge')) { startWork(G, i, a.loc, e.to, 'bridge'); break; } }
    if (G.rnd() < 0.2) for (const p of new Set(mine.map(a => a.loc))) mergeAt(G, i, p);
  }

  // --- diplomacy among AIs ---
  if (G.rnd() < 0.5) aiDiplomacy(G, i, myStr);
}

function aiDiplomacy(G, i, myStr) {
  const { S, W } = G; const n = S.nations[i]; const code = W.codes[i];
  const nb = neighborsOf(G, i);
  const aggr = (S.aggr ?? 1) * trait(G, i, 'war'); // the leader's temperament
  for (const j of nb) {
    if (atWar(G, i, j) || !S.nations[j].alive) continue;
    const o = op(G, i, j);
    if (masterOf(G, i) != null) continue; // puppets don't start wars of their own
    if (S.strat?.plans?.[i] && S.t - S.strat.plans[i].t < 24 * 45) continue; // its leaders decided in a strategic review: no war on a dice roll
    if (guarded(G, i, j) && leaderOf(G, i) !== 'hawk') continue; // UN peacekeepers on the border (only hawks would dare)
    if (o < -65) {
      let jStr = nationStrength(G, j);
      for (const t of S.treaties) if (t.type === 'alliance' && (t.a === j || t.b === j)) { const k = t.a === j ? t.b : t.a; jStr += nationStrength(G, k) * 0.6; }
      const ratio = myStr / (jStr + 1);
      const deterred = G.rnd() < deterrence(G, i, j); // reading their nuclear doctrine
      const opp = leaderOf(G, i) === 'opportunist' && (enemiesOf(G, j).length > 0 || ratio > 3) ? 2 : 1; // opportunists pounce on the weak or distracted
      const p = 0.003 * aggr * opp * (j === S.player ? (S.aggr ?? 1) : 1);
      if (ratio > 1.8 && !deterred && !hasTreaty(G, i, j, 'nap') && G.rnd() < p) {
        // a big decision: with the AI available, the government's leaders decide it at their next review (strategist.js)
        if (S.strat?.live) { const X = S.strat; X.queue[i] = Math.max(X.queue[i] || 0, 70); (X.consider ||= {})[i] = { what: `war with ${nm(G, j)}`, target: G.W.codes[j], t: S.t }; return; }
        declareWar(G, i, j, 'after months of rising tension'); return; }
    }
    if (j !== S.player) {
      if (o > 35 && !hasTreaty(G, i, j, 'trade') && G.rnd() < 0.02 * trait(G, i, 'treaty')) addTreaty(G, i, j, 'trade');
      if (o > 10 && o < 40 && !hasTreaty(G, i, j, 'nap') && G.rnd() < 0.005 * trait(G, i, 'treaty')) addTreaty(G, i, j, 'nap');
    }
  }
  // rule-based outreach to the player (Claude replaces these when enabled)
  const P = S.player; if (i === P || !S.nations[P].alive) return;
  const o = op(G, i, P);
  if (!S.ai.enabled && o > 45 && !hasTreaty(G, i, P, 'trade') && !atWar(G, i, P) && G.rnd() < 0.01) offer(G, i, 'trade', `${nm(G, i)} proposes bilateral trade. Each partner can gain up to 3% in daily income before national modifiers.`);
}

// research: spend research points on what the country needs (the cabinet's priorities, or the situation's)
export const BRANCHES = ['Economy', 'Society', 'Engineering', 'Intel', 'Land', 'Air', 'Sea', 'Strategic', 'AI', 'Space'];
function aiResearch(G, i, pol, war) {
  const n = G.S.nations[i]; if (n.rp < 25) return;
  const gap = 24 * ({ 1: 8, 2: 9, 3: 12, 4: 15, 5: 18 }[n.tier] || 12); if (G.S.t - (n.lastTech ?? -1e9) < gap) return; // a country adopts new technology at a realistic pace, however much it spends
  const coastal = G.W.coreProvs[i].some(p => G.W.provinces[p].coast);
  const big = spacePower(G, i);
  const order = pol?.research?.length ? pol.research : war ? ['Land', 'Air', 'Engineering', 'Economy', ...(big ? ['AI'] : [])] : big ? ['Economy', 'AI', 'Space', 'Society', 'Intel', 'Air', 'Engineering', 'Land', ...(coastal ? ['Sea'] : [])] : n.tier <= 2 ? ['Economy', 'Society', 'AI', 'Intel', 'Engineering', 'Air', 'Land'] : ['Economy', 'Society', 'Engineering', 'Land', 'Intel'];
  // take the branches in turn, the first ones more often (each priority gets twice the turns of the next)
  const turns = order.flatMap((br, k) => Array(Math.max(1, order.length - k)).fill(br)); const start = (n.rTurn = ((n.rTurn || 0) + 1) % turns.length);
  for (let k = 0; k < turns.length; k++) {
    const br = turns[(start + k) % turns.length];
    const opts = TECHS.filter(t => t.br === br && !n.techs.includes(t.id) && t.req.every(r => n.techs.includes(r)) && !/^nuke/.test(t.id)).map(t => [t, techCost(G, i, t.id)]).sort((a, b) => a[1] - b[1]);
    if (!opts.length) continue; const [t, c] = opts[0]; if (n.rp >= c && buyTech(G, i, t.id).ok) n.lastTech = G.S.t; return; // save up for this one
  }
}
export function offer(G, from, type, text) {
  const S = G.S; S.offers = S.offers || [];
  if (S.offers.some(o => o.from === from && o.type === type)) return;
  S.offers.push({ id: (S.nextOffer = (S.nextOffer || 0) + 1), from, type, text, t: S.t });
  pushMsg(G, from, 'them', text, type);
}
export function pushMsg(G, nation, who, text, tag) {
  const S = G.S; const k = G.W.codes[nation];
  (S.msgs[k] ||= []).push({ who, text, t: S.t, tag }); if (S.msgs[k].length > 60) S.msgs[k].splice(0, S.msgs[k].length - 60);
  if (who === 'them') { S.unread = S.unread || {}; S.unread[k] = (S.unread[k] || 0) + 1; addLog(S, 'msg', `Message from ${nm(G, nation)}: “${text.length > 90 ? text.slice(0, 88) + '…' : text}”`, { a: nation }); }
}

function pickUnit(G, i) {
  const n = G.S.nations[i];
  const w = { militia: n.tier >= 4 ? 2 : 0, infantry: 4, mech: 3, armor: 2.5, artillery: 1.5, airdef: 1, drone: 1.5, fighter: 1, sof: 0.5, engineer: 0.4, swarm: enemiesOf(G, i).length ? 1 : 0.2, loiter: enemiesOf(G, i).length ? 1.2 : 0.2 };
  const bf = enemiesOf(G, i).length ? blockedFront(G, i) : null; // a mountain front needs engineers and lifting gear; a broken river, pontoons
  if (bf?.mountain) { w.engineer = 3; w.crane = 1.5; w.heli = 1; w.ropeway = 1; w.armor = 1; }
  if (bf?.river) w.bridging = 1.5;
  if (G.W.coreProvs[i].some(p => getB(G.S, p, 'port') > 0)) { w.navy = 0.5; w.sub = 0.35; w.carrier = n.money > 40 ? 0.2 : 0; } // a navy, if we have ports to build it in
  const avail = Object.entries(w).filter(([t, v]) => v > 0 && (!UNITS[t].tech || hasT(n, UNITS[t].tech)));
  const affordable = avail.filter(([t]) => { const c = uCost(G,i,t); return n.money>=c.money && formation(t).every(k=>!UNITS[k].tech||hasT(n,UNITS[k].tech)) && n.manpower >= c.manpower && n.steel >= (c.steel || 0) && n.oil >= (c.oil || 0); });
  if (!affordable.length) return null;
  const tot = affordable.reduce((s, [, v]) => s + v, 0); let r = G.rnd() * tot;
  for (const [t, v] of affordable) if ((r -= v) <= 0) return t; return affordable[0][0];
}
function pickRecruitProv(G, i, t, provs) {
  const { S } = G; const ok = provs.filter(p => !canRecruit(G, i, p, t) && S.prov.q[p].length < 2);
  if (!ok.length) return null;
  const front = ok.filter(p => G.W.provinces[p].nb.some(q => atWar(G, i, S.prov.o[q])));
  const list = front.length ? front : ok; return list.sort((a, b) => S.prov.pop[b] - S.prov.pop[a])[0];
}
function pickBuilding(G, i, provs, prefer) {
  const { S } = G; const n = S.nations[i];
  const top = provs.filter(p => G.W.provinces[p].c === G.W.codes[i]).sort((a, b) => S.prov.gdp[b] - S.prov.gdp[a]).slice(0, 6);
  const r = G.rnd();
  const enemies = enemiesOf(G, i);
  if (enemies.length && r < 0.35) { for (const p of chokePoints(G, i, enemies).slice(0, 4)) if (!canBuild(G, i, p, 'fort') && S.prov.q[p].length < 1) return [p, 'fort']; } // fortify the passes and river lines
  const order = prefer?.length && r < 0.8 ? [...prefer] : r < 0.45 ? ['industry', 'infra', 'lab', 'hospital'] : r < 0.75 ? ['infra', 'industry', 'hospital'] : r < 0.9 ? ['lab', 'industry'] : ['hospital', 'fort'];
  if(hasT(n,'icbm') && n.money>20 && !provs.some(p=>getB(S,p,'silo'))) order.unshift('silo');
  if(hasT(n,'mobile1') && n.money>20 && !provs.some(p=>getB(S,p,'munitions'))) order.unshift('munitions');
  if (enemies.length && n.ammo < 20 && n.steel >= 20 && r < .65) order.unshift('munitions');
  if (n.steel < 24 && r < .45) order.unshift('steelmill');
  if (n.techs.includes('energy1') && (n.flow?.oil ?? 0) < 0 && r < 0.3) order.unshift('renew'); // oil importers build wind and solar
  for (const k of order) for (const p of top) if (!canBuild(G, i, p, k) && S.prov.q[p].length < 1) return [p, k];
  return null;
}
// enemy provinces nearest to this army (breadth-first through friendly ground), best first:
// lightly defended first, capitals preferred, and cheap terrain before mountains
function enemyTargets(G, a, enemies) {
  const { S, W } = G; const seen = new Set([a.loc]); let frontier = [a.loc]; const zh = new Map(); // zh: sea zones crossed so far
  for (let d = 0; d < 14 && frontier.length; d++) {
    const next = []; const hits = [];
    for (const u of frontier) for (const e of W.edges[u]) {
      if (seen.has(e.to)) continue; seen.add(e.to);
      const o = S.prov.o[e.to];
      if (e.to >= W.P) { const z = (zh.get(u) || 0) + 1; if (z <= 3) { zh.set(e.to, z); next.push(e.to); } continue; } // short sea crossings to an enemy shore
      if (enemies.includes(o)) { hits.push([e.to, e]); if (zh.has(u) || u >= W.P) (G._oversea ||= new Set()).add(e.to); }
      else if (o === a.o || allied(G, a.o, o) || hasTreaty(G, a.o, o, 'access')) next.push(e.to);
    }
    if (hits.length) {
      const score = ([p, e]) => S.armies.filter(x => x.loc === p && atWar(G, a.o, x.o)).reduce((s, x) => s + x.u.length, 0) - (S.nations[S.prov.o[p]].cap === p ? 2 : 0)
        + (e.mv?.mountain ? 2 : 0) + (e.blown ? 2 : 0) + G.rnd();
      return hits.sort((x, y) => score(x) - score(y)).map(h => h[0]);
    }
    frontier = next;
  }
  return [];
}
const LAND = { quiet: true, noSea: true }, QUIET = { quiet: true }; // AI orders: no reasons needed; most moves stay on land
// ---------- air wings ----------
// Keep a good mission; otherwise support our battles in range, hit invaders, or guard the capital.
function airOrders(G, a, i, enemies) {
  const { S, W } = G; const n = S.nations[i];
  const o = S.prov.o[a.loc]; if (!(o === i || allied(G, i, o))) { clearMission(a); moveArmy(G, a, n.cap); return; }
  if (a.mis && !missionProblem(G, a, a.mis.k, a.mis.p) && (a.mis.k !== 'patrol' || G.rnd() < 0.7)) return;
  const fighters = a.u.some(u => UNITS[u.t].atk[2] > 3), bombs = a.u.some(u => UNITS[u.t].atk[0] + UNITS[u.t].atk[1] > 6);
  const r = airRange(a); const near = p => W.dist(a.loc, p) <= r;
  const battles = [...G.btl].filter(p => p < W.P && near(p) && S.armies.some(x => x.loc === p && x.o === i)).sort((x, y) => W.dist(a.loc, x) - W.dist(a.loc, y));
  for (const p of battles) if (setMission(G, a, bombs ? 'strike' : 'superiority', p).ok) return;
  const foes = S.armies.filter(x => enemies.includes(x.o) && x.loc < W.P && near(x.loc) && x.u.length).sort((x, y) => y.u.length - x.u.length);
  if (bombs) for (const x of foes.slice(0, 4)) if (setMission(G, a, 'strike', x.loc).ok) return;
  const moving = foes.find(x => x.path.length); if (moving && bombs && setMission(G, a, 'interdict', moving.path[0]).ok) return;
  if (fighters) { const home = S.armies.filter(x => x.o === i && x.loc < W.P && S.prov.o[x.loc] === i && W.edges[x.loc].some(e => enemies.includes(S.prov.o[e.to]))).map(x => x.loc).find(near) ?? n.cap; if (setMission(G, a, 'patrol', home).ok) return; }
  const b = nearestBattle(G, a, i); if (b != null && !near(b)) moveArmy(G, a, n.cap);
}
// ---------- fleets ----------
// At war a fleet hunts enemy ships and troop convoys within reach, otherwise blockades the sea off an
// enemy port; badly damaged it goes home to a port to repair.
function fleetOrders(G, a, enemies) {
  const { S, W } = G; if (!W.seas) return;
  const hp = a.u.reduce((t, u) => t + u.hp / maxHP(S.nations[a.o], u.t), 0) / a.u.length;
  if (hp < 0.5) { if (a.loc >= W.P) { const port = nearestPort(G, a); if (port != null) moveArmy(G, a, port); } return; }
  const foeAt = new Map(); for (const x of S.armies) if (x.loc >= W.P && enemies.includes(x.o)) foeAt.set(x.loc, (foeAt.get(x.loc) || 0) + x.u.length);
  const seen = new Set([a.loc]); let fr = [a.loc]; let block = null;
  for (let d = 0; d < 10 && fr.length; d++) { const nx = [];
    for (const u of fr) for (const e of W.edges[u]) { if (seen.has(e.to)) continue; seen.add(e.to);
      if (e.to < W.P) { if (block == null && u >= W.P && enemies.includes(S.prov.o[e.to]) && getB(S, e.to, 'port') > 0) block = u; continue; }
      if (foeAt.has(e.to) && foeAt.get(e.to) <= a.u.length * 2) { moveArmy(G, a, e.to); return; }
      nx.push(e.to); }
    fr = nx; }
  if (block != null && block !== a.loc) moveArmy(G, a, block);
}
function nearestPort(G, a) {
  const { S, W } = G; const seen = new Set([a.loc]); let fr = [a.loc];
  for (let d = 0; d < 30 && fr.length; d++) { const nx = [];
    for (const u of fr) for (const e of W.edges[u]) { if (seen.has(e.to)) continue; seen.add(e.to);
      if (e.to < W.P) { if ((S.prov.o[e.to] === a.o || allied(G, a.o, S.prov.o[e.to])) && getB(S, e.to, 'port') > 0) return e.to; continue; }
      nx.push(e.to); }
    fr = nx; }
  return null;
}
function nearestEnemyProv(G, a, enemies) { return enemyTargets(G, a, enemies)[0] ?? null; }

// ---------- terrain doctrine ----------
// choke points: our provinces facing the enemy across a mountain border or a major river
const daily = (G, key, i, f) => { const day = Math.floor(G.S.t / 24); const c = (G._aiDay === day ? G._aiCache : (G._aiDay = day, G._aiCache = new Map())); const k = key + i; if (!c.has(k)) c.set(k, f()); return c.get(k); };
function chokePoints(G, i, enemies) { return daily(G, 'choke', i, () => {
  const { S, W } = G; const out = []; const foeAt = new Map();
  for (const x of S.armies) if (enemies.includes(x.o)) foeAt.set(x.loc, (foeAt.get(x.loc) || 0) + x.u.length);
  for (let p = 0; p < W.P; p++) {
    if (S.prov.o[p] !== i) continue; let v = 0;
    for (const e of W.edges[p]) { if (e.sea || !enemies.includes(S.prov.o[e.to])) continue; const hard = e.mv?.mountain || (isRiver(e) && e.mv.big); v += (hard ? 3 : 1) + (foeAt.get(e.to) || 0); }
    if (v) out.push([p, v]);
  }
  return out.sort((a, b) => b[1] - a[1]).map(x => x[0]);
}); }
function doctrine(G, i, enemies, myStr) {
  const foe = enemies.reduce((s, e) => s + nationStrength(G, e), 0);
  const defensive = myStr < 0.6 * foe;
  let sm = null; const chokes = defensive ? chokePoints(G, i, enemies) : []; const held = new Map();
  for (const a of G.S.armies) if (a.o === i && chokes.includes(a.loc)) held.set(a.loc, (held.get(a.loc) || 0) + 1);
  return {
    defensive, chokes,
    smap: () => sm ||= supplyMapCached(G, i),
    takeChoke(a) { if (!chokes.length || armyDomain(a) !== 'land') return null;
      if (chokes.includes(a.loc) && (held.get(a.loc) || 0) <= 1) return a.loc; // already holding one
      const free = chokes.find(p => !held.get(p)) ?? chokes[0]; held.set(free, (held.get(free) || 0) + 1); return free; },
  };
}
// nearest province of ours where our supply line still reaches well (through enemy ground if we are cut off)
function fallBack(G, a, sm) {
  const { S, W } = G; const seen = new Set([a.loc]); let fr = [a.loc];
  for (let d = 0; d < 8 && fr.length; d++) { const nx = [];
    for (const u of fr) for (const e of W.edges[u]) { if (seen.has(e.to) || e.to >= W.P) continue; seen.add(e.to); const o = S.prov.o[e.to];
      const ours = o === a.o || allied(G, a.o, o); if (!ours && !atWar(G, a.o, o)) continue; // cut off: fight our way back through enemy ground if we must
      if (ours && sm.lvl[e.to] >= 0.6) return e.to; nx.push(e.to); }
    fr = nx; }
  return null;
}
// run a crossing operation where the way to the enemy is a roadless range and this army can do it
function tryOperation(G, a, enemies) {
  const { S, W } = G; if (!a.u.some(u => u.t === 'engineer')) return false;
  for (const e of W.edges[a.loc]) {
    if (e.sea || !enemies.includes(S.prov.o[e.to]) && S.prov.o[e.to] !== a.o) continue;
    if (opProblem(G, a, e.to)) continue;
    const r = startOp(G, a, e.to); if (r.ok) { addLog(S, 'op', `${nm(G, a.o)} began a crossing operation over the mountains into ${W.provinces[e.to].n}.`, { p: a.loc, a: a.o }); return true; }
  }
  return false;
}
// is our way to the enemy blocked by terrain? then engineers and lifting gear are worth recruiting
export function blockedFront(G, i) { return daily(G, 'front', i, () => blockedFront0(G, i)); }
function blockedFront0(G, i) {
  const { S, W } = G; let open = 0, shut = 0, river = 0;
  for (let p = 0; p < W.P; p++) { if (S.prov.o[p] !== i) continue; for (const e of W.edges[p]) { if (e.sea || !atWar(G, i, S.prov.o[e.to])) continue; const closed = e.mv && (e.mv.v === 0 || e.sn?.closed) && !(e.wk && (e.wk.road || e.wk.tunnel)); if (closed) shut++; else open++; if (e.blown) river++; } }
  return { mountain: shut > 0 && shut >= open * 2, river: river > 0 };
}

function nearestBattle(G, a, i) {
  let best = null, bd = Infinity;
  for (const p of G.btl) if (G.S.armies.some(x => x.loc === p && x.o === i)) { const d = G.W.dist(a.loc, p); if (d < bd && d < 2500) { bd = d; best = p; } }
  return best;
}

export function aiOnWarDeclared(G, a, b) { /* armies react on their next daily turn */ }

export function aiNuclearResponse(G, attacker, victim, hits, yld = 'strategic') {
  const { S, W } = G;
  S.nukeResp = S.nukeResp || {};
  const lvl = Math.max(escLevel(G, attacker, victim), yld === 'tactical' ? 2 : 3);
  const respond = (who, chance, scale) => {
    const n = S.nations[who]; if (!n.alive || who === S.player || n.warheads <= 0 || !nukeDelivery(G, who)) return;
    const key = who + '>' + attacker; const prev = S.nukeResp[key] || { t: -1e9, k: 0 };
    if (S.t - prev.t < 48) return; // one retaliation per attacker per 2 days
    // the rung of the answer: Claude's leaders decide when they have been consulted; otherwise the rule ladder
    const plan = plannedResponse(G, who);
    if (!plan && G.rnd() > chance * Math.pow(0.55, prev.k)) return; /* each round makes leaders more likely to stop */ const choice = plan?.decision || ruleResponse(G, who, attacker, lvl, leaderOf(G, who));
    if (plan?.message) pushMsg(G, who, 'them', plan.message);
    if (choice === 'none') { addLog(S, 'nuke', `${nm(G, who)} has chosen not to answer the nuclear strike in kind.`, { a: who, b: attacker }); return; }
    if (choice === 'peace') { if (atWar(G, who, attacker)) { if (attacker === S.player) offer(G, who, 'peace', `${nm(G, who)} asks for an immediate ceasefire and peace talks.`); else makePeace(G, who, attacker); } addLog(S, 'nuke', `${nm(G, who)} is seeking peace rather than nuclear retaliation.`, { a: who, b: attacker }); return; }
    S.nukeResp[key] = { t: S.t, k: prev.k + 1 };
    if (!atWar(G, who, attacker)) declareWar(G, who, attacker, 'in response to nuclear aggression');
    let tp, y = 'strategic';
    if (choice === 'tactical') { y = 'tactical'; const f = S.armies.filter(a => a.o === attacker && a.loc < W.P).sort((x, z) => (W.cidx[W.provinces[z.loc].c] === who) - (W.cidx[W.provinces[x.loc].c] === who) || z.u.length - x.u.length)[0]; tp = f?.loc ?? S.nations[attacker].cap; }
    else if (choice === 'military') { const mil = W.coreProvs[attacker].filter(p => S.prov.o[p] === attacker && (getB(S, p, 'silo') > 0 || getB(S, p, 'airbase') > 0 || getB(S, p, 'port') > 0)); tp = mil[Math.floor(G.rnd() * mil.length)] ?? S.nations[attacker].cap; }
    else { const targets = W.provinces.filter(p => p.id < W.P && S.prov.o[p.id] === attacker).sort((x, z) => S.prov.pop[z.id] - S.prov.pop[x.id]); tp = (G.rnd() < 0.5 ? S.nations[attacker].cap : targets[Math.floor(G.rnd() * Math.min(5, targets.length))]?.id) ?? S.nations[attacker].cap; }
    launchNukes(G, who, tp, Math.max(1, Math.min(n.warheads, 20, Math.round((hits + 1) * scale))), { retaliation: true, yield: y });
    addLog(S, 'nuke', `${nm(G, who)} has ordered nuclear retaliation against ${nm(G, attacker)} (${choice === 'tactical' ? 'tactical' : choice === 'military' ? 'military targets' : 'cities'}).`, { a: who, b: attacker });
  };
  respond(victim, hits > 0 ? 0.9 : 0.4, 2);
  for (const t of S.treaties) if (t.type === 'alliance' && (t.a === victim || t.b === victim)) { const c = t.a === victim ? t.b : t.a; if (c !== attacker && op(G, c, victim) > 30) respond(c, hits > 0 ? 0.5 : 0.15, 1); }
}

// Rule-based judgement of a player's proposal (fallback when Claude is off)
export function ruleEvaluate(G, ai, type) {
  const { S } = G; const P = S.player; const o = op(G, ai, P);
  const ratio = nationStrength(G, P) / (nationStrength(G, ai) + 1);
  switch (type) {
    case 'nap': return o > -15 || ratio > 2.5;
    case 'trade': return o > 5 && !(S.sanctions || []).some(s => s[0] === P && s[1] === ai);
    case 'access': return o > 40;
    case 'alliance': return o > 55 && !enemiesOf(G, P).some(e => allied(G, ai, e));
    case 'peace': { const w = S.wars.find(w => (w[0] === ai && w[1] === P) || (w[0] === P && w[1] === ai)); const days = w ? (S.t - w[2]) / 24 : 0; return willingness(G,ai,P)>=45 || ratio > 1.3 || (days > 15 && o > -70) || (days > 40); }
    default: return o > 30;
  }
}

// Peacetime deployment: move land formations from over-garrisoned provinces to the threatened borders that
// need them, a few at a time, so the map shows real garrisons facing real rivals (forces.js deployWeights).
export function redeploy(G, i, mine) {
  const { S, W } = G; const ctx = { neighbors: j => neighborsOf(G, j), strength: j => nationStrength(G, j), atWar: (a, b) => atWar(G, a, b), allied: (a, b) => allied(G, a, b) };
  const land = mine.filter(a => armyDomain(a) === 'land' && !a.path.length && S.prov.o[a.loc] === i && !G.btl.has(a.loc) && !(S.ops || []).some(o => o.army === a.id && !o.done));
  const total = land.reduce((s, a) => s + a.u.length, 0); if (total < 2) return 0;
  const want = allocate(deployWeights(G, i, ctx), total, Math.max(3, Math.min(16, Math.ceil(total / 3))));
  const have = new Map(); for (const a of land) have.set(a.loc, (have.get(a.loc) || 0) + a.u.length);
  const short = [...want].map(([p, m]) => [p, m - (have.get(p) || 0)]).filter(([, d]) => d > 0).sort((a, b) => b[1] - a[1]);
  let moves = 0;
  for (const [p, need] of short) {
    if (moves >= 3) break;
    // the most over-garrisoned province gives up formations, keeping what its own plan wants
    const donors = land.filter(a => a.loc !== p && (have.get(a.loc) || 0) > (want.get(a.loc) || 0)).sort((a, b) => ((have.get(b.loc) || 0) - (want.get(b.loc) || 0)) - ((have.get(a.loc) || 0) - (want.get(a.loc) || 0)));
    const a = donors[0]; if (!a) break;
    const spare = Math.min(need, (have.get(a.loc) || 0) - (want.get(a.loc) || 0), a.u.length); if (spare <= 0) continue;
    const go = spare >= a.u.length ? a : splitArmy(G, a, a.u.map((_, k) => k).slice(0, spare)); if (!go) continue;
    if (moveArmy(G, go, p, { quiet: true, noSea: true }).ok) { moves++; have.set(a.loc, (have.get(a.loc) || 0) - spare); have.set(p, (have.get(p) || 0) + spare); }
  }
  return moves;
}
