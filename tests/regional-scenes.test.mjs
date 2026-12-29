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
