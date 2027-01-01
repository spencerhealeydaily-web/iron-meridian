import {getB} from './state.js';
import {reliefPanel} from './reliefPanel.js';
import {distributeScenes} from './aerialPlans.js';
import {deployment} from './deployment.js';
import {observationModes} from './battleObservation.js';

import {borough,developedPlots} from './borough.js';

const coords=[[0,0],[1,0],[0,1],[1,1],[-1,0],[0,-1],[2,0],[0,2],[-1,1],[1,-1],[2,1],[1,2]];
const point=([i,j])=>[610+(i-j)*172,455+(i+j-1)*98];
const xy=coords.map(point);
export function mountBorough(root,ui,p,exit) {
  const {S,W}=ui.G,q=W.provinces[p];
  const panel=document.createElement('section');
  panel.className='borough tactical';
  panel.innerHTML=`<div class="townbar"><button data-action="back">‹ Back</button><strong></strong>
    <label class="observation-control" hidden>Observation <select aria-label="Observation mode"><option value="day">Daylight</option><option value="night">Low light</option><option value="thermal">Thermal contacts</option></select></label><button data-action="districts">Districts &amp; orders →</button></div>
    <div class="stock"></div><div class="ground"><div class="townscene"></div></div>
    <div class="builder"></div>`;
  root.append(panel);
  const get=s=>panel.querySelector(s), scene=get('.townscene'),ground=get('.ground');
  const core=W.coreProvs[W.cidx[q.c]]||[];
  const seat=core.find(i=>W.provinces[i].cap)??core.reduce((a,b)=>W.provinces[b].pop>(W.provinces[a]?.pop??-1)?b:a,core[0]);
  const capital=seat===p;
  get('strong').textContent=capital?'★ '+(q.city||q.n)+' · Capital district':q.n;
  // A survey must never start production in a foreign province. Keep the
  // view object stable for the camera and swap sources on ownership changes.
  const survey=borough({},p,Date.now(),q),city={};
  let previousAccess;
  const buttons=xy.map(([x,y],i)=>{
    const b=document.createElement('button');b.dataset.plot=i;
    b.style.cssText='left:'+x+'px;top:'+y+'px;z-index:'+Math.round(y);
    scene.append(b);return b;
  });
  const ops=deployment(ui,p,panel,buttons,coords,point,city);
  const relief=reliefPanel(panel,ui,p);
  let camera,loading=false;
  async function loadModel(){
    if(loading||camera)return;
    loading=true;
    ground.classList.add('surveyLoading');
    distributeScenes(W.provinces);
    try{
      const {cityCamera}=await import('./cityCamera.js');
      if(root.isConnected&&active){
        camera=cityCamera(panel,q,city,ops.project,ops.track,()=>S.fronts[p],exit);
        const m=ui.map,anchor=m.anchors[p],box=m.cv.getBoundingClientRect(),rect=ground.getBoundingClientRect();
        const [x,y]=m.toScreen(anchor.x,anchor.y);
        if(x>=0&&x<=box.width&&y>=0&&y<=box.height&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
          const dx=x+box.left-rect.left-rect.width/2,dy=y+box.top-rect.top-rect.height/2;
          const f=Math.max(.06,Math.min(2,m.cam.k*1024/(210*rect.height)));
          root.animate([{opacity:0},{opacity:1}],{duration:280});
          ground.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+f+')'},{transform:'none'}],
            {duration:440,easing:'cubic-bezier(.17,.73,.24,1)'});
        }
      }

    }catch(err){console.warn('City terrain unavailable',err);}
    finally{loading=false;ground.classList.remove('surveyLoading');}
  }
  let active=false,observation='day';
  const observationControl=get('.observation-control'),observationSelect=observationControl.querySelector('select');
  function observationRefresh(){
    const modes=observationModes(ui.G,p,ui.P);
    observationControl.hidden=!S.fronts[p];
    for(const option of observationSelect.options)option.disabled=!modes[option.value];
    if(observationControl.hidden||!modes[observation])observation='day';
    observationSelect.value=observation;
    panel.dataset.observation=observation;
  }
  observationSelect.onchange=()=>{observation=observationSelect.value;observationRefresh();};
  function resize(){if(active)camera?.resize();}
  function show(){
    panel.hidden=false;active=true;previousAccess=null;refresh();resize();loadModel();
  }
  function hide(){panel.hidden=true;active=false;}
  function refresh(){
    if(!active)return;
    const mine=S.prov.o[p]===ui.P,front=S.fronts[p],now=Date.now();
    const access=front?'battle':mine?'owned':'survey';
    const saved=S.boroughs?.[p];
    // A foreign survey can see the built environment but cannot settle
    // its economy or inspect undisclosed defensive positions.
    const source=mine?borough(S,p,now,q):saved?{...survey,plots:developedPlots(saved,p,q),works:front?saved.works:null}:survey;
    Object.assign(city,source,{capital,hospitalTier:mine?getB(S,p,"hospital"):1,job:source.job,works:source.works});
    if(previousAccess!==access){
      previousAccess=access;
      ops.reset();
    }
    observationRefresh();
    camera?.update();
    relief();
    camera?.track(ops.track());
    ops.update();
  }
  panel.onclick=e=>{
    e.stopPropagation();
    const btn=e.target.closest('button');if(!btn)return;
    const {plot,action}=btn.dataset;
    if(action==='back')return exit();
    if(action==='districts')return hide();
    ops.act(action,plot,btn.dataset.work);
  };
  window.addEventListener('resize',resize);
  const timer=setInterval(refresh,500);
  hide();
  return {show,hide,escape(){return active&&ops.escape();},
    stop(){hide();camera?.stop();clearInterval(timer);window.removeEventListener('resize',resize);}};
}
