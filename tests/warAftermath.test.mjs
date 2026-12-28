import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildWorld,createGame,newArmy,packState,unpackState} from '../game/js/state.js';
import {makeG,declareWar,transfer,makePeace,tick} from '../game/js/sim.js';
import {occupationDay} from '../game/js/occupation.js';
import {warBrief} from '../game/js/warBrief.js';
import {availableAims,willingness,achieved} from '../game/js/warAims.js';
import {warRecord} from '../game/js/decisions.js';
import {businessAction,businessTick,businessHTML} from '../game/js/stateBusiness.js';
import {ruleEvaluate} from '../game/js/ai.js';
import {serviceFactor} from '../game/js/recovery.js';
const W=buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json',import.meta.url))));
const S=createGame(W,'USA',678),G=makeG(W,S),o=S.player,m=W.cidx.MEX;
const p=W.provinces.find(q=>q.n==='Texas').id,q=W.edges[p].find(e=>S.prov.o[e.to]===m).to;
const aims=availableAims(G,o,m);
assert.ok(!aims.some(x=>x.kind==='independence'));
declareWar(G,o,m,undefined,aims.find(x=>x.kind==='territory'));
const r=warRecord(S,o,m);
assert.equal(achieved(G,r,true),false);
transfer(G,q,o);
const a=newArmy(S,o,q,['infantry']),n=S.nations[o],money=n.money;
occupationDay(G);occupationDay(G);
assert.equal(n.money,money-.0005);
assert.equal(S.occupations[q].resistance,25);
a.loc=p;
for(let i=0;i<7;i++){S.t+=24;occupationDay(G);}
assert.ok(S.occupations[q].resistance>=60&&serviceFactor(S,q)<1);
assert.match(warBrief(G,m).advice,/garrison/);
const saved=await unpackState(await packState(S));
assert.deepEqual(saved.occupations,S.occupations);
assert.equal(achieved(makeG(W,saved),warRecord(saved,o,m),true),true);
const prior=willingness(G,m,o);
S.nations[m].money=-1;S.nations[m].stab=5;S.nations[m].gov.approval=5;
assert.ok(willingness(G,m,o)>prior);
assert.ok(ruleEvaluate(G,m,'peace'));
makePeace(G,o,m);
assert.equal(r.outcome,'Achieved');
for(let i=0;i<40;i++){S.t+=24;occupationDay(G);}
assert.equal(S.occupations[q],undefined);
declareWar(G,o,m);
transfer(G,q,m);transfer(G,q,o);transfer(G,q,m);
assert.equal(S.occupations[q],undefined);
businessAction(G,'start');businessAction(G,'peace');
S.battles={[p]:{loc:p,id:876,t0:S.t-1,sides:{[o]:{lost:{infantry:1}},[m]:{lost:{infantry:2}}}}};
tick(G);
assert.equal(S.warHeadline.result,'won');
assert.equal(warBrief(G,m).lost.infantry,1);
assert.match(businessHTML(G,String),/Victory at Texas/);
businessAction(G,'decline');
assert.ok(S.business.review);
n.gov.approval=5;for(const member of Object.values(n.gov.cabinet))if(member)member.loy=5;
S.t=S.business.review;businessTick(G);assert.equal(S.business.successor,'Vice president');
console.log('War objectives, negotiated handover, unrest, withdrawal, battle reports and removal passed');

// Declaration choices are validated again if campaign conditions changed.
{
  const T=createGame(W,'USA',919),game=makeG(W,T),ally=W.cidx.CAN;
  const {addTreaty}=await import('../game/js/sim.js');
  const choose=kind=>availableAims(game,o,m).find(a=>a.kind===kind);
  const start=kind=>{declareWar(game,o,m,undefined,choose(kind));return warRecord(T,o,m);};
  const end=(record,expected)=>{makePeace(game,o,m);assert.equal(record.outcome,expected);};
  end(start('peace'),'Achieved');
  end(start('surrender'),'Failed');
  const change=start('change');assert.equal(change.aim.kind,'change');
  T.nations[m].gov.regime='replacement';end(change,'Achieved');
  T.peace={puppets:{[o]:m},dmz:{},repar:[]};
  const free=start('independence');assert.equal(T.peace.puppets[o],undefined);end(free,'Achieved');
  transfer(game,p,m);const rescue=start('liberate');assert.equal(rescue.aim.kind,'liberate');
  transfer(game,p,o);end(rescue,'Achieved');
  declareWar(game,m,ally);addTreaty(game,o,ally,'alliance');
  if(!game.atWar(o,m)){
    const help=start('defense');assert.equal(help.aim.ally,ally);
    makePeace(game,m,ally);end(help,'Achieved');
  }
}
