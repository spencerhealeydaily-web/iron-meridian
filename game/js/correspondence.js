// Conversation offers share the existing deal ledger. A message can solicit or
// revise terms, but only an explicit decision can move assets or sign a pact.
import {op,addOp,atWar,hasTreaty,enemiesOf,nm,fmtB} from './sim.js';
import {pushMsg,ruleEvaluate} from './ai.js';
import {price} from './market.js';
import {executeDeal,dealText,dealProblem} from './negotiate.js';

const TTL=24*7;
const ledger=G=>(G.S.voice ||= {sent:{},day:-1,today:0});
const pact={trade:'trade agreement',alliance:'defensive alliance',nap:'non-aggression pact',access:'military access agreement',peace:'peace treaty'};
const pending=(G,i)=>G.S.offers?.find(o=>o.from===i && o.deal) || G.S.offers?.find(o=>o.from===i && pact[o.type]);
const embargo=(G,i)=>G.S.sanctions?.some(([a,b])=>(a===i && b===G.S.player)||(a===G.S.player && b===i));
export const offerDeal=o=>o.deal || (pact[o.type]?{give:[],get:[],terms:[o.type]}:null);
export function offerBlock(G,o) {
  const d=offerDeal(o);
  if(!d || !G.S.nations[o.from]?.alive) return 'This government is unavailable.';
  if(o.expires!=null && G.S.t>=o.expires) return 'The quote expired.';
  if((d.give.length || d.get.length) && atWar(G,o.from,G.S.player) && !d.terms.includes('peace')) return 'Trade suspended during war.';
  if((d.terms.includes('trade') || o.type==='shipment') && embargo(G,o.from)) return 'Sanctions block this exchange.';
  return dealProblem(G,o.from,d);
}

export function decideOffer(G,id,accept) {
  const {S}=G, o=S.offers?.find(x=>x.id===id);
  if(!o || !offerDeal(o)) return {ok:false,msg:'This offer is no longer pending.'};
  const i=o.from, d=offerDeal(o);
  if(accept) {
    const why=offerBlock(G,o);
    if(why) return {ok:false,msg:why};
    const prior=op(G,i,S.player);
    const r=executeDeal(G,i,d);
    // The negotiating engine rewards a new agreement. Repeated small
    // shipments on the same day must not buy unlimited goodwill.
    if(r.ok && o.type==='shipment') {
      const v=ledger(G);
      v.shipped||={};
      if(S.t-(v.shipped[i]??-Infinity)<24) addOp(G,i,S.player,prior-op(G,i,S.player));
      v.shipped[i]=S.t;
    }
    if(!r.ok) return r;
  } else addOp(G,i,S.player,-3);
  S.offers=S.offers.filter(x=>x!==o);
  const terms=dealText(G,d,i);
  pushMsg(G,i,'me',(accept?'Accepted · ':'Declined · ')+terms);
  pushMsg(G,i,'them',accept?'Confirmed. '+terms+'.':'We have withdrawn those terms. Send us a different package if you want to reopen talks.');
  const v=ledger(G);
  (v.lastDecision||={})[i]={accept,terms,t:S.t};
  return {ok:true,msg:accept?'Agreement signed with '+nm(G,i):'Declined · relations −3'};
}

// Each side can quote at most a tenth of its relevant inventory, at the
// simulated market price. Neither receiving a quote nor revising it pays out.
function quote(G,i,k,selling,requested,reason) {
  const {S}=G, P=S.player;
  if(atWar(G,i,P)) return 'We need a peace agreement before we can resume shipments.';
  if(embargo(G,i)) return 'Sanctions block a shipment. We can reopen talks once they are lifted.';
  if(op(G,i,P)<-25) return 'Our cabinet will not authorize shipments while relations are below −25. Try a non-aggression pact first.';
  const seller=S.nations[selling?P:i],buyer=S.nations[selling?i:P];
  const unit=price(G,k);
  const limit=Math.floor(Math.min(seller[k]*.1,buyer.money*.1/unit,500));
  if(limit<1) return 'We cannot match a '+k+' shipment within the available stocks and budget. Try a smaller goods exchange in Negotiate a deal.';
  const count=Math.min(limit,requested||Math.min(25,limit));
  const goods=[{k,v:count}], money=[{k:'money',v:Math.ceil(count*unit*1000)/1000}];
  const deal={give:selling?goods:money,get:selling?money:goods,terms:[]};
  const why=dealProblem(G,i,deal);
  if(why) return why+'.';
  const text=reason+' '+(requested>limit?'Our limit is '+limit+' units. ':'')+
    (selling?'We can pay $'+fmtB(money[0].v)+' for '+count+' '+k:'We can supply '+count+' '+k+' for $'+fmtB(money[0].v))+
    '. This is a single shipment at today’s price. Accept or counter within seven days.';
  S.offers=(S.offers||[]).filter(o=>o.from!==i || o.type!=='shipment');
  S.offers.push({id:S.nextOffer=(S.nextOffer||0)+1,from:i,type:'shipment',text,t:S.t,expires:S.t+TTL,deal});
  return text;
}

export function tradeRequest(G,i) {
  const {S}=G, n=S.nations[i], P=S.player;
  if(pending(G,i) || !n.alive || atWar(G,i,P) || embargo(G,i) || op(G,i,P)<15) return false;
  const flow=S.flow?.[i]?.oil;
  const k=flow<0 || n.oil<15?'oil':n.steel<25?'steel':null;
  if(!k) return false;
  const reason=k==='oil' && flow<0?'Our oil balance is down '+Math.abs(flow).toFixed(1)+' units per day.':'Our '+k+' reserve is below '+(k==='steel'?25:15)+' units.';
  const text=quote(G,i,k,true,Math.ceil(Math.max(10,-(flow||0)*5)),reason);
  if(!pending(G,i)) return false;
  pushMsg(G,i,'them',text,'shipment');
  return true;
}

export function dailyOffers(G) {
  const {S}=G;
  if(!S.offers) return;
  S.offers=S.offers.filter(o=>{
    if(o.expires==null || S.t<o.expires) return true;
    pushMsg(G,o.from,'them','Our seven-day quote has expired. Ask for a fresh price if you still want the shipment.');
    return false;
  });
}

export function agenda(G,i) {
  const {S}=G,P=S.player, n=S.nations[i], old=pending(G,i);
  if(old) return 'We are waiting for your decision on these terms. '+dealText(G,offerDeal(old),i)+'. You can accept, decline or send a counteroffer.';
  if(atWar(G,i,P)) return 'Our war exhaustion is '+Math.round(n.ww||0)+'%. '+(ruleEvaluate(G,i,'peace')?'We would sign a peace treaty along the present borders.':'We need more than a ceasefire. Send a package with peace terms through Negotiate a deal.');
  if(embargo(G,i)) return 'Sanctions are blocking our trade. We can discuss a non-aggression pact separately.';
  if(S.flow?.[i]?.oil<0) return 'We are using '+Math.abs(S.flow[i].oil).toFixed(1)+' more oil than we produce each day. Could you sell us 20 oil?';
  if(n.steel<25) return 'Our steel reserves are below 25. Can you sell us 10 steel for our construction program?';
  if(!hasTreaty(G,i,P,'trade') && ruleEvaluate(G,i,'trade')) return 'A trade agreement would give both economies up to 3% more income before national modifiers. Send us a formal proposal.';
  const enemy=enemiesOf(G,i)[0];
  if(enemy!=null) return 'Our war with '+nm(G,enemy)+' is straining supplies. Can you offer 20 oil at market price?';
  return 'Our cabinet is open to a shipment of oil or steel. Tell us what you want to buy or sell and how much.';
}

export function answerQuestion(G,i,text) {
  const t=text.trim().toLowerCase(), current=pending(G,i), last=ledger(G).lastDecision?.[i];
  if(/^(yes|ok|sure|deal|no|no thanks|i accept|i agree|i decline|agreed)[.! ]*$/.test(t) && current)
    return 'Use the decision buttons to confirm. '+agenda(G,i);
  const item=t.match(/\b(oil|steel)\b/)?.[1], amount=Number(t.match(/\b(\d{1,8})\b/)?.[1]);
  const follow=current?.type==='shipment' && /\b(instead|less|more|counter|how about|what about|half|double|why|price|terms)\b/.test(t);
  if(amount===0) return 'How much would you like to trade? Use a positive whole number.';
  if(follow && !amount && !/half|double/.test(t) && !item) return current.text;
  if((item && /\b(buy|sell|send|need|offer|supply|want|purchase|ship|price|trade|spare)\b/.test(t)) || follow) {
    const previous=current?.deal?.give.concat(current.deal.get).find(x=>x.k!=='money');
    const selling=/\b(we|i) (can |will |could |want to |would like to )?(sell|send|offer|ship|supply)|\b(sell|send|offer|ship|supply) (you|to you)|\b(you|please) buy\b/.test(t)
      || (/^sell\b/.test(t) && !/sell (us|me)/.test(t)) || (follow && !/\b(buy|sell|ship|send|offer|supply)\b/.test(t) && current.deal.give[0].k!=='money');
    const count=amount || (previous && (/half/.test(t)?Math.max(1,Math.floor(previous.v/2)):/double/.test(t)?previous.v*2:previous.v));
    return quote(G,i,item||previous.k,selling,count,previous?'Here is the revised quote.':'We checked stock and financing.');
  }
  if(last && /\b(last deal|last agreement|what did we agree|did we sign)\b/.test(t)) return (last.accept?'Our last agreement was signed. ':'You declined the last proposal. ')+last.terms+'.';
  if(/\b(what do you (need|want)|your (terms|priorities|needs)|what can (i|we) do|how can (i|we) help)\b/.test(t) || /^(why|counteroffer|hello|hi)[.!? ]*$/.test(t)) return agenda(G,i);
  return null;
}
