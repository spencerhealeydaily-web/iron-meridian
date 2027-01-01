import assert from 'node:assert/strict';
import {borderFixture} from './attackFixture.mjs';
import {newArmy,packState,unpackState} from '../game/js/state.js';
import {makeG,declareWar} from '../game/js/sim.js';
import {newFront,sites} from '../game/js/territory.js';

const {G,W,S,o,mex}=borderFixture();
const p=996;
assert.deepEqual(W.towns.filter(t=>['Laredo','Nuevo Laredo'].includes(t[0])).map(t=>[t[0],t[5]]),
  [['Laredo',994],['Nuevo Laredo',996]]);
assert.ok(W.provinces[994].nb.includes(p));
assert.equal(S.prov.o[p],mex);
assert.equal(S.prov.o[994],o);
declareWar(G,o,mex);
const f=S.fronts[p]=newFront(G,p);
const idx=f.sites.findIndex(s=>s.name==='Nuevo Laredo');
assert.ok(idx>0);
const unit=newArmy(S,o,p,['infantry']);
unit.site=idx;
unit.priority={p,i:idx,order:'reserve'};
Object.assign(f.sites[idx],{kind:'town:934,685.5',name:'Laredo',owner:o,progress:.375});
S.siteOrder??={};
S.siteOrder[p]=f.sites.map(s=>s.kind);
const expected=S.siteOrder[p].slice();
expected[idx]='town:933.5,685.5';
const reload=async state=>makeG(W,await unpackState(await packState(state)));
let current=S;
for(let i=0;i<2;i++){
  const game=await reload(current);
  current=game.S;
  const slot=current.fronts[p].sites[idx];
  assert.deepEqual(current.siteOrder[p],expected);
  assert.equal(slot.name,'Nuevo Laredo');
  assert.equal(slot.owner,o);
  assert.equal(slot.progress,.375);
  assert.equal(current.armies.find(a=>a.id===unit.id).priority.i,idx);
}
delete S.fronts[p];
const peace=await reload(S);
assert.deepEqual(sites(peace,p).map(s=>s.kind),expected);
console.log('Border attribution, old district order, occupation and two reloads passed');
const {alignBanks,bridge}=await import('../game/js/corridor.js');
for(const pid of [994,996]){
 const towns=[['Laredo',0,0,0,0,pid],['Nuevo Laredo',0,0,0,0,996]];
 const result=alignBanks({...W,towns});
 assert.deepEqual(result[0].slice(1,3),bridge[0]);
 assert.deepEqual(result[1].slice(1,3),bridge.at(-1));
 assert.equal(towns[0][1],0);
 assert.equal(towns[0][5],pid);
}
