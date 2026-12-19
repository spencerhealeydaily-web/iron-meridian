// Aerial annexes live in survey coordinates, so they remain part of the
// landscape when the camera pans or zooms, including without WebGL.
import {sectors} from './strongpoints.js';
import {family} from './architecture.js';

function detail(parent,className,css){
  const el=document.createElement('div');
  el.className=className;
  el.style.cssText='position:absolute;pointer-events:none;'+css;
  parent.append(el);
  return el;
}

function building(parent,asset,x,y,width,mirror=false,height=width*.55){
  const background=typeof asset==='number'
    ? 'var(--estate) '+(asset%3*50)+'% '+(Math.floor(asset/3)*50)+'% / 300% 300%'
    : 'url("assets/districts/'+asset+'.webp") center bottom / contain';
  return detail(parent,'lotStructure',
    'width:'+(width*2)+'px;height:'+(typeof asset==='number'?height:width)*2+'px;left:'+x+'px;top:'+y+'px;'+
    'transform:translate(-50%,-60%) scale('+(mirror?-.5:.5)+',.5);'+
    'background:'+background+' no-repeat;filter:brightness(var(--light,.94)) saturate(1.13) contrast(1.21) drop-shadow(4px 6px 3px #21180699)');
}

// Anchored tower crane above the footprint. An upgrade keeps the previous
// building visible until the saved job settles, including after a reload.
function construction(parent,occupied){
  if(!occupied){
    detail(parent,'lotFoundation','width:86px;height:60px;left:-43px;top:-30px;transform:rotate(-12deg) skewX(21deg);background:repeating-linear-gradient(90deg,#0000 0 19px,#cfc6b2 19px 22px),repeating-linear-gradient(#8d785d 0 15px,#dbd3be 15px 18px);border:3px solid #bfb5a2;box-shadow:6px 8px 6px #1b11075c');
  }
  const crane=detail(parent,'lotCrane','left:16px;top:-96px;width:1px;height:1px;filter:drop-shadow(2px 3px 1px #21170a80)');
  crane.innerHTML=`<svg viewBox="0 0 116 137" width="116" height="137" style="position:absolute;left:-73px;top:-18px">
    <path d="M69 35L73 3L80 35M2 26L73 3L109 26M13 34V70" stroke="#59432a" stroke-width="1.4" fill="none"/>
    <path d="M68 122V27H78V122Z M2 26H109V35H2Z" fill="#b16a1d" stroke="#633c15" stroke-width="1.6"/>
    <path d="M69 121V35H77V121M3 27H108V34H3ZM4 34l8-7 8 7 8-7 8 7 8-7 8 7 8-7 8 7 8-7 8 7 8-7 8 7
      M69 36l8 9-8 9 8 9-8 9 8 9-8 9 8 9-8 9 8 9" fill="none" stroke="#ffbf35" stroke-width="1.8"/>
    <path d="M56 34H69V48H56Z" fill="#32465a" stroke="#ffd472" stroke-width="2"/>
    <path d="M95 31H110V42H95Z M10 68H16V74H10Z" fill="#5a5245"/>
  </svg>`;
}

const annex=['hall_1','munitions_1','lab_1','farm_1','industry_1','mine_1','steelmill_1','hall_1','hospital_1'];
const regional=new Set(['andes','brazil','china','east','guinea','highland','india','japan','korea','maghreb','med','mexico','north','pacific','persia','sahel','southeast','steppe']);

// Keep regional outbuildings on the back edge of the two landscaped
// production yards. The middle stays clear for the existing landmark,
// the foreground for upgrade wings. No decorative sites enter the save.
function outbuildings(root,q,plan,region){
  const prefix=regional.has(region)?region+'_':'';
  let state=Math.imul((q.id??0)+27,0x45d9f3b);
  const roll=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state*n/4294967296);};
  const farms=['farm_1','town_1','farm_1'];
  const mills=['industry_1','town_1','infra_1'];
  for(const i of [4,5]){
    const [cx,cy]=plan.sites[i];
    const first=roll(2)?1:-1;
    const count=roll(3)?1:2;
    for(let k=0;k<count;k++){
      const side=k?-first:first;
      const size=49+roll(25);
      const x=cx+side*(66+roll(19)),y=cy-32-roll(14);
      if(x<size/2||x>1536-size/2||y<size*.66)continue;
      if(plan.sites.some(([u,v],j)=>j!==i&&Math.abs(x-u)<126&&Math.abs(y-v)<100))continue;
      const group=detail(root,'lotOutbuilding','left:'+x+'px;top:'+y+'px');
      const style=(i===4?farms:mills)[roll(3)];
      building(group,prefix+style,0,0,size,side<0);
    }
  }
}

// A small copy of the unfiltered aerial provides the local aggregate color,
// sun direction and exposure. No pixel reads are needed while panning.
export function sampleScene(survey){
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(survey,0,0,384,256);
  return ctx.getImageData(0,0,384,256).data;
}

function lightAt(pixels,p,mirror){
  if(!pixels)return {stone:'#998c78',light:.95,side:1};
  const x=(mirror?1536-p.x:p.x)/4,y=p.y/4;
  const rgb=[0,0,0];
  let left=0,right=0;
  for(let i=0;i<100;i++){
    const a=i*Math.PI/50;
    const u=Math.round(x+.11*p.w*Math.cos(a)),v=Math.round(y+.11*p.h*Math.sin(a));
    const k=4*(Math.max(0,Math.min(255,v))*384+Math.max(0,Math.min(383,u)));
    for(let c=0;c<3;c++)rgb[c]+=pixels[k+c]/100;
    if(u<x)left+=pixels[k+1];else right+=pixels[k+1];
  }
  const light=Math.min(1.14,Math.max(.82,.68+rgb[1]/410));
  const stone='rgb('+rgb.map(c=>Math.round(c*.74+39)).join(',')+')';
  return {stone,light,side:(left>right?1:-1)*(mirror?-1:1)};
}

export function workStage(job,now=Date.now()){
  if(!job)return 0;
  const remaining=(job.end-now)/(job.seconds*1000);
  return remaining>.66?1:remaining>.3?2:3;
}

const landscaping={estates:[0,8],old:[1,7],dunes:[2,6],snow:[3],orient:[4],warm:[5]};
function yard(el,kit,index,stone,side,mirror){
  const variants=landscaping[kit];
  const i=variants[index%variants.length];
  // Backfill the dig before placing the street edge and the occupied wings.
  detail(el,'lotFill','left:-50%;top:-50%;width:100%;height:100%;background:'+stone+
    ';mask-image:radial-gradient(ellipse closest-side,#000 82%,transparent 100%)');
  const pad=detail(el,'lotYard','left:-100%;top:-128%;width:200%;height:236%;'+
    'transform:scale('+(mirror?-.5:.5)+',.5);background:url("assets/estates/yards.webp") '+(i%3*50)+'% '+(Math.floor(i/3)*50)+'% / 300% 300% no-repeat;'+
    'filter:brightness(var(--light)) contrast(1.08) drop-shadow(3px 5px 3px #2119068c)');
  detail(pad,'lotShade','left:'+((side>0)!==mirror?9:3)+'%;top:8%;width:88%;height:84%;border-radius:50%;'+
    'background:radial-gradient(ellipse closest-side,#181608af 48%,transparent)');
}

function complex(el,p,id,level,wing,mirror){
  const {w,h}=p;
  // Build in the front court first so the main roof cannot hide the first upgrade.
  const size=.69+level*.051;
  const depth=Math.min(h*1.49,w*.60);
  for(let i=4;i<=level;i++){
    building(el,wing,(i===4?1:-1)*w*.29,-h*.30,w*.305,i===5);
  }
  building(el,id,0,h*.026,w*size,mirror,depth*size);
  for(let i=2;i<=Math.min(level,3);i++){
    building(el,wing,(i===2?1:-1)*w*.295,h*.25,w*.245,i===3);
  }
}

export function lotArt(layer,city,q,plan,pixels,stage){
  layer.style.pointerEvents='none';
  layer.setAttribute('aria-hidden','true');
  const fragment=document.createDocumentFragment();
  const region=family(q);
  const path=plan.kit==='estates'?'estates':'estates/'+plan.kit;
  layer.style.setProperty('--estate','url("assets/'+path+'.webp")');
  outbuildings(fragment,q,plan,region);
  if(city.capital){
    // Each original national seat retains its own pair of civic wings under occupation.
    const [x,y]=plan.sites[0],prefix=regional.has(region)?region+'_':'';
    const code=[...q.c].reduce((n,c)=>n*26+c.charCodeAt(0)-65,0);
    const group=detail(fragment,'nationalCampus','left:'+x+'px;top:'+y+'px;z-index:'+Math.round(y+1));
    for(const side of [-1,1]){
      const k=side<0?code:Math.floor(code/26);
      const type=['hall_1','town_1','capital_1'][k%3];
      const width=68+k%26;
      building(group,prefix+type,side*(108+k%12),20+k%21,width,side===1);
      building(group,prefix+'hall_1',side*(89+k%16),-35-k%14,54+code%16,side===1);
    }
  }
  for(const [kind,work] of Object.entries(city.works||{})){
    if(work.type==='trap')continue;
    const door=plan.doors?.[sectors.indexOf(kind)];
    if(!door)continue;
    const [x,y]=door,size=work.type==='fortress'?121:work.type==='block'?68:67+9*(work.tier||1);
    detail(fragment,'fieldWork '+work.type,'width:'+size+'px;left:'+x+'px;top:'+y+'px;z-index:1100;transform:translate(-50%,-55%)');
  }
  for(const [index,plot] of city.plots.entries()){
    const busy=city.job?.index===index;
    const original=!plan.parcels[index];
    if(!busy&&(!plot||original&&plot.level===1))continue;
    const [x,y]=plan.sites[index];
    const p=plan.parcels[index]||{x,y,w:index===0?280:202,h:index===0?142:100,angle:0};
    const {w,h}=p;
    const {stone,light,side}=lightAt(pixels,p,plan.mirror);
    const marker=detail(fragment,'lotBuilding','width:'+w+'px;height:'+h+'px;left:'+(x-w/2)+'px;top:'+(y-h/2)+'px;z-index:'+Math.round(y)+';--light:'+light);
    const el=detail(marker,'lotAnchor','left:50%;top:50%;width:100%;height:100%;transform-origin:0 0;transform:skewY('+p.angle+'deg)');
    const level=plot?.level||0,id=plot?.id??city.job.id;
    marker.dataset.lotIndex=index;
    marker.dataset.level=level;
    marker.dataset.building=id;
    const wing=regional.has(region)&&[0,3,4,7].includes(id)?region+'_'+annex[id]:annex[id];
    if(original){
      // Preserve the painted landmark and extend only its courtyard.
      for(let i=2;i<=level;i++){
        const outer=i<4;
        const sign=i%2?-1:1;
        building(el,outer?wing:id,sign*w*(outer ? .34 : .17),h*(outer ? .23 : .34),w*.236,sign<0);
      }
    }else{
      yard(el,plan.kit,index,stone,side,plan.mirror);
      if(plot)complex(el,p,id,level,wing,plan.mirror);
    }
    if(busy){
      marker.dataset.stage=stage;
      if(!plot&&stage>=2){
        const shell=detail(el,'lotShell','width:100%;height:100%;clip-path:inset(0 0 0 0);left:-50%;top:-65%;filter:saturate(.52)');
        const anchor=detail(shell,'lotFrame','left:50%;top:65%');
        building(anchor,id,0,0,w*.75,plan.mirror,Math.min(w*.45,h*1.12));
        shell.style.clipPath='inset('+(stage===2?54:26)+'% 0 0 0)';
      }
      const crane=detail(el,'lotWorks','transform-origin:0 0;transform:scale('+Math.min(w/135,h/74,1.45)+')');
      construction(crane,!!plot||stage>=2);
    }
  }
  layer.replaceChildren(fragment);
}
