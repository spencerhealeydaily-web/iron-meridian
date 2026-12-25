import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildWorld,createGame,packState,unpackState} from '../game/js/state.js';
import {makeG,tick} from '../game/js/sim.js';
import {businessAction,council,businessHTML} from '../game/js/stateBusiness.js';
import {seat,officeFor} from '../game/js/seats.js';
for(const code of ['USA','CHN','KEN']){
 const W=buildWorld(JSON.parse(fs.readFileSync('game/data/world.json')));
 let S=createGame(W,code,678),G=makeG(W,S),o=S.player;
 const to=W.cidx.CAN;
 const resume=async()=>{const saved=await packState(S);const prev=JSON.stringify(S.business);S=await unpackState(saved);G=makeG(W,S);assert.equal(JSON.stringify(S.business),prev);assert.ok(!businessHTML(G,String).includes('NaN'));};
 const act=(key)=>businessAction(G,key,to);
 await resume();
 console.log(code,officeFor(code),seat(G,o).scene,council(G).body,council(G).elect);
 act('start');await resume();
 if(council(G).elect)act('peace');
 act('territorial');act('vote');act('publish');await resume();
 G.addOp(to,o,100);act('relief');assert.ok(S.business.trip);await resume();
 tick(G);assert.ok(S.business.trip.stage!=='Motorcade');await resume();
 for(let i=0;i<30&&S.business.trip?.stage!=='Summit';i++)tick(G);
 assert.equal(S.business.trip?.stage,'Summit');await resume();
 act('meet');assert.ok(S.business.pact);act('fund');assert.ok(S.business.pact.paid);await resume();
 const due=S.business.pact.due;while(S.t<due)tick(G);
 await resume();assert.ok(!S.business.pact&&!S.business.trip);
 console.log(code,S.t,S.business.latest);
}

// Final continuity playtest. Only the initial diplomatic offer is staged.
import {respond,ask,officeTick} from '../game/js/presidency.js';
import {recruit} from '../game/js/sim.js';
{
  const W=buildWorld(JSON.parse(fs.readFileSync('game/data/world.json')));
  let S=createGame(W,'USA',71),G=makeG(W,S);
  const o=S.player,j=W.cidx.GBR,p=W.provinces.find(q=>q.n==='Texas').id;
  async function reload(){
    S=await unpackState(await packState(S));
    G=makeG(W,S);
  }
  S.t=8;
  S.offers=[{from:j,id:667,type:'trade',t:S.t,text:'Review trade terms.'}];
  officeTick(G);
  const call=()=>S.presidency.items.find(x=>x.kind==='leader'&&x.country===j);
  assert.ok(call());
  await reload();
  ask(G,call(),'What evidence supports this report?');
  await reload();
  assert.match(call().lines.at(-1)[1],/Confidence/);
  assert.ok(respond(G,call(),'answer'));
  await reload();
  assert.equal(call().status,'answered');
  businessAction(G,'start');
  businessAction(G,'territorial');
  assert.ok(recruit(G,o,p,'infantry').ok);
  await reload();
  for(let i=0;i<168&&S.contracts[0].status==='Ordered';i++)tick(G);
  assert.equal(S.contracts[0].status,'Delivered');
  await reload();
  businessAction(G,'vote');
  const prior=S.nations[o].gov.approval;
  businessAction(G,'decline');
  await reload();
  assert.equal(S.nations[o].gov.approval,prior-5);
  assert.match(S.business.latest,/declines comment/);
  assert.ok(S.decisions.find(x=>x.title==='Press conference'));
  console.log('Call, evidence, consultation, order, delivery and political reaction survived reloads.');
}
