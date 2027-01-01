import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {checkRegionalScenes,runSelfTest} from '../tools/check-regional-scenes.mjs'
const read = name => JSON.parse(readFileSync(new URL('../'+name,import.meta.url),'utf8'))
const world=read('game/data/world.json')
const scenes=read('docs/world-map/pilot-adjacency.json')
assert.ok(runSelfTest().passed)
const report=checkRegionalScenes(world, scenes)
assert.deepEqual(report.errors,[])
assert.deepEqual(report.warnings,[])
assert.equal(report.stats.linksChecked,6)
assert.deepEqual(scenes.map(s=>world.provinces[s.provinceId].n),
 ['Texas','Bayern','Bali','East Kazakhstan','Greater London','Amazonas'])
assert.equal(world.provinces[1028].c,'BRA')
assert.deepEqual(world.provinces[2064].nb,[])
for(const links of [{},[null],[{toProvinceId:2064}],[{toProvinceId:994}],[{toProvinceId:2236,fromProvinceId:'bad'}]]){
 assert.equal(checkRegionalScenes(world,[{id:'invalid',provinceId:994,links}]).ok,false)
}
console.log('Six pilot anchors and adjacency cases passed. Geographic proximity does not grant movement.')
const manifest=read('docs/world-map/pilot/pilot-scenes-manifest.json')
assert.ok(checkRegionalScenes(world,manifest.scenes).ok)
assert.deepEqual(manifest.scenes.map(s=>s.provinceId),scenes.slice(1).map(s=>s.provinceId))
for(const {provinceId,provinceName,country,anchors,bounds:b} of manifest.scenes){
  assert.equal(world.provinces[provinceId].n,provinceName)
  assert.equal(world.provinces[provinceId].c,country)
  for(const a of anchors){
    assert.ok(Math.abs(a.px-1600*(a.lon-b.west)/(b.east-b.west))<=.5)
    assert.ok(Math.abs(a.py-900*(b.north-a.lat)/(b.north-b.south))<=.5)
    assert.ok(!a.grantsRoute)
  }
}
const sheet=readFileSync('docs/world-map/pilot/battle-visuals-14.svg','utf8')
const symbols=[...sheet.matchAll(/<g id="(b5-[^"]+)" transform="translate\((\d+),(\d+)\)"/g)]
assert.equal(new Set(symbols.map(s=>s[1])).size,14)
symbols.forEach(([,id,x,y],i)=>assert.deepEqual([+x,+y],[i%7*128,Math.floor(i/7)*128],id))
for(const drill of ['Laredo','Laredo-movement','Laredo-support']){
  assert.deepEqual(readFileSync('game/drills/'+drill+'.html'),readFileSync('docs/world-map/'+drill+'.html'))
}
