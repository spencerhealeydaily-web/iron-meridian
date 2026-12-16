// Build four continuous terrain textures once. Each edge patch wraps onto
// its opposite edge, so panning across a tile never exposes a hard seam.
function quilt(image,index) {
  const surface=document.createElement('canvas'), piece=document.createElement('canvas');
  const n=1280, step=n/4, size=596;
  surface.width=surface.height=n;
  piece.width=piece.height=size;
  const g=surface.getContext('2d'), c=piece.getContext('2d');
  const w=image.naturalWidth/2,h=image.naturalHeight/2;
  const x=(index%2)*w+6,y=(index>>1)*h+6;
  const fade=c.createRadialGradient(298,298,148,298,298,295);
  fade.addColorStop(0,'#fff'); fade.addColorStop(1,'transparent');
  g.drawImage(image,x,y,w-12,h-12,0,0,n,n);
  let seed=137;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let j=0;j<4;j++) for(let i=0;i<4;i++) {
    const dx=(i+.35*random())*step-size/2,dy=(j+.35*random())*step-size/2;
    const zoom=.73+.26*random();
    c.globalCompositeOperation='source-over';
    c.drawImage(image,x+(w-12)*(1-zoom)*random(),y+(h-12)*(1-zoom)*random(),(w-12)*zoom,(h-12)*zoom,0,0,size,size);
    c.globalCompositeOperation='destination-in';
    c.fillStyle=fade; c.fillRect(0,0,size,size);
    for(let u=-n;u<=n;u+=n) for(let v=-n;v<=n;v+=n) {
      if(dx+u+size>0 && dy+v+size>0 && dx+u<n && dy+v<n) g.drawImage(piece,dx+u,dy+v);
    }
  }
  return surface;
}

export function paintAtlas(ctx,map,k,visible) {
  if(k<3) return;
  if(!map._atlas) {
    map._atlas=[];
    const image=new Image();
    image.onload=()=>{
      map._atlas=[0,1,2,3].map(i=>quilt(image,i));
      map.invalidate();
    };
    image.src='assets/atlas.webp';
  }
  if(!map._atlas.length) return;
  // Switch frequencies only through crossfades. World positions, not
  // viewport coordinates, anchor the texture under roads and buildings.
  const blend=Math.max(0,Math.min(1,(k-17)/17));
  const depth=Math.max(0,Math.min(1,(k-66)/44));
  ctx.save();
  for(const [size,alpha] of [[81,1-blend*.74],[25,blend*(1-depth*.74)],[9,depth]]) {
    if(alpha<=0) continue;
    const patterns=map._atlas.map(tile=>{
      const pat=ctx.createPattern(tile,'repeat');
      pat.setTransform(new DOMMatrix().scale(size/tile.width));
      return pat;
    });
    for(const p of visible) {
      const q=map.G.W.provinces[p], t=q.t, lc=t?.lc;
      if(!lc || lc[6]>55) continue;
      const type=lc[4]>38 ? 2 : t.sl>12 || lc[7]>38 || Math.abs(q.lat)>59 ? 1 : lc[0]>20 || (Math.abs(q.lat)<23 && t.cz===0) ? 3 : 0;
      ctx.globalAlpha=alpha*Math.min(.87,(k-3)*.135)*(lc[5]>45?.44:1);
      ctx.fillStyle=patterns[type];
      ctx.fill(map.paths[p].path,'evenodd');
    }
  }
  ctx.restore();
}

// Camera shortcuts never issue orders or mutate campaign state.
export function mountAtlas(map,ui) {
  const nav=document.querySelector('#atlasNav');
  nav.hidden=false;
  nav.onclick=e=>{
    const button=e.target.closest('button');
    if(!button) return;
    if(button.dataset.room!=null) { ui.openTab('brief'); return; }
    const {W,S}=map.G;
    const land=p=>p!=null && p>=0 && p<W.P;
    const center=map.pick(map.vw/2,map.vh/2);
    const p=[map.sel,center.army?.loc,center.prov,S.nations[S.player].cap].find(land);
    if(p==null) return;
    const level=+button.dataset.level;
    map.fling=null;
    if(level===0) {
      map.cam.k=map.minK();
      map.focus(p,1.3);
    } else if(level===1) map.focusDistrict(p);
    else {
      // Keep the next city legible even when the capital shares a province
      // with several other settlements.
      const sites=map.siteList(p);
      let i=sites.findIndex(s=>s.art==='capital');
      if(i<0) i=sites.reduce((best,s,j)=>(s.population||0)>(sites[best].population||0)?j:best,0);
      map.cam.k=42;
      map.focusDistrict(p,i);
      ui.toast(sites[i]?.settlement ? sites[i].name+' · '+W.provinces[p].n : W.provinces[p].n);
    }
    updateAtlas(map);
  };
  updateAtlas(map);
}

export function updateAtlas(map) {
  const k=map.cam.k, level=k<4?0:k<22?1:2;
  const nav=document.querySelector('#atlasNav');
  if(nav.dataset.current===String(level)) return;
  nav.dataset.current=level;
  for(const b of nav.querySelectorAll('[data-level]')) b.setAttribute('aria-pressed',String(+b.dataset.level===level));
}
