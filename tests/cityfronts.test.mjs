import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cityPlan} from '../game/js/cityplan.js';
import {buildWorld,createGame,packState,unpackState,setB,newArmy} from '../game/js/state.js';
import {makeG,declareWar,armyDomain,transfer} from '../game/js/sim.js';
import {sites,tickFronts,refreshSites} from '../game/js/territory.js';
import {BUILDINGS} from '../game/js/data.js';
const W=buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json',import.meta.url))));
const S=createGame(W,'USA',81),G=makeG(W,S);
const seed=S.seed;
for(let p=0;p<W.P;p++) {
  const q=W.provinces[p],list=sites(G,p),plan=cityPlan(q),pts=plan.points(list);
  assert.equal(new Set(pts).size,list.length,q.n);
  for(const k of Object.keys(BUILDINGS)) assert.ok(pts.preview(k),q.n+' '+k);
  for(let i=1;i<pts.length;i++) assert.ok(pts.network.paths[0][i].length,q.n);
  const inverse=cityPlan(q).points(list.slice().reverse());
  assert.deepEqual(inverse.slice().reverse(),pts.slice());
}
assert.equal(S.seed,seed);
console.log(W.P,'land interiors have stable locations, reachable sites and construction parcels');
