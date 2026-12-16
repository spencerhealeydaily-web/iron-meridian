import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildWorld,createGame,setB,getB,packState,unpackState} from '../game/js/state.js';
import {makeG,build,rush} from '../game/js/sim.js';
import {sites,newFront} from '../game/js/territory.js';
import {projectFor,held,quote,submitPlan} from '../game/js/development.js';
import {BLD_ORDER} from '../game/js/data.js';
const W=buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json',import.meta.url))));
const S=createGame(W,'USA',648),G=makeG(W,S), o=S.player, n=S.nations[o];
const [a,b,c,d]=W.coreProvs[o];
for(const p of W.coreProvs[o]) {
  for(const site of sites(G,p)) assert.ok(BLD_ORDER.includes(projectFor(site)));
  setB(S,p,'steelmill',0);
}
assert.equal(projectFor({kind:'military',art:'fort'}),'fort');
assert.equal(projectFor({kind:'resource',art:'farm'}),'infra');
for(const p of [a,b,c,d]) setB(S,p,'steelmill',1);
n.money=n.steel=1000;
assert.ok(build(G,o,c,'steelmill').ok);
S.fronts[d]=newFront(G,d);
const opts={key:'steelmill',target:3,percent:25,includeNew:false};
const before=quote(G,opts);
assert.deepEqual([...before.locations].sort(),[a,b].sort());
assert.deepEqual(before.jobs.map(j=>j.next),[2,2,3,3]);
assert.equal(before.costs.steel,40);
const cash=n.money, stock=n.steel;
S.prov.o[a]=W.cidx.MEX;
assert.ok(!submitPlan(G,opts,before).ok);
assert.equal(n.money,cash);
assert.equal(S.prov.q[b].length,0);
S.prov.o[a]=o;
assert.ok(submitPlan(G,opts,before).ok);
assert.ok(Math.abs(n.money-(cash-before.costs.money))<1e-6);
assert.equal(n.steel,stock-before.costs.steel);
assert.ok(!submitPlan(G,opts,before).ok);
const restored=makeG(W,await unpackState(await packState(S)));
for(const p of [a,b]) {
  assert.equal(restored.S.prov.q[p].length,2);
  for(let i=0;i<2;i++) assert.ok(rush(restored,o,p,0).ok);
  assert.equal(getB(restored.S,p,'steelmill'),3);
}
const all=quote(G,{...opts,includeNew:true,percent:10});
assert.ok(all.jobs.length>0 && all.costs.steel<=stock*.1 && all.costs.money<=cash*.1);
assert.ok(!held(S,d,o,{owner:o,contested:true}));
console.log('Construction budget, priority, ownership changes, batch pricing and saves OK');
