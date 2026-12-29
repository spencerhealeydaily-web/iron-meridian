// Offline M01 inventory. Run from anywhere with node tools/audit-world-art.mjs.
// --gate additionally fails while candidate satellite sources remain.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, relative } from 'node:path'
const root = fileURLToPath(new URL('../game/', import.meta.url))
const read = path => readFileSync(join(root, path),'utf8')
function walk(dir) {
  return readdirSync(dir, {withFileTypes:true}).flatMap(e => {
    const file = join(dir,e.name)
    if (e.isSymbolicLink()) return []
    return e.isDirectory() ? walk(file) : [relative(root,file)]
  }).sort()
}
const files = walk(root)
const groups = [
  ['local planet imagery', /^data\/earth\.webp$/, 'illustrated globe texture'],
  ['relief input', /^data\/relief\.jpg$/, 'review elevation provenance before reuse'],
  ['settlement sprites', /^data\/art\/city\d+\.png$/, 'regional settlement clusters'],
  ['roster sprites', /^assets\/units\/.*\.(png|webp)$/i, 'miniature formations'],
  ['unit fallbacks', /^data\/art\/units\/.*\.(png|webp)$/i, 'review map and panel uses separately'],
  ['building art', /^data\/art\/buildings\/.*\.(png|webp)$/i, 'retain panel-only art pending review']
]
const inventory = groups.map(([group,re,replacement])=>{
  const paths = files.filter(f=>re.test(f))
  return {group, replacement, count:paths.length, bytes:paths.reduce((n,f)=>n+statSync(join(root,f)).size,0), paths}
})
const references = []
for(const path of files.filter(f=>/\.(js|css|html|mjs)$/.test(f)&&!f.startsWith('vendor/'))) {
  read(path).split(/\r?\n/).forEach((line,i)=>{
    const matches=line.match(/gibs\.earthdata|blue[ _]?marble|landsat|earth\.webp|satellite\.js|satellite\s*\(|relief\.jpg|CITY_IMG|drawRoads\(|drawWater\(|bCoast|data\/art\/|assets\/units\//gi)
    if(matches)references.push({path,line:i+1,matches:[...new Set(matches)]})
  })
}
const candidates=references.filter(r=>r.matches.some(m=>/gibs|blue|landsat|earth\.webp|satellite/i.test(m)))
const units=Object.values(JSON.parse(read('data/units.json')).units)
const missing=units.filter(u=>!files.includes(u.image)).map(u=>u.id)
const blocked=!!candidates.length||existsSync(join(root,'data/earth.webp'))
if(process.argv.includes('--json'))console.log(JSON.stringify({inventory,references,missing,blocked},null,2))
else{
  console.table(inventory.map(({paths,...summary})=>summary))
  for(const hit of references)console.log(hit.path+':'+hit.line,hit.matches.join(', '))
  console.log(units.length,'roster records,',missing.length,'missing files.',candidates.length,'satellite review lines. Gate',blocked?'BLOCKED':'clear in static scan only')
}
if(missing.length || (process.argv.includes('--gate')&&blocked))process.exitCode=1
