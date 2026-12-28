// The Situation Room shares campaign coordinates and visibility with the map.
import {armyDomain} from './sim.js';
const overlaps=(placed,r)=>placed.some(a=>a[0]<r[2]&&a[2]>r[0]&&a[1]<r[3]&&a[3]>r[1]);

import {drawRoads,drawWater} from './districts.js';
import {stackType} from './symbols.js';
import {UNITS} from './data.js';
import {embPath} from './emblems.js';

export function wallBase(map,c,x,y,k,w,h){
  const {S,W}=map.G,terrain=map.wallLayers?.terrain!==false;
  c.save();
  const line=(path,color,width)=>{
    c.strokeStyle=color;c.lineWidth=width/k;c.stroke(path);
  };
  if(terrain&&!map.tableland){
    const im=map.tableland=new Image();
    im.onload=()=>map.invalidate();
    im.src='assets/tableland.webp';
  }
  c.fillStyle='#145461';c.fillRect(0,0,W.w,W.h);
  if(terrain&&map.earth){
    c.globalAlpha=.55;c.drawImage(map.earth,0,0,W.w,W.h);c.globalAlpha=1;
  }
  line(map.bCoast,'#59bbad44',14);
  line(map.bCoast,'#95d1b77a',5);
  const visible=[],land=new Path2D();
  for(let p=0;p<map.paths.length;p++){
    const {bb:[l,t,r,b],path}=map.paths[p];
    if(r*k+x<0||l*k+x>w||b*k+y<0||t*k+y>h)continue;
    visible.push(p);land.addPath(path);
    const owner=S.prov.o[p];
    c.fillStyle=owner===S.player?'#3c6952':map.G.atWar(S.player,owner)?'#915238':
      map.G.allied(S.player,owner)?'#547677':'#676958';
    c.fill(path,'evenodd');line(path,c.fillStyle,.8);
  }
  if(terrain){
    c.save();c.clip(land,'evenodd');
    if(map.earth){c.globalAlpha=.82;c.drawImage(map.earth,0,0,W.w,W.h);}
    if(map.tableland.naturalWidth&&k>1.6){
      // Anchor detail to geography. Fade between scales and retain the
      // satellite base in deserts, mountains and high latitudes.
      const zoom=Math.log2(k),level=Math.floor(zoom),blend=zoom-level;
      for(const [power,weight] of [[level,1-blend],[level+1,blend]]){
        if(weight<.01)continue;
        const pat=c.createPattern(map.tableland,'repeat'),scale=2**-power;
        pat.setTransform(new DOMMatrix().scale(scale,scale*.74));
        c.fillStyle=pat;
        for(const p of visible){
          const q=W.provinces[p],t=q.t,lc=t?.lc;
          const strength=Math.abs(q.lat)>59||lc?.[6]>55 ? .04 :
            lc?.[4]>38||lc?.[7]>38||t?.sl>12 ? .24 : .79;
          c.globalCompositeOperation=strength<.5?'luminosity':'source-over';
          c.globalAlpha=Math.min(strength<.5 ? .58 : strength,(k-1.6)*.28)*weight;
          c.fill(map.paths[p].path,'evenodd');
        }
      }
    }
    if(map.relief){
      c.globalCompositeOperation='overlay';
      c.globalAlpha=.65;c.drawImage(map.relief,0,0,W.w,W.h);
    }
    c.restore();
    const water=drawWater(c,map,k,[-x/k,-y/k,(w-x)/k,(h-y)/k]);
    if(k>5)for(const p of visible)drawRoads(c,map,p,k,water);
  }
  if(k>=1.4)line(map.bProv,'#ffedb04a',.85);
  line(map.bNat,'#ffe5a9aa',1.2);
  line(map.bCoast,'#ffefbdcc',1.2);
  c.restore();
}

// A selection halo only. The campaign still resolves moves over real links.
function halo(c,x,y){
  c.save();c.translate(x,y);c.scale(1.34,.99);
  const fade=c.createRadialGradient(0,0,30,0,0,160);
  fade.addColorStop(0,'#fff1a7b8');fade.addColorStop(1,'#ffeb9d00');
  c.strokeStyle=fade;c.lineWidth=1;c.beginPath();
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
    const u=39*i,v=Math.sqrt(3)*26*(j+(i%2)/2);
    for(let n=0;n<4;n++){
      const a=Math.PI*n/3;
      c[n?'lineTo':'moveTo'](u+26*Math.cos(a),v+26*Math.sin(a));
    }
  }
  c.stroke();c.restore();
}
function banner(c,x,y,text,ink,type){
  c.save();c.textAlign='center';c.textBaseline='middle';c.font='bold 12px system-ui';
  const half=Math.ceil(c.measureText(text).width/2)+(type?21:10);
  c.beginPath();c.roundRect(x-half,y-11,half*2,22,3);
  c.fillStyle='#061e12f5';c.fill();c.lineWidth=1.2;c.strokeStyle=ink;c.stroke();
  c.fillStyle=ink;c.fillText(text,x+(type?10:0),y);
  if(type){c.translate(x-half+5,y-9);c.scale(18/512,18/512);c.fill(embPath(type));}
  c.restore();return half;
}

// Never consult the full army list here. The campaign renderer supplies
// only the contacts visible through the player's current intelligence.
export function tracks(map,c,groups){
  const {S}=map.G,placed=[],contacts=[];
  const compact=map.cam.k<1.6;
  for(const list of groups.values()){
    const [x,y]=map.toScreen(...map.armyPos(list[0]));
    if(x<0||x>map.vw||y<0||y>map.vh)continue;
    const near=contacts.find(t=>Math.abs(x-t.x)<(compact?25:38)&&Math.abs(y-t.y)<(compact?22:32));
    if(near){
      near.list.push(...list);
      if(list.some(a=>map.isSel(a)))Object.assign(near,{x,y});
    }else contacts.push({x,y,list:list.slice()});
  }
  for(const {x,y,list} of contacts){
    list.sort((a,b)=>Number(map.isSel(b))-Number(map.isSel(a))||Number(b.o===S.player)-Number(a.o===S.player));
    const a=list[0],own=list.some(u=>u.o===S.player);
    const hostile=list.some(u=>map.G.atWar(S.player,u.o)),mixed=own&&hostile;
    const ink=mixed?'#f6c275':hostile?'#ff907b':own?'#87e2c9':'#a6c8ea';
    const r=compact?8:11,selected=list.some(u=>map.isSel(u));
    if(map.cam.k>=3.5){
      const type=stackType(a.u),img=map.figImg(type);
      const color=mixed?'#ffc56e':hostile?'#ff9545':own?'#fff3cd':'#bcdbeb';
      const size=selected?56:own||hostile?43:32;
      if(selected)halo(c,x,y);
      c.save();c.translate(x,y);
      c.beginPath();c.ellipse(0,9,size*.5,6,0,0,Math.PI*2);
      c.fillStyle='#12160aa8';c.fill();c.lineWidth=selected?2.6:1;c.strokeStyle=selected?'#ffc550':color;c.stroke();
      if(img.naturalWidth){
        const scale=Math.min(size/img.naturalWidth,size*.78/img.naturalHeight);
        const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
        c.shadowColor='#110c04';c.shadowBlur=4;c.shadowOffsetY=3;
        if(armyDomain(a)==='land'&&map.cam.k>=5){
          for(const side of [-1,1]){
            const extra=map.figImg(a.u[side<0?0:a.u.length-1].t);
            if(!extra.naturalWidth)continue;
            const q=.66*Math.min(size/extra.naturalWidth,size*.78/extra.naturalHeight);
            c.drawImage(extra,side*size*.54-extra.naturalWidth*q/2,4-extra.naturalHeight*q,extra.naturalWidth*q,extra.naturalHeight*q);
          }
        }
        c.drawImage(img,-iw/2,10-ih,iw,ih);
      }else{c.fillStyle=color;c.fillRect(-7,-5,14,10);}
      c.restore();
      const r=size/2,rx=armyDomain(a)==='land'&&map.cam.k>=5?size*.86:r;
      const rect=[x-rx,y-r-5,x+rx,y+16];
      placed.push(rect);
      for(const unit of list)map.armyRects.push({x:x-rx,y:y-r-5,w:rx*2,h:r+21,cx:x,cy:y,a:unit,stack:list});
      if(selected||own||hostile||map.cam.k>=9){
        const title=(mixed?'CONTESTED':hostile?'ENEMY FORCE':own?'#'+a.id+' '+UNITS[type].name.toUpperCase():map.G.W.codes[a.o])+(list.length>1?' ×'+list.length:'');
        const by=y-r-17;
        if(selected||!overlaps(placed,[x-61,by-10,x+61,by+10])){
          const half=banner(c,x,by,title,selected?'#ffda82':color,type);
          placed.push([x-half,by-11,x+half,by+11]);
          map.armyRects.push({x:x-half,y:by-11,w:half*2,h:22,cx:x,cy:y,a,stack:list});
        }
      }
      continue;
    }
    c.save();c.translate(Math.round(x)+.5,Math.round(y)+.5);
    c.fillStyle='#0e1c26';c.fillRect(-r,-r,2*r,2*r);
    c.strokeStyle=ink;c.lineWidth=1.5;c.lineJoin='round';
    if(!own&&!hostile)c.setLineDash([4,2]);
    c.strokeRect(-r,-r,2*r,2*r);c.setLineDash([]);
    if(selected){
      c.strokeStyle='#fff';c.lineWidth=2;
      for(const i of [-1,1])for(const j of [-1,1]){
        c.beginPath();c.moveTo(i*(r-2),j*(r+4));c.lineTo(i*(r+4),j*(r+4));c.lineTo(i*(r+4),j*(r-2));c.stroke();
      }
      c.strokeStyle=ink;
    }
    c.fillStyle=ink;
    if(hostile)c.fillRect(-r,-r,2*r,3);
    if(mixed){c.fillStyle='#87e2c9';c.fillRect(-r,r-3,r*2,3);}
    c.beginPath();
    const d=armyDomain(a),s=r-5;
    if(mixed){c.moveTo(-s,s);c.lineTo(s,-s);}
    else if(d==='air'){c.moveTo(-s,s/2);c.lineTo(0,-s/2);c.lineTo(s,s/2);}
    else if(d==='naval'){c.arc(0,-2,s,0,Math.PI);c.moveTo(0,-4);c.lineTo(0,s-2);}
    else{c.moveTo(-s,-s);c.lineTo(s,s);c.moveTo(-s,s);c.lineTo(s,-s);}
    c.stroke();
    if(list.length>1){
      c.font='600 10px monospace';c.textAlign='center';c.textBaseline='middle';
      c.fillStyle=ink;c.fillRect(r-6,r-8,15,12);c.fillStyle='#071b23';
      c.fillText(String(list.length),r+1,r-1,14);
    }
    c.restore();
    const half=r+4,width=half*2+(list.length>1?5:0);
    for(const unit of list)map.armyRects.push({x:x-half,y:y-half,w:width,h:half*2,cx:x,cy:y,a:unit,stack:list});
    placed.push([x-half-2,y-half-2,x-half+width+2,y+half+2]);
  }
  return placed;
}

export function strategicLabels(map,c,placed=[]) {
  const {W,S}=map.G,k=map.cam.k;
  c.save(); c.textAlign='center'; c.textBaseline='middle'; c.letterSpacing='0px';
  if(!map._wrapI) map.objectives=[];
  if(map.wall){
    placed.push([0,map.vh-72,408,map.vh],[map.vw/2-245,map.vh-72,map.vw/2+245,map.vh],[map.vw-230,map.vh-72,map.vw,map.vh]);
  }
  if(map.wall&&k<2.5){
    c.font='600 11px system-ui';
    c.letterSpacing='1.5px';
    const countries=map.wallCountries??=W.codes.map((_,i)=>i).sort((a,b)=>
      Number(b===S.player)-Number(a===S.player)||W.coreProvs[b].length-W.coreProvs[a].length);
    for(const i of countries){
      const nation=S.nations[i],anchor=map.anchors[nation.cap];
      if(k<.75&&W.coreProvs[i].length<4&&i!==S.player)continue;
      if(!nation.alive||!anchor||S.prov.o[nation.cap]!==i)continue;
      const [x,y]=map.toScreen(anchor.x,anchor.y),label=W.codes[i];
      const r=[x-20,y+15,x+20,y+30];
      if(x<20||x>map.vw-20||y<0||y>map.vh-32||overlaps(placed,r))continue;
      placed.push(r);
      c.strokeStyle='#0a1821';c.lineWidth=3;c.strokeText(label,x,y+22);
      c.fillStyle='#d5e2e4';c.fillText(label,x,y+22);
    }
    c.letterSpacing='0px';
  }
  if(k>=3 && (!map.wall||map.wallLayers?.goals!==false||map.targetSites)) for(let p=0;p<W.P;p++) {
    const q=map.anchors[p];let [x,y]=map.toScreen(q.x,q.y);
    if(x<0||y<0||x>map.vw||y>map.vh) continue;
    const selected=map.sel===p;
    if(map.wall){
      const active=!!S.fronts[p],capital=!!W.provinces[p].cap;
      if(!active&&!selected&&!capital&&k<4.5&&!map.targetSites)continue;
      if(overlaps(placed,[x-7,y-7,x+7,y+7])&&!map.targetSites){
        // Retain one clickable objective at province zoom even when troops
        // occupy the anchor. A leader line keeps its geography unambiguous.
        if(k<4.5&&!active&&!selected)continue;
        const offset=[[58,0],[-58,0],[38,0],[-38,0],[0,35],[29,0],[-29,0],[0,27],[26,-22],[-26,-22]].find(([dx,dy])=>{
          const u=x+dx,v=y+dy;
          return u>9&&u<map.vw-9&&v>9&&v<map.vh-9&&!overlaps(placed,[u-9,v-9,u+9,v+9]);
        });
        if(!offset)continue;
        const [dx,dy]=offset;
        c.beginPath();c.moveTo(x+dx*.57,y+dy*.57);x+=dx;y+=dy;c.lineTo(x,y);
        c.lineWidth=1;c.strokeStyle='#b8ced8a8';c.stroke();
      }
      const size=selected||active?6:capital?4.5:3;
      c.beginPath();c.moveTo(x,y-size);c.lineTo(x+size,y);c.lineTo(x,y+size);c.lineTo(x-size,y);c.closePath();
      c.fillStyle=active?'#fa8c69':capital?'#f7da9d':'#12212c';c.fill();
      c.strokeStyle=selected?'#fff':active?'#ffedc6':capital?'#fad991':'#9aacb7';c.lineWidth=1.2;c.stroke();
      if(selected){c.beginPath();c.arc(x,y,10,0,Math.PI*2);c.stroke();}
      placed.push([x-8,y-8,x+8,y+8]);map.objectives.push({x,y,p});continue;
    }
    c.strokeStyle=selected?'#fff':map.wall?'#79eee5':'#fce8a4';
    c.lineWidth=selected?2:1.3;
    c.fillStyle=S.fronts[p]?'#ae4625':'#102632';
    c.beginPath(); c.moveTo(x,y-6); c.lineTo(x+6,y); c.lineTo(x,y+6); c.lineTo(x-6,y); c.closePath();c.fill();c.stroke();
    if(selected){c.beginPath();c.arc(x,y,10,0,Math.PI*2);c.stroke();}
    map.objectives.push({x,y,p});
    placed.push([x-8,y-8,x+8,y+8]);
  }
  if(map.wall&&(map.wallLayers?.cities===false||k<2.5)){c.restore();return;}
  if(k>1) for(const [name,wx,wy,pop,cap,p] of W.towns||[]) {
    if(!cap && pop<(k>=10?100:k>=5?350:k>=3?1200:4000)) continue;
    const [x,y]=map.toScreen(wx,wy);
    if(y<0||y>map.vh||x<0||x>map.vw) continue;
    c.font=map.wall?(cap?'600 13px system-ui':'12px system-ui'):cap?'bold 13px Georgia':'12px Georgia';
    if(map.wall&&k>=3.5){
      const text=name.toUpperCase();
      c.font='bold 12px system-ui';
      const wide=c.measureText(text).width/2+11;
      const size=Math.min(116,(cap?52:34)+k*3.5);
      if(x<wide||x>map.vw-wide||y<size*.55+30||y>map.vh-40)continue;
      const rect=[x-Math.max(wide,size/2),y-size*.55-26,x+Math.max(wide,size/2),y+size*.22];
      if(overlaps(placed,rect))continue;
      placed.push(rect);
      const by=y-size*.55-12;
      c.drawImage(map.wallCity(p??0),x-size/2,y-size*.56,size,size*.8);
      banner(c,x,by,text,cap?'#ffdb92':'#fff0c3');
      if(p!=null&&p>=0&&p<W.P)map.objectives.push({x,y:by,p,half:wide,dot:[x,y]});
      continue;
    }
    const label=name, half=c.measureText(label).width/2+5;
    const sx=Math.min(map.vw-half,Math.max(half,x));
    for(const dy of [14,-14,29,-29]) {
      const sy=y+dy,r=[sx-half,sy-8,sx+half,sy+8];
      if(r[1]<0||r[3]>map.vh||placed.some(a=>a[0]<r[2]&&a[2]>r[0]&&a[1]<r[3]&&a[3]>r[1])) continue;
      placed.push(r);c.fillStyle=map.wall?(cap?'#ffe0a2':'#d6e1e8'):'#fff8de';
      c.strokeStyle=map.wall?'#03131c':'#25271fdb'; c.lineWidth=3;c.lineJoin='round';
      c.strokeText(label,sx,sy); c.fillText(label,sx,sy);
      if(!map.wall||!overlaps(placed,[x-2,y-2,x+2,y+2])){c.beginPath();c.arc(x,y,1.7,0,Math.PI*2);c.fill();}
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
