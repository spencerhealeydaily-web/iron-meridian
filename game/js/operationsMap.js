import {batteries,shields,guards} from './posture.js';
import {getB} from './state.js';
import {runway,supportBase} from './airbridge.js';
import {platforms} from './strategic.js';
import {operates} from './territory.js';
import {earthToLL,llToEarth} from './globe.js';

export function installations(G){
  const {S,W}=G,o=S.player,rows=[];
  for(let p=0;p<W.P;p++){
    const own=S.prov.o[p]===o;
    const air=getB(S,p,'airbase')&&runway(G,o,p);
    const fort=getB(S,p,'fort')&&supportBase(G,o,p);
    const {fixed,mobile}=own?platforms(G,p):{};
    const depot=own&&getB(S,p,'munitions')&&operates(S,p,'munitions');
    if(air||fixed||mobile||depot||fort)rows.push({p,own,air,fixed,mobile,depot,fort});
  }
  return rows.sort((a,b)=>Number(!!b.fixed)-Number(!!a.fixed)||Number(b.own)-Number(a.own));
}

const point=(map,p)=>map.anchors[p]||map.G.W.provinces[p];
const screen=(map,p)=>{const q=point(map,p);return map.toScreen(q.x,q.y);};
function pin(map,c,b){
  const [x,y]=screen(map,b.p);
  if(x<0||x>map.vw||y<0||y>map.vh)return;
  const kinds=[b.shield&&(b.shield.active?'SHIELD '+b.shield.left:'OFFLINE'),b.field&&(b.field.strength!=null?'AIR DEF':b.field.naval?'VLS':'BATTERY')+(b.field.reason?' • HOLD':''),b.fixed&&'SILO',b.mobile?'MOBILE':b.depot?'DEPOT':null,b.air&&(b.own?'BASE':'HOST'),b.fort&&!b.air&&'FORT'].filter(Boolean);
  const full=map.cam.k>=2.3||map.sel===b.p||map.mode==='airdef';
  const title=kinds.join(' · '),w=full?Math.ceil(c.measureText(title).width)+26:21;
  const cx=Math.max(w/2,Math.min(map.vw-w/2,x));
  let cy=y-(b.field?54:31);
  if(map.wall&&map.cam.k>=3.5){
    cy=[cy,y+37,y-76,y+63].find(v=>v>12&&v<map.vh-14&&
      !map.armyRects.some(r=>r.x<cx+w/2&&r.x+r.w>cx-w/2&&r.y<v+11&&r.y+r.h>v-11)&&
      !map.objectives.some(q=>Math.abs(q.x-cx)<w/2+(q.half||9)&&Math.abs(q.y-v)<20));
    if(cy==null)return;
  }
  if(map.basePins.some(r=>Math.abs(cx-r.x)<(w+r.w)/2+3&&Math.abs(cy-r.y)<20))return;
  map.basePins.push({p:b.p,army:b.field?.a,x:cx,y:cy,w});
  c.save();c.translate(cx,cy);
  c.strokeStyle=b.fixed||b.depot?'#ffd08b':b.own?'#80edff':'#99d8a6';c.lineWidth=1;
  c.beginPath();c.moveTo(0,cy>y?-8:8);c.lineTo(x-cx,map.wall?(y-cy)*.62:24);c.stroke();
  c.fillStyle='#081a24f2';c.beginPath();c.roundRect(-w/2,-9,w,18,4);c.fill();c.stroke();
  c.translate(-w/2+10,0);c.fillStyle=c.strokeStyle;
  const path=b.shield?'M0 -7L6 -5V0Q6 4 0 7Q-6 4 -6 0V-5Z':b.field?'M-7 2h13v4h-13zM-6 0l10-7h3l-1 3-8 5Z':b.fixed?'M-6 6v-7h3v-3l3-3 3 3v3h3v7h-3v-5h-6v5Z':
    b.depot?'M-7 2h13v4h-13zM-6 0l10-7h3l-1 3-8 5Z':
    !b.air?'M-6 -6h3v3h2v-3h2v3h2v-3h3v12h-4v-4h-4v4h-4Z':
    'M0 -7L2 -5V-2L7 2V4L2 2V5L4 7H-4L-2 5V2L-7 4V2L-2 -2V-5Z';
  c.fill(new Path2D(path));
  if(full)c.fillText(title,11,0);
  c.restore();
}

// Short great-circle arcs. Break the line at the date line or globe limb.
function track(map,c,f,progress,plane){
  const vector=p=>{
    const q=point(map,p),[l,b]=earthToLL(q.x,q.y).map(v=>v*Math.PI/180);
    return [Math.cos(b)*Math.cos(l),Math.cos(b)*Math.sin(l),Math.sin(b)];
  };
  const a=vector(f.from),b=vector(f.to);
  const angle=Math.acos(Math.max(-1,Math.min(1,a.reduce((s,v,i)=>s+v*b[i],0))));
  function at(t){
    const [x,y,z]=a.map((v,i)=>v*Math.sin((1-t)*angle)+b[i]*Math.sin(t*angle));
    return angle<1e-6?screen(map,f.to):map.toScreen(...llToEarth(Math.atan2(y,x)*180/Math.PI,Math.atan2(z,Math.hypot(x,y))*180/Math.PI));
  }
  c.save();c.strokeStyle=plane?'#85efff':'#ff9953';c.lineWidth=2;c.setLineDash([5,4]);
  c.beginPath();let prev;
  for(let i=0;i<=72;i++){
    const [x,y]=at(i/72);
    if(x<-50000){prev=null;continue;}
    if(prev==null||Math.abs(x-prev)>map.G.W.w*map.cam.k/2)c.moveTo(x,y);else c.lineTo(x,y);
    prev=x;
  }
  c.stroke();c.setLineDash([]);
  const [x,y]=at(progress),[u,v]=at(progress+.001);
  if(x>-50000){
    if(f.t1!=null){
      const label=(plane?'✈ #'+f.army.id:f.n+' × '+f.k)+' · '+(f.holding?'HOLD':Math.max(0,f.t1-map.G.S.t)+'h');
      const w=Math.ceil(c.measureText(label).width)+10;
      c.fillStyle='#06151fee';c.fillRect(x-w/2,y-30,w,16);
      c.fillStyle=c.strokeStyle;c.fillText(label,x-w/2+5,y-22);
    }
    c.translate(x,y);c.rotate(Math.atan2(v-y,u-x));c.fillStyle=c.strokeStyle;c.strokeStyle='#14232d';
    const glyph=new Path2D(plane?'M11 0L5 2H2L-4 10H-6L-4 2H-8L-11 5V-5L-8 -2H-4L-6 -10H-4L2 -2H5Z':'M10 0L5 3H-5L-9 5V-5L-5 -3H5Z');
    c.stroke(glyph);c.fill(glyph);
  }
  c.restore();
}
export function drawOperations(map,c,now){
  const {S}=map.G;
  map.basePins=[];
  c.save();c.font='bold 10px monospace';c.textBaseline='middle';c.textAlign='left';
  if(!map.bases||now-map.bases.at>900||map.bases.t!==S.t){
    const rows=installations(map.G);
    const byPlace=new Map(rows.map(b=>[b.p,b]));
    for(const shield of shields(map.G,S.player)){
      let b=byPlace.get(shield.p);
      if(!b){b={p:shield.p};rows.push(b);}
      b.shield=shield;
    }
    map.bases={at:now,t:S.t,rows:rows.sort((a,b)=>Number(!!b.shield)-Number(!!a.shield)),
      field:batteries(map.G,S.player).concat(guards(map.G,S.player)).filter(b=>!b.reason.startsWith('Research')&&!b.a.path.length)};
  }
  if((!map.wall||map.wallLayers?.bases!==false)&&map.mode==='airdef'){
    for(const field of map.bases.field)if(S.armies.includes(field.a)&&field.p===field.a.loc)
      pin(map,c,{p:field.p,field,own:true});
  }
  if(!map.wall||map.wallLayers?.bases!==false)for(const b of map.bases.rows)if(map.sel===b.p||map.mode==='airdef'||(b.air&&map.cam.k>=2.5))pin(map,c,b);
  for(const f of [...(S.airlifts||[]),...(S.cmsl||[])]){
    if(f.done||(f.army?.o??f.a)!==S.player)continue;
    const start=f.t0??f.t1-1;
    track(map,c,f,Math.min(.99,Math.max(.01,(S.t+map.frac-start)/Math.max(1,f.t1-start))),!!f.army);
  }
  for(const f of S.fx)if(f.type==='launch'&&(!f.conv||f.instant&&f.own)&&f.at<=now&&now-f.at<2600)track(map,c,f,(now-f.at)/2600,false);
  const seen=new Set();
  for(const r of (S.strikes||[]).slice(0,6)){
    if(seen.has(r.to)||S.t-r.t>24)continue;
    seen.add(r.to);
    const [x,y]=screen(map,r.to);
    if(x<0||x>map.vw||y<0||y>map.vh)continue;
    const label=r.hits?r.hits+'/'+r.count+' HIT':'INTERCEPTED';
    const w=c.measureText(label).width+12;
    c.fillStyle='#0b161f';c.fillRect(x-w/2,y+15,w,19);
    c.fillStyle=r.hits?'#ffad82':'#8bf2ce';c.fillText(label,x-w/2+6,y+25);
    c.strokeStyle=c.fillStyle;c.beginPath();c.arc(x,y,12,0,Math.PI*2);c.stroke();
  }
  c.restore();
}
