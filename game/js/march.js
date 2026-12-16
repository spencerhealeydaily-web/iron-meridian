// Predict the route with the same movement rules used by the simulation.
// A proposed declaration lives in a private set, never in campaign state.
import {armyDomain,atWar,canPass,findPath,pathDays,routeBlock} from './sim.js';

function forecast(G,o,wars) {
  if(!wars.length) return G;
  const warSet=new Set(G.warSet);
  for(const t of wars) {
    warSet.add(o*G.W.N+t);
    warSet.add(t*G.W.N+o);
  }
  return {...G,warSet};
}

export function marchPlan(G,list,dest,{site,add=false,strike}={}) {
  const {W,S}=G, o=S.player, owner=dest<W.P?S.prov.o[dest]:null;
  const required=new Set();
  const requireWar=t=>{
    if(t!=null && t!==o && S.nations[t]?.alive && !atWar(G,o,t)) required.add(t);
  };
  if(owner!=null && !canPass(G,o,owner)) requireWar(owner);
  requireWar(strike);
  const base=forecast(G,o,[...required]);
  const landOnly=site!=null && list.some(a=>armyDomain(a)==='land');
  const items=list.map(a=>{
    const land=armyDomain(a)==='land';
    if(landOnly && !land) return {a,path:null,why:{short:'Land troops only'}};
    const prefix=add?a.path:[];
    const from=prefix.length?{...a,loc:prefix.at(-1),prog:0}:a;
    const first=landOnly && !prefix.length ? findPath(base,from,dest,{noSea:true}) : null;
    let route=first || findPath(base,from,dest);
    // Only consider third-country transit after every legal detour fails.
    const transit=new Set();
    if(!route && land) {
      const proposal=findPath(base,from,dest,{previewBorders:true});
      if(proposal) for(const p of proposal) {
        if(p<W.P && !canPass(base,o,S.prov.o[p])) transit.add(S.prov.o[p]);
      }
      if(transit.size) {
        const expanded=forecast(base,o,[...transit]);
        route=findPath(expanded,from,dest);
        if(route) for(const p of route) if(p<W.P && transit.has(S.prov.o[p])) requireWar(S.prov.o[p]);
      }
    }
    if(!route) {
      const why=routeBlock(base,from,dest) || {short:
        !land && armyDomain(a)==='naval'?'Fleet needs a coastal destination':
        S.peace?.dmz?.[dest]?.until>S.t?'Demilitarized zone':'No passable crossing'};
      return {a,path:null,why};
    }
    return {a,path:prefix.concat(route)};
  });
  const reachable=items.filter(it=>it.path);
  const wars=reachable.length?[...required]:[];
  const projected=forecast(G,o,wars);
  for(const it of reachable) {
    const {a,path}=it;
    const current=path[0]===a.path[0]?a:{...a,prog:0};
    it.days=pathDays(projected,current,path);
    it.transport=armyDomain(a)==='land' && path.some(p=>p>=W.P);
  }
  return {items,reachable,wars,owner};
}
