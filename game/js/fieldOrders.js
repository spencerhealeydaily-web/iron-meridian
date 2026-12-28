import {burstProblem,burstEstimate,burstCost} from './blitz.js';
import {marchPlan} from './march.js';
import {atWar,allied,fatigue,armyDomain,nm,pn} from './sim.js';
import {moraleOf} from './empire.js';
import {operates,captureGoal} from './territory.js';
import {provSeason} from './seasons.js';
import {isContainment,corridorForecast,containmentObjective} from './containment.js';
import {RAID_HOURS,raidOriginProblem,occupyProblem} from './raid.js';

export function optionsFor(G,list,p,sites,target){
  const {S,W}=G,o=S.player,owner=S.prov.o[p];
  const safe=t=>t===o||allied(G,o,t);
  const friendly=safe(owner);
  const engagement=target!=null&&atWar(G,o,target);
  const gate=sites.findIndex(s=>s.kind==='transport');
  const center=sites.findIndex(s=>s.kind==='city');
  const behind=list.some(a=>a.path.length||a.march||S.fronts[a.loc]||G.btl.has(a.loc)||atWar(G,o,S.prov.o[a.loc]));
  const local=sites.findIndex(s=>s.contested);
  const orders=[
    ['attack','Assault','Enter through the gate. The commander advances to secure the city.',gate,friendly&&!engagement?'Select hostile territory or an enemy formation':null],
    ['blitz','Blitz','Armored advance · 45% faster, 75% more fuel per hour and triple fatigue. Reverts to Assault when exhausted.',gate,friendly?'Choose a hostile province':null],
    ['encircle','Encircle','Hold the gate and maintain external isolation; no annexation.',gate,friendly?'Choose a hostile province':null],
    ['raid','Raid','Limited '+RAID_HOURS+' h contact patrol at the gate, then automatic return. No capture areas or annexation.',gate,friendly?'Choose a hostile neighboring province':list.map(a=>raidOriginProblem(G,a,p)).find(Boolean)||null],
    ['siege','Siege','Contain the gate over time; supply and relief affect pressure and civilian strain.',gate,friendly?'Choose a hostile province':null],
    ['defend','Defend','Hold the Capitol until relieved.',center,!friendly?'Choose your own or an allied province':null],
    ['reinforce','Reinforce',local>=0?'Support the contested position.':'Join the garrison under automatic command.',local>=0?local:undefined,!friendly?'Choose your own or an allied garrison':null],
    ['occupy','Occupy','Send a supplied garrison to hold the Capitol. Existing control must remain secure. '+captureGoal(S,p),center,friendly?'Already under friendly control':occupyProblem(G,list,p)],
    ['withdraw','Withdraw','Break off and regroup at the friendly gate.',gate,!behind?'No active march or battle':!friendly||S.fronts[p]||G.btl.has(p)?'Choose a secure friendly province':null]
  ];
  let corridor;
  return orders.map(([id,name,detail,site,reason])=>{
    const assault=['attack','blitz','raid','occupy'].includes(id)||isContainment(id);
    const strike=id==='attack'&&engagement?target:assault||id==='occupy'?owner:undefined;
    if(assault&&!friendly&&list.some(a=>S.assaults?.some(r=>r.ended==null&&r.ids.includes(a.id))))reason='Already assigned to an assault';
    if(isContainment(id)&&!friendly&&!reason){
      if((S.assaults||[]).some(r=>r.ended==null&&r.dest===p&&isContainment(r.kind)))reason='A containment operation is already active here';
      else { corridor??=corridorForecast(G,p); detail=containmentObjective(id,corridor); }
    }
    if(site===-1)reason='Position unavailable';
    const plan=reason?null:marchPlan(G,list,p,{site,strike});
    if(plan&&!plan.reachable.length)reason=plan.items[0]?.why?.short||'Route blocked';
    if(plan&&assault&&plan.reachable.some(x=>x.path.slice(0,-1).some(i=>i<W.P&&(atWar(G,o,S.prov.o[i])||plan.wars.includes(S.prov.o[i])))))
      reason='Secure the first hostile province along the route first';
    if(plan&&id==='raid'&&(!plan.reachable.every(x=>x.path.length===1&&x.path[0]===p)||plan.reachable.length!==list.length))reason='Raid needs a direct land crossing for every formation';
    if(plan&&id==='occupy'&&(!plan.reachable.some(x=>(x.a.sup??1)>=.5)||plan.wars.length))reason='Garrison needs a supplied formation and approved route';
    if(plan&&id==='blitz'&&!reason){
      reason=plan.reachable.map(x=>burstProblem(G,x.a,x.path)).find(Boolean)||null;
      if(!reason&&plan.reachable.reduce((sum,x)=>sum+burstCost(x.a),0)>S.nations[o].oil)reason='Insufficient fuel for all formations';
      if(!reason)for(const item of plan.reachable)item.days=burstEstimate(item.days,item.a);
    }
    if(plan&&id==='withdraw'&&(plan.wars.length||plan.reachable.some(x=>x.path.some(i=>i>=W.P||!safe(S.prov.o[i])||S.fronts[i]))))reason='Needs a clear friendly land route';
    if(plan&&id==='reinforce'&&plan.wars.length)reason='Requires foreign transit rights';
    return {id,name,detail,site,reason,plan,strike,...(isContainment(id)&&!reason?{corridor}: {})};
  });
}
export function fieldForecast(G,order){
  if(order.reason)return [];
  const {S,W}=G,plan=order.plan;
  const warnings=new Set(),routes=[];
  for(const {a,path,days,transport} of plan.reachable){
    const via=[a.loc,...path];
    const names=via.length>5?[...via.slice(0,2),null,...via.slice(-2)]:via;
    routes.push('#'+a.id+' · '+names.map(p=>p==null?'…':pn(G,p)).join(' → ')+' · '+Math.ceil(24*days)+' h');
    if(transport)warnings.add('Sea transport · vulnerable in transit');
    if(a.supKm===null&&(a.sup??1)<1)warnings.add('Encirclement risk · no connected supply route');
    if((a.sup??1)<.5)warnings.add(a.supKm===null?'Cut off from supply':'Low supply slows movement and reduces firepower');
    if(armyDomain(a)==='land'&&fatigue(a)>0)warnings.add('Fatigue reduces current pace by '+Math.ceil(fatigue(a)/4)+'%');
    if(a.loc<W.P&&moraleOf(G,a.loc)<45)warnings.add('Low local morale · reduced local production');
    for(const p of via){
      if(p>=W.P)continue;
      const climate=provSeason(W,p,S.t);
      if(climate.mud||climate.hot||climate.cold)warnings.add(climate.mud||climate.name+' · exposure risk');
      if(S.damage?.[p]?.severity)warnings.add(pn(G,p)+' · damaged roads reduce pace by '+S.damage[p].severity/2+'%');
      if(!operates(S,p,'infra'))warnings.add('Disrupted infrastructure · road bonus unavailable');
      if(S.fronts[p])warnings.add('Active front · combat can delay arrival');
      if(atWar(G,a.o,S.prov.o[p])&&p!==a.loc)warnings.add('The column stops at the first enemy gate');
    }
  }
  const min=Math.min(...plan.reachable.map(x=>x.a.sup??1));
  if(S.nations[S.player].ammo<=0)warnings.add('Munitions exhausted · half firepower');
  if(plan.reachable.length<plan.items.length)warnings.add('Only '+plan.reachable.length+' of '+plan.items.length+' formations can join');
  return [...routes,'Lowest supply '+Math.round(min*100)+'% · '+(plan.wars.length?'War approval required for '+plan.wars.map(i=>nm(G,i)).join(', '):'No new war required'),...warnings];
}
