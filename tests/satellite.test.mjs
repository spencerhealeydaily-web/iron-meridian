import assert from 'node:assert/strict';
import {satellite} from '../game/js/satellite.js';
import {llToEarth} from '../game/js/globe.js';

// Keep all requests pending while the camera crosses a tile boundary.
globalThis.Image=class {};
const [x,y]=llToEarth(-97.74,30.27),bounds=[x-1,y-1,x+1,y+1];
const draws=[];
const ctx={save(){},restore(){},transform(){},drawImage(...args){draws.push(args);}};
for(const delta of [1,-1]){
  const map={};
  satellite(map,ctx,10,bounds);
  assert.equal(draws.length,0);
  for(const item of map.imagery.values())item.tile='previous';
  satellite(map,ctx,10*2**delta,bounds);
  assert.ok(draws.some(([tile,,,width])=>tile==='previous'&&width===(delta>0?256:512)));
  assert.equal(map.satelliteLevel,undefined);
  draws.length=0;
}
console.log('Cached satellite imagery preserved during zoom in and out');
