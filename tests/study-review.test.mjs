import assert from 'node:assert/strict';
import {review} from '../tools/study-review.mjs';
const players=Array.from({length:10},(_,i)=>({id:'P'+i,group:i<5?'new':'experienced',identifiedBlock:true,queuedRepair:true,explainedFlank:true,coached:i>=8,failedOrderExplained:true,previewAccurate:i!==3,interventions:i%4,decisions:['turn','withdraw'],notes:'Synthetic test only'}));
const feedback={turn:3,expected:'move',observed:'held',alternative:'wait',logAgrees:true};
const pairs=[],files={};
for(let i=0;i<10;i+=2)for(const opening of ['Road rush','Engineer flank','Staged withdrawal']){
 const id='p'+pairs.length;
 pairs.push({id,build:'test',games:[0,1].map(k=>{
   const file=id+k+'.json';
   files[file]={opening,turn:8,side:'both',escaped:true,damage:0,bridge:'Attacker',log:['guard','guard','north','north','north','guard','guard','guard'].map(d=>({a:'road',d,exit:'north'}))};
   return {file,attack:'P'+(i+k),defend:'P'+(i+1-k),feedback:{attack:feedback,defend:feedback}};
 })});
}
const run=()=>review({build:'test',players,pairs},f=>files[f]);
const r=run();
assert.ok(r.cohortReady&&r.pairedCoverage&&r.clarity.meetsTarget);
assert.deepEqual(r.trustReview,['P3']);
assert.deepEqual(r.workloadReview,['P3','P7']);
assert.ok(r.balance.every(row=>row.review==='insufficient trials'));
pairs.pop();assert.equal(run().pairedCoverage,false);
players[0].coached=true;assert.equal(run().clarity.meetsTarget,false);
delete pairs[0].games[0].feedback;assert.throws(run,/debrief/);
console.log('Study coverage, clarity boundary, missing feedback and workload passed');
import {template} from '../tools/study-template.mjs';
for(const size of [8,10,12]){
 const t=template('study',size);
 assert.equal(t.pairs.length,3*size/2);
 assert.equal(new Set(t.pairs.flatMap(p=>p.games.map(g=>g.file))).size,3*size);
 for(const p of t.pairs)assert.equal(p.games[0].attack,p.games[1].defend);
 assert.throws(()=>review(t,()=>{}),/experience/);
}
