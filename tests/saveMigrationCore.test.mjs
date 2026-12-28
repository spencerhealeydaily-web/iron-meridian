import assert from 'node:assert/strict';
import {migrateState,packState,unpackState} from '../game/js/state.js';
import {VERSION} from '../game/js/data.js';
assert.equal(VERSION,5);
const old={v:4,t:77,player:0,nations:[{stab:60,money:10}],prov:{o:[0],q:[[{k:'b',id:'hospital',left:14,tot:48,c:{money:1,steel:8}}]]},fronts:{0:{sites:[{kind:'city'},{kind:'transport'},{kind:'hospital'},{kind:'economy'}],timer:3}},armies:[{id:1,o:0,loc:0,site:2,march:{to:0,progress:.6},priority:{p:0,i:0},u:[{t:'infantry',formation:5}]}],damage:{0:{severity:40,hits:{0:70}}}};
const original=JSON.stringify(old),packed=await packState(old),m=await unpackState(packed);
assert(migrateState(m).ok);assert.equal(m.v,5);assert.equal(m.t,old.t);
assert.deepEqual(m.siteOrder[0],['city','transport','hospital','economy']);
assert.equal(m.fronts[0].cityRules,undefined);assert.equal(m.fronts[0].timer,3);
assert.deepEqual(m.armies,old.armies);assert.deepEqual(m.prov.q,old.prov.q);assert.deepEqual(m.nations,old.nations);
assert.deepEqual(m.damage[0],{...old.damage[0],structures:{}});
assert.equal(JSON.stringify(old),original);
assert.deepEqual(await unpackState(packed),old.v?{...old,fx:[]}:old);
const again=JSON.stringify(m);assert(migrateState(m).ok);assert.equal(JSON.stringify(m),again);
for(const v of [1,2,3]){
 const x={v,nations:[{stab:60}],prov:{o:[0]},t:123,nextFormation:9};
 assert(migrateState(x).ok);assert.equal(x.v,5);assert.equal(x.t,123);assert.equal(x.nextFormation,9);
}
assert.equal(migrateState({v:6,nations:[],prov:{}}).ok,false);
console.log('v1–v5 migration, legacy rules, original bytes, local indices, payments and damage preservation OK');
