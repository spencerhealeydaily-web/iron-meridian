import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../docs/world-map/Traffic.html',import.meta.url),'utf8');
const {fresh,resolve,connected,route}=vm.runInNewContext(source.split('<script id="traffic">')[1].split('</script>')[0]+';({fresh,resolve,connected,route})');
const step=s=>resolve(s).state;
const by=(s,id)=>s.units.find(u=>u.id===id);
const toWest=s=>s.units.filter(u=>u.at==='A'&&u.end==='W').length;
const toEast=s=>s.units.filter(u=>u.at==='B'&&u.end==='E').length;
for(const slots of [1,2]){
  for(const reserve of ['','S','R']){
    const s={...fresh(),slots,reserve};
    const before=JSON.stringify(s),next=step(s);
    assert.equal(JSON.stringify(s),before);
    assert.equal(toWest(next)+toEast(next),slots);
    assert.ok(!toWest(next)||!toEast(next));
    if(reserve)assert.equal(by(next,reserve).wait,0);
    assert.equal(next.reserve,'');
    assert.equal(by(next,'T').at,'V');
    assert.equal(by(next,'F').at,'A');
    const flipped=step({...s,units:s.units.slice().reverse()});
    for(const u of next.units)assert.equal(by(flipped,u.id).at,u.at);
    let current=s;
    for(let tick=0;tick<9;tick++){
      current=step(current);
      assert.equal(JSON.stringify(current),JSON.stringify(JSON.parse(JSON.stringify(current))));
      assert.equal(current.units.length,6);
    }
    assert.ok(current.units.every(u=>u.at===u.end));
  }
}
const s=fresh();
s.slots=0;
by(s,'A').order='divert';
by(s,'S').order='wait';
by(s,'B').order='hold';
by(s,'R').face=4;
const next=step(s);
assert.equal(by(next,'A').at,'C');
assert.equal(by(next,'A').heading,5);
assert.equal(by(next,'S').at,'A');
assert.equal(by(next,'B').wait,0);
assert.equal(by(next,'R').heading,4);
next.slots=1;
assert.equal(by(step(next),'A').at,'D');
assert.equal(connected('A','V'),false);
assert.equal(connected('U','B'),false);
const open=step({...next,reserve:'S'});
assert.equal(by(open,'S').at,'B');
by(next,'S').wait=4;
assert.equal(by(step({...next,reserve:'R'}),'S').at,'B');
assert.equal(JSON.stringify(step(next)),JSON.stringify(step(JSON.parse(JSON.stringify(next)))));
console.log('Bridge contention, direction, fairness, hold, detour, opening, facing, overpass and replay passed');
