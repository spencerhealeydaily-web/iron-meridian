import * as T from '../vendor/three.js';
import {officeScene,rooms} from './officeScene.js';
import {staff} from './officeStaff.js';
import {sound,ambience,sfx} from './sound.js';

export function walk(res){
  const el=document.createElement('section');
  el.id='officeWalk';
  el.innerHTML=`<canvas aria-label="Walk through headquarters"></canvas>
    <nav><button data-exit>‹ Desk</button><strong></strong><button data-audio></button></nav>
    <div class="walkGuide"><span>Executive</span>　 ·　 <span>Staff</span>　 ·　 <span>Situation</span></div>
    <div class="walkStick" aria-label="Drag to walk"><i></i></div>
    <div class="walkHelp">WASD to walk　 ·　 Drag or ← → to look　 ·　 E to use</div>
    <button data-use></button>`;
  const get=s=>el.querySelector(s),canvas=get('canvas'),stick=get('i'),pad=get('.walkStick');
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  const world=officeScene(),team=staff(world);
  const camera=new T.PerspectiveCamera(69,1,.045,48),p=camera.position;
  p.set(res.room==='military'?7:-7,1.61,1.65);
  let yaw=0,pitch=-.1,dx=0,dz=0,look,joystick,frame,last=performance.now(),elapsed=0,dist=0,next=.25;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const keys=new Set(),abort=new AbortController();
  const listen=(node,type,fn)=>node.addEventListener(type,fn,{capture:true,signal:abort.signal});
  const bed=new Audio('assets/office-floor.mp3');bed.loop=true;
  bed.onerror=()=>{if(el.isConnected)res.ui.toast('Office ambience could not load.',true);};
  let quiet=false;
  function audio(){
    const on=sound.on&&ambience.on&&!quiet;
    get('[data-audio]').textContent=on?'Sound on':'Sound off';
    if(on&&!document.hidden)bed.play().catch(()=>{});else bed.pause();
  }
  get('[data-audio]').onclick=()=>{
    if(sound.on&&ambience.on&&!quiet)quiet=true;
    else {quiet=false;if(!sound.on)sound.setOn(true);if(!ambience.on)ambience.set(true);}
    audio();
  };
  const room=()=>rooms.find(r=>Math.abs(p.x-r.x)<3.5);
  function use(){
    const r=room();if(!r||p.z>-.55)return;
    res.show(r.x===7?'military':'civil');
    if(!r.x)res.act('terminal');
  }
  get('[data-use]').onclick=use;
  get('[data-exit]').onclick=()=>res.show(p.x>3.5?'military':'civil');
  listen(window,'keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(!document.querySelector('#modal').classList.contains('hidden')||res.ui.tab)return;
    const k=e.key.toLowerCase();
    if(!['w','s','a','d','arrowleft','arrowright','arrowup','arrowdown','e','escape','m'].includes(k))return;
    e.preventDefault();e.stopImmediatePropagation();
    keys.add(k);
    if(e.repeat)return;
    if(k==='escape')get('[data-exit]').click();
    if(k==='e')use();
    if(k==='m')get('[data-audio]').click();
  });
  listen(window,'keyup',e=>keys.delete(e.key.toLowerCase()));
  function reset(){keys.clear();dx=dz=0;joystick=look=null;stick.style.transform='';}
  listen(window,'blur',reset);
  listen(document,'visibilitychange',()=>{reset();audio();});
  pad.onpointerdown=e=>{joystick=e.pointerId;pad.setPointerCapture(joystick);pad.onpointermove(e);};
  pad.onpointermove=e=>{
    if(e.pointerId!==joystick)return;
    const b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
    const len=Math.max(32,Math.hypot(x,y));dx=x/len;dz=y/len;
    stick.style.transform='translate('+dx*30+'px,'+dz*30+'px)';
  };
  pad.onlostpointercapture=()=>{joystick=null;dx=dz=0;stick.style.transform='';};
  canvas.onpointerdown=e=>{look=e;canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{
    if(look?.pointerId!==e.pointerId)return;
    yaw-=(e.clientX-look.clientX)*.006;
    pitch=T.MathUtils.clamp(pitch-(e.clientY-look.clientY)*.005,-1,1);
    look=e;
  };
  canvas.onlostpointercapture=()=>look=null;
  function resize(){
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.4));
    renderer.setSize(el.clientWidth,el.clientHeight,false);
    camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();
  }
  function clear(x,z){
    return Math.abs(x)<10.15&&z<2.61&&z> -5.5&&
      !world.solids.some(([bx,bz,w,d])=>Math.abs(x-bx)<w+.25&&Math.abs(z-bz)<d+.25);
  }
  function tick(now){
    const dt=Math.min(.07,(now-last)/1000);last=now;elapsed+=dt;
    const down=k=>Number(keys.has(k));
    yaw+=(down('arrowleft')-down('arrowright'))*dt*2;
    const x=dx+down('d')-down('a'),z=dz+down('s')+down('arrowdown')-down('w')-down('arrowup');
    const v=dt*2.25/Math.max(1,Math.hypot(x,z)),ox=p.x,oz=p.z;
    const nx=ox+(x*Math.cos(yaw)+z*Math.sin(yaw))*v,nz=oz+(z*Math.cos(yaw)-x*Math.sin(yaw))*v;
    if(clear(nx,oz))p.x=nx;
    if(clear(p.x,nz))p.z=nz;
    dist+=Math.hypot(ox-p.x,oz-p.z);
    if(dist>=next){if(!quiet)sfx('shoe');next=dist+.72;}
    p.y=1.61+(reduced?0:.018*Math.sin(dist*8.73));
    camera.rotation.set(pitch,yaw,0,'YXZ');
    const r=room(),inside=p.z<-.55&&r;
    el.classList.toggle("aligned",!!r&&Math.abs(r.x-p.x)<.45);
    el.classList.toggle("corridor",p.z>1);
    const title=p.z<0&&r?r.name:'West corridor';
    if(el.dataset.wing!==r?.name){
      el.dataset.wing=r?.name||'';
      get('.walkGuide').querySelectorAll('span').forEach((node,i)=>node.classList.toggle('here',rooms[i]===r));
    }
    if(get('strong').textContent!==title)get('strong').textContent=title;
    const button=get('[data-use]');button.hidden=!inside;
    if(inside&&button.textContent!==r.label)button.textContent=r.label;
    const volume=!quiet&&sound.on&&ambience.on?sound.vol*(.9-.06*Math.min(9,Math.hypot(p.x,p.z+3))):0;
    bed.volume+=(volume-bed.volume)*Math.min(1,dt*4);
    team.tick(elapsed,dt,pos=>{if(!quiet&&ambience.on&&Math.hypot(pos.x-p.x,pos.z-p.z)<3.4)sfx('passing');});
    renderer.render(world.scene,camera);frame=requestAnimationFrame(tick);
  }
  res.el.append(el);el.append(bed);bed.volume=0;audio();resize();listen(window,'resize',resize);
  frame=requestAnimationFrame(tick);
  return ()=>{abort.abort();cancelAnimationFrame(frame);bed.pause();bed.removeAttribute('src');bed.load();
    team.dispose();world.dispose();renderer.dispose();renderer.forceContextLoss();el.remove();};
}
