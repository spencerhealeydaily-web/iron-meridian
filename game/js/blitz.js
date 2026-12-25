// A short burst on the approach. The gate and urban phases use normal rules.
import {UNITS,PACE,FUEL} from './data.js';
import {armyMobility,moveMul} from './terrain.js';
export const burstPace=1.45;
export const burstFuel=1.75;
export const burstEffort=3;
export const burstLimit=84;
export const burstHours=a=>Math.max(0,Math.floor((burstLimit-Math.max(0,...a.u.map(u=>u.exertion||0)))/burstEffort));
export const burstCost=a=>a.u.reduce((n,u)=>n+(FUEL[UNITS[u.t].cls]||0),0)*PACE*burstFuel;
export function burstProblem(G,a,path){
  if(armyMobility(a)!=='vehicle'||!a.u.every(u=>UNITS[u.t].cls==='hard'))return 'Requires an armored formation without foot troops';
  if((a.sup??1)<.65)return 'Supply below 65%';
  if(!burstHours(a))return 'Fatigue limit reached';
  if(G.S.nations[a.o].oil<burstCost(a))return 'Insufficient fuel for the next hour';
  let from=a.loc;
  for(const p of path){
    const edge=G.W.edges[from].find(e=>e.to===p);
    if(!edge||edge.sea||edge.blown||edge.mv?.mountain||moveMul(edge,'vehicle',G.S.nations[a.o],a)<.7)
      return 'Needs an open land route without steep or damaged crossings';
    from=p;
  }
  return null;
}
export function burstEstimate(days,a){
  const hours=days*24;
  return (hours-Math.min(hours/burstPace,burstHours(a))*(burstPace-1))/24;
}
