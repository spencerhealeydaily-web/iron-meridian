// Decisions are resolved in campaign hours. All outstanding promises, travel,
// case references and deadlines live in the save, never in a UI callback.
import {addNews,addLog,calMs} from './state.js';
import {holdsElections} from './government.js';
import {choice,consequence} from './decisions.js';
import {OIL,STEEL} from './data.js';
import {price,BASE} from './market.js';

const institutions={
  democracy:['Parliament','media','Impeachment vote','Interim prime minister'],
  hybrid:['National assembly','security','Confidence vote','Acting president'],
  junta:['Officer council','military','Command challenge','Interim commander'],
  autocracy:['State council','security','Leadership ballot','Council chair'],
  theocracy:['Clerical council','clergy','Council review','Interim guardian']
};
const calendar={
  USA:[704,'Independence Day','RUS'],CHN:[1001,'National Day','JPN'],FRA:[714,'National Day','DEU'],
  IND:[815,'Independence Day','PAK'],PAK:[814,'Independence Day','IND'],RUS:[612,'Russia Day','USA'],
  JPN:[211,'National Foundation Day','CHN'],DEU:[1003,'Unity Day','FRA'],KOR:[815,'Liberation Day','JPN'],
  CAN:[701,'Canada Day','USA'],MEX:[916,'Independence Day','USA'],BRA:[907,'Independence Day','ARG'],
  TUR:[1029,'Republic Day','GRC'],GRC:[325,'Independence Day','TUR'],AUS:[126,'Australia Day','NZL'],
  UKR:[824,'Independence Day','RUS'],IDN:[817,'Independence Day','NLD'],ITA:[602,'Republic Day','AUT'],
  ESP:[1012,'National Day','PRT'],POL:[1111,'Independence Day','DEU'],GBR:[1111,'Armistice Day','DEU']
};
const clamp=x=>Math.min(100,Math.max(0,Math.round(x)));
const name=(G,i)=>G.W.countries[G.W.codes[i]].name;
const war=S=>S.wars.some(([a,b])=>a===S.player||b===S.player);
const file=S=>S.business??={};
const trust=(g,d)=>{g.amod=(g.amod||0)+d;g.approval=clamp(g.approval+d);};
function announce(S,head,text){
  addLog(S,'diplo',head+' · '+text,{a:S.player});
  addNews(S,{kind:'politics',a:S.player,head,text});
  file(S).latest=head+' · '+text;
}
export function council(G){
  const {S,W}=G,o=S.player,n=S.nations[o],g=n.gov,b=S.business||{},w=war(S);
  const [body,key,trial,heir]=institutions[g.regime]||institutions.hybrid;
  const cabinet=Object.values(g.cabinet).filter(Boolean);
  const loyal=Math.round(cabinet.reduce((s,m)=>s+m.loy,0)/Math.max(1,cabinet.length));
  const coalition=clamp((g.blocs[key]+(w?g.blocs.military:g.blocs.business))/2);
  const support=clamp(.35*loyal+.35*coalition+.30*g.approval+(b.deal>S.t?9:0)-(n.lameDuck>S.t?10:0));
  const code=W.codes[o],resource=(OIL[code]||0)<(STEEL[code]||0)?'oil':'steel';
  const dependency=!(resource==='oil'?OIL:STEEL)[code];
  const shock=dependency?Math.max(0,Math.min(.35,price(G,resource)/BASE[resource]-1)):0;
  const lead=g.cabinet[w?'defense':'finance'];
  return {body:code==='USA'&&g.regime==='democracy'?'Congress':body,trial,heir:code==='USA'&&g.regime==='democracy'?'Vice president':heir,
    loyal,coalition,support,w,resource,shock,dependency,lead,threshold:g.regime==='democracy'?51:55,
    cost:w?.3:.15,pressure:S.homeResponse?.pressure||0,elect:holdsElections(G,o)&&n.lead?.elect!=null};
}
export function orderFactor(G,t){
  const {S}=G,b=S.business;
  if(!b?.doctrine&&!(b?.authority>S.t))return 1;
  const focused=b.doctrine==='expeditionary'?/air|fighter|bomber|ship|destroyer|carrier|submarine|transport|heli|frigate/.test(t):
    b.doctrine==='territorial'&&/infantry|tank|artillery|armor|ifv|engineer/.test(t);
  const factor=b.doctrine?(focused?.84:1.08)*(1+council(G).shock):1;
  return factor*(b.authority>S.t&&war(S)?.8:1);
}
function dispatch(G){
  const {S,W}=G,b=S.business,h=S.warHeadline;
  if(!h||b?.reportedBattle===h.bid||S.t-h.t>168)return '';
  const pledge=b?.promise?.kind==='peace'&&!b.promise.done?' How will you keep your peace pledge?':' Will you publish the casualty report?';
  return (h.result==='won'?'Victory':'Defeat')+' at '+W.provinces[h.p].n+' · '+h.lost+' units lost.'+pledge;
}
function findings(S){
  return S.integrity?.actors?.find(a=>a.status==='documented'&&a.evidence>=70&&!a.publicAt);
}
function leak(S){
  return S.cards?.reports?.find(r=>r.delta<0&&r.at<=S.t&&r.at>(S.business?.reported??-1));
}
export function mandateReview(G){
  const {S}=G,n=S.nations[S.player],b=S.business,p=b?.promise;
  if(!p||p.done)return;
  const kept=p.kind==='peace'?!war(S):n.money>=p.target;
  p.done=true;
  const text=p.label+' · '+(kept?'Kept. Approval +6.':'Broken. Approval −10.');
  trust(n.gov,kept?6:-10);
  consequence(S,p.id,text,true);announce(S,'Campaign fact check',text);
}
function transfer(G,reason){
  const {S}=G,b=file(S),n=S.nations[S.player],g=n.gov,c=council(G);
  b.review=0;b.successor=c.heir;b.recovery=S.t+24*30;b.authority=0;b.deal=0;
  n.mandate=0;n.lameDuck=S.t+24*180;
  if(n.lead)n.lead.since=S.t;
  if(b.promise&&!b.promise.done){consequence(S,b.promise.id,'Administration left office.',true);delete b.promise;}
  if(b.trip){consequence(S,b.trip.id,'Delegation recalled.',true);delete b.trip;}
  g.blocs.military=clamp(g.blocs.military+5);
  announce(S,reason,c.heir+' assumes office. War powers lapse. Rebuild support for 30 days.');
}
export function electionResult(G,won){
  if(!won&&G.S.business&&!G.S.business.successor)transfer(G,'Incumbent defeated');
}
function dateEvent(G,b){
  const {S,W}=G,o=S.player,n=S.nations[o],d=new Date(calMs(S.t)),year=d.getUTCFullYear();
  const [date,title,rival]=calendar[W.codes[o]]||[101,'New Year',null];
  if(year===b.observed||100*(1+d.getUTCMonth())+d.getUTCDate()!==date)return;
  b.observed=year;
  const r=W.cidx[rival],tense=r!=null&&S.nations[r]?.alive&&(G.atWar(o,r)||G.op(o,r)<-20);
  const unrest=n.stab<50||(S.homeResponse?.pressure||0)>=30;
  trust(n.gov,unrest?-2:2);
  if(tense)n.gov.blocs.military=clamp(n.gov.blocs.military+3);
  announce(S,title,(unrest?'Demonstrations at the ceremony. Approval −2.':'Public ceremonies. Approval +2.')+
    (tense?' Tensions with '+name(G,r)+' rally military support +3.':''));
}
export function businessTick(G){
  const {S}=G,o=S.player,n=S.nations[o],g=n.gov,b=S.business;
  if(!b)return;
  dateEvent(G,b);
  if(b.promise&&!b.promise.done&&(S.t>=b.promise.due||!holdsElections(G,o)))mandateReview(G);
  const trip=b.trip;
  if(trip){
    if(S.alarm||n.capitalShock>S.t||S.fronts[n.cap]||!S.nations[trip.to]?.alive||S.prov.o[trip.dest]!==trip.to||G.atWar(o,trip.to)){
      consequence(S,trip.id,'Visit interrupted by emergency.',true);delete b.trip;
      announce(S,'State visit cancelled','The delegation has been recalled.');
    }else if(S.t>=trip.due){
      if(trip.stage==='Motorcade'){trip.stage=trip.plane;trip.due+=trip.hours;}
      else if(trip.stage===trip.plane){trip.stage='Summit';trip.due+=24;addLog(S,'diplo','Delegation arrived in '+name(G,trip.to)+'. Meet within 24 hours.');}
      else if(trip.stage==='Summit'){trip.stage='Returning';trip.due+=trip.hours+1;G.addOp(trip.to,o,-3);consequence(S,trip.id,'Meeting missed. Relations −3.',true);}
      else delete b.trip;
    }
  }
  const pact=b.pact;
  if(pact&&S.t>=pact.due){
    const ok=pact.paid&&S.nations[pact.to]?.alive&&!G.atWar(o,pact.to);
    if(S.nations[pact.to]?.alive)G.addOp(pact.to,o,ok?8:-7);
    if(ok)g.blocs[pact.bloc]=clamp(g.blocs[pact.bloc]+5);
    const text=name(G,pact.to)+(ok?' · Joint program opened. Relations +8, '+pact.bloc+' +5.':' · Commitment failed. Relations −7.');
    consequence(S,pact.id,text,true);announce(S,'Summit review',text);delete b.pact;
  }
  if(b.review&&b.review<=S.t){
    b.review=0;
    if(council(G).support<45)transfer(G,council(G).trial+' removes incumbent');
    else announce(S,'Leadership survives review','The governing coalition held.');
  }
  if(S.t>=(b.nextCheck||0)){
    b.nextCheck=S.t+168;
    const pressure=S.homeResponse?.pressure||0;
    if(pressure>=30){
      const m=g.cabinet.defense;
      if(m)m.loy=clamp(m.loy-4);
      g.blocs.military=clamp(g.blocs.military-3);
      trust(g,-3);announce(S,'Families demand peace','Military support and approval −3. Open peace talks.');
    }
    if(!b.successor&&!b.review&&(g.approval<30||g.blocs.military<25||pressure>=70)){
      b.review=S.t+72;announce(S,council(G).trial,'Reach 45 support within 72 hours to retain office.');
    }
  }
}
export function businessAction(G,key,to){
  const {S,W}=G,o=S.player,n=S.nations[o],g=n.gov,c=council(G),b=S.business||{};
  const blocked='Conditions changed. Check the current brief.';
  if(!S.business&&key!=='start')return blocked;
  if(key==='start'&&!S.business){file(S);businessTick(G);return 'Administration convened.';}
  if(key==='deal'&&!(b.deal>S.t)&&n.money>=.1){
    n.money-=.1;b.deal=S.t+72;g.blocs.labor=clamp(g.blocs.labor+3);
    return 'Labor agreement secured. Support +9 for three days.';
  }
  if(key==='vote'&&!(b.nextVote>S.t)&&!b.successor&&c.lead&&n.money>=c.cost){
    b.nextVote=S.t+168;
    const passed=c.support>=c.threshold;
    if(passed){
      n.money-=c.cost;
      if(c.w)b.authority=S.t+168;
      else {n.stab=clamp(n.stab+4);trust(g,2);}
    }else trust(g,-2);
    const result=c.body+(passed?' approves ':' rejects ')+(c.w?'mobilization':'the relief budget');
    b.vote=result;
    choice(S,result,c.support+'% support',c.lead.name+' presented the bill.');
    announce(S,result,passed?(c.w?'Seven days of accelerated procurement.':'Stability +4, approval +2.'):'Approval −2. Retry next week.');
    return result;
  }
  if(['territorial','expeditionary'].includes(key)&&!(b.retool>S.t)&&!b.successor&&g.cabinet.defense){
    b.doctrine=key;b.retool=S.t+168;return 'Industry retooled for '+key+' orders.';
  }
  if(['peace','reserve'].includes(key)&&c.elect&&!b.successor&&(!b.promise||b.promise.done&&b.promise.election!==n.lead.elect)){
    const target=Math.ceil(n.money*100+20)/100;
    const label=key==='peace'?'End all wars':'Hold $'+target+'B in reserves';
    const id=choice(S,'Televised debate',label,'Record checked in 30 days or by election day.',{pending:true}).id;
    b.promise={kind:key,id,label,target,due:Math.min(S.t+720,n.lead.elect),election:n.lead.elect};
    announce(S,'Debate broadcast',label+'. Opposition demands a public fact check.');
    return label;
  }
  if(key==='recover'&&b.successor&&S.t>=b.recovery&&c.support>=50){
    delete b.successor;n.lameDuck=S.t;n.mandate=S.t+720;
    announce(S,'Confidence restored','New cabinet confirmed for a fresh mandate.');return b.latest;
  }
  if(key==='resign'&&b.review){b.review=0;transfer(G,'Incumbent resigns');return b.latest;}
  if(['publish','decline'].includes(key)&&!(b.press>S.t)){
    const a=findings(S),r=leak(S);
    if(!a&&!r&&!(dispatch(G)||b.promise||b.pact||b.nextVote))return blocked;
    b.press=S.t+48;
    const battleQuestion=!a&&!r&&dispatch(G);
    let text;
    if(a){
      a.publicAt=S.t+1;
      text='Independent investigation · '+a.conduct+' ('+a.evidence+' evidence).';
      g.blocs.media=clamp(g.blocs.media-5);
    }else if(r){b.reported=r.at;text='Leaked review corroborated · '+r.title+' · '+r.summary;}
    else if(dispatch(G)){text=dispatch(G);b.reportedBattle=S.warHeadline.bid;}
    else text=b.pact?'Bilateral commitment '+(b.pact.paid?'funded.':'awaiting funds.'):
      b.promise?'Public pledge · '+b.promise.label+(b.promise.done?' · reviewed':' · pending'):'Last budget vote · '+b.vote;
    const open=key==='publish',delta=open?(a||r?-2:0):-5;
    trust(g,delta);g.blocs.media=clamp(g.blocs.media+(open?2:-4));
    if(!open&&(a||battleQuestion)&&!b.successor&&!b.review)b.review=S.t+72;
    choice(S,'Press conference',open?'Release records':'Decline comment',text);
    announce(S,open?'Breaking · Records released':'Breaking · Executive declines comment',text+' Approval '+delta+'.');
    return b.latest;
  }
  if(['trade','relief'].includes(key)&&!b.trip&&!b.pact&&!b.successor&&Number.isInteger(to)&&to!==o&&S.nations[to]?.alive&&
    !G.atWar(o,to)&&!S.alarm&&!S.fronts[n.cap]&&!(n.capitalShock>S.t)&&n.money>=.05&&g.cabinet.foreign){
    const dest=S.nations[to].cap;
    if(!W.provinces[dest]||S.prov.o[dest]!==to)return blocked;
    const hours=Math.max(1,Math.ceil(W.dist(n.cap,dest)/850));
    const id=choice(S,'State visit · '+name(G,to),key,'Travel costs $0.05B. Meet within 24h of arrival.',{pending:true}).id;
    n.money-=.05;b.trip={to,dest,hours,stage:'Motorcade',due:S.t+1,plane:W.codes[o]==='USA'?'Air Force One':'State aircraft',key,id};
    return 'Motorcade departing for the airfield.';
  }
  const t=b.trip;
  if(t?.stage==='Summit'&&key==='meet'&&S.t<t.due&&!G.atWar(o,t.to)&&!S.alarm){
    t.stage='Returning';t.due=S.t+1+t.hours;
    const needed=t.key==='trade'?10:-20;
    if(G.op(t.to,o)<needed){consequence(S,t.id,'Host declined terms.',true);return 'Host declined the agreement.';}
    b.pact={id:t.id,to:t.to,due:S.t+168,bloc:t.key==='trade'?'business':'labor',key:t.key};
    announce(S,'Joint statement',name(G,t.to)+' accepts the '+t.key+' initiative. Fund within seven days.');
    return b.latest;
  }
  if(key==='fund'&&b.pact&&!b.pact.paid&&b.pact.due>S.t&&n.money>=.2){
    n.money-=.2;b.pact.paid=true;return 'Funding released.';
  }
  return blocked;
}

export function businessHTML(G,esc){
  const {S,W}=G,o=S.player,n=S.nations[o],g=n.gov,b=S.business,c=council(G);
  const button=(k,l,disabled=false)=>'<button data-act="business" data-key="'+k+'" '+(disabled?'disabled':'')+'>'+esc(l)+'</button>';
  const section=(title,body,buttons='')=>'<section class="sec"><h3>'+esc(title)+'</h3><p>'+esc(body)+'</p><div class="actions">'+buttons+'</div></section>';
  const left=t=>Math.max(0,Math.ceil(t-S.t))+'h';
  let h='<div class="kick">'+esc(name(G,o))+'</div><h2 class="ttl">State business</h2>';
  if(!b)return h+section('Convene the administration','Enable public ceremonies, leadership reviews, campaign accountability and diplomatic visits in this save. Below 30 approval or 25 military support, your office faces a review.',button('start','Convene cabinet'));
  if(b.latest)h+='<p class="note">'+esc(b.latest)+'</p>';
  if(b.review)h+=section(c.trial,'Hold 45 support in '+left(b.review)+' or lose office.',button('resign','Resign and continue as successor'));
  if(b.successor)h+=section(b.successor,'Caretaker government · restore 50 support · '+left(b.recovery),button('recover','Confirm cabinet',S.t<b.recovery||c.support<50));
  h+=section(c.body+' · '+c.support+'% / '+c.threshold+'%',(c.lead?.name||'Minister absent')+' · Cabinet loyalty '+c.loyal+' · Coalition '+c.coalition+
    ' · Approval '+g.approval+' · Military '+g.blocs.military+' · Peace pressure '+c.pressure+'/100. '+(c.w?'Mobilization speeds orders by 20% for one week at war.':'Relief adds 4 stability and 2 approval.')+' Defeat costs 2 approval.',
    button('deal',b.deal>S.t?'Coalition +9 · '+left(b.deal):'Labor deal · $0.1B',b.deal>S.t||n.money<.1)+
    button('vote',b.nextVote>S.t?'Next vote · '+left(b.nextVote):'Call vote · $'+c.cost+'B',b.nextVote>S.t||b.successor||!c.lead||n.money<c.cost)+
    '<button data-act="desk" data-dest="gov">Cabinet</button><button data-act="desk" data-dest="diplo">Peace talks</button>');
  h+=section('Force planning · '+(b.doctrine||'balanced'),'Territorial favors ground forces. Expeditionary favors air and naval orders. Selected lines take 16% less time, others 8% longer. '+(c.dependency?'Imported ':'Domestic ')+c.resource+' · price delay +'+Math.round(c.shock*100)+'%.'+(b.authority>S.t?' Mobilization · '+left(b.authority):'')+(b.retool>S.t?' Retool in '+left(b.retool):''),
    ['territorial','expeditionary'].map(k=>button(k,k,b.retool>S.t||b.successor||!g.cabinet.defense)).join(''));
  if(c.elect&&!b.successor)h+=section('Televised debate',b.promise?.election===n.lead.elect?b.promise.label+' · '+(b.promise.done?'Reviewed':left(b.promise.due)):'Opposition leader · “You have '+(S.totalCombatLosses||0)+' recorded losses. Will you deliver peace or build reserves?” Fulfill in 30 days or by election day for +6 approval. Failure costs 10.',
    b.promise?.election===n.lead.elect?'':button('peace','End all wars')+button('reserve','Grow reserves by $0.2B'));
  const a=findings(S),r=leak(S);
  if(dispatch(G))h+=section('Defense cabinet',S.warHeadline.result==='won'?'Use the victory to pursue terms. A battle win alone will not fulfill a peace pledge.':'Review losses and reinforce exposed positions before the next assault.','<button data-act="desk" data-dest="brief">Review wars</button>');
  h+=section('Press conference',a?'Reporters have a documented ethics case. Refusal triggers review.':r?'An internal review leaked. Will you release the findings?':dispatch(G)||'Will you put your latest commitment or vote on record? Refusal costs 5 approval.',
    (a||r||dispatch(G)||b.promise||b.pact||b.nextVote?button('publish',b.press>S.t?'Next briefing · '+left(b.press):'Release records',b.press>S.t)+button('decline','Decline comment',b.press>S.t):'')+'<button data-act="lawmaking">Investigations</button>');
  const t=b.trip,p=b.pact;
  if(t)h+=section(t.stage+' · '+name(G,t.to),W.provinces[t.dest].n+' · '+t.key+' · '+left(t.due)+' · '+t.hours+'h flight · Host opinion '+Math.round(G.op(t.to,o)),t.stage==='Summit'?button('meet','Hold bilateral meeting'):'');
  if(p)h+=section(name(G,p.to)+' · '+p.key,'Review in '+left(p.due)+'. Delivery earns 8 relations and 5 '+p.bloc+' support. Default loses 7 relations.',button('fund',p.paid?'Funded':'Fund · $0.2B',p.paid||n.money<.2));
  if(!t&&!p&&!b.successor){
    const list=W.codes.map((_,i)=>i).filter(i=>i!==o&&S.nations[i].alive&&!G.atWar(o,i)).sort((a,b)=>name(G,a).localeCompare(name(G,b)));
    h+=section('State visit','Flight · $0.05B. Meet within 24h of arrival. Trade needs host opinion +10, relief −20. Sign and fund $0.2B within a week.',
      '<select style="width:100%;max-width:100%" id="summitHost" aria-label="Host country">'+list.map(i=>'<option value="'+i+'">'+esc(name(G,i))+' · '+Math.round(G.op(i,o))+'</option>').join('')+'</select>'+button('trade','Trade visit')+button('relief','Relief visit'));
  }
  return h;
}
