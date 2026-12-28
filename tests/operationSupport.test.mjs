import assert from 'node:assert/strict';
import {borderFixture} from './attackFixture.mjs';
import {newArmy,setB,packState,unpackState} from '../game/js/state.js';
import {declareWar,makeG,tick} from '../game/js/sim.js';
import {startAssault} from '../game/js/assault.js';
import {airMissions,setMission} from '../game/js/airwar.js';
import {landFlights} from '../game/js/airbridge.js';
import {supportQuote,requestSupport,cancelSupport,supportBeforeTick,supportAfterTick,holdForSupport} from '../game/js/operationSupport.js';
import {operationOverlay} from '../game/js/assaultOverlay.js';
function fixture(){
  const f=borderFixture(),{G,S,W,o,mex,p,dest,a}=f;
  S.armies=[a];S.nations[o].oil=10000;S.nations[o].money=10000;
  declareWar(G,o,mex,'Game support regression');
  setB(S,p,'airbase',3);setB(S,p,'port',3);
  const z=startAssault(G,[a],dest,mex,{routes:[{id:a.id,from:p,path:[dest]}]});
  assert.ok(z.ok,z.msg);return {...f,r:z.record};
}
{
  const {G,S,W,o,mex,p,dest,a,r}=fixture(),wing=newArmy(S,o,p,['bomber','bomber']);
  const enemy=newArmy(S,mex,dest,['infantry']);
  const before=JSON.stringify(S),quote=supportQuote(G,r,'strike',wing.id);
  assert.ok(!quote.reason,quote.reason);
  const rows=operationOverlay(G,true),world=operationOverlay(G,false);
  assert.equal(rows[0].routes[0].points.at(-1),dest);assert.equal(world[0].routes.length,0);
  assert.equal(JSON.stringify(S),before,'preview/map must not change campaign');
  const q=requestSupport(G,r.id,'strike',wing.id).request;
  assert.equal(q.status,'Requested');assert.equal(S.nations[o].oil,10000);
  assert.equal(requestSupport(G,r.id,'strike',wing.id).ok,false);
  const saved=makeG(W,await unpackState(await packState(S))),R=saved.S,rr=R.assaults[0],qq=rr.support[0];
  R.t=qq.launchAt;
  supportBeforeTick(saved);assert.equal(qq.status,'Launched');assert.equal(R.nations[o].oil,10000-quote.oil);
  const target=R.armies.find(a=>a.id===enemy.id),hp=target.u[0].hp;
  airMissions(saved);supportAfterTick(saved);assert.equal(qq.status,'Hit reported');assert.ok(target.u[0].hp<hp);
  assert.equal(saved.S.armies.find(a=>a.id===wing.id).mis,null);
  assert.match(supportQuote(saved,rr,'strike',wing.id).reason,/turnaround/);
  assert.equal(R.missionReports.filter(m=>m.objective.includes('Air strike')).length,1);
  assert.ok(R.missionReports[0].cost.includes(quote.oil.toFixed(2)));
  supportAfterTick(saved);assert.equal(R.missionReports.filter(m=>m.objective.includes('Air strike')).length,1);
  const fresh=newArmy(R,o,p,['fighter']);
  const q2=requestSupport(saved,rr.id,'superiority',fresh.id).request;
  assert.ok(q2);setB(R,p,'airbase',0);R.t=q2.launchAt;supportBeforeTick(saved);
  assert.equal(q2.status,'Cancelled');assert.equal(q2.oilSpent,0);
}
{
  const {G,S,W,o,p,dest,a,r}=fixture(),origin=W.coreProvs[o].find(i=>i!==p&&!S.fronts[i]);
  setB(S,origin,'airbase',3);const lift=newArmy(S,o,origin,['infantry','infantry']);
  const q=supportQuote(G,r,'airlift',lift.id,p);assert.ok(!q.reason,q.reason);
  const req=requestSupport(G,r.id,'airlift',lift.id,p);assert.ok(req.ok,req.msg);
  assert.equal(S.armies.some(a=>a.id===lift.id),false);assert.equal(S.nations[o].oil,10000-q.oil);
  S.t=req.request.due;landFlights(G,()=>{});supportAfterTick(G);
  const delivered=S.armies.find(a=>a.id===lift.id);assert.equal(delivered.loc,p);assert.equal(delivered.path.at(-1),dest);
  assert.ok(r.ids.includes(lift.id));assert.ok(r.reinforcements.includes(lift.id));assert.equal(req.request.status,'Delivered');
}
function convoy(){
  const f=fixture(),{G,S,W,o,p,dest,r}=f;
  const from=W.provinces.find(q=>q.n==='Louisiana').id;
  setB(S,from,'port',3);const troops=newArmy(S,o,from,['infantry']),fleet=newArmy(S,o,from,['navy']);
  const quote=supportQuote(G,r,'sea',troops.id,p,fleet.id);assert.ok(!quote.reason,quote.reason);
  fleet.loc=quote.path[0]; // stationary fleet already covering embarkation zone
  const req=requestSupport(G,r.id,'sea',troops.id,p,fleet.id);assert.ok(req.ok,req.msg);
  return {...f,troops,fleet,q:req.request,from};
}
{
  const {G,S,W,o,p,dest,r,troops,fleet,q,from,a}=convoy();
  assert.equal(q.status,'Loading');assert.deepEqual(troops.path,[]);
  assert.equal(requestSupport(G,r.id,'sea',troops.id,p,fleet.id).ok,false);
  S.t=q.loadUntil;supportBeforeTick(G);
  assert.equal(q.status,'Launched');assert.equal(troops.loc,from);assert.equal(troops.path.at(-1),p);
  assert.equal(S.nations[o].oil,10000-q.oil);
  fleet.loc=from;assert.ok(holdForSupport(G,troops));fleet.loc=q.path[0];assert.equal(holdForSupport(G,troops),false);
  troops.prog=W.edges[from].find(e=>e.to===q.path[0]).km-1;
  tick(G);assert.equal(troops.loc,q.path[0]);assert.equal(troops.path.at(-1),p);
  troops.prog=W.edges[troops.loc].find(e=>e.to===p).km-1;
  tick(G);assert.equal(troops.loc,p);assert.ok(r.ids.includes(troops.id));assert.equal(q.status,'Delivered');
  assert.ok(q.oilSpent>=q.oil);assert.equal(troops.supportSea,undefined);
}
{
  const {G,S,W,p,troops,q,from}=convoy();S.t=q.loadUntil;supportBeforeTick(G);
  troops.prog=W.edges[from].find(e=>e.to===q.path[0]).km-1;tick(G);
  const loc=troops.loc;setB(S,p,'port',0);supportBeforeTick(G);
  assert.equal(q.status,'Diverting');assert.equal(troops.loc,loc);assert.notEqual(troops.path.at(-1),p);
}
{
  const {G,S,r,q,troops}=convoy();assert.ok(cancelSupport(G,r.id,q.id).ok);
  assert.equal(q.status,'Cancelled');assert.equal(q.oilSpent,0);assert.equal(troops.supportSea,undefined);
}
console.log('Operation overlays are read-only; air scheduling, reservation, cost, turnaround, loss of base, airlift, convoy escort, loading, delivery and lost-port diversion passed');

{
  const {G,S,o,mex,p,dest,r}=fixture(),b=newArmy(S,o,p,['bomber']);
  const miss=requestSupport(G,r.id,'strike',b.id).request;S.t=miss.launchAt;
  supportBeforeTick(G);airMissions(G);supportAfterTick(G);assert.equal(miss.status,'Missed');
  const f=newArmy(S,o,p,['fighter']),opposing=newArmy(S,mex,dest,Array(8).fill('fighter'));
  assert.ok(setMission(G,opposing,'superiority',dest).ok);
  const intercepted=requestSupport(G,r.id,'superiority',f.id).request;assert.ok(intercepted);
  S.t=intercepted.launchAt;supportBeforeTick(G);airMissions(G);supportAfterTick(G);
  assert.equal(intercepted.status,'Intercepted');
}
console.log('Separate missed and intercepted sortie outcomes passed');
