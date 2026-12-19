import {terrainType,surveyURL,distributeScenes} from './aerialPlans.js';
import {deployment} from './deployment.js';
import {cityModel} from './architecture.js';
import {borough,developedPlots,catalog,materials,rates,output,civicBonus,quotePlot,orderPlot,changeJob} from './borough.js';

const coords=[[0,0],[1,0],[0,1],[1,1],[-1,0],[0,-1],[2,0],[0,2],[-1,1],[1,-1],[2,1],[1,2]];
const point=([i,j])=>[610+(i-j)*172,455+(i+j-1)*98];
const xy=coords.map(point);
const clock=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0');

function landscape(q) {
  const canvas=document.createElement('canvas');
  canvas.width=1220;canvas.height=800;
  const c=canvas.getContext('2d');
  let seed=q.id+88;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const dry=q.n==='Texas'||q.t?.lc?.[4]>38, port=q.n==='Massachusetts'||q.coast;
  const brick=q.n==='Pennsylvania';
  const floor=dry?'#a18a52':brick?'#788345':'#5f804e';
  function draw(points,fill,stroke,w=1) {
    c.beginPath();for(const pt of points)c.lineTo(...pt);
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}
  }
  function dot(x,y,r,color) {
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  c.fillStyle=floor;c.fillRect(0,0,1220,800);
  for(let n=0;n<12000;n++)dot(random()*1220,random()*800,random()*7,n%2?'#34250914':'#efeead17');
  function tree(x,y) {
    const r=5+random()*9;
    dot(x+4,y,r,'#182b2866');dot(x,y-6,r,'#163d31');
    dot(x-2,y-9,r*.85,dry?'#737734':'#3e6a35');dot(x-4,y-12,r*.52,'#89a446');
  }
  for(let n=0;n<1500;n++) {
    const x=random()*1220,y=random()*800;
    if(Math.abs(x-610)+Math.abs(y-455)*1.72>750)tree(x,y);
  }
  const shore=Array.from({length:64},(_,i)=>[i*20,161-Math.abs(i*20-610)*.45+Math.cos(i*.28+q.id)*24]);
  if(port||brick) {
    const edge=shore.map(([x,y])=>[x,147-y]);
    draw([[0,-10],...edge,[1250,-10]],'#246678','#cfb789',8);
    for(let n=0;n<450;n++){
      const x=random()*1220,y=random()*184;
      if(y<edge[Math.floor(x/20)][1]-18)draw([[x,y],[x+random()*20,y-2]],null,'#c4eeea50',2);
    }
    for(const i of [4,8,12,49,53,57]) {
      const [x,y]=edge[i];draw([[x,y+8],[x+26,y-46]],null,'#4e3626',16);
      draw([[x,y+5],[x+26,y-49]],null,'#ba9164',11);
    }
  }
  for(let i=-1.5;i<=2.5;i++)for(const axis of [0,1]){
    const road=(axis?[[i,-2],[i,3]]:[[-2,i],[3,i]]).map(point);
    for(const [w,color] of [[34,'#463d30'],[30,'#dacda6'],[22,'#706f65'],[1,'#f9d87c']]) {
      if(w===1)c.setLineDash([9,6]);
      draw(road,null,color,w);c.setLineDash([]);
    }
  }
  for(const [x,y] of xy) {
    for(const [w,color] of [[145,'#463722'],[141,'#dfcc98'],[135,'#917a54'],[129,'#bda675']])
      draw([[x-w,y],[x,y-w*.56],[x+w,y],[x,y+w*.56]],color);
    for(let n=0;n<4;n++)tree(x-114+n*18,y-25-10*n);
  }
  // Inner perimeter, with a gate on each avenue.
  for(let i=0;i<4;i++) {
    const wall=[[610,259],[954,455],[610,651],[266,455],[610,259]];
    const [x,y]=wall[i],[u,v]=wall[i+1];
    for(let n=0;n<=24;n++) {
      if(Math.abs(n-12)<2)continue;
      const a=x+(u-x)*n/24,b=y+(v-y)*n/24,h=n%6?16:30;
      c.fillStyle=brick?'#824736':'#645f54';c.fillRect(a-8,b-h,16,h);
      c.fillStyle=brick?'#d67f51':'#d6c6a1';c.fillRect(a-8,b-h,16,5);
    }
  }
  return canvas;
}

export function mountBorough(root,ui,p,exit) {
  const {S,W}=ui.G,q=W.provinces[p];
  const panel=document.createElement('section');
  panel.className='borough';
  panel.innerHTML=`<div class="townbar"><button data-action="back">‹ Back</button><strong></strong>
    <button data-action="defend">Defend</button><button data-action="districts">Districts &amp; orders →</button></div>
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
  const survey=borough({},p,Date.now(),q),city={},base=landscape(q);
  let previousAccess;
  scene.append(base);
  // Populate the blocks beyond the player-owned plots with local buildings.
  const style=cityModel(q,{kind:'city',settlement:'city'},3)||'mainstreet';
  const skyline=q.n==='Massachusetts'?'eastern':q.n==='Pennsylvania'?'mainstreet':style;
  for(const [i,j] of [[-1,-1],[-1,2],[2,-1],[2,2],[-2,0],[0,-2],[3,1],[1,3]]) {
    const [x,y]=point([i,j]);
    const neighborhood=document.createElement('img');
    neighborhood.src='assets/districts/city_'+skyline+'.webp';
    neighborhood.alt='';
    neighborhood.style.cssText='position:absolute;pointer-events:none;left:'+x+'px;top:'+y+'px;width:242px;transform:translate(-50%,-76%)';
    scene.append(neighborhood);
  }
  const buttons=xy.map(([x,y],i)=>{
    const b=document.createElement('button');b.dataset.plot=i;
    b.style.cssText='left:'+x+'px;top:'+y+'px;z-index:'+Math.round(y);
    scene.append(b);return b;
  });
  const ops=deployment(ui,p,panel,buttons,coords,point,city);
  let tactical=false,camera,loading=false;
  async function loadModel(){
    if(loading||camera)return;
    loading=true;
    ground.classList.add('surveyLoading');
    distributeScenes(W.provinces);
    ground.style.setProperty('--terrain','url("'+surveyURL(terrainType(q))+'")');
    try{
      const {cityCamera}=await import('./cityCamera.js');
      if(root.isConnected&&active)camera=cityCamera(panel,q,city,ops.project);
      if(camera)cancelAnimationFrame(frame);
    }catch(err){console.warn('City terrain unavailable',err);}
    finally{loading=false;ground.classList.remove('surveyLoading');}
  }
  const people=document.createElement('canvas');people.width=1220;people.height=800;
  people.className='walkers';scene.append(people);
  const c=people.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let active=false,last='',selected=-1,frame,then=0;
  function walk(t) {
    if(camera||!active||!root.isConnected||tactical)return;
    if(!reduced.matches)frame=requestAnimationFrame(walk);
    if(t-then<48)return;then=t;c.clearRect(0,0,1220,800);
    for(let i=0;i<42;i++){
      const u=((i*.618+t/32000)%1)*4-1.5,v=i%3-.5;
      const [x,y]=point(i%2?[u,v]:[v,1-u]);
      c.fillStyle='#28373590';c.fillRect(x-3,y,10,3);
      const step=Math.sin(t*.014+i)*2;
      c.fillStyle='#222738';c.fillRect(x-2-step,y-6,2,7);c.fillRect(x+step,y-6,2,7);
      c.fillStyle=['#e6c15f','#4879a8','#ae4742','#ece7cd'][i%4];c.fillRect(x-3,y-12,6,7);
      c.fillStyle='#e4b47f';c.fillRect(x-2,y-16,4,4);c.fillStyle='#433530';c.fillRect(x-2,y-17,5,2);
    }
  }
  function resize(){
    if(!active)return;
    if(camera)return camera.resize();
    const scale=Math.max(.56,ground.clientHeight/800,Math.min(1.4,ground.clientWidth/1220));
    scene.style.zoom=tactical?Math.min(scale,Math.max(.64,ground.clientHeight/740)):scale;
    ground.scrollLeft=(ground.scrollWidth-ground.clientWidth)/2;
    ground.scrollTop=(ground.scrollHeight-ground.clientHeight)/2;
  }
  function mode(on){
    tactical=on;ops.reset();
    panel.classList.toggle('tactical',on);
    get('.builder').hidden=false;
    selected=-1;card.hidden=true;last='';
    get('[data-action=defend]').hidden=false;
    get('[data-action=defend]').textContent='Defend';
    get('[data-action=districts]').textContent='Districts & orders →';
    cancelAnimationFrame(frame);
    if(!on)walk(performance.now());
    resize();
  }
  function show(){
    panel.hidden=false;active=true;previousAccess=null;refresh();resize();loadModel();
  }
  function hide(){panel.hidden=true;active=false;selected=-1;card.hidden=true;cancelAnimationFrame(frame);}
  function details(){
    card.hidden=selected<0;
    if(selected<0)return;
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
    if(offer.level>5){stats.innerHTML+='<p>Fully upgraded</p>';return;}
    const btn=document.createElement('button');
    btn.dataset.buildPlot=id;btn.disabled=!!offer.reason;
    btn.innerHTML='<b>'+(offer.reason||'Upgrade to level '+offer.level+' · '+clock(offer.seconds*1000))+'</b><small>'+
      offer.cost.map((n,i)=>n+' '+materials[i]).join(' · ')+'</small>';
    card.append(btn);
  }
  function refresh(){
    if(!active)return;
    const mine=S.prov.o[p]===ui.P,front=S.fronts[p],now=Date.now();
    const access=front?'battle':mine?'owned':'survey';
    const saved=S.boroughs?.[p];
    // A foreign survey can see the built environment but cannot settle
    // its economy or inspect undisclosed defensive positions.
    const source=mine?borough(S,p,now,q):saved?{...survey,plots:developedPlots(saved,p,q),works:front?saved.works:null}:survey;
    Object.assign(city,source,{capital,job:source.job,works:source.works});
    if(previousAccess!==access){
      previousAccess=access;
      mode(access!=='owned');
    }
    camera?.update();
    if(tactical && last){ops.update();return;}
    const income=rates(city),j=city.job;
    get('.stock').innerHTML=materials.map((name,i)=>'<div>'+name+' <b>'+Math.floor(city.stock[i])+'</b> <small>+'+income[i]+'/m</small></div>').join('');
    const key=JSON.stringify([city.plots,j,city.boosts,S.prov.q[p].some(x=>x.k==='b'),selected<0?'':city.stock.map(Math.floor)]);
    if(key!==last){
      last=key;
      buttons.forEach((b,i)=>{
        const x=city.plots[i],busy=j?.index===i;
        const sprite=x?.id===0 && x.level===1?8:x?.id;
        const title=(busy?'Upgrading ':'')+catalog[x.id][0]+' · '+x.level;
        b.setAttribute('aria-label',title);
        b.innerHTML=(x?'<i style="background-position:'+((sprite%3)*50)+'% '+(Math.floor(sprite/3)*50)+'%;width:'+(149+x.level*10)+'px"></i>':'');
        if(x?.id===8)b.querySelector('i').style.background='url(assets/districts/hospital_'+Math.min(3,x.level)+'.webp) center bottom/contain no-repeat';
        b.className=busy?'built working':'built';
        b.setAttribute('aria-pressed',String(i===selected));
      });
      get('.builder').innerHTML=j?'<span>'+catalog[j.id][0]+' · <time></time></span><button data-action="speed" '+(city.boosts?'':'disabled')+'>−1 min × '+city.boosts+'</button><button data-action="cancel">Cancel</button>':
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
  return {show,hide,escape(){if(active&&tactical)return ops.escape();if(!active||selected<0)return false;selected=-1;last='';refresh();return true;},
    stop(){hide();camera?.stop();clearInterval(timer);window.removeEventListener('resize',resize);}};
}
