import assert from 'node:assert/strict';
import {borderFixture} from './attackFixture.mjs';
import {declareWar,tick} from '../game/js/sim.js';
import {newArmy} from '../game/js/state.js';
import {startAssault} from '../game/js/assault.js';

function run(kind,blocked=false){
  const {G,S,W,p,dest,mex,o}=borderFixture();
  declareWar(G,o,mex,'Blitz test');
  const a=newArmy(S,o,p,['armor']);
  const e=W.edges[p].find(e=>e.to===dest);
  if(blocked)e.mv.mountain=true;
  const oil=S.nations[o].oil;
  const result=startAssault(G,[a],dest,mex,{kind,routes:[{id:a.id,from:p,path:[dest]}]});
  if(blocked){
    assert.equal(result.ok,false);assert.equal(S.nations[o].oil,oil);assert.deepEqual(a.path,[]);
    return;
  }
  assert.ok(result.ok,result.msg);
  tick(G);
  const first={progress:a.prog,oil:oil-S.nations[o].oil,fatigue:a.u[0].exertion,eta:result.record.eta};
  if(kind==='blitz'){
    a.u[0].exertion=84;
    tick(G);
    assert.ok(!a.burst);
    assert.match(result.record.slowed,/Fatigue/);
    assert.deepEqual(a.path,[dest]);
  }
  return first;
}
const normal=run('attack'),fast=run('blitz');
assert.ok(fast.progress>normal.progress&&fast.eta<normal.eta);
assert.ok(fast.oil>normal.oil&&fast.fatigue>normal.fatigue);
run('blitz',true);
console.log('Same-seed armored tempo, fuel, fatigue, reversion and unsuitable terrain passed');
