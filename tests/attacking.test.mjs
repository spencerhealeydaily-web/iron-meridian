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
