// Aerial annexes live in survey coordinates, so they remain part of the
// landscape when the camera pans or zooms, including without WebGL.
import {sectors} from './strongpoints.js';

function detail(parent,className,css){
  const el=document.createElement('div');
  el.className=className;
  el.style.cssText='position:absolute;pointer-events:none;'+css;
  parent.append(el);
  return el;
}

// Each cell is an oblique view of an entire block, including its street
// edge. Feather just the perimeter, keeping roofs and facades fully opaque.
function building(parent,id,x,y,width,mirror,height){
  const frame=detail(parent,'lotStructure',
    'width:'+width+'px;height:'+height+'px;left:'+x+'px;top:'+y+'px;'+
    'transform:translate(-50%,-55%)'+(mirror?' scaleX(-1)':''));
  const cell=detail(frame,'blockPhoto','inset:0');
  cell.style.backgroundPosition=(id%3*50)+'% '+(Math.floor(id/3)*50)+'%';
  return frame;
}

// Each upgrade is a single detached wing at the same scale as nearby
// structures. Keep the window size consistent across tiers.
const localStyle={estates:0,old:1,dunes:2,orient:3,warm:4,snow:5};
function annex(parent,kind,x,y,width,mirror){
  const wing=detail(parent,'lotStructure annex',
    'width:'+width+'px;height:'+width*.62+'px;left:'+x+'px;top:'+y+'px;'+
    'transform:translate(-50%,-54%)'+(mirror?' scaleX(-1)':''));
  wing.style.backgroundPosition=kind%3*50+'% '+Math.floor(kind/3)*50+'%';
}

// Keep regional outbuildings on the back edge of the two landscaped
// production yards. The middle stays clear for the existing landmark,
// the foreground for upgrade wings. No decorative sites enter the save.
function outbuildings(root,q,plan){
  let state=Math.imul((q.id??0)+27,0x45d9f3b);
  const roll=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state*n/4294967296);};
  const farms=[7,localStyle[plan.kit],7];
  const mills=[6,localStyle[plan.kit],6];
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
      annex(group,style,0,0,size,side<0);
    }
  }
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

export function workStage(job,now=Date.now()){
  if(!job)return 0;
  const remaining=(job.end-now)/(job.seconds*1000);
  return remaining>.66?1:remaining>.3?2:3;
}

// Smaller service buildings on the same block. The largest structure grows
// towards the rear with each upgrade, leaving the approach road visible.
function wingStyle(id,tier,kit){
  if(id===0&&tier>=4)return 8;
  if(id===8)return 8;
  if(id===3)return tier%2?localStyle[kit]:7;
  if(id>=4&&id<=6)return tier===3?localStyle[kit]:6;
  if(id===2)return tier%2?6:8;
  return localStyle[kit];
}
function complex(el,p,id,level,plan){
  const {mirror,kit}=plan;
  const {w,h}=p;
  const width=w*(1.02+(level-1)*.035);
  const depth=Math.min(width*.79,h*(1.31+(level-1)*.068));
  const yard=detail(el,'lotYard','inset:0');
  const wing=i=>{
    const side=(i%2?1:-1)*(mirror?-1:1);
    annex(yard,wingStyle(id,i,kit),side*w*.34,(i<4 ? .31 : -.70)*h,Math.min(w*.335,h*.85),side<0);
  };
  for(let i=4;i<=level;i++)wing(i);
  building(yard,id,0,-(level-1)*h*.022,width,mirror,depth);
  for(let i=2;i<=Math.min(level,3);i++)wing(i);
}

export function lotArt(layer,city,q,plan,pixels,stage){
  layer.style.pointerEvents='none';
  layer.setAttribute('aria-hidden','true');
  const fragment=document.createDocumentFragment();
  layer.style.setProperty('--block-photo','url("assets/blocks/'+plan.kit+'.webp")');
  outbuildings(fragment,q,plan);
  if(city.capital){
    // Each original national seat retains its own pair of civic wings under occupation.
    const [x,y]=plan.sites[0];
    const code=[...q.c].reduce((n,c)=>n*26+c.charCodeAt(0)-65,0);
    const group=detail(fragment,'nationalCampus','left:'+x+'px;top:'+y+'px;z-index:'+Math.round(y+1));
    for(const side of [-1,1]){
      const k=side<0?code:Math.floor(code/26);
      const type=localStyle[plan.kit];
      const width=68+k%26;
      annex(group,type,side*(108+k%12),20+k%21,width,side===1);
      annex(group,8,side*(89+k%16),-35-k%14,54+code%16,side===1);
    }
  }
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
  for(const [index,plot] of city.plots.entries()){
    const busy=city.job?.index===index;
    const original=!plan.parcels[index];
    if(!busy&&(!plot||original&&plot.level===1))continue;
    const [x,y]=plan.sites[index];
    const p=plan.parcels[index]||{x,y,w:index===0?280:202,h:index===0?142:100,angle:0};
    const {w,h}=p;
    const {warmth,light}=lightAt(pixels,p,plan.mirror);
    const marker=detail(fragment,'lotBuilding','width:'+w+'px;height:'+h+'px;left:'+(x-w/2)+'px;top:'+(y-h/2)+'px;z-index:'+Math.round(y)+';--light:'+light+';--warmth:'+warmth);
    const el=detail(marker,'lotAnchor','left:50%;top:50%;width:100%;height:100%;transform-origin:0 0;transform:skewY('+p.angle+'deg)');
    const level=plot?.level||0,id=plot?.id??city.job.id;
    marker.dataset.lotIndex=index;
    marker.dataset.level=level;
    marker.dataset.building=id;
    if(original){
      // Keep the surveyed Capitol, farm or sawmill intact.
      for(let i=2;i<=level;i++){
        const sign=i%2?-1:1;
        annex(el,wingStyle(id,i,plan.kit),sign*w*(i<4 ? .34 : .19),h*(i<4 ? .21 : .36),w*(i<4 ? .27 : .18),sign<0);
      }
    }else if(plot)complex(el,p,id,level,plan);
    if(busy){
      marker.dataset.stage=stage;
      // The construction photo includes its own equipment and ground shadows.
      const scale=plot ? .54 : 1.08;
      const site=building(el,0,plot?w*.23:0,plot?h*.12:0,w*scale,plan.mirror,Math.min(w*.66,h*1.38)*scale);
      site.classList.add('lotCrane');
      if(!plot&&stage>=2){
        const shell=building(el,id,0,0,w*1.04,plan.mirror,Math.min(w*.68,h*1.35));
        shell.classList.add('lotShell');
        shell.style.clipPath='inset('+(stage===2?54:26)+'% 0 0 0)';
      }
    }
  }
  layer.replaceChildren(fragment);
}
