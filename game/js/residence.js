import {sfx} from './sound.js';
import {fmtDate} from './state.js';
import {nm,fmtB} from './sim.js';
import {receiveAdvisor,dismissAdvisor} from './audience.js';
import {WallMap} from './wallmap.js';
import {IntelMonitor} from './intelmon.js';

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
    ['world','Wall map',51,25,41,29],
    ['incidents','Intelligence',83,24,12,21],
    ['audience','Call military adviser',48,56,20,12],
    ['brief','Daily brief',13,76,18,15],
    ['operations','Operations table',49,79,45,16],
    ['military','Forces',83,79,16,13]
  ]
};
const departments=[
 ['Domestic affairs',[['gov','Cabinet'],['nation','National accounts'],['econ','Economy & budget'],['laws','Bills & laws'],['borders','Immigration'],['media','Media'],['crime','Justice'],['security','Internal security']]],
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
        // [Claude] Remember the room and the open computer so the province view returns here.
        const back={room:this.room,station:this.station,query:this.el.querySelector('.agencyScreen input')?.value||''};
        this.leave();
        ui.returnRoom=back;
        ui.map.focus(p,5);
        ui.openProvince(p);
        ui.openLocalCity(p);
      } else if(b.dataset.office) this.act(b.dataset.office);
    };
    document.addEventListener('keydown',e=>{
      if(!this.active || !$('modal').classList.contains('hidden') || $('audience')) return;
      if(e.key==='Escape') {
        e.stopImmediatePropagation();
        if(ui.tab) ui.openTab(null);
        else if(this.station) this.show(this.room);
        else this.leave();
      } else if(e.key.startsWith('Arrow')) e.stopImmediatePropagation();
    },true);
  }
  get active(){ return !this.el.hidden; }
  leave(){
    if(!this.active) return;
    this.wall?.close(); this.wall=null; this.intel?.close(); this.intel=null;
    dismissAdvisor();
    this.el.hidden=true;
    this.el.replaceChildren();
    this.el.inert=false;
    document.body.classList.remove('in-office');
    this.ui.openTab(null);
    document.body.classList.add('quiet-map');
    document.querySelector('[data-tools]').setAttribute('aria-expanded','false');
    this.ui.map.dirty=true;
  }
  show(room='civil'){
    const ui=this.ui;
    dismissAdvisor();
    ui.close(); ui.openTab(null); ui.closeCtx();
    this.wall?.close(); this.wall=null; this.intel?.close(); this.intel=null;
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
      <footer>${button('brief','Daily brief')}${button('gov','Cabinet')}<span id="officePulse"></span>${button('terminal','Directory')}${button('world','Map ↗')}</footer>`;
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
    this.intel?.render();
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
      case 'back':return this.closeComputer();
      // [Claude] In the Situation Room the wall map zooms in; the office keeps the world-map exit.
      case 'world':return this.room==='military'?this.openWallMap():this.leave();
      case 'fullmap':return this.leave();
      // [Claude] The Situation Room's intelligence screens open as live monitors.
      case 'incidents':if(this.room==='military') return this.openIntel(); break;
      case 'menu':return ui.menu();
      case 'audience':return receiveAdvisor(ui,this.room,k=>this.act(k));
      case 'operations':case 'terminal':return this.computer(key);
      case 'diplo':ui.dip=null;break;
    }
    ui.openTab(key);
  }
  // [Claude] Zoom into the painted wall map, then hand over to the live display.
  openWallMap(view){
    if(this.room!=='military') this.show('military');
    this.el.querySelector('.agencyScreen')?.remove();
    this.station='wallmap';
    const scene=this.el.querySelector('.roomScene');
    const instant=!!view||matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.wall=new WallMap(this);
    if(instant) return this.wall.open(view);
    sfx('order');
    scene.classList.add('zoomWall');
    setTimeout(()=>{ if(this.station==='wallmap' && this.wall && !this.wall.el) this.wall.open(); },430);
  }
  closeWallMap(){
    const scene=this.el.querySelector('.roomScene');
    this.wall?.close(); this.wall=null; this.station=null;
    if(!scene) return;
    scene.classList.remove('zoomWall'); scene.classList.add('unzoomWall');
    setTimeout(()=>scene.classList.remove('unzoomWall'),450);
    this.el.querySelector('[data-office=world]')?.focus({preventScroll:true});
  }
  openIntel(){
    this.el.querySelector('.agencyScreen')?.remove();
    this.station='intel';
    this.intel=new IntelMonitor(this); this.intel.open();
  }
  closeIntel(){ this.intel?.close(); this.intel=null; this.station=null; }
  // [Claude] Close only the computer screen; the room behind it stays as it was.
  closeComputer(){
    this.el.querySelector('.agencyScreen')?.remove();
    this.station=null;
    this.el.querySelector('.roomWindow')?.focus({preventScroll:true});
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
