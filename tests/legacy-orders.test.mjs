import assert from 'node:assert/strict';
import {borderFixture} from './attackFixture.mjs';
import {VERSION} from '../game/js/data.js';
import {packState,unpackState,migrateState,newArmy} from '../game/js/state.js';
import {declareWar,makeG} from '../game/js/sim.js';
import {newFront,refreshSites,rules} from '../game/js/territory.js';

// Oldest supported schema from saveMigrationCore, extended with explicit
// ownership, partial occupation, movement and queued production. Synthetic.
const minimal={v:1,t:123,nations:[{stab:60},{stab:52}],
  prov:{o:[1,0],occBy:[0,-1],occ:[.5,0],q:[[],[{k:'b',id:'hospital',left:14}]]},
  armies:[{id:7,o:0,loc:1,path:[0],prog:3}]};
const bytes='J'+JSON.stringify(minimal);
const migrated=await unpackState(bytes);
assert.deepEqual(migrateState(migrated),{ok:true,from:1,to:VERSION});
for(const k of ['o','occBy','occ','q'])assert.deepEqual(migrated.prov[k],minimal.prov[k],k);
assert.deepEqual(migrated.armies,minimal.armies);
assert.equal(migrated.t,minimal.t);
assert.deepEqual(await unpackState(bytes),minimal);
console.log('BE-5 PASS | synthetic v1 migration preserves owner, claimant, progress and orders');

const {S,G,W,o,mex,dest,a}=borderFixture();
declareWar(G,o,mex,'Legacy save test');
S.prov.occBy[dest]=o;
S.prov.occ[dest]=.5;
a.path=[dest];a.prog=3;
const get=(s,id)=>s.armies.find(u=>u.id===id);
const round=async s=>makeG(W,await unpackState(await packState(s))).S;
const occupation=(s)=>({
  owner:s.prov.o[dest],claim:s.prov.occBy[dest],value:s.prov.occ[dest],
  districts:s.fronts[dest].sites.map(r=>[r.kind,r.owner,r.by,r.progress])
});

// Exercise the pre-front conversion on a modern carrier with legacy fields.
// This is not an archived v1 campaign. The UI percentage changes scales.
const old=structuredClone(S);
old.v=1;
for(const k of ['fronts','siteOrder','scn','start','nextFormation','tally','ach','stats','score','scoreH','papers'])delete old[k];
delete old.prov.mor;
const converted=await round(old);
assert.deepEqual(converted.prov.o,old.prov.o);
assert.equal(converted.prov.occBy[dest],o);
const ownedWeight=converted.fronts[dest].sites.reduce((n,s)=>n+s.weight*
  (s.owner===o?1:s.by===o?s.progress:0),0);
assert.ok(Math.abs(ownedWeight-.5*rules.threshold)<1e-8);
assert.deepEqual(get(converted,a.id).path,[dest]);
assert.equal(get(converted,a.id).prog,3);
assert.deepEqual(occupation(await round(converted)),occupation(converted));
console.log('BE-5 PASS | pre-front conversion retained',ownedWeight,'weight, occupation display',old.prov.occ[dest],'->',converted.prov.occ[dest]);

// Follow the full-world v4 fixture pattern in saveMigration.test.mjs.
S.v=4;S.scn.classicCapture=true;delete S.siteOrder;
const f=S.fronts[dest]=newFront(G,dest);
delete f.cityRules;
f.sites.reverse();
const column=newArmy(S,o,dest,['infantry']);
column.site=f.sites.findIndex(s=>s.kind==='transport');
const target=f.sites.findIndex(s=>s.kind==='city');
assert.ok(column.site>=0 && target>=0 && column.site!==target);
f.sites[column.site].owner=o;
Object.assign(f.sites[target],{by:o,progress:.4});
column.march={to:target,progress:.25,step:.1};
column.priority={p:dest,i:target};
S.siteOrder={[dest]:f.sites.map(s=>s.kind)};
refreshSites(G,dest);
delete S.siteOrder;
const snapshot=s=>{
  const x=get(s,column.id),y=get(s,a.id),sites=s.fronts[dest].sites;
  return {occupation:occupation(s),rules:s.fronts[dest].cityRules,
    kinds:[x.site,x.priority.i,x.march.to].map(i=>sites[i].kind),
    priority:x.priority,march:x.march,strategic:[y.loc,y.path,y.prog]};
};
const expected=structuredClone(snapshot(S));
assert.deepEqual(expected.kinds,['transport','city','city']);
assert.equal(expected.occupation.districts[target][3],.4);
const restored=await round(S);
assert.equal(restored.v,VERSION);
assert.deepEqual(restored.prov.o,S.prov.o);
assert.deepEqual(snapshot(restored),expected);
assert.deepEqual(snapshot(await round(restored)),expected);
console.log('BE-5 PASS | synthetic v4 weighted front, district identities and both orders stable over two loads');
