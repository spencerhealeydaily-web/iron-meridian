import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {borderFixture} from './attackFixture.mjs';
import {newArmy,buildWorld,packState,unpackState} from '../game/js/state.js';
import {addTreaty,makeG,moveArmy,tick} from '../game/js/sim.js';
import {demolish,clearBlown} from '../game/js/bridges.js';
import {FUEL,PACE} from '../game/js/data.js';
import {llToEarth} from '../game/js/globe.js';
import {laredo,laredoPreview} from '../game/js/laredoCrossing.js';

const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)));
const {id,north,south,key,lon,lat,closeHour,restoreHour}=laredo;
const source=read('../tools/crossings.json').list.find(c=>c.n==='Laredo bridges');
assert.deepEqual([source.lon,source.lat],[lon,lat]);
const {G,S,W,o,mex}=borderFixture();
const c=W.terrain.crossings[id];
assert.deepEqual(c.p,[north,south]);
assert.deepEqual(llToEarth(lon,lat).map(x=>Math.round(x*2)/2),[c.x,c.y]);
for(const p of c.p){
  const edge=W.edges[p].find(e=>e.to===(p===north?south:north));
  assert.ok(edge.mv.road && edge.terr.cross.includes(id));
}
addTreaty(G,o,mex,'access'); // isolate fuel and movement from capture/combat
const armor=newArmy(S,o,north,['armor']);
const initial=await packState(S);
const fresh=async save=>makeG(buildWorld(read('../game/data/world.json')),await unpackState(save));
async function replay(reload,repair){
  let g=await fresh(initial);
  const unit=()=>g.S.armies.find(a=>a.id===armor.id);
  const oil=()=>g.S.nations[o].oil;
  const order=path=>{
    const before=oil();
    assert.ok(moveArmy(g,unit(),south).ok);
    assert.deepEqual(unit().path,path);
    assert.equal(oil(),before);
  };
  const trace=[];
  const sample=()=>[g.S.t,unit().loc,unit().prog,[...unit().path],oil(),g.S.nations[o].ammo,g.S.bridges[key]?.s];
  async function checkpoint(){
    const snap=sample();
    if(reload){
      const income=g._inc;
      g=await fresh(await packState(g.S));
      assert.deepEqual(g._inc,income);
      assert.deepEqual(sample(),snap);
    }
    trace.push(snap);
  }
  const open=laredoPreview(g,unit());
  assert.equal(open.status,'open');
  assert.deepEqual(open.path,[south]);
  assert.deepEqual(open.wars,[]);
  order(open.path);
  const start=oil();
  tick(g);
  assert.equal(g.S.t,closeHour);
  assert.ok(unit().prog>0 && unit().loc===north);
  assert.ok(Math.abs(start-oil()-FUEL.hard*PACE)<1e-9);
  await checkpoint();
  assert.ok(demolish(g,o,north,south).ok);
  await checkpoint();
  const closed=laredoPreview(g,unit());
  assert.equal(closed.status,'closed');
  assert.match(closed.reason,/Rio Grande/);
  assert.deepEqual(closed.path,[997,south]);
  assert.equal(laredoPreview(g,{...unit(),loc:south}).status,'closed');
  assert.equal(laredoPreview(g,{...unit(),u:[{t:'bridging'},...unit().u]}).reason,null);
  const stoppedOil=oil();
  tick(g);
  assert.deepEqual([unit().loc,unit().prog,unit().path],[north,0,[]]);
  assert.equal(oil(),stoppedOil,'blocked tick must consume no movement fuel');
  await checkpoint();
  tick(g);
  assert.equal(g.S.t,restoreHour);
  assert.equal(oil(),stoppedOil);
  if(repair){
    clearBlown(g,north,south);
    await checkpoint();
  }
  const plan=laredoPreview(g,unit(),closed.status);
  assert.equal(plan.status,repair?'restored':'closed');
  assert.deepEqual(plan.path,repair?[south]:closed.path);
  order(plan.path);
  await checkpoint();
  const visited=[];
  for(let i=0;i<300 && unit().loc!==south;i++){
    const from=unit().loc;
    tick(g);
    if(unit().loc!==from)visited.push(unit().loc);
    if(unit().loc!==from && unit().loc!==south)await checkpoint();
    else trace.push(sample());
  }
  assert.deepEqual(visited,plan.path);
  assert.deepEqual(unit().path,[]);
  return trace;
}
const recording={columns:['hour','province','progress','remainingRoute','oil','ammo','bridgeDamage'],crossing:laredo};
for(const repair of [false,true]){
  const expected=await replay(false,repair);
  assert.deepEqual(await replay(true,repair),expected);
  recording[repair?'restored':'detour']=expected.filter((r,i)=>r[0]<=3 || r[1]!==expected[i-1][1]);
  console.error('BE-6 PASS',repair?'restored':'detour','arrival hour',expected.at(-1)[0]);
}
if(process.argv.includes('--record'))console.log(JSON.stringify(recording,null,2));
