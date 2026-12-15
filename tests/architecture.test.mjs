import assert from 'node:assert/strict';
import fs from 'node:fs';
import {family,districtURL} from '../game/js/architecture.js';
import {BLD_ORDER} from '../game/js/data.js';
import {unitArtSVG,buildingArtSVG} from '../game/js/art.js';
const W=JSON.parse(fs.readFileSync(new URL('../game/data/world.json',import.meta.url)));
const files=new Set();
for(const q of W.provinces) {
  assert.ok(family(q),q.c);
  for(const k of [...BLD_ORDER,'farm','town','capital','hall','road','tunnel','rail','bridge','mine','oil']) {
    for(let i=1;i<=(BLD_ORDER.includes(k)?3:1);i++) files.add(districtURL(k,i,q));
  }
}
for(const file of files) assert.ok(fs.existsSync(new URL('../game/'+file,import.meta.url)),file);
assert.equal(files.size,144);
assert.match(unitArtSVG('armor'),/<svg/);
for(const k of BLD_ORDER) assert.match(buildingArtSVG(k),/<svg/);

// Use the names and coordinates from the actual world file to detect drift
// in both the source data and the regional overrides.
for (const [code,name,expected] of [
  ['USA','Pennsylvania','america'], ['USA','Guam','pacific'], ['USA','Puerto Rico','brazil'],
  ['FRA','Guyane française','brazil'], ['FRA','Îles Loyauté','pacific'], ['FRA','Corse','med'],
  ['FRA','Réunion','highland'], ['NLD','Aruba','brazil'], ['NZL','Niue','pacific'],
  ['CHN','Inner Mongol','steppe'], ['CHN','Beijing','china'], ['IND','Tamil Nadu','india'],
  ['RUS','Buryat','steppe'], ['RUS','Maga Buryatdan','east'], ['COL','Bogota','andes'],
  ['NGA','Lagos','guinea'], ['NGA','Kano','sahel'], ['IDN','Papua','pacific'],
]) {
  const q=W.provinces.find(q=>q.c===code && q.n===name);
  assert.ok(q,code+' '+name);
  assert.equal(family(q),expected,name);
  for (const key of ['town','hall','capital','farm','industry','infra']) {
    const file=expected==='america'?key:expected+'_'+key;
    assert.equal(districtURL(key,1,q),'assets/districts/'+file+'_1.webp');
  }
  assert.equal(districtURL('rail',1,q),districtURL('infra',1,q));
  assert.equal(districtURL('industry',3,q),'assets/districts/industry_3.webp');
}
console.log('Architecture OK',files.size,'sprites across',W.provinces.length,'provinces');
