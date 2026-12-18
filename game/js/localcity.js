import {mountBorough} from './boroughView.js';
import {captureSummary,holdHours} from './territory.js';
import { streetLife } from "./streetlife.js";
// Province camera. All coordinates, work orders and fronts belong to the
// campaign. This view keeps only its own camera and transient hit boxes.
import {cityPlan,streets} from './cityplan.js';
import { routeFrom } from './districts.js';
import { drawDistrict, siteTier } from './architecture.js';
import { buildingImgSrc, unitImgSrc } from './art.js';
import { nm, armyDomain, atWar, canBuild, fmtB, fmtPop } from './sim.js';
import { badge } from './forces.js';
import { seen } from './spy.js';
import { benefit } from './services.js';
import {getB} from './state.js';
import { BUILDINGS } from './data.js';

const clamp=(x,l,r)=>Math.max(l,Math.min(r,x));
export function openLocalCity(ui,p,onReturn) {
  const {map,G}=ui,{W,S}=G, q=W.provinces[p];
  const plan=cityPlan(q),path=new Path2D();
  let tile,groundKey;
  const l=-890,t=-540,r=890,b=480;
  path.rect(l,t,r-l,b-t);
  let cached,keyOfPlan,lotHits=[];
  function points() {
    const list=map.siteList(p), key=list.map(s=>s.kind).join('|');
    if(key!==keyOfPlan) {cached=plan.points(list); keyOfPlan=key;}
    return cached;
  }
  const root=document.createElement('section');
  root.id='localcity';
  root.setAttribute('aria-label','Province view');
  root.innerHTML=`
    <canvas class="lc-field" aria-label="Local objectives. Drag to pan and pinch or scroll to zoom."></canvas>
    <header><button data-cmd="back">‹ Map</button>
      <div class="lc-title"><small></small><h2></h2></div>
      <div class="lc-data"></div>
      <button data-cmd="city">City</button><button data-cmd="build">Build</button>
    </header>
    <aside hidden><button data-cmd="done">Close ×</button><div></div></aside>
    <nav><button data-cmd="in" aria-label="Zoom in">+</button>
      <button data-cmd="out" aria-label="Zoom out">−</button>
      <button data-cmd="fit" aria-label="Fit province" title="Fit province">⛶</button></nav>
    <label class="lc-follow" hidden><input type="checkbox"> Follow automatically</label>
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
  let lot=null, available=[];
  let pendingArt=true, rendered='';
  const mini=Math.min(300/(r-l),196/(b-t)), mx=(l+r)/2,my=(t+b)/2;
  $('.lc-follow input').onchange=e=>{ui.followBattles=e.target.checked;};
  const vehicles=new Map();
  const screen=([x,y])=>[width/2+(x-cx)*k,midY+(y-cy)*k];
  function schedule() {
    if(!frame && root.isConnected) frame=requestAnimationFrame(draw);
  }
  function fitAll() { cx=mx; cy=my; k=fit; focus=-1; schedule(); }
  function zoom(ratio,x=width/2,y=midY) {
    const next=clamp(k*ratio,fit,Math.max(3,fit*6));
    cx+=(x-width/2)*(1/k-1/next); cy+=(y-midY)*(1/k-1/next);
    k=next; schedule();
  }
  function visit(i) {
    [cx,cy]=points()[i];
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
      k=fit*(width<700?3.4:1.45);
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
    const pts=points(), list=map.siteList(p);
    const bounds=[cx-width/(2*k),cy-midY/k,cx+width/(2*k),cy+(height-midY)/k];
    c.save(); c.translate(width/2,midY); c.scale(k,k); c.translate(-cx,-cy);
    c.fillStyle=plan.dry?'#ad985d':'#728353';
    c.fillRect(bounds[0],bounds[1],width/k,height/k);
    const workId=S.prov.q[p].find(j=>j.k==='b')?.id;
    const ground=[keyOfPlan,available.join(','),workId].join(';');
    if(ground!==groundKey) {
      // Repaint when a parcel opens. Recreate the scenery seed independently.
      const occupied=new Set([...pts,...available.map(pts.preview),pts.preview(workId)]);
      tile=streets({...plan,rand:cityPlan(q).rand},occupied);
      groundKey=ground;
    }
    c.drawImage(tile,-1300,-840);
    c.restore();
    hits=[];
    const work=S.prov.o[p]===ui.P && S.prov.q[p].find(j=>j.k==='b');
    const items=pts.map((pt,i)=>{
      const [x,y]=screen(pt),s=list[i];
      const size=Math.min(430,(s.kind==='city'?265:202)*k);
      return {i,x,y,s,size};
    });
    if(work) {
      const entry=items.find(({s})=>s.kind!=='military' && (s.art===work.id || work.id==='industry'&&s.kind==='economy'||work.id==='infra'&&s.kind==='transport'));
      if(entry) entry.work=work;
      else {
        const pt=pts.preview(work.id);
        if(pt) {
          const [x,y]=screen(pt);
          items.push({i:-2,x,y,size:Math.min(430,202*k),s:{kind:work.id,art:work.id,name:BUILDINGS[work.id].name},work});
        }
      }
    }
    const visible=items.filter(({x,y,size:w})=>x>-w && x<width+w && y>-40 && y<height+w).sort((a,b)=>a.y-b.y);
    pendingArt=false;
    for(const {i,x,y,size:w,s} of visible) {
      if(i===focus) {
        c.lineWidth=2; c.strokeStyle='#ffe193'; c.beginPath(); c.ellipse(x,y-w*.11,w*.5,w*.21,0,0,Math.PI*2); c.stroke();
      }
      c.globalAlpha=i<0?.65:1;
      if(!drawDistrict(c,map,s,p,x,y,w,i<0?1:siteTier(G,p,s))) pendingArt=true;
      c.globalAlpha=1;
      hits.push({i,x,y,w});
    }
    lotHits=[];
    for(const id of available) {
      const [x,y]=screen(pts.preview(id));
      const active=id===lot;
      const u=x+(id==='infra'||id==='industry'?85*k:0),v=y-24*k;
      if(u<0||v<0||u>width||v>height) continue;
      lotHits.push({id,u,v});
      c.save(); c.translate(u,v);
      c.strokeStyle=active?'#fff3b0':'#a2edcc'; c.fillStyle='#063f37de'; c.lineWidth=2;
      c.beginPath(); c.moveTo(-23,0); c.lineTo(0,-16); c.lineTo(23,0); c.lineTo(0,16); c.closePath();
      c.fill(); c.stroke();
      c.font='bold 20px Arial'; c.textAlign='center'; c.fillStyle='#d4ffdf'; c.fillText('+',0,7);
      c.restore();
    }
    const labels=[];
    for(const h of [...hits].sort((a,b)=>(b.i===focus)-(a.i===focus)||b.w-a.w)) {
      const {i,x,y}=h, {s,work}=items[i<0?items.length-1:i];
      if(i>=0 && atWar(G,ui.P,s.owner)) {
        c.save(); c.strokeStyle='#ff825f'; c.lineWidth=2;
        c.beginPath(); c.arc(x,y-h.w*.34,16,0,Math.PI*2); c.stroke();
        c.restore();
      }
      const captured=i>=0 && s.owner!==S.prov.o[p];
      const suffix=s.contested?' · Battle':s.by!=null?' · '+Math.floor(s.progress*100)+'%':captured?' · '+W.codes[s.owner]:work?' · '+Math.floor(100*(1-work.left/work.tot))+'%':'';
      if(!suffix && h.w<50 && i!==focus && !(s.population>1e6)) continue;
      const text=s.name+suffix+(s.flank!=null?' · Flank +20%':'');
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
    // Keep both sides visible at a crowded intersection. Moving columns
    // keep individual routes. Stationary troops share one badge per nation.
    const offset=new Map(),stationary=new Map();
    for(const a of armies) if(!a.march) {
      const key=(a.site??0)+'/'+a.o;
      if(!stationary.has(key)) stationary.set(key,[]);
      stationary.get(key).push(a);
    }
    for(const a of armies) {
      const same=stationary.get((a.site??0)+'/'+a.o);
      if(!a.march && same[0]!==a) continue;
      const origin=a.site??0,route=a.march?routeFrom(pts,origin,a.march.to,a.march.progress):[pts[origin]||pts[0]];
      const positions=route.map(screen);
      let [x,y]=positions[0];
      if(a.march && a.o===ui.P) {
        c.save(); c.lineWidth=2; c.strokeStyle='#ffe9a8'; c.setLineDash([6,4]);
        c.beginPath(); for(const pt of positions) c.lineTo(...pt); c.stroke(); c.restore();
      } else {
        const n=offset.get(origin)||0; offset.set(origin,n+1);
        x+=(n%2===0?39:-39); y-=23+54*Math.floor(n/2);
      }
      const src=unitImgSrc(a.u[0].t);
      if(src && !vehicles.has(src)) { const image=new Image(); image.onload=schedule; image.src=src; vehicles.set(src,image); }
      const img=vehicles.get(src);
      if(img?.naturalWidth) c.drawImage(img,x-33,y-46,66,42);
      c.fillStyle=a.o===ui.P?'#163959':'#4b2419'; c.fillRect(x-32,y-12,64,17);
      c.fillStyle='white'; c.font='bold 11px Arial'; c.fillText(W.codes[a.o]+' '+badge(a.march?a.u:same.flatMap(b=>b.u)),x,y+1,62);
    }
    drawInset(pts,list);
    life.update(pts,list,visible,screen,width,height,k,path,[k,0,0,k,width/2-cx*k,midY-cy*k]);

  }
  function construct(show) {
    const panel=$('aside');
    panel.hidden=!show||S.prov.o[p]!==ui.P;
    if(panel.hidden) { lot=null; schedule(); return; }
    const markup=(S.prov.q[p].length?ui.queueHTML(p):'')+ui.constructionHTML(p,true);
    if(markup!==lastBuild) {
      jobs=S.prov.q[p].slice();
      $('aside div').innerHTML=lastBuild=markup;
    }
  }
  let previousFront=S.fronts[p];
  function refresh() {
    const owner=S.prov.o[p], mine=owner===ui.P, list=map.siteList(p);
    const f=S.fronts[p];
    if(f && f!==previousFront && (mine||S.prov.occBy[p]===ui.P||f.support?.includes(ui.P)))town.show();
    previousFront=f;
    $('[data-cmd=city]').hidden=!mine&&!f;
    $('[data-cmd=city]').textContent=f?'Battle':'City';
    $('.lc-follow').hidden=!f;
    $('.lc-follow input').checked=ui.followBattles;
    $('.lc-title small').textContent=nm(G,owner)+'  /  '+(f?f.status+' '+Math.floor(S.prov.occ[p]*100)+'%':'Province');
    $('.lc-data').textContent=fmtPop(S.prov.pop[p])+' residents   ·   '+(mine?'$'+fmtB(ui.me.money)+'   ·   '+Math.floor(ui.me.steel)+' steel':list.filter(s=>s.owner===ui.P).length+' sites held');
    if(f?.cityRules) $('.lc-data').textContent=captureSummary(f)+' · '+f.timer+'/'+holdHours(f)+' h';
    const btn=$('[data-cmd=build]');
    btn.textContent=mine?'Build'+(S.prov.q[p].length?' · '+S.prov.q[p].length:''):'Army orders';
    if(!$('aside').hidden) construct(true);
    available=mine?Object.keys(BUILDINGS).filter(k=>!getB(S,p,k) && !canBuild(G,ui.P,p,k) && !S.prov.q[p].some(j=>j.k==='b' && j.id===k)):[];
    const key=JSON.stringify([available,owner,list.map(s=>[s.name,s.tier,s.owner,s.contested,s.weight,s.art,atWar(G,ui.P,s.owner)])]);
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
        if(atWar(G,ui.P,s.owner)) {
          el.classList.add('disputed');
          el.lastChild.textContent='Attack · '+el.lastChild.textContent;
        }
        el.title=benefit(s);
        if(s.owner!==owner||s.contested) el.classList.add('disputed');
        return el;
      }));
      for(const k of available) {
        const el=document.createElement('button');
        el.dataset.lot=k;
        el.innerHTML='<img alt=""><span></span><small>+ Open lot</small>';
        el.firstChild.src=buildingImgSrc(k,1,q);
        el.children[1].textContent=BUILDINGS[k].name;
        deck.append(el);
      }
      deck.scrollLeft=left;
    }
    $('.lc-strip strong').textContent=f?.cityRules?captureSummary(f)+' · '+f.timer+'/'+holdHours(f)+' h':
      list.length+' objectives'+(available.length?' · '+available.length+' lots':'');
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
  if(onReturn) $('[data-cmd=back]').textContent='‹ Operations';
  root.onclick=e=>{
    const btn=e.target.closest('button'); if(!btn) return;
    const {site,cmd,act,i}=btn.dataset;
    if(btn.dataset.lot && available.includes(btn.dataset.lot)) {
      lot=btn.dataset.lot;
      [cx,cy]=points().preview(lot);
      k=Math.max(k,fit*1.4); schedule(); construct(true);
      const card=root.querySelector('aside [data-act=build][data-k="'+lot+'"]')?.closest('.bcard');
      card?.scrollIntoView({block:'center'});
      card?.animate([{outline:'3px solid #80f8cf'},{outline:'3px solid transparent'}],1800);
      return;
    }
    if(site!=null) return select(+site);
    if(act) {
      if(S.prov.o[p]!==ui.P || i!=null && jobs[i]!==S.prov.q[p][i]) { refresh(); return; }
      ui.onSide(e,{type:'prov',p}); refresh(); return;
    }
    switch(cmd) {
      case 'build': return S.prov.o[p]===ui.P?construct($('aside').hidden):select(focus>=0?focus:0);
      case 'city':return town.show();
      case 'done':return construct(false);
      case 'back':return close();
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
    const h=hits.find(h=>Math.abs(y-h.y-13)<13 && Math.abs(x-h.x)<h.half)
      || [...hits].reverse().find(h=>Math.abs(x-h.x)<h.w*.44 && y<h.y+3 && y>h.y-h.w*.67);
    if(!$('aside').hidden) return construct(false);
    const parcel=lotHits.find(({u,v})=>Math.abs(u-x)<21 && Math.abs(v-y)<18);
    if(parcel) return deck.querySelector('[data-lot="'+parcel.id+'"]')?.click();
    if(h) select(h.i);
    else construct(false);
  };
  function keys(e) {
    if(!document.getElementById('modal').classList.contains('hidden')) return;
    e.stopPropagation();
    if(e.key==='Escape' && town.escape())return;
    if(e.key==='Escape') return $('aside').hidden?close():construct(false);
    if(e.key==='+' || e.key==='=') zoom(1.35);
    if(e.key==='-') zoom(1/1.35);
    if(e.key.startsWith('Arrow')) {
      e.preventDefault();
      cx+=({ArrowRight:85,ArrowLeft:-85}[e.key]||0)/k; cy+=({ArrowDown:85,ArrowUp:-85}[e.key]||0)/k;
      schedule();
    }
  }
  function close() {
    town.stop();life.stop();
    window.removeEventListener('resize',resize);
    window.removeEventListener('keydown',keys,true);
    cancelAnimationFrame(frame); root.remove(); ui.localCity=null; onReturn?.();
  }
  window.addEventListener('resize',resize);
  window.addEventListener('keydown',keys,true);
  const town=mountBorough(root,ui,p,close);
  refresh(); resize();town.show();
  return {p,close,refresh,construct,get active(){return root.isConnected;}};
}
