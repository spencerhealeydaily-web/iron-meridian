import assert from 'node:assert/strict';
import fs from 'node:fs';
import {aerialPlan,aerialTypes,terrainType} from '../game/js/aerialPlans.js';
import {sectors} from '../game/js/strongpoints.js';

for(const name of aerialTypes){
  const image=fs.readFileSync(new URL('../game/assets/aerial/'+name+'.png',import.meta.url));
  assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[1536,1024]);
  const {sites,route,streets}=aerialPlan(name);
  assert.equal(sites.length,sectors.length);
  for(const [x,y] of sites.concat(streets.flat()))assert.ok(x>0&&x<1536&&y>0&&y<1024);
  for(const [a,start] of sites.entries())for(const [b,end] of sites.entries()){
    if(a===b)continue;
    const path=route(a,b);
    assert.equal(path[0],start);
    assert.equal(path.at(-1),end);
    for(let i=1;i<path.length;i++)assert.notDeepEqual(path[i-1],path[i]);
  }
}
assert.equal(terrainType({n:'Texas',c:'USA',coast:true}),'river');
assert.equal(terrainType({c:'EGY'}),'arid');
assert.equal(terrainType({c:'JPN',coast:true}),'coast');
assert.equal(terrainType({c:'CHE'}),'valley');
console.log('Aerial landmarks and connected road routes OK');

// Verify the campaign data, not just the coordinates in each illustration.
const {buildWorld,createGame}=await import('../game/js/state.js');
const {sites}=await import('../game/js/territory.js');
const W=buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json',import.meta.url))));
const S=createGame(W,'USA',12345);
const coverage=new Map();
for(let p=0;p<W.P;p++){
  const type=terrainType(W.provinces[p]);
  assert.ok(aerialTypes.includes(type));
  coverage.set(type,(coverage.get(type)||0)+1);
  const keys=new Set(sites({W,S},p).map(s=>s.kind));
  for(const kind of sectors)assert.ok(keys.has(kind),W.provinces[p].n+' missing '+kind);
}
assert.equal(coverage.size,aerialTypes.length);
console.log(W.P,'land provinces covered',Object.fromEntries(coverage));
