import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildWorld,createGame,newArmy,packState,unpackState} from '../game/js/state.js';
import {makeG,declareWar,transfer,makePeace,tick} from '../game/js/sim.js';
const W=buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json',import.meta.url))));
const S=createGame(W,'USA',678),G=makeG(W,S),o=S.player,m=W.cidx.MEX;
const p=W.provinces.find(q=>q.n==='Texas').id,q=W.edges[p].find(e=>S.prov.o[e.to]===m).to;
import {sites,tickFronts} from '../game/js/territory.js';
import {localOrders} from '../game/js/localOrders.js';
import {armyDomain} from '../game/js/sim.js';
const list=sites(G,p),gate=list.findIndex(s=>s.kind==='transport');
const group=[newArmy(S,o,p,['infantry']),newArmy(S,o,p,['infantry'])];
for(const a of group)a.site=gate;
let target=list.findIndex((s,i)=>i!==gate&&!localOrders(G,p,list,group,'flank',i));
assert.ok(target>=0);
assert.notEqual(group[1].priority.via,undefined);
const saved=await unpackState(await packState(S));
assert.deepEqual(saved.armies.at(-1).priority,group[1].priority);
const step=()=>{S.t++;tickFronts(G,armyDomain,transfer,()=>{});};
step();
assert.ok(group[0].march.progress>0);
const before=group[0].march.progress;
assert.equal(localOrders(G,p,list,group,'reserve'),undefined);
assert.equal(group[0].march.progress,before);
for(let i=0;i<30;i++)step();
assert.equal(group[0].site,target);
assert.equal(group[0].march,null);
assert.equal(localOrders(G,p,list,group,'fallback'),undefined);
for(let i=0;i<30;i++)step();
assert.ok(group.every(a=>a.site===gate));
assert.equal(localOrders(G,p,list,group,'withdraw'),undefined);
assert.ok(group.every(a=>a.path.length===1&&a.path[0]===group[0].path[0]));
console.log('Two approaches, saved orders, reserve, local progress, fallback and withdrawal passed');

// A faster lead stops short of the objective, then enters with the wing.
for(const a of group){a.path=[];a.site=gate;a.march=null;}
assert.equal(localOrders(G,p,list,group,'flank',target),undefined);
group[0].march={to:target,progress:.999};
step();
assert.equal(group[0].priority.release,S.t+6);
assert.equal(group[0].site,gate);
const rally=await unpackState(await packState(S));
assert.equal(rally.armies.find(a=>a.id===group[0].id).priority.release,S.t+6);
group[1].site=group[1].priority.via;
group[1].march={to:target,progress:.999};
step();
assert.ok(group.every(a=>a.site===target&&!a.march));
console.log('Coordinated arrival and saved rendezvous passed');

// A wing that cannot keep up must not hold the lead indefinitely.
for(const a of group){a.site=gate;a.march=null;}
const snapshot=JSON.stringify(group);
assert.match(localOrders(G,p,list,group,'flank',target,true),/via .*\+([23][05])%/);
assert.equal(JSON.stringify(group),snapshot);
localOrders(G,p,list,group,'flank',target);
group[0].march={to:target,progress:.999};
for(let h=0;h<=6;h++){
  group[1].march=null;
  step();
  assert.equal(group[0].site,h===6?target:gate);
}
