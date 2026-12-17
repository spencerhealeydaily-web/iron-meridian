import assert from 'node:assert/strict';
import fs from 'node:fs';
import {family,districtURL,districtName,siteTier,districtLayers,drawDistrict} from '../game/js/architecture.js';
import {BLD_ORDER} from '../game/js/data.js';
import {unitArtSVG,buildingArtSVG} from '../game/js/art.js';
const W=JSON.parse(fs.readFileSync(new URL('../game/data/world.json',import.meta.url)));
const files=new Set();
for(const q of W.provinces) {
  assert.ok(family(q),q.c);
  for(const k of [...BLD_ORDER,'farm','town','capital','hall','road','tunnel','rail','bridge','mine','oil']) {
    for(let i=1;i<=3;i++) files.add(districtURL(k,i,q));
  }
}
for(const file of files) assert.ok(fs.existsSync(new URL('../game/'+file,import.meta.url)),file);
assert.equal(files.size,165);
assert.equal([...files].filter(f=>f.endsWith('_clinic.webp')).length,16);
for(const level of [1,2,3]) {
  const layers=districtLayers({kind:'hospital',art:'hospital'},level);
  assert.equal(layers.length,1);
  assert.ok(layers.some(([key,lv])=>key==='hospital' && lv===1));
}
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

const G={S:{prov:{pop:[50000],b:BLD_ORDER.map(()=>0)}},W:{provinces:[{c:'JPN'}]}};
const market={kind:'town',art:'town'},city={kind:'city',art:'town',name:'Tokyo'};
for (const level of [1,2,3]) {
  G.S.prov.b.fill(level);
  assert.equal(siteTier(G,0,market),level);
  assert.equal(districtName(G,0,market),['Market village','Market town','Regional city'][level-1]);
  assert.equal(districtName(G,0,city),'Tokyo');
  assert.equal(districtName(G,0,{kind:'economy',art:'industry'}),['Workshop','Factory','Industrial complex'][level-1]);
  for (const site of [market,city,...BLD_ORDER.map(art=>({art,kind:art}))]) {
    const layers=districtLayers(site,level);
    assert.equal(siteTier(G,0,site),level);
    assert.equal(layers.length,1,'A site has a single landmark');
    assert.equal(layers[0][0],site.art);
    if (BLD_ORDER.includes(site.art) && site.art!=='hospital') assert.equal(layers[0][1],level);
    // Keep regional landmarks where available. Shared technical facilities use local landscaping.
    for (const q of [{c:'JPN'},{c:'MAR'},{c:'PER'}]) {
      const paths=layers.map(([k,n])=>districtURL(k,n,q));
      assert.ok(paths.every(path=>files.has(path)));
      if(['town','hospital'].includes(site.art) || level===1 && ['industry','infra'].includes(site.art))
        assert.ok(paths.some(path=>path.includes('/'+family(q)+'_')));
    }
    let drawn=0;
    const ctx={save(){},restore(){},beginPath(){},ellipse(){},fill(){},drawImage(img,x,y,w,h){
      assert.ok(x>=0 && y>=-.001 && x+w<=100.001 && y+h<=78.001);
      drawn++;
    }};
    assert.ok(drawDistrict(ctx,{G,bImg:()=>({naturalWidth:210,naturalHeight:234})},site,0,50,78,100));
    assert.equal(drawn,layers.length);
  }
}
G.S.prov.b.fill(0);
G.S.prov.pop[0]=5500000;
assert.equal(siteTier(G,0,city),3);
assert.equal(siteTier(G,0,{...city,tier:2}),2);
console.log('District progression and regional layers OK');

const realTown={kind:'town:11,22',settlement:'town',xy:[11,22],population:12000,name:'Karuizawa',art:'town'};
assert.equal(districtName(G,0,realTown),realTown.name);
assert.equal(siteTier(G,0,realTown),1);
assert.equal(siteTier(G,0,{...realTown,population:150000}),2);
assert.equal(siteTier(G,0,{...realTown,population:1000000}),3);
G.S.prov.b[BLD_ORDER.indexOf('infra')]=3;
assert.equal(siteTier(G,0,realTown),2);
assert.deepEqual(districtLayers(realTown,2),districtLayers(market,2));
console.log('Geographic settlement tiers OK');

// Replay a cached tile in Node with stub canvas methods. Determinism matters
// for wrapped worlds where successive blits use different camera offsets.
const {drawLandscape,drawNeighborhood,settlementClimate,streetPlan}=await import('../game/js/landscape.js');
for(const [name,type] of [['Texas','temperate'],['Alaska','cold'],['Bern','alpine'],['Hawaii','tropical']])
  assert.equal(settlementClimate(W.provinces.find(q=>q.n===name)),type,name);
assert.equal(settlementClimate({c:'EGY',t:{lc:[0,0,0,0,70]}}),'dry');
assert.equal(settlementClimate({c:'JPN'}),'slate');
for(const variant of [0,3,19,55,126]) {
  const village=streetPlan(variant,1), centre=streetPlan(variant,5);
  assert.ok(village.parcels.length>0 && centre.parcels.length>village.parcels.length);
  assert.deepEqual(centre,streetPlan(variant,5));
  for(const {x,y,h} of centre.parcels) {
    assert.ok(Math.abs(x)>=77 || y-h>=52 || y<=-44,'Landmark kept clear');
    assert.ok(Math.abs(x)<=181 && y<=91,'Parcel inside rendered tile');
  }
}
const calls=[];
const recording=new Proxy({canvas:{width:900,height:600},globalAlpha:1,
  getTransform:()=>({a:24,d:24,e:0,f:0}),
  drawImage:(image,...bounds)=>calls.push([image,...bounds])
},{get:(obj,key)=>obj[key]??(()=>{})});
const oldDocument=globalThis.document;
try {
  globalThis.document={createElement:()=>({getContext:()=>recording})};
  const q={c:'USA',x:3,pop:1000000,gdp:100000,t:{lc:[0,30,60,0,0,0,0,10],mx:3200,sl:10}};
  const map={G:{W:{provinces:[q]}},paths:[{bb:[0,0,40,35]}]};
  drawLandscape(recording,map,0,5);
  assert.equal(calls.length,0);
  drawLandscape(recording,map,0,24);
  const first=calls.splice(0);
  assert.ok(first.length>0);
  drawLandscape(recording,map,0,24);
  assert.deepEqual(calls.splice(0),first);
  for(const site of [realTown,...['airbase','fort','industry','port','farm','infra','hospital','steelmill','munitions','lab','mine'].map(art=>({kind:art,art}))]) {
    for(const tier of [1,2,3]) {
      assert.ok(drawNeighborhood(recording,map.G,0,site,tier,100,100,210)<1);
      assert.ok(calls.pop().slice(1).every(Number.isFinite));
    }
  }
} finally {
  if(oldDocument===undefined) delete globalThis.document;
  else globalThis.document=oldDocument;
}
console.log('Stable landscape and close-zoom neighborhoods OK');

// The skyline is a single painted layer, geography selects the model even
// under occupation, and city art can load independently of the old fallback.
const {cityModel}=await import('../game/js/architecture.js');
const metro={kind:'city',settlement:'city',art:'hall',population:1600000};
const allCities=new Set();
for(const q of W.provinces) {
  for(const site of [metro,realTown]) {
    const model=cityModel(q,site,site===metro?3:1);
    if(model) allCities.add(districtURL('city_'+model,1,q));
  }
}
assert.equal(allCities.size,12);
for(const file of allCities) assert.ok(fs.existsSync(new URL('../game/'+file,import.meta.url)),file);
assert.equal(cityModel({c:'USA',n:'Texas'},metro,3),'metro');
assert.equal(cityModel({c:'USA',n:'Texas'},realTown,1),'mainstreet');
assert.equal(cityModel(W.provinces.find(q=>q.n==='Alaska'),realTown,1),'arctic');
assert.equal(cityModel({c:'CHE'},realTown,1),'alpine');
assert.equal(cityModel({c:'EGY'},metro,3),'desert');
assert.equal(cityModel({c:'JPN'},metro,3),'eastern');
assert.equal(cityModel({c:'USA'},{kind:'hospital',art:'hospital'},3),null);
const view={G,bImg:key=>({key,naturalWidth:504,naturalHeight:473})};
const group=[];
const ink={save(){},restore(){},beginPath(){},ellipse(){},fill(){},drawImage(...args){group.push(args)}};
assert.ok(drawDistrict(ink,view,metro,0,230,360,460,3));
assert.equal(group.length,1);
assert.equal(group[0][0].key,'city_eastern');
assert.ok(group[0][3]>330 && group[0][4]<=360);
view.bImg=key=>({key,naturalWidth:key.startsWith('city_')?0:240,naturalHeight:250});
assert.ok(drawDistrict(ink,view,metro,0,230,360,460,3));
assert.equal(group[1][0].key,'hall');
console.log('Painted cities, climate variants and fallback OK');
