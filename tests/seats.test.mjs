import fs from 'node:fs';
import assert from 'node:assert/strict';
import {buildWorld,createGame} from '../game/js/state.js';
import {seat,officeFor} from '../game/js/seats.js';
import {network} from '../game/js/streets.js';
import {aerialPlan,surveyURL} from '../game/js/aerialPlans.js';
const W=buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json',import.meta.url))));
const S=createGame(W,'USA',678),G={S,W};
const rows=['# National seats and scene coverage','','Generated with `node tests/seats.test.mjs --write`. Office names identify the institution. Artwork is illustrative. Regional scenes stay active until a dedicated survey passes alignment and routing checks.','','| Country | Province | Institution | Office | Survey | Coverage |','| --- | --- | --- | --- | --- | --- |'];
const checked=new Set();
for(const [i,code] of W.codes.entries()){
  const a=seat(G,i),room=officeFor(code);
  assert.ok(fs.existsSync('game/assets/'+(room==='office'?'':'offices/')+room+'.webp'));
  if(!a){rows.push('| '+code+' | No land | — | '+room+' | — | — |');continue;}
  assert.ok(fs.existsSync('game/'+surveyURL(a.scene)));
  assert.equal(!!a.bespoke,['CAN','AUS','USA'].includes(code));
  const key=a.scene+'/'+a.mirror;
  if(!checked.has(key)){
    const plan=aerialPlan(a.scene,a.mirror),net=network(plan);
    for(const [i,p] of plan.sites.entries()){
      assert.ok(p[0]>0&&p[0]<1536&&p[1]>0&&p[1]<1024);
      if(i>0&&i<12)assert.deepEqual(p,[plan.parcels[i].x,plan.parcels[i].y]);
      if(i<12)assert.ok(net.route(12,i)&&net.route(i,12,true));
    }
    if(a.bespoke)assert.equal(room===a.scene||code==='USA',true);
    if(code==='USA'){
      assert.deepEqual(plan.sites[1],[480,386]);assert.deepEqual(plan.sites[11],[348,572]);
    }
    checked.add(key);
  }
  rows.push('| '+[code,a.place,a.title,room,key,a.bespoke?'Dedicated':'Regional'].join(' | ')+' |');
}
const report=rows.join('\n')+'\n';
if(process.argv.includes('--write'))fs.writeFileSync('CAPITAL_SCENES.md',report);
assert.equal(fs.readFileSync('CAPITAL_SCENES.md','utf8'),report);
console.log(W.codes.length+' seats and '+checked.size+' survey orientations verified');
