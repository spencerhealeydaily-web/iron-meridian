import {agentAccount,auditTick} from './sources.js';
import {inSight,level,SAT_EVERY} from './spy.js';
import {spaceUp} from './space.js';
import {addLog} from './state.js';
import {observe,recordReport} from './recon.js';

function channel(G,p,source){
  const {S,W}=G,o=S.player,owner=S.prov.o[p];
  const check=(name,delay)=>!source||name===source?{source:name,due:S.t+delay}:null;
  if((!source||source==='Satellite')&&G.hasT(o,'sat1')&&spaceUp(G,o))
    return check('Satellite',SAT_EVERY(G)-S.t%SAT_EVERY(G));
  if((!source||source==='Field observers')&&inSight(G,o,p))return check('Field observers',3);
  if((!source||source==='Agent network')&&p<W.P&&owner!==o&&level(G,o,owner)>=20)
    return check('Agent network',24-S.t%24);
}
export function agentAvailable(G,r){
  return !r.check&&G.S.t-r.at<48&&!!channel(G,r.p,'Agent network');
}
export function requestCheck(G,p,source){
  const {S}=G,r=S.recon?.find(x=>x.p===p);
  if(!r||S.t-r.at>=48||r.check)return false;
  const c=channel(G,p,source);
  if(!c)return false;
  if(c.source==='Agent network')c.owner=S.prov.o[p];
  r.check=c;
  return true;
}
export function checkLabel(G,r){
  if(r.check)return r.check.source+' · '+Math.max(0,r.check.due-G.S.t)+' h remaining';
  if(G.S.t-r.at>=48)return 'Send a new reconnaissance flight';
  const next=channel(G,r.p);
  return next?'Corroborate · '+next.source:'Needs local sight, satellites or a level 20 network on land';
}
export function resolveChecks(G){
  const {S,W}=G;
  auditTick(G);
  for(const r of S.recon||[]){
    if(!r.check||r.check.due>S.t)continue;
    const {source,owner}=r.check;
    delete r.check;
    const ok=(owner==null||owner===S.prov.o[r.p])&&channel(G,r.p,source);
    if(ok){
      const report=observe(G,r.p,S.player,source,source==='Agent network');
      if(source==='Agent network')agentAccount(G,report);
      recordReport(S,report);
    }
    addLog(S,'war',W.provinces[r.p].n+' · '+source+(ok?' report ready in Military':' lost coverage before confirmation'),{p:r.p});
  }
}
