import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildWorld} from '../game/js/state.js';

// Test the source graph and the runtime graph. Neither proves camera behavior.
const raw=JSON.parse(readFileSync(new URL('../game/data/world.json', import.meta.url)));
const tx=raw.provinces[994];
const expected=[
  [992,'New Mexico','USA'], [993,'Chihuahua','MEX'], [995,'Coahuila','MEX'],
  [996,'Tamaulipas','MEX'], [997,'Nuevo León','MEX'], [1675,'Louisiana','USA'],
  [2236,'Oklahoma','USA'], [2757,'Arkansas','USA']
];
const us=raw.provinces.filter(q=>q.c==='USA').map(q=>q.id);
assert.equal(us.length,55);
assert.equal(raw.countries.USA.provs,us.length);
assert.deepEqual([tx.id,tx.n,tx.c],[994,'Texas','USA']);
const ids=expected.map(([i])=>i);
assert.deepEqual([...tx.nb].sort((a,b)=>a-b),ids);
for(const [id,name,country] of expected){
  const q=raw.provinces[id];
  assert.deepEqual([q.id,q.n,q.c],[id,name,country]);
  assert.ok(q.nb.includes(tx.id),name+' must link back to Texas');
}
const W=buildWorld(raw);
assert.deepEqual(W.coreProvs[W.cidx.USA],us);
const land=id=>W.edges[id].map(e=>e.to).filter(i=>i<W.P).sort((a,b)=>a-b);
assert.deepEqual(land(994),ids);
for(const id of ids)assert.ok(land(id).includes(994));
// Centroids distinguish approach directions, not individual legal crossings.
const ok=W.provinces[2236];
assert.ok(ok.lat>tx.lat && ok.y<tx.y);
for(const id of [993,995,996,997]){
  const mx=W.provinces[id];
  assert.ok(mx.lat<tx.lat && mx.y>tx.y, mx.n);
}
console.log('BE-1 PASS | USA 55 | Texas 994 | 8 reciprocal land neighbors | Oklahoma north, 4 Mexican neighbors south');
