import {armyDomain,moveArmy,findPath} from './sim.js';
import {localStreet} from './streets.js';
import {sectors} from './strongpoints.js';

// Validate the entire selection before moving anyone. A change of destination
// can queue behind a partly travelled street without restarting the march.
export function localOrders(G,p,list,group,order,target){
  const {S,W}=G,o=S.player,gate=list.findIndex(s=>s.kind==='transport');
  const units=[...new Set(group)];
  if(!units.length||units.some(a=>!S.armies.includes(a)||a.o!==o||a.loc!==p||armyDomain(a)!=='land'||a.path.length))
    return 'Select stationary or locally marching ground formations in this province.';
  if(order==='withdraw'){
    const exit=W.edges[p].map(e=>e.to).find(q=>q<W.P&&S.prov.o[q]===o&&!S.fronts[q]&&
      units.every(a=>findPath(G,a,q,{noSea:true})?.length===1));
    if(exit==null)return 'No secure land exit into friendly territory.';
    for(const a of units)moveArmy(G,a,exit,{noSea:true});
    return;
  }
  if(order==='flank'&&units.length<2)return 'Select at least two formations for a flank.';
  const plans=[];
  for(const a of units){
    const from=a.march?.to??a.site??0;
    const i=order==='reserve'?from:order==='fallback'?gate:target;
    if(!list[i])return 'No suitable rally position.';
    const probe={...a,site:from,priority:null};
    const lane=localStreet(G,p,probe,list,i);
    if(lane?.blocked)return 'The street is blocked.';
    const priority={p,i,order};
    if(order==='flank'){
      if(!lane?.path?.length)return 'Choose a different street objective.';
      const approach=lane.path.at(-2).join();
      if(plans.length&&approach===plans[0].entry){
        const via=list.findIndex((s,k)=>{
          if(k===from||k===i||!sectors.includes(s.kind))return false;
          const first=localStreet(G,p,probe,list,k),last=localStreet(G,p,{...probe,site:k},list,i);
          return first?.path?.length&&last?.path?.length&&last.path.at(-2).join()!==approach;
        });
        if(via<0)return 'No second approach. Select a different objective.';
        priority.via=via;
      }
      plans.push({a,priority,entry:approach});
    }else plans.push({a,priority});
  }
  for(const {a,priority} of plans){
    if(a.march&&a.march.to!==priority.i)priority.current=a.march.to;
    a.priority=priority;
  }
}
