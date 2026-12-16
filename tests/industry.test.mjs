import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildWorld,createGame,getB,setB,packState,unpackState} from '../game/js/state.js';
import {BLD_ORDER} from '../game/js/data.js';
import {makeG,build,bCost,rush,rushCost,provOutput,tick} from '../game/js/sim.js';
import {newFront,operates,sites} from '../game/js/territory.js';
import {garrisonDefense,occupiedProduction} from '../game/js/services.js';

const W=buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json',import.meta.url))));
const S=createGame(W,'USA',123), o=S.player, other=W.cidx.CAN;
const p=W.provinces.find(x=>x.n==='Texas').id;
const oldKeys=['industry','infra','hospital','fort','lab','airbase','port','silo','renew'];
assert.deepEqual(BLD_ORDER.slice(0,oldKeys.length),oldKeys);
assert.ok(W.coreProvs[o].some(x=>getB(S,x,'munitions') && getB(S,x,'steelmill')));
// Simulate a save from before the two extra building columns were appended.
const original=S.prov.b.filter((_,i)=>i%BLD_ORDER.length<oldKeys.length);
S.prov.b=original.slice();
const G=makeG(W,S);
assert.deepEqual(S.prov.b.filter((_,i)=>i%BLD_ORDER.length<oldKeys.length),original);
assert.equal(getB(S,p,'steelmill'),0);
assert.equal(getB(S,p,'munitions'),0);
const n=S.nations[o];
n.money=1e5; n.steel=1e5;
const baseline=provOutput(G,p).steel;
for(const k of ['steelmill','munitions']) {
  for(let level=0;level<3;level++) {
    const cost=bCost(G,o,p,k,level);
    assert.deepEqual(bCost(G,o,p,k),cost);
    assert.ok(build(G,o,p,k).ok);
    assert.deepEqual(S.prov.q[p][level].c,cost);
    assert.equal(cost.steel,4*(level+1));
    assert.equal(rushCost(G,o,p,level),cost.money*.6);
  }
  assert.ok(!build(G,o,p,k).ok);
  for(let j=1;j<=3;j++) {
    assert.ok(rush(G,o,p).ok);
    assert.equal(getB(S,p,k),j);
    assert.equal(sites(G,p).find(s=>s.kind===k).tier,j);
  }
}
assert.ok(provOutput(G,p).steel>baseline);
const loaded=makeG(W,await unpackState(await packState(S)));
assert.equal(getB(loaded.S,p,'munitions'),3);
assert.equal(getB(loaded.S,p,'steelmill'),3);
const f=S.fronts[p]=newFront(G,p);
const mill=f.sites.find(s=>s.kind==='steelmill'), plant=f.sites.find(s=>s.kind==='munitions');
mill.contested=true;
assert.equal(provOutput(G,p).steel,baseline);
mill.contested=false;
plant.owner=mill.owner=other;
assert.ok(!operates(S,p,'munitions'));
assert.deepEqual(occupiedProduction(f),[]);
f.sites[1].owner=other;
const deliveries=occupiedProduction(f);
assert.equal(deliveries.reduce((n,x)=>n+x.steel,0),.75);
assert.equal(deliveries.reduce((n,x)=>n+x.capacity,0),1.5);
assert.equal(garrisonDefense({tier:3}),.2);

// Disputed facilities cannot be upgraded via the province panel or rushed.
const local=loaded.S, localN=local.nations[o];
setB(local,p,'steelmill',1);
setB(local,p,'munitions',1);
const localFront=local.fronts[p]=newFront(loaded,p);
const factory=localFront.sites.find(s=>s.kind==='munitions');
assert.ok(build(loaded,o,p,'munitions').ok);
const funds=localN.money;
factory.contested=true;
assert.equal(build(loaded,o,p,'munitions').msg,'Site contested');
assert.equal(rush(loaded,o,p).msg,'Site contested');
factory.contested=false;
factory.owner=other;
assert.equal(build(loaded,o,p,'munitions').msg,'Site occupied');
assert.equal(rush(loaded,o,p).msg,'Site occupied');
assert.equal(localN.money,funds);
assert.ok(build(loaded,o,p,'steelmill').ok);
factory.owner=o;
assert.ok(rush(loaded,o,p).ok);

// Same daily tick, different plant levels. Only domestic capacity may increase.
delete S.fronts[p];
S.t=23; n.ammo=0;
const compare=makeG(W,structuredClone(S));
setB(compare.S,p,'munitions',0);
tick(compare); tick(G);
assert.ok(n.ammo>compare.S.nations[o].ammo);
assert.ok(n.steel<compare.S.nations[o].steel);
console.log('Steel mills, munitions production, occupied exports, queued costs and legacy buildings OK');
