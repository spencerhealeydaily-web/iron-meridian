import {supportReserved} from './operationSupport.js';
import {LEVELS,ensureControl,controlEvent,strength} from './operationControl.js';
import {burstProblem,burstCost} from './blitz.js';
// Forecasts contain observations and friendly readiness only. No live entity
// references cross the save boundary. The normal movement and combat ticks
// own fuel, ammunition, fatigue, occupation and changes of sovereignty.
import {addLog} from './state.js';
import {commanderCandidates,appointCommander,commandOutcome} from './command.js';
import {fileMission} from './serviceRecords.js';
import {briefing,comparison,describe} from './recon.js';
import {captureGoal,captureSummary,sites,holdHours} from './territory.js';
import {findPath,canPass,moveArmy,armyDomain} from './sim.js';
import {optionsFor} from './fieldOrders.js';
import {isContainment,containmentObjective,updateContainment} from './containment.js';
import {RAID_HOURS} from './raid.js';

export function orderSummary(G,p,order,commanderId){
  const {S}=G,items=order.plan.reachable;
  const hours=items.map(i=>Math.ceil(i.days*24));
  const supply=Math.round(100*Math.min(...items.map(i=>i.a.sup??1)));
  const low=items.some(i=>i.a.supKm===null&&(i.a.sup??1)<1);
  const risk=low?'Disconnected':supply<50?'Low supply':S.nations[S.player].ammo<=0?'No munitions':
    items.some(i=>i.transport)?'Sea crossing':'Supplied';
  // Compare like-for-like observed game units, never hidden armies or a
  // numeric strength value inferred from a partial report.
  const report=S.recon?.find(x=>x.p===p);
  const conflict=report?comparison(S,report):'';
  const age=report?S.t-report.at:Infinity;
  const current=report&&!report.withdrawn&&!report.limited&&age>=0&&age<12&&report.count!=null;
  const size=items.reduce((n,i)=>n+i.a.u.length,0);
  const ratio=current?report.count/size:null;
  const exposure=ratio==null||!report.count?'Unknown':ratio>=1||risk!=='Supplied'?'High':ratio>=.5?'Elevated':'Lower';
  const population=S.prov.pop[p];
  const civilian=population>=1e6?'High':population>=150000?'Elevated':'Lower';
  const earliest=Math.min(...hours),latest=Math.max(...hours);
  const hold=holdHours(S.fronts[p]||{cityRules:S.scn?.classicCapture?0:1,capital:S.nations[S.prov.o[p]]?.cap===p});
  const commanders=commanderCandidates(items.map(i=>i.a),order.id);
  const commander=commanders.find(c=>c.army===commanderId)||commanders[0];
  return {earliest,latest,supply,risk,exposure,civilian,conflict,commander,commanders,
    prior:conflict?describe(S,report.history[0]):'',
    observed:report?.at??null,
    duration:(order.id==='raid'?'Plan for '+earliest+' h to first arrival, up to '+RAID_HOURS+' h of contact and a return march. ':isContainment(order.id)?'Plan for '+earliest+' h to first arrival, then hold and review corridor status. ':'Plan for '+earliest+' h to first arrival and '+hold+' h of control, plus time to secure the city. ')+
      (current&&report.count?'Contact likely.':'Insufficient observations for a loss estimate.'),
    observation:briefing(G,p)||'No dated observation. Defender strength unknown.',
    objective:['attack','blitz'].includes(order.id)?captureGoal(S,p):isContainment(order.id)?containmentObjective(order.id,order.corridor):order.detail,
    ...(order.corridor?{corridor:order.corridor}:{})};
}
export const activeAssaults=S=>(S.assaults||[]).filter(r=>r.ended==null);
const assigned=(S,r)=>S.armies.filter(a=>a.o===r.owner&&r.ids.includes(a.id));
const label=(G,r)=>(r.kind==='blitz'?'Blitz #':r.kind==='encircle'?'Encirclement #':r.kind==='siege'?'Siege #':r.kind==='raid'?'Raid #':r.kind==='occupy'?'Occupation #':'Assault #')+r.id+' · '+G.W.provinces[r.dest].n;
const fail=msg=>({ok:false,msg});
// Phase presentation reflects the existing authoritative movement and control
// simulation; it must never create another capture timer or ownership event.
function changePhase(G,r,phase,detail){
  r.phaseDetail=detail;
  if(r.phase===phase)return;
  r.events.push({at:G.S.t,phase,detail});r.events=r.events.slice(-24);r.phase=phase;
  addLog(G.S,'ops',label(G,r)+' · '+phase+' · '+detail,{p:r.dest});
}
function assaultPhase(G,r,here,f){
  if(!here.length)return ['Approach','March to the single provincial gate'];
  const gate=f?.sites.find(s=>s.kind==='transport');
  const gi=f?.sites.indexOf(gate);
  if(!gate||gate.owner!==r.owner||gate.contested){
    const delayed=f?.delayed?.includes(gi)||here.some(a=>a.disruptedUntil>G.S.t);
    return ['Outskirts',delayed?'Defensive works delay entry':gate?.contested?'Gate contested':'Secure the gate before advancing'];
  }
  if(f.timer>0&&f.controller===r.owner)return ['Occupation','Hold required areas · '+f.timer+'/'+holdHours(f)+' h'];
  return ['Urban combat','Secure required areas and keep the gate open; contested control resets occupation'];
}


export function startAssault(G,units,p,owner,expected){
  const {S,W}=G,o=S.player;
  if(!expected?.routes||!units.length||new Set(units).size!==units.length||S.prov.o[p]!==owner||!G.atWar(o,owner))return fail('Control or war status changed. Review the target.');
  if(units.some(a=>!S.armies.includes(a)||a.o!==o||a.loc===p||!a.u.length||supportReserved(S,a.id)))return fail('Formation unavailable. Select again.');
  if(activeAssaults(S).some(r=>units.some(a=>r.ids.includes(a.id))))return fail('A formation already has an assault. Withdraw it or choose another.');
  const kind=['blitz','encircle','siege','raid','occupy'].includes(expected.kind)?expected.kind:'attack';
  const order=optionsFor(G,units,p,S.fronts[p]?.sites||sites(G,p)).find(x=>x.id===kind);
  if(!order?.plan||order.reason||order.plan.wars.length||order.plan.reachable.length!==units.length)
    return fail(order?.reason||'No approved route. Review access and crossings.');
  const routes=order.plan.reachable.map(({a,path})=>({id:a.id,from:a.loc,path}));
  if(JSON.stringify(routes)!==JSON.stringify(expected.routes))return fail('Route changed. Review the new plan.');
  if(isContainment(kind)&&JSON.stringify(expected.corridor)!==JSON.stringify(order.corridor))return fail('Supply corridor changed. Review the new plan.');
  if(routes.some(r=>r.path.slice(0,-1).some(j=>j<W.P&&G.atWar(o,S.prov.o[j]))))
    return fail('An enemy province blocks the route. Secure its gate first.');
  const forecast=orderSummary(G,p,order,expected.commanderId);
  if(expected.commanderId!=null&&forecast.commander?.army!==expected.commanderId)return fail('Appointed commander unavailable. Review the operation.');
  // All formations must validate before any existing order is replaced.
  const prior=units.map(a=>({...a}));
  for(const a of units){
    const result=moveArmy(G,a,p,{noSea:true,seaFallback:true});
    if(!result.ok){
      units.forEach((u,i)=>Object.assign(u,prior[i]));
      return result;
    }
  }
  const appointment=appointCommander(G,units,kind,expected.commanderId);
  const record={kind,id:S.nextAssault=(S.nextAssault||0)+1,owner:o,dest:p,opponent:owner,
    ids:units.map(a=>a.id),routes,commander:appointment.title,commanderId:appointment.army,appointment,
    authorized:S.t,phase:'Approach',forecast,eta:S.t+forecast.latest,oil:0,
    events:[],initial:units.reduce((sum,a)=>sum+a.u.length,0)};
  ensureControl(record,units);
  if(kind==='blitz')for(const a of units)a.burst=record.id;
  if(isContainment(kind)){
    record.containment={isolated:0,pressure:0,strain:0,corridor:order.corridor};
    // Assign the gate before arrival, so troops cannot automatically advance
    // into the city even on the very first tick after crossing.
    for(const a of units)a.priority={p,i:order.site,containment:record.id};
  }
  if(kind==='raid'){
    record.raid={contact:0,returning:false};
    for(const a of units){a.raid=record.id;a.priority={p,i:order.site,raid:record.id};}
  }
  if(kind==='occupy')for(const a of units)a.priority={p,i:order.site,occupy:record.id};
  (S.assaults??=[]).unshift(record);
  S.assaults=S.assaults.filter((r,i)=>r.ended==null||r.support?.some(q=>!q.closed)||i<24);
  addLog(S,'ops',label(G,record)+' authorized · '+record.commander,{p});
  return {ok:true,msg:label(G,record)+' · '+record.commander+' leading',record};
}

// Record authority and actual local orders on the same bounded operation
// chronology already serialized with the campaign. Watching is not an order.
function controlHistory(S,r,phase,detail){
  r.events??=[];
  r.events.push({at:S.t,phase,detail});
  r.events=r.events.slice(-24);
}
export function recordLocalOrder(G,id,armyId,site){
  const r=operation(G.S,id);
  if(!r||!r.ids.includes(armyId))return;
  controlHistory(G.S,r,'Manual order','#'+armyId+' → '+site);
}
function outcomeContext(S,r){
  let start=null,hours=0;
  const history=r.events||[];
  for(const e of history){
    if(e.phase!=='Authority')continue;
    if(e.detail==='Tactical'){start??=e.at;}
    else if(start!=null){hours+=e.at-start;start=null;}
  }
  if(start!=null)hours+=S.t-start;
  const manual=history.filter(e=>e.phase==='Manual order');
  const intervention=hours||manual.length?' · Observed tactical control: '+hours+' h; '+manual.length+' recorded local order(s). Automatic new assignments paused during tactical control.' :
    ' · No tactical intervention recorded.';
  const d=S.damage?.[r.dest];
  return intervention+(d?' Damage '+d.severity+'%; displaced '+d.displaced+'; evacuated '+d.away+'; patients '+d.patients+'. Recovery continues under the province holder.':' No recorded district damage at conclusion.');
}
function finish(G,r,result){
  if(r.ended!=null)return;
  const {S}=G,group=assigned(S,r);
  for(const a of group){if(a.burst===r.id)delete a.burst;if(a.raid===r.id)delete a.raid;if(a.priority?.containment===r.id||a.priority?.raid===r.id||a.priority?.occupy===r.id)a.priority=null;}
  r.ended=S.t;r.result=result;
  if(r.control)delete r.control.alert;
  if(r.commanderId!=null)commandOutcome(G,group.find(a=>a.id===r.commanderId),result);
  const count=group.reduce((n,a)=>n+a.u.length,0);
  fileMission(S,{objective:label(G,r),result:result+' · '+(S.t-r.authorized)+' h · '+r.commander+outcomeContext(S,r),
    confidence:'Command report',losses:r.initial+' units assigned · '+count+' still in original formations',
    cost:r.oil.toFixed(2)+' oil on approach',ready:group.length?'Check formation readiness before redeploying':'No formations available'});
  addLog(S,'ops',label(G,r)+' · '+result,{p:r.dest});
}

function stop(G,r,reason){
  for(const a of assigned(G.S,r)){
    if(a.path.at(-1)===r.dest){a.path=[];a.prog=0;}
    if(a.priority?.containment===r.id)a.priority=null;
  }
  finish(G,r,reason);
}

// Return using the existing movement resolver; never teleport or declare a new
// war. If a return road is lost, remain non-capturing and retry on later ticks.
function raidReturn(G,r,reason){
  const {S,W}=G;
  r.raid.returning=true;r.raid.reason??=reason;r.phase='Returning';
  const group=assigned(S,r), safe=p=>p<W.P&&(S.prov.o[p]===r.owner||G.allied(r.owner,S.prov.o[p]))&&!S.fronts[p];
  let waiting=0,returning=0;
  for(const a of group){
    if(a.raid!==r.id)continue;
    if(safe(a.loc)&&!a.path.length){delete a.raid;if(a.priority?.raid===r.id)a.priority=null;continue;}
    if(safe(a.loc)&&a.path.at(-1)===r.dest){moveArmy(G,a,a.loc,{noSea:true});delete a.raid;continue;}
    if(a.path.length&&a.path.every(safe)){returning++;continue;}
    const home=r.routes.find(x=>x.id===a.id)?.from;
    const candidates=[home,...W.edges[a.loc].map(e=>e.to)].filter(p=>p!=null&&safe(p));
    const dest=candidates.find(p=>findPath(G,a,p,{noSea:true})?.every(safe));
    if(dest!=null&&moveArmy(G,a,dest,{noSea:true}).ok){returning++;continue;}
    a.path=[];a.prog=0;waiting++;
    if(a.loc===r.dest)a.priority={p:r.dest,i:(S.fronts[r.dest]?.sites||sites(G,r.dest)).findIndex(s=>s.kind==='transport'),raid:r.id};
  }
  if(!group.some(a=>a.raid===r.id)){finish(G,r,r.raid.reason+' · surviving formations returned');return;}
  r.progress=waiting?'Return route blocked · '+waiting+' formation(s) waiting · no capture permitted':returning+' formation(s) returning';
}
function updateRaid(G,r){
  const {S}=G,group=assigned(S,r).filter(a=>a.raid===r.id);
  if(!group.length){finish(G,r,'No raid formations remaining');return;}
  if(r.raid.returning){raidReturn(G,r,r.raid.reason);return;}
  if(S.prov.o[r.dest]!==r.opponent||!G.atWar(r.owner,r.opponent))return raidReturn(G,r,'Target control or diplomacy changed');
  if(group.some(a=>a.priority?.raid!==r.id||a.loc!==r.dest&&a.path.at(-1)!==r.dest))return raidReturn(G,r,'Patrol interrupted');
  const here=group.filter(a=>a.loc===r.dest&&!a.path.length);
  if(!here.length){r.phase='Approach';return;}
  if(r.raid.checked!==S.t){r.raid.checked=S.t;r.raid.contact++;}
  r.phase='Limited contact';r.progress=r.raid.contact+' / '+RAID_HOURS+' h · no capture permitted';
  if(here.some(a=>(a.sup??1)<.5))return raidReturn(G,r,'Supply shortfall');
  if(r.raid.contact>=RAID_HOURS)return raidReturn(G,r,'Limited patrol complete');
}

// Revalidate at the start of the hour, before spending fuel or entering a
// province. A new owner never inherits authorization to be attacked.
export function checkAssaults(G){
  const {S,W}=G;
  if(!S.assaults)return;
  for(const r of activeAssaults(S)){
    if(r.kind==='raid'){if(r.raid.returning||S.prov.o[r.dest]!==r.opponent||!G.atWar(r.owner,r.opponent))raidReturn(G,r,'Target control or diplomacy changed');else reviewControl(G,r,assigned(S,r));continue;}
    if(S.prov.o[r.dest]!==r.opponent||!G.atWar(r.owner,r.opponent)){
      stop(G,r,S.prov.o[r.dest]===r.owner?'Province secured':'Stood down · diplomacy or control changed');
      continue;
    }
    const group=assigned(S,r);
    reviewControl(G,r,group);
    if(r.ended!=null)continue;
    const rushing=group.filter(a=>a.burst===r.id&&a.path.at(-1)===r.dest);
    if(rushing.length){
      const reason=rushing.map(a=>burstProblem(G,a,a.path)).find(Boolean)||
        (rushing.reduce((n,a)=>n+burstCost(a),0)>S.nations[r.owner].oil?'Insufficient fuel':null);
      if(reason){
        for(const a of rushing)delete a.burst;
        r.slowed=reason;
        addLog(S,'ops',label(G,r)+' · Returning to normal pace. '+reason,{p:r.dest});
      }
    }
    if(group.some(a=>a.path.at(-1)===r.dest&&a.path.some(p=>p<W.P&&(!canPass(G,r.owner,S.prov.o[p])||
       p!==r.dest&&G.atWar(r.owner,S.prov.o[p])))))stop(G,r,'Halted · transit no longer safe');
  }
}
export function updateAssaults(G){
  const {S}=G;
  if(!S.assaults)return;
  for(const r of activeAssaults(S)){
    if(r.kind==='raid'){updateRaid(G,r);continue;}
    if(S.prov.o[r.dest]===r.owner){finish(G,r,'Province secured');continue;}
    if(S.prov.o[r.dest]!==r.opponent||!G.atWar(r.owner,r.opponent)){stop(G,r,'Stood down · diplomacy or control changed');continue;}
    const group=assigned(S,r);
    if(!group.length){finish(G,r,'No formations remaining');continue;}
    reviewControl(G,r,group);
    if(r.ended!=null)continue;
    for(const a of group)if(a.burst===r.id&&a.path.at(-1)!==r.dest)delete a.burst;
    const here=group.filter(a=>a.loc===r.dest&&!a.path.length);
    if(r.kind==='occupy'&&!group.some(a=>a.priority?.occupy===r.id)){finish(G,r,'Stopped · orders changed');continue;}
    if(isContainment(r.kind)){
      const delegated=group.filter(a=>a.priority?.containment===r.id);
      if(!delegated.length){finish(G,r,'Stopped · orders changed');continue;}
      if(!delegated.some(a=>a.loc===r.dest||a.path.at(-1)===r.dest)){finish(G,r,'Stopped · route lost');continue;}
      const {phase,progress}=updateContainment(G,r,delegated);
      if(phase!==r.phase){
        r.events.push({at:S.t,phase});r.events=r.events.slice(-24);r.phase=phase;
        addLog(S,'ops',label(G,r)+' · '+phase,{p:r.dest});
      }
      r.progress=progress;continue;
    }
    if(!here.length&&!group.some(a=>a.path.at(-1)===r.dest)&&r.control?.alert?.reason==='contact'){changePhase(G,r,'Interrupted','Contact lost; review required');continue;}
    if(!here.length&&!group.some(a=>a.path.at(-1)===r.dest)){finish(G,r,'Stopped · route lost or orders changed');continue;}
    const f=S.fronts[r.dest];
    const [phase,detail]=assaultPhase(G,r,here,f);
    changePhase(G,r,phase,detail);
    r.progress=here.length&&f?captureSummary(f):null;
  }
}
export function withdrawAssault(G,id,reason='Withdrawal ordered'){
  const {S,W}=G,r=activeAssaults(S).find(x=>x.id===id);
  if(!r||r.owner!==S.player)return fail('Operation already closed.');
  if(r.kind==='raid'){raidReturn(G,r,'Withdrawal ordered');return {ok:true,msg:r.progress||'Raid withdrawn'};}
  const moves=[];
  for(const a of assigned(S,r)){
    if(a.loc!==r.dest&&a.path.at(-1)!==r.dest&&S.prov.o[a.loc]===S.player&&!S.fronts[a.loc])continue;
    if(S.prov.o[a.loc]===S.player&&!S.fronts[a.loc]){moves.push([a,a.loc]);continue;}
    const home=r.routes.find(x=>x.id===a.id)?.from;
    const options=[home,...W.edges[a.loc].map(e=>e.to)];
    const safe=options.find(p=>p<W.P&&S.prov.o[p]===S.player&&!S.fronts[p]&&
      findPath(G,a,p,{noSea:true})?.every(q=>S.prov.o[q]===S.player&&!S.fronts[q]));
    if(safe==null)return fail('No safe return for #'+a.id+'. Choose a withdrawal destination on the map.');
    moves.push([a,safe]);
  }
  for(const [a,p] of moves)moveArmy(G,a,p,{noSea:true});
  changePhase(G,r,'Withdrawal','Safe return orders issued; movement continues on the campaign clock');
  finish(G,r,reason);
  return {ok:true,msg:'Withdrawal ordered'};
}

// Explicit authority changes and standing limits never alter map selection.
const operation=(S,id)=>activeAssaults(S).find(r=>r.id===id&&r.owner===S.player);
export function setOperationLevel(G,id,level){
  const {S}=G,r=operation(S,id);
  if(!r||!LEVELS.includes(level))return fail('Invalid operation or authority.');
  const group=assigned(S,r),c=ensureControl(r,group),prior=c.level;
  if(prior===level)return {ok:true,msg:level+' control'};
  c.level=level;
  controlHistory(S,r,'Authority',level);
  if(level==='Tactical'){
    c.held=false;
    if(c.alert){c.alert.action='hold';c.alert.due=S.t+6;}
  }
  if(prior==='Tactical'&&level!=='Tactical'){
    // Current march is retained; never replay a previous manually held objective.
    for(const a of group)if(['attack','blitz'].includes(r.kind)&&a.priority?.p===r.dest)a.priority=null;
  }
  addLog(S,'ops',label(G,r)+' · '+level+' control',{p:r.dest});
  return {ok:true,msg:level+' control'};
}
export function setOperationLimit(G,id,key,value){
  const {S}=G,r=operation(S,id);
  const choices={loss:[0,10,25,50],reinforcement:['ask','allow','deny'],withdrawal:['review','automatic']};
  if(!r||!choices[key]?.includes(value))return fail('Invalid standing limit.');
  const c=ensureControl(r,assigned(S,r));
  c.limits[key]=value;
  if(key==='withdrawal'&&c.alert)c.alert.action=c.level!=='Tactical'&&value==='automatic'?'withdraw':'hold';
  if(key==='loss')c.condition=null;
  return {ok:true,msg:'Standing limits updated'};
}
function reviewControl(G,r,group){
  if(!group.length||r.raid?.returning)return;
  const {S}=G,c=ensureControl(r,group),notice=controlEvent(S,r,group);
  if(notice)addLog(S,'ops',label(G,r)+' · Decision required: '+notice.evidence,{p:r.dest});
  const a=c.alert;
  if(!a||S.t<a.due||a.resolved)return;
  if(a.action==='withdraw'&&c.level!=='Tactical'){
    const result=withdrawAssault(G,r.id,'Standing withdrawal condition reached');
    if(result.ok)return;
    a.evidence+=' '+result.msg;
  }
  c.held=true;a.resolved=true;a.action='hold';
  addLog(S,'ops',label(G,r)+' · New automatic assignments on hold; review required',{p:r.dest});
}
export function decideOperation(G,id,decision){
  const {S}=G,r=operation(S,id),c=r&&ensureControl(r,assigned(S,r));
  if(!c)return fail('Operation closed.');
  if(decision==='withdraw')return withdrawAssault(G,id);
  if(decision==='delay'&&c.alert){c.alert.due=S.t+6;c.alert.resolved=false;c.held=false;}
  else if(decision==='hold'){c.held=true;if(c.alert)c.alert.resolved=true;}
  else if(decision==='resume'){c.held=false;delete c.alert;}
  else return fail('No pending decision.');
  return {ok:true,msg:decision==='delay'?'Review delayed six hours':decision==='hold'?'New automatic assignments on hold':'Delegated operation resumed'};
}
export function reinforcementCandidates(G,r,except){
  const {S}=G;
  return S.armies.filter(a=>a.o===r.owner&&a.loc!==r.dest&&!a.path.length&&!a.march&&a.u.length&&armyDomain(a)==='land'&&(a.sup??1)>=.5&&!supportReserved(S,a.id,except)&&
    S.prov.o[a.loc]===r.owner&&!S.fronts[a.loc]&&!activeAssaults(S).some(x=>x.ids.includes(a.id))&&
    optionsFor(G,[a],r.dest,S.fronts[r.dest]?.sites||sites(G,r.dest)).some(x=>x.id==='attack'&&!x.reason&&x.plan?.reachable.length===1&&!x.plan.wars.length&&
      !x.plan.reachable[0].path.slice(0,-1).some(p=>p<G.W.P&&G.atWar(r.owner,S.prov.o[p]))));
}
export function reinforceAssault(G,id,armyId,approved=false,supportRequest=null){
  const {S}=G,r=operation(S,id);
  if(!r||!['attack','blitz','occupy'].includes(r.kind))return fail('Reinforcement unavailable for this operation.');
  if(S.prov.o[r.dest]!==r.opponent||!G.atWar(r.owner,r.opponent))return fail('Target changed.');
  const c=ensureControl(r,assigned(S,r));
  if(c.limits.reinforcement==='deny'||c.limits.reinforcement==='ask'&&!approved)return fail('Standing reinforcement permission not granted.');
  const a=reinforcementCandidates(G,r,supportRequest).find(a=>a.id===armyId);
  if(!a)return fail('Formation or approved route unavailable.');
  const from=a.loc,result=moveArmy(G,a,r.dest,{noSea:true,seaFallback:true});
  if(!result.ok)return result;
  (r.reinforcements??=[]).push(a.id);r.ids.push(a.id);r.routes.push({id:a.id,from,path:[...a.path]});r.initial+=a.u.length;
  c.baseline+=strength([a]);
  if(r.kind==='occupy')a.priority={p:r.dest,i:(S.fronts[r.dest]?.sites||sites(G,r.dest)).findIndex(s=>s.kind==='transport'),occupy:r.id};
  addLog(S,'ops',label(G,r)+' · Reinforcement #'+a.id+' authorized',{p:r.dest});
  return {ok:true,msg:'Reinforcement ordered'};
}
