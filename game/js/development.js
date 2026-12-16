// A district can share a provincial upgrade. Towns, roads and rural sites
// develop together, rather than charging once per settlement.
import { BLD_ORDER } from './data.js';
import { getB } from './state.js';
import { bCost, build, canBuild } from './sim.js';

export function projectFor(s) {
  if(s.kind==='military') return 'fort';
  return BLD_ORDER.includes(s.art) ? s.art : 'infra';
}
export function held(S,p,o,s) {
  return S.prov.o[p]===o && s.owner===o && !s.contested && s.by==null;
}

// Expand one level at a time across the country, prioritizing the largest
// economies within a level. Costs are reserved in full before any order.
export function quote(G,{key,target=3,percent=25,includeNew=false}) {
  const {S,W}=G, o=S.player, n=S.nations[o];
  const costs={money:0,steel:0}, jobs=[], candidates=[];
  const plan={costs,jobs,locations:new Set(),skipped:0};
  if(!BLD_ORDER.includes(key) || ![1,2,3].includes(target) || ![10,25,50,100].includes(percent)) return plan;
  for(let p=0;p<W.P;p++) {
    if(S.prov.o[p]!==o) continue;
    const level=getB(S,p,key);
    if(level>=target || (!level && !includeNew)) continue;
    if(S.fronts[p] || S.prov.q[p].some(q=>q.k==='b') || canBuild(G,o,p,key)) { plan.skipped++; continue; }
    candidates.push({p,level});
  }
  candidates.sort((a,b)=>S.prov.gdp[b.p]-S.prov.gdp[a.p] || a.p-b.p);
  for(let next=1;next<=target;next++) {
    for(const loc of candidates) {
      if(loc.level!==next-1) continue;
      const c=bCost(G,o,loc.p,key,loc.level);
      if(costs.money+c.money>n.money*percent/100 || costs.steel+c.steel>n.steel*percent/100) continue;
      costs.money+=c.money; costs.steel+=c.steel;
      loc.level++;
      jobs.push({p:loc.p,next});
      plan.locations.add(loc.p);
    }
  }
  plan.unfunded=candidates.filter(x=>x.level<target).length;
  return plan;
}

export function submitPlan(G,options,shown) {
  const current=quote(G,options);
  if(!current.jobs.length || JSON.stringify(current.jobs)!==JSON.stringify(shown.jobs) ||
      current.costs.money!==shown.costs.money || current.costs.steel!==shown.costs.steel)
    return {ok:false,msg:'Conditions changed. Review the updated plan.'};
  // The simulation cannot tick during this synchronous operation.
  const {S}=G, n=S.nations[S.player], money=n.money, steel=n.steel;
  const lengths=new Map([...current.locations].map(p=>[p,S.prov.q[p].length]));
  for(const {p} of current.jobs) {
    const result=build(G,S.player,p,options.key);
    if(!result.ok) {
      for(const [id,len] of lengths) S.prov.q[id].length=len;
      n.money=money; n.steel=steel;
      return result;
    }
  }
  return {ok:true,msg:'Queued '+current.jobs.length+' projects in '+current.locations.size+' provinces'};
}
