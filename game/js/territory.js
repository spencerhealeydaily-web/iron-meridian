// Sites are stable for the duration of a campaign in a province. Only active
// fronts need serialized records. The province graph remains the travel graph.
import { getB } from './state.js';
import { PACE } from './data.js';

export const rules = {
  threshold: 70, secureHours: 5, captureHours: 4,
  weights: { city:40, transport:23, economy:17, town:10, fort:10, port:15 },
  duration: { city:1.3, transport:1, economy:1, town:.8, fort:1.5, port:1.1 }
};
// Until a site falls, the legal owner continues to operate it.
export function operates(S,p,kind) {
  const site=S.fronts?.[p]?.sites.find(s=>s.kind===kind);
  return !site || site.owner===S.prov.o[p];
}
export function sites(G, p) {
  const { S, W } = G, q = W.provinces[p], level = k => getB(S,p,k);
  const urban=S.prov.pop[p]>1e6, industry=level('industry');
  const rocky=q.t?.sl>15 || q.t?.e>1800;
  const result=[];
  function add(kind,name,art,supply=0,loss=0) {
    const defense=rules.duration[kind]+(kind==='city'?Math.min(.7,S.prov.pop[p]/1e7):0);
    result.push({kind,name,art,supply,loss,weight:rules.weights[kind],defense,
      owner:S.prov.o[p],progress:0,by:null,hours:0,contested:false});
  }
  add('city',q.city || q.n,q.cap?'capital':urban?'hall':'town',0,.12);
  const rail=level('infra') || W.edges[p].some(e=>e.wk?.rail);
  add('transport',rail?'Rail junction':'Road junction',rail?'infra':'road',.2,.1);
  if(industry) add('economy','Industrial district','industry',.05,.25);
  else if(rocky) add('economy','Quarry','mine',0,.2);
  else if(q.t?.lc?.[W.terrain.cover.indexOf('desert')]>50) add('economy','Trading post','hall',.05,.15);
  else add('economy','Farm district','farm',.1,.15);
  if(q.area>1000 && S.prov.pop[p]>50000) add('town','Market town','town',.05,.08);
  if(level('fort')) add('fort','Garrison','fort');
  if(level('port') && q.coast) add('port','Naval port','port',.2,.12);
  const total=result.reduce((n,s)=>n+s.weight,0);
  for(const s of result) s.weight=Math.round(s.weight*100/total);
  result[0].weight+=100-result.reduce((n,s)=>n+s.weight,0);
  return result;
}
export function newFront(G,p) {
  const owner = G.S.prov.o[p];
  return {owner,controller:owner,sites:sites(G,p),timer:0,status:'Contested',share:0,output:1};
}
export function clearFront(S,p) {
  delete S.fronts[p]; S.prov.occ[p]=0; S.prov.occBy[p]=-1;
}
// Recompute derived fields immediately on migration and peace, including when
// a game is paused. Do not award the next hour of consolidation until a tick.
function summarize(f, by) {
  f.share=0; f.output=1;
  for(const s of f.sites) {
    if(s.owner===by) f.share+=s.weight;
    if(s.owner!==f.owner) f.output-=s.loss;
  }
  f.controller=f.share>=rules.threshold?by:f.owner;
}
export function initFronts(G) {
  const {S,W}=G;
  if (S.fronts) { reconcile(G); return; }
  S.fronts={};
  // Translate a legacy partial capture into equivalent weighted site progress.
  for(let p=0;p<W.P;p++) if(S.prov.occ[p]>0) {
    const by=S.prov.occBy[p];
    if(by<0 || !G.atWar(by,S.prov.o[p])) { clearFront(S,p); continue; }
    const f=S.fronts[p]=newFront(G,p);
    let left=S.prov.occ[p]*rules.threshold;
    for(const s of f.sites) {
      if(left>=s.weight) { s.owner=by; left-=s.weight; }
      else { if(left>0) { s.by=by; s.progress=left/s.weight; } break; }
    }
    summarize(f,by);
    if(f.share) f.status='Partially occupied';
    S.prov.occ[p]=progress(f,by);
  }
}
export function reconcile(G) {
  const {S}=G;
  for(const key in S.fronts) {
    const f=S.fronts[key];
    if(f.owner!==S.prov.o[key]) { clearFront(S,key); continue; }
    let changed=false;
    for(const s of f.sites) {
      if(s.owner!==f.owner && !G.atWar(s.owner,f.owner)) { s.owner=f.owner; s.hours=0; changed=true; }
      if(s.by!=null && (!G.atWar(s.by,s.owner) || (s.by!==f.owner && !G.atWar(s.by,f.owner)))) { s.by=null; s.progress=0; delete s.unit; changed=true; }
    }
    if(!G.atWar(S.prov.occBy[key],f.owner)) {
      const remaining=f.sites.find(s=>s.owner!==f.owner || s.by!=null);
      if(!remaining) { clearFront(S,key); continue; }
      else {
        S.prov.occBy[key]=remaining.owner!==f.owner?remaining.owner:remaining.by;
        changed=true; f.timer=0;
      }
    }
    if(changed) {
      const by=S.prov.occBy[key];
      summarize(f,by);
      if(f.controller!==by) f.timer=0;
      f.status=f.timer?'Under occupation':f.share?'Partially occupied':'Contested';
      S.prov.occ[key]=progress(f,by);
    }
  }
}
function progress(f,by) {
  const partial=f.sites.reduce((n,s)=>n+(s.by===by?s.progress*s.weight:0),0);
  return .30+.40*Math.min(1,(f.share+partial)/rules.threshold)+.30*f.timer/rules.secureHours;
}
export function tickFronts(G,domain,transfer) {
  const {S,W}=G, groups=new Map();
  reconcile(G);
  for(const a of S.armies) {
    const p=a.loc;
    if(p>=W.P || !a.u.length || domain(a)!=='land') continue;
    if(G.atWar(a.o,S.prov.o[p])) S.fronts[p] ??= newFront(G,p);
    if(!groups.has(p)) groups.set(p,[]);
    groups.get(p).push(a);
  }
  for(const key of Object.keys(S.fronts)) {
    const p=+key,f=S.fronts[p]; if(!f) continue;
    const troops=groups.get(p)||[], owner=f.owner;
    const attackers=troops.filter(a=>G.atWar(owner,a.o));
    // Prefer the current occupier while present. If troops withdraw, keep
    // attributing captured districts to their holder until a counterattack.
    const previous=S.prov.occBy[p];
    const by=attackers.find(a=>a.o===previous)?.o ?? attackers[0]?.o
      ?? f.sites.find(s=>s.owner!==owner)?.owner ?? previous;
    const blocked=attackers.some(a=>troops.some(b=>G.atWar(a.o,b.o)));
    // A second belligerent may arrive after the original attacker withdrew.
    // Ungarrisoned sites of a non-hostile co-belligerent would otherwise be
    // impossible to take, permanently trapping the new army below threshold.
    // Require fresh occupation by the relief force, not an instant handover.
    if(!blocked && attackers.length) {
      for(const s of f.sites) {
        if(s.owner===owner || s.owner===by || G.atWar(by,s.owner)) continue;
        s.owner=owner; s.hours=0; s.by=null; s.progress=0; delete s.unit;
      }
    }
    const teams=blocked ? [] : attackers.length ? attackers.filter(a=>a.o===by) : troops.filter(a=>a.o===owner);
    const assignments=new Map();
    for(const a of teams) {
      const options=f.sites.filter(s=>s.owner!==a.o && G.atWar(a.o,s.owner));
      // The first unit holds its site during a fight. Reinforcements spread out.
      const current=options.find(s=>s.unit===a.id);
      const priority=a.priority?.p===p && f.sites[a.priority.i];
      const s=options.includes(priority) ? priority : current || options.find(x=>!assignments.has(x)) || options[0];
      if(!s) continue;
      if(!assignments.has(s)) s.unit=a.id;
      assignments.set(s,Math.max(assignments.get(s)||0,.35+.65*(a.sup??1)));
    }
    const side=teams[0]?.o;
    for(const s of f.sites) {
      s.hours++; s.contested=blocked;
      if(blocked) continue; // an active fight freezes the current attempt
      if(!assignments.has(s)) { s.progress=0; s.by=null; delete s.unit; continue; }
      if(s.by!==side) { s.progress=0; s.by=side; }
      const resistance=side===owner ? 1 : s.defense + (operates(S,p,'fort') ? .35*getB(S,p,'fort') : 0);
      s.progress+=PACE*assignments.get(s)/(rules.captureHours*resistance);
      if(s.progress>=1) { s.owner=side; s.progress=0; s.by=null; s.hours=0; delete s.unit; }
    }
    const continuing=f.controller===by;
    summarize(f,by);
    const eligible=!blocked && attackers.length && f.share>=rules.threshold;
    f.timer=eligible ? (continuing?f.timer:0)+1 : 0;
    f.status=blocked?'Contested':eligible?'Under occupation':f.share?'Partially occupied':'Contested';
    S.prov.occBy[p]=by;
    S.prov.occ[p]=progress(f,by);
    if(f.timer>=rules.secureHours) transfer(G,p,by);
    else if(!attackers.length && f.sites.every(s=>s.owner===owner)) clearFront(S,p);
  }
}
