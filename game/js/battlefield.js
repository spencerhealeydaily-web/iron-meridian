// The same geographic anchors drive painting, orders, movement and local fights.
import { drawDistrict, siteTier } from './architecture.js';
import { getB } from './state.js';

export function sitePoint(map,p,i) {
  const points=map.districtPoints(p);
  const site=map.siteList(p)[i];
  return (site?.kind==='port' && points.shore) || points[i] || points[0];
}

// Local traffic uses the visible road or rail junction. The simulation owns
// elapsed time, so camera changes and save reloads never advance a march.
export function localRoute(map,a,target) {
  const p=a.loc, origin=a.site??0;
  const q=map.G.W.provinces[p], start=sitePoint(map,p,origin) || [q.x,q.y];
  const end=sitePoint(map,p,target) || start;
  const hub=origin!==1 && target!==1 && sitePoint(map,p,1);
  const distance=(v,w)=>Math.hypot(w[0]-v[0],w[1]-v[1]);
  let t=Math.min(1,(a.march?.progress||0)+map.frac*(a.march?.step||0));
  let from=start, to=end;
  if(hub) {
    const first=distance(start,hub), split=first/(first+distance(hub,end));
    if(split>0 && split<1) {
      if(t<split) { to=hub; t/=split; }
      else { from=hub; t=(t-split)/(1-split); }
    }
  }
  const current=from.map((v,i)=>v+(to[i]-v)*t);
  return to===end?[current,end]:[current,to,end];
}

export function siteAt(map,x,y) {
  let best, distance=Infinity;
  for(const h of map.siteHits||[]) {
    const dx=Math.abs(x-h.x), dy=y-h.y;
    if((dx<=Math.max(13,h.size/2) && dy>=-Math.max(13,.8*h.size) && dy<=13)
      || (h.width && dx<=h.width && Math.abs(dy-14)<=11)) {
      const d=Math.hypot(dx,dy+.24*h.size);
      if(d<distance) { distance=d; best={prov:h.p,site:h.i}; }
    }
  }
  return best;
}

function link(ctx,a,b,rail=false,order=false) {
  ctx.save(); ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b);
  ctx.lineWidth=order?5:rail?4:3; ctx.strokeStyle='#22190899'; ctx.stroke();
  ctx.lineWidth=order?2.6:1.7; ctx.strokeStyle=order?'#fff2a0':rail?'#f4dfbb':'#e3c189aa';
  if(rail || order) ctx.setLineDash(order?[8,5]:[2,4]);
  ctx.stroke(); ctx.restore();
}

function paint(map,ctx,h) {
  const {p,i,s,x,y,size:w}=h, {S,W}=map.G, k=map.cam.k;
  const color=s.owner===S.player?'#2766ad':map.colors[s.owner];
  const selected=p===map.sel || p===map.hover || S.fronts[p];
  ctx.save(); ctx.translate(x,y);
  if(w>=34) {
    const tier=siteTier(map.G,p,s);
    const building=S.prov.o[p]===S.player && S.prov.q[p].find(b=>b.k==='b' && b.id===s.art);
    const ready=drawDistrict(ctx,map,s,p,0,0,w,building?getB(S,p,s.art)+1:tier);
    if(ready && (selected || (map.sel==null && w>=90))) {
      const fx=w*.23, fy=-w*.64;
      ctx.fillStyle='#291e12'; ctx.fillRect(fx-1,fy-6,2,26);
      ctx.fillStyle=color; ctx.strokeStyle='#f3d592'; ctx.lineWidth=1;
      ctx.fillRect(fx,fy-6,28,14); ctx.strokeRect(fx,fy-6,28,14);
      ctx.font='bold 10px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.lineWidth=2; ctx.strokeStyle='#121720'; ctx.strokeText(W.codes[s.owner],fx+14,fy+1);
      ctx.fillStyle='white'; ctx.fillText(W.codes[s.owner],fx+14,fy+1);
    }
    if(building) {
      ctx.fillStyle='#171d21'; ctx.fillRect(-24,-10,48,5);
      ctx.fillStyle='#9ada91'; ctx.fillRect(-24,-10,48*(1-building.left/building.tot),5);
    }
  }
  ctx.fillStyle=color; ctx.strokeStyle=s.contested?'#ff624d':'#ffe6a4'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.arc(0,0,w<34?6:4,0,2*Math.PI); ctx.fill(); ctx.stroke();
  if(s.progress || s.contested) {
    ctx.fillStyle='#160f0c'; ctx.fillRect(-30,-5,60,9);
    ctx.fillStyle=s.contested?'#ff684a':'#ffdb78'; ctx.fillRect(-28,-3,56*s.progress,5);
  }
  if(selected && k>=5 || s.progress || s.contested || map.sel==null && k>=14 && w>85) {
    const label=(s.contested?'Battle · ':'')+s.name+' · '+(s.progress?Math.floor(s.progress*100)+'% taken':s.weight+'%');
    ctx.font='600 12px Barlow, sans-serif';
    const half=ctx.measureText(label).width/2+7;
    if(!map.siteHits.some(a=>a.width && Math.abs(a.x-x)<a.width+half && Math.abs(a.y-y)<21)) {
      h.width=half;
      map.tag(ctx,0,14,label,s.contested?'#81291d':s.owner!==S.prov.o[p]?'#563428':'#121d22','#ffe7b3');
    }
  }
  ctx.restore();
}

export function drawSites(map,ctx) {
  const {S,W}=map.G, k=map.cam.k;
  if(!map._wrapI) { map.siteHits=[]; map._shownProvinces=new Set(); }
  if(k<1.5) return;
  ctx.save(); ctx.setTransform(map.dpr,0,0,map.dpr,0,0);
  const active=new Set();
  if(map.sel!=null && map.sel>=0 && map.sel<W.P) active.add(map.sel);
  for(const id in S.fronts) active.add(+id);
  if(k>=4) for(let p=0;p<W.P;p++) {
    const {x,y}=W.provinces[p], [sx,sy]=map.toScreen(x,y);
    const [l,t,r,b]=map.paths[p].bb;
    const pad=100+k*Math.max(r-l,b-t)*1.6;
    if(sx>=-pad && sy>=-pad && sx<=map.vw+pad && sy<=map.vh+pad) active.add(p);
  }
  const visible=[];
  for(const p of active) {
    const f=S.fronts[p], q=W.provinces[p], [cx,cy]=map.toScreen(q.x,q.y);
    if(f && k<6) map.tag(ctx,cx,cy-36,f.status+' · '+Math.floor(S.prov.occ[p]*100)+'%','#632b23','#ffdfab');
    if(k<3) continue;
    const list=map.siteList(p);
    const points=list.map((s,i)=>sitePoint(map,p,i)).map(pt=>pt && map.toScreen(...pt));
    const important=p===map.sel || f || p===map.hover;
    // Unfinished work appears as a translucent construction site. Only
    // finished facilities enter the target list and affect control weights.
    const build=S.prov.o[p]===S.player && k>=7 && S.prov.q[p].find(b=>b.k==='b');
    if(build && !list.some(s=>s.art===build.id)) {
      const anchors=map.districtPoints(p);
      const footprint=(build.id==='port' && anchors.shore) || anchors[list.length];
      if(footprint) {
        const [x,y]=map.toScreen(...footprint);
        const width=Math.min(104,5*k);
        ctx.save(); ctx.globalAlpha=.56;
        drawDistrict(ctx,map,{kind:build.id,art:build.id},p,x,y,width,1);
        ctx.globalAlpha=1; ctx.fillStyle='#191e1c'; ctx.fillRect(x-22,y,44,5);
        ctx.fillStyle='#9ada91'; ctx.fillRect(x-22,y,44*(1-build.left/build.tot),5);
        ctx.restore();
      }
    }
    if((map.sel==null && k>=10 || important && k>=6) && points[1]) points.forEach((pt,i)=>{
      if(!pt || i===1 || pt[0]<-5e4 || points[1][0]<-5e4) return;
      if(Math.hypot(pt[0]-points[1][0],pt[1]-points[1][1])>52)
        link(ctx,points[1],pt,list[1].art==='infra' && (i===0 || list[i].kind==='economy'));
    });
    points.forEach((pt,i)=>{
      if(!pt) return;
      const [x,y]=pt;
      if(x < -80 || y < -30 || x>map.vw+80 || y>map.vh+110) return;
      let space=Math.min(132,12+k*5);
      for(const other of points) if(other && other!==pt) space=Math.min(space,.86*Math.hypot(x-other[0],y-other[1]));
      if(!important && visible.some(h=>Math.hypot(h.x-x,h.y-y)<Math.max(25,h.size*.6))) return;
      const size=(k>=9 || important && k>=6)
        ? Math.max(16,important || map.sel==null?space:space*.64) : 16;
      map._shownProvinces.add(p);
      visible.push({x,y,p,i,size,s:list[i]});
    });
  }
  if(k>=4) for(const a of S.armies) {
    if(a.o!==S.player || a.path.length || a.loc>=W.P) continue;
    const to=a.march?.to ?? (a.priority?.p===a.loc?a.priority.i:null);
    if(to==null || to===(a.site??0)) continue;
    const route=localRoute(map,a,to);
    for(let i=1;i<route.length;i++) link(ctx,map.toScreen(...route[i-1]),map.toScreen(...route[i]),false,true);
  }
  map.siteHits.push(...visible);
  for(const h of visible) paint(map,ctx,h);
  ctx.restore();
}
