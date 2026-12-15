// Sites are stable for the duration of a campaign in a province. Only active
// fronts need serialized records. The province graph remains the travel graph.
import { getB } from './state.js';
import { siteTier, districtName } from './architecture.js';
import { PACE, BUILDINGS } from './data.js';

export const rules = {
  threshold: 70, contested:30, presenceHours:72, marchHours:2, secureHours: 5, captureHours: 4,
  weights: { city:40, transport:23, economy:17, town:10, fort:10, port:15, hospital:5, lab:6, airbase:9, silo:6, renew:5 },
  duration: { city:1.3, transport:1, economy:1, town:.8, fort:1.5, port:1.1 }
};
// Until a site falls, the legal owner continues to operate it.
export function operates(S,p,kind) {
  const site=S.fronts?.[p]?.sites.find(s=>s.kind===kind || s.art===kind);
  return !site || site.owner===S.prov.o[p];
}
export function sites(G, p) {
  const { S, W } = G, q = W.provinces[p], level = k => getB(S,p,k);
  const urban=S.prov.pop[p]>1e6, industry=level('industry');
  const rocky=q.t?.sl>15 || q.t?.e>1800;
  const result=[];
  function add(kind,name,art,supply=0,loss=0) {
    const defense=(rules.duration[kind]??1)+(kind==='city'?Math.min(.7,S.prov.pop[p]/1e7):0);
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
  for(const k of ['hospital','lab','airbase','silo','renew'])
    if(level(k)) add(k,BUILDINGS[k].name,k,0,.04);
  for(const site of result) {
    site.tier=siteTier(G,p,site);
    site.name=districtName(G,p,site);
    site.weight*=1+.2*(site.tier-1);
  }
  // Keep saved orders and garrison positions stable when new facilities open.
  const order=S.siteOrder?.[p];
  if(order) {
    const rank=s=>order.includes(s.kind)?order.indexOf(s.kind):order.length;
    result.sort((a,b)=>rank(a)-rank(b));
  }
  const total=result.reduce((n,s)=>n+s.weight,0);
  for(const s of result) s.weight=Math.round(s.weight*100/total);
  result[0].weight+=100-result.reduce((n,s)=>n+s.weight,0);
  return result;
}
export function refreshSites(G,p) {
  const {S}=G, f=S.fronts?.[p], list=sites(G,p);
  (S.siteOrder??={})[p]=list.map(s=>s.kind);
  if(!f) return;
  f.sites=list.map(site=>{
    const old=f.sites.find(x=>x.kind===site.kind);
    if(!old) return site;
    const {owner,progress,by,hours,contested,unit}=old;
    return {...site,owner,progress,by,hours,contested,...(unit!=null?{unit}:{})};
  });
  summarize(f,S.prov.occBy[p]);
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
  f.controller=f.share+(f.presence||0)>=rules.threshold?by:f.owner;
}
export function initFronts(G) {
  const {S,W}=G;
  if (S.fronts) {
    for(const key in S.fronts) {
      const f=S.fronts[key];
      (S.siteOrder??={})[key]=f.sites.map(s=>s.kind);
      refreshSites(G,+key);
    }
    reconcile(G); return;
  }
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
    if(f.controller===by) f.status='Under occupation';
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
      f.presence=0;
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
      f.status=f.controller===by?'Under occupation':'Contested';
      S.prov.occ[key]=progress(f,by);
    }
  }
}
function progress(f,by) {
  const partial=f.sites.reduce((n,s)=>n+(s.by===by?s.progress*s.weight:0),0);
  return (rules.contested+(rules.threshold-rules.contested)*Math.min(1,(f.share+partial+(f.presence||0))/rules.threshold)
    +(100-rules.threshold)*Math.min(1,f.timer/rules.secureHours))/100;
}
function readiness(a) { return .35+.65*(a.sup??1); }

// A manual order lasts after the flag changes. Automatic detachments reserve
// different objectives and defenders can intercept them or retake empty sites.
function maneuver(G,p,troops,f) {
  const {S,W}=G, list=f?.sites || sites(G,p);
  const reserved=new Set();
  for(const a of troops) {
    a.site??=0;
    if(!list[a.site]) a.site=0;
    if(a.priority?.p===p && !list[a.priority.i]) a.priority=null;
    const i=a.priority?.p===p?a.priority.i:a.march?.to;
    if(i!=null) reserved.add(a.o+'|'+i);
  }
  for(const a of troops) {
    const manual=a.priority?.p===p;
    let to=manual?a.priority.i:a.march?.to;
    if(!manual && a.path.length && !G.atWar(a.o,S.prov.o[p])) { a.march=null; continue; }
    if(to==null && f) {
      if(f.controller===a.o && a.o!==f.owner) continue;
      const enemies=troops.filter(b=>G.atWar(a.o,b.o));
      if(enemies.some(b=>!b.march && b.site===a.site)) continue;
      const candidates=[];
      for(const [i,s] of list.entries()) {
        const hostile=G.atWar(a.o,s.owner);
        const danger=enemies.some(b=>(b.march?.to??b.site)===i);
        if(!hostile && !danger) continue;
        const score=(reserved.has(a.o+'|'+i)?-500:0)+(s.by===a.o?200:0)
          +(danger && a.o===f.owner?100:0)+s.weight;
        candidates.push({i,score});
      }
      to=candidates.sort((x,y)=>y.score-x.score)[0]?.i;
    }
    if(to==null || !list[to]) { a.march=null; continue; }
    reserved.add(a.o+'|'+to);
    if(to===a.site) { a.march=null; continue; }
    if(a.march?.to!==to) a.march={to,progress:0};
    const scale=Math.max(1,Math.min(3,Math.sqrt(W.provinces[p].area||1)/180));
    const rail=list.find(s=>s.kind==='transport');
    const speed=rail?.owner===a.o?1+.2*getB(S,p,'infra'):1;
    a.march.step=Math.min(.5,PACE*speed*readiness(a)/(rules.marchHours*scale));
    a.march.progress+=a.march.step;
    if(a.march.progress>=1) { a.site=to; a.march=null; }
  }
}

export function tickFronts(G,domain,transfer,fight) {
  const {S,W}=G, groups=new Map();
  reconcile(G);
  for(const a of S.armies) {
    const p=a.loc;
    if(p>=W.P || a.prog>0 || !a.u.length || domain(a)!=='land') continue;
    if(G.atWar(a.o,S.prov.o[p])) S.fronts[p] ??= newFront(G,p);
    if(!groups.has(p)) groups.set(p,[]);
    groups.get(p).push(a);
  }
  for(const [p,troops] of groups) {
    const f=S.fronts[p];
    if(f || troops.some(a=>a.march || a.priority?.p===p)) maneuver(G,p,troops,f);
  }
  fight?.();
  for(const key of Object.keys(S.fronts)) {
    const p=+key,f=S.fronts[p]; if(!f) continue;
    const troops=(groups.get(p)||[]).filter(a=>a.u.length), owner=f.owner;
    const attackers=troops.filter(a=>G.atWar(owner,a.o));
    const previous=S.prov.occBy[p];
    const by=attackers.find(a=>a.o===previous)?.o ?? attackers[0]?.o
      ?? f.sites.find(s=>s.owner!==owner)?.owner ?? previous;
    if(by!==previous) { f.timer=0; f.presence=0; }
    let blocked=false, reclaimed=false;
    for(const [i,s] of f.sites.entries()) {
      const here=troops.filter(a=>!a.march && a.site===i);
      s.hours++;
      s.contested=here.some(a=>here.some(b=>G.atWar(a.o,b.o)));
      if(s.contested) { blocked=true; continue; }
      if(attackers.length && s.owner!==owner && s.owner!==by && !G.atWar(by,s.owner) &&
        !attackers.some(a=>a.o===s.owner)) { s.owner=owner; s.hours=0; s.by=null; s.progress=0; }
      const unit=here.find(a=>G.atWar(a.o,s.owner) && (a.o===owner || G.atWar(a.o,owner)));
      if(!unit) { s.progress=0; s.by=null; delete s.unit; continue; }
      const side=unit.o;
      if(side===owner) blocked=true;
      s.unit=unit.id;
      if(s.by!==side) { s.progress=0; s.by=side; }
      const resistance=side===owner ? 1 : s.defense+(operates(S,p,'fort') ? .35*getB(S,p,'fort') : 0);
      const strength=Math.max(...here.filter(a=>a.o===side).map(readiness));
      s.progress+=PACE*strength/(rules.captureHours*resistance);
      if(s.progress>=1) {
        if(side===owner) reclaimed=true;
        s.owner=side; s.progress=0; s.by=null; s.hours=0; delete s.unit;
      }
    }
    const holding=attackers.filter(a=>a.o===by && !a.march);
    const supply=holding.length?Math.max(...holding.map(readiness)):0;
    f.presence??=0;
    if(!blocked && supply) f.presence=Math.min(rules.threshold,f.presence+
      rules.threshold*PACE*supply/(rules.presenceHours*(1+.2*getB(S,p,'fort'))));
    if(!attackers.length || reclaimed) f.presence=0;
    summarize(f,by);
    if(!attackers.length || f.controller!==by || reclaimed) f.timer=0;
    else if(!blocked) f.timer+=supply*(1+Math.max(0,f.share-rules.threshold)/100);
    f.status=blocked || f.controller!==by?'Contested':'Under occupation';
    S.prov.occBy[p]=by;
    S.prov.occ[p]=progress(f,by);
    if(f.timer>=rules.secureHours && !blocked && supply) transfer(G,p,by);
    else if(!attackers.length && f.sites.every(s=>s.owner===owner)) clearFront(S,p);
  }
}
