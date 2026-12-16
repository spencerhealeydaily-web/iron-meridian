import assert from 'node:assert/strict';
import {placeSites,territoryCell,transportNetwork,routeFrom} from '../game/js/districts.js';

const candidates=[];
for(let i=1;i<20;i++) for(let j=1;j<20;j++) candidates.push([i,j]);
const list=[{kind:'city',xy:[5,6]},{kind:'transport'},{kind:'economy',art:'industry'},
  {kind:'town',xy:[15,12]},{kind:'port'},{kind:'airbase',art:'airbase'},{kind:'resource',art:'farm'}];
const points=placeSites(list,candidates,()=>true,[[1,15],[19,8]],[9,9]);
assert.equal(new Set(points.map(p=>p.toString())).size,list.length);
assert.deepEqual(points[0],list[0].xy);
assert.deepEqual(points[3],list[3].xy);
assert.ok([1,19].includes(points[4][0]));
const area=poly=>Math.abs(poly.reduce((s,[x,y],i)=>{
  const [u,v]=poly[(i+1)%poly.length]; return s+x*v-y*u;
},0)/2);
let total=0;
for(const [i,pt] of points.entries()) {
  const cell=territoryCell(points,i,[0,0,20,20]);
  assert.ok(area(cell)>0);
  total+=area(cell);
  for(const [x,y] of cell) for(const [u,v] of points)
    assert.ok(Math.hypot(x-pt[0],y-pt[1])<=Math.hypot(x-u,y-v)+1e-6);
}
assert.ok(Math.abs(total-400)<1e-7);
points.network=transportNetwork(points,()=>true);
for(const [i,start] of points.entries()) for(const [j,end] of points.entries()) {
  assert.deepEqual(routeFrom(points,i,j,0)[0],start);
  assert.deepEqual(routeFrom(points,i,j,1)[0].map(Math.round),end);
  assert.ok(routeFrom(points,i,j,.5).flat().every(Number.isFinite));
}
console.log('Settlement anchors, control sectors and routes OK');
