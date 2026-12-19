import assert from 'node:assert/strict';
import fs from 'node:fs';
import {network,onFoot,clearLane} from '../game/js/streets.js';
import {aerialTypes,aerialPlan} from '../game/js/aerialPlans.js';
import {buildWorld,createGame} from '../game/js/state.js';
import {makeG,declareWar,transfer} from '../game/js/sim.js';
import {holdHours,newFront} from '../game/js/territory.js';
import {borough} from '../game/js/borough.js';
import {prepare,bunker,wearBunker} from '../game/js/strongpoints.js';

let checked=0,shortcuts=0;
for(const name of aerialTypes)for(const mirror of [false,true]){
  const net=network(aerialPlan(name,mirror));
  for(let i=0;i<13;i++)for(let j=0;j<13;j++)if(i!==j){
    const vehicle=net.route(i,j),foot=net.route(i,j,true);
    assert.ok(vehicle&&foot,name+' '+i+' to '+j);
    assert.ok(!vehicle.narrow&&vehicle.length>=foot.length-1e-6);
    if(foot.narrow&&vehicle.length>foot.length+1)shortcuts++;
    for(const route of [vehicle,foot]){
      const line=route.path;
      for(let k=1;k<line.length;k++)
        assert.ok(clearLane(net.boxes,line[k-1],line[k],route===vehicle?3:.75));
      checked++;
    }
  }
}
assert.ok(shortcuts);
assert.equal(onFoot({u:[{t:'infantry'},{t:'armor'}]}),false);
assert.ok(onFoot({u:[{t:'infantry'}]}));
const W=buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json',import.meta.url))));
const S=createGame(W,'USA',12345),G=makeG(W,S),n=S.nations[S.player],p=n.cap;
assert.equal(W.provinces[p].n,'District of Columbia');
const city=borough(S,p,0);
assert.equal(prepare(S,p,'city','fortress'),undefined);
const site={owner:S.player,kind:'city',contested:true};
assert.ok(bunker(S,p,site,S.player));
for(let i=0;i<36;i++)wearBunker(S,p,site);
assert.ok(!city.works.city);
declareWar(G,W.cidx.CAN,S.player,'test');
assert.equal(holdHours(newFront(G,p)),10);
const money=n.money;
transfer(G,p,W.cidx.CAN);
assert.ok(Math.abs(n.money-money*.88)<1e-5);
assert.equal(n.capitalShock,S.t+336);
assert.notEqual(n.cap,p);
console.log(checked+' routes clear, '+shortcuts+' pedestrian shortcuts, fortress wear and capital loss OK');
