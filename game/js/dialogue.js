// Conversation is advisory. Shipment quotes use the same unsigned offers as diplomacy.
import {nm,pn,atWar,hasTreaty,enemiesOf,armyDomain} from './sim.js';
import {reply,reasonsAgainst} from './voice.js';
import {agenda,answerQuestion} from './correspondence.js';
import {ruleEvaluate} from './ai.js';
import {military} from './audience.js';
import {orderStrength} from './forces.js';
import {batteries,guards,shields} from './posture.js';

export function thread(G,i){
  const key=G.S.player+'-'+(i??'command');
  return (G.S.calls??={})[key]??=[];
}
const subjects={
  oil:/\b(oil|fuel|gasoline)\b/,steel:/\bsteel\b/,ammo:/\b(ammo|ammunition|munitions)\b/,
  defense:/air defen[cs]e|intercept|missile defen[cs]e/,missiles:/missile|launcher|warhead/,
  airlift:/airlift|transport|in flight|fly troops/,air:/aircraft|air force|planes?|jets?|air wing|fighter|aviation/,
  naval:/fleet|navy|naval|ships|submarine|vessels/,allies:/allies|alliance/,war:/wars?\b|fighting|opponent|enem(y|ies)/,
  land:/soldier|troop|arm(y|ies)|ground|land force|supply|supplies|ready|readiness|strength/,
};
const follow=/^(and\b|but\b|why|where|how (long|much|many|so)|tell me more|more|what about|which|what if|explain|who|yes|what (then|next|else)|go on|can (they|we)|are they|when)/;
const topic=t=>Object.keys(subjects).find(k=>subjects[k].test(t));
export function commandReply(G,text,history=[]){
  const {S}=G,o=S.player,n=S.nations[o],t=text.trim().toLowerCase();
  const earlier=Array.isArray(history)?history.filter(m=>m.role==='player').slice(0,-1).reverse():[];
  const prior=earlier.map(m=>topic(m.line.toLowerCase())).find(Boolean);
  const yes=/^(yes|sure|please|go ahead|ok)\b/.test(t);
  const previous=Array.isArray(history)?history.at(-2)?.line||'':'';
  const kind=topic(t)||(yes&&previous.includes('allies?')?'allies':(follow.test(t)||yes)&&prior);
  const groups=S.armies.filter(a=>a.o===o&&a.u.length);
  const reports=military(G).sort((a,b)=>b.priority-a.priority);
  if(/^(thanks|thank you|that.s all)/.test(t))return 'Of course. I’ll be here if you need another assessment.';
  if(/how.*(attack|move)|give.*order|send.*troop/.test(t))
    return 'Select the formation and its destination. Check the arrival estimate before you authorize the move. Crossing a hostile border can require a separate decision.';
  if(['oil','ammo','steel'].includes(kind)){
    const daily=S.flow?.[o]?.[kind],value=Math.floor(n[kind]),label=kind==='ammo'?'munitions':kind;
    if(!Number.isFinite(value))return 'I’m waiting for the first count of our '+label+' reserves.';
    if(daily==null)return 'We have '+value+' '+label+' in reserve. I need the first daily balance to estimate how long that will last.';
    if(daily<0)return (kind===prior?'At this rate we have about '+Math.floor(value/-daily)+' days of '+label+' left. ':'We have '+value+' '+label+' left. ')+
      'We’re losing '+Math.abs(daily).toFixed(1)+' a day. '+(kind==='ammo'?'I’d check steel deliveries to our plants.':'I’d arrange an import before our next deployment.');
    return kind===prior?'There’s no shortage projected at today’s pace. Our net '+label+' balance is +'+daily.toFixed(1)+' a day.':
      'We have '+value+' '+label+' in reserve and a daily surplus of '+daily.toFixed(1)+'.';
  }
  if(kind==='defense')return 'We have '+guards(G,o).filter(g=>g.strength).length+' active air defense groups and '+shields(G,o).filter(s=>s.active).length+' active allied shield sites. The defense map shows where their coverage applies.';
  if(kind==='missiles'){
    const b=batteries(G,o),s=n.msl||{};
    return kind===prior?'Of '+b.length+' field and fleet groups, '+b.filter(x=>!x.reason).length+' are ready. Movement, poor supply and reloads can take them offline.':
      'The conventional inventory is '+(s.cruise||0)+' cruise, '+(s.ballistic||0)+' ballistic and '+(s.hypersonic||0)+' hypersonic missiles. Do you want the readiness figures too?';
  }
  if(kind==='airlift'){
    const flights=(S.airlifts||[]).filter(f=>f.army.o===o).sort((a,b)=>a.t1-b.t1),f=flights[0];
    return f?flights.length+' flights are still out. Army #'+f.army.id+(f.holding?' is holding for a safe runway.':' is due in '+pn(G,f.to)+' in '+Math.ceil(f.t1-S.t)+' hours.'):'No airlifts are in progress. A land army at a secure airfield can fly to another base with landing rights.';
  }
  if(kind==='allies'||kind==='war'){
    const countries=kind==='war'?enemiesOf(G,o):S.nations.flatMap((n,i)=>n.alive&&i!==o&&hasTreaty(G,o,i,'alliance')?[i]:[]);
    if(!countries.length)return kind==='war'?'We’re at peace. Would you like a rundown of our allies?':'We don’t have an active alliance.';
    const offset=kind===prior&&/else|more|next/.test(t)?5:0;
    return 'We have '+countries.length+(kind==='war'?' opponents':' allies')+'. '+(countries.slice(offset,offset+5).map(i=>nm(G,i)).join(', ')||'That’s the entire list')+'.';
  }
  if(['air','land','naval'].includes(kind)){
    const list=groups.filter(a=>armyDomain(a)===kind).sort((a,b)=>b.u.length-a.u.length);
    if(!list.length)return 'We have no deployed '+kind+' formations at present.';
    if(yes||/where|which|based|stationed|located|deployments/.test(t))
      return 'The largest groups are '+list.slice(0,3).map(a=>'#'+a.id+' in '+pn(G,a.loc)+' ('+orderStrength([a])+')').join(', ')+'.';
    if(kind==='land'&&/supply|supplies|ready|strength/.test(t))return reports.find(r=>r.question.includes('ready')).report;
    const moving=list.filter(a=>a.path.length||a.mis||a.march).length;
    return 'We have '+orderStrength(list)+' across '+list.length+' groups. '+moving+' have active movement or mission orders. Would you like their locations?';
  }
  if(!earlier.length||/brief|report|situation|priorit|recommend|advice|status|^hello|^hi\b/.test(t))return reports[0].report;
  return 'I’m not sure which part you mean. Are you asking about a deployment, our reserves or the diplomatic situation?';
}

export function leaderLine(G,i,history,proposal=''){
  const turns=history.filter(x=>x.role==='player').map(x=>x.line.toLowerCase());
  const t=turns.at(-1),prior=turns.slice(0,-1).reverse(),P=G.S.player;
  const terms={peace:/peace|cease.?fire|truce/,alliance:/allian|mutual|defen[cs]e pact|ally/,access:/access|basing/,trade:/trade|commerce/,nap:/non.?aggression/};
  const kind=line=>Object.keys(terms).find(k=>terms[k].test(line));
  const subject=proposal||kind(t)||prior.map(kind).find(Boolean);
  const quote=G.S.offers?.find(o=>o.from===i&&o.type==='shipment');
  const previous=history.at(-2)?.line||'';
  const yes=/^(yes|sure|ok|agreed|absolutely|i agree|we agree|deal|sounds good)\b/.test(t);
  if(yes&&!quote&&/sell us|can you offer/i.test(previous)){
    const goods=previous.match(/(\d+) (oil|steel)/i);
    if(goods)return answerQuestion(G,i,'we can sell '+goods[0]);
  }
  if(quote&&/^\d+[.!? ]*$|^(make it|can we do|could you do|would you take) \d+/.test(t))
    return answerQuestion(G,i,'how about '+t);
  if(/^(no|no thanks|not really|not interested)\b/.test(t))return 'Understood. I’ll leave that aside. What would you prefer to discuss?';
  if(/what did (i|we) (say|ask|discuss)|remember/.test(t)&&prior.length)return 'You asked me about “'+prior[0].slice(0,160)+'”. Do you want to pick up there?';
  if(/your wars|who are you (fighting|at war with)/.test(t)){
    const foes=enemiesOf(G,i);
    return foes.length?'We’re fighting '+foes.map(j=>nm(G,j)).join(', ')+'. Are you offering to mediate?':'We’re at peace and I’d like to keep it that way.';
  }
  if(quote&&yes)return agenda(G,i);
  if(subject&&(kind(t)||yes||/why|obstacle|problem|concern|what would it take|terms|commit|withdraw|border/.test(t))){
    if(subject!=='peace'&&atWar(G,i,P))return 'We need to settle the war first. '+agenda(G,i);
    if(subject==='peace'&&!atWar(G,i,P))return 'We’re already at peace. Are you asking for a non-aggression pact?';
    if(hasTreaty(G,i,P,subject))return 'That agreement is already in force. Is there a particular commitment you’re worried about?';
    if(!ruleEvaluate(G,i,subject))return 'I can’t recommend that to my cabinet because '+reasonsAgainst(G,i,subject)[0]+'. Would you consider a narrower agreement?';
    if(yes||/commit|withdraw|border/.test(t))return 'I can take that back to my cabinet. Send the formal terms so we can put it to a decision.';
    return {peace:'Would you accept the current borders or are you asking for a withdrawal?',alliance:'I’m open to a defensive pact. Would your government come to our aid if we were attacked?',access:'We can discuss access. Is this for transit or a longer deployment?',trade:'I’d support a trade pact. Would you prefer a standing agreement or a single shipment?',nap:'I’m willing to put non-aggression in writing. Can you commit to the same terms?'}[subject];
  }
  const answer=answerQuestion(G,i,t);
  if(answer)return answer;
  if(/^(hi|hello|good (morning|evening)|how are you)\b/.test(t))return 'It’s good to speak directly. What’s on your mind?';
  const current=agenda(G,i);
  const line=reply(G,i,null,t,false).split('\n—')[0].replace(current,'').trim();
  return line||'I’m not sure I follow. What would you like '+nm(G,i)+' to do?';
}
