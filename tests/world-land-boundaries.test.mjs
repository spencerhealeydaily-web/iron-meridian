import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {review} from '../tools/check-world-land.mjs';

function fixture(n){
  return {countries:{A:{code:'A'}},provinces:Array.from({length:n},(_,id)=>
    ({id,c:'A',x:0,y:0,lat:0,lon:0,nb:[]}))};
}
for(const n of [0,1,99,100,101,200,201,2788]){
  const result=review(fixture(n),n);
  assert.deepEqual(result.errors,[]);
  assert.deepEqual(result.warnings,[]);
  assert.equal(result.ranges.length,Math.ceil(n/100));
  let next=0;
  for(const [first,last,count,e,w] of result.ranges){
    assert.deepEqual([first,last,count,e,w],[next,next+count-1,Math.min(n-next,100),0,0]);
    next=last+1;
  }
  assert.equal(next,n);
}
assert.throws(()=>review({provinces:[]}),/Expected provinces/);
assert.deepEqual(review(fixture(0)).errors,['Expected 2788 land records, found 0']);
const world=fixture(101), p=world.provinces;
p[99].nb=[100];
assert.deepEqual(review(world,101).ranges,[[0,99,100,0,1],[100,100,1,0,0]]);
p[100].nb=[99];
assert.deepEqual(review(world,101).ranges,[[0,99,100,0,0],[100,100,1,0,0]]);
p[99].nb=[];
assert.deepEqual(review(world,101).warnings,['100 → 99 lacks reverse link']);
p[99]=null;
assert.deepEqual(review(world,101).ranges,[[0,99,100,1,0],[100,100,1,1,0]]);
delete p[99];
assert.deepEqual(review(world,101).errors,['99 — missing record','100 — missing or misindexed neighbor 99']);
for(const [patch,expected] of [
  [{id:1},'record ID 1'],[{c:'constructor'},'country constructor'],
  [{nb:null},'missing neighbor array'],[{nb:[0]},'self-link'],
  ...[-1,1,0.5,'0'].map(j=>[{nb:[j]},'missing or misindexed neighbor '+j]),
  ...['x','y','lat','lon'].map(k=>[{[k]:NaN},k+' not finite'])
]){
  const f=fixture(1);
  Object.assign(f.provinces[0],patch);
  assert.deepEqual(review(f,1).errors,['0 — '+expected]);
}
const f=fixture(2788);
f.provinces[2787].nb=[0,0];
assert.deepEqual(review(f).ranges.at(-1),[2700,2787,88,1,1]);
assert.equal(review(f).links,1);
const script=fileURLToPath(new URL('../tools/check-world-land.mjs',import.meta.url));
function cli(status,...args){
  const res=spawnSync(process.execPath,[script,...args],{encoding:'utf8'});
  assert.equal(res.status,status,res.stderr);
  return JSON.parse(res.stdout);
}
const dir=mkdtempSync(join(tmpdir(),'land-test-'));
try{
  const path=join(dir,'world.json');
  writeFileSync(path,JSON.stringify(f));
  assert.deepEqual(cli(1,path).errors,['2787 — duplicate neighbor']);
  f.provinces[2787].nb.pop();
  writeFileSync(path,JSON.stringify(f));
  assert.deepEqual(cli(0,path).warnings,['2787 → 0 lacks reverse link']);
}finally{rmSync(dir,{recursive:true,force:true})}
const real=cli(0);
assert.deepEqual(real.errors,[]);
assert.deepEqual(real.warnings,[]);
assert.deepEqual(real.ranges.at(-1),[2700,2787,88,0,0]);
console.log('Land boundaries passed',real.records,real.links,real.sha256);
