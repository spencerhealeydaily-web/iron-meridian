import {network,onFoot,closedStreetLinks} from './streets.js';
import {mirrorScene} from './regionArt.js';

import {aerialPlan,terrainType,surveyURL} from './aerialPlans.js';
import {cityLight} from './cityLight.js';
import {citySurfaces} from './citySurfaces.js';
import * as T from '../vendor/three.js';
import {blocks} from './cityBlocks.js';

export function cityCamera(panel,q,city,onProject,getTarget){
  const ground=panel.querySelector('.ground'),scene=ground.querySelector('.townscene');
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{antialias:true,alpha:true});
  const info=context?.getExtension('WEBGL_debug_renderer_info');
  const software=info && /swiftshader|llvmpipe/i.test(context.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const renderer=context&&new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});

  if(renderer)Object.assign(renderer.shadowMap,{enabled:true,type:T.PCFSoftShadowMap,autoUpdate:false});
  else ground.classList.add('noGPU');
  const light=renderer&&cityLight(renderer,software);
  const world=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,700);
  world.background=new T.Color('#b9cccb');
  world.add(new T.HemisphereLight('#c4daff','#b69b80',1.38));
  const sun=new T.DirectionalLight('#ffe6c2',3.6);
  sun.position.set(-89,68,24);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-104,right:104,top:104,bottom:-104,near:1,far:260});
  sun.shadow.camera.updateProjectionMatrix();
  const resolution=software?1536:Math.min(3072,renderer?.capabilities.maxTextureSize||1024);sun.shadow.mapSize.set(resolution,resolution);sun.shadow.normalBias=.085;
  world.add(sun);
  const model=new T.Group();world.add(model);
  const type=terrainType(q),mirror=mirrorScene(q),plan=aerialPlan(type,mirror);
  const lanes=network(plan);
  plan.streets=lanes.roads;
  plan.alleys=lanes.alleys;
  plan.doors=lanes.doors;
  const styleSeed=Math.imul(q.id+17,2654435761)>>>0;
  const grade=styleSeed%13;
  const survey=new Image();
  survey.className='survey';survey.alt='';survey.draggable=false;
  survey.src=surveyURL(type);
  ground.style.setProperty('--terrain','url("'+survey.src+'")');
  const grid=plan.sites.map(([u,v])=>[(u-768)/144,(v-512)/96]);
  const vec=new T.Vector3();
  let aerial=true;
  const sky=world.background;
  const aerialAngle=Math.asin(2/3);
  const pixel=([u,v])=>[w/2+((u-768)/6-x)*scale,h/2+((v-512)/6-z*2/3)*scale];
  const streetPath=(a,b,army)=>(lanes.route(a,b,onFoot(army),closedStreetLinks(lanes,city.works))?.path||[]).map(([u,v])=>project([(u-768)/144,(v-512)/96]));
  const pins=Array.from(scene.querySelectorAll('[data-plot]'));
  // No ambient traffic or dynamic building layers. The optional 3D inspection
  // uses the same fixed building types at all levels.

  let angle=0,tilt=aerialAngle,zoom=1,x=0,z=0,w,h,scale,last='',frame,dirty=true;
  let surfaces;
  const materials=()=>surfaces??=citySurfaces(q.n==='Texas'||q.t?.lc?.[4]>38,()=>{renderer.shadowMap.needsUpdate=dirty=true;});
  const project=([i,j])=>{
    vec.set(i*24,0,j*24).project(camera);
    return [(1+vec.x)*w/2,(1-vec.y)*h/2];
  };
  function position(){
    if(aerial){
      const fit=panel.classList.contains('tactical')?h/1024:Math.min(Math.max(w/1536,h/1024),h/872);
      scale=6*fit*zoom;
      const dx=Math.max(0,128-w/scale/2),dz=Math.max(0,128-h/scale*.75);
      x=T.MathUtils.clamp(x,-dx,dx);z=T.MathUtils.clamp(z,-dz,dz);
      const [l,t]=pixel([0,0]);
      survey.style.cssText='left:'+l+'px;top:'+t+'px;width:'+256*scale+'px;height:'+1024*scale/6+'px';
      survey.style.transform=mirror?'scaleX(-1)':'';
      survey.style.filter='saturate('+(.87+grade*.022)+') brightness('+(.95+((styleSeed>>8)&7)*.014)+')';
    }else scale=Math.max(2.1,Math.min(w/235,h/174))*zoom;
    Object.assign(camera,{left:-w/(2*scale),right:w/(2*scale),bottom:-h/(2*scale),top:h/(2*scale)});
    camera.position.set(x+220*Math.sin(angle),220*Math.tan(tilt),z+220*Math.cos(angle));
    camera.lookAt(x,0,z);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    for(const b of pins){
      const [u,v]=project(grid[+b.dataset.plot]);
      const idx=+b.dataset.plot;
      if(aerial){
        const [a,d]=idx===0?[240,164]:idx===12?[152,76]:[plan.parcels[idx].w,plan.parcels[idx].h*1.16];
        const [dx,dy]=pixel(lanes.doors[idx]);
        b.style.setProperty('--front-x',(dx-u)+'px');
        b.style.setProperty('--front-y',(dy-v)+'px');
        b.style.setProperty('--unit-scale',Math.max(.75,Math.min(1.8,scale/5)).toFixed(2));
        b.style.width=Math.max(42,a*scale/6)+'px';
        b.style.height=Math.max(38,d*scale/6)+'px';
      }else{b.style.width='';b.style.height='';}
      b.style.left=u+'px';b.style.top=v+'px';b.style.zIndex=Math.max(3,Math.round(v+50));
    }
    onProject(project,w,h,streetPath);dirty=true;update();
    panel.dataset.zoom=zoom.toFixed(2);
  }
  function resize(){
    w=ground.clientWidth;h=ground.clientHeight;if(!w||!h)return;
    // Bound depth, multisample and lighting buffers on high-DPI screens.
    const ratio=Math.min(devicePixelRatio,1.55,Math.sqrt(3200000/(w*h)));
    renderer?.setDrawingBufferSize(w,h,ratio);
    canvas.style.width=w+'px';canvas.style.height=h+'px';position();
  }
  function dispose(group){
    for(const child of [...group.children]){
      child.geometry.dispose();child.material.dispose();child.dispose();group.remove(child);
    }
  }
  function draw(){
    frame=null;
    if(!panel.isConnected||panel.hidden||aerial||!dirty)return;
    dirty=false;
    light.render(world,camera);
  }
  function update(){
    if(!renderer||aerial)return;
    const key=JSON.stringify([city.works,city.plots,city.hospitalTier]);
    if(key!==last){
      last=key;dispose(model);
      blocks(model,q,{capital:city.capital,plots:city.plots.map(x=>x.id===8?{...x,level:Math.max(x.level,city.hospitalTier||1)}:x),works:city.works},grid,materials(),false,plan);
      renderer.shadowMap.needsUpdate=dirty=true;
    }
    if(dirty&&!frame)frame=requestAnimationFrame(draw);
  }
  function pan(dx,dy){
    const a=dx/scale,b=dy/(scale*Math.sin(tilt));
    if(aerial){x-=a;z-=b;position();return;}
    x=T.MathUtils.clamp(x-a*Math.cos(angle)-b*Math.sin(angle),-132,132);
    z=T.MathUtils.clamp(z+a*Math.sin(angle)-b*Math.cos(angle),-132,132);
    position();
  }
  function magnify(f,u=w/2,v=h/2){
    const old=zoom;zoom=T.MathUtils.clamp(zoom*f,aerial?1:.75,7.5);
    position();pan((u-w/2)*(1-zoom/old),(v-h/2)*(1-zoom/old));
  }
  // Retain the same camera through the build/defend switch and focus changes.
  const controls=document.createElement('div');controls.className='cameraControls';
  const switcher=document.createElement('button');
  const reset=()=>{angle=aerial?0:Math.PI/4;tilt=aerial?aerialAngle:.63;zoom=1;x=z=0;};
  function view(useSurvey){
    aerial=useSurvey;
    ground.classList.toggle('fromAir',aerial);
    survey.hidden=!aerial;canvas.hidden=aerial;
    world.background=aerial?null:sky;
    switcher.textContent=aerial?'3D':'Air';
    switcher.setAttribute('aria-label',aerial?'Inspect 3D model':'Aerial view');
    for(const b of controls.querySelectorAll('.orbitOnly'))b.hidden=aerial;
    reset();resize();update();
  }
  switcher.onclick=e=>{e.stopPropagation();view(!aerial);};
  if(renderer)controls.append(switcher);
  for(const [label,title,fn] of [['+','Zoom in',()=>magnify(1.3)],['−','Zoom out',()=>magnify(1/1.3)],['↶','Rotate left',()=>angle-=Math.PI/4],['↷','Rotate right',()=>angle+=Math.PI/4],['Tilt','Change angle',()=>tilt=tilt>.75?.46:tilt+.19],['Fit','Reset camera',reset]]){
    const b=document.createElement('button');b.setAttribute('aria-label',title);b.textContent=label;if(['↶','↷','Tilt'].includes(label))b.className='orbitOnly';b.onclick=e=>{e.stopPropagation();if(label==='Fit')release();fn();position();};controls.append(b);
  }
  const follow=document.createElement('button');
  follow.hidden=true;follow.textContent='Follow';follow.dataset.camera='follow';
  let tracked=null;
  function release(){
    tracked=null;follow.textContent='Follow';follow.setAttribute('aria-pressed','false');
  }
  function track(target){
    follow.hidden=!target||!aerial||target.slot<0;
    if(follow.hidden||tracked!==target.id){release();return;}
    if(touch.size)return;
    const [u,v]=target.pixel||pixel(lanes.doors[target.slot]);
    if(Math.abs(u-w/2)+Math.abs(v-h/2)>1)pan(w/2-u,h/2-v);
  }
  follow.onclick=e=>{
    e.stopPropagation();
    const target=getTarget?.();
    if(!target||tracked!=null)return release();
    tracked=target.id;
    follow.textContent='#'+tracked+' ×';follow.setAttribute('aria-pressed','true');
    zoom=Math.max(zoom,2.2);position();track(getTarget());
  };
  controls.append(follow);
  panel.append(controls);ground.prepend(survey,canvas);ground.classList.add('threeCity');scene.style.zoom=1;
  const touch=new Map();
  const distance=()=>{const [a,b]=touch.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);};
  let moved=false,travel=0;
  ground.onwheel=e=>{e.preventDefault();e.stopPropagation();const r=ground.getBoundingClientRect();magnify(Math.exp(-e.deltaY*.0014),e.clientX-r.left,e.clientY-r.top);};
  ground.oncontextmenu=e=>e.preventDefault();
  ground.onpointerdown=e=>{
    if(!touch.size){travel=0;moved=false;}
    touch.set(e.pointerId,e);if(touch.size>1)moved=true;
    e.target.setPointerCapture(e.pointerId);
  };
  ground.onpointermove=e=>{
    const a=touch.get(e.pointerId);if(!a)return;
    const prev=touch.size===2?distance():0;touch.set(e.pointerId,e);
    const dx=e.clientX-a.clientX,dy=e.clientY-a.clientY;
    travel+=Math.hypot(dx,dy);if(travel<5&&!moved)return;
    moved=true;release();
    if(prev){
      const [one,two]=touch.values(),r=ground.getBoundingClientRect();
      magnify(distance()/prev,(one.clientX+two.clientX)/2-r.left,(one.clientY+two.clientY)/2-r.top);
    }
    else if(!aerial&&(e.buttons===2||e.shiftKey)){angle-=dx*.009;tilt=T.MathUtils.clamp(tilt+dy*.005,.42,1.15);position();}
    else pan(dx,dy);
  };
  ground.onpointerup=ground.onpointercancel=e=>touch.delete(e.pointerId);
  ground.addEventListener('click',e=>{
    if(moved && e.detail){e.stopPropagation();return;}
    if(e.target.closest('button'))return;
    const r=ground.getBoundingClientRect(),u=e.clientX-r.left,v=e.clientY-r.top;
    // Pick solid geometry at roof height as well as the ground label.
    const ray=new T.Raycaster();
    ray.setFromCamera({x:u/w*2-1,y:1-v/h*2},camera);
    const hit=ray.intersectObjects(model.children.filter(m=>!m.userData.leaves))[0]?.point;
    if(!hit)return;
    const idx=grid.findIndex(([i,j])=>Math.abs(i*24-hit.x)<10 && Math.abs(j*24-hit.z)<10);
    if(idx>=0&&!pins[idx].hidden&&(idx!==12||panel.classList.contains('tactical')))pins[idx].click();
  },true);
  survey.onerror=()=>{
    if(renderer)view(false);
    else {ground.classList.add('missingSurvey');survey.hidden=true;}
    switcher.hidden=true;
  };
  for(const b of pins)b.addEventListener('focus',()=>{
    if(!aerial||!b.matches(':focus-visible'))return;
    const [i,j]=grid[+b.dataset.plot], [u,v]=project([i,j]);
    if(u<20||u>w-20||v<20||v>h-20){x=i*24;z=j*24;position();}
  });
  view(true);
  return {resize,update,track,stop(){
    cancelAnimationFrame(frame);dispose(model);
    survey.onload=survey.onerror=null;light?.dispose();surfaces?.dispose();sun.shadow.dispose();renderer?.dispose();renderer?.forceContextLoss();
  }};
}
