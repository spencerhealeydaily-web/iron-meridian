import {fileMission} from './serviceRecords.js';
import {ashore} from './posture.js';
// Campaign abstractions. Local infrastructure and readiness are derived from
// the current owner so losing a district takes it offline immediately.
import {offshore} from './fleetDuty.js';
import {getB} from './state.js';
import {operates} from './territory.js';

export function platforms(G,p) {
  const {S}=G,o=S.prov.o[p];
  const level=k=>operates(S,p,k)?getB(S,p,k):0;
  return {
    fixed:G.hasT(o,'icbm')?level('silo'):0,
    mobile:G.hasT(o,'mobile1')?level('munitions'):0
  };
}

export function defenseLevel(n) {
  return ['md1','md2','md3','md4'].filter(k=>n.techs.includes(k)).length;
}
export function magazine(n) {
  const level=defenseLevel(n),capacity=level*12;
  // Legacy campaigns start with a full magazine when first inspected.
  return {level,capacity,left:Math.min(capacity,n.interceptors??capacity)};
}
export function replenish(n,reserve=0) {
  const {capacity,left,level}=magazine(n);
  const count=Math.max(0,Math.min(capacity-left,level,Math.floor((n.money-reserve)/.05),Math.floor(n.steel)));
  if(count) {
    n.money-=.05*count;
    n.steel-=count;
    n.interceptors=left+count;
  }
  return count;
}
export function defense(G,p) {
  const {S}=G, owner=S.prov.o[p], n=S.nations[owner];
  const {level,left}=magazine(n);
  const degraded=!!S.fronts[p];
  const shield=ashore(G,p);
  return {level,left,degraded,active:shield?.active?Math.max(2,level):left?level*(degraded ? .5 : 1):0};
}
export function expend(G,p) {
  const shield=ashore(G,p);
  if(shield?.active){
    (G.S.ashore??={})[p]=shield.left-1;
    return true;
  }
  const n=G.S.nations[G.S.prov.o[p]], {left}=magazine(n);
  if(!left) return false;
  n.interceptors=left-1;
  return true;
}

// The marker and the release order resolve the same operational source.
export function delivery(G,o){
  const {S,W}=G;
  let mobile;
  for(let p=0;p<W.P;p++)if(S.prov.o[p]===o){
    const site=platforms(G,p);
    if(site.fixed)return {from:p,platform:'Missile silo'};
    if(site.mobile)mobile??={from:p,platform:'Mobile launcher'};
  }
  if(mobile)return mobile;
  const fleet=offshore(G,o,S.nations[o].cap,'strategic')[0];
  if(fleet)return fleet;
  const wing=S.armies.find(a=>a.o===o&&a.u.some(u=>u.t==='bomber'));
  return wing?{from:wing.loc,platform:'Bomber wing'}:null;
}

export function recordStrike(G,m,hits,effect){
  const {S}=G;
  if(m.a!==S.player&&S.prov.o[m.to]!==S.player)return;
  const count=m.w??m.n;
  const report={a:m.a,to:m.to,from:m.from,platform:m.platform,km:m.km,elapsed:S.t-(m.t0??S.t),t:S.t,kind:m.y||m.k,count,hits,shot:count-hits,effect};
  if(m.a===S.player)fileMission(S,{objective:'Strike · '+G.W.provinces[m.to].n,result:hits+' impacts · '+effect,
    losses:report.shot+' intercepted',cost:count+' '+(m.w?'warheads':'missiles'),confidence:'Confirmed',
    ready:'Review current platform readiness in Strategic command'});
  (S.strikes??=[]).unshift(report);
  S.strikes.length=Math.min(40,S.strikes.length);
  return report;
}
