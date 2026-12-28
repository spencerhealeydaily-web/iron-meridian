import {warRecord} from './decisions.js';
import {UNITS} from './data.js';

export function warBrief(G,enemy){
  const {S,W}=G,me=S.player,r=warRecord(S,me,enemy);
  const start=S.wars.find(w=>w.slice(0,2).includes(enemy)&&w.slice(0,2).includes(me))?.[2]??S.t;
  const places=new Set(),equipment={},lost={...r?.equipmentLost};
  for(const battle of Object.values(S.battles||{})){
    if(!battle.sides[enemy]||!battle.sides[me])continue;
    places.add(battle.loc);
    for(const [t,count] of Object.entries(battle.sides[me].lost))lost[t]=(lost[t]||0)+count;
  }
  const here=new Set(S.armies.filter(a=>a.o===enemy).map(a=>a.loc));
  for(const a of S.armies)if(a.o===me&&S.fronts[a.loc]&&(S.prov.o[a.loc]===enemy||here.has(a.loc)))places.add(a.loc);
  const occupied=Object.entries(S.occupations||{}).filter(([,x])=>x.owner===me&&x.from===enemy);
  const held=new Set(occupied.map(([p])=>+p));
  let cost=occupied.reduce((sum,[,x])=>sum+x.cost,0);
  for(const a of S.armies)if(a.o===me&&(places.has(a.loc)||held.has(a.loc)||S.prov.o[a.loc]===enemy))
    for(const u of a.u){equipment[u.t]=(equipment[u.t]||0)+1;cost+=UNITS[u.t].upkeep||0;}
  const gains=W.coreProvs[enemy].filter(p=>S.prov.o[p]===me).length;
  const losses=W.coreProvs[me].filter(p=>S.prov.o[p]===enemy).length;
  const sanctions=(S.sanctions||[]).filter(t=>t[1]===me).length;
  const advice=losses?'Recover occupied home territory.':occupied.some(([,x])=>x.resistance>=60)?
    'Reinforce the garrison and restore services.':S.homeResponse?.pressure>=30?'Seek a ceasefire before public support falls further.':
    places.size?'Keep supply routes open and rotate damaged units.':'Use the lull to explore a settlement.';
  return {start,places:[...places],equipment,lost,cost,gains,losses,sanctions,advice,occupied,
    objective:r?.objective|| (r?.a===me?'Secure a settlement':'Defend national territory')};
}
