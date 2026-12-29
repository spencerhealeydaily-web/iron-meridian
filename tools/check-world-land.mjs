import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export function review(world, expected=2788) {
  const {provinces:p,countries}=world;
  if(!Array.isArray(p)||!countries)throw Error('Expected provinces and countries');
  const errors=[],warnings=[],ranges=[];
  let links=0;
  if(p.length!==expected)errors.push('Expected '+expected+' land records, found '+p.length);
  const neighbors=p.map(q=>new Set(Array.isArray(q?.nb)?q.nb:[]));
  for(let start=0;start<p.length;start+=100){
    const end=Math.min(start+100,p.length),before=errors.length,w=warnings.length;
    for(let i=start;i<end;i++){
      const q=p[i],fail=msg=>errors.push(i+' — '+msg);
      if(!q){fail('missing record');continue}
      if(q.id!==i)fail('record ID '+q.id);
      if(typeof q.c!=='string'||!Object.hasOwn(countries,q.c)||countries[q.c]?.code!==q.c)fail('country '+q.c);
      for(const k of ['x','y','lat','lon'])if(!Number.isFinite(q[k]))fail(k+' not finite');
      if(!Array.isArray(q.nb)){fail('missing neighbor array');continue}
      if(q.nb.length!==neighbors[i].size)fail('duplicate neighbor');
      for(const j of neighbors[i]){
        links++;
        if(!Number.isInteger(j)||!p[j]||p[j].id!==j)fail('missing or misindexed neighbor '+j);
        else if(j===i)fail('self-link');
        else if(!neighbors[j].has(i))warnings.push(i+' → '+j+' lacks reverse link');
      }
    }
    ranges.push([start,end-1,end-start,errors.length-before,warnings.length-w]);
  }
  return {records:p.length,links,ranges,errors,warnings};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const bytes=readFileSync(process.argv[2]||new URL('../game/data/world.json',import.meta.url));
  const result=review(JSON.parse(bytes));
  console.log(JSON.stringify({sha256:createHash('sha256').update(bytes).digest('hex'),...result}));
  if(result.errors.length)process.exitCode=1;
}
