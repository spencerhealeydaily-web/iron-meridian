import {tacticalDesk} from './tacticalDesk.js';
import {duty} from './duty.js';
import {nationalColors} from './nationalColors.js';
import {officeFor,seat} from './seats.js';
import {standard} from './standards.js';
import {surveyURL} from './aerialPlans.js';
import {conference} from './conference.js';
import {sfx} from './sound.js';
import {fmtDate} from './state.js';
import {nm,fmtB} from './sim.js';
import {receiveAdvisor,dismissAdvisor} from './audience.js';

// The four desktop props and wall landmarks are placed in artwork coordinates.
// Keep country-specific landmarks out of the regional fallback pool.
export {officeFor} from './seats.js';
const offices={
  civil:[
    ['militaryRoom','Situation room',18.5,29,14,43],
    ['world','World map',51,22,34,30],
    ['brief','Daily brief',5,41,9,18],
    ['gov','Cabinet',38,44,6,11],
    ['window','Look outside',89,21,20,39],
    ['diplo','Diplomatic line',12,57,11,11],
    ['audience','Call chief of staff',51,53,19,10],
    ['laws','Bills & laws',22,80,28,24],
    ['borders','Immigration',56,79,32,20],
    ['terminal','Government network',83,56,18,27]
  ],
  military:[
    ['civilRoom','Executive office',12,36,16,54],
    ['radar','Tactical map',54,31,45,29],
    ['monitor','Intelligence',86,31,11,26],
    ['audience','Call military adviser',36,59,11,12],
    ['commander','Talk to commander',19,74,10,12],
    ['brief','Daily brief',90,81,14,12],
    ['operations','Operations table',50,78,45,14],
    ['military','Forces',69,59,11,12],
    ['terminal','Directory',83,65,11,13]
  ]
};
function desk(name){
  if(name==='office')return offices.civil;
  const china=name==='beijing';
  const coords={
    militaryRoom:[15,37,12,41],world:[51,25,26,28],window:[89,27,15,42],
    diplo:[17,72,10,9],audience:[50,58,14,16],laws:[24,86,24,13],
    brief:[54,85,17,13],terminal:[86,69,13,17]
  };
  if(name.startsWith('eur'))coords.terminal=[85,69,14,16];
  if(china)Object.assign(coords,{militaryRoom:[14,33,12,45],window:[92,23,14,41],audience:[51,53,16,20],brief:[53,81,17,14],world:[51,20,30,30],diplo:[16,66,11,11],terminal:[84,63,17,17]});
  return offices.civil.filter(([key])=>coords[key]).map(([key,label])=>[key,label,...coords[key]]);
}
const stations=[['assessments','Intelligence screen'],['satdesk','Satellite terminal'],['communications','Communications desk'],['nuclear','Strategic command'],['logistics','Logistics terminal'],['feeds','Video wall']];
const departments=[
 ['Situation room',stations],
 ['Domestic affairs',[['business','State business'],['brief','Daily brief'],['gov','Cabinet'],['nation','National accounts'],['econ','Economy & budget'],['laws','Bills & laws'],['borders','Immigration'],['media','Media'],['crime','Justice'],['security','Internal security']]],
 ['Foreign office',[['diplo','Diplomatic cables'],['un','United Nations'],['interv','Interventions'],['incidents','Intelligence'],['news','World news']]],
 ['High command',[['operations','Operations table'],['military','Armed forces'],['nuclear','Nuclear command'],['ops','Missions & decisions'],['world','World map']]],
 ['Analysis',[['research','Research'],['frontier','AI & automation'],['space','Space'],['stats','Statistics'],['log','Events'],['help','Handbook']]]
];
const $=id=>document.getElementById(id);
const button=(key,text)=>`<button data-office="${key}">${text}</button>`;

export class Residence {
  constructor(ui) {
    this.ui=ui;
    this.el=document.createElement('main');
    this.el.id='residence';
    this.el.hidden=true;
    document.body.append(this.el);
    this.el.onclick=e=>{
      const b=e.target.closest('button');
      if(!b) return;
      if(b.dataset.switch)return this.act(b.dataset.switch);
      if(b.dataset.sector!=null) {
        const p=+b.dataset.sector;
        // Keep the search, focus and scroll position behind the province camera.
        this.el.hidden=true;
        document.body.classList.remove('in-office');
        ui.openLocalCity(p,()=>{
          this.el.hidden=false;
          document.body.classList.add('in-office');
          this.refresh();
          b.focus({preventScroll:true});
        });
      } else if(b.dataset.office) this.act(b.dataset.office);
    };
    window.addEventListener('keydown',e=>{
      if($('executiveMeeting'))return;
      if(e.key!=='Escape' || $('audience')) return;
      const modal=$('modal');
      if(!modal.classList.contains('hidden')) {
        if(modal.onclick) ui.closeModal();
        e.stopImmediatePropagation();
      } else if(ui.tab && !ui.localCity) {
        ui.openTab(null);
        e.stopImmediatePropagation();
      } else if(this.radar && !ui.localCity && !ui.view && !ui.moveMode) {
        this.show('military');
        e.stopImmediatePropagation();
      }
    },true);
    document.addEventListener('click',e=>{
      if(e.target.closest('#executiveMeeting,#incomingCall'))return;
      if($('audience') || !$('modal').classList.contains('hidden') || ui.localCity) return;
      if(ui.tab && !e.target.closest('#drawer,#toast,[data-tab],#side,#unitbar')) {
        e.stopImmediatePropagation();
        ui.openTab(null);
      } else if(!ui.tab && this.active && this.station && !e.target.closest('.agencyScreen')) {
        e.stopImmediatePropagation();
        this.show(this.room);
      }
    },true);
    document.addEventListener('keydown',e=>{
      if($('executiveMeeting'))return;
      if(!this.active || ui.tab || !$('modal').classList.contains('hidden') || $('audience')) return;
      if(e.key==='Escape') {
        e.stopImmediatePropagation();
        if(this.station) this.show(this.room);
        else this.leave();
      } else if(e.key.startsWith('Arrow')) e.stopImmediatePropagation();
    },true);
  }
  get active(){ return !this.el.hidden; }
  leave(restore=true){
    this.endWalk?.();this.endWalk=null;
    if(!this.active) return;
    dismissAdvisor();
    this.el.hidden=true;
    this.el.replaceChildren();
    this.el.inert=false;
    document.body.classList.remove('in-office');
    this.ui.openTab(null);
    document.body.classList.add('quiet-map');

    if(restore && this.worldSelection) {
      const {G,view,sel,selArmy,selArmies}=this.worldSelection;
      const ui=this.ui;
      this.worldSelection=null;
      if(G===ui.G) {
        Object.assign(ui.map,{sel,selArmy,selArmies});
        ui.view=view;
        if(view) ui.renderSide();
      }
    }
    this.ui.map.dirty=true;
  }
  resetRadar(){
    this.clearWall?.();this.clearWall=null;
    const map=this.ui.map;
    if(this.radar && this.savedView) {
      Object.assign(map,this.savedView);
      this.savedView=null; map.wall=false; map.fling=null;
      document.body.classList.toggle('flatmap',!map.globeMain);
      map.clampCam();map.invalidate();
    }
    this.radar=false;
    document.body.classList.remove('radar-mode');
    $('atlasNav').querySelector('[data-room] span').textContent='Desk';
    $('atlasNav').querySelector('[data-room]').setAttribute('aria-label','Return to desk');
  }
  show(room='civil'){
    this.endWalk?.();this.endWalk=null;
    const ui=this.ui;
    if(!this.active && !this.radar) {
      const {sel,selArmy,selArmies}=ui.map;
      this.worldSelection={G:ui.G,view:ui.view,sel,selArmy,selArmies};
    }
    this.resetRadar();
    dismissAdvisor();
    ui.close(); ui.openTab(null); ui.closeCtx();
    this.station=null; this.room=room;
    this.threats=null;
    this.el.inert=false;
    const military=room==='military';
    const art=officeFor(ui.G.W.codes[ui.P]);
    this.el.dataset.interior=art;
    this.el.style.setProperty('--interior','url("assets/'+(art==='office'?'':'offices/')+art+'.webp")');
    this.el.hidden=false;
    this.el.dataset.room=room;
    document.body.classList.add('in-office');
    this.el.innerHTML=`<header><div><small>${military?'Situation room':'Executive office'}</small><h1 id="officeNation"></h1></div>
      <div id="officeDate"></div><button data-switch="${military?'civilRoom':'militaryRoom'}">${military?'Executive office':'Situation room'}</button><button data-office="menu" aria-label="Menu">☰</button></header>
      <div class="roomWindow" tabindex="0" aria-label="Look around the room"><section class="roomScene" aria-label="${military?'Situation room':'Executive office'}">
      ${(military?offices.military:desk(art)).map(([key,label,x,y,w,h])=>`<button data-office="${key}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%" aria-label="${label}"></button>`).join('')}
      </section></div>
      <aside class="dutyStrip" aria-live="polite"><small></small></aside>
      <footer><button data-office="world">World map</button><button data-office="walk">Walk office</button><span id="officePulse"></span>
      ${ui.fieldDraft?.S===ui.G.S?button('resume-field','Resume plan'):''}
      ${!military&&art!=='office'?button('gov','Cabinet')+button('borders','Immigration'):''}
      <button data-switch="operations" id="frontWatch">Operations</button></footer>`;
    $('officeNation').textContent=nm(ui.G,ui.P);
    const flag=standard(ui.G.W.codes[ui.P]);
    if(flag)this.el.querySelector('header').prepend(flag);
    const scene=this.el.querySelector('.roomScene');
    const backdrop=new Image();
    backdrop.onerror=()=>scene.classList.add('missingRoom');
    backdrop.src=military?'assets/situation.webp':'assets/'+(art==='office'?'':'offices/')+art+'.webp';
    this.el.style.setProperty('--national',nationalColors[ui.G.W.codes[ui.P]]||'#ba9552');
    this.refresh();
    const sc=this.el.querySelector('.roomWindow');
    sc.scrollLeft=(sc.scrollWidth-sc.clientWidth)/2;
  }
  refresh(){
    if(!this.active) return;
    const {P,G:{S},me:n}=this.ui;
    duty(this);
    const seat=this.ui.G.W.provinces[n.cap]?.n;
    $('officeDate').textContent=(seat?seat+'  ·  ':'')+fmtDate(S.t);
    const wars=S.wars.filter(([a,b])=>a===P||b===P).length;
    const mail=Object.values(S.unread||{}).reduce((a,b)=>a+b,0);
    $('officePulse').textContent=this.room==='military'?wars+' active wars   ·   '+Math.round(n.ammo||0)+' munitions   ·   '+Math.round(n.oil)+' oil':
      '$'+fmtB(n.money)+' treasury   ·   '+Math.round(n.gov?.approval??n.stab)+'% '+(n.gov?.approval!=null?'approval':'stability');
    const fronts=Object.keys(S.fronts).length;
    $('frontWatch').textContent=fronts?'Battles · '+fronts:'Operations';
    const threats=Number(!!S.alarm)+(S.ult?.length||0)+Object.keys(S.fronts).filter(p=>S.prov.o[p]===P).length;
    const emergency=this.room==='military'&&threats>0;
    this.el.classList.toggle('crisisWatch',emergency);
    if(emergency&&!this.alerting)sfx('alert');
    this.alerting=emergency;
    const shift=this.el.querySelector('.watchRoster');
    if(shift){
      const lead=n.gov?.cabinet?.defense?.name||'Duty officer';
      const staff=S.alarm?'Early warning team · Strategic command':Object.keys(S.fronts).some(p=>S.prov.o[p]===P)?'Regional command · Medical liaison':'Foreign office · Alliance liaison';
      shift.textContent=emergency?'Emergency watch · '+lead+' · '+staff:'Routine watch · Operations officer';
    }
    if(emergency)$('officePulse').textContent='Emergency watch · '+threats+' active alerts · '+(S.alarm?'Strategic command':'Defense staff on duty');
    const signal=(key,count,description)=>{
      const el=this.el.querySelector('.roomScene [data-office='+key+']');
      if(!el)return;
      el.classList.toggle('signal',!!count);
      el.setAttribute('aria-description',description);
    };
    const scheduled=S.morning?.day!==Math.floor(S.t/24)||S.morning.status==='pending';
    signal('brief',scheduled,scheduled?'Morning meeting available':'Daily brief');
    signal('monitor',threats,wars+' wars, '+threats+' alerts');
    signal('audience',threats,threats+' urgent alerts');
    signal('diplo',mail,mail+' unread messages');
    if(this.station==='monitor'){
      const lines=this.el.querySelectorAll('.signals strong');
      const own=S.armies.filter(a=>a.o===P);
      const values=[wars,threats,own.length,own.filter(a=>a.path.length||a.march||a.mis).length,Math.floor(n.ammo||0),Math.floor(n.oil)];
      lines.forEach((el,i)=>el.textContent=values[i].toLocaleString());
      this.el.querySelector('.signals time').textContent=fmtDate(S.t);
    }
    // Interrupt only for a new crisis while the player is at an idle desk.
    // Returning from government paperwork never opens the same report twice.
    if(this.threats!=null && threats>this.threats && !document.hidden &&
       !this.ui.tab && !this.station && !$('audience') && $('modal').classList.contains('hidden')) {
      sfx('knock');
      receiveAdvisor(this.ui,'military',k=>this.act(k));
    }
    this.threats=threats;
    if(this.station==='operations' && this.stamp!==S.t) this.list();
  }
  act(key){
    const ui=this.ui;
    dismissAdvisor();
    if(['borders','laws','brief'].includes(key)) sfx('paper');
    if(key==='audience') { sfx('knock'); sfx('steps'); }
    if(key==='diplo') sfx('phone');
    if(key==='terminal' || key==='operations') sfx('order');
    switch(key){
      case 'walk':{
        const trigger=this.el.querySelector('[data-office=walk]');
        if(!trigger||this.endWalk)return;
        trigger.disabled=true;
        return import('./officeWalk.js').then(({walk})=>{
          if(trigger.isConnected&&this.active&&!this.endWalk)this.endWalk=walk(this);
        }).catch(()=>ui.toast('Office walk requires WebGL. Desk controls are still available.',true))
          .finally(()=>trigger.disabled=false);
      }
      case 'civilRoom':return this.show('civil');
      case 'militaryRoom':return this.show('military');
      case 'back':return this.show(this.room);
      case 'radar':
        this.leave(false);
        this.radar=true;
        const map=ui.map;
        if(map.globeMain===undefined) map.initGlobe();
        this.savedView={cam:{...map.cam},globeMain:map.globeMain,gv:map.gv && {...map.gv},sel:map.sel};
        map.wall=true; map.globeMain=false; map.fling=null;
        document.body.classList.add('flatmap');
        map.cam.k=3;
        map.invalidate();
        document.body.classList.add('radar-mode');
        $('atlasNav').querySelector('[data-room] span').textContent='Situation room';
        $('atlasNav').querySelector('[data-room]').setAttribute('aria-label','Return to Situation Room');
        ui.map.focus(ui.me.cap,4);
        this.clearWall=tacticalDesk(map);
        return;
      case 'skyline': {
        const outlook=this.el.querySelector('.outlook');
        if(!outlook)return;
        const site=seat(ui.G,ui.P);
        if(!site)return;
        const wide=outlook.classList.toggle('skyline');
        const panel=outlook.querySelector('div');
        panel.style.setProperty('--vista','url("'+surveyURL(site.scene)+'")');
        panel.style.setProperty('--facing',site.mirror?'-1':'1');
        outlook.querySelector('[data-office=skyline]').textContent=wide?'Window':'Capital';
        const image=new Image();
        image.onerror=()=>{outlook.classList.remove('skyline');outlook.querySelector('[data-office=skyline]').hidden=true;};
        image.src=surveyURL(site.scene);
        duty(this);
        return;
      }
      case 'window': {
        this.station='window';
        this.el.querySelector('.roomWindow').inert=true;
        const [, ,x,y,w,h]=desk(this.el.dataset.interior).find(([k])=>k==='window');
        this.el.insertAdjacentHTML('beforeend',`<section class="agencyScreen outlook">
          <nav>${button('back','‹ Executive office')}<strong></strong>${button('skyline','Capital')}</nav>
          <div style="aspect-ratio:${w*16}/${h*9};background:var(--interior) ${(x-w/2)*100/(100-w)}% ${(y-h/2)*100/(100-h)}% / ${10000/w}% ${10000/h}%"></div></section>`);
        duty(this);
        this.el.querySelector('.outlook button').focus();
        return;
      }
      case 'monitor': {
        this.el.querySelector('.roomWindow').inert=true;
        this.station='monitor';
        const labels=['Active wars','Home alerts','Formations','On orders','Munitions','Oil reserves'];
        this.el.insertAdjacentHTML('beforeend',`<section class="agencyScreen signals">
          <nav>${button('back','‹ Situation room')}<time></time></nav>
          <div>${labels.map(l=>`<article>${l}<strong></strong></article>`).join('')}</div>
          <p class="watchRoster" role="status"></p><section class="stationKeys">${stations.map(([key,title])=>button(key,title)).join('')}</section>
          <nav>${button('incidents','Intelligence reports')}${button('military','Force roster')}</nav>
        </section>`);
        this.refresh();
        this.el.querySelector('.signals button').focus();
        return;
      }
      case 'resume-field':this.leave();return ui.resumeFieldOrder();
      case 'world':return this.leave();
      case 'commander':return conference(ui);
      case 'menu':return ui.menu();
      case 'audience':return receiveAdvisor(ui,this.room,k=>this.act(k));
      case 'operations':case 'terminal':return this.computer(key);
      case 'diplo':ui.dip=null;break;
    }
    ui.openTab(key);
  }
  computer(key){
    this.station=key;
    this.el.querySelector('.roomWindow').inert=true;
    this.el.querySelector('.agencyScreen')?.remove();
    const screen=document.createElement('section');
    screen.className='agencyScreen';
    const ops=key==='operations';
    screen.innerHTML=`<nav>${button('back','← Return')}<strong>${ops?'Operations table':'Government network'}</strong>${ops?button('radar','Tactical map'):''}</nav>
      <input type="search" autocomplete="off" aria-label="${ops?'Find a province':'Find a department'}" placeholder="${ops?'Find a province or country…':'Search departments, e.g. research…'}">
      <div class="agencyResults"></div>`;
    this.el.append(screen);
    const search=screen.querySelector('input');
    search.oninput=()=>this.list();
    search.onkeydown=e=>{if(e.key==='Enter') screen.querySelector('.agencyResults button')?.click();};
    this.list();
    if(innerWidth>650) search.focus();
  }
  list(){
    const q=this.el.querySelector('input').value.trim().toLowerCase();
    const results=this.el.querySelector('.agencyResults');
    if(this.station==='terminal'){
      results.innerHTML=departments.map(([dept,items])=>{
        const links=items.filter(([k,l])=>(dept+' '+l+' '+k).toLowerCase().includes(q));
        return links.length?`<section><h3>${dept}</h3>${links.map(([k,l])=>button(k,l)).join('')}</section>`:'';
      }).join('')||'<p>No matching department.</p>';
      return;
    }
    const {P,G:{W,S}}=this.ui;
    this.stamp=S.t;
    const entries=[];
    for(let p=0;p<W.P;p++){
      const owner=S.prov.o[p], label=W.provinces[p].n+' · '+nm(this.ui.G,owner);
      if(q && !label.toLowerCase().includes(q)) continue;
      const rank=S.fronts[p]?0:p===S.nations[P].cap?1:owner===P?2:3;
      entries.push({p,label,owner,rank});
    }
    entries.sort((a,b)=>a.rank-b.rank||a.label.localeCompare(b.label));
    results.replaceChildren();
    const group=document.createElement('section');
    group.className='sectorList';
    const heading=document.createElement('h3');
    heading.textContent=entries.length?'Province dossiers · '+entries.length:'No matching province';
    group.append(heading);
    let count=0;
    const more=document.createElement('button');
    more.textContent='More provinces';
    more.onclick=()=>{
      more.remove();
      for(const {p,label,owner} of entries.slice(count,count+40)){
        const b=document.createElement('button');
        b.dataset.sector=p;
        const action=document.createElement('small');
        action.textContent=S.fronts[p]?'Battle camera · '+Math.floor(S.prov.occ[p]*100)+'%':owner===P?'Inspect':'Recon';
        b.append(label,action);
        group.append(b);
      }
      count+=40;
      if(count<entries.length) group.append(more);
    };
    more.onclick();
    results.append(group);
  }
}
