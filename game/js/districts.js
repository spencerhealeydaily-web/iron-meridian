// Geometry shared by the map, traffic and territorial overlay. Positions live
// in projected world units so neither camera motion nor a change of flag can
// shift a settlement. Each province has only a small number of objectives.
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

export function placeSites(list,candidates,inside,shore,centre) {
  const pts=new Array(list.length);
  if(!candidates.length) candidates.push(centre);
  const nearest=pt=>candidates.reduce((a,b)=>dist(pt,b)<dist(pt,a)?b:a);
  const towns=[];
  for(const [i,s] of list.entries()) if(s.xy || i===0) {
    const xy=s.xy||centre;
    // Coasts were simplified at half-pixel resolution. Snap only outliers.
    let point=inside(xy)?xy:nearest(xy);
    if(towns.some(t=>dist(t,point)<.01)) {
      const free=candidates.filter(pt=>towns.every(t=>dist(t,pt)>.01));
      if(free.length) point=free.reduce((a,b)=>dist(xy,a)<dist(xy,b)?a:b);
    }
    towns.push(point); pts[i]=point;
  }
  const scale=Math.sqrt(candidates.reduce((sum,pt)=>sum+dist(pt,pts[0])**2,0)/candidates.length)||1;
  const cityDistance=pt=>Math.min(...towns.map(t=>dist(pt,t)))/scale;
  const options=candidates.map(pt=>({pt,city:cityDistance(pt),open:[[1,0],[0,1],[-1,0],[0,-1]].filter(([dx,dy])=>inside([pt[0]+dx*scale*.09,pt[1]+dy*scale*.09])).length}));
  const used=towns.slice();
  const cities=list.flatMap((s,i)=>s.xy && s.population>=250000?[pts[i]]:[]);
  for(const [i,s] of list.entries()) {
    if(pts[i]) continue;
    const rural=['mine','farm','oil','renew'].includes(s.art);
    const remote=rural || s.art==='airbase' || s.art==='silo';
    let best=-Infinity;
    const pool=s.kind==='port' && shore.length?shore.map(pt=>({pt,city:cityDistance(pt),open:0})):options;
    for(const {pt,city,open} of pool) {
      const gap=Math.min(...used.map(t=>dist(pt,t)))/scale;
      const hub=dist(pts[1]||pts[0],pt)/scale;
      let score=4*Math.min(.25,gap)-35*Math.max(0,.14-gap);
      if(s.kind==='port' && cities.length) {
        // Favor shoreline near a large coastal settlement, with room for docks.
        score=-Math.min(...cities.map(c=>dist(c,pt)))/scale-2*Math.max(0,.12-gap);
      } else if(['industry','steelmill','munitions'].includes(s.art) && cities.length) {
        score-=Math.min(...cities.map(c=>dist(c,pt)))/scale+.24*hub;
      } else if(rural) score+=Math.min(city,.75)+gap*.55;
      else if(s.kind==='transport') score-=city*.9+dist(pt,centre)/scale*.55;
      else if(s.art==='fort') score-=Math.abs(city-.38)+.25*hub;
      else if(remote) score+=open*.17-Math.abs(city-.48);
      else score-=city+.38*hub;
      if(score>best) { best=score; pts[i]=pt; }
    }
    used.push(pts[i]);
  }
  pts.shore=pts[list.findIndex(s=>s.kind==='port')]||shore[0];
  return pts;
}

// Half-plane clipping builds the territory closest to each individual site.
// The renderer clips this cell against the actual province, including holes.
export function territoryCell(pts,i,[l,t,r,b]) {
  let poly=[[l,t],[r,t],[r,b],[l,b]];
  const [x,y]=pts[i];
  for(const [u,v] of pts) {
    if(x===u && y===v) continue;
    const side=([a,b])=>(a-(u+x)*.5)*(u-x)+(b-(v+y)*.5)*(v-y);
    const next=[];
    for(let j=0;j<poly.length;j++) {
      const a=poly[j], c=poly[(j+1)%poly.length], da=side(a), dc=side(c);
      if(da<=0) next.push(a);
      if((da<=0)!==(dc<=0)) next.push(a.map((w,m)=>w+(c[m]-w)*da/(da-dc)));
    }
    poly=next;
  }
  return poly;
}

export function drawControl(ctx,map,p,k) {
  const {S}=map.G, f=S.fronts[p], bounds=map.paths[p].bb;
  const pts=map.districtPoints(p);
  ctx.save(); ctx.clip(map.paths[p].path,'evenodd');
  for(const [i,s] of f.sites.entries()) {
    if(s.owner===f.owner && s.by==null && !s.contested) continue;
    const poly=territoryCell(pts,i,bounds);
    if(poly.length<3) continue;
    const col=map.colors[s.owner!==f.owner?s.owner:s.by??S.prov.occBy[p]]||'#b95a45';
    ctx.save(); ctx.beginPath(); for(const point of poly) ctx.lineTo(...point); ctx.closePath();
    ctx.fillStyle=col; ctx.globalAlpha=s.by!=null?.13:.29; ctx.fill();
    ctx.strokeStyle=s.contested?'#ff9d68':'#ffdb91'; ctx.lineWidth=1.6/k; ctx.globalAlpha=.86; ctx.stroke(); ctx.clip();
    const left=Math.min(...poly.map(pt=>pt[0])), right=Math.max(...poly.map(pt=>pt[0]));
    const top=Math.min(...poly.map(pt=>pt[1])), bottom=Math.max(...poly.map(pt=>pt[1]));
    const gap=Math.max(.12,(s.contested?7:12)/k);
    ctx.beginPath();
    for(let x=left-(bottom-top);x<right;x+=gap) {
      ctx.moveTo(x,bottom); ctx.lineTo(x+bottom-top,top);
    }
    ctx.lineWidth=2/k; ctx.strokeStyle=s.contested?'#ffbc8a':col; ctx.globalAlpha=.62; ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}

// A short local road network instead of rays from a single hub. Penalize
// links crossing water. Cache each bend so units use the very same road.
export function transportNetwork(points,inside) {
  const edges=[], n=points.length, parent=points.map((_,i)=>i);
  const root=i=>parent[i]===i?i:root(parent[i]);
  const paths=points.map(()=>[]), cost=points.map((_,i)=>points.map((_,j)=>i===j?0:Infinity));
  const roads=[];
  for(let i=0;i<n;i++) for(let j=i+1;j<n;j++) {
    const a=points[i], b=points[j], d=dist(a,b);
    const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const turn=((i*17+j*23)%7-3)*.036;
    const bend=[mid[0]+(a[1]-b[1])*turn,mid[1]+(b[0]-a[0])*turn];
    const m=inside(bend)?bend:mid;
    edges.push({i,j,m,d:d*(inside(m)?1:8)});
  }
  for(const edge of edges.sort((a,b)=>a.d-b.d)) {
    const {i,j,m,d}=edge, a=root(i),b=root(j);
    if(a===b && (Math.min(i,j)>1 || d>1.5*cost[i].filter(v=>v>0).sort((a,b)=>a-b)[0])) continue;
    parent[b]=a; roads.push(edge);
    paths[i][j]=[points[i],m,points[j]]; paths[j][i]=paths[i][j].slice().reverse();
    cost[i][j]=cost[j][i]=d;
  }
  for(let via=0;via<n;via++) for(let i=0;i<n;i++) for(let j=0;j<n;j++) {
    const length=cost[i][via]+cost[via][j];
    if(length>=cost[i][j]) continue;
    cost[i][j]=length; paths[i][j]=paths[i][via].concat(paths[via][j].slice(1));
  }
  return {paths,roads};
}

export function routeFrom(pts,origin,target,t) {
  const path=pts.network.paths[origin]?.[target];
  if(!path) return [pts[target]||pts[0]];
  let left=t*path.slice(1).reduce((d,pt,i)=>d+dist(pt,path[i]),0);
  for(let i=1;i<path.length;i++) {
    const a=path[i-1], b=path[i], d=dist(a,b);
    if(d>0 && left<d) return [a.map((v,j)=>v+(b[j]-v)*left/d),...path.slice(i)];
    left-=d;
  }
  return [path.at(-1)];
}

// Cache source linework in world coordinates. Cull whole rivers, and keep
// only on-screen segments for the road crossing pass.
export function drawWater(ctx,map,k,[l,t,r,b]) {
  if(k<2) return [];
  const rivers=map._water??=(map.G.W.rivers||[]).map(([rank,...flat])=>{
    const pts=[],path=new Path2D();
    for(let i=0;i<flat.length;i+=2) {
      const pt=[flat[i]/10,flat[i+1]/10]; pts.push(pt); path.lineTo(...pt);
    }
    const x=pts.map(a=>a[0]),y=pts.map(a=>a[1]);
    return {rank,path,pts,left:Math.min(...x),right:Math.max(...x),top:Math.min(...y),bottom:Math.max(...y)};
  });
  ctx.save(); ctx.lineCap='round'; ctx.lineJoin='round';
  const segments=[];
  for(const river of rivers) {
    if(river.rank>k+1 || river.right<l || river.left>r || river.bottom<t || river.top>b) continue;
    const width=Math.min(10,1+k*(8-river.rank)*.025);
    ctx.globalAlpha=Math.min(1,(k-2)/3);
    ctx.strokeStyle='#c7b582'; ctx.lineWidth=(width+1.3)/k; ctx.stroke(river.path);
    ctx.strokeStyle='#35667b'; ctx.lineWidth=width/k; ctx.stroke(river.path);
    if(width>2) { ctx.strokeStyle='#659aab'; ctx.lineWidth=width*.6/k; ctx.stroke(river.path); }
    if(k<6) continue;
    for(let i=1;i<river.pts.length;i++) {
      const a=river.pts[i-1], c=river.pts[i];
      if(Math.max(a[0],c[0])<l || Math.min(a[0],c[0])>r || Math.max(a[1],c[1])<t || Math.min(a[1],c[1])>b) continue;
      segments.push([a,c]);
    }
  }
  ctx.restore(); return segments;
}

function bridges(ctx,a,b,water,k) {
  const dx=b[0]-a[0], dy=b[1]-a[1];
  for(const [c,d] of water) {
    const x=d[0]-c[0], y=d[1]-c[1], det=dx*y-dy*x;
    if(!det) continue;
    const u=c[0]-a[0], v=c[1]-a[1], t=(u*y-v*x)/det, s=(u*dy-v*dx)/det;
    if(t<0 || t>=1 || s<0 || s>=1) continue;
    ctx.save(); ctx.translate(a[0]+t*dx,a[1]+t*dy); ctx.rotate(Math.atan2(dy,dx));
    const scale=Math.min(2,.7+k*.018)/k; ctx.scale(scale,scale);
    ctx.fillStyle='#473728'; ctx.fillRect(-8,-3,16,6);
    ctx.fillStyle='#d1b281'; ctx.fillRect(-8,-1.9,16,3.8);
    ctx.fillStyle='#f7dda8'; ctx.fillRect(-8,-3,16,.8);
    ctx.restore();
  }
}

export function drawRoads(ctx,map,p,k,water) {
  const pts=map.districtPoints(p), list=map.siteList(p);
  const rail=list[1]?.art==='infra', blocked=list[1]?.contested || list[1]?.owner!==map.G.S.prov.o[p];
  ctx.save(); ctx.clip(map.paths[p].path,'evenodd'); ctx.lineJoin='round';
  ctx.globalAlpha=Math.min(.96,(k-4)/3);
  for(const {i,j,m} of pts.network.roads) {
    const a=pts[i], b=pts[j], trunk=list[i].settlement && list[j].settlement;
    const track=rail && (i===1 || j===1 || trunk && list[i].settlement==='city' && list[j].settlement==='city');
    const w=Math.min(7,(trunk?1.8:1.1)+k*.052);
    ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...m); ctx.lineTo(...b);
    ctx.strokeStyle='#513923a1'; ctx.lineWidth=(w+1.7)/k; ctx.stroke();
    ctx.strokeStyle=trunk?'#ebce94':'#c9ac78'; ctx.lineWidth=w/k; ctx.stroke();
    if(track) {
      ctx.strokeStyle=blocked?'#ac3e2c':'#514339'; ctx.lineWidth=w*.82/k; ctx.stroke();
      ctx.strokeStyle='#dfcdab'; ctx.lineWidth=w*.43/k; ctx.setLineDash([2/k,3/k]); ctx.stroke(); ctx.setLineDash([]);
    }
    bridges(ctx,a,m,water,k); bridges(ctx,m,b,water,k);
  }
  ctx.restore();
}
