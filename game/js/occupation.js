import {addLog} from './state.js';
import {UNITS} from './data.js';

// Damage and evacuees belong to the city. Security responsibility changes hands.
export function handover(G,p,from,to,core,captured){
  const {S}=G;
  if(S.occupations)delete S.occupations[p];
  if(to===core||!captured&&!G.atWar(from,to))return;
  (S.occupations??={})[p]={owner:to,from,since:S.t,resistance:30,cost:0,posts:0};
}
export function occupationDay(G){
  const {S,W}=G;
  if(!S.occupations)return;
  const posts={};
  for(const a of S.armies){
    if(S.occupations[a.loc]?.owner!==a.o||a.path.length||a.march)continue;
    for(const u of a.u)if(!['air','naval'].includes(UNITS[u.t].cls))posts[a.loc]=(posts[a.loc]||0)+1;
  }
  for(const [key,r] of Object.entries(S.occupations)){
    const p=+key,n=S.nations[r.owner],d=S.damage?.[p];
    if(!n.alive||S.prov.o[p]!==r.owner){delete S.occupations[p];continue;}
    if(r.day===Math.floor(S.t/24))continue;
    r.day=Math.floor(S.t/24);
    r.posts=posts[p]||0;
    r.cost=.0005*r.posts;
    n.money-=r.cost;
    const prior=r.resistance;
    const crisis=S.fronts[p]||G.btl.has(p)||d?.severity>=40;
    const settled=!G.atWar(r.owner,r.from)&&!crisis&&!d?.displaced;
    const delta=crisis?8:r.posts?-5:settled?-2:6;
    r.resistance=Math.max(0,Math.min(100,prior+delta));
    if(r.owner===S.player&&prior<60&&r.resistance>=60)
      addLog(S,'war',W.provinces[p].n+' · Renewed unrest. Restore services and station ground forces.',{p});
    if(settled&&!r.resistance){
      if(r.owner===S.player)addLog(S,'war',W.provinces[p].n+' · Civilian handover complete.',{p});
      delete S.occupations[p];
    }
  }
}
