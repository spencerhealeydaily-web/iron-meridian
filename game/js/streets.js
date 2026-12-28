import {roofs} from './secondaryRoofs.js';
import {frontages} from './frontages.js';
// Street coordinates use the survey's 6 horizontal / 4 vertical pixels per
// model metre. Paths terminate on the frontage, never at the building centre.
import {aerialPlan,terrainType,distributeScenes} from './aerialPlans.js';
import {mirrorScene} from './regionArt.js';
import {sectors} from './strongpoints.js';

const cache=new Map();
const foot=new Set(['infantry','sof','engineer','militia']);
export const onFoot=a=>a.u.every(u=>foot.has(u.t));
const distance=([x,y],[u,v])=>Math.hypot((x-u)/6,(y-v)/4);
export const streetLink=(a,b)=>[a.join(','),b.join(',')].sort().join('|');
export const lengthOf=line=>line.slice(1).reduce((n,pt,i)=>n+distance(line[i],pt),0);

// Slab intersection against building lots expanded by a vehicle half-width.
export function clearLane(rects,a,b,clearance){
  for(const [x,y,w,h] of rects){
    let lo=0,hi=1;
    for(let k=0;k<2;k++){
      const r=(k?h:w)+clearance*(k?4:6)-.001;
      const start=a[k]-(k?y:x),delta=b[k]-a[k];
      if(!delta){if(Math.abs(start)>r){lo=2;break;}continue;}
      const c=(-r-start)/delta,d=(r-start)/delta;
      lo=Math.max(lo,Math.min(c,d));hi=Math.min(hi,Math.max(c,d));
    }
    if(lo<=hi)return false;
  }
  return true;
}
export function network(plan){
  const key=plan.name+'/'+plan.mirror;
  if(cache.has(key))return cache.get(key);
  const boxes=plan.sites.map(([x,y],i)=>{
    const lot=plan.parcels[i];
    return [x,y,...(lot?[Math.max(47,lot.w*.48),Math.max(32,lot.h*.5)]:i===0?[138,72]:i===12?[50,29]:[90,49])];
  });
  const junctions=plan.streets.flat();
  boxes.push(...frontages(plan));
  for(const [x,y,w,h] of roofs[plan.name]||[])boxes.push([plan.mirror?1536-x:x,y,w,h]);
  const safe=p=>p[0]>5&&p[0]<1531&&p[1]>5&&p[1]<1019&&clearLane(boxes,p,p,3);
  const corners=boxes.flatMap(([x,y,w,h])=>[-1,1].flatMap(s=>[-1,1].map(t=>[x+s*(w+18),y+t*(h+12)]))).filter(safe);
  const doors=boxes.slice(0,plan.sites.length).map(([x,y,w,h],i)=>{
    const candidates=[[x,y+h+12],[x,y-h-12],[x-w-18,y],[x+w+18,y]].filter(safe);
    const nearest=p=>Math.min(...junctions.map(j=>distance(j,p)));
    return candidates.sort((a,b)=>nearest(a)-nearest(b))[0]||
      corners.slice().sort((a,b)=>distance(a,[x,y])-distance(b,[x,y]))[0];
  });
  const nodes=[...doors,...new Map([...junctions.filter(safe),...corners].map(p=>[p.join(),p])).values()];
  // Walkways run along the surveyed flanks. Include inside turns where a
  // pedestrian clears both facades but a six-metre approach cannot fit.
  const vehicleNodes=nodes.length;
  for(const [x,y,w,h] of boxes.slice(doors.length)){
    for(const sx of [-1,1])for(const sy of [-1,1]){
      const pt=[x+sx*(w+4.5),y+sy*(h+3)];
      if(pt[0]>5&&pt[0]<1531&&pt[1]>5&&pt[1]<1019&&clearLane(boxes,pt,pt,.75))nodes.push(pt);
    }
  }
  const edges=nodes.map(()=>[]);
  for(const [i,a] of nodes.entries())for(let j=0;j<i;j++){
    const b=nodes[j],d=distance(a,b);
    if(!d)continue;
    const broad=i<vehicleNodes&&clearLane(boxes,a,b,3);
    if(!broad&&!clearLane(boxes,a,b,.75))continue;
    // Reserve lanes between frontages for pedestrians. Vehicles use junctions.
    const width=broad&&i>=doors.length?6:1.5;
    edges[i].push([j,d,width]);edges[j].push([i,d,width]);
  }
  const roads=new Map(),alleys=new Map(),routes=new Map();
  for(const walking of [false,true])for(let from=0;from<doors.length;from++){
    const dist=nodes.map(()=>Infinity),prev=[],open=new Set([from]);
    dist[from]=0;
    while(open.size){
      const u=[...open].reduce((a,b)=>dist[a]<dist[b]?a:b);
      open.delete(u);
      for(const [v,d,width] of edges[u]){
        if(!walking&&width<4)continue;
        const alt=dist[u]+d;
        if(alt>=dist[v])continue;
        dist[v]=alt;prev[v]=[u,width];open.add(v);
      }
    }
    for(let to=0;to<doors.length;to++){
      if(from===to||!isFinite(dist[to]))continue;
      const path=[nodes[to]];
      let narrow=false;
      for(let v=to;v!==from;){
        const [u,width]=prev[v];
        if(width<4)narrow=true;
        (width<4?alleys:roads).set([Math.min(u,v),Math.max(u,v)].join(),[nodes[u],nodes[v]]);
        path.unshift(nodes[u]);v=u;
      }
      routes.set([from,to,walking].join(),{path,narrow,length:dist[to]});
    }
  }
  const dynamic=new Map();
  function route(a,b,walking=false,closed=null){
    if(!closed?.size)return routes.get([a,b,walking].join());
    const key=[a,b,walking,...[...closed].sort()].join(';');
    if(dynamic.has(key))return dynamic.get(key);
    if(a===b||!doors[a]||!doors[b])return;
    const dist=nodes.map(()=>Infinity),prev=[],open=new Set([a]);dist[a]=0;
    while(open.size){
      const u=[...open].reduce((x,y)=>dist[x]<dist[y]?x:y);open.delete(u);
      if(u===b)break;
      for(const [v,d,width] of edges[u]){
        if(!walking&&width<4||closed.has(streetLink(nodes[u],nodes[v])))continue;
        const alt=dist[u]+d;if(alt>=dist[v])continue;
        dist[v]=alt;prev[v]=[u,width];open.add(v);
      }
    }
    let result;
    if(Number.isFinite(dist[b])){
      const path=[nodes[b]];let narrow=false;
      for(let v=b;v!==a;){const [u,width]=prev[v];if(width<4)narrow=true;path.unshift(nodes[u]);v=u;}
      result={path,narrow,length:dist[b]};
    }else result={path:[],length:Infinity,blocked:true};
    if(dynamic.size>512)dynamic.clear();
    dynamic.set(key,result);return result;
  }
  const net={boxes,doors,roads:[...roads.values()],alleys:[...alleys.values()],route};
  cache.set(key,net);
  return net;
}
// A district roadblock closes the last segment of its normal vehicle
// approach from the gate. The gate itself retains its established entry rule.
// Stable geometric link keys let a single closure affect routes in both directions.
export function closedStreetLinks(net,works){
  const closed=new Set();
  for(const [kind,work] of Object.entries(works||{})){
    const slot=sectors.indexOf(kind);
    if(slot<0||kind==='transport'||work.type!=='block'||work.hp<=0)continue;
    const path=net.route(sectors.indexOf('transport'),slot)?.path;
    if(path?.length>1)closed.add(streetLink(path.at(-2),path.at(-1)));
  }
  return closed;
}
// An unsecured junction forces through traffic around the main approach.
// Keep access to the gate itself open so it can always be contested.
export function columnRoute(net,i,j,a,works,front){
  const closed=closedStreetLinks(net,works);
  const gate=sectors.indexOf('transport'),walking=onFoot(a);
  const direct=net.route(i,j,walking,closed);
  if(!front?.cityRules||i===gate||j===gate||!direct?.path?.length)return direct;
  const junction=front.sites.find(s=>s.kind==='transport');
  if(!junction||junction.owner===a.o&&!junction.contested&&junction.by==null)return direct;
  const trunk=net.route(gate,0,walking)?.path||[];
  const trunkLinks=new Set(trunk.slice(1).map((v,k)=>streetLink(trunk[k],v)));
  for(let k=1;k<direct.path.length;k++){
    const link=streetLink(direct.path[k-1],direct.path[k]);
    if(!trunkLinks.has(link))continue;
    closed.add(link);
    const detour=net.route(i,j,walking,closed);
    if(detour&&!detour.blocked&&detour.length>direct.length)return detour;
    closed.delete(link);
  }
  return direct;
}
export function localStreet(G,p,a,list,to){
  const i=sectors.indexOf(list[a.site??0]?.kind),j=sectors.indexOf(list[to]?.kind);
  if(i<0||j<0||i===j)return;
  const q=G.W.provinces[p];
  distributeScenes(G.W.provinces);
  const net=network(aerialPlan(terrainType(q),mirrorScene(q)));
  return columnRoute(net,i,j,a,G.S.boroughs?.[p]?.works,G.S.fronts?.[p]);
}
