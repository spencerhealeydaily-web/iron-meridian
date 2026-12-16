// Miniature scenery on the cached land layer. Province land-cover percentages
// set the mix, not the exact positions of individual trees, fields or ridges.
// Hash world cells so moving the camera never re-rolls the scenery.
function hash(x,y,seed) {
  let n=Math.imul(x,1597334677)^Math.imul(y,3812015801)^Math.imul(seed,958282913);
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
}

function poly(c,color,...points) {
  c.fillStyle=color;
  c.beginPath();
  for(let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
  c.closePath(); c.fill();
}
function oval(c,color,x,y,w,h) {
  c.fillStyle=color; c.beginPath(); c.ellipse(x,y,w,h,0,0,Math.PI*2); c.fill();
}
function tree(c,x,y,h,r,tropical) {
  c.save(); c.translate(x,y); c.scale(h,h);
  oval(c,'#27271766',.18,-.03,.46,.135);
  c.fillStyle='#543921'; c.fillRect(-.041,-.49,.082,.49);
  const light=tropical?'#91a947':r()>.6?'#bdb34a':'#8b9b45';
  if(tropical || r()>.77) {
    oval(c,'#253d22',0,-.47,.36,.34);
    oval(c,'#466726',-.07,-.55,.32,.31);
    for(let i=0;i<9;i++) {
      const a=r()*6.28;
      oval(c,i%3?light:'#667f28',-.11+Math.cos(a)*.18,-.64+Math.sin(a)*.17,.09,.11);
    }
  } else {
    for(let j=0;j<3;j++) {
      const b=-.12-j*.22,w=.31-.067*j;
      poly(c,'#1d3929',-w,b,0,b-.44,w,b,0,b+.035);
      poly(c,'#49612b',-w,b,0,b-.44,.06,b-.08,-.15,b);
      poly(c,light,-w,b,0,b-.44,-w*.4,b-.093);
    }
  }
  c.restore();
}
function grove(c,r,tropical) {
  const n=12+Math.floor(r()*25);
  const trees=[];
  for(let i=0;i<n;i++) {
    const a=r()*6.28, rad=Math.sqrt(r());
    trees.push([64+Math.cos(a)*50*rad,53+Math.sin(a)*32*rad,10+r()*17]);
  }
  trees.sort((a,b)=>a[1]-b[1]);
  for(const [x,y,h] of trees) oval(c,'#3748213b',x,y-3,h*.56,h*.27);
  for(const [x,y,h] of trees) tree(c,x,y,h,r,tropical);
}
function fields(c,r) {
  c.save(); c.translate(64,48); c.rotate((r()-.5)*.72); c.transform(1,0,-.28,.78,0,0);
  const colors=['#c28e42','#ddb95b','#758233','#b6ad50','#868342','#b17c37'];
  const split=30+Math.floor(16*r());
  for(let j=0;j<2;j++) {
    const x=j?split-39:-40, w=j?80-split:split;
    const n=j?2:3;
    for(let i=0;i<n;i++) {
      if(i===0 && r()<.38) continue;
      const h=68/n,y=-34+h*i;
      c.fillStyle='#695826'; c.fillRect(x,y,w,h);
      c.fillStyle=colors[Math.floor(r()*colors.length)]; c.fillRect(x+.8,y+.8,w-1,h-1);
      for(let k=2;k<w;k+=2.6) {
        c.fillStyle='#ffeea560'; c.fillRect(x+k,y+1,.75,h-2);
        c.fillStyle='#36230c50'; c.fillRect(x+k+.75,y+1,.7,h-2);
      }
    }
  }
  c.fillStyle='#e8cd8b'; c.fillRect(split-40,-35,1.7,71);
  for(let i=0;i<9;i++) if(r()>.3) tree(c,-36+9*i,35,6+r()*6,r,true);
  c.restore();
  if(r()>.4) {
    const x=24+75*r(), y=61+r()*9;
    block(c,x,y,5,5,'#913e24',false);
    tree(c,x-6,y+3,11,r,true);
    if(r()>.4) block(c,x+7,y+2,3,2,'#775534',false);
  }
}
function ridge(c,r,snow) {
  for(let i=0;i<4;i++) {
    const x=[41,67,88,54][i], y=60+6*i, h=22+r()*23+(i===1?15:0);
    c.save(); c.translate(x,y); c.scale(h,h);
    oval(c,'#42321c40',.2,-.08,.7,.14);
    poly(c,'#aaa07c',-.83,0,-.46,-.33,-.39,-.51,0,-1,.71,-.02,.2,-.08,-.18,.05,-.52,-.12);
    poly(c,'#5b5548',0,-1,.24,-.65,.38,-.55,.51,-.29,.79,.01,.46,-.13,.23,0,-.03,-.35,.05,-.68);
    poly(c,'#807967',0,-1,-.15,-.51,-.44,-.11,-.11,-.35,-.16,-.01,.09,-.27,-.015,-.57);
    poly(c,'#ded2a5',-.65,-.13,-.37,-.51,0,-1,-.27,-.46,-.32,-.3,-.36,-.36);
    poly(c,'#91866a',.13,-.72,.4,-.47,.6,-.14,.31,-.46);
    if(snow) {
      poly(c,'#fff4d9',0,-1,-.32,-.59,-.14,-.7,-.1,-.6,.015,-.78,.07,-.65);
      poly(c,'#b6c6ce',0,-1,.26,-.63,.12,-.73,.06,-.61);
    }
    c.restore();
  }
}

const stamps=new Map();
function stamp(type,variant) {
  const id=type*8+variant;
  if(stamps.has(id)) return stamps.get(id);
  const cv=document.createElement('canvas'); cv.width=256; cv.height=192;
  const c=cv.getContext('2d'); c.scale(2,2);
  let index=0; const r=()=>hash(id,index++,42);
  if(type===0) fields(c,r);
  else if(type<=2) grove(c,r,type===2);
  else ridge(c,r,type===4);
  stamps.set(id,cv);
  return cv;
}

export function drawLandscape(ctx,map,p,k) {
  const q=map.G.W.provinces[p], t=q.t;
  if(k<=6 || !t?.lc) return;
  const [jungle,forest,crops,,,,ice,rock]=t.lc;
  const mountain=Math.min(.72,Math.max(0,t.sl-5)*.032+rock*.003+ice*.003);
  const prov=map.G.S?.prov;
  const cultivated=Math.max(.65,Math.min(1.4,Math.sqrt((prov?.gdp?.[p]/q.gdp||1)*(prov?.pop?.[p]/q.pop||1))));
  const woods=(forest+jungle)*.011, fields=crops*.011*cultivated;
  if(woods+fields+mountain<.05) return;
  const [x0,y0,x1,y1]=map.paths[p].bb;
  // Intersect the cached map tile, not just the province, even across wraps.
  const {a,d,e,f}=ctx.getTransform();
  const l=Math.max(x0,-e/a), r=Math.min(x1,(ctx.canvas.width-e)/a);
  const top=Math.max(y0,-f/d), bottom=Math.min(y1,(ctx.canvas.height-f)/d);
  ctx.save();
  // Finer cells fill the gaps progressively as the camera descends.
  const layers=[[],[],[]];
  for(const step of [7,2.8,1]) {
    if(step*k<40 || step*k>375) continue;
    const alpha=Math.min(.93,(step*k-40)/72,(375-step*k)/95);
    const seed=p+step*10;
    for(let j=Math.floor(top/step)-1;j<=bottom/step+1;j++)
      for(let i=Math.floor(l/step)-1;i<=r/step+1;i++) {
        const chance=hash(i,j,seed);
        const type=chance<mountain?(t.mx>3000||ice>25?4:3)
          :chance<mountain+woods?(jungle>forest?2:1)
          :chance<mountain+woods+fields?0:-1;
        if(type<0) continue;
        const x=(i+.06+.88*hash(i,j,seed+1))*step, y=(j+.06+.88*hash(i,j,seed+2))*step;
        const w=(.64+hash(i,j,seed+3)*.72)*step;
        const layer=type===0?0:type>=3?2:1;
        layers[layer].push([stamp(type,Math.floor(hash(i,j,seed+4)*8)),x-w/2,y-w*.375,w,alpha]);
      }
  }
  for(const layer of layers) for(const [sprite,x,y,w,alpha] of layer) {
    ctx.globalAlpha=alpha;
    ctx.drawImage(sprite,x,y,w,w*.75);
  }
  ctx.restore();
}

// Isometric blocks surrounding a single interactable landmark. The geometry is
// entirely cosmetic. Every roof in the block shares the landmark's hit target.
function block(c,x,y,w,h,roof,tower) {
  c.save(); c.translate(x,y); c.scale(w,w);
  const z=h/w;
  poly(c,'#20181069',-1,0,1.3,-.16,2,.27,0,.5);
  poly(c,tower?'#afb5ae':'#dfbe87',-1,0,0,.46,0,.46-z,-1,-z);
  poly(c,tower?'#435457':'#835739',0,.46,1,0,1,-z,0,.46-z);
  for(let i=.27;i<z-.05;i+=.42) {
    for(const f of [-1,1]) {
      c.fillStyle=f===1?'#283437':'#645345';
      c.fillRect(.1*f,.33-i,.24*f,-.2);
      c.fillRect(.57*f,.12-i,.24*f,-.2);
    }
  }
  c.translate(0,-z);
  poly(c,roof,-1,0,0,-.46,1,0,0,.46);
  if(tower) {
    poly(c,'#d6cfb7',-.57,-.05,-.1,-.25,.43,-.03,0,.21);
  } else {
    poly(c,'#401e166b',0,.46,-.36,-.26,.55,-.7,1,0);
    poly(c,'#f5be6933',0,.46,-.36,-.26,-1,0);
  }
  c.restore();
}

// Local land cover, elevation and latitude affect rooflines, foliage and
// street materials. These hints describe the place, never its current owner.
const climates={
  dry:{roofs:['#ccb182','#e0ca9b','#b48555'],soil:'#bd995c',road:'#e5ce9f',park:'#859449',trees:.06},
  cold:{roofs:['#786455','#586166','#a19e92'],soil:'#767b5d',road:'#c6beb0',park:'#57784b',trees:.68},
  alpine:{roofs:['#854834','#63564b','#884f36'],soil:'#887457',road:'#c8b494',park:'#68884b',trees:.54},
  tropical:{roofs:['#a15a36','#8c7461','#b99861'],soil:'#8a733c',road:'#e2bf86',park:'#56803a',trees:.69},
  coast:{roofs:['#b25d35','#974b31','#d37f4c'],soil:'#a78558',road:'#ebc48e',park:'#808a41',trees:.31},
  temperate:{roofs:['#765442','#9b6346','#655f56'],soil:'#8e7755',road:'#cdb793',park:'#76924b',trees:.45},
  slate:{roofs:['#3d5156','#665955','#626b67'],soil:'#826c55',road:'#c3af92',park:'#657f3b',trees:.32},
};
export function settlementClimate(q) {
  const t=q.t||{}, lc=t.lc||[], lat=Math.abs(q.lat??45);
  if(lc[4]>38) return 'dry';
  if(lc[5]+lc[6]>20 || lat>=60) return 'cold';
  if(t.e>1150 && t.sl>8) return 'alpine';
  if(lc[0]>20 || (lat<23 && t.cz===0)) return 'tropical';
  if(['JPN','CHN','KOR','PRK','TWN'].includes(q.c)) return 'slate';
  if(['ITA','ESP','PRT','GRC','TUR','HRV'].includes(q.c)) return 'coast';
  return 'temperate';
}

// Street bends and parcel positions are independent of population. Tiers
// infill the same lots rather than moving every street after an upgrade.
export function streetPlan(variant,density) {
  const roll=(i,j,k)=>hash(i,j,variant*17+k);
  const skew=roll(1,2,1)*.44-.22, downtown=roll(4,5,3)>.5?100:-100;
  const plan=(i,j)=>{
    const x=(i-j)*15, y=(i+j)*15;
    return [x+skew*y+8*Math.sin(y*.032+variant),.46*(y-skew*x)+5*Math.sin(x*.046)];
  };
  const parcels=[], roads=[];
  const radius=6.1+.48*density;
  for(let i=-9;i<=9;i++) for(let dir=0;dir<2;dir++) {
    if(i!==-1 && i!==2 && roll(i,dir,12)>.18+.08*density) continue;
    const pts=[];
    for(let j=-9;j<=9;j++) {
      if(Math.hypot(i+.5,j+.5)>radius+.3) continue;
      const pt=dir?plan(i+.5,j+.5):plan(j+.5,i+.5);
      if(Math.abs(pt[0])<190 && pt[1]<91) pts.push(pt);
    }
    if(pts.length>1) roads.push({pts,main:i===-1 || i===2});
  }
  for(let i=-9;i<=9;i++) for(let j=-9;j<=9;j++) {
    const edge=Math.hypot(i,j)/radius;
    if(edge>1 || roll(i,j,2)>.45+density*.11-.55*edge**5) continue;
    const [x,y]=plan(i+roll(i,j,4)*.22-.11,j+roll(i,j,5)*.22-.11);
    const park=roll(i,j,6)<.14, w=4.2+roll(i,j,7)*2.3;
    const core=Math.max(0,1-Math.hypot(x-downtown,(y+22)*1.8)/74);
    const high=!park && density>=3 && y<12 && roll(i,j,8)<core*.88;
    const h=high?14+core*density*(6+roll(i,j,9)*9):w*(.72+roll(i,j,10)*(1.93-edge));
    // Reserve the centre for the landmark and its shadow. Keep clear of
    // the front street even for the tallest lots and avoid cropped roofs.
    if(Math.abs(x)>181 || y>91 || (Math.abs(x)<77 && y-h<52 && y>-44)) continue;
    if(parcels.some(p=>Math.abs(x-p.x)<w+p.w && Math.abs(y-p.y)<(w+p.w)*.65)) continue;
    parcels.push({x,y,w,h,high,park});
  }
  return {roads,parcels:parcels.sort((a,b)=>a.y-b.y)};
}
function blocks(c,r,density,climate,variant,painted) {
  const style=climates[climate];
  const {roads,parcels}=streetPlan(variant,density);
  c.lineJoin='round'; c.lineCap='round';
  for(const {pts,main} of roads) {
    c.beginPath(); for(const [x,y] of pts) c.lineTo(x,y);
    c.strokeStyle='#47392e75'; c.lineWidth=main?4:2.2; c.stroke();
    c.strokeStyle=style.road+(main?'e0':'a0'); c.lineWidth=main?2.5:1.1; c.stroke();
  }
  for(const {x,y,w,h,high,park} of parcels) {
    // Fringe lots wrap around the painted downtown, leaving its streets
    // visible. Dense cities get a wider apron of low suburban buildings.
    if(painted && Math.hypot(x*.90,(y+31)*1.15)<148) continue;
    if(y<-44 && Math.abs(x)<77) {
      tree(c,x,y,w*2,r,climate!=='cold' && climate!=='alpine');
      continue;
    }
    poly(c,park?style.park:style.soil+'aa',x-1.75*w,y,x,y-.85*w,x+1.75*w,y,x,y+.85*w);
    const broadleaf=climate!=='cold' && climate!=='alpine';
    if(park) {
      for(let m=0;m<3;m++) tree(c,x+(r()-.5)*w*1.55,y+r()*w*.4,w*1.35,r,broadleaf);
    } else {
      const roofs=high?['#a5bab6','#afa18a','#718588']:style.roofs;
      if(painted) block(c,x,y,w,w*(.8+r()),roofs[Math.floor(r()*3)],climate==='dry');
      else block(c,x,y,w,high && (climate==='cold'||climate==='alpine') ? h*.46 : h,roofs[Math.floor(r()*3)],high || climate==='dry');
      if(r()<style.trees) tree(c,x+w*1.1,y+2,w*1.4,r,broadleaf);
    }
  }
}
function waterfront(c,r,tier) {
  c.save(); c.transform(1,.36,-.56,.75,0,0);
  c.fillStyle='#432e20'; c.fillRect(-135,-45,262,50);
  for(let i=-134;i<125;i+=8) {
    c.fillStyle=i%3?'#966338':'#70492d'; c.fillRect(i,-45,7,48);
  }
  for(let n=0;n<=tier;n++) {
    const x=-130+209*n/tier;
    c.fillStyle='#563a28'; c.fillRect(x,0,40,68);
    for(let j=0;j<66;j+=6) {
      c.fillStyle='#b98546'; c.fillRect(x,j,39,5);
    }
    for(let j=0;j<4;j++) {
      c.fillStyle=['#305960','#cf7931','#712e22'][Math.floor(r()*3)];
      c.fillRect(x+2+18*(j%2),4+24*(j>>1),15,20);
    }
  }
  c.restore();
  for(const x of [-117,117]) {
    const h=42+tier*17,y=x*.33;
    poly(c,'#543626',x-11,y,x-3,y-h,x+4,y-h,x+11,y);
    poly(c,'#d69331',x-9,y,x-3,y-h,x+1,y-h,x-4,y);
    c.fillStyle='#d79932'; c.fillRect(x-33,y-h,69,6);
    c.fillStyle='#473221'; c.fillRect(x-30,y-h+6,2,h*.45);
  }
}

function runway(c,tier) {
  c.save(); c.rotate(-.28);
  for(let i=0;i<(tier===3?2:1);i++) {
    c.fillStyle='#b59a66'; c.fillRect(-173,-20,346,40);
    c.fillStyle='#48484a'; c.fillRect(-170,-16,340,32);
    c.fillStyle='#e0d9c9';
    for(let x=-136;x<140;x+=23) c.fillRect(x,-1.6,14,3.2);
    for(let y=-13;y<16;y+=6) for(const x of [-167,145]) c.fillRect(x,y,22,3);
    c.translate(0,49);
  }
  c.restore();
}

function yard(c,r,key,tier) {
  c.save(); c.transform(.97,.34,-.64,.59,0,0);
  c.fillStyle=key==='fort'?'#6a663db3':'#8f806499';
  c.fillRect(-132,-86,264,172);
  const lanes=key==='infra'?tier+1:key==='fort'?0:1;
  for(let i=0;i<lanes;i++) {
    c.fillStyle='#4c4236'; c.fillRect(-154,59-i*32,308,23);
    for(let x=-152;x<150;x+=8) {
      c.fillStyle='#211d16'; c.fillRect(x,59-i*32,4,23);
      c.fillStyle='#978369'; c.fillRect(x,59-i*32,2,23);
    }
    c.fillStyle='#bcbab2'; c.fillRect(-154,62-i*32,308,3); c.fillRect(-154,76-i*32,308,3);
  }
  if(key==='fort') {
    c.lineWidth=7; c.strokeStyle='#4d452e'; c.strokeRect(-132,-86,264,172);
    c.lineWidth=3; c.strokeStyle='#b9a87a'; c.strokeRect(-132,-88,264,172);
  }
  c.restore();
  for(const side of [-1,1]) {
    for(let i=0;i<=tier;i++) {
      const x=side*(130-i*6), y=side*35-45+i*24;
      const h=key==='fort'?15:10+r()*7;
      block(c,x,y,16,h,key==='fort'?'#747447':'#7e4835',key==='fort');
      if((key==='industry' || key==='steelmill') && i===0 && side===-1 && tier>1) {
        const height=32+r()*37;
        c.fillStyle='#5e3924'; c.fillRect(x-3,y-height-10,7,height);
        c.fillStyle='#bc7347'; c.fillRect(x-3,y-height-10,3,height);
        c.fillStyle='#332416'; c.fillRect(x-4,y-height-10,9,4);
        for(let j=0;j<6;j++) oval(c,'#d4cfc351',x+j*4,y-height-13-j*6,j+4,j+4);
      }
    }
    if(key==='fort') block(c,side*169,-8,13,28,'#867752',true);
  }
}
function campus(c,r,tier,climate) {
  const style=climates[climate];
  c.lineCap='round';
  for(const side of [-1,1]) {
    c.beginPath(); c.moveTo(0,51); c.lineTo(side*140,16); c.lineTo(side*112,-62);
    c.strokeStyle='#4e4739'; c.lineWidth=8; c.stroke();
    c.strokeStyle=style.road; c.lineWidth=5; c.stroke();
    for(let j=0;j<6;j++) {
      const x=side*(124+j*5), y=-62+j*14;
      if(r()<style.trees+.22) tree(c,x,y,13+r()*9,r,climate!=='cold' && climate!=='alpine');
    }
    for(let j=0;j<tier-1;j++) block(c,side*(140+j*7),j*36-33,18,17,'#b4b2a9',true);
  }
}
const neighborhoods=new Map();
export function drawNeighborhood(ctx,G,p,s,tier,x,y,width,painted=false) {
  const q=G.W.provinces[p], prov=G.S?.prov;
  const urban=s.settlement || s.kind==='city' || s.kind==='town';
  const key=urban?'city':s.art;
  if(!['city','port','industry','airbase','fort','farm','infra','steelmill','munitions','hospital','lab','mine','renew','silo','road','hall'].includes(key)) return 1;
  const growth=(prov?.pop[p]||q.pop)/q.pop || 1;
  const people=(s.population || (s.kind==='town'?24000:q.pop) || 0)*growth;
  const wealth=(prov?.gdp?.[p]||q.gdp||0)*1e6/(prov?.pop[p]||q.pop||1);
  const density=urban?Math.min(5,tier+(people>1e6?1:0)+(wealth>30000 && people>150000?1:0)):tier;
  const variant=Math.floor(hash(p,Math.floor((s.xy?.[0]??q.x)*10),Math.floor((s.xy?.[1]??q.y??0)*10))*127);
  const climate=settlementClimate(q);
  const id=[key,density,variant,climate,painted].join(':');
  let cv=neighborhoods.get(id);
  if(!cv) {
    cv=document.createElement('canvas'); cv.width=420; cv.height=324;
    const c=cv.getContext('2d'); c.translate(210,215);
    let index=0; const r=()=>hash(variant,index++,7);
    // Feather the transition from local material to the terrain beneath.
    const soil=climates[climate].soil;
    for(let i=0;i<8;i++) oval(c,soil+'18',0,-1,198-i*14,98-i*6);
    oval(c,'#36291638',0,0,86,29);
    if(key==='port') waterfront(c,r,tier);
    else if(key==='airbase') runway(c,tier);
    else if(key==='farm') {
      for(const side of [-1,1]) {
        c.save(); c.translate(side*92,-8); c.scale(1.9,1.9); c.translate(-64,-48); fields(c,r); c.restore();
      }
    } else if(urban) {
      blocks(c,r,density,climate,variant,painted);
      if(painted) {
        const style=climates[climate];
        for(let j=0;j<18+density*5;j++) {
          const side=j%2?1:-1;
          const a=(r()-.5)*2;
          const px=side*(154+26*r())*Math.cos(a), py=-36+119*Math.sin(a);
          if(r()<style.trees+.25) tree(c,px,py,10+13*r(),r,!['cold','alpine'].includes(climate));
          else block(c,px,py,5+r()*3,6+r()*4,style.roofs[j%3],climate==='dry');
        }
      }
    }
    else if(['hospital','lab','renew','hall'].includes(key)) campus(c,r,tier,climate);
    else yard(c,r,key,tier);
    // Bound memory even when surveying many countries in one session.
    if(neighborhoods.size>=48) neighborhoods.delete(neighborhoods.keys().next().value);
    neighborhoods.set(id,cv);
  }
  const t=painted?Math.max(0,Math.min(1,(width-90)/90)):Math.min(1,(width-72)/58);
  ctx.save(); ctx.globalAlpha*=t;
  ctx.drawImage(cv,x-.5*width,y-width*.772,width,width*.772);
  ctx.restore();
  return 1-t*(urban ? .61 : .48);
}
