import {fileMission} from './serviceRecords.js';
import {addLog,getB} from './state.js';
import {UNITS} from './data.js';
import {operates} from './territory.js';

// A reconnaissance flight yields a dated snapshot, never a live view of
// units that have since moved. Counts are intentionally coarse under cover.
export function briefing(G,p){
  const r=G.S.recon?.find(x=>x.p===p);
  if(!r)return '';
  return describe(G.S,r);
}
export function describe(S,r){
  if(r.withdrawn)return 'Withdrawn · Source #'+r.contact+' · Double agent confirmed';
  const age=S.t-r.at;
  const time='Day '+(1+Math.floor(r.at/24))+' · '+String(r.at%24).padStart(2,'0')+':00';
  const reason=age>=48?'observation expired':age>=12?'movement possible since observation':r.limited?(r.source==='Agent network'?'indirect account':'air defenses limited coverage'):'direct observation of exposed units';
  const confidence=age>=48?'None':age>=12||r.limited?'Low':'High';
  const grade=age>=48?'Expired':age>=12?'Stale':r.limited?'Partial':'Recent';
  return [grade,age+' h ago',r.source||'Air reconnaissance',time,confidence+' confidence ('+reason+')',
    age>=48?'Revisit for a new estimate':r.summary].join(' · ');
}
export function recordReport(S,r){
  const prior=S.recon?.find(x=>x.p===r.p);
  // The analyst projects continued contact. Only a later, unobstructed
  // observation can grade that prediction. Never consult live enemy state.
  if(r.count!=null||r.limited)r.expected=r.limited?!r.summary.includes('No enemy formations'):r.count>0;
  if(prior&&!prior.withdrawn&&prior.expected!=null&&r.at>prior.at&&r.at-prior.at<48&&r.count!=null){
    const matched=prior.expected===(r.count>0);
    r.review=matched?'My previous forecast held.':'I was wrong. I expected '+(prior.expected?'continued contact':'no contact')+' after the '+prior.source+' report. The new observation changes that assessment.';
  }
  if(prior){
    const {history=[],check,...last}=prior;
    r.history=[last,...history].slice(0,4);
    if(check)r.check=check;
  }
  S.recon=[r,...(S.recon||[]).filter(x=>x.p!==r.p)].slice(0,24);
}
export function comparison(S,r){
  const prior=r.history?.[0];
  if(!prior||prior.withdrawn||r.withdrawn||S.t-prior.at>=48||!('count' in r)||!('count' in prior))return '';
  if(prior.limited||r.limited)return 'Partial coverage · strength remains uncertain';
  return r.count===prior.count?'Same visible unit count':'Reports differ · movement or a missed contact could explain the change';

}
export function surveyMission(G,a){
  const {S,W}=G,{p,due}=a.mis;
  if(S.t<due)return;
  const targets=S.armies.filter(b=>b.loc===p&&G.atWar(a.o,b.o));
  const screened=targets.some(b=>b.u.some(u=>u.t==='airdef'||u.t==='carrier'))||
    S.airsup?.[p]!=null&&G.atWar(a.o,S.airsup[p]);
  const limited=screened&&G.rnd()<.6;
  if(a.o===S.player){
    const report=observe(G,p,a.o,'Air wing #'+a.id,limited);
    recordReport(S,report);
    fileMission(S,{objective:'Reconnaissance · '+W.provinces[p].n,result:report.summary,
      losses:a.mis.count==null?'No baseline':Math.max(0,a.mis.count-a.u.length)+' units lost',
      cost:a.mis.fuel==null?'Fuel unrecorded':a.mis.fuel+' oil',confidence:limited?'Limited coverage':'Direct observation',
      ready:'Wing turnaround',until:S.t+4,expires:S.t+48});
    addLog(S,'war','Reconnaissance · '+W.provinces[p].n+' · '+report.summary,{p,a:a.o});
  }
  for(const u of a.u)u.turnaround=S.t+4;
  a.mis=null;
}

export function observe(G,p,o,source,limited){
  const {S,W}=G,land=p<W.P,owner=land?S.prov.o[p]:null;
  const targets=S.armies.filter(b=>b.loc===p&&G.atWar(o,b.o));
  const counts={};
  for(const b of targets)for(const u of b.u){
    if(u.t==='sub')continue;
    const type={naval:'ships',air:'air',soft:'infantry',hard:'vehicles'}[UNITS[u.t].cls];
    counts[type]=(counts[type]||0)+1;
  }
  const lines=Object.entries(counts).map(([type,n])=>(limited?'Possible':n)+' '+(!limited&&n===1&&type.endsWith('s')?type.slice(0,-1):type));
  if(!lines.length)lines.push('No enemy formations confirmed');
  if(!limited&&land&&G.atWar(o,owner)){
    for(const [key,label] of [['airbase','Runway'],['port','Port'],['silo','Silo'],['munitions','Depot']])
      if(getB(S,p,key))lines.push(label+' '+(operates(S,p,key)?'active':'disrupted'));
  }
  if(!land)lines.push('Submerged contacts unconfirmed');
  if(limited)lines.push('Coverage incomplete');
  return {p,at:S.t,source,limited,summary:lines.join(' · '),count:limited?null:Object.values(counts).reduce((a,b)=>a+b,0)};
}
