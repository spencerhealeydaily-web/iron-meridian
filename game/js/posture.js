// Scenario baselines, not a live deployment feed. A unit represents a group.
import {fleetStatus} from './fleetDuty.js';
import {getB} from './state.js';
import {permission} from './airbridge.js';
import {operates} from './territory.js';

const hosts={POL:['Pomeranian','Redzikowo'],ROU:['Olt','Deveselu']};
export function ashore(G,p){
  const {S,W}=G,pr=W.provinces[p],spec=hosts[pr?.c];
  if(!spec||spec[0]!==pr.n||S.scn?.fair)return null;
  const sponsor=W.cidx.USA,host=W.cidx[pr.c];
  const left=S.ashore?.[p]??24;
  const reason=S.prov.o[p]!==host?'Host displaced':
    !S.nations[sponsor]?.alive||!G.allied(sponsor,host)||G.atWar(sponsor,host)?'Alliance suspended':
    !G.hasT(sponsor,'md1')?'Needs missile defense':
    S.fronts[p]||G.btl.has(p)?'Contested':'';
  return {p,sponsor,host,name:spec[1],left,reason,active:!reason&&left>0};
}
export function shields(G,o){
  const rows=[];
  for(const code in hosts){
    if(o!==G.W.cidx.USA&&o!==G.W.cidx[code])continue;
    const p=G.W.coreProvs[G.W.cidx[code]]?.find(i=>G.W.provinces[i].n===hosts[code][0]);
    const site=ashore(G,p);
    if(site)rows.push(site);
  }
  return rows;
}
export function resupplyShields(G){
  if(!G.S.ashore)return;
  for(const s of shields(G,G.W.cidx.USA)){
    const n=G.S.nations[s.sponsor];
    if(s.reason||s.left>=24||n.steel<1||n.money<.05)continue;
    n.steel--;n.money-=.05;G.S.ashore[s.p]=s.left+1;
  }
}

// Cooldowns travel with the equipment through splits, merges and airlifts.
export function battery(G,a){
  const {S,W}=G,p=a.loc,o=a.o;
  const naval=a.u.some(u=>['navy','carrier','sub'].includes(u.t));
  const units=a.u.filter(u=>u.hp>0&&(naval?['navy','carrier','sub'].includes(u.t):u.t==='artillery'));
  if(!units.length)return null;
  const ready=units.filter(u=>!(u.reloadUntil>S.t));
  const reason=!G.hasT(o,'cm1')?'Research cruise missiles':
    !naval&&!G.hasT(o,'srbm1')?'Research tactical ballistics':
    a.path.length||a.march||a.mis?'In transit':
    G.btl.has(p)||S.fronts[p]?'In combat':
    (a.sup??1)<.5?'Low supply':
    p>=W.P?(naval?'':'Embarked'):
    !permission(G,o,p)?'No access':
    naval&&(!getB(S,p,'port')||!operates(S,p,'port'))?'Needs open sea or port':'';
  const magazine=naval&&fleetStatus(G,a,false,true);
  if(magazine?.reason)return {a,p,naval,units,ready:[],reason:reason||magazine.reason,label:'Fleet VLS'};
  const hours=ready.length?0:Math.min(...units.map(u=>u.reloadUntil))-S.t;
  return {a,p,naval,units,ready,reason:reason||(hours?'Reload · '+hours+'h':''),
    label:naval?(units.every(u=>u.t==='sub')?'Submarine group':'Fleet VLS'):'Mobile battery'};
}
export function batteries(G,o){
  return G.S.armies.filter(a=>a.o===o).map(a=>battery(G,a)).filter(Boolean);
}

// Defense units operate locally. Moving and under-supplied groups retain
// partial protection, but sea transports provide no land coverage.
export function airGuard(G,a){
  const units=a.u.filter(u=>u.t==='airdef'&&u.hp>0);
  if(!units.length)return null;
  const p=a.loc;
  const reason=p>=G.W.P?'Embarked':a.path.length||a.march?'Moving':
    G.S.fronts[p]?'Contested':(a.sup??1)<.5?'Low supply':'';
  return {p,a,units,label:'Air defense',reason,
    strength:units.length*(p>=G.W.P?0:reason ? .5 : 1)};
}
export function guards(G,o){
  return G.S.armies.filter(a=>a.o===o).map(a=>airGuard(G,a)).filter(Boolean);
}
