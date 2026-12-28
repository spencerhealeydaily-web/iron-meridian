// A key denotes the same position before, during and after an assault.
// The gate is separate from the twelve construction parcels.
export const sectors=['city','military','depot','ward3','economy','ward5','ward6','ward7','ward8','ward9','ward10','ward11','transport'];
export const titles=['Capitol','Garrison','Depot','Courtyard','Market','Mill yard','North fields','West fields','West edge','East edge','South fields','East fields','City gate'];
export const defenses={
  fortress:{name:'Fortress',cost:[0,60,100,75,50],strength:36,detail:'Garrison takes 55% less damage for 36 hours of fighting.'},
  bunker:{name:'Bunker',cost:[0,0,40,25,10],strength:12,detail:'Garrison takes 35% less damage for 12 hours of fighting.'},
  block:{name:'Roadblock',cost:[0,32,18,0,5],strength:4,detail:'Delays hostile movement and control for 4 hours. Engineers clear it twice as fast.'},
  trap:{name:'Trap',cost:[0,12,0,16,8],strength:1,detail:'Disrupts the first hostile column for 3 hours. Engineers disarm it.'}
};

export function endurance(type,old){
  return defenses[type].strength+(type==='bunker'?6*((old?.tier||1)-1):0);
}
export function prepare(S,p,kind,type,owner=S.player) {
  const city=S.boroughs?.[p];
  if(!city || S.prov.o[p]!==owner || S.fronts?.[p])return 'Prepare defenses before an attack.';
  if(!sectors.includes(kind))return 'Select a city position.';
  const works=city.works??={},old=works[kind];
  if(type==='remove') {delete works[kind];return;}
  if(type==='reinforce'){
    if(old?.type!=='bunker'||old.tier>=3)return 'Select a bunker below level 3.';
    if(old.hp!==endurance('bunker',old))return 'Repair this bunker first.';
    const cost=workCost(type,old);
    if(cost.some((n,i)=>city.stock[i]<n))return 'Insufficient city resources.';
    city.stock=city.stock.map((n,i)=>n-cost[i]);
    old.tier=(old.tier||1)+1;
    old.hp=endurance('bunker',old);
    return;
  }
  if(!Object.hasOwn(defenses,type))return 'Unknown defense.';
  if(old && (old.type!==type || old.hp>=endurance(type,old)))return 'Position occupied.';
  if(!old && Object.keys(works).length>=4)return 'All four defensive positions are in use.';
  const cost=workCost(type,old);
  if(cost.some((n,i)=>city.stock[i]<n))return 'Insufficient city resources.';
  city.stock=city.stock.map((n,i)=>n-cost[i]);
  works[kind]={...old,type,hp:endurance(type,old)};
}
export function workCost(type,old) {
  if(type==='reinforce')return (old.tier||1)===1?[0,10,55,35,15]:[0,20,80,55,25];
  const d=defenses[type];
  return d.cost.map(n=>Math.ceil(n*(old?(endurance(type,old)-old.hp)/d.strength:1)));
}
// Capacity uses whole campaign unit counters, shared across all formations at the position.
// City formations can reinforce without unlimited combined firepower.
export const stackLimit=12;
export const stackFireFactor=(units=1)=>Math.min(1,stackLimit/Math.max(1,units));
export function bunkerCapacity(work) {
  if(!work || work.hp<=0)return 0;
  return work.type==='fortress'?12:work.type==='bunker'?4+2*((work.tier||1)-1):0;
}
export function bunker(S,p,site,side) {
  return site && site.owner===side && S.prov.o[p]===side &&
    ['bunker','fortress'].includes(S.boroughs?.[p]?.works?.[site.kind]?.type);
}

// Once per simulated hour per position, independent of stack or unit count.
// Check both the current site and the last stretch of a local approach.
export function resolveWorks(G,p,f,troops) {
  const {S}=G,works=S.boroughs?.[p]?.works;
  f.delayed=[];
  if(!works)return;
  for(const [kind,work] of Object.entries(works)) {
    const i=f.sites.findIndex(s=>s.kind===kind);
    if(i<0 || f.sites[i].owner!==f.owner)continue;
    const hostile=troops.filter(a=>G.atWar(a.o,f.owner) &&
      (a.march?a.march.to===i && a.march.progress>=.5:(a.site??0)===i));
    if(!hostile.length)continue;
    const engineer=hostile.find(a=>a.u.some(u=>u.t==='engineer'));
    if(work.type==='block') {
      f.delayed.push(i);
      work.hp-=engineer?2:1;
    } else if(work.type==='trap') {
      if(!engineer) hostile[0].disruptedUntil=S.t+3;
      f.incident={kind,at:S.t,message:engineer?'Trap disarmed':'Column disrupted for 3 h'};
      work.hp=0;
    }
    if(work.hp<=0)delete works[kind];
  }
}
export function wearBunker(S,p,site) {
  if(!site.contested || !bunker(S,p,site,site.owner))return;
  const works=S.boroughs[p].works;
  if(--works[site.kind].hp<=0)delete works[site.kind];
}
