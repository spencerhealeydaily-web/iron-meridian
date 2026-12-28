// Abstract campaign-level containment orders. These use the existing province
// supply graph; they never award ownership or reveal the locations of units.
import {supplyMap} from './supply.js';

export const isContainment = kind => kind==='encircle'||kind==='siege';
export const CONTAINMENT = {isolateHours:12, siegeHours:48, minSupply:.5};

export function corridorForecast(G,p,nominal=true) {
  const owner=G.S.prov.o[p];
  // Exclude the target as a supply source: otherwise every home province
  // manufactures full supply even if every external link is lost.
  // Do not look at live enemy squadrons or fleets in a planning modal.
  const m=supplyMap(G,owner,{excludeSource:p,nominal});
  const cost=m.cost[p], level=m.lvl[p];
  return {open:level>0,level:level>0?Math.max(1,Math.round(level*100)):0,connected:Number.isFinite(cost)};
}

export function corridorText(c) {
  return c.open?'External supply corridor available ('+c.level+'% nominal supply)':
    c.connected?'External supply route beyond effective range':'No external supply corridor on the known map';
}

export function containmentObjective(kind,c) {
  return corridorText(c)+'. '+(kind==='encircle'?
    'Hold the gate and maintain isolation for '+CONTAINMENT.isolateHours+' h; no ownership transfer.':
    'Hold the gate; sustained isolation increases siege pressure over '+CONTAINMENT.siegeHours+' h. Relief reverses it. No automatic capture.');
}

// Called once per campaign hour AFTER the normal territory/combat tick. Only
// recorded gate control and the same connected supply network drive progress.
export function updateContainment(G,r,group) {
  const {S}=G,p=r.dest,f=S.fronts[p];
  const gate=f?.sites.findIndex(s=>s.kind==='transport')??-1;
  const g=gate>=0?f.sites[gate]:null;
  const holding=group.filter(a=>a.loc===p&&!a.path.length&&a.site===gate&&!a.march);
  const controlled=!!g&&g.owner===r.owner&&!g.contested&&g.by==null&&holding.length>0;
  const supplied=holding.some(a=>(a.sup??1)>=CONTAINMENT.minSupply);
  const c=corridorForecast(G,p), actual=controlled?corridorForecast(G,p,false):c, state=r.containment??={isolated:0,pressure:0,strain:0};
  const hourly=state.checked!==S.t;
  state.corridor=c; state.checked=S.t;
  // Live operations use actual delivered supply, including interruption. The
  // forecast excludes hidden forces; the report attributes no unseen assets.
  const isolated=controlled&&supplied&&!actual.open;
  if(!isolated)state.isolated=0;
  else if(hourly)state.isolated++;
  if(r.kind==='siege'&&hourly){
    if(isolated)
      state.pressure=Math.min(100,state.pressure+100/CONTAINMENT.siegeHours);
    else state.pressure=Math.max(0,state.pressure-100/CONTAINMENT.isolateHours);
    // A coarse, bounded province morale effect, not casualties, destruction
    // or captured territory. Existing daily morale recovery remains intact.
    if(isolated&&S.t%24===0&&Array.isArray(S.prov.mor)){
      const strain=Math.min(2,state.pressure/40);
      S.prov.mor[p]=Math.max(0,S.prov.mor[p]-strain);
      state.strain+=strain;
    }
  }
  let phase=!holding.length?'Approach':!controlled?'Holding the gate':!supplied?'Supply shortfall':
    actual.open?'Corridor open · relief possible':
    r.kind==='encircle'?(state.isolated>=CONTAINMENT.isolateHours?'Encirclement maintained':'Closing the ring'):
    (state.pressure>=99.99?'Siege pressure sustained':'Siege in progress');
  const detail=r.kind==='encircle'?state.isolated+' h isolated · '+CONTAINMENT.isolateHours+' h goal':
    Math.round(state.pressure)+'% pressure · '+state.isolated+' h isolated · civilian morale strain '+state.strain.toFixed(1);
  return {phase,progress:corridorText(c)+' · '+(controlled&&c.open!==actual.open?'Delivery disrupted · ':'')+detail+(holding.length&&!supplied?' · Attacker supply insufficient':'')};
}

// At most one factor applies to the legal owner's formations in this province.
// Normal supply recovery resumes once relief arrives or the order ends.
export function siegeSupplyFactor(S,p,owner) {
  return 1-(S.assaults||[]).reduce((max,r)=>r.ended==null&&r.kind==='siege'&&r.dest===p&&r.opponent===owner?
    Math.max(max,Math.min(60,(r.containment?.pressure||0)*.6)):max,0)/100;
}
