// AI peacetime defense allocations. All projects use the same local
// construction rules as the player; the treasury also pays a defense allocation.
import {borough} from './borough.js';
import {prepare,workCost,endurance,defenses} from './strongpoints.js';
const WEEK=24*7;
const priorities=[['transport','block'],['city','bunker'],['military','bunker'],['depot','fortress']];
export function quoteAIDefense(type,old){
  const local=workCost(type,old);
  return {local,money:local.reduce((a,b)=>a+b,0)*.002,steel:(local[2]+local[3])*.05};
}
function choices(city){
  const works=city?.works||{};
  const list=[];
  // Repair damaged positions before adding new ones.
  for(const [kind,type] of priorities){const old=works[kind];if(old?.type===type&&old.hp<endurance(type,old))list.push([kind,type,old]);}
  for(const [kind,type] of priorities){if(!works[kind]&&Object.keys(works).length<4)list.push([kind,type,null]);}
  for(const [kind,type] of priorities){const old=works[kind];if(type==='bunker'&&old?.type==='bunker'&&(old.tier||1)<3&&old.hp===endurance(type,old))list.push([kind,'reinforce',old]);}
  return list;
}
export function aiDefenseWeek(G){
  const {S,W}=G;const week=Math.floor(S.t/WEEK);const built=[];
  if(S.t%WEEK!==0)return built;
  for(const [owner,n] of S.nations.entries()){
    if(owner===S.player||!n.alive||n.cityDefense?.week===week)continue;
    // A bounded allocation, not a free structure. Poor countries retain
    // operating reserves and can simply spend nothing this week.
    const budget={money:Math.min(.8,Math.max(0,n.money-1)*.02),steel:Math.min(12,Math.max(0,n.steel-5)*.05)};
    if(budget.money<=0||budget.steel<=0)continue;
    const border=p=>(W.edges[p]||[]).some(e=>e.to<W.P&&S.prov.o[e.to]!==owner&&G.atWar(owner,S.prov.o[e.to]));
    const candidates=(W.coreProvs[owner]||[]).filter(p=>S.prov.o[p]===owner&&!S.fronts?.[p]&&border(p));
    candidates.sort((a,b)=>(a===n.cap?-1:b===n.cap?1:0)||((S.prov.gdp?.[b]||0)-(S.prov.gdp?.[a]||0))||a-b);
    if(!candidates.length)continue;
    n.cityDefense={week,budget:budget.money,spent:0,steel:0,projects:0};
    for(const p of candidates){
      const existing=S.boroughs?.[p];
      for(const [kind,type,old] of choices(existing)){
        const q=quoteAIDefense(type,old);
        if(q.money>budget.money||q.steel>budget.steel||n.money<q.money||n.steel<q.steel)continue;
        const city=existing||borough(S,p,S.lastReal||0,W.provinces[p]);
        // Local materials are checked and consumed by the shared rule.
        const err=prepare(S,p,kind,type,owner);
        if(err)continue;
        n.money-=q.money;n.steel-=q.steel;
        budget.money-=q.money;budget.steel-=q.steel;
        n.cityDefense.spent+=q.money;n.cityDefense.steel+=q.steel;n.cityDefense.projects++;
        built.push({owner,p,kind,type});
        break; // one construction crew per city per weekly review
      }
      if(n.cityDefense.projects>=2)break;
    }
  }
  return built;
}
