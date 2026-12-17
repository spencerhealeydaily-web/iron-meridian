// Campaign display only. District coordinates belong to the interior camera.
export function wallBase(map,c,x,y,k,w,h) {
  const {S}=map.G;
  c.save();
  c.lineJoin='round';
  for(let p=0;p<map.paths.length;p++) {
    const {bb:[l,t,r,b],path}=map.paths[p];
    if(r*k+x<0||l*k+x>w||b*k+y<0||t*k+y>h) continue;
    c.fillStyle=S.prov.o[p]===S.player?'#0a403d':map.G.atWar(S.player,S.prov.o[p])?'#452a26':'#092831';
    c.fill(path,'evenodd');
  }
  for(const [path,color,width] of [[map.grat,'#14404a',.55],[map.bProv,'#225059',.65],[map.bNat,'#509b9d',1],[map.bCoast,'#61dedd',1.25]]) {
    c.strokeStyle=color;c.lineWidth=width/k;c.stroke(path);
  }
  c.restore();
}

export function tracks(map,c,groups) {
  const {S}=map.G, placed=[];
  c.save();
  c.font='bold 11px monospace'; c.textAlign='center'; c.textBaseline='middle';
  const contacts=[];
  for(const list of groups.values()) {
    const [x,y]=map.toScreen(...map.armyPos(list[0]));
    if(x<0||x>map.vw||y<0||y>map.vh) continue;
    const near=contacts.find(t=>Math.abs(x-t.x)<32 && Math.abs(y-t.y)<32);
    if(near) near.list.push(...list);
    else contacts.push({x,y,list:list.slice()});
  }
  for(const {x,y,list} of contacts) {
    list.sort((a,b)=>Number(map.isSel(b))-Number(map.isSel(a)) || Number(b.o===S.player)-Number(a.o===S.player));
    const a=list[0],own=a.o===S.player, hostile=list.some(u=>map.G.atWar(S.player,u.o));
    const ink=hostile?'#ffad53':own?'#72ffae':'#92dbff';
    const size=map.coarse?22:18;
    c.save(); c.translate(Math.round(x)+.5,Math.round(y)+.5);
    c.strokeStyle=ink;c.fillStyle='#04141e';c.lineWidth=1.5;
    c.fillRect(-size/2,-size/2,size,size);
    if(map.isSel(a)) {c.strokeStyle='#fff';c.strokeRect(-size/2-4,-size/2-4,size+8,size+8);c.strokeStyle=ink;}
    c.shadowColor=ink;c.shadowBlur=5;
    if(!own && !hostile)c.setLineDash([4,3]);
    c.strokeRect(-size/2,-size/2,size,size);
    if(hostile) {c.beginPath();c.moveTo(-size/2,-size/2+4);c.lineTo(size/2,-size/2+4);c.stroke();}
    c.fillStyle=ink;
    if(list.length>1)c.fillText(String(list.length),0,1,size-3);
    else c.fillRect(-2,-2,4,4);
    c.restore();
    const half=map.coarse?21:15;
    for(const unit of list) map.armyRects.push({x:x-half,y:y-half,w:half*2,h:half*2,cx:x,cy:y,a:unit,stack:list});
    placed.push([x-15,y-15,x+15,y+15]);
  }
  c.restore();
  return placed;
}

export function strategicLabels(map,c,placed=[]) {
  const {W,S}=map.G,k=map.cam.k;
  c.save(); c.textAlign='center'; c.textBaseline='middle'; c.letterSpacing='0px';
  if(!map._wrapI) map.objectives=[];
  if(k>=3) for(let p=0;p<W.P;p++) {
    const q=map.anchors[p], [x,y]=map.toScreen(q.x,q.y);
    if(x<0||y<0||x>map.vw||y>map.vh) continue;
    const selected=map.sel===p;
    c.strokeStyle=selected?'#fff':map.wall?'#79eee5':'#fce8a4';
    c.lineWidth=selected?2:1.3;
    c.fillStyle=S.fronts[p]?'#ae4625':'#102632';
    c.beginPath(); c.moveTo(x,y-6); c.lineTo(x+6,y); c.lineTo(x,y+6); c.lineTo(x-6,y); c.closePath();c.fill();c.stroke();
    if(selected){c.beginPath();c.arc(x,y,10,0,Math.PI*2);c.stroke();}
    map.objectives.push({x,y,p});
    placed.push([x-8,y-8,x+8,y+8]);
  }
  if(k>1) for(const [name,wx,wy,pop,cap,p] of W.towns||[]) {
    if(!cap && pop<(k>=10?100:k>=5?350:k>=3?1200:4000)) continue;
    const [x,y]=map.toScreen(wx,wy);
    if(y<0||y>map.vh||x<0||x>map.vw) continue;
    c.font=map.wall?'11px monospace':cap?'bold 13px Georgia':'12px Georgia';
    const label=map.wall?name.toUpperCase():name, half=c.measureText(label).width/2+5;
    const sx=Math.min(map.vw-half,Math.max(half,x));
    for(const dy of [14,-14,29,-29]) {
      const sy=y+dy,r=[sx-half,sy-8,sx+half,sy+8];
      if(r[1]<0||r[3]>map.vh||placed.some(a=>a[0]<r[2]&&a[2]>r[0]&&a[1]<r[3]&&a[3]>r[1])) continue;
      placed.push(r);c.fillStyle=map.wall?'#b1efe7':'#fff8de';
      c.strokeStyle=map.wall?'#03131c':'#25271fdb'; c.lineWidth=3;c.lineJoin='round';
      c.strokeText(label,sx,sy); c.fillText(label,sx,sy);
      c.beginPath();c.arc(x,y,1.7,0,Math.PI*2);c.fill();
      if(p!=null && p>=0 && p<W.P) map.objectives.push({x:sx,y:sy,p,half,dot:[x,y]});
      break;
    }
  }
  c.restore();
}

// Some archipelago and crescent centroids fall in water. Keep simulation
// distances unchanged and snap only the displayed destination to land.
export function strategicAnchors(map) {
  const c=document.createElement('canvas').getContext('2d');
  return map.paths.map(({path,bb:[l,t,r,b]},p)=>{
    const {x,y}=map.G.W.provinces[p];
    if(c.isPointInPath(path,x,y,'evenodd')) return {x,y};
    for(const n of [32,128,512]) {
      let best, distance=Infinity;
      for(let i=0;i<n;i++) for(let j=0;j<n;j++) {
        const u=l+(i+.5)*(r-l)/n,v=t+(j+.5)*(b-t)/n;
        const d=(u-x)**2+(v-y)**2;
        if(d<distance && c.isPointInPath(path,u,v,'evenodd')) {
          distance=d; best={x:u,y:v};
        }
      }
      if(best) return best;
    }
    return {x,y};
  });
}
