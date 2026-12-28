// Real time is supplied by the caller so a loaded city settles exactly once.
export const materials=['Food','Wood','Stone','Ore','Silver'];
export const catalog=[
 ['Civic center','Each upgrade adds 10% to production, training, recovery and vault effectiveness and speeds up local upgrades'],
 ['Barracks','10% faster troop training per level'],
 ['Vault','Protects 20% of otherwise lost stores per level during capture'],
 ['Farm','Food'],['Sawmill','Wood'],['Quarry','Stone'],['Mine','Ore'],['Mint','Silver'],
 ['Hospital','+1% daily recovery per level for friendly troops']
];
// Every province already has local services. Unvisited provinces use the
// same baseline in simulation without creating thousands of save entries.
const base=[0,1,2,8,3,4,5,6,7];
function districtIds(p,q){
  const dry=q?.t?.lc?.[4]>38;
  const rocky=q?.t?.sl>15||q?.t?.e>1800;
  const local=rocky?[5,6]:dry?[6,7]:q?.coast?[3,7]:[3,4];
  return [...base,...local,3+(Math.imul(p+31,2654435761)>>>0)%5];
}
export function level(city,id) {
  return city?.plots.find(x=>x?.id===id)?.level||0;
}
export const civicBonus=city=>1+Math.max(0,level(city,0)-1)*.1;
export const effectiveLevel=(city,id)=>(level(city,id)||(base.includes(id)?1:0))*civicBonus(city);
export const output=(city,tier)=>Math.round(12*tier*civicBonus(city)*10)/10;
export function rates(city) {
  const r=materials.map(()=>2*level(city,0));
  for(const x of city.plots) if(x && x.id>=3 && x.id<=7) r[x.id-3]+=output(city,x.level);
  return r;
}
export function settle(city,now) {
  function accrue(end) {
    if(end<=city.at)return;
    const income=rates(city);
    city.stock=city.stock.map((n,i)=>Math.min(9999,n+income[i]*(end-city.at)/60000));
    city.at=end;
  }
  const j=city.job;
  if(j && now>=j.end) {
    accrue(j.end);
    city.plots[j.index]={id:j.id,level:j.level};
    city.job=null;
  }
  accrue(now);
  return city;
}
// Old campaigns can have an arbitrary service in a given building. Keep
// its position and tier. Reserve pending orders before filling missing slots.
export function developedPlots(city,p,q){
  const ids=districtIds(p,q),plots=city?.plots?.slice()||[];
  const job=city?.job;
  if(job && !plots[job.index])plots[job.index]={id:job.id,level:1};
  const missing=ids.filter(id=>!plots.some(x=>x?.id===id));
  return ids.map((id,i)=>{
    if(plots[i])return plots[i];
    const match=missing.findIndex(k=>i<4?k<3||k===8:k>=3&&k<=7);
    return {id:match<0?id:missing.splice(match,1)[0],level:1};
  });
}
export function borough(S,p,now,q) {
  const cities=S.boroughs??={};
  const city=cities[p]??={at:now,stock:[260,240,240,210,200],boosts:3,plots:developedPlots(null,p,q)};
  // Do not apply new income retroactively to an older save.
  settle(city,now);
  if(city.plots.some(x=>!x))city.plots=developedPlots(city,p,q);
  return city;
}
export function quotePlot(S,p,index,id) {
  const city=S.boroughs[p], old=city.plots[index], next=(old?.level||0)+1;

  const cost=[12,20,16,8,10].map(n=>Math.ceil(n*next**1.55*(id===0?1.4:1)));
  const seconds=Math.ceil(30*next**2*(id===0?2:1)/civicBonus(city));
  let reason='';
  if(S.prov.o[p]!==S.player) reason='Foreign province';
  else if(!Number.isInteger(index)||index<0||index>=12||!catalog[id]||!Number.isInteger(id)||
    old?.id!==id) reason='Select an existing facility';
  else if(next>5) reason='Maximum level';
  else if(city.job||S.prov.q[p].some(q=>q.k==='b')) reason='Upgrade already in progress';
  else if(S.fronts[p]) reason='Province contested';
  else if(cost.some((n,i)=>n>city.stock[i])) reason='Gather more resources';
  return {cost,seconds,reason,level:next,id,index};
}
export function orderPlot(S,p,i,id,now) {
  const city=borough(S,p,now),q=quotePlot(S,p,i,id);
  if(q.reason)return q.reason;
  city.stock=city.stock.map((n,k)=>n-q.cost[k]);
  city.job={...q,end:now+q.seconds*1000};
}
export function changeJob(S,p,action,now) {
  if(S.prov.o[p]!==S.player)return;
  const city=borough(S,p,now),j=city.job;
  if(!j)return;
  if(action==='cancel') {
    if(!j.inherited)city.stock=city.stock.map((n,i)=>Math.min(9999,n+j.cost[i]));
    city.job=null;
  } else if(action==='speed' && city.boosts>0) {
    city.boosts--;j.end=Math.max(now,j.end-60000);settle(city,now);
  }
}
export function occupiedCity(city,now,preserveWork=false) {
  if(!city)return;
  settle(city,now);
  if(preserveWork&&city.job)city.job.inherited=true;else city.job=null;
  delete city.works;
  const protectedShare=Math.min(1,effectiveLevel(city,2)/5);
  city.stock=city.stock.map(n=>n*(.5+.5*protectedShare));
}
