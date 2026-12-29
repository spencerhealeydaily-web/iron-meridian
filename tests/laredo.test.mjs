import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const html=readFileSync(new URL('../docs/world-map/Laredo.html',import.meta.url),'utf8')
const {fresh,step,safe,restore,orders,owner,why,cards}=vm.runInNewContext(html.split('<script id="engine">')[1].split('</script>')[0]+';({fresh,step,safe,restore,orders,owner,why,cards})')
const advance=(s,...pairs)=>pairs.reduce((x,pair)=>step(x,...pair.split(' ')),s)
const start=fresh()
let checks=0
for(let a=0;a<3;a++)for(let d=0;d<3;d++){
 let s=start
 for(let i=0;i<8;i++){
  for(const k of Object.keys(cards.a))for(const l of Object.keys(cards.d)){
   if(why(s,k)||why(s,l))continue
   const next=step(s,k,l)
   assert.equal(next.turn,i+1)
   assert.deepEqual(restore(JSON.parse(JSON.stringify(next.log))),next)
   assert.ok(Math.abs(next.control)<=2 && next.work<=2 && next.damage>=0)
   checks++
  }
  s=step(s,orders(s,a,'a'),orders(s,d,'d'))
 }
 assert.throws(()=>step(s,'road','guard'))
 console.log(a,d,owner(s),s.control,safe(s),s.damage)
}
assert.deepEqual(start,fresh())
assert.throws(()=>step(start,'flank','guard'))
assert.throws(()=>step(start,'build','guard'))
const recon=step(start,'scout','guard')
const track=advance(recon,'build screen','build screen','build guard')
assert.equal(track.track,true)
assert.equal(step(track,'flank','guard').control,0)
assert.equal(step(track,'flank','counter').control,0)
const hit=step(recon,'strike','guard')
assert.equal(hit.damage,2)
assert.equal(step(hit,'road','guard').armor,0)
assert.equal(step(hit,'repair','guard').damage,0)
assert.equal(advance(hit,'road guard','road guard','road guard').armor,1)
assert.throws(()=>step(hit,'reserve','guard'))
const caught=step(start,'reserve','north')
assert.equal(caught.distance,0)
assert.throws(()=>step(caught,'road','south'))
assert.equal(step(start,'reserve','south').distance,1)
const escort=advance(start,'road north','reserve escort')
assert.equal(escort.distance,2)
assert.throws(()=>step(escort,'road','escort'))
assert.equal(safe(step(escort,'road','north')),true)
assert.equal(safe(advance(start,'road south','road south','road south')),false)
assert.throws(()=>restore([{a:'fake',d:'counter'}]))
console.log(checks,'legal transitions replayed')
assert.equal(step(track,'flank','screen').control,-1)
const block=advance(start,'road guard','road guard','road screen','road screen','road screen')
assert.throws(()=>step(block,'road','north'))
assert.equal(step(step(block,'scout','counter'),'road','north').distance,1)
