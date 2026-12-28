import assert from 'node:assert/strict';
import {borderFixture} from './attackFixture.mjs';
import {declareWar,makeG,tick,armyDomain,transfer,splitArmy,canMerge} from '../game/js/sim.js';
import {newArmy,packState,unpackState} from '../game/js/state.js';
import {optionsFor} from '../game/js/fieldOrders.js';
import {sites,newFront,tickFronts,areaGoal} from '../game/js/territory.js';
import {startAssault,activeAssaults,checkAssaults,updateAssaults,withdrawAssault} from '../game/js/assault.js';
import {RAID_HOURS} from '../game/js/raid.js';
import {sectors} from '../game/js/strongpoints.js';

const scenario=()=>{
  const f=borderFixture();
  const {G,S,W,p,o,mex,a,dest}=f;
  const order=(kind)=>optionsFor(G,[a],dest,S.fronts[dest]?.sites||sites(G,dest)).find(x=>x.id===kind);
  const expected=kind=>({kind,routes:[{id:a.id,from:p,path:[dest]}]});
  const step=(g)=>{g.S.t++;checkAssaults(g);tickFronts(g,armyDomain,transfer);updateAssaults(g);};
  return {...f,order,expected,step};
};
{
  const {G,S,W,p,o,mex,a,dest,order,expected,step}=scenario();
  const before=JSON.stringify(S);
  assert.equal(order('raid').reason,null);assert.ok(JSON.stringify(S)===before);
  assert.match(order('occupy').reason,/existing war/);
  assert.equal(startAssault(G,[a],dest,mex,expected('raid')).ok,false);
  declareWar(G,o,mex,'Game regression');
  assert.match(order('occupy').reason,/Secure required/);
  const begun=startAssault(G,[a],dest,mex,expected('raid'));assert.ok(begun.ok,begun.msg);
  const r=begun.record;assert.equal(a.raid,r.id);
  assert.equal(splitArmy(G,a,[0]),null);
  const other=newArmy(S,o,p,['infantry']);assert.equal(canMerge(other,a,G),false);assert.equal(canMerge(a,other,G),false);
  S.armies=S.armies.filter(x=>x!==other);
  a.prog=W.edges[p].find(e=>e.to===dest).km-1;tick(G);
  assert.equal(a.loc,dest);assert.equal(r.raid.contact,1);
  assert.equal(S.prov.o[dest],mex);assert.ok(!S.fronts[dest]||S.fronts[dest].sites.every(x=>x.owner===mex));
  for(let i=1;i<RAID_HOURS;i++)step(G);
  assert.ok(r.raid.returning);assert.equal(a.path.at(-1),p);
  assert.equal(S.prov.o[dest],mex);assert.ok(!S.fronts[dest]||S.fronts[dest].sites.every(x=>x.owner===mex));
  const restored=makeG(W,await unpackState(await packState(S))),rs=restored.S;
  const raid=activeAssaults(rs)[0],army=rs.armies.find(x=>x.id===a.id);
  assert.equal(army.raid,raid.id);assert.ok(raid.raid.returning);
  // A normal return crossing is resolved by the regular movement tick.
  army.prog=W.edges[dest].find(e=>e.to===p).km-1;tick(restored);
  assert.equal(army.loc,p);assert.equal(army.raid,undefined);assert.equal(activeAssaults(rs).length,0);
  assert.equal(rs.prov.o[dest],mex);
  assert.equal(rs.missionReports.filter(x=>x.objective.startsWith('Raid #')).length,1);
  updateAssaults(restored);assert.equal(rs.missionReports.filter(x=>x.objective.startsWith('Raid #')).length,1);
  console.log('Limited raid preview, explicit approval, no capture, automatic return, save and single report passed');
}
{
  const {G,S,W,o,mex,a,dest,order,expected,step}=scenario();declareWar(G,o,mex,'Game regression');
  // A garrison may only be sent to an already controlled, quiet front.
  const f=S.fronts[dest]=newFront(G,dest);f.controller=o;S.prov.occBy[dest]=o;
  for(const s of f.sites.filter(s=>sectors.includes(s.kind)).slice(0,areaGoal(f)))s.owner=o;
  for(const s of f.sites.filter(x=>['city','transport'].includes(x.kind)))s.owner=o;
  assert.equal(order('occupy').reason,null);
  const gate=f.sites.find(s=>s.kind==='transport');gate.contested=true;assert.ok(order('occupy').reason);
  gate.contested=false;gate.owner=mex;assert.match(order('occupy').reason,/gate/);gate.owner=o;a.sup=.2;assert.match(order('occupy').reason,/Garrison/);a.sup=1;
  const started=startAssault(G,[a],dest,mex,expected('occupy'));assert.ok(started.ok,started.msg);
  assert.equal(a.priority.i,f.sites.findIndex(s=>s.kind==='city'));
  assert.equal(S.prov.o[dest],mex);assert.equal(started.record.kind,'occupy');
  console.log('Occupation secured-control requirement, supply requirement and garrison authorization passed');
}

{
  const {G,S,W,o,mex,a,p,dest,order,expected,step}=scenario();declareWar(G,o,mex,'Game regression');
  const started=startAssault(G,[a],dest,mex,expected('raid'));assert.ok(started.ok,started.msg);
  a.prog=W.edges[p].find(e=>e.to===dest).km-1;tick(G);
  // An existing partial occupation cannot be completed by raid-only forces.
  const f=S.fronts[dest]=newFront(G,dest);f.controller=o;S.prov.occBy[dest]=o;
  for(const s of f.sites.filter(s=>sectors.includes(s.kind)))s.owner=o;
  f.timer=5;
  // Simulate a lost return corridor for this fixture: all neighboring land
  // is hostile. No teleport, no capture contribution, and retry on relief.
  const neighbors=W.edges[dest].filter(e=>e.to<W.P).map(e=>e.to);
  const owners=neighbors.map(q=>S.prov.o[q]);
  for(const q of neighbors)S.prov.o[q]=mex;
  for(let i=0;i<RAID_HOURS+2;i++)step(G);
  assert.equal(S.prov.o[dest],mex);assert.equal(a.loc,dest);assert.equal(a.raid,started.record.id);
  assert.equal(f.timer,0);assert.match(started.record.progress,/Return route blocked/);
  for(const [i,q] of neighbors.entries())S.prov.o[q]=owners[i];
  step(G);assert.equal(a.path.at(-1),p);assert.equal(S.prov.o[dest],mex);
  console.log('Raid cannot consolidate captured areas; blocked return recovers when route reopens');
}
