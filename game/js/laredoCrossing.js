// Aggregate campaign crossing. Never infer access from the illustrated roads.
import {bkey} from './bridges.js';
import {blockReason} from './terrain.js';
import {marchPlan} from './march.js';

export const laredo=Object.freeze({
  id:94, key:bkey(994,996), north:994, south:996,
  lon:-99.5, lat:27.5, closeHour:1, restoreHour:3
});

// Pass the last observed status to label the reopening transition. The campaign
// persists bridge damage itself, so a fresh view of a repaired bridge is open.
export function laredoPreview(G,army,previousStatus){
  const {north,south,id}=laredo;
  const from=army.loc;
  if(from!==north && from!==south)throw Error('Expected a Laredo approach');
  const to=from===north?south:north;
  const edge=G.W.edges[from].find(e=>e.to===to && e.terr?.cross?.includes(id));
  const crossing=G.W.terrain.crossings[id];
  if(!edge || !crossing?.road || crossing.n!=='Laredo bridges')throw Error('Check Laredo crossing data');
  const status=edge.blown?'closed':previousStatus==='closed'?'restored':'open';
  const plan=marchPlan(G,[army],to);
  const item=plan.items[0];
  return {id,status,from,to,x:crossing.x,y:crossing.y,
    reason:blockReason(G.W,army,from,edge)?.msg ?? item.why?.short ?? null,
    path:item.path,wars:plan.wars};
}
