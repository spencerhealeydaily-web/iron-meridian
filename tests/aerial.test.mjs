import assert from 'node:assert/strict';
import fs from 'node:fs';
import {aerialPlan,aerialTypes,terrainType,surveyURL} from '../game/js/aerialPlans.js';
import {sectors} from '../game/js/strongpoints.js';

function dimensions(image){
  if(image.toString('ascii',1,4)==='PNG')return [image.readUInt32BE(16),image.readUInt32BE(20)];
  assert.equal(image.toString('ascii',8,12),'WEBP');
  const kind=image.toString('ascii',12,16);
  if(kind==='VP8X')return [image.readUIntLE(24,3)+1,image.readUIntLE(27,3)+1];
  if(kind==='VP8L'){
    const bits=image.readUInt32LE(21);
    return [(bits&16383)+1,((bits>>>14)&16383)+1];
  }
  assert.equal(kind,'VP8 ');
  return [image.readUInt16LE(26)&16383,image.readUInt16LE(28)&16383];
}
assert.ok(aerialTypes.length>4);
assert.equal(new Set(aerialTypes.map(name=>surveyURL(name))).size,aerialTypes.length);
for(const name of aerialTypes){
  const image=fs.readFileSync(new URL('../game/'+surveyURL(name),import.meta.url));
  assert.deepEqual(dimensions(image),[1536,1024],name);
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
console.log('Aerial landmarks and connected road routes OK');

// Verify the campaign data, not just the coordinates in each illustration.
const {buildWorld,createGame}=await import('../game/js/state.js');
const {sites}=await import('../game/js/territory.js');
const W=buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json',import.meta.url))));
const S=createGame(W,'USA',12345);
for(const [state,type] of [['Texas','river'],['Arizona','desert'],['Massachusetts','harbor']]){
  const q=W.provinces.find(q=>q.c==='USA'&&q.n===state);
  assert.equal(terrainType(q),type,state);
}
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

const {mirrorScene,distributeScenes}=await import('../game/js/regionArt.js');
distributeScenes(W.provinces);
const layout=q=>terrainType(q)+'/'+mirrorScene(q);
let borders=0,matching=0,sameBase=0;
const ordered=W.provinces.slice(0,W.P);
for(const q of ordered){
  const type=terrainType(q);
  const {sites:original}=aerialPlan(type);
  const {sites:flipped}=aerialPlan(type,true);
  original.forEach(([x,y],i)=>assert.deepEqual(flipped[i],[1536-x,y]));
  for(const j of q.nb)if(j>q.id&&j<W.P){
    borders++;
    if(type===terrainType(ordered[j]))sameBase++;
    if(layout(q)===layout(ordered[j]))matching++;
  }
}
assert.ok(borders>0 && matching/borders<.10);
console.log({borders,sameBase,matching});

// Survey geometry follows each image, including reflected campaigns.
for(const sheet of ['blocks/wings','defenses']){
  const data=fs.readFileSync(new URL('../game/assets/'+sheet+'.webp',import.meta.url));
  assert.deepEqual(dimensions(data),[1536,1024]);
  assert.ok(data.includes(Buffer.from('ALPH')),sheet+' needs transparent margins');
}
const {workStage}=await import('../game/js/lotArt.js');
assert.deepEqual([0,5000,15000,27000].map(now=>workStage({seconds:30,end:30000},now)),[1,1,2,3]);
assert.equal(workStage(null),0);
for(const name of aerialTypes){
  const {kit,parcels,sites}=aerialPlan(name);
  const reflected=aerialPlan(name,true);
  const sheet='blocks/'+kit;
  assert.deepEqual(dimensions(fs.readFileSync(new URL('../game/assets/'+sheet+'.webp',import.meta.url))),[1536,1024]);
  assert.deepEqual(Object.keys(parcels).map(Number),[1,2,3,6,7,8,9,10,11]);
  for(const [i,p] of Object.entries(parcels)){
    const {x,y,w,h,angle}=p;
    assert.deepEqual(sites[i],[x,y]);
    assert.deepEqual(reflected.parcels[i],{x:1536-x,y,w,h,angle:-angle});
    assert.ok(x>=w/2&&x+w/2<=1536&&y>=h&&y+h/2<=1024,name+' '+i);
    for(const [j,b] of Object.entries(parcels)){
      if(+i>=+j)continue;
      assert.ok(Math.abs(x-b.x)>=(w+b.w)*.5||Math.abs(y-b.y)>=(h+b.h)*.55,name+' '+i+' '+j);
    }
  }
}
console.log('All regional sheets, parcel bounds, orientations and construction phases OK');
