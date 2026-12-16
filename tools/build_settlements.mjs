// Supplement Natural Earth metropolitan centers with GeoNames towns lying
// inside the actual simplified game borders. Population is in thousands.
// node tools/build_settlements.mjs world.json cities15000.txt rivers.geojson
import fs from 'node:fs';
import {llToEarth} from '../game/js/globe.js';
const [world,places,rivers]=process.argv.slice(2);
const W=JSON.parse(fs.readFileSync(world));
const arcs=W.arcs.map(row=>{
  let x=0,y=0,pts=[];
  for(let i=0;i<row.length;i+=2) pts.push([(x+=row[i])/W.q,(y+=row[i+1])/W.q]);
  return pts;
});
const buckets=new Map(), key=(x,y)=>Math.floor(x/40)+':'+Math.floor(y/40);
const regions=W.provinces.map(q=>{
  const rings=q.g.flat().map(ring=>ring.flatMap(i=>i<0?arcs[~i].slice().reverse():arcs[i]));
  const points=rings.flat(), xs=points.map(pt=>pt[0]),ys=points.map(pt=>pt[1]);
  for(let x=Math.floor(Math.min(...xs)/40);x<=Math.floor(Math.max(...xs)/40);x++)
    for(let y=Math.floor(Math.min(...ys)/40);y<=Math.floor(Math.max(...ys)/40);y++) {
      const k=key(x*40,y*40);
      if(!buckets.has(k)) buckets.set(k,[]);
      buckets.get(k).push(q.id);
    }
  return rings;
});
function inside(p,x,y) {
  let hit=false;
  for(const ring of regions[p]) for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [a,b]=ring[i], [c,d]=ring[j];
    if((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a) hit=!hit;
  }
  return hit;
}
const rows=fs.readFileSync(places,'utf8').trim().split('\n').map(l=>l.split('\t')).filter(r=>['PPL','PPLA','PPLA2','PPLA3','PPLC','PPLA4'].includes(r[7])).sort((a,b)=>b[14]-a[14]);
const existing=W.provinces.map(()=>[]);
for(const t of W.towns) existing[t[5]]?.push(t);
const simplify=n=>n.normalize('NFD').replace(/\p{Mark}/gu,'').replace(/\W/g,'').toLowerCase();
W.settlements=[];
for(const r of rows) {
  const [x,y]=llToEarth(+r[5],+r[4]).map(v=>+v.toFixed(2));
  const p=buckets.get(key(x,y))?.find(p=>inside(p,x,y));
  if(p==null) continue;
  const group=existing[p], q=W.provinces[p];
  if(group.length>=Math.min(12,Math.max(3,Math.ceil(Math.sqrt(q.area)/45)))) continue;
  const name=r[1];
  if(group.some(t=>simplify(t[0])===simplify(name) || Math.hypot(t[1]-x,t[2]-y)<Math.min(4,Math.max(1,Math.sqrt(q.area)/70)))) continue;
  const town=[name,x,y,Math.max(1,Math.round(+r[14]/1000)),0,p];
  group.push(town); W.settlements.push(town);
}
// Quantize and thin the polylines. Each point is a tenth of a world unit.
W.rivers=[];
for(const {geometry:g,properties:prop} of JSON.parse(fs.readFileSync(rivers)).features) {
  if(!g || prop.scalerank>7 || !['LineString','MultiLineString'].includes(g.type)) continue;
  for(const line of g.type==='LineString'?[g.coordinates]:g.coordinates) {
    const pts=[prop.scalerank];
    for(let i=0;i<line.length;i++) {
      const [x,y]=llToEarth(...line[i]).map(v=>Math.round(v*10));
      if(i && i<line.length-1 && Math.hypot(x-pts.at(-2),y-pts.at(-1))<6) continue;
      pts.push(x,y);
    }
    if(pts.length>=5) W.rivers.push(pts);
  }
}
fs.writeFileSync(world,JSON.stringify(W));
console.log(W.settlements.length,'additional places,',existing.filter(l=>l.length>1).length,'multi-settlement provinces,',W.rivers.length,'waterways');
