import assert from 'node:assert/strict'
import {matches,review,counterplay,verifyCell} from '../tools/laredo-matrix.mjs'

const games=[...matches()]
assert.equal(games.length,648)
assert.deepEqual(games,[...matches()])
const pairs=new Set()
for(let i=0;i<games.length;i+=2){
 const {left,right,a,d}=games[i],swap=games[i+1]
 assert.deepEqual([swap.right,swap.left,swap.a,swap.d],[left,right,a,d])
 assert.ok(left<right)
 pairs.add([left,right,a,d].join('-'))
}
assert.equal(pairs.size,324)
assert.throws(()=>verifyCell([games[0],games[2]]),/reverse/)
const table=review(games)
for(const [name,r] of Object.entries(table)){
 assert.equal(r.n,name.includes(' vs ')?72:216)
 assert.equal(r.attacker+r.contested+r.defender,r.n)
 assert.ok(r.unique>=30)
}
const flagged=counterplay(games,table)
assert.deepEqual(flagged.map(r=>[r.name,r.reversible]),[
 ['Scout then build vs Guard twice',16],['Road then scout vs Guard twice',11]
])
for(const {name,example} of flagged){
 assert.equal(example.before.bridge,'Attacker')
 assert.equal(example.after.bridge,'Contested')
 assert.equal(example.before.escaped,example.after.escaped)
 assert.ok(table[name].attacker>table[name].n*.65)
}
for(const [a,expected] of [[1,39],[2,41]]){
 const filtered=games.filter(m=>m.a===a&&m.d===0&&m.left!==6&&m.right!==6)
 assert.equal(filtered.length,56)
 assert.equal(filtered.filter(m=>m.bridge==='Attacker').length,expected)
}
console.log('B0 scripted matrix verified, 324 role swaps, 648 games, 2 matchup warnings')
