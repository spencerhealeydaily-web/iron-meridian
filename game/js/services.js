// Operating rights follow the flag at a site. A capture attempt suspends
// service, even if nobody is currently exchanging fire there.
import {BUILDINGS} from './data.js';
import {getB} from './state.js';
import {operates} from './territory.js';
import {bunker,bunkerCapacity} from './strongpoints.js';
import {structurallyClosed,structuralDamage} from './structuralDamage.js';
import {facilityRule} from './facilityCatalog.js';

export const serviceRules={care:4,admission:4,power:2,release:.9,exportShare:.5};
export const available=s=>!!s && !s.contested && s.by==null;

export function hospital(G,p,o) {
  const {S}=G, level=getB(S,p,'hospital');
  if(!level) return null;
  if(structurallyClosed(S,p,'hospital'))return {reason:'Hospital requires structural repairs'};
  const list=S.fronts[p]?.sites;
  const index=list?.findIndex(s=>s.kind==='hospital')??-1;
  const site=list?.[index], holder=site?.owner??S.prov.o[p];
  if(site && !available(site)) return {reason:'Hospital contested'};
  if(holder!==o && !G.allied(o,holder)) return {reason:'Hospital held by another faction'};
  const grid=list?.find(s=>s.kind==='renew');
  const powered=!structurallyClosed(S,p,'renew') && (grid ? available(grid) && grid.owner===holder : getB(S,p,'renew')>0 && holder===S.prov.o[p]);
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
export function occupiedProduction(front,S,p) {
  const result=[];
  for(const site of front.sites) {
    const link=exportLink(front,site);
    if(!exportsViaLink(site.art) || !link || (S && (structurallyClosed(S,p,site.kind)||structurallyClosed(S,p,link.kind)))) continue;
    const share=serviceRules.exportShare*(site.tier||1);
    const steel=site.art==='lab' || site.art==='munitions' ? 0 : share*(site.art==='steelmill'?BUILDINGS.steelmill.steel:.5);
    result.push({o:site.owner,labs:site.art==='lab'?share:0,steel,
      capacity:site.art==='munitions'?share*BUILDINGS.munitions.capacity:0});
  }
  return result;
}

// A disrupted command centre or communications lab affects the legal
// defender locally; an attacker using field command is not penalized. Count
// the worst communications interruption once, including cyber disruption.
export function localCommandFactor(S,p,o) {
  if(!S.fronts?.[p]?.cityRules || S.prov.o[p]!==o)return 1;
  return !operates(S,p,'government')||!operates(S,p,'communications')? .85 : 1;
}
// Provincial fortifications and tactical positions are alternative cover,
// not multiplicative protection against the same incoming hit.
export function localDefense(S,p,site,o,stationary,land,friendly,garrisonUnits=1) {
  const fort=friendly&&operates(S,p,'fort') ? 1/(1+.15*getB(S,p,'fort')/1.1) : 1;
  if(!stationary||!land)return fort;
  const work=bunker(S,p,site,o)?S.boroughs[p].works[site.kind]:null;
  // Overflow shares cover proportionally rather than multiplying the protection
  // by splitting one oversized group into several armies.
  const protectedShare=Math.min(1,bunkerCapacity(work)/Math.max(1,garrisonUnits));
  const prepared=protectedShare===1?(work?.type==='fortress'?.45:.65):1-(work?.type==='fortress'?.55:.35)*protectedShare;
  const garrison=site?.kind==='military'&&site.owner===o?1-garrisonDefense(site):1;
  return S.fronts?.[p]&&!S.fronts[p].cityRules ? fort*Math.min(prepared,garrison) : Math.min(fort,prepared,garrison);
}

export function benefit(s) {
  const level=s.tier||1;
  if(s.kind==='city') return 'Capitol · required for capture; command disruption and 12% output at stake';
  if(s.settlement || s.kind==='town') return 'Local control · '+Math.round(s.loss*100)+'% output at stake';
  if(s.kind==='transport')return 'Secure junction · Opens the main approach for through traffic and connects supply';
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
    case 'lab': return 'Communications and research · disrupt local defender coordination; '+level*serviceRules.exportShare+' lab capacity when connected';
    case 'renew': return 'Power · renewable generation and +2% HP/day for hospital patients';
    case 'fort': return 'Defense · denies the owner its fort bonus';
    case 'airbase': return 'Air operations · aircraft recruitment and secure runway readiness';
    case 'farm': return 'Food · +'+Math.round(100*s.supply)+'% local supply';
    case 'silo': return 'Strategic facility · '+Math.round(100*s.loss)+'% output at stake';
    default: return 'Trade · +'+Math.round(100*s.supply)+'% local supply';
  }
}

export function operation(G,p,s) {
  if(structurallyClosed(G.S,p,s.kind))return 'Service closed for structural repairs · '+structuralDamage(G.S,p,s.kind)+'% damage.';
  if(!available(s)) return 'Service suspended while contested or being secured.';
  const legal=G.S.prov.o[p]===s.owner;
  if(s.kind==='city')return legal?'Government centre active. Required for provincial capture; national capital shock applies only after province transfer.':'Local defender coordination disrupted (15% less fire); national capital shock waits for ownership transfer.';
  if(s.kind==='airbase')return legal?(G.S.fronts[p]?'Recruitment site held; airlift requires a secure province.':'Runway and aircraft recruitment available if otherwise eligible.'):'Runway and recruitment denied until recapture or provincial transfer.';
  if(s.kind==='fort')return legal?'Provincial fort bonus active. Prepared local cover takes precedence when stronger.':'Provincial fort bonus denied until recapture.';
  if(s.kind==='military')return 'Holder receives '+Math.round(garrisonDefense(s)*100)+'% local protection, or stronger prepared cover.';
  if(s.kind==='renew')return legal?'Renewable generation active for the province owner; hospital power requires the same holder.':'Owner loses renewable generation; hospital power follows local control.';
  if(s.kind==='depot')return 'Local supply for the holder; a built forward depot can relay supplies only when the legal owner holds this site and the gate.';

  const f=G.S.fronts[p];
  if(s.kind==='hospital') {
    const h=hospital(G,p,s.owner);
    return h?.care ? 'Open · +'+h.care+'% HP/day for the holder and allies. Patients here receive another '+h.admission+'%'+(h.powered?' with local power.':'. Hold local power for another 2%.')+' Requires 50% supply and no battle at the unit’s location.' : 'Care unavailable.';
  }
  if(s.kind==='lab'&&!legal)return 'Local defender coordination disrupted (15% less fire). '+(f&&exportLink(f,s)?'Connected: partial research available to the holder.':'Disconnected: secure a gate or port for partial research.');
  if(exportsViaLink(s.art)) {
    const link=f && exportLink(f,s);
    if(link) return 'Shipping via '+link.name+'. '+Math.round(100*serviceRules.exportShare)+'% of base output available to the holder.';
    if(f && s.owner!==f.owner) return 'Disconnected · hold the junction or harbor to resume production.';
    return 'Local production active. Capturing this site cuts the owner’s output. Hold a junction or harbor too for partial production.';
  }
  if(facilityRule(s.art)&&!legal)return facilityRule(s.art).occupation;
  return s.supply?'Holding this site adds up to '+Math.round(100*s.supply)+'% local supply for the occupying force.':'Active · contributes to provincial control.';
}
