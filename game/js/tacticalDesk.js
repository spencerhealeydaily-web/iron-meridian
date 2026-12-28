import {earthToLL} from './globe.js';

export function tacticalDesk(map){
  const bar=document.createElement('nav'),key=document.createElement('aside');
  bar.id='wallControls';bar.setAttribute('aria-label','Tactical map layers');
  key.id='wallKey';key.setAttribute('aria-label','Contact key');
  const layers=map.wallLayers??={terrain:true,cities:true,goals:true,bases:true};
  bar.innerHTML='<strong>Iron Meridian</strong><b></b>';
  for(const [id,label] of Object.entries({terrain:'Terrain',cities:'Cities',goals:'Objectives',bases:'Bases'})){
    const button=document.createElement('button');
    button.textContent=label;button.dataset.layer=id;
    button.setAttribute('aria-pressed',String(layers[id]));
    button.onclick=()=>{
      layers[id]=!layers[id];
      button.setAttribute('aria-pressed',String(layers[id]));
      map.invalidate();
    };
    bar.append(button);
  }
  key.innerHTML='<span>Own</span><span>Hostile</span><span>Mixed</span><span>Other</span>';
  const coord=document.createElement('output');
  coord.id='wallPosition';coord.setAttribute('aria-live','off');
  const position=(x,y)=>{
    const [a,b]=map.toWorld(x,y),w=map.G.W.w;
    const [lon,lat]=earthToLL((a%w+w)%w,b);
    coord.textContent=Math.abs(lat)<=90&&Math.abs(lon)<=180?
      Math.abs(lat).toFixed(2)+'°'+(lat<0?'S':'N')+'   '+Math.abs(lon).toFixed(2)+'°'+(lon<0?'W':'E'):'Outside projection';
  };
  const title=bar.querySelector('b');
  const update=()=>{
    const hit=map.pick(map.vw/2,map.vh/2);
    const p=hit.prov??hit.army?.loc??hit.battle;
    const name=map.cam.k<1.6?'World':map.G.W.provinces[p]?.n||'Tactical map';
    if(title.textContent!==name)title.textContent=name;
  };
  const timer=setInterval(update,350);update();
  const move=e=>position(e.offsetX,e.offsetY);
  map.cv.addEventListener('pointermove',move);
  document.querySelector('#res').after(bar);
  document.body.append(key,coord);
  position(map.vw/2,map.vh/2);
  return ()=>{clearInterval(timer);map.cv.removeEventListener('pointermove',move);bar.remove();key.remove();coord.remove();};
}
