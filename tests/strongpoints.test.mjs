import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildWorld,createGame,newArmy,packState,unpackState} from '../game/js/state.js';
import {makeG,declareWar,armyDomain,transfer,tick} from '../game/js/sim.js';
import {tickFronts,entrySite} from '../game/js/territory.js';
import {borough} from '../game/js/borough.js';
import {prepare} from '../game/js/strongpoints.js';
const W=buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json',import.meta.url))));
const A=W.cidx.CAN,B=W.cidx.USA,p=W.coreProvs[B][1];
function assault(work,engineer=false) {
  const S=createGame(W,'USA',12345),G=makeG(W,S);
  declareWar(G,A,B,'test');
  S.armies=[];
  const city=borough(S,p,1000);
  if(work)assert.equal(prepare(S,p,'transport',work),undefined);
  const a=newArmy(S,A,p,[engineer?'engineer':'infantry']);
  a.priority={p,i:0};
  for(const from of [...W.edges[p].map(e=>e.to),W.P])assert.equal(entrySite(G,a,from,p),1);
  a.site=1;
  return {G,S,city,a,step(){S.t++;tickFronts(G,armyDomain,transfer);}};
}
for(const eng of [true,false]){
  const {S,step,a,city}=assault('block',eng);
  for(let i=0;i<(eng?2:4);i++){
    step();assert.equal(S.fronts[p].sites[1].progress,0);assert.equal(a.march,null);
  }
  assert.equal(city.works.transport,undefined);
  assert.ok(prepare(S,p,'transport','trap'));
  step();assert.ok(S.fronts[p].sites[1].progress>0);
  for(let i=0;i<30&&a.site!==0;i++){
    if(S.fronts[p].sites[1].owner===B)assert.equal(a.march,null);
    step();
  }
  assert.equal(a.site,0);
}
for(const eng of [false,true]){
  const {S,city,step,a}=assault('trap',eng);
  step();assert.equal(city.works.transport,undefined);
  if(!eng){
    assert.equal(a.disruptedUntil,S.t+3);
    step();step();assert.equal(S.fronts[p].sites[1].progress,0);step();
  }
  assert.ok(S.fronts[p].sites[1].progress>0);
}
async function damage(work){
  const {S,G,city}=assault(work);
  const b=newArmy(S,B,p,['infantry']);b.site=1;b.priority={p,i:1};
  const hp=b.u[0].hp;
  tick(G);
  if(work==='bunker'){
    assert.equal(city.works.transport.hp,11);
    const reload=makeG(W,await unpackState(await packState(S)));
    tick(reload);assert.equal(reload.S.boroughs[p].works.transport.hp,10);
    transfer(reload,p,A);assert.ok(!reload.S.boroughs[p].works?.transport);
  }
  return hp-b.u[0].hp;
}
const base=await damage();
assert.ok(base>0);
assert.ok(Math.abs(await damage('bunker')/base-.65)<1e-6);
assert.ok(Math.abs(await damage('trap')/base-.5)<1e-6);
{
  const {S,city}=assault('block');
  assert.deepEqual(city.stock,[260,208,222,210,195]);
  for(const k of ['city','military','ward3'])assert.equal(prepare(S,p,k,'trap'),undefined);
  assert.ok(prepare(S,p,'depot','trap'));
  const before=city.stock.slice();
  prepare(S,p,'city','remove');assert.deepEqual(city.stock,before);
  assert.equal(prepare(S,p,'depot','trap'),undefined);
}
console.log('Gate entry, queued orders, defense effects, engineer clearing and save continuity OK');

{
  const S=createGame(W,'USA',12345),city=borough(S,p,1000);
  const upgrade=()=>prepare(S,p,'transport','reinforce');
  assert.ok(upgrade());
  assert.equal(prepare(S,p,'transport','bunker'),undefined);
  assert.equal(upgrade(),undefined);
  const work=city.works.transport;
  assert.equal(work.hp,18);
  work.hp=10;
  assert.ok(upgrade());
  assert.equal(prepare(S,p,'transport','bunker'),undefined);
  assert.equal(city.works.transport.hp,18);
  assert.equal(upgrade(),undefined);
  const before=city.stock.slice();
  assert.ok(upgrade());
  assert.deepEqual(city.stock,before);
  const saved=await unpackState(await packState(S));
  assert.deepEqual(saved.boroughs[p].works.transport,{type:'bunker',tier:3,hp:24});
}
