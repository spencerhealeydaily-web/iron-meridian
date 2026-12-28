// Requests reserve actual campaign assets, not virtual units. The authoritative
// air/transport resolvers still own losses, movement, control and resources.
import {isAir,missionProblem,setMission,airRange} from './airwar.js';
import {runway,flightQuote,airlift,liftPool} from './airbridge.js';
import {openPort,escortCount} from './fleetDuty.js';
import {armyDomain,findPath,pathDays,moveArmy} from './sim.js';
import {reinforceAssault} from './assault.js';
import {controlOf} from './operationControl.js';
import {fileMission} from './serviceRecords.js';
import {addLog} from './state.js';

const active=(S,r)=>r.ended==null&&r.owner===S.player&&S.prov.o[r.dest]===r.opponent;
const ongoing=q=>!q.closed;
const allSupport=S=>(S.assaults||[]).flatMap(r=>(r.support||[]).map(q=>({r,q})));
export const supportReserved=(S,id,except)=>allSupport(S).some(({q})=>ongoing(q)&&q!==except&&(q.army===id||q.escort===id));
const assigned=(S,id)=>(S.assaults||[]).some(r=>r.ended==null&&r.ids.includes(id));
const getArmy=(S,id)=>S.armies.find(a=>a.id===id);
const problem=reason=>({reason});
const okay={ok:true};
const formatCost=q=>q.oil.toFixed(2)+' oil'+(q.money?' · $'+q.money.toFixed(3)+'B':'');
export const SUPPORT_NAMES={strike:'Air strike',superiority:'Air cover',airlift:'Airlift reinforcement',sea:'Escorted sea transport'};
function baseProblem(G,r,a,except){
  if(!active(G.S,r)||!G.atWar(r.owner,r.opponent))return 'Operation no longer authorized';
  if(!a||a.o!==r.owner||!a.u.length||a.path.length||a.march||a.mis||a.prog||assigned(G.S,a.id)||supportReserved(G.S,a.id,except))return 'Formation unavailable or already committed';
  if((a.sup??1)<.5)return 'Formation needs supply';
  return null;
}
function stagingRoute(G,r,a,stage){
  if(!['attack','blitz','occupy'].includes(r.kind)||controlOf(r).limits.reinforcement==='deny')return null;
  if(stage===r.dest||G.S.prov.o[stage]!==r.owner||G.S.fronts[stage])return null;
  const path=findPath(G,{...a,loc:stage,path:[],prog:0},r.dest,{noSea:true});
  return path?.length&&path.slice(0,-1).every(p=>p<G.W.P&&!G.atWar(r.owner,G.S.prov.o[p]))?path:null;
}
export function supportQuote(G,r,kind,army,stage=null,escort=null,except=null){
  const {S,W}=G,a=getArmy(S,army),why=baseProblem(G,r,a,except);
  if(why)return problem(why);
  if(kind==='strike'||kind==='superiority'){
    if(!isAir(a)||!runway(G,r.owner,a.loc))return problem('Needs a ready wing at a secure air base');
    if(a.u.some(u=>u.turnaround>S.t))return problem('Aircraft in turnaround');
    const reason=missionProblem(G,a,kind,r.dest);if(reason)return problem(reason);
    const hours=1+Math.ceil(W.dist(a.loc,r.dest)/800),oil=hours*a.u.length;
    if(S.nations[r.owner].oil<oil)return problem('Insufficient fuel');
    return {kind,army,stage:a.loc,oil,money:0,hours,capacity:a.u.length,range:airRange(a),ready:S.t+hours+3};
  }
  if(!stagingRoute(G,r,a,stage))return problem('No authorized land route onward from staging base');
  if(kind==='airlift'){
    const f=flightQuote(G,a,stage);if(f.reason)return problem(f.reason);
    return {kind,army,stage,oil:f.oil,money:f.money,hours:f.hours,capacity:f.aircraft,remaining:liftPool(S,r.owner).ready-f.aircraft};
  }
  if(kind==='sea'){
    if(armyDomain(a)!=='land'||!openPort(G,r.owner,a.loc)||!openPort(G,r.owner,stage))return problem('Both ports need to be secure and open');
    const path=findPath(G,a,stage);
    if(!path?.length||path.at(-1)!==stage||path.slice(0,-1).some(p=>p<W.P)||!path.some(p=>p>=W.P))return problem('No direct sea transport route');
    const ship=getArmy(S,escort);
    if(!ship||ship.o!==r.owner||!escortCount(ship)||ship.path.length||ship.mis||ship.prog||supportReserved(S,escort,except)||armyDomain(ship)!=='naval'||(ship.sup??1)<.5)return problem('Needs an available escort fleet');
    if(ship.loc!==a.loc&&ship.loc!==path[0])return problem('Escort must be berthed at departure or in its first sea zone');
    const oil=a.u.length*2;
    if(S.nations[r.owner].oil<oil)return problem('Insufficient transport fuel');
    return {kind,army,stage,escort,path,oil,money:0,hours:Math.ceil(pathDays(G,a,path)*24)+2,capacity:escortCount(ship)};
  }
  return problem('Unknown support request');
}
// All displayed candidates are friendly. Disabled candidates retain their
// actual rejection reason rather than generating fictitious forecasts.
export function supportChoices(G,r){
  const {S,W}=G,rows=[],own=S.armies.filter(a=>a.o===r.owner&&!a.path.length&&!a.mis&&!assigned(S,a.id)&&!supportReserved(S,a.id));
  for(const a of own.filter(isAir).sort((a,b)=>W.dist(a.loc,r.dest)-W.dist(b.loc,r.dest)).slice(0,10)){
    for(const kind of ['strike','superiority'])rows.push({kind,army:a.id,...supportQuote(G,r,kind,a.id)});
  }
  if(controlOf(r).limits.reinforcement==='deny')return rows;
  const near=S.prov.o.map((o,p)=>o===r.owner&&!S.fronts[p]?p:-1).filter(p=>p>=0).sort((a,b)=>W.dist(a,r.dest)-W.dist(b,r.dest));
  const fields=near.filter(p=>runway(G,r.owner,p)).slice(0,4),ports=near.filter(p=>openPort(G,r.owner,p)).slice(0,6);
  for(const a of own.filter(a=>armyDomain(a)==='land'&&runway(G,r.owner,a.loc)).slice(0,12)){
    for(const stage of fields.filter(p=>p!==a.loc).slice(0,2)){
      const q=supportQuote(G,r,'airlift',a.id,stage);rows.push({kind:'airlift',army:a.id,stage,...q});
    }
  }
  for(const ship of own.filter(a=>escortCount(a)).slice(0,8)){
    const troops=own.filter(a=>armyDomain(a)==='land'&&(a.loc===ship.loc||W.edges[a.loc]?.some(e=>e.to===ship.loc))&&openPort(G,r.owner,a.loc)).slice(0,3);
    for(const a of troops)for(const stage of ports.filter(p=>p!==a.loc).slice(0,3)){
      const q=supportQuote(G,r,'sea',a.id,stage,ship.id);rows.push({kind:'sea',army:a.id,stage,escort:ship.id,...q});
    }
  }
  return rows;
}
export function requestSupport(G,id,kind,army,stage=null,escort=null){
  const {S}=G,r=(S.assaults||[]).find(r=>r.id===id&&active(S,r));
  if(!r)return {ok:false,msg:'Operation closed'};
  const quote=supportQuote(G,r,kind,army,stage,escort);
  if(quote.reason)return {ok:false,msg:quote.reason};
  const a=getArmy(S,army),q={...quote,id:S.nextSupport=(S.nextSupport||0)+1,from:a.loc,
    requested:S.t,due:S.t+quote.hours,initial:a.u.length,oilSpent:0,moneySpent:0,status:'Requested'};
  if(kind==='airlift'){
    const result=airlift(G,a,stage);if(!result.ok)return result;
    q.status='Launched';q.oilSpent=quote.oil;q.moneySpent=quote.money;
  }else if(kind==='sea'){
    // Reserve the actual formations. Loading takes two hours; the campaign
    // movement resolver starts only after the escort arrives at the first leg.
    q.loadUntil=S.t+2;q.status='Loading';a.supportSea=q.id;getArmy(S,escort).supportSea=q.id;
  }else{q.launchAt=S.t+quote.hours;}
  (r.support??=[]).push(q);
  addLog(S,'ops','Operation #'+r.id+' · '+SUPPORT_NAMES[kind]+' '+q.status,{p:r.dest});
  return {ok:true,msg:SUPPORT_NAMES[kind]+' · '+q.status,request:q};
}
function close(G,r,q,status,detail){
  if(q.closed)return;
  const {S}=G,a=getArmy(S,q.army),airborne=S.airlifts?.some(f=>f.army.id===q.army);
  const launched=q.status==='Launched';
  q.status=status;q.detail=detail;q.closed=S.t||1;
  if(q.kind==='sea'){for(const unit of [a,getArmy(S,q.escort)])if(unit?.supportSea===q.id)delete unit.supportSea;}
  q.remaining=a?.u.length??(airborne?q.initial:0);
  if(['strike','superiority'].includes(q.kind)&&a&&a.mis?.supportId===q.id){
    a.mis=null;for(const u of a.u)u.turnaround=S.t+3;
  }
  fileMission(S,{objective:'Operation #'+r.id+' · '+SUPPORT_NAMES[q.kind]+' #'+q.id,
    result:status+' · '+detail,confidence:['Unconfirmed','Hit reported'].includes(status)?'Unconfirmed ground effect':'Own formation report',
    losses:q.initial+' committed · '+q.remaining+' accounted for',cost:formatCost({oil:q.oilSpent,money:q.moneySpent}),
    ready:launched&&a&&['strike','superiority'].includes(q.kind)?'Aircraft turnaround':'Check formation readiness',
    ...(launched&&a&&['strike','superiority'].includes(q.kind)?{until:S.t+3}:{})});
  addLog(S,'ops','Operation #'+r.id+' · '+SUPPORT_NAMES[q.kind]+' · '+status+': '+detail,{p:r.dest});
}
export function cancelSupport(G,id,requestId){
  const r=(G.S.assaults||[]).find(r=>r.id===id&&r.owner===G.S.player),q=r?.support?.find(q=>q.id===requestId);
  if(!q||q.closed||!['Requested','Loading'].includes(q.status))return {ok:false,msg:'Only requests not yet launched can be cancelled'};
  close(G,r,q,'Cancelled','Player cancelled before launch');return {ok:true,msg:'Support request cancelled'};
}
function landOrStage(G,r,q,a){
  const {S}=G;
  if(a.loc!==q.stage)return close(G,r,q,'Diverted','Formation recovered at a different location');
  if(S.prov.o[q.stage]!==r.owner||S.fronts[q.stage])return close(G,r,q,'Interrupted','Staging location no longer secure; review formation orders');
  if(!active(S,r)||!G.atWar(r.owner,r.opponent)||controlOf(r).limits.reinforcement==='deny')return close(G,r,q,'Delivered','Arrived at staging base; operation no longer authorizes onward orders');
  const result=reinforceAssault(G,r.id,a.id,true,q);
  close(G,r,q,'Delivered',result.ok?'Formation joined operation by normal march':'Formation at staging base · '+result.msg);
}
function divert(G,r,q,a,reason){
  const {S,W}=G;
  if(a.loc<W.P&&openPort(G,r.owner,a.loc)){
    if(q.status==='Launched'&&a.path.at(-1)===q.stage){a.path=[];a.prog=0;}
    return close(G,r,q,'Cancelled',reason+' · remains at departure port');
  }
  const candidates=[q.from,...S.prov.o.flatMap((o,p)=>o===r.owner&&p!==q.stage&&openPort(G,r.owner,p)?[p]:[])];
  const safe=[...new Set(candidates)].filter(p=>p!==q.stage&&openPort(G,r.owner,p)).sort((x,y)=>W.dist(a.loc,x)-W.dist(a.loc,y))
    .find(p=>findPath(G,a,p)?.every(j=>j>=W.P||openPort(G,r.owner,j)));
  if(safe!=null&&moveArmy(G,a,safe).ok){q.status='Diverting';q.divertTo=safe;q.detail=reason;return;}
  // Normal landfall logic chooses another safe coast if no secure port is
  // reachable; never alter the army's actual location.
  a.path=[];a.prog=0;q.status='Diverting';q.detail=reason+' · emergency landfall';
}
export function supportBeforeTick(G){
  const {S,W}=G;
  for(const {r,q} of allSupport(S)){
    if(!ongoing(q))continue;
    const a=getArmy(S,q.army);
    if(q.kind==='airlift')continue;
    if(!a){close(G,r,q,'Lost','Assigned formation no longer available');continue;}
    if(q.kind==='strike'||q.kind==='superiority'){
      if(q.status!=='Requested'||S.t<q.launchAt)continue;
      const v=supportQuote(G,r,q.kind,q.army,null,null,q);
      if(v.reason||a.loc!==q.from||v.oil>q.oil){close(G,r,q,'Cancelled',v.reason||'Launch base or authorized fuel quote changed');continue;}
      const res=setMission(G,a,q.kind,r.dest);
      if(!res.ok){close(G,r,q,'Cancelled',res.msg);continue;}
      S.nations[r.owner].oil-=v.oil;q.oilSpent=v.oil;q.status='Launched';a.mis.supportId=q.id;continue;
    }
    const fleet=getArmy(S,q.escort);
    if(q.status==='Diverting')continue;
    if(q.status==='Launched'&&a.path.length&&a.path.at(-1)!==q.stage){close(G,r,q,'Cancelled','Player changed the transport destination');continue;}
    if(S.t>q.due+24){divert(G,r,q,a,'Escort or landing delay exceeded arrival window');continue;}
    if(!active(S,r)||!G.atWar(r.owner,r.opponent)||!openPort(G,r.owner,q.stage)||!fleet||!escortCount(fleet)){
      divert(G,r,q,a,'Landing port, escort or authorization unavailable');continue;
    }
    if(q.status==='Loading'){
      if(a.loc!==q.from||a.path.length||!openPort(G,r.owner,q.from)){
        close(G,r,q,'Cancelled','Departure port or formation changed');continue;
      }
      if(S.t<q.loadUntil)continue;
      const first=q.path[0];
      if(fleet.loc!==first){
        if(!fleet.path.length&&!moveArmy(G,fleet,first).ok)close(G,r,q,'Cancelled','Escort cannot reach departure zone');
        continue;
      }
      const route=findPath(G,a,q.stage);
      if(S.nations[r.owner].oil<q.oil||JSON.stringify(route)!==JSON.stringify(q.path)||!moveArmy(G,a,q.stage).ok){close(G,r,q,'Cancelled','Transport route or funding unavailable');continue;}
      S.nations[r.owner].oil-=q.oil;q.oilSpent+=q.oil;q.status='Launched';
    }
    if(q.status==='Launched'&&a.path.length){
      const next=a.path[0],zone=next>=W.P?next:a.loc;
      if(zone>=W.P&&fleet.loc!==zone&&!fleet.path.length&&!moveArmy(G,fleet,zone).ok)divert(G,r,q,a,'Escort route blocked');
    }
  }
}
// The normal movement tick waits, not teleports, until an escort is in the
// sea leg to be entered. An escort can move ahead, and a blocked fleet can
// force an emergency diversion through the normal movement resolver.
export function holdForSupport(G,a){
  if(!a.supportSea)return false;
  const hit=allSupport(G.S).find(({q})=>ongoing(q)&&q.kind==='sea'&&q.status==='Launched'&&q.army===a.id);
  if(!hit||!a.path.length)return false;
  const next=a.path[0],zone=next>=G.W.P?next:a.loc;
  return zone>=G.W.P&&getArmy(G.S,hit.q.escort)?.loc!==zone;
}
export function accountSupportOil(G,a,amount){
  if(!a.supportSea)return;
  const item=allSupport(G.S).find(({q})=>ongoing(q)&&q.kind==='sea'&&(q.army===a.id||q.escort===a.id));
  if(item)item.q.oilSpent+=amount;
}
export function supportAfterTick(G){
  const {S,W}=G;
  for(const {r,q} of allSupport(S)){
    if(!ongoing(q))continue;
    const a=getArmy(S,q.army);
    if(q.kind==='airlift'){
      if(S.airlifts?.some(f=>f.army.id===q.army))continue;
      if(a)landOrStage(G,r,q,a);else close(G,r,q,'Lost','Transport formation unavailable');
    }else if(q.kind==='strike'||q.kind==='superiority'){
      if(q.status!=='Launched')continue;
      const outcome=a?.mis?.supportId===q.id?a.mis.supportOutcome:null;
      if(!a){close(G,r,q,'Intercepted','Wing lost during sortie');continue;}
      if(!outcome){close(G,r,q,'Cancelled','Sortie aborted or mission changed');continue;}
      close(G,r,q,outcome.status,outcome.detail);
    }else if(!a)close(G,r,q,'Lost','Transport formation unavailable');
    else if(q.status==='Diverting'&&a.loc<W.P&&!a.path.length)close(G,r,q,'Diverted',q.detail||'Safe landfall');
    else if(q.status==='Launched'&&a.loc===q.stage&&!a.path.length)landOrStage(G,r,q,a);
    else if(q.status==='Launched'&&!a.path.length)divert(G,r,q,a,'Transport movement interrupted');
  }
}
