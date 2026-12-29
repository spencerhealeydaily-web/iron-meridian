import assert from 'node:assert/strict';
import {borderFixture} from './attackFixture.mjs';
import {newArmy,packState,unpackState} from '../game/js/state.js';
import {makeG,declareWar,tick} from '../game/js/sim.js';
import {sites} from '../game/js/territory.js';
import {reviewFlank} from '../game/js/localOrders.js';
import {startAssault,setOperationLevel} from '../game/js/assault.js';
import {operationHolds} from '../game/js/operationControl.js';

// These are authority settings in today's campaign. Neither is a complete
// implementation of the proposed Quick/Direct interfaces. Compare only the
// shared strategic order through arrival, before autonomous district decisions.
const {S,W,G,o,mex,p,dest,a,preview}=borderFixture();
declareWar(G,o,mex,'Parity fixture');
S.nations[o].ammo=100;
const routes=preview().plan.reachable.map(({a,path})=>({id:a.id,from:a.loc,path}));
const result=startAssault(G,[a],dest,mex,{kind:'attack',routes});
assert.ok(result.ok,result.msg);
const id=result.record.id;
const initial=await packState(S);
const unit=g=>g.S.armies.find(u=>u.id===a.id);
function state(g){
  const s=g.S,u=unit(g),nation=s.nations[o];
  assert.ok(Number.isFinite(nation.oil)&&Number.isFinite(nation.ammo));
  return {hour:s.t,province:u.loc,path:[...u.path],progress:u.prog,
    oil:nation.oil,ammo:nation.ammo,owner:s.prov.o[dest],
    controller:s.fronts[dest]?.controller,claimant:s.prov.occBy[dest],occupation:s.prov.occ[dest]};
}
async function run(level,reload){
  let g=makeG(W,await unpackState(initial));
  assert.ok(setOperationLevel(g,id,level).ok);
  const authority=()=>{
    assert.equal(g.S.assaults.find(r=>r.id===id).control.level,level);
    assert.equal(operationHolds(g.S,unit(g),dest),level==='Tactical');
  };
  authority();
  const history=[state(g)];
  for(let i=0;i<240;i++){
    tick(g);
    if(!i){
      assert.ok(unit(g).prog>0 && unit(g).loc===p);
      if(reload){
        const before=state(g);
        g=makeG(W,await unpackState(await packState(g.S)));
        assert.deepEqual(state(g),before);
        authority();
      }
    }
    history.push(state(g));
    if(unit(g).loc===dest){
      assert.ok(g.S.fronts[dest]);
      return history;
    }
  }
  assert.fail('did not reach destination in 240 ticks');
}
const baseline=await run('Operational',false);
for(const level of ['Operational','Tactical']){
  for(const reload of [true,false]){
    if(level==='Operational'&&!reload)continue;
    assert.deepEqual(await run(level,reload),baseline,level+' reload='+reload);
  }
}
console.log('BE-4 authority proxy PASS | four traces through arrival',baseline.at(-1));

// Same local order on the Texas fixture used for BE-3. Re-check the live API
// after a material detour. Both campaign panels use this preview contract.
const list=sites(G,p),gate=list.findIndex(s=>s.kind==='transport'),city=list.findIndex(s=>s.kind==='city');
const group=['infantry','armor'].map(k=>newArmy(S,o,p,[k]));
for(const u of group)u.site=gate;
S.boroughs??={};
S.boroughs[p]={...S.boroughs[p],works:{}};
const issue=accepted=>reviewFlank(G,p,list,group,city,accepted);
const before=structuredClone(group),old=issue();
assert.match(old.text,/\+35%/);
S.boroughs[p].works.city={type:'block',hp:4};
const fresh=issue(old.key);
assert.match(fresh.text,/\+20%/);
assert.ok(!fresh.committed);
assert.deepEqual(group,before,'Changed forecast must preserve orders until accepted');
assert.ok(issue(fresh.key).committed);
assert.ok(group.every(u=>u.priority.i===city));
assert.ok(fresh.text.includes('via '+list[group[1].priority.via].name+' ('));
console.log('BE-4 revised forecast PASS | +35% to +20% required confirmation');
