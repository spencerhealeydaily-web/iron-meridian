import {onFoot} from './streets.js';
// The local roster and position buttons point at campaign armies and saved
// site keys. No copies of an army are created for the tactical view.
import {endurance,defenses,sectors,titles,prepare,workCost} from './strongpoints.js';
import {catalog,materials} from './borough.js';
import {armyDomain,atWar} from './sim.js';
import {captureSummary,holdHours,marchStep} from './territory.js';
import {badge} from './forces.js';
import {seen} from './spy.js';

const icons={
  trap:'<path fill="#33291e" stroke="#ffca56" stroke-width="4" d="M40 4L70 47H10Z"/><path stroke="#ffca56" stroke-width="6" d="M40 18V32M40 36V41"/>'
};
const icon=k=>k!=='trap'?'<i class="fieldWork '+k+'"></i>':'<svg aria-hidden="true" viewBox="0 0 80 54">'+icons[k]+'</svg>';
// Small squads indicate presence. The label shows actual troop strength.
function squad(enemy,group) {
  const armor=group.some(a=>a.u.some(u=>u.t==='armor'));
  return '<div aria-hidden="true" class="detachment '+(enemy?'foe':'ally')+(armor?' tracked':'')+'"></div>'+
    '<svg aria-hidden="true" class="squad '+(enemy?'opposing':'friendly')+(armor?' armor':'')+'" viewBox="0 0 62 40">'+
    [[10,8],[28,15],[43,4]].map(([x,y])=>'<g transform="translate('+x+' '+y+')">'+
      '<ellipse fill="#16232abc" cx="1" cy="20" rx="10" ry="3"/>'+
      '<path stroke="#222825" stroke-width="4" d="M-4 20L-2 12H2L4 20"/>'+
      '<rect fill="#626648" stroke="#292f26" x="-6" y="2" width="12" height="13" rx="3"/>'+
      '<path stroke="#202822" stroke-width="3" d="M-4 7L13 10"/>'+
      '<circle fill="#d9aa79" cx="1" cy="2" r="4"/>'+
      '<path fill="#485038" stroke="#202621" d="M-6 2Q-6 -8 3 -5L7 1Z"/>'+
      '<path stroke="currentColor" stroke-width="3" d="M-5 0L6 -1"/></g>').join('')+'</svg>';
}
const gate=12;
const costText=values=>values.map((v,i)=>v?v+' '+materials[i]:'').filter(Boolean).join(' · ');

export function deployment(ui,p,panel,buttons,coords,point,city) {
  const {G,map}=ui,{S,W}=G,me=ui.P;
  const get=q=>panel.querySelector(q);
  const scene=get('.townscene'),foot=get('.builder'),bar=get('.stock');
  const entry=document.createElement('button');
  entry.dataset.plot=gate;entry.className='gate';
  entry.style.cssText='left:610px;top:706px;z-index:680';
  scene.append(entry);
  const markers=[...buttons,entry],grid=[...coords,[1.78,1.78]];
  // Buildings occupy integer blocks. Roads run along the half-block lines.
  let streetPath;
  function route([i,j],[u,v]){
    const a=Math.sign(u-i)||1,b=Math.sign(v-j)||1;
    const corner=(n,d)=>n===1.78?1.5:n+d*.5;
    const x=corner(i,a),y=corner(j,b),r=corner(u,-a),s=corner(v,-b);
    return [[i,j],[x,y],[r,y],[r,s],[u,v]].map(point);
  }
  const routes=document.createElement('canvas');
  routes.className='ops-routes';routes.width=1220;routes.height=800;
  scene.append(routes);
  const c=routes.getContext('2d');
  const tray=document.createElement('div');
  tray.className='work-tray';tray.hidden=true;panel.append(tray);
  let pos=gate,armyId=ui.view?.type==='army'?ui.view.a.id:null,last='',rosterKey='',editing=false;
  const units=()=>S.armies.filter(a=>a.loc===p && a.u.length && !a.prog && armyDomain(a)==='land' && (a.o===me||seen(G,me,a)));
  const index=(list,i)=>list.findIndex(s=>s.kind===sectors[i]);
  const slot=(list,i)=>sectors.indexOf(list[i??0]?.kind);
  function name(i) {
    const plot=city.plots[i];
    return plot?catalog[plot.id][0]:titles[i];
  }
  const sheet=new Image();
  sheet.src='assets/defenses.webp';
  let animation;
  function drawRoutes(all,list) {
    if(!animation && all.some(a=>a.march)){
      // Interpolate only visible formations. Stop when the province closes.
      animation=setTimeout(()=>{
        animation=null;
        if(panel.isConnected&&!panel.hidden&&panel.classList.contains('tactical'))drawRoutes(units(),map.siteList(p));
      },80);
    }
    c.clearRect(0,0,routes.width,routes.height);
    for(const a of all) {
      if(!a.march)continue;
      const friendly=a.o===me;
      const color=friendly?'#85ffcf':'#ff866a';
      const start=grid[slot(list,a.site)],end=grid[slot(list,a.march.to)];
      if(!start||!end)continue;
      const path=streetPath?streetPath(slot(list,a.site),slot(list,a.march.to),a):route(start,end);
      if(path.length<2)continue;
      const lengths=path.slice(1).map(([x,y],i)=>Math.hypot(path[i][0]-x,path[i][1]-y));
      const front=S.fronts[p];
      const wait=a.disruptedUntil>S.t||(front?.delayed?.includes(a.march.to)&&atWar(G,a.o,front.owner));
      const progress=Math.min(.999,a.march.progress+(wait||S.paused?0:map.frac||0)*(a.march.step||0));
      let distance=progress*lengths.reduce((n,d)=>n+d,0),i=0;
      while(i<lengths.length-1 && distance>=lengths[i])distance-=lengths[i++];
      const [x,y]=path[i],[u,v]=path[i+1],t=distance/(lengths[i]||1);
      c.strokeStyle='#202f35';c.lineWidth=7;c.beginPath();
      for(const pair of path)c.lineTo(...pair);
      c.stroke();
      c.setLineDash([8,6]);c.strokeStyle=color;c.lineWidth=3;c.stroke();c.setLineDash([]);
      c.save();
      c.translate(x+(u-x)*t,y+(v-y)*t);
      c.rotate(Math.atan2(v-y,u-x));
      c.fillStyle=color;c.strokeStyle='#111';c.lineWidth=2;
      if(a.u.some(unit=>unit.t==='armor')&&sheet.naturalWidth){
        const w=sheet.naturalWidth/2,h=sheet.naturalHeight/2;
        c.drawImage(sheet,w,h,w,h,-26,-18,52,36);
        c.fillRect(-12,14,24,3);
      }else if(onFoot(a)){
        for(let j=0;j<5;j++){
          c.beginPath();c.arc(9-j*5,j%2?4:-4,3,0,2*Math.PI);c.fill();c.stroke();
        }
      }else{c.fillRect(-9,-5,18,10);c.strokeRect(-9,-5,18,10);}
      c.restore();
    }
  }
  function works(){
    const kind=sectors[pos],old=city.works?.[kind];
    tray.hidden=!editing;
    if(!editing)return;
    tray.innerHTML='<button data-action="dismiss">Close ×</button><h3>'+name(pos)+'</h3><p>'+
      Object.keys(city.works||{}).length+'/4 defenses · '+costText(city.stock.map(Math.floor))+'</p>';
    for(const [type,d] of Object.entries(defenses)) {
      if(old && old.type!==type)continue;
      const cost=workCost(type,old);
      tray.insertAdjacentHTML('beforeend','<button data-work="'+type+'" '+(old?.hp===endurance(type,old)||cost.some((v,i)=>v>city.stock[i])?'disabled':'')+'>'+
        icon(type)+'<b>'+(old?'Repair ':'')+d.name+'</b><span>'+(type==='bunker'&&old?'35% less damage · '+old.hp+'/'+endurance(type,old)+' combat hours':d.detail)+'</span><small>'+ (costText(cost)||'Full condition')+'</small></button>');
    }
    if(old?.type==='bunker' && (old.tier||1)<3){
      const cost=workCost('reinforce',old),damaged=old.hp<endurance('bunker',old);
      tray.insertAdjacentHTML('beforeend','<button data-work="reinforce" '+(damaged||cost.some((v,i)=>v>city.stock[i])?'disabled':'')+'>'+
        icon('bunker')+'<b>Reinforce · Level '+((old.tier||1)+1)+'</b><span>Six additional combat hours</span><small>'+
        (damaged?'Repair first':costText(cost))+'</small></button>');
    }
    if(old)tray.insertAdjacentHTML('beforeend','<button data-work="remove">Dismantle · No refund</button>');
  }
  function update(){
    const list=map.siteList(p),f=S.fronts[p],mine=S.prov.o[p]===me;
    const all=units(),own=all.filter(a=>a.o===me&&!a.path.length);
    const army=own.find(a=>a.id===armyId)||own[0];armyId=army?.id;
    const target=index(list,pos),site=list[target];
    const key=JSON.stringify([S.t,armyId,pos,S.prov.o[p],city.works,city.plots,editing,!!f,mine,all.map(a=>[a.id,a.site,a.march,a.priority,a.path.length,a.u.length])]);
    if(key===last)return;last=key;
    if(f||!mine)editing=false;
    get('[data-action=defend]').hidden=!!f||!mine;
    get('[data-action=defend]').textContent='City';
    get('[data-action=districts]').textContent='Districts →';
    bar.innerHTML='<b></b><span></span>';
    const objective=mine&&f?.cityRules?'Enemy '+f.share+'/70 · '+(list[1].contested?'Gate contested':list[1].owner===me?'Gate secure':list[0].owner===me?'Protect Capitol':'Retake Capitol'):f&&captureSummary(f);
    bar.firstChild.textContent=f?(mine?'DEFENDING':'ASSAULT')+' · '+objective+' · '+f.timer+'/'+holdHours(f)+' h':'DEFENSE PLAN · '+Object.keys(city.works||{}).length+'/4 positions prepared';
    if(!mine&&!f)bar.firstChild.textContent='RECON · '+W.codes[S.prov.o[p]];
    const incident=f?.incident;
    bar.lastChild.textContent=incident && S.t-incident.at<4?incident.message+' · '+name(sectors.indexOf(incident.kind)):
      f?'Gate + Capitol + 70 points for '+holdHours(f)+' h':'Choose an army and tap a position to hold it.';
    buttons.forEach((b,i)=>{if(!city.plots[i])b.replaceChildren();});
    for(const [i,b] of markers.entries()){
      b.querySelectorAll('span,.post,.squad,.smoke,.detachment').forEach(el=>el.remove());
      const idx=index(list,i),s=list[idx];
      if(!s){b.hidden=true;continue;}b.hidden=false;
      const here=all.filter(a=>!a.march && (a.site??0)===idx);
      const friends=here.filter(a=>a.o===me),foes=here.filter(a=>atWar(G,me,a.o));
      const danger=atWar(G,me,s.owner),w=city.works?.[s.kind];
      const visible=w && (mine||w.type!=='trap');
      b.className='position'+(i===pos?' chosen':'')+(danger?' hostile':'')+(s.contested?' clash':'');
      const state=s.contested?(s.flank!=null?'FLANK':'FIGHT'):f?.delayed?.includes(idx)?'BLOCKED':s.by!=null?Math.floor(100*s.progress)+'%':W.codes[s.owner];
      const strength=group=>badge(group.flatMap(a=>a.u));
      const caption=name(i)+(s.weight?' · '+s.weight:'');
      b.insertAdjacentHTML('beforeend',(friends.length?squad(false,friends):'')+(foes.length?squad(true,foes):'')+
        (s.contested?'<div class="smoke"></div>':'')+
        (visible?'<div class="post">'+icon(w.type)+'</div>':''));
      const summary=[caption,state,friends.length?'Friendly '+strength(friends):'',
        foes.length?'Enemy '+strength(foes):'',visible?defenses[w.type].name+' '+w.hp+'/'+endurance(w.type,w):''].filter(Boolean).join(' · ');
      b.setAttribute('aria-label',summary);
      if(i===pos)bar.lastChild.textContent=summary+(f?' · '+bar.lastChild.textContent:'');
    }
    drawRoutes(all,list);
    if(!mine&&!f){
      tray.hidden=true;
      rosterKey='';
      foot.textContent='Select a landmark to inspect it or issue army orders.';
      return;
    }
    const roster=JSON.stringify([own.map(a=>[a.id,badge(a.u)]),mine,!!f]);
    if(roster!==rosterKey){
      rosterKey=roster;
      foot.innerHTML='<select aria-label="Local army"></select><div class="orders"></div><button data-action="post"></button><button data-action="auto">Auto</button>'+
        (mine&&!f?'<button data-action="works">Fortify</button>':'');
      const select=foot.querySelector('select');
      if(!own.length)select.add(new Option('No troops here',''));
      for(const a of own)select.add(new Option('#'+a.id+' · '+badge(a.u),a.id));
      select.onchange=()=>{armyId=+select.value;last='';update();};
    }
    if(army)foot.querySelector('select').value=army.id;
    const info=foot.querySelector('.orders');
    const post=foot.querySelector('[data-action=post]');
    post.disabled=!army||!site;
    foot.querySelector('[data-action=auto]').disabled=!army;
    const current=army?.site??0,order=army?.priority?.p===p?army.priority.i:null;
    const label=i=>name(slot(list,i))||list[i]?.name||'District';
    const wait=army&&!mine&&list[current]?.kind==='transport'&&atWar(G,me,list[current].owner);
    const eta=!wait && army && current!==target && site?Math.ceil((1-(army.march?.to===target?army.march.progress:0))/marchStep(G,p,army,list,target)):0;
    info.textContent=army? (army.disruptedUntil>S.t?'Disrupted · ':wait?'Securing gate · ':'')+
      (army.march?'Moving → '+label(army.march.to):order!=null?(current===order?'Holding ':'Ordered → ')+label(order):'Auto · '+label(current)):
      'Send land troops from the map.';
    post.textContent=(site&&atWar(G,me,site.owner)?'Attack ':'Hold ')+name(pos)+(eta?' · '+eta+'h':'');
    works();
  }
  function act(action,plot,type){
    const list=map.siteList(p);
    if(plot!=null){pos=+plot;editing=false;}
    if(S.prov.o[p]!==me&&!S.fronts[p]){
      update();
      const target=index(list,pos);
      if(plot!=null&&target>=0)ui.siteOrders(p,target);
      return;
    }
    if(action==='works')editing=true;
    if(action==='dismiss')editing=false;
    if(type) {
      const err=prepare(S,p,sectors[pos],type);
      if(err)ui.toast(err,true);else editing=false;
    }
    if(action==='post'||action==='auto') {
      const a=units().find(a=>a.o===me && a.id===armyId&&!a.path.length),i=index(list,pos);
      if(!a||i<0)return;
      if(action==='auto'){a.priority=null;a.march=null;}
      else {
        a.priority={p,i};
        if(a.march?.to!==i)a.march=null;
      }
    }
    last='';update();
  }
  return {update,act,project(fn,w,h,streets){
    streetPath=streets;
    point=fn;grid[gate]=[2,2];
    if(routes.width!==w||routes.height!==h){routes.width=w;routes.height=h;}
    if(panel.classList.contains('tactical'))drawRoutes(units(),map.siteList(p));
  },reset(){
    editing=false;tray.hidden=true;last='';rosterKey='';pos=gate;
    buttons.forEach(b=>{b.hidden=false;b.removeAttribute('aria-label');});
  },escape(){if(!editing)return false;act('dismiss');return true;}};
}
