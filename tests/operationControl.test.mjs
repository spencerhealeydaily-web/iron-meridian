import assert from 'node:assert/strict';
import {borderFixture} from './attackFixture.mjs';
import {newArmy,packState,unpackState} from '../game/js/state.js';
import {declareWar,makeG,tick,armyDomain} from '../game/js/sim.js';
import {optionsFor} from '../game/js/fieldOrders.js';
import {sites,tickFronts} from '../game/js/territory.js';
import {startAssault,setOperationLevel,setOperationLimit,reinforceAssault,decideOperation,checkAssaults,updateAssaults} from '../game/js/assault.js';
import {operationHolds} from '../game/js/operationControl.js';
const {W,S,G,o,mex,p,dest,a}=borderFixture();
declareWar(G,o,mex,'Simulation test');
const pair=W.provinces.flatMap(q=>S.prov.o[q.id]===o?W.edges[q.id].filter(e=>e.to!==dest&&S.prov.o[e.to]===mex).map(e=>[q.id,e.to]):[])[0];
assert.ok(pair);
const [p2,d2]=pair;
S.armies=S.armies.filter(x=>x===a||![p,p2,dest,d2].includes(x.loc));
const b=newArmy(S,o,p2,['armor']),c=newArmy(S,o,p,['infantry']);
function authorize(x,d){
  const order=optionsFor(G,[x],d,sites(G,d)).find(x=>x.id==='attack');
  const z=startAssault(G,[x],d,S.prov.o[d],{kind:'attack',routes:order.plan.reachable.map(({a,path})=>({id:a.id,from:a.loc,path}))});
  assert.ok(z.ok,z.msg);return z.record;
}
const r=authorize(a,dest),s=authorize(b,d2);
const aPath=[...a.path],bPath=[...b.path];
assert.ok(setOperationLevel(G,r.id,'Presidential').ok);
assert.ok(setOperationLevel(G,r.id,'Tactical').ok);
assert.deepEqual(a.path,aPath);assert.deepEqual(b.path,bPath);
assert.ok(operationHolds(S,a,dest));assert.equal(operationHolds(S,b,d2),false);
assert.ok(setOperationLimit(G,r.id,'loss',25).ok);
assert.ok(setOperationLimit(G,r.id,'reinforcement','deny').ok);
assert.equal(reinforceAssault(G,r.id,c.id,true).ok,false);
assert.ok(setOperationLimit(G,r.id,'reinforcement','ask').ok);
assert.equal(reinforceAssault(G,r.id,c.id).ok,false);
assert.ok(reinforceAssault(G,r.id,c.id,true).ok);
assert.ok(r.ids.includes(c.id));assert.ok(!s.ids.includes(c.id));
// Two independent arrivals; manually set one local objective then give back authority.
a.prog=W.edges[p].find(e=>e.to===dest).km-1;
b.prog=W.edges[p2].find(e=>e.to===d2).km-1;
tick(G);
assert.equal(a.loc,dest);assert.equal(b.loc,d2);
assert.ok(S.fronts[dest]&&S.fronts[d2]);
// Secure both entry gates in the fixture, then run the normal local resolver.
// Only the delegated front selects a new local destination.
for(const [unit,d] of [[a,dest],[b,d2]]){
  const f=S.fronts[d],gate=f.sites.findIndex(x=>x.kind==='transport');
  f.sites[gate].owner=o;unit.site=gate;unit.march=null;unit.priority=null;
}
tickFronts(G,armyDomain,()=>{});
assert.equal(a.march,null);
assert.ok(b.march||b.site!==S.fronts[d2].sites.findIndex(x=>x.kind==='transport'));

a.priority={p:dest,i:0};a.march={to:0,progress:.25};
const march={...a.march};
assert.ok(setOperationLevel(G,r.id,'Operational').ok);
assert.equal(a.priority,null);assert.deepEqual(a.march,march);
const restored=makeG(W,await unpackState(await packState(S)));
const R=restored.S,rr=R.assaults.find(x=>x.id===r.id),ss=R.assaults.find(x=>x.id===s.id);
const aa=R.armies.find(x=>x.id===a.id),bb=R.armies.find(x=>x.id===b.id),cc=R.armies.find(x=>x.id===c.id);
assert.equal(rr.control.level,'Operational');assert.equal(ss.control.level,'Operational');
assert.equal(aa.priority,null);assert.deepEqual(aa.march,march);
for(const unit of [...aa.u,...cc.u])unit.hp*=.3;
checkAssaults(restored);
assert.equal(rr.control.alert.reason,'loss');
assert.equal(ss.control.alert,undefined);
const alert=rr.control.alert;
checkAssaults(restored);updateAssaults(restored);assert.equal(rr.control.alert,alert);
assert.ok(decideOperation(restored,rr.id,'delay').ok);assert.equal(alert.due,R.t+6);
assert.ok(setOperationLimit(restored,rr.id,'withdrawal','automatic').ok);
assert.ok(setOperationLevel(restored,rr.id,'Tactical').ok);
assert.equal(alert.action,'hold');
R.t+=6;checkAssaults(restored);
assert.ok(rr.control.held);assert.equal(rr.ended,undefined);assert.equal(ss.ended,undefined);
assert.ok(operationHolds(R,aa,dest));assert.equal(operationHolds(R,bb,d2),false);
assert.ok(decideOperation(restored,rr.id,'resume').ok);
assert.equal(rr.control.alert,undefined);
// Losing contact is a distinct review, not a second notice each tick.
aa.loc=p;aa.path=[];cc.loc=p;cc.path=[];
checkAssaults(restored);assert.equal(rr.control.alert.reason,'contact');
const contact=rr.control.alert;checkAssaults(restored);assert.equal(rr.control.alert,contact);
assert.ok(setOperationLevel(restored,rr.id,'Operational').ok);
assert.ok(setOperationLimit(restored,rr.id,'withdrawal','automatic').ok);
R.t=contact.due;checkAssaults(restored);assert.ok(rr.ended!=null);
assert.equal(ss.ended,undefined);
console.log('Two-front handoff, saved orders, reinforcement consent, deduplicated alerts, override, loss and contact limits passed');
