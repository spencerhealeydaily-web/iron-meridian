// Rebuild the geography inventory without overwriting reviewer decisions.
import {readFileSync} from 'node:fs';
import {distributeScenes,terrainType,mirrorScene} from '../game/js/regionArt.js';
import {llToEarth} from '../game/js/globe.js';
import assert from 'node:assert/strict';
const read=file=>JSON.parse(readFileSync(new URL('../'+file,import.meta.url)));
const {provinces,seas}=read('game/data/world.json');
const assets=read('docs/world-map/pilot/assets.json');
const categories={ter:[8,60,128],msk:[6,18,36],det:[8,36,72],wat:[4,12,24],
 trn:[4,8,16],set:[4,24,48],lmk:[1,8,24],def:[2,6,12],frm:[3,6,12]};
for(const [prefix,[pilot]] of Object.entries(categories))
 assert.equal(assets.filter(x=>x.startsWith(prefix+'-')).length,pilot,prefix);
assert.deepEqual([0,1,2].map(i=>Object.values(categories).reduce((n,row)=>n+row[i],0)),[40,178,372]);
const shore=new Map(seas.shore.map(([p,...links])=>[p,links]));
distributeScenes(provinces);
const notes=new Map([[994,'Check US bank offset'],[996,'Check Mexican bank offset'],
 [559,'Removed inland sea route'],[560,'Removed inland sea route']]);
const csv=x=>'"'+String(x).replaceAll('"','""')+'"';
console.log('province,country,name,longitude,latitude,scene,mirrored,land_neighbors,shore_zones,review_note');
for(const p of provinces){
 const [x,y]=llToEarth(p.lon,p.lat);
 assert.ok(Math.hypot(x-p.x,y-p.y)<.2&&!!p.coast===shore.has(p.id));
 const note=notes.get(p.id)||(!p.nb.length?'Check isolated entry':'');
 console.log([p.id,p.c,p.n,p.lon,p.lat,terrainType(p),mirrorScene(p),p.nb.length,
  shore.get(p.id)?.length||0,note].map(csv).join(','));
}
