// NASA GIBS geographic WMTS, 512 pixels per tile. Reproject horizontal
// strips into the same Natural Earth coordinates as the campaign polygons.
import {earthToLL,llToEarth} from './globe.js';
const root='https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/';
const blue='BlueMarble_ShadedRelief_Bathymetry/default/500m/';
const landsat='Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual/default/2000-12-01/31.25m/';
function acquire(map,url,mask){
  const store=map.imagery??=new Map();
  let item=store.get(url);
  if(item && (!item.retry||item.retry>Date.now())){
    store.delete(url);store.set(url,item);return item.tile;
  }
  if((map.pendingImages||0)>=8)return;
  const img=new Image();
  item={};store.set(url,item);map.pendingImages=(map.pendingImages||0)+1;
  function ready(){
    map.pendingImages--;
    if(!item.tile)item.retry=Date.now()+120000;
    while(store.size>96)store.delete(store.keys().next().value);
    if(!map.imageTimer)map.imageTimer=setTimeout(()=>{
      map.imageTimer=null;map.cacheOk=false;map.dirty=true;map._detDirty=true;
    },220);
  }
  img.crossOrigin='anonymous';
  img.onerror=ready;
  img.onload=()=>{
    try {
      if(!mask){item.tile=img;return;}
      // WELD represents missing coverage and ocean as black.
      const tile=document.createElement('canvas');tile.width=tile.height=512;
      const c=tile.getContext('2d');c.drawImage(img,0,0);
      const pixels=c.getImageData(0,0,512,512),v=pixels.data;
      for(let i=0;i<v.length;i+=4)if(Math.max(v[i],v[i+1],v[i+2])<10)v[i+3]=0;
      c.putImageData(pixels,0,0);item.tile=tile;
    }finally{ready();}
  };
  img.src=url;
}
const address=(z,x,y)=>root+(z>7?landsat:blue)+z+'/'+y+'/'+x+'.jpeg';
// Reuse imagery already in memory during wheel and pinch gestures. No
// additional downloads for fallback layers, including on a slow connection.
function cachedRegion(map,z,x,y){
  for(let parent=z-1;parent>=4;parent--){
    const d=2**(z-parent);
    const item=map.imagery.get(address(parent,Math.floor(x/d),Math.floor(y/d)));
    if(item?.tile)return [item.tile,(x%d)*512/d,(y%d)*512/d,512/d];
  }
}
function projectRegion(ctx,lat,lon,step,[tile,sx,sy,size]){
    for(let i=0;i<512;i+=32){
      const a=lat-step*i/512,b=a-step/16;
      const [x0,y0]=llToEarth(lon,a),[x1,y1]=llToEarth(lon,b);
      const width=llToEarth(lon+step,(a+b)/2)[0]-llToEarth(lon,(a+b)/2)[0];
      ctx.save();ctx.transform(width/512,0,(x1-x0)/32,(y1-y0)/32,x0,y0);
      ctx.drawImage(tile,sx,sy+i*size/512,size,size/16,0,0,512.45,32.45);ctx.restore();
    }
}
export function satellite(map,ctx,k,[left,top,right,bottom]){
  if(k<2.1)return;
  const z=Math.min(11,Math.max(4,Math.round(Math.log2(k*6.5))));
  const step=288/2**z;
  const north=Math.min(90,earthToLL(2000,Math.max(0,top))[1]);
  const south=Math.max(-90,earthToLL(2000,Math.min(2080,bottom))[1]);
  const tiles=[];
  for(let y=Math.max(0,Math.floor((90-north)/step));y*step<90-south;y++){
    const lat=90-y*step;
    const xs=[lat,Math.max(-90,lat-step),Math.max(lat-step,Math.min(0,lat))].flatMap(a=>{
      const w=llToEarth(180,a)[0]-2000;
      return [left,right].map(x=>180*(x-2000)/w);
    });
    for(let x=Math.max(0,Math.floor((180+Math.min(...xs))/step));x*step<Math.min(360,180+Math.max(...xs));x++){
      const lon=x*step-180,[u,v]=llToEarth(lon+step/2,lat-step/2);
      tiles.push({x,y,lat,lon,dist:Math.hypot(u-(left+right)/2,v-(top+bottom)/2)});
    }
  }
  ctx.save();ctx.imageSmoothingEnabled=true;
  let drawn=0;
  for(const {x,y,lat,lon} of tiles.sort((a,b)=>a.dist-b.dist).slice(0,76)){
    const exact=acquire(map,address(z,x,y),z>7);
    const region=exact?[exact,0,0,512]:cachedRegion(map,z,x,y);
    if(region)projectRegion(ctx,lat,lon,step,region);
    if(exact){drawn++;continue;}
    // Zooming out can leave only the four finer quadrants in the cache.
    if(z<11)for(let j=0;j<2;j++)for(let i=0;i<2;i++){
      const child=map.imagery.get(address(z+1,x*2+i,y*2+j))?.tile;
      if(child)projectRegion(ctx,lat-j*step/2,lon+i*step/2,step/2,[child,0,0,512]);
    }
  }
  ctx.restore();
  if(drawn)map.satelliteLevel=z;
}
