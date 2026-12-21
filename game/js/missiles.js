import {airGuard,batteries} from './posture.js';
// Conventional missiles (no DOM; runs in Node). DESIGN.md "Missiles".
// Nations build a stockpile of cruise, ballistic and hypersonic missiles and fire them at enemy provinces
// within range of their territory: at the forces there, or at its infrastructure (air bases, ports,
// industry, forts...). Every missile can be shot down. Interception depends on the defender's coverage
// over that province: Air Defense units within 300 km and its national Missile Defense level.
//  - cruise:     cheap, slow (arrives in 2 h), easy for air defense to stop
//  - ballistic:  fast (1 h), mostly beyond air defense; needs missile defense to stop
//  - hypersonic: arrives at once and almost unstoppable; expensive
import { addLog, getB, setB } from './state.js';
import {operates} from './territory.js';
import {recordStrike,defense,expend,platforms} from './strategic.js';
import {fleetStatus,spendCells} from './fleetDuty.js';
import { BUILDINGS } from './data.js';

export const MISSILES = {
  cruise:     { name: 'Cruise missile',     tech: 'cm1',  cost: { money: 0.12, steel: 1 }, range: 2000, hrs: 2, dmg: 18, infra: 0.35, vsAD: 0.07, vsMD: 0.05, cap: 0.85, desc: 'Cheap and accurate, but slow and low: air defense stops many' },
  ballistic:  { name: 'Ballistic missile',  tech: 'srbm1', cost: { money: 0.35, steel: 2 }, range: 2500, hrs: 1, dmg: 28, infra: 0.5, vsAD: 0.015, vsMD: 0.12, cap: 0.7, desc: 'Falls too fast for most air defense; missile defense can stop it. Global range with Ballistic Missiles' },
  hypersonic: { name: 'Hypersonic missile', tech: 'hyp1', cost: { money: 1.1, steel: 3 }, range: 3500, hrs: 0, dmg: 40, infra: 0.65, vsAD: 0, vsMD: 0.05, cap: 0.3, desc: 'Manoeuvres at Mach 5+: arrives at once, nearly impossible to intercept' },
};
export const MSL_ORDER = Object.keys(MISSILES);
const TARGET_BLD = ['airbase', 'port', 'silo', 'industry', 'fort', 'infra', 'lab', 'hospital'];
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const pn = (G, p) => G.W.provinces[p].n;
let emitFn = null; export function setMissileEmitter(f) { emitFn = f; }

export const stock = n => (n.msl ||= { cruise: 0, ballistic: 0, hypersonic: 0 });
export function mslRange(G, o, k) { return k === 'ballistic' && G.hasT(o, 'icbm') ? 20000 : MISSILES[k].range; }

// Air-defense units of the province's owner and its allies within 300 km
export function adNear(G, owner, p) {
  const { S, W } = G; let n = 0;
  for(const a of S.armies){
    if(a.o!==owner&&!G.allied(a.o,owner))continue;
    const g=airGuard(G,a);
    if(g?.strength&&(g.p===p||W.dist(g.p,p)<=300))n+=g.strength;
  }
  // Carrier groups assigned to cover trade their offensive sorties for
  // coastal protection. Only stationary, operational decks contribute.
  for(const e of W.edges[p]||[])if(e.to>=W.P){
    if(S.armies.some(a=>a.screen&&a.loc===e.to&&!a.path.length&&(a.o===owner||G.allied(a.o,owner))&&
      a.u.some(u=>u.t==='carrier'&&u.hp>65&&!(u.deckUntil>S.t)))){n+=2;break;}
  }
  return n;
}
// chance that one missile of kind k aimed at province p is shot down
export function interceptChance(G, k, p, ad=adNear(G,G.S.prov.o[p],p), md=defense(G,p).active) {
  const owner = G.S.prov.o[p]; const M = MISSILES[k];
  const laser = G.hasT(owner, 'laser1') ? { cruise: 0.25, ballistic: 0.08, hypersonic: 0.05 }[k] : 0; // directed-energy defense
  return Math.min(M.cap + (laser ? 0.1 : 0), Math.min(12,ad) * M.vsAD + md * M.vsMD + laser);
}
// coverage for the map: interception chance against cruise and ballistic missiles
export function coverage(G, p) { return { cruise: interceptChance(G, 'cruise', p), ballistic: interceptChance(G, 'ballistic', p), hyper: interceptChance(G, 'hypersonic', p) }; }

// Global ballistic launches require an operating platform.
export function launchSite(G, o, p, kind, n=1, fleet=null) {
  const { S, W } = G;
  let best = null, bd = Infinity,platform;
  for (let q = 0; fleet==null && q < W.P; q++) if (S.prov.o[q] === o) {
    const site=platforms(G,q);
    const global=kind==='ballistic'&&G.hasT(o,'icbm');
    const label=site.fixed?'Missile silo':site.mobile?'Mobile launcher':global?null:
      getB(S,q,'airbase')&&operates(S,q,'airbase')?'Air base':
      getB(S,q,'munitions')&&operates(S,q,'munitions')?'Launch depot':null;
    if(!label)continue;
    const d = W.dist(q, p);
    if (d < bd) { bd = d; best = q; platform=label; }
  }
  // Mobile and fleet salvos draw from conventional stores only.
  let source;
  if(kind==='cruise'||kind==='ballistic'&&!G.hasT(o,'icbm')){
    for(const b of batteries(G,o)){
      if(fleet!=null&&(b.a.id!==fleet||!b.naval||b.p<W.P))continue;
      if(b.naval&&fleetStatus(G,b.a,false,true).cells<n)continue;
      if(b.reason||b.naval&&kind!=='cruise')continue;
      const d=W.dist(b.p,p);
      if(d<bd||d===bd&&!source){best=b.p;bd=d;platform=b.label;source=b;}
    }
  }
  return [best,bd,platform,source];
}

export function buyProblem(G, o, k, n = 1) {
  const N = G.S.nations[o]; const M = MISSILES[k]; if (!M) return 'Unknown missile';
  if (!G.hasT(o, M.tech)) return `Needs ${M.tech === 'cm1' ? 'Cruise Missiles' : M.tech === 'srbm1' ? 'Tactical Ballistic Missiles' : 'Hypersonic Weapons'} research`;
  if (N.money < M.cost.money * n || N.steel < M.cost.steel * n) return `Needs $${(M.cost.money * n).toFixed(2)}B and ${M.cost.steel * n} steel`;
  return null;
}
export function buyMissiles(G, o, k, n = 1) {
  const why = buyProblem(G, o, k, n); if (why) return { ok: false, msg: why };
  const N = G.S.nations[o]; const M = MISSILES[k]; N.money -= M.cost.money * n; N.steel -= M.cost.steel * n; stock(N)[k] += n;
  return { ok: true, msg: `${n} ${M.name.toLowerCase()}${n > 1 ? 's' : ''} added to the arsenal` };
}
export function launchProblem(G, o, k, p, n = 1, fleet=null) {
  const { S } = G; const N = S.nations[o]; const to = S.prov.o[p];
  if (!MISSILES[k]||!Number.isInteger(n)||n<1||!Number.isInteger(p)||p<0||p>=G.W.P) return 'Invalid missile order';
  if (!G.hasT(o,MISSILES[k].tech)) return 'Research '+MISSILES[k].name+' technology first';
  if (!G.atWar(o, to) && !S.armies.some(x => x.loc === p && G.atWar(o, x.o))) return 'You can only fire on a nation you are at war with';
  if ((stock(N)[k] || 0) < n) return `Not enough ${MISSILES[k].name.toLowerCase()}s in the arsenal`;
  const [site, d] = launchSite(G, o, p,k,n,fleet);
  if(fleet!=null&&site==null)return 'Fleet unavailable or too few ready launch cells';
  if(site==null && !(k==='ballistic'&&G.hasT(o,'icbm')))return 'Build an air base, munitions plant or missile silo';
  if(site==null) return 'Build a missile silo or research mobile launchers and operate a munitions plant';
  if (d > mslRange(G, o, k)) return `Out of range: ${Math.round(d).toLocaleString()} km from your nearest launch site (${MISSILES[k].name.toLowerCase()}s reach ${mslRange(G, o, k).toLocaleString()} km)`;
  return null;
}
// mode: 'forces' (armies in the province) or 'infra' (buildings)
export function launchMissiles(G, o, k, p, n = 1, mode = 'forces', fleet=null) {
  const why = launchProblem(G, o, k, p, n,fleet); if (why) return { ok: false, msg: why };
  const { S } = G;
  const [site,km,platform,source] = launchSite(G,o,p,k,n,fleet);
  if(source?.naval&&!spendCells(G,source.a.id,n,false,true))return {ok:false,msg:'Fleet readiness changed'};
  if(source&&!source.naval)source.ready[0].reloadUntil=S.t+6+Math.ceil(n/3);
  stock(S.nations[o])[k]-=n;
  const m = { k,platform,armyId:source?.a.id,km:Math.round(km),t0:S.t, a: o, from: site, to: p, n, mode, t1: S.t + MISSILES[k].hrs };
  (S.cmsl ||= []).push(m); S.fx.push({ type: 'launch', from: site, to: p, at: Date.now(), conv: true, instant:!MISSILES[k].hrs, own:o===S.player });
  if (G.S.prov.o[p] === S.player && o !== S.player) addLog(S, 'war', `Incoming: ${n} ${MISSILES[k].name.toLowerCase()}${n > 1 ? 's' : ''} from ${nm(G, o)} aimed at ${pn(G, p)}.`, { p });
  if (!MISSILES[k].hrs) impact(G, m); // hypersonic: no warning
  return { ok: true, msg: `${n} ${MISSILES[k].name.toLowerCase()}${n > 1 ? 's' : ''} away at ${pn(G, p)}${MISSILES[k].hrs ? ` · impact in ${MISSILES[k].hrs} h` : ''}` };
}
export function tickMissiles(G) {
  const S = G.S; if (!S.cmsl?.length) return;
  const due = S.cmsl.filter(m => m.t1 <= S.t); S.cmsl = S.cmsl.filter(m => m.t1 > S.t && !m.done);
  for (const m of due) if (!m.done) impact(G, m);
}
function impact(G, m) {
  const { S } = G; m.done = true; const M = MISSILES[m.k]; const p = m.to; const ad=adNear(G,S.prov.o[p],p);
  const owner = S.prov.o[p]; const lines = [];
  const friendly=owner===m.a||G.allied(m.a,owner);
  if(!G.atWar(m.a,owner)&&(m.mode==='infra'||!S.armies.some(a=>a.loc===p&&G.atWar(a.o,m.a)))){
    const report=recordStrike(G,m,0,'Recalled · Target no longer hostile');
    if(report){report.recalled=true;report.shot=0;}
    emitFn?.(G,{type:'missile',a:m.a,p,hits:0,shot:0,k:m.k,report});
    return {hits:0,shot:0};
  }
  let hits=0;
  for(let i=0;i<m.n;i++){
    const md=defense(G,p).active;
    const chance=interceptChance(G,m.k,p,ad,md&&expend(G,p)?md:0);
    if(G.rnd()>=chance)hits++;
  }
  if (hits && m.mode === 'infra') {
    const lost = [];
    for (let i = 0; i < hits; i++) { if (G.rnd() >= M.infra) continue; const b = TARGET_BLD.find(t => getB(S, p, t) > 0 && !lost.includes(t)) ?? TARGET_BLD.find(t => getB(S, p, t) > 0); if (!b) break; setB(S, p, b, getB(S, p, b) - 1); lost.push(b); }
    lines.push(lost.length ? `destroyed ${lost.map(b => BUILDINGS[b].name).join(', ')}` : 'missed anything that mattered');
    S.prov.gdp[p] *= Math.max(0,1 - 0.01 * hits);
  } else if (hits) {
    const units = S.armies.filter(x => x.loc === p && G.atWar(m.a, x.o)).flatMap(x => x.u); let dealt = 0;
    if (units.length) for (let i = 0; i < hits; i++) { const u = units[Math.floor(G.rnd() * units.length)]; u.hp -= M.dmg; dealt += M.dmg; }
    else if(!friendly) S.prov.gdp[p] *= Math.max(0,1 - 0.005 * hits);
    lines.push(units.length ? `hit enemy forces for ${Math.round(dealt)} damage` : 'found no forces to hit');
    if (dealt) emitFn?.(G, { type: 'hits', hits: [{ loc: p, o: m.a, d: dealt }] });
    S.armies = S.armies.filter(x => (x.u = x.u.filter(u => u.hp > 0.5)).length);
  }
  const shot = m.n - hits;
  if (m.a === S.player || owner === S.player) addLog(S, 'war', `${m.n} ${M.name.toLowerCase()}${m.n > 1 ? 's' : ''} from ${nm(G, m.a)} on ${pn(G, p)}: ${hits} got through${shot ? `, ${shot} shot down` : ''}${hits ? '; ' + lines.join('; ') : ''}.`, { p, a: m.a, b: owner });
  const report=recordStrike(G,m,hits,hits?lines.join(' · '):'No damage');
  emitFn?.(G, { type: 'missile', a: m.a, p, hits, shot, k: m.k,report });
  return { hits, shot };
}

// AI: buy a few missiles at war, fire at the biggest enemy force in range or at enemy air bases
export function aiMissiles(G, i, enemies) {
  const { S, W } = G; const n = S.nations[i]; const st = stock(n);
  const kinds = MSL_ORDER.filter(k => G.hasT(i, MISSILES[k].tech));
  if (!kinds.length || !enemies.length) return;
  for (const k of kinds) if (st[k] < 6 && n.money > 20 && G.rnd() < 0.5) buyMissiles(G, i, k, k === 'hypersonic' ? 1 : 3);
  if (G.rnd() < 0.5) return;
  const foes = S.armies.filter(x => enemies.includes(x.o) && x.loc < W.P && x.u.length >= 3).sort((a, b) => b.u.length - a.u.length);
  for (const k of kinds) {
    if (st[k] < 2) continue;
    const t = foes.find(x => !launchProblem(G, i, k, x.loc, 2));
    if (t) { launchMissiles(G, i, k, t.loc, Math.min(st[k], 3), 'forces'); return; }
  }
}
