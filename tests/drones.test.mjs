// [Claude] Release 1 · patrol suitability and independently commanded expendable drones.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildWorld,createGame,newArmy,packState,unpackState} from '../game/js/state.js';
import {makeG,declareWar} from '../game/js/sim.js';
import {setMission,missionProblem,canPatrol,droneTargets,launchProblem,launchDrones,airMissions,expendables} from '../game/js/airwar.js';

const W=buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json',import.meta.url))));
const S=createGame(W,'USA',4242),G=makeG(W,S), P=S.player, M=W.cidx.MEX;
const at=n=>W.provinces.find(q=>q.n===n).id;
const tx=at('Texas'), nl=at('Nuevo León'), far=at('Maine');
S.armies=[];

// Patrols need aircraft that can intercept.
const fighters=newArmy(S,P,tx,['fighter','fighter']), drones=newArmy(S,P,tx,['drone']);
assert.ok(canPatrol(fighters) && !canPatrol(drones));
assert.ok(setMission(G,fighters,'patrol',tx).ok);
assert.match(missionProblem(G,drones,'patrol',tx),/intercept/);

// Drones are launched only at forces we are at war with, within range.
const mixed=newArmy(S,P,tx,['infantry','loiter','loiter','swarm']);
const foe=newArmy(S,M,nl,['airdef','infantry']);
assert.match(launchProblem(G,mixed,foe),/at war/);
declareWar(G,P,M,'test');
assert.equal(launchProblem(G,mixed,foe),null);
assert.deepEqual(droneTargets(G,mixed).map(t=>t.army),[foe]);
assert.equal(droneTargets(G,mixed,()=>false).length,0,'the caller\'s fog check hides targets');
const distant=newArmy(S,P,far,['loiter']);
assert.match(launchProblem(G,distant,foe),/Out of range/);

// Launching detaches only the expendable drones; the rest stays and keeps its orders.
const r=launchDrones(G,mixed,foe);
assert.ok(r.ok,r.msg);
const flight=r.army;
assert.notEqual(flight,mixed);
assert.deepEqual(mixed.u.map(u=>u.t),['infantry']);
assert.deepEqual(flight.u.map(u=>u.t).sort(),['loiter','loiter','swarm']);
assert.equal(flight.mis.target,foe.id);
assert.equal(expendables(mixed).length,0);

// The flight hits only its target, even with another enemy force in the same province.
const bystander=newArmy(S,M,nl,['infantry']);
const hp=a=>a.u.reduce((t,u)=>t+u.hp,0);
const before=hp(foe), side=hp(bystander);
airMissions(G);
assert.ok(hp(foe)<before,'the target took damage');
assert.equal(hp(bystander),side,'the bystander was not hit');
assert.ok(!flight.u.some(u=>u.t==='loiter'),'loitering munitions are spent');

// It follows its target while in range, and stands down when the target is gone.
foe.loc=at('Coahuila');
airMissions(G);
if(S.armies.includes(flight)) assert.equal(flight.mis?.p,foe.loc);
S.armies=S.armies.filter(a=>a!==foe);
airMissions(G);
assert.ok(!S.armies.includes(flight) || !flight.mis,'no target, no mission');

// Saves keep a flight's target.
const again=newArmy(S,P,tx,['loiter']), foe2=newArmy(S,M,nl,['armor']);
launchDrones(G,again,foe2);
const back=await unpackState(await packState(S));
assert.equal(back.armies.find(a=>a.id===again.id).mis.target,foe2.id);
console.log('Patrol suitability and targeted drone launches OK');
