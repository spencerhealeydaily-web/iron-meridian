import {getB} from './state.js';
import {reliefPanel} from './reliefPanel.js';
import {basePanel,requestBase} from './facilities.js';
import {terrainType,surveyURL,distributeScenes} from './aerialPlans.js';
import {deployment} from './deployment.js';
import {observationModes} from './battleObservation.js';

import {borough,catalog,materials,rates,developedPlots,output,civicBonus,quotePlot,orderPlot,changeJob} from './borough.js';

const coords=[[0,0],[1,0],[0,1],[1,1],[-1,0],[0,-1],[2,0],[0,2],[-1,1],[1,-1],[2,1],[1,2]];
const point=([i,j])=>[610+(i-j)*172,455+(i+j-1)*98];
const xy=coords.map(point);
const clock=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0');

export function mountBorough(root,ui,p,exit) {
  const {S,W}=ui.G,q=W.provinces[p];
  const panel=document.createElement('section');
  panel.className='borough';
  panel.innerHTML=`<div class="townbar"><button data-action="back">‹ Back</button><strong></strong>
    <button data-action="defend">Defend</button><label class="observation-control" hidden>Observation <select aria-label="Observation mode"><option value="day">Daylight</option><option value="night">Low light</option><option value="thermal">Thermal contacts</option></select></label><button data-action="districts">Districts &amp; orders →</button></div>
    <div class="stock"></div><div class="ground"><div class="townscene"></div></div>
    <div class="builder"></div><div class="parcel" hidden></div>`;
  root.append(panel);
  const get=s=>panel.querySelector(s), scene=get('.townscene'),ground=get('.ground'),card=get('.parcel');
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
  let tactical=false,camera,loading=false;
  async function loadModel(){
    if(loading||camera)return;
    loading=true;
    ground.classList.add('surveyLoading');
    distributeScenes(W.provinces);
    ground.style.setProperty('--terrain','url("'+surveyURL(terrainType(q))+'")');
    try{
      const {cityCamera}=await import('./cityCamera.js');
      if(root.isConnected&&active)camera=cityCamera(panel,q,city,ops.project,ops.track,()=>S.fronts[p]);

    }catch(err){console.warn('City terrain unavailable',err);}
    finally{loading=false;ground.classList.remove('surveyLoading');}
  }
  let active=false,last='',selected=-1,observation='day';
  const observationControl=get('.observation-control'),observationSelect=observationControl.querySelector('select');
  function observationRefresh(){
    const modes=observationModes(ui.G,p,ui.P);
    observationControl.hidden=!tactical||!S.fronts[p];
    for(const option of observationSelect.options)option.disabled=!modes[option.value];
    if(observationControl.hidden||!modes[observation])observation='day';
    observationSelect.value=observation;
    panel.dataset.observation=observation;
  }
  observationSelect.onchange=()=>{observation=observationSelect.value;observationRefresh();};
  function resize(){if(active)camera?.resize();}
  function mode(on){
    tactical=on;ops.reset();
    panel.classList.toggle('tactical',on);
    selected=-1;card.hidden=true;last='';
    get('[data-action=defend]').hidden=false;
    get('[data-action=defend]').textContent='Defend';
    get('[data-action=districts]').textContent='Districts & orders →';


    resize();
  }
  function show(){
    panel.hidden=false;active=true;previousAccess=null;refresh();resize();loadModel();
  }
  function hide(){panel.hidden=true;active=false;selected=-1;card.hidden=true;}
  function details(){
    card.hidden=selected<0;
    if(selected<0)return;
    const expanded=card.querySelector('details')?.open;
    const site=city.plots[selected],outer=selected>=4;
    if(!site){card.hidden=true;return;}
    const id=site.id,offer=quotePlot(S,p,selected,id),[name,desc]=catalog[id];
    card.innerHTML='<button data-action="close">Close ×</button><h3>'+name+'</h3><p></p><section></section>';
    card.querySelector('p').textContent=(q.city||q.n)+' · Level '+site.level+' / 5';
    const effect=l=>outer?output(city,l)+' '+desc.toLowerCase()+' / min':
      id===0?'+'+10*(l-1)+'% civic bonus':
      Math.min(id===2?100:Infinity,Math.round(l*civicBonus(city)*(id===1?10:id===2?20:1)*10)/10)+'% '+
      (id===1?'training speed':id===2?'capture losses protected':'daily recovery');
    const stats=card.querySelector('section');
    stats.innerHTML='<b>'+effect(site.level)+'</b>'+(offer.level<=5?' → '+effect(offer.level):'')+
      (!outer?'<p>'+desc+'</p>':'');
    if(selected===0){
      card.insertAdjacentHTML('beforeend',basePanel(ui.G,p));
      if(expanded&&card.querySelector('details'))card.querySelector('details').open=true;
    }
    if(offer.level>5){stats.innerHTML+='<p>Fully upgraded</p>';return;}
    const btn=document.createElement('button');
    btn.dataset.buildPlot=id;btn.disabled=!!offer.reason;
    btn.innerHTML='<b>'+(offer.reason||'Upgrade to level '+offer.level+' · '+clock(offer.seconds*1000))+'</b><small>'+
      offer.cost.map((n,i)=>n+' '+materials[i]).join(' · ')+'</small>';
    card.insertBefore(btn,card.querySelector('details'));
  }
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
      mode(access!=='owned');
    }
    observationRefresh();
    camera?.update();
    relief();
    camera?.track(tactical?ops.track():null);
    if(tactical && last){ops.update();return;}
    const income=rates(city),j=city.job;
    get('.stock').innerHTML=materials.map((name,i)=>'<div>'+name+' <b>'+Math.floor(city.stock[i])+'</b> <small>+'+income[i]+'/m</small></div>').join('');
    const key=JSON.stringify([city.plots,j,city.boosts,S.prov.q[p].some(x=>x.k==='b'),selected<0?'':city.stock.map(Math.floor)]);
    if(key!==last){
      last=key;
      buttons.forEach((b,i)=>{
        const x=city.plots[i],busy=j?.index===i;
        const title=(busy?'Upgrading ':'')+catalog[x.id][0]+' · '+x.level;
        b.setAttribute('aria-label',title);b.title=title;
        b.className=busy?'built working':'built';
        b.setAttribute('aria-pressed',String(i===selected));
      });
      get('.builder').innerHTML=j?'<span>'+catalog[j.id][0]+' · <time></time></span><button data-action="speed" '+(city.boosts?'':'disabled')+'>−1 min × '+city.boosts+'</button><button data-action="cancel">'+(j.inherited?'Cancel · no refund':'Cancel')+'</button>':
        (S.prov.q[p].some(x=>x.k==='b')?'<span>District upgrade in progress</span>':'');
      const strip=get('.builder'),idle=!tactical&&!strip.innerHTML;
      if(strip.hidden!==idle){strip.hidden=idle;camera?.resize();}
      details();
    }
    if(tactical){ops.update();return;}
    if(j)get('time').textContent=clock(Math.max(0,j.end-now+999));
  }
  panel.onclick=e=>{
    e.stopPropagation();
    const btn=e.target.closest('button');if(!btn)return;
    const {plot,buildPlot,action}=btn.dataset;
    if(action==='back')return exit();
    if(action==='districts')return hide();
    if(action==='defend'&&S.prov.o[p]===ui.P&&!S.fronts[p]){mode(!tactical);refresh();return;}
    if(tactical)return ops.act(action,plot,btn.dataset.work);
    if(S.prov.o[p]!==ui.P||S.fronts[p])return refresh();
    if(btn.dataset.act==='base-request'){
      const result=requestBase(ui.G,p,btn.dataset.k);
      ui.toast(result.msg,!result.ok);
    }
    if(plot!=null)selected=+plot;
    if(action==='close')selected=-1;
    if(buildPlot!=null) {
      const err=orderPlot(S,p,selected,+buildPlot,Date.now());
      if(err)ui.toast(err,true);else selected=-1;
    }
    if(action==='cancel'||action==='speed')changeJob(S,p,action,Date.now());
    last='';refresh();
  };
  window.addEventListener('resize',resize);
  const timer=setInterval(refresh,500);
  hide();
  return {show,hide,escape(){if(active&&tactical)return ops.escape();if(!active||selected<0)return false;selected=-1;last="";refresh();return true;},
    stop(){hide();camera?.stop();clearInterval(timer);window.removeEventListener('resize',resize);}};
}
