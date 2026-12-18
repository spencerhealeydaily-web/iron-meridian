import {conference} from './conference.js';
import {sfx} from './sound.js';
import {fmtDate} from './state.js';
import {nm,fmtB} from './sim.js';
import {receiveAdvisor,dismissAdvisor} from './audience.js';

const offices={
  civil:[
    ['militaryRoom','Situation room',19,28,17,35],
    ['world','World map',51,22,35,31],
    ['diplo','Diplomatic line',12,56,15,14],
    ['audience','Call chief of staff',48,54,18,10],
    ['laws','Bills & laws',22,81,28,23],
    ['borders','Immigration',53,80,29,22],
    ['terminal','Government network',83,55,21,28]
  ],
  // The conference room uses the rightmost 16:9 of the original panorama.
  military:[
    ['civilRoom','Executive office',13,25,20,28],
    ['radar','Tactical map',51,25,41,29],
    ['monitor','Intelligence',83,24,12,21],
    ['audience','Call military adviser',48,56,20,12],
    ['brief','Daily brief',13,76,18,15],
    ['operations','Operations table',49,79,45,16],
    ['military','Forces',83,79,16,13]
  ]
};
const departments=[
 ['Domestic affairs',[['brief','Daily brief'],['gov','Cabinet'],['nation','National accounts'],['econ','Economy & budget'],['laws','Bills & laws'],['borders','Immigration'],['media','Media'],['crime','Justice'],['security','Internal security']]],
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
      if(!this.active || !$('modal').classList.contains('hidden') || $('audience')) return;
      if(e.key==='Escape') {
        e.stopImmediatePropagation();
        if(this.station) this.show(this.room);
        else this.leave();
      } else if(e.key.startsWith('Arrow')) e.stopImmediatePropagation();
    },true);
  }
  get active(){ return !this.el.hidden; }
  leave(restore=true){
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
    this.el.hidden=false;
    this.el.dataset.room=room;
    document.body.classList.add('in-office');
    this.el.innerHTML=`<header><div><small>${military?'Situation room':'Executive office'}</small><h1 id="officeNation"></h1></div>
      <div id="officeDate"></div>${button('menu','Menu')}</header>
      <div class="roomWindow" tabindex="0" aria-label="Look around the room"><section class="roomScene" aria-label="${military?'Situation room':'Executive office'}">
      ${offices[room].map(([key,label,x,y,w,h])=>`<button data-office="${key}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"><span>${label}<i></i></span></button>`).join('')}
      </section></div>
      <footer>${button('brief','Daily brief')}${military?button('commander','Talk to commander'):button('gov','Cabinet')}<span id="officePulse"></span>${button('terminal','Directory')}${button('world','Map ↗')}</footer>`;
    $('officeNation').textContent=nm(ui.G,ui.P);
    this.refresh();
    const sc=this.el.querySelector('.roomWindow');
    sc.scrollLeft=(sc.scrollWidth-sc.clientWidth)/2;
    if(sc.scrollWidth>sc.clientWidth) {
      const note=document.createElement('aside');
      note.textContent='‹  Swipe to look around  ›';
      note.className='lookAround';
      this.el.append(note);
      setTimeout(()=>note.remove(),4200);
    }
  }
  refresh(){
    if(!this.active) return;
    const {P,G:{S},me:n}=this.ui;
    $('officeDate').textContent=fmtDate(S.t);
    const wars=S.wars.filter(w=>w.includes(P)).length;
    const mail=Object.values(S.unread||{}).reduce((a,b)=>a+b,0);
    $('officePulse').textContent=this.room==='military'?wars+' active wars   ·   '+Math.round(n.ammo||0)+' munitions   ·   '+Math.round(n.oil)+' oil':
      '$'+fmtB(n.money)+' treasury   ·   '+Math.round(n.gov?.approval??n.stab)+'% '+(n.gov?.approval!=null?'approval':'stability');
    const threats=(S.ult?.length||0)+Object.keys(S.fronts).filter(p=>S.prov.o[p]===P).length;
    const monitor=this.el.querySelector('[data-office=monitor] i');
    if(monitor) monitor.textContent=String(wars).padStart(2,'0')+' WARS  /  '+threats+' ALERTS';
    if(this.station==='monitor'){
      const lines=this.el.querySelectorAll('.signals strong');
      const own=S.armies.filter(a=>a.o===P);
      const values=[wars,threats,own.length,own.filter(a=>a.path.length||a.march||a.mis).length,Math.floor(n.ammo||0),Math.floor(n.oil)];
      lines.forEach((el,i)=>el.textContent=values[i].toLocaleString());
      this.el.querySelector('.signals time').textContent=fmtDate(S.t);
    }
    const aide=this.el.querySelector('[data-office=audience] i');
    // Interrupt only for a new crisis while the player is at an idle desk.
    // Returning from government paperwork never opens the same report twice.
    if(this.threats!=null && threats>this.threats && !document.hidden &&
       !this.ui.tab && !this.station && !$('audience') && $('modal').classList.contains('hidden')) {
      sfx('knock');
      receiveAdvisor(this.ui,'military',k=>this.act(k));
    }
    this.threats=threats;
    aide.textContent=threats?' · Urgent':'';
    const badge=this.el.querySelector('[data-office=diplo] i');
    if(badge) badge.textContent=mail?' · '+mail:'';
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
        return;
      case 'monitor': {
        this.station='monitor';
        const labels=['Active wars','Home alerts','Formations','On orders','Munitions','Oil reserves'];
        this.el.insertAdjacentHTML('beforeend',`<section class="agencyScreen signals">
          <nav>${button('back','‹ Situation room')}<time></time></nav>
          <div>${labels.map(l=>`<article>${l}<strong></strong></article>`).join('')}</div>
          <nav>${button('incidents','Intelligence reports')}${button('military','Force roster')}</nav>
        </section>`);
        this.refresh();
        return;
      }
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
    this.el.querySelector('.agencyScreen')?.remove();
    const screen=document.createElement('section');
    screen.className='agencyScreen';
    const ops=key==='operations';
    screen.innerHTML=`<nav>${button('back','← Return')}<strong>${ops?'Operations table':'Government network'}</strong></nav>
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
        action.textContent=S.fronts[p]?'Contested · '+Math.floor(S.prov.occ[p]*100)+'%':owner===P?'Inspect':'Recon';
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
