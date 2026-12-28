import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildWorld,createGame,newArmy,packState,unpackState} from '../game/js/state.js';
import {makeG,declareWar,transfer,makePeace,tick} from '../game/js/sim.js';
const W=buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json',import.meta.url))));
const S=createGame(W,'USA',678),G=makeG(W,S),o=S.player,m=W.cidx.MEX;
const p=W.provinces.find(q=>q.n==='Texas').id,q=W.edges[p].find(e=>S.prov.o[e.to]===m).to;
import {borough,orderPlot,changeJob,effectiveLevel,settle} from '../game/js/borough.js';
import {cityPlan} from '../game/js/cityplan.js';
import {terrainType,distributeScenes} from '../game/js/aerialPlans.js';
import {mirrorScene} from '../game/js/regionArt.js';
distributeScenes(W.provinces);
const layouts=new Set();
for(const name of ['Texas','Pennsylvania','Massachusetts']){
  const province=W.provinces.find(x=>x.n===name),id=province.id;
  const layout=()=>JSON.stringify([terrainType(province),mirrorScene(province),cityPlan(province).graph.roads]);
  const before=layout();layouts.add(before);
  const city=borough(S,id,1000,province),hospital=city.plots.findIndex(x=>x.id===8);
  const stock=[...city.stock],index=city.plots.findIndex(x=>x.id===1);
  assert.equal(orderPlot(S,id,index,1,1000),undefined);
  changeJob(S,id,'cancel',1000);assert.deepEqual(city.stock,stock);
  assert.equal(orderPlot(S,id,hospital,8,1000),undefined);
  assert.deepEqual(city.stock,stock.map((n,k)=>n-city.job.cost[k]));
  settle(city,city.job.end-1000);
  const copy=await unpackState(await packState(S)),loaded=copy.boroughs[id];
  assert.deepEqual(loaded.stock,city.stock);
  const end=loaded.job.end;
  assert.equal(effectiveLevel(loaded,8),1);
  settle(loaded,end);assert.equal(effectiveLevel(loaded,8),2);
  const paid=[...loaded.stock];settle(loaded,end);assert.deepEqual(loaded.stock,paid);
  const game=makeG(W,copy);declareWar(game,o,m);transfer(game,id,m);
  assert.equal(copy.prov.o[id],m);
  assert.equal(layout(),before);assert.equal(effectiveLevel(loaded,8),2);
}
assert.equal(layouts.size,3);
console.log('Three city layouts, upgrade, cancellation, single payment, reload and capture passed');
const {newFront,sites,captureGoal}=await import('../game/js/territory.js');
for(const classicCapture of [true,false]){
  const C=createGame(W,'USA',678,{classicCapture}),session=makeG(W,C);
  const initial=newFront(session,p);
  assert.equal(initial.cityRules,classicCapture?0:1);
  assert.equal(sites(session,p).some(s=>s.kind==='depot'),!classicCapture);
  declareWar(session,m,o);newArmy(C,m,p,['infantry']);C.prov.occBy[p]=m;
  C.fronts[p]=initial;
  const restored=makeG(W,await unpackState(await packState(C)));
  assert.equal(restored.S.fronts[p].cityRules,initial.cityRules);
  assert.equal(captureGoal(restored.S,p),captureGoal(C,p));
  assert.equal(newFront(restored,q).cityRules,initial.cityRules);
}
