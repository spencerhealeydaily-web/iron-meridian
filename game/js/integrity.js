// Optional alternate history. All cases, pressure scores, caucuses and votes
// are invented for this save. A country's pressure is never proof of misconduct.
import {legitimacy} from './government.js';

export const policies={
  disclosure:{name:'Lobbying disclosure',cost:.12,desc:'Publish meeting registers. Pressure falls 25% in both caucuses. Business support falls 4 points.'},
  audit:{name:'Independent audit office',cost:.18,desc:'Future investigations take one day and gain 10 evidence points. Security support falls 5 points.'},
  ethics:{name:'Civil ethics review',cost:.15,desc:'Courts may void documented contracts at 70 evidence. Business support falls 3 points.'},
  executive:{name:'Executive constitution',cost:.4,desc:'Establish an autocracy and end elections. Requires 65 public and military support. Stability falls 15 points.'},
  restore:{name:'Electoral constitution',cost:.25,desc:'Restore democracy with elections in one year. Requires 50 public and 40 military support. Stability falls 8 points.'}
};
const clamp=x=>Math.max(0,Math.min(100,Math.round(x)));
const fail=msg=>({ok:false,msg});
export const integrity=G=>G.S.integrity?.owner===G.S.player ? G.S.integrity : null;
export const caucuses=G=>G.W.codes[G.S.player]==='USA' ? ['Union caucus','Republic caucus'] : ['Government bloc','Opposition bloc'];
const passed=(x,key)=>x.laws.some(l=>l.policy===key);
function record(x,msg) {
  x.history.unshift(msg);
  x.history.length=Math.min(16,x.history.length);
  return {ok:true,msg};
}

function start(G) {
  const {S,W}=G, owner=S.player;
  if(integrity(G)) return fail('Scenario already active.');
  const usa=W.codes[owner]==='USA';
  // Other actors come from major trading economies and treaty partners.
  const partners=new Set(S.treaties.flatMap(t=>t.a===owner?[t.b]:t.b===owner?[t.a]:[]));
  const weight=c=>(S.nations[W.cidx[c]].gdp || 0)*(partners.has(W.cidx[c])?2:1);
  const pool=W.codes.filter((c,i)=>i!==owner && S.nations[i]?.alive && !(usa && c==='ISR'))
    .sort((a,b)=>weight(b)-weight(a)).slice(0,20);
  const codes=usa && S.nations[W.cidx.ISR]?.alive ? ['ISR'] : [];
  while(pool.length && codes.length<4) codes.push(pool.splice(Math.floor(G.rnd()*pool.length),1)[0]);
  const cases=['Missing meeting disclosure','Unreported consulting payment','Unregistered procurement contact','Undisclosed campaign invoice'];
  const findings=[48,64,78,89];
  const actors=codes.map((code,i)=>({
    code,pressure:[clamp(79-15*i+G.rnd()*8),clamp(74-14*i+G.rnd()*9)],
    conduct:cases.splice(Math.floor(G.rnd()*cases.length),1)[0],status:'open',evidence:0,due:null,
    // Independent case strength is sealed before the player chooses a target.
    strength:findings.splice(Math.floor(G.rnd()*findings.length),1)[0]+Math.floor(G.rnd()*6)
  }));
  S.integrity={owner,actors,laws:[],history:[],next:{},last:S.t};
  return record(S.integrity,'Alternate history enabled. The cases and caucuses in this scenario are fictional.');
}

export function proposal(G,policy) {
  const x=integrity(G), {S}=G, n=S.nations[S.player], g=n.gov;
  if(!x || !Object.hasOwn(policies,policy)) return {reason:'Choose an active scenario and a policy.'};
  const publicSupport=clamp(g.approval), military=clamp(g.blocs.military);
  const executive=policy==='executive', restore=policy==='restore', amendment=executive||restore;
  const needed=amendment?67:51;
  const backing=amendment ? .55*publicSupport+.45*military : .7*publicSupport+.3*g.legit;
  const mandate=n.mandate>S.t?4:n.lameDuck>S.t?-4:0;
  const byCaucus=[0,1].map(j=>{
    const pressure=x.actors.reduce((total,a)=>total+a.pressure[j],0)/Math.max(1,x.actors.length);
    const baseline=executive?45:restore?54:50;
    return Math.round(clamp(baseline+backing*.50+mandate+(j?-4:4)-pressure*(amendment ? .12 : .30))/2);
  });
  const votes=byCaucus[0]+byCaucus[1];
  let reason=null;
  if(!amendment && passed(x,policy)) reason='Already in force.';
  else if(executive && g.regime==='autocracy') reason='Already an autocracy.';
  else if(restore && g.regime==='democracy') reason='Already a democracy.';
  else if(amendment && g.reformed>S.t) reason='Constitutional cooldown · '+Math.ceil((g.reformed-S.t)/24)+' days remaining.';
  else if(executive && (publicSupport<65 || military<65)) reason='Requires 65 public and military support.';
  else if(restore && (publicSupport<50 || military<40)) reason='Requires 50 public and 40 military support.';
  else if(votes<needed) reason='Insufficient votes. Build support or reduce pressure.';
  else if(n.money<policies[policy].cost) reason='Treasury too low.';
  return {votes,needed,publicSupport,military,reason,byCaucus};
}

export function act(G,action,code) {
  if(action==='start') return start(G);
  const x=integrity(G), {S}=G;
  if(!x) return fail('Enable the scenario first.');
  const n=S.nations[S.player], g=n.gov, a=x.actors.find(v=>v.code===code);
  const cost=action==='court' ? .05 : .1;
  if(n.money<cost) return fail('Treasury too low.');
  let msg;
  if(action==='rally' || action==='consult') {
    if(x.next[action]>S.t) return fail('Available again after one day.');
    const publicMeet=action==='rally';
    if((publicMeet?g.approval:g.blocs.military)>=100) return fail('Support is already at its maximum.');
    x.next[action]=S.t+24;
    if(publicMeet) {
      g.approval=clamp(g.approval+8);
      g.amod=(g.amod||0)+8;
    } else g.blocs.military=clamp(g.blocs.military+8);
    msg=publicMeet?'Public hearings increased approval.':'Consultation increased military support.';
  } else if(action==='investigate' && a?.status==='open') {
    a.status='investigating';
    a.audit=passed(x,'audit');
    a.due=S.t+(a.audit?24:48);
    msg='Independent review opened · '+a.conduct;
  } else if(action==='court' && a?.status==='documented' && a.evidence>=70 && passed(x,'ethics')) {
    a.status='resolved';
    a.pressure=a.pressure.map(v=>clamp(v*.35));
    n.stab=clamp(n.stab+2);
    msg='Civil court voided the disputed contract. Pressure fell 65% and stability rose 2 points.';
  } else return fail('Review requires an open case. A civil remedy requires ethics legislation and 70 documented evidence.');
  n.money-=cost;
  g.legit=legitimacy(G,S.player);
  return record(x,msg);
}

export function enact(G,policy,title,body) {
  const vote=proposal(G,policy);
  if(vote.reason) return fail(vote.reason);
  if(typeof title!=='string'||typeof body!=='string'||!title.trim()||!body.trim()||title.trim().length>80||body.trim().length>1200)
    return fail('Use a title of 1–80 characters and text of 1–1,200 characters.');
  const {S}=G,x=integrity(G),n=S.nations[S.player],g=n.gov;
  n.money-=policies[policy].cost;
  x.laws.unshift({policy,title:title.trim(),body:body.trim(),t:S.t,votes:vote.votes});
  const adjust=(key,change)=>{g.blocs[key]=clamp(g.blocs[key]+change)};
  if(policy==='disclosure') {
    for(const a of x.actors) a.pressure=a.pressure.map(v=>clamp(v*.75));
    adjust('business',-4);
  } else if(policy==='audit') adjust('security',-5);
  else if(policy==='ethics') adjust('business',-3);
  else {
    const open=policy==='restore';
    g.regime=open?'democracy':'autocracy';
    g.reformed=S.t+24*7;
    g.since=S.t;
    n.stab=Math.max(5,n.stab-(open?8:15));
    adjust('media',open?12:-15);
    adjust('youth',open?12:-15);
    adjust('security',open?-10:10);
    if(n.lead) n.lead.elect=open?S.t+24*365:null;
    n.mandate=n.lameDuck=0;
  }
  g.legit=legitimacy(G,S.player);
  return record(x,policies[policy].name+' passed with '+vote.votes+' of 100 votes.');
}

export function dailyIntegrity(G) {
  const x=integrity(G);
  if(!x || G.S.t<=x.last) return;
  x.last=G.S.t;
  for(const a of x.actors) {
    if(a.status==='resolved' || a.status==='cleared') continue;
    if(a.status==='investigating' && a.due<=G.S.t) {
      a.evidence=clamp(a.strength+(a.audit?10:0));
      a.status=a.evidence>=70?'documented':'cleared';
      a.due=null;
      record(x,a.code+' · '+a.conduct+' · '+a.evidence+' evidence · '+(a.status==='cleared'?'case dismissed.':'documented for civil review.'));
    } else {
      a.pressure=a.pressure.map(v=>Math.min(passed(x,'disclosure')?75:100,clamp(v+Math.floor(G.rnd()*5)-2)));
    }
  }
}
