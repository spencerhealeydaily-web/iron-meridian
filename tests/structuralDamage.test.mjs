import assert from 'node:assert/strict';
import {hitStructure,repairStructures,structuralDamage,structurallyClosed} from '../game/js/structuralDamage.js';
import {operates} from '../game/js/territory.js';
import {recoveryTick} from '../game/js/recovery.js';
const S={player:0,t:0,prov:{o:[0],pop:[1000],fall:[0]},nations:[{alive:true},{alive:true}],fronts:{0:{cityRules:1,sites:[{kind:'hospital',owner:0,contested:true}]}},log:[]};
const G={S,W:{P:1,provinces:[{n:'Test',nb:[]}]},btl:new Set()};
for(let i=0;i<12;i++){S.t++;recoveryTick(G);}
assert.equal(structuralDamage(S,0,'hospital'),72);assert(structurallyClosed(S,0,'hospital'));
assert.equal(operates(S,0,'hospital'),false);
assert.equal(structuralDamage(S,0,'lab'),0);
delete S.fronts[0];S.prov.o[0]=1;
const copy=JSON.parse(JSON.stringify(S));assert.equal(structuralDamage(copy,0,'hospital'),72);
assert.equal(operates(copy,0,'hospital'),false);
copy.damage[0].contract=1;copy.t++;recoveryTick({...G,S:copy});
assert.equal(structuralDamage(copy,0,'hospital'),68);assert.equal(operates(copy,0,'hospital'),true);
const record={};hitStructure(record,'industry',80);const st={damage:{0:record}};assert.equal(structuralDamage(st,0,'economy'),80);assert(!repairStructures(record,79));assert(repairStructures(record,1));
console.log('Structural damage follows sites through occupation, service closure, save and repairs OK');
