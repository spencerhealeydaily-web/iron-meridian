// Keep original costs and objectives. A subsequent transfer, loss or change
// of government must not rewrite the terms of an accepted order.
export function fileMission(S,report){
  const log=S.missionReports??=[];
  log.unshift({at:S.t,...report});
  log.length=Math.min(40,log.length);
}
export function noteDestroyed(S,units){
  for(const u of units)if(u.hp<=.5){
    const ledger=S.replacementNeeds??={};
    ledger[u.t]=(ledger[u.t]||0)+1;
    S.totalCombatLosses=(S.totalCombatLosses||0)+1;
  }
}
export function contract(S,p,q){
  const needs=S.replacementNeeds||{},replace=[];
  for(const type of q.members){
    if(needs[type]>0){needs[type]--;replace.push(type);}
  }
  q.contract=S.contractSerial=(S.contractSerial||0)+1;
  const list=S.contracts??=[];
  list.unshift({id:q.contract,p,type:q.id,at:S.t,cost:q.c,replace,hours:q.tot,status:'Ordered'});
  S.contracts=list.filter((r,i)=>i<40||r.status==='Ordered');
}
export function settleContract(S,q,status){
  if(!q.contract)return;
  const r=S.contracts?.find(x=>x.id===q.contract);
  if(!r||r.status!=='Ordered')return;
  r.status=status;r.end=S.t;
  if(status!=='Delivered')for(const t of r.replace){
    const ledger=S.replacementNeeds??={};
    ledger[t]=(ledger[t]||0)+1;
  }
}
export function remaining(S,r){
  let hours=0;
  for(const q of S.prov.q[r.p]){
    if(q.k!=='u')continue;
    hours+=q.left;
    if(q.contract===r.id)return Math.ceil(hours);
  }
  return null;
}
