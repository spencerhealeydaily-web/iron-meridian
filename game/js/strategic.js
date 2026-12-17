// Campaign abstractions. Local infrastructure and readiness are derived from
// the current owner so losing a district takes it offline immediately.
import {getB} from './state.js';
import {operates} from './territory.js';

export function platforms(G,p) {
  const {S}=G,o=S.prov.o[p];
  const level=k=>operates(S,p,k)?getB(S,p,k):0;
  return {
    fixed:G.hasT(o,'icbm')?level('silo'):0,
    mobile:G.hasT(o,'mobile1')?level('munitions'):0
  };
}

export function defenseLevel(n) {
  return ['md1','md2','md3','md4'].filter(k=>n.techs.includes(k)).length;
}
export function magazine(n) {
  const level=defenseLevel(n),capacity=level*12;
  // Legacy campaigns start with a full magazine when first inspected.
  return {level,capacity,left:Math.min(capacity,n.interceptors??capacity)};
}
export function replenish(n,reserve=0) {
  const {capacity,left,level}=magazine(n);
  const count=Math.max(0,Math.min(capacity-left,level,Math.floor((n.money-reserve)/.05),Math.floor(n.steel)));
  if(count) {
    n.money-=.05*count;
    n.steel-=count;
    n.interceptors=left+count;
  }
  return count;
}
export function defense(G,p) {
  const {S}=G, owner=S.prov.o[p], n=S.nations[owner];
  const {level,left}=magazine(n);
  const degraded=!!S.fronts[p];
  return {level,left,degraded,active:left?level*(degraded ? .5 : 1):0};
}
export function expend(G,p) {
  const n=G.S.nations[G.S.prov.o[p]], {left}=magazine(n);
  if(!left) return false;
  n.interceptors=left-1;
  return true;
}
