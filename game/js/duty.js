import {seat} from './seats.js';
import {calMs} from './state.js';
import {dayOfYear,provSeason} from './seasons.js';
import {sfx,ambience} from './sound.js';

export function conditions(G){
  const {S,W}=G,n=S.nations[S.player],p=n.cap,q=W.provinces[p];
  if(!q)return {hour:12,light:1,sky:'Clear'};
  const d=new Date(calMs(S.t)),day=dayOfYear(S.t);
  // Local solar time, not the legal time zone. The live calendar stores Eastern wall time.
  const utc=S.rt0!=null?new Date(S.rt0+Math.floor(S.t)*3600000/(S.rate||1)):d;
  const hour=(utc.getUTCHours()+utc.getUTCMinutes()/60+q.lon/15+24)%24;
  const lat=q.lat*Math.PI/180,decl=.409*Math.sin((day-81)*Math.PI/182.625);
  const elevation=Math.sin(lat)*Math.sin(decl)-Math.cos(lat)*Math.cos(decl)*Math.cos(hour*Math.PI/12);
  const season=provSeason(W,p,S.t);
  const roll=Math.abs(Math.sin(p*74+day*137+Math.floor(hour/4)*57)*131)%1;
  const wet=roll<(season.mud ? .56 : season.hot ? .09 : .23);
  return {hour:Math.floor(hour),light:Math.max(0,Math.min(1,(elevation+.12)*2.4)),
    sky:wet?(season.cold?'Snow':'Rain'):roll<.64?'Overcast':'Clear'};
}
export function duty(room){
  const {el,ui:{G,me:n}}=room,{S}=G;
  const {hour,light,sky}=conditions(G),secure=!!S.alarm||n.capitalShock>S.t||!!S.fronts[n.cap];
  el.classList.toggle('shelter',secure);
  el.dataset.sky=sky;
  el.style.setProperty('--shade',(.58*(1-light)+(sky==='Clear'?0:.09)).toFixed(2));
  const roster=el.querySelector('.dutyStrip');
  const meeting=S.business?.trip?.stage==='Summit';
  const role=secure?'defense':meeting?'foreign':hour<8?'intel':hour<16?'finance':'interior';
  const staff=n.gov.cabinet[role]?.name||'Duty officer';
  const assignment=secure?'Secure bunker · Command transferred':meeting?'Bilateral meeting':hour<8?'Night watch':hour<16?'Cabinet briefing':'Evening shift';
  const label=assignment+' · '+staff;
  if(roster.dataset.shift!==label){
    roster.dataset.shift=label;
    const card=document.createElement('span');
    card.textContent=label;
    card.className=secure||role==='intel'?'officer':'minister';
    const old=roster.querySelector('span:last-child');
    if(old){old.classList.add('depart');setTimeout(()=>old.remove(),450);}
    roster.append(card);
  }
  const street=room.room==='civil'&&!secure;
  roster.querySelector('small').textContent=String(hour).padStart(2,'0')+'h solar · '+sky+
    (ambience.on?(street?' · Distant traffic':' · Ventilation'):'');
  const now=performance.now();
  if(ambience.on&&!document.hidden&&!(room.nextNoise>now)){
    sfx(street?'traffic':'vent');room.nextNoise=now+7600;
  }
  const look=el.querySelector('.outlook strong');
  if(look)look.textContent=secure?'Secure link · Exterior feed unavailable':(look.closest('.skyline')?seat(G,S.player)?.title:G.W.provinces[n.cap]?.n)+' · '+hour+'h solar · '+sky;
}
