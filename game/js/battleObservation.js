// The presentation consumes campaign facts; it never manufactures a
// contact, advances the clock, or consumes a reconnaissance report.
import {sectors} from './strongpoints.js';
import {inSight} from './spy.js';
import {structuralDamage} from './structuralDamage.js';

export function observationModes(G,p,o){
  const {S}=G;
  const friend=a=>a.o===o||G.allied(o,a.o);
  const local=S.armies.some(a=>friend(a)&&a.loc===p&&!a.prog&&a.u.length);
  const sensor=S.armies.some(a=>friend(a)&&a.mis?.p===p&&a.mis.k!=='recon'&&
    a.u.some(u=>['drone','swarm'].includes(u.t)&&u.hp>.5));
  return {day:true,night:local||sensor,thermal:sensor};
}
export function recordedDistrict(G,p,kind,o){
  const {S}=G;
  if(!inSight(G,o,p))return null;
  const site=S.fronts?.[p]?.sites.find(s=>s.kind===kind);
  const idx=sectors.indexOf(kind);
  const hit=S.damage?.[p]?.hits?.[idx<0?'site:'+kind:idx];
  const change=S.log.findLast(e=>e.kind==='district-control'&&e.p===p&&e.district===kind);
  return {damage:structuralDamage(S,p,kind),hit:Number.isFinite(hit)?hit:null,smoke:!!site?.contested&&Number.isFinite(hit)&&S.t-hit<=2,
    owner:site?.owner??S.prov.o[p],change:change?.t??null};
}
