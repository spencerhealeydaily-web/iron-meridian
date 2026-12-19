import {addLog,getB} from './state.js';
import {UNITS} from './data.js';
import {operates} from './territory.js';

// A reconnaissance flight yields a dated snapshot, never a live view of
// units that have since moved. Counts are intentionally coarse under cover.
export function briefing(G,p){
  const r=G.S.recon?.find(x=>x.p===p);
  if(!r)return '';
  const age=G.S.t-r.at;
  const grade=age>=48?'Expired':age>=12?'Stale':r.limited?'Partial':'Recent';
  return grade+' · '+age+' h ago · '+(age>=48?'Revisit for a new estimate':r.summary);
}
export function surveyMission(G,a){
  const {S,W}=G,{p,due}=a.mis;
  if(S.t<due)return;
  const land=p<W.P,owner=land?S.prov.o[p]:null;
  const targets=S.armies.filter(b=>b.loc===p&&G.atWar(a.o,b.o));
  const screened=targets.some(b=>b.u.some(u=>u.t==='airdef'||u.t==='carrier'))||
    S.airsup?.[p]!=null&&G.atWar(a.o,S.airsup[p]);
  const limited=screened&&G.rnd()<.6;
  const counts={};
  for(const b of targets)for(const u of b.u){
    if(u.t==='sub')continue;
    const type={naval:'ships',air:'air',soft:'infantry',hard:'vehicles'}[UNITS[u.t].cls];
    counts[type]=(counts[type]||0)+1;
  }
  const lines=Object.entries(counts).map(([type,n])=>(limited?'Possible':n)+' '+(!limited&&n===1&&type.endsWith('s')?type.slice(0,-1):type));
  if(!lines.length)lines.push('No enemy formations confirmed');
  if(!limited&&land&&G.atWar(a.o,owner)){
    for(const [key,label] of [['airbase','Runway'],['port','Port'],['silo','Silo'],['munitions','Depot']])
      if(getB(S,p,key))lines.push(label+' '+(operates(S,p,key)?'active':'disrupted'));
  }
  if(!land)lines.push('Submerged contacts unconfirmed');
  if(limited)lines.push('Coverage incomplete');
  if(a.o===S.player){
    const summary=lines.join(' · ');
    S.recon=[{p,at:S.t,limited,summary},...(S.recon||[]).filter(x=>x.p!==p)].slice(0,24);
    addLog(S,'war','Reconnaissance · '+W.provinces[p].n+' · '+summary,{p,a:a.o});
  }
  for(const u of a.u)u.turnaround=S.t+4;
  a.mis=null;
}
