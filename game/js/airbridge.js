import {fileMission} from './serviceRecords.js';
// A flight owns its formation until touchdown. This keeps it out of land
// combat, capture, merge and movement while preserving its ID across saves.
import {getB,addLog} from './state.js';
import {operates,sites} from './territory.js';
import {UNITS} from './data.js';

export function permission(G,o,p){
  const {S}=G,host=S.prov.o[p];
  return p<G.W.P && S.nations[host]?.alive && (host===o || (!G.atWar(o,host) &&
    (G.allied(o,host)||S.treaties.some(t=>t.type==='access'&&
      ((t.a===o&&t.b===host)||(t.a===host&&t.b===o))))));
}
export function runway(G,o,p){
  return permission(G,o,p) && !G.S.fronts?.[p] && !G.btl.has(p) &&
    operates(G.S,p,'airbase') ? getB(G.S,p,'airbase') : 0;
}
// Fortified garrisons provide local support but have no runway of their own.
export function supportBase(G,o,p){
  if(!permission(G,o,p)||G.S.fronts[p]||G.btl.has(p))return 0;
  return Math.max(runway(G,o,p),operates(G.S,p,'fort')?getB(G.S,p,'fort'):0);
}
export function fields(G,o){
  const list=[];
  for(let p=0;p<G.W.P;p++)if(getB(G.S,p,'airbase') && runway(G,o,p))list.push(p);
  return list;
}
export function available(G,a){
  return a && a.o===G.S.player && G.S.armies.includes(a) && a.u.length && a.u.every(u=>!['naval','air'].includes(UNITS[u.t].cls)) &&
    !a.path.length && !a.march && !a.mis && !G.S.ops?.some(x=>x.army===a.id&&!x.done) && runway(G,a.o,a.loc);
}
// Transports are a national pool. A runway limits simultaneous loads and
// holding or diverted flights retain their aircraft until they actually land.
export function liftPool(S,o){
  const total=Math.max(2,8-(S.nations[o].tier||3));
  const active=(S.airlifts||[]).filter(f=>f.army.o===o).reduce((sum,f)=>sum+(f.aircraft||1),0);
  const queue=(S.transportService||[]).filter(x=>x.owner===o&&x.until>S.t).sort((a,b)=>a.until-b.until);
  const service=queue.reduce((n,x)=>n+x.aircraft,0);
  return {total,active,service,ready:Math.max(0,total-active-service),queue};
}
export function flightQuote(G,a,to){
  const {S,W}=G;
  if(!available(G,a))return {reason:'Select a stationary land army at a secure air base.'};
  const level=Math.min(runway(G,a.o,a.loc),runway(G,a.o,to));
  if(!level||to===a.loc)return {reason:'Choose a different secure air base with landing rights.'};
  const load=a.u.reduce((sum,u)=>sum+(UNITS[u.t].cls==='hard'?3:1),0);
  const pool=liftPool(S,a.o);
  const aircraft=Math.min(level,pool.ready,Math.ceil(load/4));
  const km=Math.round(W.dist(a.loc,to)),waves=Math.ceil(load/(4*Math.max(1,aircraft)));
  const recovery=2+waves+Math.ceil(km/4000);
  const hours=Math.ceil(km/800)+waves*2;
  const oil=Math.ceil(load*(1+km/3000)),money=.005*load+.01*waves;
  const n=S.nations[a.o];
  const reason=(S.airlifts||[]).filter(f=>f.from===a.loc||f.to===a.loc).length>=runway(G,a.o,a.loc) ||
    (S.airlifts||[]).filter(f=>f.from===to||f.to===to).length>=runway(G,a.o,to)
    ?'Runway busy. Wait for the current flight or upgrade the base.'
    :!aircraft?'All transports committed.'+(pool.queue.length?' Next service completes in '+(pool.queue[0].until-S.t)+' h.':'')
    :n.oil<oil||n.money<money?'Insufficient oil or funds.':null;
  return {km,waves,hours,oil,money,aircraft,recovery,reason};
}
export function airlift(G,a,to){
  const q=flightQuote(G,a,to);
  if(q.reason)return {ok:false,msg:q.reason};
  const {S}=G,n=S.nations[a.o];
  n.oil-=q.oil;n.money-=q.money;
  S.armies.splice(S.armies.indexOf(a),1);
  (S.airlifts??=[]).push({army:a,from:a.loc,to,t0:S.t,t1:S.t+q.hours,aircraft:q.aircraft,recovery:q.recovery,oil:q.oil,money:q.money});
  const msg='Army #'+a.id+' airborne to '+G.W.provinces[to].n+' · '+q.hours+' game hours';
  addLog(S,'move',msg,{a:a.o,p:to});
  return {ok:true,msg};
}
export function landFlights(G,notify){
  const {S,W}=G;
  if(S.transportService?.length)S.transportService=S.transportService.filter(x=>x.until>S.t);
  if(!S.airlifts?.length)return;
  S.airlifts=S.airlifts.filter(f=>{
    if(f.t1>S.t)return true;
    const a=f.army,o=a.o;
    if(!S.nations[o].alive)return false;
    let p=f.to;
    if(!runway(G,o,p)){
      // Divert only to a permitted runway. If all are lost, evacuate
      // to secure home territory or wait for a safe landing.
      if(runway(G,o,f.from))p=f.from;
      else p=fields(G,o).sort((x,y)=>W.dist(x,f.to)-W.dist(y,f.to))[0]
        ??S.prov.o.findIndex((owner,i)=>owner===o&&!S.fronts[i]&&!G.btl.has(i));
      if(p<0){f.holding=true;return true;}
    }
    const site=Math.max(0,sites(G,p).findIndex(s=>s.kind==='airbase'));
    Object.assign(a,{loc:p,site,prog:0,priority:null,march:null,path:[]});
    S.armies.push(a);
    (S.transportService??=[]).push({owner:o,p,aircraft:f.aircraft||1,until:S.t+(f.recovery||4)+(p===f.to?0:3)});
    const msg='Army #'+a.id+(p===f.to?' landed at ':' diverted to ')+W.provinces[p].n+
      (p===f.to?'':' · destination unavailable');
    if(o===S.player)fileMission(S,{objective:'Airlift #'+a.id+' to '+W.provinces[f.to].n,result:msg,
      losses:'Formation accounted for',cost:f.money==null?'Cost unrecorded':'$'+f.money.toFixed(3)+'B · '+f.oil+' oil',
      confidence:'Confirmed',ready:'Aircraft service',until:S.t+(f.recovery||4)+(p===f.to?0:3)});
    addLog(S,'move',msg,{a:o,p});
    notify({type:'landing',o,p,msg});
    return false;
  });
}
