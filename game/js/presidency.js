import {businessTick} from './stateBusiness.js';
import {reviewRegions} from './regions.js';
import {responseTick,consequence,choice} from './decisions.js';
// Saved decisions use game hours. Rendering and speech never advance the simulation.
import {addLog} from './state.js';
import {addOp,nm} from './sim.js';
import {office} from './voice.js';
import {areaGoal,holdHours} from './territory.js';

export function agendaState(S){
  if(S.presidency?.player!==S.player)
    S.presidency={player:S.player,serial:0,items:[],stages:{},nextCall:0,day:-1};
  return S.presidency;
}
const day=S=>Math.floor(S.t/24);
const pending=m=>['waiting','later','open'].includes(m.status);
function file(S,data){
  const book=agendaState(S);
  const m={id:++book.serial,at:S.t,status:'waiting',lines:[],...data};
  book.items.unshift(m);
  book.items=book.items.filter((x,i)=>i<24||x.id===book.promise?.id||pending(x)||x.status==='missed');
  return m;
}
function fronts(S){
  return Object.entries(S.fronts||{}).filter(([p,f])=>f.cityRules&&S.prov.o[p]===S.player)
    .sort((a,b)=>b[1].timer-a[1].timer||b[1].held-a[1].held);
}
function field(G,p,f){
  const city=G.W.provinces[p].n,gate=f.sites.find(s=>s.kind==='transport');
  const danger=gate?.owner!==G.S.player||gate.contested;
  return {p:+p,source:'Field command · '+city,confidence:'high',
    report:city+' is under attack. The enemy holds '+f.held+' of the '+areaGoal(f)+' areas needed. '+(f.reason||'Fighting continues')+'.',
    advice:danger?'Contest the gate and protect the Capitol. Losing either breaks enemy consolidation.':'Keep a reserve near the gate and check the supply route before moving the garrison.',
    risk:'The enemy needs both the gate and Capitol for '+holdHours(f)+' consecutive hours. Their current hold is '+f.timer+' h.'};
}
export function morning(G){
  const {S}=G,b=agendaState(S);
  if(b.day===day(S))return b.items.find(m=>m.kind==='morning'&&m.day===b.day);
  const n=S.nations[S.player],list=S.brief?.day===day(S)?S.brief.items:[];
  const urgent=fronts(S)[0], intel=list.find(x=>x.cat==='intel'&&x.text.startsWith('Enemy'));
  const lead=intel||list.find(x=>['Domestic security','National police','Interior ministry'].includes(x.src))||list.find(x=>x.cat==='home');
  const change=b.approval==null?null:Math.round(n.gov.approval-b.approval);
  const trend=change?' Approval has '+(change>0?'risen':'fallen')+' by '+Math.abs(change)+' points since the previous briefing.':'';
  const info=urgent?field(G,...urgent):{
    source:lead?.src||'Treasury',confidence:lead?.conf||'high',p:lead?.p,
    report:(lead?.text||'Treasury reserves stand at $'+n.money.toFixed(2)+'B.')+trend,
    advice:intel?'Request a fresh reconnaissance pass before committing reserves.':n.money<0?'Review debt service before promising new spending.':'Check the least supportive constituencies in Cabinet before bringing forward a bill.',
    risk:intel?'Positions may have changed since the report.':n.money<0?'Additional commitments could increase the cost of borrowing.':'Low support makes it harder to keep the cabinet together.'};
  b.approval=n.gov.approval;b.day=day(S);
  return file(S,{kind:'morning',day:b.day,title:'Cabinet priorities',debate:b.promise?[]:cabinetDebate(G),prior:b.lastPromise,speaker:'Cabinet secretary',due:24*(b.day+1),...info});
}
function close(m,status,line){
  m.status=status;
  if(line)m.lines.push(['Record',line]);
}
function validOffer(S,m){
  if(m.warId)return S.nations[m.country]?.alive&&S.decisions?.some(r=>r.id===m.warId&&!r.closed)
    &&S.treaties.some(t=>t.type==='alliance'&&[t.a,t.b].includes(S.player)&&[t.a,t.b].includes(m.country));
  return S.nations[m.country]?.alive&&S.offers?.some(x=>x.id===m.offer&&x.from===m.country&&(x.expires==null||x.expires>S.t));
}
function relation(G,m,delta){
  consequence(G.S,m.warId,nm(G,m.country)+' · '+m.status+' consultation · Relations '+(delta>0?'+':'')+delta);
  addOp(G,m.country,G.S.player,delta);
  addLog(G.S,'diplo',nm(G,m.country)+' · '+m.status+' call · Relations '+(delta>0?'+':'')+delta,{a:m.country,b:G.S.player});
}
export function officeTick(G){
  const {S}=G;
  if(S.over||!S.nations[S.player]?.alive||!S.nations[S.player].gov)return;
  const b=agendaState(S);
  settlePromise(G);
  businessTick(G);
  reviewRegions(G,report=>file(S,{kind:'regional',due:S.t+12,...report}));
  responseTick(G,(r,ally)=>{
    file(S,{kind:'leader',warId:r.id,title:nm(G,ally)+' · Alliance call',country:ally,
      speaker:office(G,ally),due:S.t+6,source:'Alliance liaison',confidence:'confirmed',
      report:r.title+'. Our cabinet needs to understand your intentions before we brief parliament.',
      advice:'Consult on the alliance. This call authorizes no deployments.',
      risk:'Answer for +2 relations. Declining costs 3. A missed call costs 1, recoverable by calling back.'});
  });
  for(const m of b.items){
    if(!pending(m)&&m.status!=='missed')continue;
    if(m.kind==='leader'&&!validOffer(S,m)){close(m,'expired',m.warId?'Alliance consultation closed.':'The offer is no longer available.');continue;}
    if(m.kind==='command'&&(!S.fronts[m.p]||S.prov.o[m.p]!==S.player)){
      close(m,'closed','This front has ended.');continue;
    }
    if(m.status==='missed'){
      if(S.t>=m.due+24)close(m,'expired','The callback window has closed.');
    }else if(S.t>=m.due){
      if(m.kind==='leader'){close(m,'missed','No answer. Return the call within 24 hours.'); relation(G,m,-1);}
      else close(m,'archived',m.kind==='command'?'The commander proceeded under existing orders.':'The next briefing replaces this assessment.');
    }
  }
  if(S.t%24===8&&!b.promise)morning(G);
  const active={};
  for(const [p,f] of fronts(S)){
    const stage=f.timer>0?3:f.held>=Math.ceil(areaGoal(f)/2)?2:f.held>=1?1:0;
    active[p]=Math.max(stage,b.stages[p]||0);
    if(stage<1||stage<=(b.stages[p]||0))continue;
    const prev=b.items.find(m=>m.kind==='command'&&m.p===+p);
    if(prev&&pending(prev))close(prev,'superseded','A newer field report has arrived.');
    const m=file(S,{kind:'command',speaker:'Regional commander',title:G.W.provinces[p].n+' · '+(stage===3?'Consolidation under way':'Reinforcements requested'),
      emergency:stage===3,due:S.t+Math.max(1,Math.min(6,holdHours(f)-f.timer)),...field(G,p,f)});
    if(prev&&prev.status==='archived')m.lines.push([m.speaker,'My last request went unanswered. We are still following the previous orders.']);
    addLog(S,'war',m.title+' · Review the commander’s request in Daily brief.',{p:+p});
  }
  b.stages=active;
  if(S.t<b.nextCall)return;
  const offer=S.offers?.find(x=>x.id!=null&&x.from!==S.player&&S.nations[x.from]?.alive&&S.t-x.t<=12&&
    (x.expires==null||x.expires>S.t)&&!b.items.some(m=>m.offer===x.id));
  if(!offer)return;
  b.nextCall=S.t+24;
  file(S,{kind:'leader',title:nm(G,offer.from)+' calling',speaker:office(G,offer.from),country:offer.from,offer:offer.id,
    due:S.t+6,source:'Foreign office · '+offer.type,confidence:'confirmed',report:offer.text||'We have sent a proposal for your consideration.',
    advice:'Review the written offer in Diplomacy. Answering this call leaves the agreement unsigned.',
    risk:'Answer for +2 relations. Declining costs 3. A missed call costs 1, recoverable by calling back.'});
}
export function respond(G,m,action){
  const {S}=G;
  if(!agendaState(S).items.includes(m))return false;
  if(m.kind==='leader'&&!validOffer(S,m))return false;
  if(m.kind==='leader'&&m.status==='missed'&&action==='answer'&&S.t<m.due+24){
    close(m,'returned',m.warId?'Consultation resumed. Relations +1.':'Call returned. Relations +1. The proposal remains unsigned.');relation(G,m,1);return true;
  }
  if(!pending(m)||S.t>=m.due)return false;
  if(action==='later'){m.status='later';m.remind=S.t+2;return true;}
  if(m.kind==='leader'&&['answer','decline'].includes(action)){
    const yes=action==='answer';
    close(m,yes?'answered':'declined',yes?'Thank you for taking the call. Relations +2.':'Call declined. Relations −3.');
    relation(G,m,yes?2:-3);return true;
  }
  if(action==='finish'&&m.kind!=='leader'){close(m,'reviewed','Briefing acknowledged. Orders remain under your control.');return true;}
  return false;
}
export function ask(G,m,text){
  const q=text.trim().slice(0,180);
  if(!q||!agendaState(G.S).items.includes(m))return;
  const answer=/source|certain|sure|evidence|know|reliable|confirm/i.test(q)?
    m.source+' filed this assessment at hour '+m.at+'. Confidence was '+m.confidence+'. It describes conditions at that time.':
    /risk|ignore|wait|delay|consequence|cost/i.test(q)?m.risk:
    /recommend|advice|suggest|next|options|should|do now/i.test(q)?m.advice:
    /report|happen|change|where|status|summary/i.test(q)?m.report:
    'I can explain the report, its source, the risks of waiting or my recommendation. Which would help?';
  m.lines.push(['You',q],[m.speaker,answer]);
  m.lines=m.lines.slice(-24);
}

// Ministers are identified by appointment as well as name. A successor
// never inherits a personal promise or a loyalty penalty.
const portfolios={
  defense:['military','Build a reliable readiness reserve','Keep military support'],
  finance:['business','Win support for the next budget','Keep business support'],
  interior:['regions','Earn the confidence of provincial leaders','Keep regional support'],
  health:['labor','Broaden support for public services','Keep labor support']
};
function cabinetDebate(G){
  const {S}=G,g=S.nations[S.player].gov;
  const roles=Object.keys(portfolios).filter(r=>g.cabinet[r]);
  const first=roles.length?Math.floor(day(S)/3)%roles.length:0;
  return roles.concat(roles).slice(first,first+Math.min(2,roles.length)).map(role=>{
    const member=g.cabinet[role],[bloc,ambition,goal]=portfolios[role];
    const score=Math.round(g.blocs[bloc]);
    const target=Math.min(100,score+(member.out==='hardliner'||member.out==='hawk'?2:1));
    return {role,bloc,name:member.name,since:member.since,out:member.out,trust:member.loy,
      ambition,goal:goal+' at '+target+'% or higher in 72 h',target,score};
  });
}
export function pledge(G,m,index){
  const {S}=G,b=agendaState(S),c=m.debate?.[index],g=S.nations[S.player].gov;
  const member=g.cabinet[c?.role];
  if(!b.items.includes(m)||!pending(m)||S.t>=m.due||b.promise||m.chosen!=null||
    !member||member.name!==c.name||member.since!==c.since)return false;
  const entry=choice(S,'Cabinet promise · '+c.name,c.goal,'Missing the target costs 8 loyalty.',{pending:true});
  b.promise={...c,id:m.id,due:S.t+72,decision:entry.id};
  m.chosen=index;
  m.lines.push(['You','I commit to this target. '+c.goal+'.']);
  const other=m.debate.find(x=>x!==c);
  if(other)m.lines.push([other.name,'I disagree with that priority. My constituents will be watching the next decision.']);
  return true;
}
function settlePromise(G){
  const {S}=G,b=agendaState(S),c=b.promise;
  if(!c||S.t<c.due)return;
  const g=S.nations[S.player].gov,member=g.cabinet[c.role],score=Math.round(g.blocs[c.bloc]);
  const kept=score>=c.target;
  const same=member&&member.name===c.name&&member.since===c.since;
  const change=kept?5:-8;
  if(same)member.loy=Math.max(0,Math.min(100,member.loy+change));
  const result=c.name+' · '+(kept?'Promise kept':'Promise missed')+' · '+score+'% against '+c.target+'%. '+
    (same?'Loyalty now '+Math.round(member.loy)+'%.':'Minister left office. No successor penalty.');
  consequence(S,c.decision,result,true);
  b.lastPromise=result;
  b.items.find(m=>m.id===c.id)?.lines.push(['Cabinet record',result]);
  addLog(S,'diplo',result,{a:S.player});
  delete b.promise;
}
