import {bearing,crossfire} from './crossfire.js';
import {armyDomain,moveArmy,findPath} from './sim.js';
import {localStreet,lengthOf} from './streets.js';
import {sectors} from './strongpoints.js';

// Validate the entire selection before moving anyone. A change of destination
// can queue behind a partly travelled street without restarting the march.
function planOrders(G,p,list,group,order,target){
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
  const entry=lane=>({street:lane.path.at(-2).join(),angle:bearing(lane.path)});
  const team=units.map(a=>a.id).sort((a,b)=>a-b).join(',');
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
      let approach=entry(lane),path=lane.path;
      priority.team=team;
      if(plans.length&&!crossfire(approach,plans[0].entry)){
        let via=-1,best=0;
        list.forEach((s,k)=>{
          if(k===from||k===i||!sectors.includes(s.kind))return false;
          const first=localStreet(G,p,probe,list,k),last=localStreet(G,p,{...probe,site:k},list,i);
          if(!first?.path?.length||!last?.path?.length)return;
          const score=crossfire(entry(last),plans[0].entry)/(first.length+last.length);
          if(score>best){best=score;via=k;approach=entry(last);path=first.path.concat(last.path.slice(1));}
        });
        if(via<0)return 'No open approach at least 45° apart. Select a different objective.';
        priority.via=via;
      }
      plans.push({a,priority,entry:approach,path});
    }else plans.push({a,priority});
  }
  return plans;
}

function commit(plans){
  for(const {a,priority} of plans){
    if(a.march&&a.march.to!==priority.i)priority.current=a.march.to;
    a.priority=priority;
  }
}

// Compare full paths. A closed street can change distance even if the final
// approach, waypoint name and bonus stay the same. Never store army references
// in the UI snapshot or serialize transient previews into campaign saves.
export function reviewFlank(G,p,list,group,target,accepted=null){
  const plans=planOrders(G,p,list,group,'flank',target);
  if(typeof plans==='string')return {error:plans,text:plans,routes:[]};
  const routes=plans.map(({a,priority,entry,path},index)=>{
    const via=priority.via;
    const label=via==null?'direct':'via '+list[via].name;
    const bonus=Math.round(100*crossfire(entry,plans[0].entry));
    const text='#'+a.id+' '+label+(index?' (+'+bonus+'% with lead)':' (lead)');
    return {id:a.id,from:a.march?.to??a.site??0,via,path,bonus,text,metres:Math.round(lengthOf(path))};
  });
  const key=JSON.stringify([p,target,list[target].kind,list[target].owner,routes]);
  const result={key,routes,text:routes.map(r=>r.text).join(' · ')};
  if(accepted===key){
    commit(plans);
    result.committed=true;
  }
  return result;
}

export function localOrders(G,p,list,group,order,target,preview=false){
  if(preview)return order==='flank'?reviewFlank(G,p,list,group,target).text:undefined;
  const plans=planOrders(G,p,list,group,order,target);
  if(Array.isArray(plans))commit(plans);
  else return plans;
}
