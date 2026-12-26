import assert from 'node:assert/strict';
import {borderFixture} from './attackFixture.mjs';
import {declareWar,makeG,makePeace,tick,armyDomain,transfer,allied} from '../game/js/sim.js';
import {newArmy,packState,unpackState} from '../game/js/state.js';
import {optionsFor} from '../game/js/fieldOrders.js';
import {sites,tickFronts} from '../game/js/territory.js';
import {startAssault,orderSummary,activeAssaults,updateAssaults,checkAssaults,withdrawAssault} from '../game/js/assault.js';
import {corridorForecast,CONTAINMENT,siegeSupplyFactor} from '../game/js/containment.js';
import {dailySupply} from '../game/js/supply.js';

for (const kind of ['encircle','siege']) {
  const {G,S,W,p,dest,o,mex,a}=borderFixture();
  const choices=()=>optionsFor(G,[a],dest,S.fronts[dest]?.sites||sites(G,dest));
  const order=()=>choices().find(x=>x.id===kind);
  const before=JSON.stringify(S);
  assert.equal(order().reason,null);
  assert.equal(order().corridor.open,true);
  assert.ok(JSON.stringify(S)===before,'Preview must not change save state');
  assert.match(orderSummary(G,dest,order()).objective,/corridor available/);
  assert.equal(startAssault(G,[a],dest,mex,{kind,routes:[{id:a.id,from:p,path:[dest]}]}).ok,false,'War approval required');
  declareWar(G,o,mex,'Containment regression');
  const openOrder=order();
  // Simulate control change across the existing province graph, not a magic
  // count of surrounding units. Every land route loses its friendly source.
  const neighbors=W.edges[dest].map(e=>e.to).filter(q=>q<W.P&&S.prov.o[q]===mex);
  assert.ok(neighbors.length>0);
  for(const q of neighbors)S.prov.o[q]=o;
  S.armies=S.armies.filter(x=>x===a||!neighbors.includes(x.loc));
  assert.equal(order().corridor.open,false);
  assert.match(orderSummary(G,dest,order()).objective,/No external supply corridor/);
  const expected={kind,routes:[{id:a.id,from:p,path:[dest]}],corridor:openOrder.corridor};
  assert.equal(startAssault(G,[a],dest,mex,expected).ok,false,'Stale corridor forecast must be reviewed');
  expected.corridor=order().corridor;
  const started=startAssault(G,[a],dest,mex,expected);
  assert.ok(started.ok,started.msg);assert.equal(a.priority.containment,started.record.id);
  // Exercise movement into the actual city gate.
  a.prog=W.edges[p].find(e=>e.to===dest).km-1;
  tick(G);assert.equal(a.loc,dest);assert.equal(a.priority.p,dest);
  const front=S.fronts[dest],gate=front.sites.findIndex(s=>s.kind==='transport');
  assert.equal(a.site,gate);
  function step(g) {g.S.t++;tickFronts(g,armyDomain,transfer);updateAssaults(g);}
  for(let i=0;i<60;i++)step(G);
  const r=started.record;
  assert.equal(front.sites[gate].owner,o);
  assert.equal(S.prov.o[dest],mex,'Containment must never annex');
  assert.equal(front.sites.filter(s=>s.owner===o).length,1,'Only the gate is held');
  assert.equal(activeAssaults(S).length,1);
  assert.ok(r.containment.isolated>=CONTAINMENT.isolateHours);
  if(kind==='siege'){
    assert.ok(r.containment.pressure>=99.9);
    assert.ok(r.containment.strain>0);
    assert.ok(siegeSupplyFactor(S,dest,mex)<.5);
    const guard=newArmy(S,mex,dest,['infantry']);guard.site=front.sites.findIndex(s=>s.kind==='city');
    dailySupply(G,allied,(x,q)=>false);
    assert.ok(guard.sup<.5,'Siege affects defender supply');
    S.armies=S.armies.filter(x=>x!==guard);
    a.sup=1;
  } else assert.equal(r.phase,'Encirclement maintained');
  // Repeated render/summary updates cannot accumulate pressure/time.
  const old=r.containment.isolated;updateAssaults(G);assert.equal(r.containment.isolated,old);
  const restored=makeG(W,await unpackState(await packState(S)));
  const sr=activeAssaults(restored.S)[0],army=restored.S.armies.find(x=>x.id===a.id);
  assert.equal(sr.containment.isolated,old);assert.equal(army.priority.containment,sr.id);
  // Restore the external corridor. Relief changes forecast and containment.
  for(const q of neighbors)restored.S.prov.o[q]=mex;
  assert.equal(corridorForecast(restored,dest).open,true);
  step(restored);
  assert.equal(sr.containment.isolated,0);
  assert.equal(sr.phase,'Corridor open · relief possible');
  if(kind==='siege') {
    assert.ok(sr.containment.pressure<100);
    for(let i=0;i<CONTAINMENT.isolateHours+1;i++)step(restored);
    assert.ok(sr.containment.pressure<1e-6);
    assert.ok(siegeSupplyFactor(restored.S,dest,mex)>.99);
  }
  for(const q of neighbors)restored.S.prov.o[q]=o;
  army.sup=.2;step(restored);
  assert.equal(sr.phase,'Supply shortfall');assert.equal(sr.containment.isolated,0);
  assert.equal(restored.S.prov.o[dest],mex);
  assert.ok(withdrawAssault(restored,sr.id).ok);
  assert.equal(activeAssaults(restored.S).length,0);
  assert.equal(army.priority,null);
  assert.equal(restored.S.missionReports.filter(x=>x.objective.startsWith(kind==='siege'?'Siege #':'Encirclement #')).length,1);
  console.log(kind,'preview, isolation, saved gate hold, corridor relief, supply and withdrawal passed');
}
