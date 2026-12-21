// A magazine travels with the ship through fleet splits, mergers and saves.
// Slots limit the salvo. Missiles themselves still come from the arsenal.
import {UNITS} from './data.js';
import {addLog,getB} from './state.js';
import {operates} from './territory.js';

const capacity=u=>u.t==='navy'?4:u.t==='sub'?2:0;
const serviceable=u=>capacity(u)>0&&u.hp>UNITS[u.t].hp*.35;
const remaining=u=>Math.max(0,capacity(u)-(u.fired||0));
export function fleetStatus(G,a,subsOnly=false,allowPort=false){
  const {W,S}=G;
  const ships=a.u.filter(u=>capacity(u)&&(!subsOnly||u.t==='sub'));
  const total=ships.reduce((n,u)=>n+capacity(u),0);
  const ready=ships.filter(serviceable);
  const cells=ready.reduce((n,u)=>n+remaining(u),0);
  const cool=Math.max(0,...ships.map(u=>Math.max(u.readyAt||0,u.reloadUntil||0)-S.t));
  const reason=!total?'No launch vessels':a.loc<W.P&&!allowPort?'Deploy to sea':
    (a.sup??1)<.5?'Low supply':a.path.length||a.prog||a.march||a.mis?'Under way':G.btl.has(a.loc)?'In combat':
    !ready.length?'Repairs needed':!cells?'Return to a secure home port':
    cool?'Resetting · '+cool+' h':null;
  return {cells,total,reason,ready};
}
export function offshore(G,o,p,kind,count=1,id=null){
  if(kind!=='cruise'&&kind!=='strategic')return [];
  const strategic=kind==='strategic';
  if(!G.hasT(o,strategic?'slbm':'cm1'))return [];
  const options=[];
  for(const a of G.S.armies){
    if(a.o!==o||a.loc<G.W.P||id!=null&&id!==a.id)continue;
    const state=fleetStatus(G,a,strategic);
    if(state.reason||state.cells<count)continue;
    const distance=G.W.dist(a.loc,p);
    options.push({id:a.id,from:a.loc,distance,cells:state.cells,
      platform:(state.ready.every(u=>u.t==='sub')?'Submarine':'Fleet')+' #'+a.id});
  }
  return options.sort((a,b)=>a.distance-b.distance);
}
export function spendCells(G,id,count,subsOnly=false,allowPort=false){
  const a=G.S.armies.find(x=>x.id===id);
  if(!a)return false;
  const state=fleetStatus(G,a,subsOnly,allowPort);
  if(state.reason||state.cells<count)return false;
  for(const u of state.ready){
    const used=Math.min(remaining(u),count);
    if(!used)continue;
    u.fired=(u.fired||0)+used;
    u.readyAt=G.S.t+6;
    count-=used;
  }
  return true;
}
export function serviceFleets(G){
  const {S,W}=G;
  for(const a of S.armies){
    const p=a.loc;
    for(const u of a.u){
      if(!u.fired)continue;
      const port=p<W.P&&S.prov.o[p]===a.o&&!a.path.length&&!a.prog&&!S.fronts[p]&&
        !G.btl.has(p)&&operates(S,p,'port')&&getB(S,p,'port');
      if(!port||!openPort(G,a.o,p)){
        delete u.service;continue;
      }
      if(u.service?.p!==p)u.service={p,work:0};
      u.service.work+=port;
      if(u.service.work<12)continue;
      delete u.service;delete u.fired;delete u.readyAt;
      if(a.o===S.player)addLog(S,'build','Fleet #'+a.id+' · '+UNITS[u.t].name+' reloaded at '+W.provinces[p].n,{p});
    }
  }
}

export function openPort(G,o,p){
  const {S,W}=G;
  if(p>=W.P||S.prov.o[p]!==o||S.fronts[p]||G.btl.has(p)||!operates(S,p,'port')||!getB(S,p,'port'))return false;
  return !W.edges[p].some(e=>e.to>=W.P&&S.armies.some(a=>a.loc===e.to&&G.atWar(o,a.o)&&a.u.some(u=>UNITS[u.t].cls==='naval')));
}
export function escortCount(a){
  return a.u.filter(u=>u.t==='navy'&&serviceable(u)).length;
}
export function carrierReady(S,u){
  return u.t==='carrier'&&u.hp>UNITS.carrier.hp*.25&&!(u.deckUntil>S.t);
}
export function resupply(G,a){
  if(!a||a.o!==G.S.player||!G.S.armies.includes(a)||a.path.length||a.prog||!openPort(G,a.o,a.loc))return false;
  const deficit=1-(a.sup??1);
  if(deficit<=0||!a.u.length||!a.u.every(u=>UNITS[u.t].cls==='naval'))return false;
  const oil=Math.ceil(deficit*a.u.length);
  const n=G.S.nations[a.o];
  if(n.oil<oil)return false;
  n.oil-=oil;
  a.sup=1;
  addLog(G.S,'build','Fleet #'+a.id+' resupplied · '+oil+' oil',{p:a.loc});
  return true;
}
