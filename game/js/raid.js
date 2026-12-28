import {areaGoal} from './territory.js';
import {sectors} from './strongpoints.js';
// A limited patrol objective in the abstract campaign simulation. Raid parties
// participate in normal contact and movement, but cannot claim capture areas.
export const RAID_HOURS=4;
export function raidOriginProblem(G,a,p){
  const {S,W}=G;
  if(a.loc>=W.P||S.prov.o[a.loc]!==a.o||S.fronts[a.loc]||a.path.length||a.march)
    return 'Raid needs a stationary formation in a secure home province';
  if((a.sup??1)<.5)return 'Raid needs at least 50% supply';
  if(!W.edges[a.loc].some(e=>e.to===p&&!e.sea))return 'Raid is a limited neighboring land operation';
  return null;
}
export function occupyProblem(G,list,p){
  const {S}=G, f=S.fronts[p],o=S.player;
  if(!G.atWar(o,S.prov.o[p]))return 'Occupy requires an existing war and secured local control';
  if(!f||f.controller!==o||f.sites.some(s=>s.contested||s.by!=null))return 'Secure required areas and resolve contested positions first';
  if(f.cityRules===1){
    const held=f.sites.filter(s=>s.owner===o||f.support?.includes(s.owner));
    if(!held.some(s=>s.kind==='city')||!held.some(s=>s.kind==='transport')||held.filter(s=>sectors.includes(s.kind)).length<areaGoal(f))
      return 'Secure the gate, Capitol and required areas first';
  }
  if(!list.some(a=>(a.sup??1)>=.5&&a.u.length))return 'Garrison needs at least one supplied formation (50%+)';
  return null;
}
