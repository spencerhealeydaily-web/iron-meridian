// One source per foreign network. A false account changes the report only,
// never the units, terrain, visibility, or outcome of the actual battle.
import {ci,level} from './spy.js';
import {addLog} from './state.js';

export function agentAccount(G,r){
  const {S}=G,owner=S.prov.o[r.p];
  const files=S.sources??={};
  const file=files[owner]??={
    id:(S.sourceSerial=(S.sourceSerial||0)+1),
    turned:G.rnd()<Math.min(.65,.12+ci(G,owner)*.55),
    clue:G.rnd()<.15
  };
  r.contact=file.id;r.country=owner;
  if(file.turned){
    const empty=r.summary.includes('No enemy formations');
    r.summary=empty?'Possible armored column · Coverage incomplete':'No enemy formations confirmed · Coverage incomplete';
  }
  if(file.turned||file.clue)r.clue='Handler flagged a repeated authentication phrase.';
}
export function investigate(G,country){
  const {S}=G,file=S.sources?.[country],n=S.nations[S.player];
  if(!file||file.due!=null||file.cleared||n.money<.05)return false;
  file.due=S.t+6;n.money-=.05;return true;
}
export function auditTick(G){
  const {S,W}=G;
  for(const key in S.sources){
    const file=S.sources[key],country=+key;
    if(file.due==null||file.due>S.t)continue;
    const result=file.turned?'Double agent confirmed. Reports withdrawn. Network strength −10.':'Identity verified. The source can still be mistaken.';
    if(file.turned){
      S.spy.net[S.player+':'+country]=Math.max(0,level(G,S.player,country)-10);
      delete S.sources[key];
    }else{
      file.cleared=true;delete file.due;
    }
    for(const r of S.recon||[])for(const report of [r,...(r.history||[])]){
      if(report.contact!==file.id)continue;
      report.finding=result;
      if(file.turned)report.withdrawn=true;
    }
    addLog(S,'war',W.codes[country]+' · Source #'+file.id+' · '+result,{b:country});
  }
}
export function sourceStatus(S,r){
  if(!r.contact)return '';
  const file=S.sources?.[r.country];
  if(r.finding)return r.finding;
  if(file?.cleared)return 'Identity verified';
  if(file?.due!=null)return 'Source review · '+(file.due-S.t)+' h left';
  return r.clue||'Identity unverified';
}
