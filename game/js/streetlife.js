// Civil activity is cosmetic. Cache only visible roads and paint on an
// independent layer so a moving truck doesn't redraw terrain or run the sim.
export function streetLife(root) {
  const layer=document.createElement('canvas');
  layer.className='lc-traffic';
  layer.setAttribute('aria-hidden','true');
  root.querySelector('.lc-field').after(layer);
  const c=layer.getContext('2d'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let roads=[], plumes=[], timer, width,height;
  function update(pts,sites,items,screen,w,h,k,border,transform) {
    clearTimeout(timer);
    width=w; height=h;
    layer.width=w;layer.height=h;
    if(reduce.matches) return;
    c.setTransform(...transform);
    c.clip(border,'evenodd');
    c.resetTransform();
    roads=[];
    for(const {i,j,m} of pts.network.roads) {
      if(sites[i].owner!==sites[j].owner || sites[i].contested || sites[j].contested) continue;
      const a=screen(pts[i]),b=screen(pts[j]),bend=screen(m);
      if(Math.min(a[0],b[0],bend[0])>w || Math.max(a[0],b[0],bend[0])<0 ||
         Math.min(a[1],b[1],bend[1])>h || Math.max(a[1],b[1],bend[1])<0) continue;
      const d=Math.hypot(bend[0]-a[0],bend[1]-a[1]);
      const len=d+Math.hypot(b[0]-bend[0],b[1]-bend[1]);
      if(len<125) continue;
      roads.push({a,b,bend,d,len,seed:i*71+j*37,size:Math.min(1.5,.54+k*.009)});
    }
    plumes=items.filter(({s,size})=>size>64 && (s.contested || ['industry','steelmill','munitions'].includes(s.art)));
    if(roads.length || plumes.length) animate();
  }
  function animate(){
    if(!root.isConnected) return;
    timer=setTimeout(animate,65);
    if(document.hidden || !document.getElementById('modal').classList.contains('hidden')) return;
    c.clearRect(0,0,width,height);
    const t=performance.now()*.001;
    for(const {a,b,bend,d,len,seed,size} of roads) {
      const along=(t*(14+seed%15)+seed)%len;
      const u=along<d?a:bend,v=along<d?bend:b;
      const progress=along<d?along/d:(along-d)/(len-d);
      const dx=v[0]-u[0],dy=v[1]-u[1];
      const x=u[0]+dx*progress, y=u[1]+dy*progress;
      if(x<0||y<0||x>width||y>height||along<30||len-along<30) continue;
      c.save(); c.translate(x,y); c.rotate(Math.atan2(dy,dx)); c.scale(size,size);
      c.fillStyle='#32251f';c.fillRect(-5,-2,10,5);
      c.fillStyle=seed%2?'#d8c499':'#ab6040'; c.fillRect(-5,-2,6,3);
      c.fillStyle='#ffefbc'; c.fillRect(2,-2,2,3);
      c.restore();
    }
    for(const {x,y,size,s,i} of plumes) {
      for(let j=0;j<6;j++){
        const f=(t*.23+j/6+i*.19)%1, r=size*(.018+.045*f);
        const tx=x+size*(.04+.13*f*f),ty=y-size*(.39+f*.43);
        const g=c.createRadialGradient(tx,ty,0,tx,ty,r);
        g.addColorStop(0,s.contested?'#151719bc':'#e2ddd48c'); g.addColorStop(1,'#9a9a9700');
        c.globalAlpha=1-f; c.fillStyle=g; c.fillRect(tx-r,ty-r,r*2,r*2);
      }
    }
    c.globalAlpha=1;
  }
  return {update,stop(){clearTimeout(timer);layer.remove();}};
}
