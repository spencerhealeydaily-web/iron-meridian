import assert from 'node:assert/strict';
import {borderFixture} from './attackFixture.mjs';
import {packState,unpackState} from '../game/js/state.js';
import {declareWar,makeG,armyDomain} from '../game/js/sim.js';
import {startAssault,setOperationLevel,checkAssaults} from '../game/js/assault.js';
import {operationHolds} from '../game/js/operationControl.js';
import {newFront,refreshSites,tickFronts,holdHours} from '../game/js/territory.js';
import {localSupplyConnection} from '../game/js/supply.js';

const {G,S,W,o,mex,a,dest,preview}=borderFixture();
declareWar(G,o,mex,'Regression fixture');
const routes=preview().plan.reachable.map(({a,path})=>({id:a.id,from:a.loc,path}));
const result=startAssault(G,[a],dest,mex,{kind:'attack',routes});
assert.ok(result.ok,result.msg);
const id=result.record.id;
assert.ok(setOperationLevel(G,id,'Tactical').ok);
const unit=g=>g.S.armies.find(x=>x.id===a.id);
const op=g=>g.S.assaults.find(x=>x.id===id);
const front=g=>g.S.fronts[dest];
const reload=async g=>makeG(W,await unpackState(await packState(g.S)));
function snapshot(g){
  const u=unit(g),f=front(g);
  return structuredClone({
    t:g.S.t,control:op(g).control,held:operationHolds(g.S,u,dest),
    loc:u.loc,path:u.path,prog:u.prog,site:u.site,priority:u.priority,march:u.march,
    sup:u.sup,connection:localSupplyConnection(g,u),owner:g.S.prov.o[dest],
    claimant:g.S.prov.occBy[dest],occupation:g.S.prov.occ[dest],
    timer:f?.timer,controller:f?.controller,
    districts:f?.sites.map(s=>[s.kind,s.owner,s.progress,s.by,s.contested])
  });
}
async function roundTrip(g,label){
  const before=snapshot(g),copy=await reload(g);
  assert.deepEqual(snapshot(copy),before,label);
  return copy;
}
assert.deepEqual(a.path,[dest]);
a.prog=1;
await roundTrip(G,'active strategic order');

// Stage an occupied, uncontested city. Keep a real operation record and the
// destination's district order, while controlling movement and supply inputs.
a.loc=dest;a.prog=0;a.path=[];a.sup=.34;
const f=S.fronts[dest]=newFront(G,dest);
assert.equal(f.cityRules,1);
for(const s of f.sites)s.owner=o;
S.prov.occBy[dest]=o;
a.site=f.sites.findIndex(s=>s.kind==='transport');
const city=f.sites.findIndex(s=>s.kind==='city');
a.priority={p:dest,i:city,order:'attack'};
a.march={to:city,progress:.25};
refreshSites(G,dest);
assert.equal(f.controller,o);
assert.equal(localSupplyConnection(G,a).external,1);
assert.ok(operationHolds(S,a,dest));
await roundTrip(G,'manual priority and march');
assert.ok(setOperationLevel(G,id,'Operational').ok);
assert.equal(a.priority,null);
assert.deepEqual(a.march,{to:city,progress:.25});
assert.equal(operationHolds(S,a,dest),false);
checkAssaults(G);
assert.equal(op(G).control.alert.reason,'supply');
const copy=await roundTrip(G,'delegated march and pending supply review');
for(const g of [G,copy]){
  const alert=op(g).control.alert;
  assert.equal(alert.due,g.S.t+6);
  g.S.t=alert.due-1;checkAssaults(g);
  assert.equal(operationHolds(g.S,unit(g),dest),false);
  g.S.t++;checkAssaults(g);
  assert.equal(operationHolds(g.S,unit(g),dest),true);
  assert.equal(op(g).control.alert,alert);
}
assert.deepEqual(snapshot(copy),snapshot(G));
await roundTrip(G,'resolved supply hold');
console.log('BE-2 PASS | path, tactical march, delegation and supply hold through reload');

// Observe transfer requests without applying ownership changes.
function step(g){
  const events=[];
  g.S.t++;
  tickFronts(g,armyDomain,(_,p,side)=>events.push([p,side]));
  return events;
}
a.march=null;a.site=city;a.sup=1;
f.timer=holdHours(f)-1;
refreshSites(G,dest);
const last=await roundTrip(G,'one hour before transfer');
const interrupted=await reload(last);
for(const g of [G,last])assert.deepEqual(step(g),[[dest,o]]);
assert.deepEqual(snapshot(last),snapshot(G));
const gate=front(interrupted).sites.find(s=>s.kind==='transport');
gate.owner=mex;
assert.equal(localSupplyConnection(interrupted,unit(interrupted)).external,.25);
assert.deepEqual(step(interrupted),[]);
assert.equal(front(interrupted).timer,0);
assert.equal(interrupted.S.prov.o[dest],mex);
await roundTrip(interrupted,'lost gate');
console.log('BE-2 PASS | transfer requested on same tick, lost gate resets clock and cuts supply link');
