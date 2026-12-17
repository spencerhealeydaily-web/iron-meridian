// The same geographic anchors drive painting, orders, movement and local fights.
import { drawDistrict, siteTier } from './architecture.js';
import {routeFrom} from './districts.js';
import { getB } from './state.js';

export function sitePoint(map,p,i) {
  const points=map.districtPoints(p);
  return points[i] || points[0];
}

export function localRoute(map,a,target) {
  const t=Math.min(1,(a.march?.progress||0)+map.frac*(a.march?.step||0));
  return routeFrom(map.districtPoints(a.loc),a.site??0,target,t);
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
  if(order) ctx.lineDashOffset=-performance.now()/50;
  if(rail || order) ctx.setLineDash(order?[8,5]:[2,4]);
  ctx.stroke(); ctx.restore();
}

function paint(map,ctx,h) {
  const {p,i,s,x,y,size:w}=h, {S,W}=map.G, k=map.cam.k;
  const color=s.owner===S.player?'#2766ad':map.colors[s.owner];
  const focus=p===map.hover && i===map.hoverSite;
  const occupied=s.owner!==S.prov.o[p];
  const targeting=map.targetSites && (occupied || s.owner!==S.player);
  ctx.save(); ctx.translate(x,y);
  if(w>=14) {
    const tier=siteTier(map.G,p,s);
    const building=S.prov.o[p]===S.player && S.prov.q[p].find(b=>b.k==='b' && b.id===s.art && s.kind!=='military');
    const ready=drawDistrict(ctx,map,s,p,0,0,w,building?getB(S,p,s.art)+1:tier);
    if(ready && (occupied || s.by!=null || s.contested)) {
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
  if(targeting || focus) {
    ctx.strokeStyle='#ffe396'; ctx.lineWidth=1.5; ctx.beginPath();
    ctx.ellipse(0,-w*.19,Math.max(12,w*.5),Math.max(9,w*.22),0,0,2*Math.PI); ctx.stroke();
  }
  if(s.progress || s.contested) {
    ctx.fillStyle='#160f0c'; ctx.fillRect(-30,-5,60,9);
    ctx.fillStyle=s.contested?'#ff684a':'#ffdb78'; ctx.fillRect(-28,-3,56*s.progress,5);
  }
  if(focus || targeting || s.progress || s.contested || occupied ||
     (s.settlement==='city' && (w>=38 || k>=4 && (s.population>=750000 || s.art==='capital'))) || (s.settlement && w>=80) || w>=125) {
    const label=(s.contested?'Battle · ':'')+s.name+(s.progress?' · '+Math.floor(s.progress*100)+'% taken':targeting || S.fronts[p]?' · '+s.weight+'%':'');
    const urban=s.settlement==='city';
    ctx.font=urban?'bold 14px Georgia, serif':'600 12px Barlow, sans-serif';
    const half=ctx.measureText(label).width/2+12;
    if(focus || !map.siteHits.some(a=>a!==h && (
        (a.width && Math.abs(a.x-x)<a.width+half+8 && Math.abs(a.y-y)<24) ||
        (Math.abs(a.x-x)<a.size*.44+half && a.y>y+3 && a.y-y<a.size*.78+26)))) {
      h.width=half;
      ctx.save(); ctx.translate(0,14);
      const height=urban?12:10;
      ctx.fillStyle=s.contested?'#81291d':occupied?'#563428':'rgba(8,20,23,.93)';
      ctx.strokeStyle=focus || urban?'#e7bc66':'#877750'; ctx.lineWidth=1;
      ctx.beginPath();
      for(const [dx,dy] of [[-half+5,-height],[half-5,-height],[half,0],[half-5,height],[-half+5,height],[-half,0]]) ctx.lineTo(dx,dy);
      ctx.closePath(); ctx.shadowColor='#080d0e'; ctx.shadowBlur=5; ctx.fill(); ctx.stroke();
      ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillStyle=urban?'#fff1c7':'#f3e6cd';
      ctx.fillText(label,0,1); ctx.restore();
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
  const overview=document.body.classList.contains('quiet-map') && !map.targetSites;
  const visible=[];
  for(const p of active) {
    const f=S.fronts[p], q=W.provinces[p], [cx,cy]=map.toScreen(q.x,q.y);
    if(f && k<6) map.tag(ctx,cx,cy-36,f.status+' · '+Math.floor(S.prov.occ[p]*100)+'%','#632b23','#ffdfab');
    if(k<3) continue;
    const list=map.siteList(p);
    const points=map.districtPoints(p).map(pt=>map.toScreen(...pt));
    const important=p===map.sel || f;
    // Unfinished work appears as a translucent construction site. Only
    // finished facilities enter the target list and affect control weights.
    const build=S.prov.o[p]===S.player && k>=7 && S.prov.q[p].find(b=>b.k==='b');
    if(build && !list.some(s=>s.art===build.id && s.kind!=='military')) {
      const anchors=map.districtPoints(p);
      const replacement=list.findIndex(s=>(build.id==='industry' && s.kind==='economy') || (build.id==='infra' && s.kind==='transport'));
      const footprint=replacement<0?anchors.preview(build.id):anchors[replacement];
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
    points.forEach((pt,i)=>{
      if(!pt) return;
      const [x,y]=pt;
      if(x < -235 || y < -30 || x>map.vw+235 || y>map.vh+385) return;
      const s=list[i];
      const city=s.settlement==='city' || s.kind==='city';
      if(overview && !city && !s.settlement && !s.contested && !s.progress && s.owner===S.prov.o[p]) return;
      if(k<6 && !important && !city && !map.targetSites) return;
      let space=Math.min(city?460:250,(city?16:10)*k);
      const fade=Math.max(0,Math.min(1,(k-4)/4));
      for(const other of points) if(other && other!==pt) space=Math.min(space,.86*Math.hypot(x-other[0],y-other[1]));
      if(k<9 && !important && !city && !map.targetSites && space<32) return;
      const size=16+Math.max(0,space-16)*fade;
      const urgent=s.contested || s.progress || s.owner!==S.prov.o[p];
      visible.push({x,y,p,i,size,s,priority:(urgent?8:0)+(important?4:0)+(city?2:s.settlement?1:0)});
    });
  }
  if(k>=4) for(const a of S.armies) {
    if(a.o!==S.player || a.loc>=W.P || !a.march) continue;
    const to=a.march.to;
    if(to==null || to===(a.site??0)) continue;
    const route=localRoute(map,a,to);
    for(let i=1;i<route.length;i++) link(ctx,map.toScreen(...route[i-1]),map.toScreen(...route[i]),false,true);
  }
  // Reserve ground before drawing. Adjacent provinces can share the same
  // screen area even when the sites inside each one are well spaced.
  const kept=[];
  for(const h of visible.sort((a,b)=>b.priority-a.priority || b.size-a.size)) {
    const crowded=kept.some(a=>Math.hypot(a.x-h.x,a.y-h.y)<Math.max(k<8?45:22,(h.size+a.size)*.51));
    if(crowded && h.priority<4 && !map.targetSites) continue;
    map._shownProvinces.add(h.p);
    kept.push(h);
  }
  map.siteHits.push(...kept);
  const focus=kept.find(h=>h.p===map.hover && h.i===map.hoverSite);
  for(const h of kept.sort((a,b)=>a.y-b.y)) if(h!==focus) paint(map,ctx,h);
  if(focus) paint(map,ctx,focus);
  ctx.restore();
}
