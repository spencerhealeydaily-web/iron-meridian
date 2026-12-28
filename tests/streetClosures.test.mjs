import assert from 'node:assert/strict';
import {network,closedStreetLinks,streetLink,clearLane} from '../game/js/streets.js';
import {aerialPlan,aerialTypes} from '../game/js/aerialPlans.js';
import {sectors} from '../game/js/strongpoints.js';
let detours=0;
for(const type of aerialTypes){
  const net=network(aerialPlan(type));
  for(const [slot,kind] of sectors.entries()){
    if(kind==='transport')continue;
    const gate=sectors.indexOf('transport');
    const normal=net.route(gate,slot);
    const closed=closedStreetLinks(net,{[kind]:{type:'block',hp:4}});
    assert.equal(closed.size,1);
    const altered=net.route(gate,slot,false,closed);
    assert(altered);
    if(altered.blocked){assert.equal(altered.length,Infinity);continue;}
    assert(altered.length>=normal.length-1e-6);
    assert(!altered.path.some((pt,i)=>i>0&&closed.has(streetLink(altered.path[i-1],pt))));
    for(let i=1;i<altered.path.length;i++)assert(clearLane(net.boxes,altered.path[i-1],altered.path[i],3));
    const reverse=net.route(slot,gate,false,closed);assert(Math.abs(reverse.length-altered.length)<1e-6);
    detours++;
    assert.deepEqual(net.route(gate,slot,false,closedStreetLinks(net,{[kind]:{type:'block',hp:0}})),normal);
  }
}
assert(detours>0);
assert.equal(closedStreetLinks(network(aerialPlan(aerialTypes[0])),{transport:{type:'block',hp:4}}).size,0);
console.log(detours+' real alternate streets; symmetric closure, geometry and reopening OK');
