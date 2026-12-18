import {cityLight} from './cityLight.js';
import {citySurfaces} from './citySurfaces.js';
import * as T from '../vendor/three.js';
import {blocks} from './cityBlocks.js';

export function cityCamera(panel,q,city,coords,onProject){
  const ground=panel.querySelector('.ground'),scene=ground.querySelector('.townscene');
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{antialias:true,alpha:false});
  if(!context)return;
  const info=context.getExtension('WEBGL_debug_renderer_info');
  const software=info && /swiftshader|llvmpipe/i.test(context.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true});

  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const light=cityLight(renderer,software);
  const world=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,700);
  world.background=new T.Color('#b9cccb');
  world.add(new T.HemisphereLight('#c4daff','#b69b80',1.38));
  const sun=new T.DirectionalLight('#ffe6c2',3.6);
  sun.position.set(-89,68,24);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-104,right:104,top:104,bottom:-104,near:1,far:260});
  sun.shadow.camera.updateProjectionMatrix();
  const resolution=software?1536:Math.min(3072,renderer.capabilities.maxTextureSize);sun.shadow.mapSize.set(resolution,resolution);sun.shadow.normalBias=.085;
  world.add(sun);
  const model=new T.Group();world.add(model);
  const grid=[...coords,[2,2]],vec=new T.Vector3();
  const pins=Array.from(scene.querySelectorAll('[data-plot]'));
  const traffic=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),1800);
  traffic.frustumCulled=false;traffic.receiveShadow=true;world.add(traffic);
  const dummy=new T.Object3D();
  function life(t){
    let n=0;
    function add(x,y,z,w,h,d,color){
      dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();
      traffic.setMatrixAt(n,dummy.matrix);traffic.setColorAt(n++,new T.Color(color));
    }
    if(panel.classList.contains('tactical')){
      for(const [j,pin] of pins.entries())for(const side of [-1,1]){
        if(!pin.querySelector(side<0?'.friendly':'.opposing'))continue;
        const x=grid[j][0]*24+side*6,z=grid[j][1]*24+5;
        const team=side<0?'#37cdbc':'#ec694f',uniform=side<0?'#526147':'#7b654c';
        add(x,.4,z,2.7,.74,4.6,'#222626');add(x,1.06,z,2.53,1.18,4.41,uniform);
        add(x,1.86,z,1.75,.6,2.28,uniform);add(x,1.76,z,1.9,.21,2.32,team);
        add(x-side*1.87,2,z,2.95,.18,.22,slate);
        for(let m=0;m<4;m++){
          const a=x+side*(m%2)*1.4,b=z-4-Math.floor(m/2)*1.4;
          for(const d of [-1,1])add(a+d*.14,.42,b,.19,.8,.26,slate);
          add(a,1.18,b,.58,.84,.44,uniform);add(a,1.6,b,.35,.34,.33,'#ae805d');
          add(a,1.83,b,.46,.24,.46,uniform);add(a,1.12,b,.61,.13,.49,team);
        }
      }
    }else{
    for(let i=0;i<24;i++){
      const u=(i*17+t*.005)%166-83,v=i%6*24-36+1.2;
      const x=i%2?u:v,z=i%2?v:-u;
      const paint=['#b14431','#ede7d9','#284663','#495152','#be8c42'][i%5];
      const car=(u,y,v,l,h,w,c)=>i%2?add(x+u,y,z+v,l,h,w,c):add(x+v,y,z-u,w,h,l,c);
      const rubber='#191b1f';
      car(.12,.057,0,4.23,.012,1.88,'#21252a');
      car(0,.36,0,3.86,.26,1.62,rubber);
      car(0,.71,0,4.14,.56,1.73,paint);
      car(-.19,1.19,0,2.42,.53,1.52,'#233847');
      car(-.21,1.49,0,2.12,.12,1.56,paint);
      car(.18,1.18,0,.15,.55,1.56,rubber);
      car(2.08,.58,0,.06,.22,1.26,slate);
      for(const side of [-1,1]){
        car(2.08,.81,.57*side,.07,.17,.45,'#fff9df');
        car(-2.08,.79,.61*side,.07,.18,.36,'#a72b18');
        for(const axle of [-1.34,1.34]){
          car(axle,.38,.82*side,.62,.64,.21,rubber);
          car(axle,.38,.94*side,.34,.34,.04,'#97999b');
        }
      }
    }
    for(let i=0;i<54;i++){
      const u=(i*27.2+t*.0013)%130-65,v=i%5*24-39.3;
      const x=i%2?u:v,z=i%2?v:-u,step=Math.sin(t*.008+i)*.17;
      for(let s of [-1,1])add(x+(i%2?step:.12)*s,.49,z+(i%2?.12:step)*s,.17,.81,.17,slate);
      add(x,1.2,z,.51,.72,.42,['#863639','#d08f40','#335676','#fff2dc'][i%4]);
      add(x,1.66,z,.28,.3,.28,'#bc8768');
      add(x,1.81,z,.29,.12,.29,'#36241c');
      for(const side of [-1,1])add(x+(i%2?-side*step:side*.29),1.14,z+(i%2?side*.29:-side*step),.12,.58,.12,slate);
    }
    }
    traffic.count=n;traffic.instanceMatrix.needsUpdate=true;
    if(traffic.instanceColor)traffic.instanceColor.needsUpdate=true;
  }
  const slate='#233039';
  let formation='',angle=Math.PI/4,tilt=.63,zoom=1,x=12,z=12,w,h,scale,last='',then=-Infinity,frame,dirty=true;
  const surfaces=citySurfaces(q.n==='Texas'||q.t?.lc?.[4]>38,()=>{renderer.shadowMap.needsUpdate=dirty=true;});
  const project=([i,j])=>{
    vec.set(i*24,0,j*24).project(camera);
    return [(1+vec.x)*w/2,(1-vec.y)*h/2];
  };
  function position(){
    scale=Math.max(3.5,Math.min(w/127,h/89))*zoom;
    Object.assign(camera,{left:-w/(2*scale),right:w/(2*scale),bottom:-h/(2*scale),top:h/(2*scale)});
    camera.position.set(x+220*Math.sin(angle),220*Math.tan(tilt),z+220*Math.cos(angle));
    camera.lookAt(x,0,z);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    for(const b of pins){
      const [u,v]=project(grid[+b.dataset.plot]);
      b.style.left=u+'px';b.style.top=v+'px';b.style.zIndex=Math.max(3,Math.round(v+50));
    }
    onProject(project,w,h);dirty=true;
    panel.dataset.zoom=zoom.toFixed(2);
  }
  function resize(){
    w=ground.clientWidth;h=ground.clientHeight;if(!w||!h)return;
    // Bound depth, multisample and lighting buffers on high-DPI screens.
    const ratio=Math.min(devicePixelRatio,1.55,Math.sqrt(3200000/(w*h)));
    renderer.setDrawingBufferSize(w,h,ratio);
    canvas.style.width=w+'px';canvas.style.height=h+'px';position();
  }
  function dispose(group){
    for(const child of [...group.children]){
      child.geometry.dispose();child.material.dispose();child.dispose();group.remove(child);
    }
  }
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  function draw(t){
    if(!panel.isConnected||panel.hidden){frame=null;return;}
    frame=requestAnimationFrame(draw);
    if(!dirty && (panel.classList.contains('tactical') || still.matches || software || t-then<50))return;
    then=t;dirty=false;
    life(t);
    light.render(world,camera);
  }
  function update(){
    const next=pins.map(b=>Number(!!b.querySelector('.friendly'))+2*Number(!!b.querySelector('.opposing'))).join('');
    if(next!==formation){formation=next;dirty=true;}
    const key=JSON.stringify([city.plots,city.job?.index,city.works&&Object.keys(city.works).map(k=>[k,city.works[k].type,city.works[k].tier]),panel.className]);
    if(key!==last){
      last=key;dispose(model);blocks(model,q,city,grid,surfaces);
      renderer.shadowMap.needsUpdate=dirty=true;
    }
    if(!frame){dirty=true;frame=requestAnimationFrame(draw);}
  }
  function pan(dx,dy){
    const a=dx/scale,b=dy/(scale*Math.sin(tilt));
    x=T.MathUtils.clamp(x-a*Math.cos(angle)-b*Math.sin(angle),-53,63);
    z=T.MathUtils.clamp(z+a*Math.sin(angle)-b*Math.cos(angle),-42,63);
    position();
  }
  function magnify(f,u=w/2,v=h/2){
    const old=zoom;zoom=T.MathUtils.clamp(zoom*f,.75,7.5);
    position();pan((u-w/2)*(1-zoom/old),(v-h/2)*(1-zoom/old));
  }
  // Retain the same camera through the build/defend switch and focus changes.
  const controls=document.createElement('div');controls.className='cameraControls';
  for(const [label,title,fn] of [['+','Zoom in',()=>magnify(1.3)],['−','Zoom out',()=>magnify(1/1.3)],['↶','Rotate left',()=>angle-=Math.PI/4],['↷','Rotate right',()=>angle+=Math.PI/4],['Tilt','Change angle',()=>tilt=tilt>.75?.46:tilt+.19],['Fit','Reset camera',()=>{angle=Math.PI/4;tilt=.63;zoom=1;x=z=12;}]]){
    const b=document.createElement('button');b.title=title;b.textContent=label;b.onclick=e=>{e.stopPropagation();fn();position();};controls.append(b);
  }
  panel.append(controls);ground.prepend(canvas);ground.classList.add('threeCity');scene.style.zoom=1;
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
    moved=true;
    if(prev)magnify(distance()/prev);
    else if(e.buttons===2||e.shiftKey){angle-=dx*.009;tilt=T.MathUtils.clamp(tilt+dy*.005,.42,1.15);position();}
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
  resize();update();
  return {resize,update,stop(){
    cancelAnimationFrame(frame);dispose(model);traffic.geometry.dispose();traffic.material.dispose();traffic.dispose();
    light.dispose();surfaces.dispose();sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();
  }};
}
