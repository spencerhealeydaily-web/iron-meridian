import { streetLife } from "./streetlife.js";
// Province camera. All coordinates, work orders and fronts belong to the
// campaign. This view keeps only its own camera and transient hit boxes.
import { paintAtlas } from './atlas.js';
import { drawRoads, drawWater, drawControl, routeFrom } from './districts.js';
import { drawDistrict, siteTier } from './architecture.js';
import { buildingImgSrc, unitImgSrc } from './art.js';
import { nm, armyDomain, fmtB, fmtPop, canBuild, bCost, atWar, allied } from './sim.js';
import { getB } from './state.js';
import { projectFor } from './development.js';
import { badge } from './forces.js';
import { seen } from './spy.js';
import { benefit } from './services.js';
import { BUILDINGS, BLD_ORDER } from './data.js';
// [Claude] Release 1 · open lots for new buildings in your provinces, attack markers on enemy objectives.
const lotKinds=(G,P,p)=>G.S.prov.o[p]!==P||G.S.fronts[p]?[]:BLD_ORDER.filter(k=>!getB(G.S,p,k) &&
  !G.S.prov.q[p].some(j=>j.k==='b'&&j.id===k) && !canBuild(G,P,p,k));

const clamp=(x,l,r)=>Math.max(l,Math.min(r,x));
export function openLocalCity(ui,p) {
  const {map,G}=ui,{W,S}=G, q=W.provinces[p];
  const {path,bb:[l,t,r,b]}=map.paths[p];
  const root=document.createElement('section');
  root.id='localcity';
  root.setAttribute('aria-label','Province view');
  root.innerHTML=`
    <canvas class="lc-field" aria-label="Local objectives. Drag to pan and pinch or scroll to zoom."></canvas>
    <header><button data-cmd="back">‹ Map</button>
      <div class="lc-title"><small></small><h2></h2></div>
      <div class="lc-data"></div>
      <button data-cmd="build">Build</button>
    </header>
    <aside hidden><button data-cmd="done">Close ×</button><div></div></aside>
    <nav><button data-cmd="in" aria-label="Zoom in">+</button>
      <button data-cmd="out" aria-label="Zoom out">−</button>
      <button data-cmd="fit" aria-label="Fit province" title="Fit province">⛶</button></nav>
    <canvas class="lc-inset" width="320" height="216" aria-label="Province overview"></canvas>
    <footer><div class="lc-strip"><strong></strong><span>Select a site to manage it or issue orders</span>
      <button data-cmd="prev" aria-label="Previous sites">‹</button><button data-cmd="next" aria-label="More sites">›</button></div>
      <div class="lc-sites"></div></footer>`;
  document.body.append(root);
  const life=streetLife(root);
  const $=s=>root.querySelector(s);
  const field=$('.lc-field'),c=field.getContext('2d'), inset=$('.lc-inset'), deck=$('.lc-sites');
  $('h2').textContent=q.n;
  let width,height,cx,cy,k,fit,midY,frame=0,focus=-1,hits=[],last='',lastBuild='',jobs=[];
  let pendingArt=true, rendered='', lotHits=[], lotFocus=null, lotAnim=0;
  const mini=Math.min(300/(r-l),196/(b-t)), mx=(l+r)/2,my=(t+b)/2;
  const vehicles=new Map();
  // Nearby land extends beyond the political border. Leave open water
  // between islands, and behind harbors, instead of filling it with fields.
  const hinterland=new Path2D();
  const radius=3*Math.max(r-l,b-t);
  for(const entry of map.paths) {
    const [x,y,x2,y2]=entry.bb;
    if(x2>=l-radius && y2>=t-radius && x<=r+radius && y<=b+radius) hinterland.addPath(entry.path);
  }
  const screen=([x,y])=>[width/2+(x-cx)*k,midY+(y-cy)*k];
  function schedule() {
    if(!frame && root.isConnected) frame=requestAnimationFrame(draw);
  }
  function fitAll() { cx=mx; cy=my; k=fit; focus=-1; schedule(); }
  function zoom(ratio,x=width/2,y=midY) {
    const next=clamp(k*ratio,fit,fit*45);
    cx+=(x-width/2)*(1/k-1/next); cy+=(y-midY)*(1/k-1/next);
    k=next; schedule();
  }
  function visit(i) {
    [cx,cy]=map.districtPoints(p)[i];
    k=Math.max(k,fit*(width<700?5:3.3)); focus=i; schedule();
  }
  function resize() {
    const d=Math.min(2,devicePixelRatio),old=fit;
    width=root.clientWidth; height=root.clientHeight;
    midY=(height+$('header').offsetHeight-$('footer').offsetHeight)/2;
    field.width=width*d; field.height=height*d;
    c.setTransform(d,0,0,d,0,0);
    fit=Math.max(.001,Math.min(width*.88/(r-l),Math.max(90,height-245)/(b-t)));
    if(old) k*=fit/old;
    else {
      fitAll();
      const list=map.siteList(p);
      const major=list.map((s,i)=>[s.population||0,i]).sort((a,b)=>b[0]-a[0])[0];
      visit(major[1]); k=fit*(width<700?3.5:2.4);
      // Include nearby infrastructure when the main city sits on an edge.
      if(width>=700) {
        const pts=map.districtPoints(p), x=cx,y=cy;
        const nearby=pts.filter(([a,b])=>Math.abs(x-a)*k<width*.6 && Math.abs(y-b)*k<height*.54);
        cx=nearby.reduce((v,pt)=>v+pt[0],0)/nearby.length;
        cy=nearby.reduce((v,pt)=>v+pt[1],0)/nearby.length;
      }
    }
    schedule();
  }
  function drawInset(pts,list) {
    const a=inset.getContext('2d');
    a.clearRect(0,0,320,216);
    a.save(); a.translate(160,108); a.scale(mini,mini); a.translate(-mx,-my);
    a.fillStyle='#526a48'; a.fill(path,'evenodd'); a.strokeStyle='#dcbe75'; a.lineWidth=2/mini; a.stroke(path);
    for(const [i,[x,y]] of pts.entries()) {
      a.fillStyle=list[i].owner!==S.prov.o[p]?'#fa7652':focus===i?'white':'#ffe0a3';
      a.beginPath(); a.arc(x,y,(focus===i?7:4)/mini,0,Math.PI*2); a.fill();
    }
    a.strokeStyle='#ffedb6'; a.lineWidth=3/mini;
    a.strokeRect(cx-width/(2*k),cy-(midY-$('header').offsetHeight)/k,width/k,2*(midY-$('header').offsetHeight)/k);
    a.restore();
  }
  function draw() {
    frame=0;
    cx=clamp(cx,l,r); cy=clamp(cy,t,b);
    const pts=map.districtPoints(p), list=map.siteList(p);
    const bounds=[cx-width/(2*k),cy-midY/k,cx+width/(2*k),cy+(height-midY)/k];
    c.save(); c.translate(width/2,midY); c.scale(k,k); c.translate(-cx,-cy);
    // Share the four seamless painted quilts with the world map. Anchor
    // their frequency to province extent even on very small islands.
    if(!map._atlas) paintAtlas(c,map,6,[]);
    const lc=q.t?.lc||[];
    const type=lc[4]>38?2:q.t?.sl>12||lc[7]>38||Math.abs(q.lat)>59?1:lc[0]>20||Math.abs(q.lat)<23&&q.t?.cz===0?3:0;
    const tile=map._atlas?.[type];
    const rect=[bounds[0]-1,bounds[1]-1,width/k+2,height/k+2];
    c.fillStyle='#174051'; c.fillRect(...rect);
    const texture=()=>{
      if(!tile) { c.fillStyle='#747748'; c.fillRect(...rect); return; }
      // Infinite zoom would magnify individual painted pixels. Fade in
      // finer frequencies while keeping patterns anchored to the terrain.
      const depth=Math.log(Math.max(k/fit,1))/Math.log(3);
      for(const level of [Math.floor(depth),Math.floor(depth)+1]) {
        const pattern=c.createPattern(tile,'repeat');
        pattern.setTransform(new DOMMatrix().scale(710/fit/tile.width/3**level));
        c.fillStyle=pattern; c.globalAlpha=clamp(1+depth-level,0,1);
        c.fillRect(...rect);
      }
      c.globalAlpha=1;
    };
    c.save(); c.clip(hinterland,'evenodd'); texture(); c.restore();
    c.fillStyle='#0b202eb8'; c.fillRect(...rect);
    c.save(); c.clip(path,'evenodd'); texture();
    c.fillStyle='#35220b24'; c.fillRect(...rect); c.restore();
    const water=drawWater(c,map,k,bounds);
    drawRoads(c,map,p,k,water);
    if(S.fronts[p]) drawControl(c,map,p,k);
    c.shadowBlur=9; c.shadowColor='#ffad30'; c.lineWidth=2/k; c.strokeStyle='#ffdb8c'; c.stroke(path);
    c.restore();
    hits=[];
    const work=S.prov.o[p]===ui.P && S.prov.q[p].find(j=>j.k==='b');
    const items=pts.map((pt,i)=>{
      const [x,y]=screen(pt),s=list[i];
      const nearest=Math.min(...pts.map((other,j)=>j===i?Infinity:k*Math.hypot(other[0]-pt[0],other[1]-pt[1])));
      const size=clamp((s.settlement==='city'?115:83)*Math.sqrt(k/fit),Math.min(24,nearest),Math.max(20,Math.min(405,nearest*1.08)));
      return {i,x,y,s,size};
    });
    if(work) {
      const entry=items.find(({s})=>s.kind!=='military' && (s.art===work.id || work.id==='industry'&&s.kind==='economy'||work.id==='infra'&&s.kind==='transport'));
      if(entry) entry.work=work;
      else {
        const pt=pts.preview(work.id);
        if(pt) {
          const [x,y]=screen(pt);
          items.push({i:-2,x,y,size:110,s:{kind:work.id,art:work.id,name:BUILDINGS[work.id].name},work});
        }
      }
    }
    const visible=items.filter(({x,y,size:w})=>x>-w && x<width+w && y>-40 && y<height+w).sort((a,b)=>a.y-b.y);
    pendingArt=!tile;
    for(const {i,x,y,size:w,s} of visible) {
      if(i===focus) {
        c.lineWidth=2; c.strokeStyle='#ffe193'; c.beginPath(); c.ellipse(x,y-w*.11,w*.5,w*.21,0,0,Math.PI*2); c.stroke();
      }
      c.globalAlpha=i<0?.65:1;
      if(!drawDistrict(c,map,s,p,x,y,w,i<0?1:siteTier(G,p,s))) pendingArt=true;
      c.globalAlpha=1;
      hits.push({i,x,y,w});
    }
    // [Claude] Lots: a surveyed concrete pad with corner stakes, ready for a new building.
    const kinds=lotKinds(G,ui.P,p), lotPts=kinds.length?pts.lots(kinds):[];
    lotHits=[];
    kinds.forEach((kind,j)=>{
      const pt=lotPts[j]; if(!pt) return;
      const [x,y]=screen(pt), w=clamp(70*Math.sqrt(k/fit),34,150);
      if(x<-w||x>width+w||y<-w||y>height+w) return;
      drawLot(c,x,y,w,lotFocus===kind,performance.now());
      lotHits.push({kind,x,y,w});
    });
    // Enemy-held objectives carry a target marker: red when at war, amber when attacking means war.
    if(S.prov.o[p]!==ui.P || S.fronts[p]) for(const {i,x,y,size:w,s} of visible) {
      if(i<0 || s.owner===ui.P || allied(G,ui.P,s.owner)) continue;
      drawTarget(c,x,y-w*.12,clamp(w*.2,13,30),atWar(G,ui.P,s.owner)||s.contested,performance.now());
    }
    const labels=[];
    for(const h of lotHits) {
      const text='+ '+BUILDINGS[h.kind].name;
      c.font='600 12px Arial';
      const half=c.measureText(text).width/2+10;
      if(h.w<40 && lotFocus!==h.kind) continue;
      c.fillStyle='#10202bdd'; c.strokeStyle='#ffd24a'; c.lineWidth=1; c.setLineDash([4,3]);
      c.beginPath(); c.roundRect(h.x-half,h.y+h.w*.2,half*2,22,3); c.fill(); c.stroke(); c.setLineDash([]);
      c.fillStyle='#ffe9a6'; c.textAlign='center'; c.fillText(text,h.x,h.y+h.w*.2+15);
      labels.push({x:h.x,y:h.y+h.w*.2,half});
    }
    for(const h of [...hits].sort((a,b)=>(b.i===focus)-(a.i===focus)||b.w-a.w)) {
      const {i,x,y}=h, {s,work}=items[i<0?items.length-1:i];
      const captured=i>=0 && s.owner!==S.prov.o[p];
      const suffix=s.contested?' · Battle':s.by!=null?' · '+Math.floor(s.progress*100)+'%':captured?' · '+W.codes[s.owner]:work?' · '+Math.floor(100*(1-work.left/work.tot))+'%':'';
      if(!suffix && h.w<50 && i!==focus && !(s.population>1e6)) continue;
      const text=s.name+suffix;
      c.font=s.settlement==='city'?'bold 15px Georgia':'600 13px Arial';
      const half=c.measureText(text).width/2+11;
      if(x-half<1 || x+half>=width || y+25>height-$('footer').offsetHeight) continue;
      if(labels.some(a=>Math.abs(a.y-y)<28 && Math.abs(a.x-x)<half+a.half+5)) continue;
      h.half=half; labels.push(h);
      c.fillStyle=captured||s.contested?'#58251ced':'#08181bec';
      c.strokeStyle=i===focus?'#fff0ae':'#cfac69';
      c.lineWidth=i===focus?2:1; c.beginPath();
      for(const [u,v] of [[-half+5,1],[half-5,1],[half,13],[half-5,25],[-half+5,25],[-half,13]]) c.lineTo(x+u,y+v);
      c.closePath(); c.fill(); c.stroke();
      c.textAlign='center'; c.fillStyle='#fff0cb'; c.fillText(text,x,y+18);
    }
    const armies=S.armies.filter(a=>a.loc===p && a.u.length && armyDomain(a)==='land' && seen(G,ui.P,a));
    const offset=new Map();
    for(const a of armies) {
      const origin=a.site??0,route=a.march?routeFrom(pts,origin,a.march.to,a.march.progress):[pts[origin]||pts[0]];
      const positions=route.map(screen);
      let [x,y]=positions[0];
      if(a.march) {
        c.save(); c.lineWidth=2; c.strokeStyle='#ffe9a8'; c.setLineDash([6,4]);
        c.beginPath(); for(const pt of positions) c.lineTo(...pt); c.stroke(); c.restore();
      } else {
        const n=offset.get(origin)||0; offset.set(origin,n+1);
        x+=42+n*65; y-=23;
      }
      const src=unitImgSrc(a.u[0].t);
      if(src && !vehicles.has(src)) { const image=new Image(); image.onload=schedule; image.src=src; vehicles.set(src,image); }
      const img=vehicles.get(src);
      if(img?.naturalWidth) c.drawImage(img,x-33,y-46,66,42);
      c.fillStyle=a.o===ui.P?'#163959':'#4b2419'; c.fillRect(x-32,y-12,64,17);
      c.fillStyle='white'; c.font='bold 11px Arial'; c.fillText(W.codes[a.o]+' '+badge(a.u),x,y+1,62);
    }
    drawInset(pts,list);
    // Lots and target markers pulse gently: redraw a few times a second, not every frame.
    if(!lotAnim && (lotHits.length || S.prov.o[p]!==ui.P)) lotAnim=setTimeout(()=>{ lotAnim=0; if(root.isConnected) schedule(); },140);
    life.update(pts,list,visible,screen,width,height,k,path,[k,0,0,k,width/2-cx*k,midY-cy*k]);

  }
  function construct(show) {
    lotFocus=null; schedule();
    const panel=$('aside');
    panel.hidden=!show||S.prov.o[p]!==ui.P;
    if(panel.hidden) return;
    const markup=(S.prov.q[p].length?ui.queueHTML(p):'')+ui.constructionHTML(p,true);
    if(markup!==lastBuild) {
      jobs=S.prov.q[p].slice();
      $('aside div').innerHTML=lastBuild=markup;
    }
  }
  // [Claude] A lot card: what the building does, its cost and time, and Build.
  function openLot(kind) {
    const panel=$('aside');
    if(S.prov.o[p]!==ui.P) return;
    lotFocus=kind; lastBuild=''; panel.hidden=false;
    const B=BUILDINGS[kind], err=canBuild(G,ui.P,p,kind), cost=bCost(G,ui.P,p,kind);
    $('aside div').innerHTML=`<div class="sec lc-lot"><div class="kick">Open lot · ${q.n}</div>
      <img alt="" src="${buildingImgSrc(kind,1,q)}"><h3>${B.name}</h3><p>${B.desc}</p>
      <div class="bcc">${ui.costChips(cost)}<span class="cc">⏱ ${ui.realDur(B.days*24)}</span></div>
      <button class="btn-green" data-act="build" data-k="${kind}" ${err?'disabled':''}>${err||'Build here'}</button>
      <button data-cmd="all">All construction</button></div>`;
    jobs=S.prov.q[p].slice();
    schedule();
  }
  function refresh() {
    const owner=S.prov.o[p], mine=owner===ui.P, list=map.siteList(p), open=lotKinds(G,ui.P,p);
    const f=S.fronts[p];
    $('.lc-title small').textContent=nm(G,owner)+'  /  '+(f?f.status+' '+Math.floor(S.prov.occ[p]*100)+'%':'Province');
    $('.lc-data').textContent=fmtPop(S.prov.pop[p])+' residents   ·   '+(mine?'$'+fmtB(ui.me.money)+'   ·   '+Math.floor(ui.me.steel)+' steel':list.filter(s=>s.owner===ui.P).length+' sites held');
    const btn=$('[data-cmd=build]');
    btn.textContent=mine?'Build'+(S.prov.q[p].length?' · '+S.prov.q[p].length:''):'Army orders';
    if(!$('aside').hidden) { if(lotFocus && lotKinds(G,ui.P,p).includes(lotFocus)) {} else construct(true); }
    $('.lc-strip strong').textContent=list.length+' objectives'+(open.length?' · '+open.length+' open lots':'');
    const key=JSON.stringify([list.map(s=>[s.name,s.tier,s.owner,s.contested,s.weight,s.art]),open]);
    if(last!==key) {
      last=key;
      const left=deck.scrollLeft;
      deck.replaceChildren(...list.map((s,i)=>{
        const el=document.createElement('button');
        el.dataset.site=i;
        el.innerHTML='<img alt=""><span></span><small></small>';
        el.firstChild.src=buildingImgSrc(s.art,s.art==='hospital'?1:s.tier||1,q);
        el.children[1].textContent=s.name;
        el.lastChild.textContent=(s.contested?'Battle':W.codes[s.owner]+'  ·  '+['','I','II','III'][s.tier||1])+'  ·  '+s.weight+'%';
        el.title=benefit(s);
        if(s.owner!==owner||s.contested) el.classList.add('disputed');
        return el;
      }),...open.map(kind=>{
        const el=document.createElement('button');
        el.dataset.lot=kind; el.className='lot';
        el.innerHTML='<img alt=""><span></span><small>Open lot · Build</small>';
        el.firstChild.src=buildingImgSrc(kind,1,q);
        el.children[1].textContent=BUILDINGS[kind].name;
        return el;
      }));
      deck.scrollLeft=left;
    }
    // Preserve the canvas across HUD refreshes while the campaign is idle.
    const revision=JSON.stringify([S.t,key,owner,S.prov.q[p],list.map(s=>s.progress),
      S.armies.filter(a=>a.loc===p).map(a=>[a.id,a.site,a.march,a.u.length])]);
    if(pendingArt || revision!==rendered) schedule();
    rendered=revision;
  }
  function select(i) {
    if(i===-2) return construct(true);
    if(!map.siteList(p)[i]) return;
    visit(i); ui.siteOrders(p,i);
  }
  root.onclick=e=>{
    const btn=e.target.closest('button'); if(!btn) return;
    const {site,cmd,act,i,lot}=btn.dataset;
    if(site!=null) return select(+site);
    if(lot) { const at=lotHits.find(h=>h.kind===lot); if(!at) { const pts=map.districtPoints(p), j=lotKinds(G,ui.P,p).indexOf(lot); const pt=pts.lots(lotKinds(G,ui.P,p))[j]; if(pt) { [cx,cy]=pt; k=Math.max(k,fit*2.4); } } return openLot(lot); }
    if(act) {
      if(S.prov.o[p]!==ui.P || i!=null && jobs[i]!==S.prov.q[p][i]) { refresh(); return; }
      ui.onSide(e,{type:'prov',p}); refresh(); return;
    }
    switch(cmd) {
      case 'build': return S.prov.o[p]===ui.P?construct($('aside').hidden):select(focus>=0?focus:0);
      case 'done':return construct(false);
      case 'all':return construct(true);
      case 'back':return close(true);
      case 'in':return zoom(1.5);
      case 'out':return zoom(1/1.5);
      case 'fit':return fitAll();
      case 'prev':case 'next':deck.scrollBy({left:(cmd==='prev'?-1:1)*deck.clientWidth*.75,behavior:'smooth'});break;
    }
  };
  inset.onclick=e=>{
    const box=inset.getBoundingClientRect();
    cx=mx+((e.clientX-box.left)/box.width-.5)*320/mini;
    cy=my+((e.clientY-box.top)/box.height-.5)*216/mini;
    schedule();
  };
  field.onwheel=e=>{e.preventDefault(); zoom(Math.exp(-e.deltaY*.0017),e.clientX,e.clientY);};
  let dragged=false, start;
  const fingers=new Map();
  const gap=()=>{const [a,b]=fingers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);};
  field.onpointerdown=e=>{
    fingers.set(e.pointerId,e); field.setPointerCapture(e.pointerId);
    dragged=fingers.size>1; start=e;
  };
  field.onpointermove=e=>{
    const old=fingers.get(e.pointerId); if(!old) return;
    const span=fingers.size===2?gap():0;
    fingers.set(e.pointerId,e);
    if(span) {
      const [a,b]=fingers.values();
      zoom(gap()/span,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);
    } else {
      dragged ||= Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>5;
      cx-=(e.clientX-old.clientX)/k;cy-=(e.clientY-old.clientY)/k; schedule();
    }
  };
  field.onpointercancel=e=>fingers.delete(e.pointerId);
  field.onpointerup=e=>{
    fingers.delete(e.pointerId);
    if(dragged) return;
    const x=e.clientX,y=e.clientY;
    const lot=lotHits.find(h=>Math.abs(x-h.x)<h.w*.5 && Math.abs(y-h.y)<h.w*.3+12);
    if(lot) return openLot(lot.kind);
    const h=hits.find(h=>Math.abs(y-h.y-13)<13 && Math.abs(x-h.x)<h.half)
      || [...hits].reverse().find(h=>Math.abs(x-h.x)<h.w*.44 && y<h.y+3 && y>h.y-h.w*.67);
    if(h) select(h.i);
    else construct(false);
  };
  function keys(e) {
    if(!document.getElementById('modal').classList.contains('hidden')) return;
    e.stopPropagation();
    if(e.key==='Escape') return $('aside').hidden?close(true):construct(false);
    if(e.key==='+' || e.key==='=') zoom(1.35);
    if(e.key==='-') zoom(1/1.35);
    if(e.key.startsWith('Arrow')) {
      e.preventDefault();
      cx+=({ArrowRight:85,ArrowLeft:-85}[e.key]||0)/k; cy+=({ArrowDown:85,ArrowUp:-85}[e.key]||0)/k;
      schedule();
    }
  }
  // [Claude] back: the player left with Back or Escape, so return to the room they came from.
  function close(back=false) {
    life.stop();
    window.removeEventListener('resize',resize);
    window.removeEventListener('keydown',keys,true);
    cancelAnimationFrame(frame); clearTimeout(lotAnim); root.remove(); ui.localCity=null;
    if(back) ui.returnToRoom?.(); else ui.returnRoom=null;
  }
  // [Claude] The topmost sheet inside the province view, for the shared Escape rule.
  const top=()=>!$('aside').hidden?()=>construct(false):()=>close(true);
  window.addEventListener('resize',resize);
  window.addEventListener('keydown',keys,true);
  refresh(); resize();
  if(ui.returnRoom) $('[data-cmd=back]').textContent='‹ '+({military:'Situation room',civil:'Office'}[ui.returnRoom.room]||'Back');
  return {close,refresh,construct,top,get active(){return root.isConnected;}};
}

// [Claude] A modern building lot: a concrete pad in isometric view with
// hazard-striped corners, survey stakes and a slowly pulsing outline.
function drawLot(c,x,y,w,focus,now) {
  const hw=w*.5, hh=w*.25;
  c.save();
  c.beginPath(); c.moveTo(x,y-hh); c.lineTo(x+hw,y); c.lineTo(x,y+hh); c.lineTo(x-hw,y); c.closePath();
  c.fillStyle='#6b6f6acc'; c.fill();
  c.strokeStyle='#d9dcd4'; c.lineWidth=1; c.globalAlpha=.5;
  for(let i=1;i<4;i++){ const t=i/4; c.beginPath(); c.moveTo(x-hw*(1-t),y-hh*t); c.lineTo(x+hw*t,y+hh*(1-t)); c.stroke(); }
  c.globalAlpha=1;
  c.setLineDash([6,4]); c.lineDashOffset=-(now/80)%10;
  c.strokeStyle=focus?'#fff3b0':'#ffd24a'; c.lineWidth=focus?2.4:1.6;
  c.beginPath(); c.moveTo(x,y-hh); c.lineTo(x+hw,y); c.lineTo(x,y+hh); c.lineTo(x-hw,y); c.closePath(); c.stroke();
  c.setLineDash([]);
  for(const [px,py] of [[x,y-hh],[x+hw,y],[x,y+hh],[x-hw,y]]) {
    c.fillStyle='#ffd24a'; c.fillRect(px-2,py-9,4,9); c.fillStyle='#1b1b1b'; c.fillRect(px-2,py-6,4,2);
  }
  const r=Math.max(7,w*.09);
  c.fillStyle='#ffd24a'; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
  c.strokeStyle='#1b1b1b'; c.lineWidth=2; c.beginPath(); c.moveTo(x-r*.55,y); c.lineTo(x+r*.55,y); c.moveTo(x,y-r*.55); c.lineTo(x,y+r*.55); c.stroke();
  c.restore();
}
function drawTarget(c,x,y,size,war,now) {
  const r=size*(1+.06*Math.sin(now/260)), col=war?'#ff4b3e':'#ffb54a';
  const ring=()=>{ c.beginPath(); c.arc(x,y,r,0,Math.PI*2);
    for(const [a,b] of [[0,1],[0,-1],[1,0],[-1,0]]) { c.moveTo(x+a*r*.55,y+b*r*.55); c.lineTo(x+a*r*1.35,y+b*r*1.35); } };
  c.save();
  c.strokeStyle='#140604d0'; c.lineWidth=5; ring(); c.stroke();
  c.strokeStyle=col; c.lineWidth=2.2; c.shadowColor=col; c.shadowBlur=8; ring(); c.stroke();
  c.fillStyle=col; c.beginPath(); c.arc(x,y,2.5,0,Math.PI*2); c.fill();
  c.restore();
}
