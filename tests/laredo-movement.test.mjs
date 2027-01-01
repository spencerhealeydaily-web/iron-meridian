import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../docs/world-map/Laredo-movement.html',import.meta.url),'utf8');
const {create,advance,forecast,plan,edge,order,ignite,blocked,breakCover}=vm.runInNewContext(html.split('<script id="movement">')[1].split('</script>')[0]+';({create,advance,forecast,plan,edge,order,ignite,blocked,breakCover})');
const tick=(s,n=1)=>Array.from({length:n}).reduce(x=>advance(x),s);
const get=(s,id)=>s.units.find(u=>u.id===id);
for(const priority of ['A','B']){
 const s=create('convoy');s.priority=priority;
 const before=JSON.stringify(s);
 assert.equal(forecast(s,priority).delay,0);
 assert.equal(forecast(s,priority==='A'?'B':'A').delay,1);
 assert.equal(before,JSON.stringify(s));
 const next=tick(s);
 assert.equal(get(next,priority).at,priority==='A'?'G5':'F5');
 assert.equal(next.units.filter(u=>u.delay).length,1);
 const swapped=JSON.parse(before);swapped.units.reverse();
 for(const u of tick(swapped).units)assert.equal(u.at,get(next,u.id).at);
 const end=tick(s,10);assert.equal(end.units.length,3);
 assert.ok(end.units.every(u=>!u.route.length));
}
const s=create('convoy'),u=get(s,'A');
assert.equal(edge('I5','I5↑'),undefined);
assert.throws(()=>order(s,'A',['G5','H5','I5','I5↑']));
assert.ok(plan(s,u,'I5','I5↑').path.includes('K5'));
s.closed=true;
assert.match(forecast(s,'A').reason,/Bridge closed/);
assert.equal(get(tick(s,5),'A').at,'F5');
assert.equal(get(tick(s,5),'A').route.length,5);
s.closed=false;
assert.equal(get(tick(s),'A').at,'G5');
const o=create('orchard');
function move(x,id,target){
 const r=get(x,id);
 order(x,id,plan(x,r,r.at,target).path);
}
move(o,'A','D5');move(o,'I','E4');
assert.ok(plan(o,get(o,'A'),'D5','E4').reason);
assert.ok(plan(o,get(o,'I'),'B4','E4','fast',false).reason);
const heldState=tick(o,4);
assert.equal(get(heldState,'I').at,'D3');
assert.equal(heldState.flanked,false);
heldState.crew=true;
const push=tick(heldState);
push.crew=false;
assert.equal(get(tick(push,2),'I').at,'D3');
push.crew=true;
const flank=tick(push,2);
assert.equal(flank.flanked,true);
assert.equal(flank.cohesion,85);
assert.equal(JSON.stringify(tick(JSON.parse(JSON.stringify(push)),2)),JSON.stringify(flank));
move(flank,'R','E4');
assert.equal(tick(flank).flanked,false);
get(flank,'R').route=[];
order(flank,'G',[],0);
assert.equal(tick(flank).flanked,false);
const single=create('orchard');move(single,'A','D5');move(single,'I','D5');single.work=2;
assert.equal(tick(single,6).flanked,false);
console.log('B1 · priority, queue fairness, overpass, track work, side pressure, reserve, pivot and reload passed');
{
 const s=create('orchard')
 assert.equal(ignite(s,'F3'),false)
 assert.equal(ignite(s,'D3'),true)
 assert.equal(ignite(s,'E3'),false)
 assert.equal(tick({...s,contain:true}).fire.D3,undefined)
 assert.equal(tick({...s,weather:'wet'}).fire.D3,undefined)
 const hot=tick(s)
 assert.equal(hot.fire.D3,'burning')
 assert.equal(hot.fire.E3,'warning')
 assert.match(blocked(hot,edge('D3','E3')),/smoke/)
 assert.equal(plan(hot,get(hot,'I'),'D3','E3','fast',true).path,undefined)
 assert.equal(tick(s,3).fire.D3,'scarred')
 assert.deepEqual(tick(hot,5),tick(JSON.parse(JSON.stringify(hot)),5))
 let worn=tick({...create('orchard'),crew:true},2)
 assert.equal(worn.sections,2)
 get(worn,'A').at='D3'
 order(worn,'A',['E3','D3','E3','D3'],null,true)
 worn=tick(worn,4)
 assert.equal(get(worn,'A').at,'E3')
 assert.equal(worn.life,0)
 assert.equal(worn.work,1)
 worn=tick({...worn,crew:true})
 assert.equal(get(worn,'A').at,'D3')
 assert.equal(worn.life,2)
 assert.equal(worn.sections,2)
}
{
 const s=tick({...create('orchard'),crew:true},2)
 assert.ok(breakCover(s))
 assert.equal(breakCover(s),false)
 assert.equal(ignite(s,'D3'),false)
 assert.equal(s.work,0)
 assert.equal(s.fire.D3,'scarred')
 assert.ok(blocked(s,edge('D3','E3')))
 assert.equal(tick({...s,crew:true},2).life,3)
}
