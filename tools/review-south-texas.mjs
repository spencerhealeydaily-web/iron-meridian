// Run from the repository root. Generate an offline inspection copy, never
// register this unverified SVG as campaign artwork or authoritative geography.
import {readFileSync,writeFileSync} from 'node:fs';
import {llToEarth,earthToLL} from '../game/js/globe.js';
import assert from 'node:assert/strict';
const dir='docs/world-map/pilot/';
const text=f=>readFileSync(f,'utf8');
const W=JSON.parse(text('game/data/world.json'));
const svg=text(dir+'south-texas.svg');
const assets=JSON.parse(text(dir+'assets.json'));
const counts={ter:8,msk:6,det:8,wat:4,trn:4,set:4,lmk:1,def:2,frm:3};
assert.equal(new Set(assets).size,40);
assert.deepEqual(assets.map(id=>id.split('-')[0]),Object.entries(counts).flatMap(([name,n])=>Array(n).fill(name)));
const referenced=[...svg.matchAll(/data-asset-ids="([^"]+)"/g)].flatMap(m=>m[1].split(','));
for(const id of referenced)assert.ok(assets.includes(id),id);
const [south,west,north,east]=svg.match(/data-bounds="([^"]+)"/)[1].split(',').map(Number);
const anchors=[];
for(const match of svg.matchAll(/<g id="([^"]+)" data-anchor-lat="([^"]+)" data-anchor-lon="([^"]+)"([^>]*)>/g)){
  const [,id,y,x,attrs]=match;
  const lat=Number(y),lon=Number(x);
  const expected=[1600*(lon-west)/(east-west),900*(north-lat)/(north-south)];
  const point=attrs.match(/translate\((\d+),(\d+)\)/);
  // The bridge is drawn with absolute coordinates. Use its deck centre.
  const drawn=point?point.slice(1).map(Number):[516,616];
  const projected=llToEarth(lon,lat);
  const [lng,phi]=earthToLL(...projected);
  assert.ok(Math.hypot(lng-lon,phi-lat)<1e-6);
  const name=id.startsWith('anchor-')?id.slice(7).replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase()):'Bridge';
  const pid={'San Antonio':994,'Laredo':994,'Corpus Christi':994,'Nuevo Laredo':996}[name];
  if(pid){
    const city=W.towns.find(t=>t[0]===name&&t[5]===pid);
    assert.ok(city,name);
  }
  const delta=Math.round(Math.hypot(expected[0]-drawn[0],expected[1]-drawn[1]));
  anchors.push({name,lat,lon,pid,projected,drawn,expected,delta});
}
assert.equal(anchors.length,5);
assert.ok(W.provinces[994].nb.includes(996)&&W.provinces[996].nb.includes(994));
const model={anchors,assets,referenced,bounds:[south,west,north,east]};
const data=JSON.stringify(model).replaceAll('<','\\u003c');
const page=text(dir+'review.template.html').replace('/*REVIEW_DATA*/',()=>data)
  .replace('SVG_DATA',()=>Buffer.from(svg).toString('base64'));
writeFileSync(process.argv[2]||'/tmp/South-Texas-review.html',page);
console.table(anchors.map(({name,pid,delta})=>({name,pid,delta})));
console.log(new Set(referenced).size,'of 40 IDs referenced. Placement approval pending.');
