// Procedural ground, tree crowns and buildings. The same world-space seed
// is used for globe detail, the campaign sheet and district inspection.
import {north,coast,bridge,pathBetween} from './corridor.js';
import {aerialPlan,terrainType,distributeScenes} from './aerialPlans.js';
import {mirrorScene} from './regionArt.js';
import {network} from './streets.js';

const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const tiles=new Map();
function tile(forest){
  if(tiles.has(forest))return tiles.get(forest);
  const cv=document.createElement('canvas'),n=cv.width=cv.height=512;
  const c=cv.getContext('2d'),rand=random(85037),v=new Float32Array(n*n);
  // Periodic octave noise with a directional lighting pass.
  for(let m=4;m<=256;m*=2){
    const h=Float32Array.from({length:m*m},rand),w=1/Math.sqrt(m);
    for(let i=0;i<n;i++){
      const y=i*m/n,a=(y|0)*m,b=(a+m)%(m*m),fy=y%1;
      for(let j=0;j<n;j++){
        const x=j*m/n,l=x|0,r=(l+1)%m,fx=x%1;
        v[i*n+j]+=w*((h[a+l]*(1-fx)+h[a+r]*fx)*(1-fy)+(h[b+l]*(1-fx)+h[b+r]*fx)*fy-.5);
      }
    }
  }
  const im=c.createImageData(n,n);
  for(let i=0;i<v.length;i++){
    const x=i%n,y=i-x;
    const light=(v[y+(x+2)%n]-v[y+(x+n-2)%n]+v[(i+2*n)%v.length]-v[(i+v.length-2*n)%v.length]);
    const z=128+v[i]*130+light*163+rand()*24-12;
    im.data[4*i]=z;im.data[4*i+1]=z;im.data[4*i+2]=z-6;im.data[4*i+3]=255;
  }
  c.putImageData(im,0,0);
  if(forest){
    c.clearRect(0,0,n,n);
    for(let i=0;i<3900;i++){
      const x=rand()*n,y=rand()*n;
      if(v[(y|0)*n+(x|0)]>-.04)continue;
      for(const dx of [0,x<20?n:-n])for(const dy of [0,y<20?n:-n])
        if(x+dx>-18&&x+dx<n+18&&y+dy>-18&&y+dy<n+18)tree(c,x+dx,y+dy,2+rand()*4,rand);
    }
  }
  tiles.set(forest,cv);return cv;
}
function tree(c,x,y,r,rand){
  c.fillStyle='#1a2015a8';c.beginPath();c.ellipse(x+r*.62,y+r*.33,r*1.47,r*.68,.32,0,7);c.fill();
  const shade=rand()>.5;
  for(const [i,color] of (shade?['#202c1e','#36482b','#65763b','#939b4c']:['#20281a','#3c5331','#758447','#a5a452']).entries()){
    c.fillStyle=color;c.beginPath();c.arc(x-r*.13*i,y-r*(.4+i*.24),r*(1-i*.22),0,7);c.fill();
  }
}
function texture(c,bounds,period,alpha,forest=false){
  const [l,t,r,b]=bounds;
  c.save();c.scale(period/512,period/512);c.globalAlpha=alpha;
  if(!forest)c.globalCompositeOperation='overlay';
  c.fillStyle=c.createPattern(tile(forest),'repeat');
  c.fillRect(l*512/period,t*512/period,(r-l)*512/period,(b-t)*512/period);c.restore();
}
function stroke(c,points,color,width){
  c.beginPath();for(const p of points)c.lineTo(...p);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function road(c,path,w){
  stroke(c,path,'#3d312675',w*1.55);stroke(c,path,'#d0b480',w*1.28);
  stroke(c,path,'#786b59',w);stroke(c,path,'#f8dfa788',w*.12);
}
function polygon(c,color,...points){
  c.fillStyle=color;c.beginPath();for(const p of points)c.lineTo(...p);c.closePath();c.fill();
}
function house(c,x,y,w,h,roof){
  const d=w*.43;
  polygon(c,'#1d201d77',[x-w,y],[x+w,y],[x+w+h,y+h*.62],[x+h-w,y+h*.62]);
  polygon(c,'#594d3e',[x,y+d],[x+w,y],[x+w,y-h],[x,y+d-h]);
  polygon(c,'#c5ac89',[x,y+d],[x-w,y],[x-w,y-h],[x,y+d-h]);
  polygon(c,roof,[x,y+d-h],[x-w,y-h],[x,y-d-h],[x+w,y-h]);
  polygon(c,'#fff1ce62',[x-w,y-h],[x,y-h],[x,y+d-h]);
  if(w<1&&w*c.getTransform().a>3){
    for(let j=.014;j<h-.006;j+=.026){
      for(let i=1;i<4;i++){
        c.fillStyle='#473d34';
        c.fillRect(x-w*i*.23,y-j+d*(1-i*.23),w*.13,.012);
        c.fillStyle=(i===2?'#ddbe80':'#201f1d');
        c.fillRect(x+w*i*.23,y-j+d*(1-i*.23),w*.12,.012);
      }
    }
    c.fillStyle='#ebddbe';c.fillRect(x-w*.48,y-h-d*.22,w*.47,d*.4);
    if(h>.19)stroke(c,[[x,y-h],[x,y-h-.058]],'#2c3336',.004);
  }
  if(w>4){
    for(let j=3;j<h;j+=4)stroke(c,[[x-w*.85,y-j],[x-.8,y+d-j-.5]],'#454136',1.5);
    c.fillStyle='#f3dfba';c.fillRect(x-w*.47,y-h-d*.4,w*.45,d*.45);
  }
}
const roofs=['#786858','#ccb790','#b4774e','#93725b','#b8b4a6','#635e54'];
function village(c,x,y,r,seed,pop){
  c.save();c.translate(x,y);c.scale(r,r);
  const rand=random(seed),blocks=[];
  // Local streets follow the same skew as the blocks. Split the
  // residential blocks with alleys and leave clusters of street trees.
  const dense=pop>650,step=dense ? .116 : .156;
  const point=(u,v)=>[u+.31*v,.64*v-.135*u];
  for(let n=-5;n<=5;n++){
    const i=n*step,span=Math.sqrt(1-i*i);
    if(n%2===0)road(c,[point(-span,i),point(0,i+.018),point(span,i)],.017);
    if(n%3===0)road(c,[point(i,-span),point(i,span)],.021);
  }
  for(let u=-1;u<1;u+=step*.63)for(let v=-.95;v<1;v+=step*.65){
    const d=Math.hypot(u,v);
    if(d>1||rand()<d*d*.41||Math.abs(v/(2*step)-Math.round(v/(2*step)))<.105||
       Math.abs(u/(3*step)-Math.round(u/(3*step)))<.08)continue;
    blocks.push([...point(u+rand()*.03,v+rand()*.026),d]);
  }
  for(const [x,y,d] of blocks.sort((a,b)=>a[1]-b[1])){
    if(rand()<d*.26){tree(c,x,y,.029,rand);continue;}
    house(c,x,y,.028+rand()*.031,.016+rand()*.065+(1-d)**5*Math.min(.55,pop/1800),roofs[Math.floor(rand()*6)]);
  }
  c.restore();
}
const plans=new WeakMap(),surfaces=new Map();
export function districtModel(q){
  if(!plans.has(q)){
    const plan=aerialPlan(terrainType(q),mirrorScene(q));
    plans.set(q,{plan,lanes:network(plan)});
  }
  return plans.get(q);
}
export function renderDistrict(c,q,plan,lanes,bounds,detail=1,front){
  const rand=random(q.id+225),[l,t,r,b]=bounds,lc=q.t?.lc||[];
  const dry=lc[4]>36,ice=lc[6]>30,green=lc[0]+lc[1]>45;
  c.save();c.lineJoin='round';c.lineCap='round';
  c.fillStyle=ice?'#c5c9bc':dry?'#b19969':green?'#617342':'#91934f';c.fillRect(l,t,r-l,b-t);
  texture(c,bounds,1110,.95);texture(c,bounds,271,.44);
  if(!ice&&!dry)texture(c,bounds,650,green?.98:.69,true);
  // Small holdings follow the outskirts, leaving the street plan clear.
  const fields=random(q.id*83+1);
  for(let n=0;n<72&&!ice&&!dry;n++){
    const x=fields()*2120-292,y=fields()*1290-133;
    if(x>283&&x<1253&&y>55&&y<948)continue;
    c.save();c.translate(x,y);c.rotate(.27*Math.sin(x/320)+.18);
    for(let i=0;i<3;i++){
      const w=48+fields()*63,h=28+fields()*54;
      c.fillStyle=['#a89956','#908340','#c3a465','#777e3a'][fields()*4|0];
      c.fillRect(0,0,w,h);
      for(let j=2;j<h;j+=4)stroke(c,[[0,j],[w,j]],'#3a381c4f',1.3);
      c.translate(0,h+3);
    }
    c.restore();
  }
  const paths=lanes.roads;
  for(const line of paths)stroke(c,line,'#938867cc',50);
  for(const line of lanes.alleys)stroke(c,line,'#b29f77',4);
  for(const line of paths)road(c,line,10);
  const blocks=[],lots=plan.sites;
  for(const [[x,y],[u,v]] of paths){
    const len=Math.hypot(u-x,v-y),a=(u-x)/len,d=(v-y)/len;
    for(let j=10;j<len;j+=18+rand()*9)for(const sign of [-1,1]){
      const bx=x+a*j+sign*d*19,by=y+d*j-sign*a*19;
      if(lots.some(([i,k])=>Math.hypot(i-bx,k-by)<56))continue;
      blocks.push([bx,by,6+rand()*6,6+rand()*12,rand()]);
    }
  }
  lots.forEach(([x,y],i)=>{
    const tier=i===0?4:i===2||i===4?2:1;
    for(let j=0;j<29;j++){
      const theta=j*2.4,d=13*Math.sqrt(j);
      blocks.push([x+Math.cos(theta)*d,y+Math.sin(theta)*d*.68,5+rand()*6,5+rand()*tier*10,rand()]);
    }
    blocks.push([x,y,26,i===0?55:21,1,i]);
  });
  for(const [x,y,w,h,s,i] of blocks.sort((a,b)=>a[1]-b[1])){
    if(x<l-100||x>r+100||y<t-80||y>b+100)continue;
    if(s<.2)tree(c,x,y,w,random(Math.round(x*31+y*43)));
    else house(c,x,y,w,h,i===0?'#f4e3c8':roofs[Math.floor(s*5)]);
  }
  if(detail>1)texture(c,bounds,142,.17);
  c.restore();
}
export function terrainDetail(c,map,k,bounds,visible){
  const {W}=map.G,[l,t,r,b]=bounds;
  c.save();
  texture(c,bounds,124,.64);if(k>2)texture(c,bounds,25,Math.min(.63,(k-2)/10));
  if(k>6){
    texture(c,bounds,6,Math.min(.45,(k-6)/25));
    for(const i of visible){
      const q=W.provinces[i],lc=q.t?.lc;
      if(!lc||lc[4]+lc[6]>65)continue;
      c.save();c.clip(map.paths[i].path,'evenodd');
      texture(c,bounds,21,Math.min(1,(k-6)/18)*Math.min(.9,.34+(lc[0]+lc[1])*.01)*Math.min(1,60/k),true);
      if(k>24)texture(c,bounds,5.7,Math.min(.8,(k-24)/100),true);
      c.restore();
    }
  }
  c.restore();
}
export function settlements(c,map,k,bounds){
  if(k<3)return;
  const {W}=map.G,[l,t,r,b]=bounds;
  c.save();c.lineJoin='round';c.lineCap='round';
  for(const [i,[name,x,y,pop,cap,p]] of (map.displayTowns||W.towns||[]).entries()){
    if(!cap&&pop<900/k||x<l-3||x>r+3||y<t-3||y>b+3)continue;
    const radius=clamp(Math.sqrt(pop)*.049,.31,2.2);
    c.save();
    if(map.paths[p])c.clip(map.paths[p].path,'evenodd');
    if(radius*k>7)village(c,x,y,radius,i+14,pop);
    else house(c,x,y,radius*.58,radius*.71,'#d1c099');
    c.restore();
  }
  if(l<961&&r>928&&t<729&&b>630&&W.provinces[994]?.n==='Texas'){
    const w=Math.max(.075,1.35/k);
    const route=pathBetween(map,994,996),broken=map.G.S.bridges?.['994_996']?.s==='blown';
    const j=route.indexOf(bridge[1]);
    if(broken){road(c,route.slice(0,j+1),w);road(c,route.slice(j+1),w);}
    else road(c,route,w);
    road(c,coast,w*.81);
    road(c,[north[3],[952.2,665],[955,668],[954,676],coast.at(-1)],w*.84);
    const [a,d]=bridge.slice(1,3);
    // The adjacent freight line belongs to crossing 94. Neither the
    // road shoulder nor the rail deck remains after demolition.
    if(!broken){
      const rail=[[932.6,686.25],[933.35,685.9],[934.75,685.7],[935.5,685]];
      stroke(c,rail,'#493827',w*.63);
      c.setLineDash([w*.14,w*.24]);stroke(c,rail,'#ded4b1',w*.42);c.setLineDash([]);
    }
    if(!broken){
    stroke(c,[a,d],'#27241e',w*3);
    stroke(c,[a,d],'#eed7a5',w*2.5);
    stroke(c,[a,d],'#665c51',w*1.75);
    stroke(c,[a,d],'#ffe7aa',w*.12);
    }
    for(const [x,y] of [a,d])house(c,x,y,w*.8,w*1.4,'#958776');
  }
  if(k>65){
    distributeScenes(W.provinces);
    for(const q of W.provinces.slice(0,W.P)){
      const {x,y}=map.anchors[q.id];
      if(x<l-4||x>r+4||y<t-3||y>b+3)continue;
      const {plan,lanes}=districtModel(q);
      c.save();c.translate(x,y);c.scale(1/210,1/210);c.translate(-768,-512);
      c.globalAlpha=clamp((k-65)/75,0,1);
      if(!surfaces.has(q)){
      if(surfaces.size>=5)surfaces.delete(surfaces.keys().next().value);
      const surface=document.createElement('canvas');surface.width=1536;surface.height=1024;
      const context=surface.getContext('2d');
      renderDistrict(context,q,plan,lanes,[0,0,1536,1024]);
      const edge=context.createRadialGradient(768,512,315,768,512,554);
      context.globalCompositeOperation='destination-in';edge.addColorStop(0,'black');edge.addColorStop(1,'transparent');
      context.fillStyle=edge;context.fillRect(0,0,1536,1024);
      surfaces.set(q,surface);
      }
      c.drawImage(surfaces.get(q),0,0);c.restore();
    }
  }
  c.restore();
}
