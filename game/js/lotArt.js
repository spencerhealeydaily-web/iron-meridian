// Only active fortifications need a separate layer above the aerial scene.
import {sectors} from './strongpoints.js';

function detail(parent,className,css){
  const el=document.createElement('div');
  el.className=className;
  el.style.cssText='position:absolute;pointer-events:none;'+css;
  parent.append(el);
  return el;
}

// A small copy of the unfiltered aerial provides the local color and exposure. No pixel reads are needed while panning.
export function sampleScene(survey){
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(survey,0,0,384,256);
  return ctx.getImageData(0,0,384,256).data;
}

function lightAt(pixels,p,mirror){
  if(!pixels)return {light:1,warmth:0};
  // Sample the existing street around the excavation, not its orange soil.
  // Trim highlights and deep shadows to keep isolated trees from darkening a block.
  const x=(mirror?1536-p.x:p.x)/4,y=p.y/4;
  const values=[];
  for(let i=0;i<96;i++){
    const a=i*Math.PI/48;
    const u=Math.round(x+.133*p.w*Math.cos(a)),v=Math.round(y+.14*p.h*Math.sin(a));
    const k=4*(Math.max(0,Math.min(255,v))*384+Math.max(0,Math.min(383,u)));
    values.push([pixels[k+1],pixels[k]-pixels[k+2]]);
  }
  const mid=values.sort((a,b)=>a[0]-b[0]).slice(16,80);
  const mean=i=>mid.reduce((sum,v)=>sum+v[i],0)/mid.length;
  return {light:Math.min(1.13,Math.max(.78,.66+mean(0)/350)),
    warmth:Math.min(.16,Math.max(0,(mean(1)-10)/240))};
}

export function lotArt(layer,city,q,plan,pixels){
  layer.style.pointerEvents='none';
  layer.setAttribute('aria-hidden','true');
  const fragment=document.createDocumentFragment();
  for(const [kind,work] of Object.entries(city.works||{})){
    if(work.type==='trap')continue;
    const door=plan.doors?.[sectors.indexOf(kind)];
    if(!door)continue;
    const [x,y]=door,size=work.type==='fortress'?126:work.type==='block'?53:49+8*(work.tier||1);
    const {light,warmth}=lightAt(pixels,{x,y,w:size,h:size*.64},plan.mirror);
    detail(fragment,'fieldWork '+work.type,'width:'+size+'px;left:'+x+'px;top:'+y+'px;z-index:1100;'+
      'filter:brightness('+light+') sepia('+warmth+') drop-shadow(3px 4px 2px #241d1399);'+
      'transform:translate(-50%,-55%)'+(plan.mirror?' scaleX(-1)':''));
  }
  layer.replaceChildren(fragment);
}
