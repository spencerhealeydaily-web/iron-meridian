import {OIL,STEEL} from './data.js';
import {price,BASE} from './market.js';
import {addLog} from './state.js';

export function choice(S,title,action,warning,fields={}){
  const entry={id:S.decisionId=(S.decisionId||0)+1,t:S.t,title,action,warning,events:[],...fields};
  const list=S.decisions??=[];
  list.unshift(entry);
  // Keep open wars and pending inquiries through long campaigns.
  S.decisions=list.filter((r,i)=>i<100||r.pending||r.conflict&&!r.closed);
  return entry;
}
export function consequence(S,id,text,done=false){
  if(!id)return;
  const r=S.decisions?.find(x=>x.id===id);
  if(!r)return;
  r.events.push({t:S.t,text});
  if(done)r.pending=false;
}
const country=(W,i)=>W.countries[W.codes[i]].name;
export function warChoice(G,a,b,reason,brokeNap,just){
  const {S,W}=G;
  if(a!==S.player&&b!==S.player)return;
  const opponent=a===S.player?b:a;
  const partner=S.treaties.find(t=>t.type==='alliance'&&(t.a===S.player||t.b===S.player)&&
    t.a!==opponent&&t.b!==opponent&&S.nations[t.a].alive&&S.nations[t.b].alive);
  const ally=partner&&(partner.a===S.player?partner.b:partner.a);
  const warning=a===S.player?(brokeNap?'Breaking a nonaggression pact risks international isolation.':
    just?'A recent incident supports our case. Retaliation remains possible.':'Expect diplomatic backlash and higher import costs.'):'Allied commitments and imports are at risk.';
  choice(S,country(W,a)+' at war with '+country(W,b),
    (a===S.player?'Declared war':'Invasion reported')+(reason?' · '+reason:''),warning,
    {conflict:true,a,b,opponent,ally});
}
export function warRecord(S,a,b){
  return S.decisions?.find(r=>r.conflict&&!r.closed&&((r.a===a&&r.b===b)||(r.a===b&&r.b===a)));
}
export function peaceRecord(S,a,b){
  const war=warRecord(S,a,b);
  if(!war)return;
  war.closed=true;
  consequence(S,war.id,'Peace signed after '+(S.t-war.t)+' h.');
}
export function responseTick(G,notify){
  const {S,W}=G;
  for(const r of S.decisions||[]){
    if(!r.conflict||r.closed)continue;
    if(!G.atWar(r.a,r.b)){r.closed=true;consequence(S,r.id,'Hostilities ended.');continue;}
    const elapsed=S.t-r.t,ally=r.ally;
    if(elapsed>=1&&!r.consulted){
      r.consulted=true;
      if(ally!=null&&S.nations[ally].alive&&G.allied(ally,S.player)){
        notify(r,ally);
        consequence(S,r.id,country(W,ally)+' requested an alliance consultation.');
      }
    }
    if(elapsed>=6&&!r.repriced){
      r.repriced=true;
      const effects=[];
      for(const [k,weights] of [['oil',OIL],['steel',STEEL]]){
        const exposure=(weights[W.codes[r.a]]||0)+(weights[W.codes[r.b]]||0);
        if(!exposure)continue;
        const before=price(G,k);
        const next=Math.min(BASE[k]*5,before*(1+Math.min(.1,exposure*.006)));
        if(next<=before)continue;
        S.mkt.p[k]=next;
        effects.push(k+' +'+((next/before-1)*100).toFixed(1)+'%');
      }
      const line=effects.length?'Producer exposure · '+effects.join(' · '):'No immediate change in commodity prices.';
      consequence(S,r.id,line);
      if(effects.length)addLog(S,'diplo',r.title+' · '+line,{a:r.a,b:r.b});
    }
  }
}

// Read casualties before homeFront clears today's counters. The approval
// effect is a rolling penalty. Repeated coverage of the same protests
// should never subtract the full penalty from approval every day.
export function publicResponse(G){
  const {S,W}=G,o=S.player,n=S.nations[o],gov=n?.gov;
  if(!gov||!n.alive)return;
  const day=Math.floor(S.t/24);
  if(S.homeResponse?.day===day)return;
  const prior=S.homeResponse?.pressure||0;
  const losses=n._lostToday||0;
  const protests=W.coreProvs[o].filter(p=>S.prot?.[p]?.until>S.t).length;
  const inquiries=(S.cards?.reports||[]).filter(x=>x.at>S.t-24&&x.at<=S.t&&x.delta<0).length;
  const fighting=S.wars.some(([a,b])=>a===o||b===o);
  const impact=Math.min(5,Math.ceil(losses/3)+Math.min(2,protests)+inquiries);
  const pressure=fighting?Math.min(100,Math.max(0,prior+(impact?impact*4:-1))):Math.max(0,prior-10);
  const penalty=Math.min(4,impact+(pressure>=50&&fighting?1:0));
  const previous=gov.homePenalty||0;
  gov.homePenalty=Math.max(penalty,previous-1);
  const change=previous-gov.homePenalty;
  gov.approval=Math.min(100,Math.max(0,gov.approval+change));
  const report=losses+' formations lost · '+protests+' provinces protesting · '+inquiries+' adverse findings · Approval '+(change>0?'+':'')+change;
  S.homeResponse={day,pressure,report};
  if(pressure>=30&&prior<30)addLog(S,'diplo','Public calls for peace talks are growing. '+report,{a:o});
}
