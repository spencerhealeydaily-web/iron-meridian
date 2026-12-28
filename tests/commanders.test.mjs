import assert from 'node:assert/strict';
import {borderFixture} from './attackFixture.mjs';
import {newArmy,packState,unpackState} from '../game/js/state.js';
import {declareWar,makeG} from '../game/js/sim.js';
import {optionsFor} from '../game/js/fieldOrders.js';
import {sites} from '../game/js/territory.js';
import {commanderProfile,commanderCandidates,commission,commandOutcome,genOf,genTitle,giveXP} from '../game/js/command.js';
import {orderSummary,startAssault,withdrawAssault,updateAssaults} from '../game/js/assault.js';
const {G,S,W,p,o,mex,a,dest}=borderFixture();
const b=newArmy(S,o,p,['armor']);
const traits={competence:80,aggression:65,loyalty:90,specialization:'infantry'};
// A legacy general has only a name and experience. Preview never migrates it.
a.gen={name:'Legacy General',xp:180};
let before=JSON.stringify(S),profile=commanderProfile(a);
assert.equal(profile.name,'Legacy General');assert.equal(profile.xp,180);assert.equal(JSON.stringify(S),before);
assert.equal(commanderProfile(b).name,commanderProfile(b).name);
commission(G,a);assert.equal(a.gen.name,'Legacy General');assert.equal(a.gen.xp,180);assert.ok(a.gen.traits);
a.gen.traits=traits;a.gen.record={completed:3,setbacks:0};
b.gen={name:'Armor General',xp:180,traits:{...traits,aggression:80,specialization:'armor'},record:{completed:3,setbacks:0}};
assert.equal(commanderCandidates([a,b],'attack')[0].army,a.id);
assert.equal(commanderCandidates([a,b],'blitz')[0].army,b.id);
const base=commanderCandidates([a],'attack')[0];
for(const key of ['competence','loyalty']){
  const old=a.gen.traits[key];a.gen.traits[key]=10;assert.ok(commanderCandidates([a],'attack')[0].score<base.score);a.gen.traits[key]=old;
}
const old=a.gen.traits.aggression;a.gen.traits.aggression=0;assert.ok(commanderCandidates([a],'attack')[0].score<base.score);a.gen.traits.aggression=old;
const score=commanderCandidates([a],'attack')[0].score;giveXP(G,a,220);assert.ok(commanderCandidates([a],'attack')[0].score>score);
const oldRep=commanderProfile(a).reputation;commandOutcome(G,a,'Province secured');assert.ok(commanderProfile(a).reputation>oldRep);
commandOutcome(G,a,'Halted · transit no longer safe');assert.ok(commanderProfile(a).record.setbacks===1);
const order=()=>optionsFor(G,[a,b],dest,sites(G,dest)).find(x=>x.id==='attack');
before=JSON.stringify(S);const plan=order(),brief=orderSummary(G,dest,plan);
assert.ok(JSON.stringify(S)===before);assert.match(brief.commander.reason,/competence.*loyalty.*reputation/);
const expected={kind:'attack',commanderId:b.id,routes:[a,b].map(x=>({id:x.id,from:p,path:[dest]}))};
declareWar(G,o,mex,'Game regression');
assert.equal(startAssault(G,[a,b],dest,mex,{...expected,commanderId:999999}).ok,false);
const r=startAssault(G,[a,b],dest,mex,expected);assert.ok(r.ok,r.msg);assert.equal(r.record.commanderId,b.id);assert.equal(r.record.appointment.manual,true);assert.match(r.record.commander,/Armor General/);
const restored=makeG(W,await unpackState(await packState(S))), saved=restored.S.assaults[0];
assert.equal(saved.commanderId,b.id);assert.deepEqual(saved.appointment,r.record.appointment);
const b2=restored.S.armies.find(x=>x.id===b.id);assert.deepEqual(b2.gen.traits,b.gen.traits);
// A completed operation credits the appointed officer only, and only once.
const count=b2.gen.record.completed,xp=b2.gen.xp;restored.S.prov.o[dest]=o;updateAssaults(restored);updateAssaults(restored);
assert.equal(b2.gen.record.completed,count+1);assert.equal(b2.gen.xp,xp+5);
assert.equal(restored.S.missionReports.filter(x=>x.objective.startsWith('Assault #')).length,1);
console.log('Commander profile purity, legacy name, trait effects, specialty, record, explicit appointment and save passed');
