import {getB,addLog} from './state.js';
import {sectors} from './strongpoints.js';
import {operates} from './territory.js';
import {hitStructure,repairStructures} from './structuralDamage.js';

// Displaced people remain in the home census until they return. Shelter and
// hospital counts describe subsets, never additional population or casualties.
export function corridor(G,p){
  const {S,W}=G,owner=S.prov.o[p];
  const safe=q=>q<W.P&&S.prov.o[q]===owner&&!S.fronts[q]&&!G.btl.has(q)&&S.prov.fall[q]<10;
  const gate=S.fronts[p]?.sites.find(s=>s.kind==='transport');
  if(gate&&(gate.owner!==owner||gate.contested||gate.by!=null))return;
  return W.provinces[p].nb.find(safe);
}
export function beds(S,p){
  return operates(S,p,'hospital')?100+250*getB(S,p,'hospital'):0;
}
export const serviceFactor=(S,p)=>(1-(S.damage?.[p]?.severity||0)/200)*(1-(S.occupations?.[p]?.resistance||0)/400);
export function fundRepairs(S,p){
  const d=S.damage?.[p],n=S.nations[S.player];
  if(!d||S.prov.o[p]!==S.player||S.fronts[p]||d.contract!=null)return false;
  if(n.money<.2||n.steel<2)return false;
  n.money-=.2;n.steel-=2;d.contract=S.player;return true;
}
export function recoveryTick(G){
  const {S,W}=G;
  for(const key in S.fronts){
    const p=+key,f=S.fronts[p];
    if(!f.cityRules)continue;
    const hot=f.sites.filter(s=>s.contested);
    if(!hot.length)continue;
    const d=(S.damage??={})[p]??={severity:0,hits:{},displaced:0,away:0,patients:0};
    const site=hot[S.t%hot.length],idx=sectors.indexOf(site.kind);
    d.hits[idx<0?'site:'+site.kind:idx]=S.t;
    d.severity=Math.min(100,d.severity+4);
    hitStructure(d,site.kind);
    const residents=S.prov.pop[p];
    d.displaced=Math.min(residents,Math.ceil(residents*.15),d.displaced+Math.ceil(residents*.002));
    d.patients=Math.min(d.displaced,d.patients+Math.ceil(residents*.00004));
  }
  for(const key in S.damage){
    const p=+key,d=S.damage[p],owner=S.prov.o[p];
    if(d.contract!==owner)delete d.contract;
    const capacity=beds(S,p),route=corridor(G,p);
    d.displaced=Math.min(d.displaced,S.prov.pop[p]);
    d.patients=Math.max(0,Math.min(d.displaced,d.patients)-Math.ceil(capacity/12));
    if(route!=null&&S.fronts[p]){
      d.away=Math.min(d.displaced,d.away+Math.max(25,Math.floor(capacity/2)));
      d.shelter=route;
    }
    if(!S.fronts[p]){
      const rate=d.contract!=null?4:1;
      d.severity=Math.max(0,d.severity-rate);
      const repaired=repairStructures(d,rate);
      const returns=Math.ceil(S.prov.pop[p]*.002*rate);
      d.displaced=Math.max(d.patients,d.displaced-returns);
      if(!d.severity&&!d.displaced&&repaired){
        if(owner===S.player)addLog(S,'war',W.provinces[p].n+' · Services restored and shelters cleared.',{p});
        delete S.damage[p];continue;
      }
    }
    d.away=Math.min(d.displaced,d.away);
  }
}
