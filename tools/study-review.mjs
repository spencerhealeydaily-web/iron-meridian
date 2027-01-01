// Observer-supplied records only. No inference of participation from game logs.
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {analyze} from './laredo-pairs.mjs';
const check=(ok,reason)=>{if(!ok)throw Error(reason)};
const text=v=>typeof v==='string' && v.trim().length>0;
export function review({build,players,pairs},load){
  check(text(build)&&Array.isArray(players)&&Array.isArray(pairs),'Missing study metadata');
  const ids=new Set(players.map(p=>p.id));
  check(ids.size===players.length,'Duplicate participant code');
  const cohort=new Set(),seen=new Map(players.map(p=>[p.id,new Set()]));
  const roles=new Set(),unclear=[],trust=[],workload=[],agency=[];
  let clear=0;
  for(const p of players){
    check(text(p.id)&&/^[A-Za-z0-9_-]{1,24}$/.test(p.id)&&['new','experienced'].includes(p.group),'Use anonymous codes and valid experience groups');
    cohort.add(p.group);
    for(const k of ['identifiedBlock','queuedRepair','explainedFlank','coached','failedOrderExplained','previewAccurate'])
      check(typeof p[k]==='boolean',p.id+' missing observation '+k);
    if(!p.coached&&p.identifiedBlock&&p.queuedRepair&&p.explainedFlank)clear++;
    else unclear.push(p.id);
    if(!p.previewAccurate||!p.failedOrderExplained)trust.push(p.id);
    check(Number.isInteger(p.interventions)&&p.interventions>=0,'Invalid intervention count');
    if(p.interventions>2)workload.push(p.id);
    check(Array.isArray(p.decisions)&&p.decisions.every(text)&&text(p.notes),'Record decisions and notes');
    if(new Set(p.decisions.map(x=>x.trim())).size<2)agency.push(p.id);
  }
  const rows=analyze(pairs,load);
  for(const pair of pairs){
    check(pair.build===build,'Do not pool builds');
    for(const g of pair.games){
      const report=load(g.file);
      if(pair.opening)check(pair.opening===report.opening,g.file+' differs from assigned opening');
      for(const seat of ['attack','defend']){
        const id=g[seat],reply=g.feedback?.[seat];
        check(ids.has(id)&&reply&&Number.isInteger(reply.turn)&&reply.turn>=1&&reply.turn<=8 &&
          text(reply.expected)&&text(reply.observed)&&text(reply.alternative)&&typeof reply.logAgrees==='boolean',
          g.file+' missing debrief for '+seat);
        if(!reply.logAgrees)trust.push(id);
        seen.get(id).add(report.opening);
        roles.add(id+'-'+seat);
      }
    }
  }
  const n=players.length;
  const missing=[...seen].filter(([,openings])=>openings.size<3).map(([id])=>id);
  return {build,players:n,cohortReady:n>=8&&n<=12&&cohort.size===2,
    pairedCoverage:n>0&&roles.size===2*n&&!missing.length,missing,
    clarity:{clear,total:n,meetsTarget:n>0&&5*clear>=4*n,unclear},
    trustReview:[...new Set(trust)],workloadReview:workload,agencyReview:agency,
    balance:rows,needsHumanReview:true};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const file=resolve(process.argv[2]||'study.json');
 const read=f=>JSON.parse(readFileSync(f,'utf8'));
 console.log(JSON.stringify(review(read(file),name=>read(resolve(dirname(file),name))),null,2));
}
