import assert from 'node:assert/strict';
import {borderFixture} from './attackFixture.mjs';
import {newArmy,packState,unpackState,setB} from '../game/js/state.js';
import {declareWar,tick,makeG} from '../game/js/sim.js';
import {startAssault,activeAssaults,setOperationLevel,recordLocalOrder} from '../game/js/assault.js';
import {serviceFactor} from '../game/js/recovery.js';
import {recordedDistrict} from '../game/js/battleObservation.js';

async function replay(manual){
  const {G,S,W,o,mex,p,dest,a,preview}=borderFixture();
  S.armies=[a];
  declareWar(G,o,mex,'Replay fixture');
  setB(S,dest,'hospital',1);
  const gate=preview().site;
  const guard=newArmy(S,mex,dest,['infantry']);guard.site=gate;guard.priority={p:dest,i:gate};
  const result=startAssault(G,[a],dest,mex,{routes:[{id:a.id,from:p,path:[dest]}]});
  assert.ok(result.ok,result.msg);
  a.prog=W.edges[p].find(e=>e.to===dest).km-1;tick(G);
  assert.equal(a.loc,dest);
  assert.ok(S.damage[dest]?.severity>0,'battle creates recorded damage on actual combat tick');
  // Save immediately after identical first combat contact and resume the
  // normal full hourly simulation in both runs; no enemy is removed.
  const saved=await unpackState(await packState(S)),R=makeG(W,saved),u=saved.armies.find(x=>x.id===a.id);
  const r=saved.assaults[0];
  const hour=()=>tick(R);
  for(let i=0;i<120&&saved.fronts[dest]?.sites[gate].owner!==o;i++)hour();
  assert.equal(saved.fronts[dest]?.sites[gate].owner,o,'gate secured in both runs');
  if(manual){
    assert.ok(setOperationLevel(R,r.id,'Tactical').ok);
    u.priority={p:dest,i:gate};recordLocalOrder(R,r.id,u.id,'City gate');
    for(let i=0;i<8;i++)hour();
    assert.ok(setOperationLevel(R,r.id,'Operational').ok);
  }else{
    const before=JSON.stringify(saved);
    recordedDistrict(R,dest,'transport',o);
    assert.equal(JSON.stringify(saved),before);
  }
  for(let i=0;i<240&&activeAssaults(saved).length;i++)hour();
  assert.equal(saved.prov.o[dest],o);
  assert.equal(r.result,'Province secured');
  assert.ok(saved.damage[dest]?.severity>0||saved.damage[dest]?.displaced>0,'damage remains after occupation');
  const loaded=await unpackState(await packState(saved));
  assert.deepEqual(loaded.damage[dest],saved.damage[dest]);
  assert.equal(serviceFactor(loaded,dest),serviceFactor(saved,dest));
  assert.equal(loaded.missionReports.length,1);
  return {time:r.ended-r.authorized,report:loaded.missionReports[0].result};
}
const watched=await replay(false),manual=await replay(true);
assert.notEqual(manual.time,watched.time,JSON.stringify({watched,manual}));
assert.match(watched.report,/No tactical intervention recorded/);
assert.match(manual.report,/Observed tactical control: 8 h; 1 recorded local order/);
assert.match(manual.report,/Recovery continues under the province holder/);
console.log('Same-seed watch and manual replay, changed duration, recorded rationale, occupation damage and saved report OK',watched.time,manual.time);
