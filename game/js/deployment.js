import {flankPreview} from './flankPreview.js';
import {localOrders} from './localOrders.js';
import {activeAssaults,setOperationLevel,recordLocalOrder} from './assault.js';
import {controlOf} from './operationControl.js';
import {onFoot} from './streets.js';
// The local roster and position buttons point at campaign armies and saved
// site keys. No copies of an army are created for the tactical view.
import {endurance,defenses,sectors,titles,prepare,workCost,bunkerCapacity,stackLimit,stackFireFactor} from './strongpoints.js';
import {catalog,materials} from './borough.js';
import {armyDomain,atWar} from './sim.js';
import {areaGoal,captureGoal,captureSummary,holdHours,marchStep} from './territory.js';
import {badge} from './forces.js';
import {seen} from './spy.js';
import {recordedDistrict} from './battleObservation.js';
import {benefit} from './services.js';

// Tactical overlays are control marks, not pictures of units or buildings.
function squad(enemy,group){
  return '<div class="forceCount '+(enemy?'foe':'ally')+'">'+group.reduce((n,a)=>n+a.u.length,0)+'</div>';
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
  const mission=a=>a&&activeAssaults(S).find(r=>r.owner===me&&r.dest===p&&r.ids.includes(a.id));
  const index=(list,i)=>list.findIndex(s=>s.kind===sectors[i]);
  const slot=(list,i)=>sectors.indexOf(list[i??0]?.kind);
  function name(i) {
    if(i<0)return '';
    return i===gate?titles[i]:catalog[city.plots[i].id][0];
  }
  let animation,tracker;
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Read-only preview for every objective. A held hostile gate delays inner
  // orders, while a blocked graph is distinct from a temporarily queued march.
  function reach(a,list,to){
    if(!a||!list[to]||!list[a.site??0])return {state:'unknown',label:''};
    const from=a.site??0;
    if(from===to)return {state:'here',label:'Army at position'};
    if(list[from].kind==='transport'&&atWar(G,me,list[from].owner))return {state:'queued',label:'Reachable after the gate is secure'};
    if(a.disruptedUntil>S.t)return {state:'queued',label:'Waiting for disruption to end'};
    const step=marchStep(G,p,a,list,to);
    if(!step)return {state:'blocked',label:'All approaches blocked'};
    const hours=Math.ceil((1-(a.march?.to===to?a.march.progress:0))/step);
    return {state:'reachable',label:'Reachable in '+hours+' h',hours};
  }
  function drawRoutes(all,list) {
    if(!animation && !reduced() && !S.paused && all.some(a=>a.march)){
      // Interpolate only visible formations. Stop when the province closes.
      animation=setTimeout(()=>{
        animation=null;
        if(panel.isConnected&&!panel.hidden&&panel.classList.contains('tactical'))drawRoutes(units(),map.siteList(p));
      },80);
    }
    tracker=null;
    c.clearRect(0,0,routes.width,routes.height);
    const selected=all.find(a=>a.id===armyId&&a.o===me&&!a.path.length);
    const target=index(list,pos),preview=reach(selected,list,target);
    if(preview.state==='reachable'&&selected.march?.to!==target){
      const from=slot(list,selected.site),to=slot(list,target);
      const start=grid[from],end=grid[to];
      const planned=streetPath?streetPath(from,to,selected):start&&end?route(start,end):[];
      if(planned.length>1){
        c.save();c.lineWidth=2;c.strokeStyle='#e4d5a1';c.setLineDash([4,5]);c.beginPath();
        for(const pair of planned)c.lineTo(...pair);
        c.stroke();c.restore();
      }
    }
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
      const progress=Math.min(.999,a.march.progress+(wait||S.paused||reduced()?0:map.frac||0)*(a.march.step||0));
      let distance=progress*lengths.reduce((n,d)=>n+d,0),i=0;
      while(i<lengths.length-1 && distance>=lengths[i])distance-=lengths[i++];
      const [x,y]=path[i],[u,v]=path[i+1],t=distance/(lengths[i]||1);
      c.strokeStyle='#202f35';c.lineWidth=7;c.beginPath();
      for(const pair of path)c.lineTo(...pair);
      c.stroke();
      c.setLineDash([8,6]);c.strokeStyle=color;c.lineWidth=3;c.stroke();c.setLineDash([]);
      c.save();
      if(a.id===armyId)tracker=[x+(u-x)*t,y+(v-y)*t];
      c.translate(x+(u-x)*t,y+(v-y)*t);
      c.rotate(Math.atan2(v-y,u-x));
      c.fillStyle=color;c.strokeStyle='#111';c.lineWidth=2;
      if(onFoot(a)){c.beginPath();c.arc(0,0,5,0,2*Math.PI);c.fill();c.stroke();}
      else{c.fillRect(-8,-5,16,10);c.strokeRect(-8,-5,16,10);}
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
        '<b>'+(old?'Repair ':'')+d.name+'</b><span>'+(type==='bunker'&&old?'Up to 35% less damage · '+old.hp+'/'+endurance(type,old)+' combat hours · '+bunkerCapacity(old)+' units':d.detail)+'</span><small>'+ (costText(cost)||'Full condition')+'</small></button>');
    }
    if(old?.type==='bunker' && (old.tier||1)<3){
      const cost=workCost('reinforce',old),damaged=old.hp<endurance('bunker',old);
      tray.insertAdjacentHTML('beforeend','<button data-work="reinforce" '+(damaged||cost.some((v,i)=>v>city.stock[i])?'disabled':'')+'>'+
        '<b>Reinforce · Level '+((old.tier||1)+1)+'</b><span>Six additional combat hours · two more units</span><small>'+
        (damaged?'Repair first':costText(cost))+'</small></button>');
    }
    if(old)tray.insertAdjacentHTML('beforeend','<button data-work="remove">Dismantle · No refund</button>');
  }
  function update(){
    const list=map.siteList(p),f=S.fronts[p],mine=S.prov.o[p]===me;
    const all=units(),own=all.filter(a=>a.o===me&&!a.path.length);
    const army=own.find(a=>a.id===armyId)||own[0];armyId=army?.id;
    const target=index(list,pos),site=list[target];
    const r=mission(army),control=r&&controlOf(r);
    const key=JSON.stringify([control,S.t,armyId,pos,S.prov.o[p],city.works,city.plots,editing,editing&&city.stock.map(Math.floor),!!f,mine,all.map(a=>[a.id,a.site,a.march,a.priority,a.path.length,a.u.length])]);
    if(key===last)return;last=key;
    if(f||!mine)editing=false;
    get('[data-action=districts]').textContent='Districts →';
    bar.innerHTML='<b></b><span></span>';
    const objective=mine&&f?.cityRules?'Enemy '+f.held+'/'+areaGoal(f)+' areas · '+(list[1].contested?'Gate contested':list[1].owner===me?'Gate secure':list[0].owner===me?'Protect Capitol':'Retake Capitol'):f&&captureSummary(f);
    bar.firstChild.textContent=f?(mine?'DEFENDING':'ASSAULT')+' · '+objective+' · '+f.timer+'/'+holdHours(f)+' h':'DEFENSE PLAN · '+Object.keys(city.works||{}).length+'/4 positions prepared';
    if(!mine&&!f)bar.firstChild.textContent='RECON · '+W.codes[S.prov.o[p]];
    const incident=f?.incident;
    bar.lastChild.textContent=incident && S.t-incident.at<4?incident.message+' · '+name(sectors.indexOf(incident.kind)):
      f?'Include gate and Capitol · Hold '+holdHours(f)+' h':mine?'Select a position to fortify or assign troops.':captureGoal(S,p);
    buttons.forEach((b,i)=>{if(!city.plots[i])b.replaceChildren();});
    for(const [i,b] of markers.entries()){
      b.querySelectorAll('span,.post,.forceCount,.smoke,.damage-sign').forEach(el=>el.remove());
      const idx=index(list,i),s=list[idx];
      delete b.dataset.reachable;
      if(!s){b.hidden=true;continue;}b.hidden=false;
      const here=all.filter(a=>!a.march && (a.site??0)===idx);
      const friends=here.filter(a=>a.o===me),foes=here.filter(a=>atWar(G,me,a.o));
      const danger=atWar(G,me,s.owner),w=city.works?.[s.kind];
      const visible=w && (mine||w.type!=='trap');
      b.className='position'+(i===pos?' chosen':'')+(danger?' hostile':'')+(s.contested?' clash':'');
      b.dataset.control=s.contested?'clash':danger?'hostile':s.owner===me?'held':'neutral';
      const state=s.contested?(s.flank!=null?'+'+(s.flankPct||20)+'%':'FIGHT'):f?.delayed?.includes(idx)?'BLOCKED':s.by!=null?Math.floor(100*s.progress)+'%':W.codes[s.owner];
      const record=recordedDistrict(G,p,s.kind,me);
      const strength=group=>badge(group.flatMap(a=>a.u));
      const friendCount=friends.reduce((n,a)=>n+a.u.length,0);
      const caption=name(i);
      b.insertAdjacentHTML('beforeend',(friends.length?squad(false,friends):'')+(foes.length?squad(true,foes):'')+
        (record?.smoke?'<div class="smoke" aria-hidden="true"></div>':'')+
        (record?.damage>0?'<div class="damage-sign" aria-hidden="true">✦</div>':'')+
        (visible?'<div class="post">'+defenses[w.type].name+'</div>':''));
      const effect=s.kind==='transport'?'Entry point · required for control':
        s.kind==='city'?'Capitol · required for control':s.kind==='military'?'Garrison · one control area':
        s.kind==='depot'?'Depot · one control area':'One control area';
      const approach=reach(army,list,idx);
      if(approach.state!=='unknown')b.dataset.reachable=approach.state;
      const summary=[caption,approach.label,'Owner '+W.codes[s.owner],state===W.codes[s.owner]?'':state,effect,benefit(s),record?.damage>0?'Structural condition '+(100-record.damage)+'%':'',record?.hit!=null?'Recorded damage · '+Math.max(0,S.t-record.hit)+' h ago':'',record?.change!=null?'Control changed · '+Math.max(0,S.t-record.change)+' h ago':'',friends.length?'Friendly '+strength(friends):'',f?.cityRules&&friendCount>stackLimit?'Crowded · '+Math.round(100*stackFireFactor(friendCount))+'% firepower per unit':'',
        foes.length?'Enemy '+strength(foes):'',visible?defenses[w.type].name+' '+w.hp+'/'+endurance(w.type,w)+(bunkerCapacity(w)&&mine?' · Garrison '+here.filter(a=>a.o===me).reduce((n,a)=>n+a.u.length,0)+'/'+bunkerCapacity(w)+' units · protects this district only':''):''].filter(Boolean).join(' · ');
      b.title=summary;b.setAttribute('aria-label',summary);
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
      foot.innerHTML='<select aria-label="Local army"></select><div class="orders"></div><button data-action="post"></button><button data-action="groupOrders">Group orders</button><button data-action="auto">Auto</button>'+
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
      (army.priority?.release>S.t?'Waiting for wing · '+(army.priority.release-S.t)+'h left':army.march?'Moving → '+label(army.march.to):order!=null?(current===order?'Holding ':'Ordered → ')+label(order):'Auto · '+label(current)):
      'Select a position, then Fortify.';
    if(r)info.textContent+=' · '+r.commander+' · '+control.level+' · '+(control.limits.loss?control.limits.loss+'% strength limit':'No strength limit')+' · '+control.limits.reinforcement+' reinforcements · '+control.limits.withdrawal+' withdrawal';
    if(r)bar.firstChild.textContent+=' · '+(r.forecast?.objective||'Approved objective');
    post.textContent=(site&&atWar(G,me,site.owner)?'Attack ':'Hold ')+name(pos)+(eta===Infinity?' · All approaches blocked':eta?' · '+eta+'h':'');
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
    if(action==='groupOrders'){
      const available=units().filter(a=>a.o===me&&!a.path.length);
      const i=index(list,pos);
      if(!available.length||i<0)return ui.toast('Select a formation and an objective.');
      const friendly=list[i].owner===me||G.allied(me,list[i].owner);
      const selection=()=>{
        const ids=new Set([...document.querySelectorAll('#groupRoster input:checked')].map(x=>+x.value));
        return available.filter(a=>ids.has(a.id));
      };
      ui.modal('<h2 class="ttl">Formation orders</h2><p id="groupGoal"></p>'+
        '<div id="groupRoster">'+available.map(a=>'<label class="row"><input type="checkbox" value="'+a.id+'" '+(a.id===armyId?'checked':'')+'> Formation #'+a.id+' · '+a.u.length+' units</label>').join('')+
        '</div><p>Attached units move together. A new objective follows the current street. Flank with 2+ formations. The lead waits up to 6h. Arrive within 4h at 45° for +20% firepower or 120° for +35%.</p><div id="flankPlan" aria-live="polite"></div>'+
        '<div class="actions"><button data-m="advance">'+(friendly?'Reinforce':'Advance')+'</button><button data-m="reserve">Hold in reserve</button>'+
        '<button data-m="flank">Flank</button><button data-m="fallback">Fall back to gate</button><button data-m="withdraw">Withdraw to a friendly province</button>'+
        '<button data-m="cancel">Cancel</button></div><p id="orderError" role="alert"></p>',order=>{
          if(order==='cancel')return ui.closeModal();
          const chosen=selection();
          const now=map.siteList(p);
          document.querySelector('#orderError').textContent='';
          if(order==='flank'&&!flank(now,chosen,true))return;
          const error=order==='flank'?null:now[i]?.kind!==list[i].kind?'Objective changed. Reopen orders.':localOrders(G,p,now,chosen,order,i);
          if(error){document.querySelector('#orderError').textContent=error;return;}
          for(const a of chosen){
            const r=mission(a);
            if(r){setOperationLevel(G,r.id,'Tactical');recordLocalOrder(G,r.id,a.id,order+' · '+now[i].name);}
          }
          armyId=chosen[0].id;ui.closeModal();last='';update();
        });
      const flank=flankPreview(document.querySelector('#modalCard'),G,p,list[i].kind,i);
      const preview=()=>{
        document.querySelector('#orderError').textContent='';
        flank(map.siteList(p),selection());
      };
      document.querySelector('#groupRoster').onchange=preview;
      preview();
      document.querySelector('#groupGoal').textContent='Objective · '+list[i].name;
      return;
    }
    if(action==='works'&&S.prov.o[p]===me&&!S.fronts[p])editing=true;
    if(action==='dismiss')editing=false;
    if(type) {
      const err=prepare(S,p,sectors[pos],type);
      if(err)ui.toast(err,true);else editing=false;
    }
    if(action==='post'||action==='auto') {
      const a=units().find(a=>a.o===me && a.id===armyId&&!a.path.length),i=index(list,pos);
      if(!a||i<0)return;
      const r=mission(a);
      if(action==='auto'){if(r)setOperationLevel(G,r.id,'Operational');else{a.priority=null;}}
      else {
        if(r){setOperationLevel(G,r.id,'Tactical');recordLocalOrder(G,r.id,a.id,list[i].name);}
        a.priority={p,i};
        if(a.march&&a.march.to!==i)a.priority.current=a.march.to;
      }
    }
    last='';update();
  }
  return {update,act,track(){
    const a=units().find(a=>a.o===me&&a.id===armyId&&!a.path.length);
    if(!a)return;
    return {id:a.id,slot:slot(map.siteList(p),a.site),pixel:a.march&&tracker};
  },project(fn,w,h,streets){
    streetPath=streets;
    point=fn;grid[gate]=[2,2];
    if(routes.width!==w||routes.height!==h){routes.width=w;routes.height=h;}
    if(panel.classList.contains('tactical'))drawRoutes(units(),map.siteList(p));
  },reset(){
    editing=false;tray.hidden=true;last='';rosterKey='';pos=gate;
    buttons.forEach(b=>{b.hidden=false;b.removeAttribute('aria-label');b.removeAttribute('title');delete b.dataset.control;delete b.dataset.reachable;});
  },escape(){if(!editing)return false;act('dismiss');return true;}};
}
