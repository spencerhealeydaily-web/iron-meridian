import {aiDaily} from "../game/js/ai.js";
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildWorld,createGame,newArmy,packState,unpackState,setB} from '../game/js/state.js';
import {makeG,declareWar,makePeace,armyDomain,transfer,provOutput,refreshWars} from '../game/js/sim.js';
import {tickFronts,rules,initFronts} from '../game/js/territory.js';
const W=buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json',import.meta.url))));
const S=createGame(W,'USA',12345), G=makeG(W,S);
const A=W.cidx.CAN,B=W.cidx.USA,p=W.coreProvs[B][1];
declareWar(G,A,B,'test');
S.armies=[];
setB(S,p,'fort',0);
const tick=(n=1)=>{while(n--) tickFronts(G,armyDomain,transfer)};
const front=()=>S.fronts[p];
newArmy(S,A,p,['fighter']);
tick(); assert.equal(front(),undefined);
const a=newArmy(S,A,p,['infantry']);
a.priority={p,i:1}; a.sup=0;
tick(); assert.ok(a.march); assert.equal(front().sites[1].progress,0);
while(a.march) tick(); const slow=front().sites[1].progress;
const b=newArmy(S,B,p,['infantry']); b.site=1;
tick(); assert.equal(front().sites[1].progress,slow);
assert.ok(front().sites[1].contested);
b.loc=W.coreProvs[B][2]; a.sup=1;
tick(); assert.ok(front().sites[1].progress>slow);
const income=provOutput(G,p).money;
tick(3); assert.equal(front().share,front().sites[1].weight);
assert.ok(provOutput(G,p).money<income);
assert.equal(S.prov.o[p],B);
aiDaily(G,A); assert.deepEqual(a.path,[]);
const saved=await unpackState(await packState(S));
assert.deepEqual(makeG(W,saved).S.fronts[p],front());
a.loc=W.coreProvs[A][0]; b.loc=p; tick(5);
assert.equal(front(),undefined);
b.loc=W.coreProvs[B][2]; a.loc=p; a.priority=null;
for(let h=0;h<25 && !front()?.timer;h++) tick();
assert.equal(front().controller,A); assert.equal(S.prov.o[p],B);
tick(rules.secureHours-2); assert.equal(S.prov.o[p],B);
b.loc=p; b.site=a.site; const paused=front().timer; tick(); assert.equal(front().timer,paused);
b.loc=W.coreProvs[B][2]; tick(rules.secureHours); assert.equal(S.prov.o[p],A);
assert.equal(front(),undefined);
delete S.fronts; S.prov.occBy[p]=B; S.prov.occ[p]=.4; initFronts(G);
assert.ok(front().sites[0].progress>0);
// A late-stage legacy capture already denies output on the captured sites.
delete S.fronts; S.prov.occ[p]=.95; initFronts(G);
assert.ok(front().share>0 && front().output<1);
makePeace(G,A,B); assert.equal(front(),undefined);
assert.equal(S.prov.occ[p],0); assert.equal(S.prov.occBy[p],-1);

// A non-hostile replacement force must be able to finish a campaign even
// if it enters after the first faction took the city and then withdrew.
const C=W.cidx.MEX;
S.armies=[]; S.wars=[[B,A,S.t],[C,A,S.t]];
refreshWars(G);
const first=newArmy(S,B,p,['infantry']);
for(let h=0;h<20 && !front()?.share;h++) tick();
assert.ok(front().share>30);
first.loc=W.coreProvs[B][2];
newArmy(S,C,p,['infantry']);
const defender=newArmy(S,A,p,['infantry']);
tick(); assert.ok(front().sites[0].contested);
defender.loc=W.coreProvs[A][0];
tick(); assert.equal(front().sites[0].owner,A);
tick(40); assert.equal(S.prov.o[p],C); assert.equal(front(),undefined);
console.log('Territorial control OK');

// The real tick moves into a different district before resolving combat.
const {tick:hour,moveArmy,splitArmy,canMerge}=await import('../game/js/sim.js');
const {sites}=await import('../game/js/territory.js');
const {BLD_ORDER}=await import('../game/js/data.js');
const home=W.coreProvs[B].find(i=>W.provinces[i].coast);
const state=createGame(W,'USA',321), game=makeG(W,state);
state.armies=[];
for(const k of BLD_ORDER) setB(state,home,k,1);
const districts=sites(game,home);
assert.ok(BLD_ORDER.every(k=>districts.some(s=>s.art===k)));
assert.equal(districts.reduce((n,s)=>n+s.weight,0),100);
const lab=districts.findIndex(s=>s.art==='lab');
setB(state,home,'lab',3);
assert.ok(sites(game,home)[lab].weight>districts[lab].weight);
state.wars=[[B,A,0]]; refreshWars(game);
const guard=newArmy(state,B,home,['infantry']);
guard.priority={p:home,i:0};
const group=newArmy(state,A,home,['infantry','infantry']);
group.priority={p:home,i:lab};
const initial=group.u[0].hp;
hour(game);
assert.ok(group.march && !game.btl.has(home));
const packed=await unpackState(await packState(state));
assert.deepEqual(makeG(W,packed).S.armies.find(a=>a.id===group.id).march,group.march);
while(group.march) hour(game);
assert.equal(group.site,lab);
assert.equal(group.u[0].hp,initial);
assert.ok(!game.btl.has(home));
const split=splitArmy(game,group,[1]);
assert.ok(canMerge(group,split,game));
split.priority={p:home,i:1};
hour(game);
assert.equal(canMerge(group,split,game),false);
while(split.march) hour(game);
assert.ok(state.fronts[home].sites[1].progress>0);
assert.equal(state.fronts[home].sites[lab].owner,A);
assert.ok(moveArmy(game,guard,home).ok);
guard.priority={p:home,i:lab};
for(let i=0;i<8 && !game.btl.has(home);i++) hour(game);
assert.ok(game.btl.has(home));
assert.ok(state.fronts[home].sites[lab].contested);
assert.ok(!state.fronts[home].sites[1].contested);
assert.ok(group.u[0].hp<initial);
assert.equal(split.u[0].hp,initial);
console.log('Site orders, local battles and upgrades OK');

// Holding one low-value outpost still develops control through presence,
// while securing multiple buildings in parallel finishes earlier.
function duration(count) {
  state.armies=[]; state.fronts={}; state.prov.o[home]=B;
  state.prov.occBy[home]=-1; state.prov.occ[home]=0;
  for(let n=0;n<count;n++) {
    const a=newArmy(state,A,home,['infantry']);
    if(count===1) a.priority={p:home,i:lab};
  }
  for(let h=1;h<=150;h++) {
    tickFronts(game,armyDomain,transfer);
    if(state.prov.o[home]===A) return h;
  }
  assert.fail('occupation stalled');
}
assert.ok(duration(1)>duration(3));
console.log('Automatic multi-objective occupation beats passive presence');
