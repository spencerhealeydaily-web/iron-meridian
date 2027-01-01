import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {llToEarth,earthToLL} from '../game/js/globe.js';
import {buildWorld} from '../game/js/state.js';
const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url)));
const w=read('../game/data/world.json');
const shore=new Map(w.seas.shore.map(([p,...zones])=>[p,zones]));
let max=0;
for(const p of w.provinces){
 const [x,y]=llToEarth(p.lon,p.lat);
 max=Math.max(max,Math.hypot(x-p.x,y-p.y));
 const [lon,lat]=earthToLL(p.x,p.y);
 assert.ok(Math.hypot(lon-p.lon,lat-p.lat)<.05,p.n);
 assert.equal(!!p.coast,shore.has(p.id),p.n);
 for(const q of p.sea||[])assert.ok(p.coast&&w.provinces[q].coast,p.n);
}
assert.ok(max<.2);
const W=buildWorld(w);
for(const [p,zones] of shore){
 assert.ok(zones.length);
 for(const z of zones){
  const q=W.P+z;
  assert.ok(W.provinces[q].zone&&W.edges[p].some(e=>e.to===q&&e.shore)&&W.edges[q].some(e=>e.to===p&&e.shore));
 }
}
for(const i of [559,560])assert.ok(W.edges[i].every(e=>!e.sea));
const assets=read('../docs/world-map/pilot/assets.json');
assert.equal(assets.length,40);
assert.equal(new Set(assets).size,40);
console.log({land:W.P,max,shores:shore.size,pilotSlots:assets.length});
