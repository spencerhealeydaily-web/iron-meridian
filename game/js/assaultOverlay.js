// The overlay uses only our own authorized operations, assigned formations,
// and observed fronts. The simulation remains the authority for movement.
import {inSight} from './spy.js';
import {supplyMapCached} from './supply.js';
export function operationOverlay(G,detail=true){
  const {S,W}=G,rows=[];
  const own=S.armies.filter(a=>a.o===S.player);
  const sm=detail&&(S.assaults||[]).some(r=>r.ended==null&&r.owner===S.player)?supplyMapCached(G,S.player):null;
  for(const r of S.assaults||[]){
    if(r.ended!=null||r.owner!==S.player)continue;
    const group=own.filter(a=>r.ids.includes(a.id));
    const f=S.fronts[r.dest],observed=group.some(a=>a.loc===r.dest)||inSight(G,S.player,r.dest);
    const row={id:r.id,dest:r.dest,phase:r.phase,contested:!!(f&&observed&&f.sites.some(s=>s.contested)),
      routes:[],supply:[],strength:group.reduce((n,a)=>n+a.u.length,0)};
    if(detail){
      for(const a of group){
        if(a.path.length)row.routes.push({id:a.id,reinforcement:!!r.reinforcements?.includes(a.id),points:[a.loc,...a.path]});
        // Report connected paths only when friendly control and the supply
        // resolver agree. A missing chain is not an enemy-position report.
        if(!sm?.from||a.loc>=W.NN||(a.sup??1)<.5)continue;
        const points=[a.loc],visited=new Set(points);let p=a.loc;
        while(sm.from[p]>=0&&points.length<30){
          const next=sm.from[p];
          if(visited.has(next)||next<W.P&&S.prov.o[next]!==S.player&&!G.allied(S.player,S.prov.o[next]))break;
          points.push(next);visited.add(next);p=next;
        }
        if(points.length>1&&sm.cost[p]===0)row.supply.push(points);
      }
    }
    rows.push(row);
  }
  return rows;
}
export function drawAssaultOverlay(map,c){
  // Map wraps repeat; accumulate hit boxes in each projected copy only.
  if(!map._wrapI)map.assaultPins=[];
  const detail=map.cam.k>=2.2;
  const {G}=map;
  if(!(G.S.assaults||[]).some(r=>r.ended==null&&r.owner===G.S.player))return;
  // Rendering must not touch game state. Cache per hour/authority changes; the
  // route and asset lists are small and can change while the clock is paused.
  const key=JSON.stringify([G.S.t,(G.S.assaults||[]).map(r=>[r.id,r.ended,r.phase,r.ids,r.reinforcements]),G.S.armies.filter(a=>a.o===G.S.player).map(a=>[a.id,a.loc,a.path,a.sup]),detail]);
  if(map._assaultOverlay?.G!==G||map._assaultOverlay.key!==key)map._assaultOverlay={G,key,rows:operationOverlay(G,detail)};
  const rows=map._assaultOverlay.rows;
  const at=p=>{const q=map.anchors[p]||G.W.provinces[p];return map.toScreen(q.x,q.y);};
  const visible=([x,y],margin=20)=>x>=-margin&&x<=map.vw+margin&&y>=-margin&&y<=map.vh+margin;
  c.save();c.setTransform(map.dpr,0,0,map.dpr,0,0);c.font='bold 10px monospace';c.textAlign='center';c.textBaseline='middle';
  for(const r of rows){
    const [x,y]=at(r.dest); if(!visible([x,y],150))continue;
    if(detail){
      for(const pts of r.supply){
        c.beginPath();c.setLineDash([2,5]);c.strokeStyle='#66dfac';c.lineWidth=2;let old=null;
        for(const p of pts){const v=at(p);if(v[0]<-50000){old=null;continue;}if(!old||Math.abs(v[0]-old[0])>map.vw*1.5)c.moveTo(...v);else c.lineTo(...v);old=v;}
        c.stroke();
      }
      for(const route of r.routes){
        c.beginPath();c.strokeStyle=route.reinforcement?'#83f9ff':'#ffd17b';c.lineWidth=2.8;c.setLineDash(route.reinforcement?[3,4]:[9,5]);let old=null;
        const army=G.S.armies.find(a=>a.id===route.id);
        const line=army && map.remainingRoute ? [map.armyPos(army),...map.remainingRoute(army,army.path)].map(p=>map.toScreen(...p)):route.points.map(at);
        for(const v of line){if(v[0]<-50000){old=null;continue;}if(!old||Math.abs(v[0]-old[0])>map.vw*1.5)c.moveTo(...v);else c.lineTo(...v);old=v;}
        c.stroke();c.setLineDash([]);
        const a=line.at(-2),b=line.at(-1);
        if(visible(b)&&a[0]>-50000&&Math.abs(a[0]-b[0])<map.vw*1.5){
          const ang=Math.atan2(b[1]-a[1],b[0]-a[0]);
          const px=b[0]-Math.cos(ang)*18,py=b[1]-Math.sin(ang)*18;
          c.fillStyle=c.strokeStyle;c.beginPath();c.moveTo(px+Math.cos(ang)*7,py+Math.sin(ang)*7);
          c.lineTo(px+Math.cos(ang+2.4)*8,py+Math.sin(ang+2.4)*8);c.lineTo(px+Math.cos(ang-2.4)*8,py+Math.sin(ang-2.4)*8);c.closePath();c.fill();
          map.assaultPins.push({id:r.id,p:r.dest,x:px,y:py,w:20,h:20});
        }
      }
    }
    c.setLineDash([]);const label=detail?'OP '+r.id+' · '+r.phase.toUpperCase():'OP '+r.id;
    const w=c.measureText(label).width+14,cy=y+27;
    if(r.contested){c.strokeStyle='#ff765e';c.lineWidth=2;c.beginPath();c.arc(x,y,18,0,Math.PI*2);c.stroke();}
    if(visible([x,cy])){
      c.fillStyle='#081b25ed';c.strokeStyle=r.contested?'#ff765e':'#ffcf79';c.lineWidth=1.2;c.fillRect(x-w/2,cy-9,w,18);c.strokeRect(x-w/2,cy-9,w,18);
      c.fillStyle=c.strokeStyle;c.fillText(label,x,cy);map.assaultPins.push({id:r.id,p:r.dest,x,y:cy,w,h:18});
    }
  }
  c.restore();
}
