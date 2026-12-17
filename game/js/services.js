// Operating rights follow the flag at a site. A capture attempt suspends
// service, even if nobody is currently exchanging fire there.
import {BUILDINGS} from './data.js';
import {getB} from './state.js';

export const serviceRules={care:4,admission:4,power:2,release:.9,exportShare:.5};
export const available=s=>!!s && !s.contested && s.by==null;

export function hospital(G,p,o) {
  const {S}=G, level=getB(S,p,'hospital');
  if(!level) return null;
  const list=S.fronts[p]?.sites;
  const index=list?.findIndex(s=>s.kind==='hospital')??-1;
  const site=list?.[index], holder=site?.owner??S.prov.o[p];
  if(site && !available(site)) return {reason:'Hospital contested'};
  if(holder!==o && !G.allied(o,holder)) return {reason:'Hospital held by another faction'};
  const grid=list?.find(s=>s.kind==='renew');
  const powered=grid ? available(grid) && grid.owner===holder : getB(S,p,'renew')>0 && holder===S.prov.o[p];
  const care=level*serviceRules.care*(G.hasT(o,'med2')?1.5:1);
  return {index,care,admission:serviceRules.admission+(powered?serviceRules.power:0),powered};
}

// Captured industrial and research sites can send a fraction of their
// output through a secured junction or harbor. Never pay twice for both.
export function exportLink(front,site) {
  if(!available(site) || site.owner===front.owner) return null;
  return front.sites.find(s=>available(s) && s.owner===site.owner &&
    (s.kind==='transport' || s.kind==='port')) || null;
}

const exportsViaLink=art=>['industry','mine','lab','steelmill','munitions'].includes(art);
export const garrisonDefense=s=>.10+.05*((s.tier||1)-1);
export function occupiedProduction(front) {
  const result=[];
  for(const site of front.sites) {
    if(!exportsViaLink(site.art) || !exportLink(front,site)) continue;
    const share=serviceRules.exportShare*(site.tier||1);
    const steel=site.art==='lab' || site.art==='munitions' ? 0 : share*(site.art==='steelmill'?BUILDINGS.steelmill.steel:.5);
    result.push({o:site.owner,labs:site.art==='lab'?share:0,steel,
      capacity:site.art==='munitions'?share*BUILDINGS.munitions.capacity:0});
  }
  return result;
}

export function benefit(s) {
  const level=s.tier||1;
  if(s.settlement || s.kind==='city' || s.kind==='town') return 'Local control · '+Math.round(s.loss*100)+'% output at stake';
  if(s.kind==='depot') return 'Supply depot · +25% local supply';
  if(s.kind==='military') return 'Garrison · '+Math.round(100*garrisonDefense(s))+'% less damage for the holder here';
  switch(s.art) {
    case 'hospital': return 'Care · +'+level*serviceRules.care+'% HP/day across the province';
    case 'road': case 'infra': return 'Supply route · connects occupied facilities';
    case 'port': return 'Sea supply · connects occupied facilities';
    case 'industry': return 'Production · up to '+level*.25+' base steel/day when connected';
    case 'mine': return 'Extraction · +'+level*.25+' base steel/day when connected';
    case 'steelmill': return 'Steel · +'+level*BUILDINGS.steelmill.steel+' base steel/day for the owner';
    case 'munitions': return 'Munitions · +'+level*BUILDINGS.munitions.capacity+' domestic capacity/day for the owner';
    case 'lab': return 'Research · '+level*serviceRules.exportShare+' lab capacity when connected';
    case 'renew': return 'Power · +2% HP/day for hospital patients';
    case 'fort': return 'Defense · denies the owner its fort bonus';
    case 'airbase': return 'Air operations · controls aircraft recruitment';
    case 'farm': return 'Food · +'+Math.round(100*s.supply)+'% local supply';
    case 'silo': return 'Strategic facility · '+Math.round(100*s.loss)+'% output at stake';
    default: return 'Trade · +'+Math.round(100*s.supply)+'% local supply';
  }
}

export function operation(G,p,s) {
  if(!available(s)) return 'Service suspended while contested.';
  const f=G.S.fronts[p];
  if(s.kind==='hospital') {
    const h=hospital(G,p,s.owner);
    return h?.care ? 'Open · +'+h.care+'% HP/day for the holder and allies. Patients here receive another '+h.admission+'%'+(h.powered?' with local power.':'. Hold local power for another 2%.')+' Requires 50% supply and no battle at the unit’s location.' : 'Care unavailable.';
  }
  if(exportsViaLink(s.art)) {
    const link=f && exportLink(f,s);
    if(link) return 'Shipping via '+link.name+'. '+Math.round(100*serviceRules.exportShare)+'% of base output available to the holder.';
    if(f && s.owner!==f.owner) return 'Disconnected · hold the junction or harbor to resume production.';
    return 'Local production active. Capturing this site cuts the owner’s output. Hold a junction or harbor too for partial production.';
  }
  return s.supply?'Holding this site adds up to '+Math.round(100*s.supply)+'% local supply for the occupying force.':'Active · contributes to provincial control.';
}
