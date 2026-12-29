import assert from 'node:assert/strict';
import {analyze} from '../tools/laredo-pairs.mjs';
const pair=i=>({id:'p'+i,build:'0c365c7',games:[
  {attack:'P1',defend:'P2',file:i+'a.json'},{attack:'P2',defend:'P1',file:i+'b.json'}]});
const pairs=Array.from({length:20},(_,i)=>pair(i));
// Synthetic data for threshold tests only. Every supplied log must replay.
function sample(win=true){
  const moves=win?['guard','guard','north','north','north','guard','guard','guard']:Array(8).fill('guard');
  return {turn:8,side:'both',opening:'Road rush',bridge:win?'Attacker':'Defender',damage:0,escaped:win,
    log:moves.map(d=>({a:'road',d,exit:'north'}))};
}
assert.equal(analyze(pairs.slice(0,14),()=>sample())[0].review,'insufficient trials');
assert.equal(analyze(pairs.slice(0,15),()=>sample())[0].review,'review attacker advantage');
assert.equal(analyze(pairs,()=>sample(false))[0].review,'review defender advantage');
const exact=analyze(pairs,f=>sample(parseInt(f)<13))[0];
assert.equal(exact.escaped,26);
assert.equal(exact.review,'no threshold crossed');
assert.throws(()=>analyze([pair(0),pair(0)],()=>sample()),/repeated/);
const bad=pair(1);bad.games.reverse();bad.games[1].attack='P2';
assert.throws(()=>analyze([bad],()=>sample()),/reverse/);
for(const change of [{turn:7},{side:'d'},{bridge:'Contested'},{log:[]}]){
  assert.throws(()=>analyze([pair(0)],()=>({...sample(),...change})));
}
console.log('Paired seat checks, replay, report exclusions and strict 65% threshold passed');
