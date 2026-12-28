import assert from 'node:assert/strict';
import {borderFixture} from './attackFixture.mjs';
import {declareWar,moveArmy,tick,armyDomain,transfer,makeG} from '../game/js/sim.js';
import {tickFronts,holdHours} from '../game/js/territory.js';
import {packState,unpackState} from '../game/js/state.js';
import {fieldForecast} from '../game/js/fieldOrders.js';
const {W,S,G,o,mex,p,dest,a,preview}=borderFixture();
const snapshot=()=>JSON.stringify([S.t,S.seed,S.nations[o],S.wars,S.treaties,S.fronts,a]);
for(const atWar of [false,true]){
  if(atWar)declareWar(G,o,mex,'Border fixture');
  const before=snapshot();
  for(let i=0;i<3;i++){
    const order=preview();
    assert.deepEqual(order.plan.wars,atWar?[]:[mex]);
    assert.deepEqual(order.plan.reachable[0].path,[dest]);
    assert.ok(fieldForecast(G,order).length>0);
  }
  assert.equal(snapshot()===before,true,'preview must be free of campaign effects');
}
const gate=preview().site;
assert.ok(moveArmy(G,a,dest).ok);
for(let i=0;i<250&&a.loc===p;i++)tick(G);
assert.equal(a.loc,dest);
assert.equal(a.site,gate);
assert.equal(S.fronts[dest].sites[gate].kind,'transport');
assert.equal(S.prov.o[dest],mex);
const saved=await unpackState(await packState(S));
const resumed=makeG(W,saved);
const f=()=>saved.fronts[dest];
assert.ok(f());
for(let i=0;i<240&&f();i++){
  const timer=f().timer,required=holdHours(f());
  saved.t++;
  tickFronts(resumed,armyDomain,transfer);
  if(!f())assert.equal(timer,required-1);
  else assert.equal(saved.prov.o[dest],mex);
}
assert.equal(saved.prov.o[dest],o);
console.log('AT-01 · Peace, war, march, gate, resumed city control and transfer passed');

// Defended crossing. Start one kilometre short to isolate the arrival tick.
import {newArmy} from '../game/js/state.js';
{
  const {W,S,G,o,mex,p,dest,a,preview}=borderFixture();
  declareWar(G,o,mex,'Gate test');
  const guard=newArmy(S,mex,dest,['infantry']);
  guard.site=preview().site;
  guard.priority={p:dest,i:guard.site};
  assert.ok(moveArmy(G,a,dest).ok);
  a.prog=W.edges[p].find(e=>e.to===dest).km-1;
  const hp=guard.u[0].hp;
  tick(G);
  assert.equal(a.loc,dest);
  assert.equal(a.site,guard.site);
  assert.ok(guard.u.length===0||guard.u[0].hp<hp);
  assert.equal(S.prov.o[dest],mex);
  assert.equal(S.fronts[dest].timer,0);
}

import {startAssault,activeAssaults,updateAssaults,withdrawAssault,checkAssaults} from '../game/js/assault.js';
import {makePeace} from '../game/js/sim.js';
{
  const {S,G,W,o,mex,p,dest,a,preview}=borderFixture();
  assert.deepEqual(activeAssaults(S),[]);
  const expected={routes:[{id:a.id,from:p,path:[dest]}]};
  const issue=()=>startAssault(G,[a],dest,mex,expected);
  assert.equal(issue().ok,false);
  declareWar(G,o,mex,'Assault contract');
  assert.equal(startAssault(G,[a],dest,mex,{routes:[]}).ok,false);
  assert.deepEqual(a.path,[]);
  const order=issue();
  assert.ok(order.ok,order.msg);
  assert.equal(issue().ok,false);
  assert.equal(S.assaults.length,1);
  assert.equal(a.priority,null);
  const old=S.assaults[0];
  assert.ok(withdrawAssault(G,old.id).ok);
  assert.deepEqual(a.path,[]);
  assert.ok(!withdrawAssault(G,old.id).ok);
  assert.ok(issue().ok);
  makePeace(G,o,mex);
  checkAssaults(G);
  assert.equal(activeAssaults(S).length,0);
  assert.deepEqual(a.path,[]);
  assert.equal(S.missionReports.length,2);
}
{
  const {S,G,W,o,mex,p,dest,a}=borderFixture();
  declareWar(G,o,mex,'Saved assault');
  const r=startAssault(G,[a],dest,mex,{routes:[{id:a.id,from:p,path:[dest]}]});
  assert.ok(r.ok,r.msg);
  a.prog=W.edges[p].find(e=>e.to===dest).km-1;
  tick(G);
  assert.equal(a.loc,dest);
  assert.ok(activeAssaults(S)[0].progress);
  const save=await unpackState(await packState(S)),restored=makeG(W,save);
  assert.equal(save.assaults[0].commander,r.record.commander);
  for(let i=0;i<240&&activeAssaults(save).length;i++){
    save.t++;tickFronts(restored,armyDomain,transfer);updateAssaults(restored);
  }
  updateAssaults(restored);
  assert.equal(save.prov.o[dest],o);
  assert.equal(save.missionReports.filter(x=>x.objective.startsWith('Assault #')).length,1);
  assert.equal(save.assaults[0].result,'Province secured');
  assert.ok(save.assaults[0].events.some(e=>e.phase==='Occupation'));
  for(const phase of ['Outskirts','Urban combat','Occupation'])assert.ok(save.assaults[0].events.some(e=>e.phase===phase),phase);
}
console.log('Authorized assault, duplicate rejection, cancellation, peace and single saved outcome passed');

import {orderSummary} from '../game/js/assault.js';
import {recordReport} from '../game/js/recon.js';
{
  const {G,S,mex,dest,preview}=borderFixture();
  const visible=()=>({forecast:fieldForecast(G,preview()),summary:orderSummary(G,dest,preview())});
  const before=visible();
  newArmy(S,mex,dest,['infantry','armor','armor']);
  assert.deepEqual(visible(),before,'Unobserved stack changed the forecast');
  recordReport(S,{at:0,p:dest,source:'Flight one',count:1,summary:'One observed unit'});
  S.t=2;
  recordReport(S,{at:2,p:dest,source:'Flight two',count:4,summary:'Four observed units'});
  const recent=visible();
  assert.match(recent.summary.conflict,/Reports differ/);
  assert.match(recent.summary.prior,/Flight one/);
  assert.equal(recent.summary.exposure,'High');
  newArmy(S,mex,dest,['infantry']);
  assert.deepEqual(visible(),recent);
  S.t=15;
  assert.equal(visible().summary.exposure,'Unknown');
  S.t=60;
  assert.ok(!visible().summary.observation.includes('Four observed'));
}

// With every land crossing destroyed, the order must fail for either side.
// No sea lane in this fixture, so a ship cannot hide a routing error.
import {findPath} from '../game/js/sim.js';
{
  const {G,S,W,p,dest,o,mex}=borderFixture();
  declareWar(G,o,mex,'Crossing test');
  for(const [from,to,side] of [[p,dest,o],[dest,p,mex]]){
    const tank=newArmy(S,side,from,['armor']);
    const foot=newArmy(S,side,from,['infantry']);
    const edges=W.edges[from];
    const crossing=edges.find(e=>e.to===to);
    W.edges[from]=[{...crossing,blown:true,mv:{...crossing.mv,big:true,riverX:true}}];
    assert.equal(findPath(G,tank,to,{noSea:true}),null);
    assert.deepEqual(findPath(G,foot,to,{noSea:true}),[to]);
    W.edges[from]=edges;
  }
}
console.log('Closed terrain in both directions blocks vehicles and permits infantry');

import {borough} from '../game/js/borough.js';
import {prepare} from '../game/js/strongpoints.js';
{
  const {S,G,W,o,mex,p,dest,a}=borderFixture();
  declareWar(G,o,mex,'Phase interruptions');
  S.player=mex;borough(S,dest,1000);assert.equal(prepare(S,dest,'transport','block'),undefined);S.player=o;
  const result=startAssault(G,[a],dest,mex,{routes:[{id:a.id,from:p,path:[dest]}]});
  assert.ok(result.ok,result.msg);
  const r=result.record;assert.equal(r.phase,'Approach');
  a.prog=W.edges[p].find(e=>e.to===dest).km-1;tick(G);
  assert.equal(r.phase,'Outskirts');assert.match(r.phaseDetail,/delay/);
  assert.equal(S.prov.o[dest],mex);assert.equal(S.fronts[dest].timer,0);
  const f=S.fronts[dest],gate=f.sites.find(x=>x.kind==='transport');
  // Exercise the existing local resolver until its hold clock starts.
  for(let i=0;i<240&&r.phase!=='Occupation';i++){
    S.t++;tickFronts(G,armyDomain,transfer);updateAssaults(G);
  }
  assert.equal(r.phase,'Occupation');assert.ok(f.timer>0);assert.equal(S.prov.o[dest],mex);
  // An interrupted hold resets the existing timer; it cannot trigger a second
  // capture point or an early transfer. A recaptured gate returns to Outskirts.
  gate.owner=mex;f.timer=0;updateAssaults(G);assert.equal(r.phase,'Outskirts');
  assert.equal(S.prov.o[dest],mex);
  assert.ok(withdrawAssault(G,r.id).ok);assert.equal(r.phase,'Withdrawal');
  assert.equal(a.loc,dest);assert.equal(a.path.at(-1),p);
  assert.equal(S.missionReports.filter(x=>x.objective.startsWith('Assault #')).length,1);
}
console.log('Campaign phase transitions, defended entry, interrupted occupation and non-teleporting retreat passed');
