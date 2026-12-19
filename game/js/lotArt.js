// Aerial annexes live in survey coordinates, so they remain part of the
// landscape when the camera pans or zooms, including without WebGL.
import {family} from './architecture.js';

function detail(parent,className,css){
  const el=document.createElement('div');
  el.className=className;
  el.style.cssText='position:absolute;pointer-events:none;'+css;
  parent.append(el);
  return el;
}

function building(parent,asset,x,y,width,mirror=false){
  const background=typeof asset==='number'
    ? 'url("assets/estates.webp") '+(asset%3*50)+'% '+(Math.floor(asset/3)*50)+'% / 300% 300%'
    : 'url("assets/districts/'+asset+'.webp") center bottom / contain';
  return detail(parent,'lotStructure',
    'width:'+width+'px;height:'+(typeof asset==='number'?width*2/3:width)+'px;left:'+x+'px;top:'+y+'px;'+
    'transform:translate(-50%,-60%) scale('+(mirror?-1:1)+',.83);'+
    'background:'+background+' no-repeat;filter:brightness(.9) saturate(.93) drop-shadow(4px 6px 3px #291a0b85)');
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

export function lotArt(layer,city,q,plan){
  layer.style.pointerEvents='none';
  layer.setAttribute('aria-hidden','true');
  const fragment=document.createDocumentFragment();
  const region=family(q);
  outbuildings(fragment,q,plan,region);
  for(const [index,plot] of city.plots.entries()){
    const busy=city.job?.index===index;
    const original=index===0||index===4||index===5;
    if(!busy&&(!plot||original&&plot.level===1))continue;
    const [x,y]=plan.sites[index];
    const marker=detail(fragment,'lotBuilding','width:140px;height:100px;left:'+(x-70)+'px;top:'+(y-50)+'px;z-index:'+Math.round(y));
    const el=detail(marker,'lotAnchor','left:70px;top:50px');
    const level=plot?.level||0,id=plot?.id??city.job.id;
    marker.dataset.lotIndex=index;
    marker.dataset.level=level;
    marker.dataset.building=id;
    const wing=regional.has(region)&&[0,3,4,7].includes(id)?region+'_'+annex[id]:annex[id];
    if(original){
      // Keep each province's own palace, farm and mill as the centerpiece.
      // Extend the visible complex along its nearer edge with every upgrade.
      const offset=index===0?102:73;
      if(level>=2)building(el,wing,offset,38,52+9*level);
      if(level>=3)building(el,wing,-offset,38,48+9*level,true);
      if(level>=4)building(el,id,offset*.54,63,64+level*5);
      if(level>=5)building(el,id,-offset*.54,63,89,true);
    }else if(plot){
      const size=135+level*16;
      // Directional contact shadow grounds the wings and the main structure.
      detail(el,'lotShade','width:165px;height:93px;left:-80px;top:-42px;background:radial-gradient(ellipse,#281b0ac4,transparent 68%)');
      if(level>=2)building(el,wing,57,-30,45+level*7);
      if(level>=3)building(el,wing,-58,-30,42+level*7,true);
      building(el,id,0,4,size);
      if(level>=4)building(el,wing,-48,29,56,true);
      if(level>=5)building(el,wing,48,29,57);
    }
    if(busy)construction(el,!!plot);
  }
  layer.replaceChildren(fragment);
}
