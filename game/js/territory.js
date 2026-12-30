import {bearing,crossfire} from './crossfire.js';
import {operationHolds} from './operationControl.js';
// Sites are stable for the duration of a campaign in a province. Only active
// fronts need serialized records. The province graph remains the travel graph.
import {resolveWorks,wearBunker,sectors,titles} from './strongpoints.js';
import {cityPlan} from './cityplan.js';
import { getB, addLog } from './state.js';
import { siteTier, districtName } from './architecture.js';
import { PACE, BUILDINGS, UNITS } from './data.js';

// Old saves without the city rule tag finish under their original rules.
const objectives={city:30,transport:20,depot:20,military:15,economy:15};
import {localStreet,onFoot} from './streets.js';
import {districtKey,structurallyClosed} from './structuralDamage.js';
export const holdHours=f=>f.cityRules===1?(f.capital?10:6):rules.secureHours;
export const areaGoal=f=>f.capital?9:7;
export function captureGoal(S,p){
  const front=S.fronts[p]||{cityRules:S.scn?.classicCapture?0:1,capital:S.nations[S.prov.o[p]]?.cap===p};
  if(!front.cityRules)return 'Secure multiple sites and '+rules.threshold+'% control.';
  return 'Hold '+areaGoal(front)+' of 13 areas including the gate and Capitol for '+holdHours(front)+' uninterrupted hours.';
}
export function captureSummary(f) {
  if(f.cityRules!==1) return f.share+'% + '+Math.floor(f.presence||0)+'% presence · Need '+f.required+'+ sites and '+rules.threshold+'%';
  return f.held+'/'+areaGoal(f)+' areas · '+(f.reason||'Hold center and junction');
}
export const rules = {
  threshold: 70, contested:30, minSites:2, maxRequired:4, presenceCap:20, presenceHours:72, marchHours:2, secureHours: 5, captureHours: 4,
  weights: { city:40, transport:23, economy:17, town:10, fort:10, port:15, hospital:5, lab:6, airbase:9, silo:6, renew:5, resource:9, military:12, steelmill:8, munitions:9 },
  duration: { city:1.3, transport:1, economy:1, town:.8, fort:1.5, port:1.1 }
};
// One authoritative district per facility. A separate garrison (also drawn
// as a fort) must not impersonate a built provincial fort.
export function facilitySite(S,p,kind) {
  const list=S.fronts?.[p]?.sites;
  const key=districtKey(kind);
  return list?.find(s=>s.kind===key);
}
export function operates(S,p,kind) {
  if(structurallyClosed(S,p,kind))return false;
  const site=facilitySite(S,p,kind);
  return !site || (site.owner===S.prov.o[p] && ((kind==='fort' && !S.fronts[p].cityRules) || (!site.contested && site.by==null)));
}
// Geographic rows are [name, projected X, projected Y, thousands, capital, province].
// Keep the largest centres, then choose outlying towns to cover rural districts.
const geography=new WeakMap();
function places(W,p) {
  if(!geography.has(W)) {
    const all=new Map();
    for(const row of [...(W.towns||[]),...(W.settlements||[])]) {
      const pid=row[5];
      if(pid==null || !W.provinces[pid]) continue;
      if(!all.has(pid)) all.set(pid,[]);
      all.get(pid).push(row);
    }
    const selected=new Map();
    for(const [id,rows] of all) {
      const q=W.provinces[id];
      // Some source gazetteers list the same urban area twice (e.g. Bandar
      // Lampung). Keep the largest record for a shared name or coordinate.
      const names=new Set(), positions=new Set();
      const remaining=rows.sort((a,b)=>b[3]-a[3]).filter(([name,x,y])=>{
        const key=x+','+y;
        if(names.has(name) || positions.has(key)) return false;
        names.add(name); positions.add(key); return true;
      });
      const centre=remaining.findIndex(t=>t[0]===q.city);
      const chosen=remaining.splice(Math.max(0,centre),1);
      const limit=Math.min(9,3+Math.floor(Math.sqrt(q.area||0)/85));
      while(remaining.length && chosen.length<limit) {
        let take=0, best=-1;
        if(chosen.length>=Math.min(5,Math.ceil(limit/2))) {
          for(const [i,t] of remaining.entries()) {
            const distance=Math.min(...chosen.map(c=>Math.hypot(t[1]-c[1],t[2]-c[2])));
            const score=distance*Math.pow(Math.max(1,t[3]),.18);
            if(score>best) { best=score; take=i; }
          }
        }
        chosen.push(...remaining.splice(take,1));
      }
      selected.set(id,chosen);
    }
    geography.set(W,selected);
  }
  return geography.get(W).get(p)||[];
}
function locate(site,[name,x,y,thousands,capital]) {
  const population=Math.round(thousands*1000);
  const major=capital || population>=250000;
  site.name=name.replace(/^Ft[.]\s+/,'Fort ').replace(/\s+/g,' ').trim();
  site.population=population;
  site.xy=[x,y];
  site.settlement=major?'city':'town';
  site.art=capital?'capital':major?'hall':'town';
  site.defense=(major?rules.duration.city:rules.duration.town)+Math.min(.7,population/6000000);
  if(site.kind!=='city') {
    site.weight=rules.weights.town*(major?1.6:1)*Math.min(1.8,.65+Math.sqrt(population/1000000));
    site.loss=major ? .045 : .02;
  }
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
  if((q.area>1000 && S.prov.pop[p]>50000) || S.siteOrder?.[p]?.includes('town')) add('town','Market town','town',.05,.08);
  if(level('fort')) add('fort','Garrison','fort');
  if(level('port') && q.coast) add('port','Naval port','port',.2,.12);
  for(const k of ['hospital','lab','airbase','silo','renew'])
    if(level(k)) add(k,BUILDINGS[k].name,k,0,.04);
  // Additions follow the old fixed slots so unversioned garrisons and
  // priorities continue to point at the same building after loading.
  const rows=places(W,p);
  if(rows.length) locate(result[0],rows[0]);
  for(const [n,row] of rows.slice(1).entries()) {
    const local=n===0 && result.find(s=>s.kind==='town');
    if(!local) add('town:'+row[1]+','+row[2],row[0],'town',.02,.02);
    locate(local||result.at(-1),row);
  }
  const farmland=q.t?.lc?.[W.terrain.cover.indexOf('farmland')]||0;
  if(industry && (rocky || farmland>=20))
    add('resource',rocky?'Mineral works':'Agricultural estate',rocky?'mine':'farm',.08,.08);
  if(S.siteOrder?.[p]?.includes('military') || q.cap || (q.area>50000 && S.prov.pop[p]>1e6 && q.nb.some(i=>W.provinces[i].c!==q.c)))
    add('military','Regional garrison','fort',.03,.04);
  for(const k of ['steelmill','munitions'])
    if(level(k)) add(k,BUILDINGS[k].name,k,0,.06);
  const modern=S.fronts?.[p]?S.fronts[p].cityRules===1:!S.scn?.classicCapture;
  if(modern) {
    if(!result.some(s=>s.kind==='military')) add('military','Regional garrison','fort',.03,.04);
    add('depot','Supply depot','road',.25,.06);
    for(const [i,kind] of sectors.entries()) {
      if(kind.startsWith('ward')) add(kind,titles[i],i===3?'hall':'farm',0,.01);
    }
  }
  for(const site of result) {
    site.tier=siteTier(G,p,site);
    if(site.kind==='resource' || (site.kind==='economy' && !industry))
      site.supply+=.02*(site.tier-1);
    if(!site.settlement && site.kind!=='military') site.name=districtName(G,p,site);
    site.weight*=1+.2*(site.tier-1);
  }
  // Keep saved orders and garrison positions stable when new facilities open.
  const order=S.siteOrder?.[p];
  if(order) {
    const rank=s=>order.includes(s.kind)?order.indexOf(s.kind):order.length;
    result.sort((a,b)=>rank(a)-rank(b));
  }
  if(modern) {
    for(const s of result) {
      s.weight=objectives[s.kind]??0;
      if(s.kind==='military') s.name='Garrison';
      if(s.kind==='transport') s.name='City gate';
      if(s.kind==='depot') s.name='Supply depot';
    }
    return result;
  }
  const total=result.reduce((n,s)=>n+s.weight,0);
  // Largest remainders distribute rounding fairly without penalizing the capital.
  const weights=result.map(s=>s.weight*100/total);
  for(const [i,s] of result.entries()) s.weight=Math.floor(weights[i]);
  const remaining=100-result.reduce((n,s)=>n+s.weight,0);
  const orderByFraction=weights.map((w,i)=>({i,r:w%1})).sort((a,b)=>b.r-a.r);
  for(const {i} of orderByFraction.slice(0,remaining)) result[i].weight++;
  return result;
}
// A hostile movement ends at the same gate from every direction. A
// requested inner objective stays queued until the gate is held.
export function entrySite(G,a,from,dest,list) {
  const {S,W}=G;
  if(dest>=W.P) return 0;
  list??=S.fronts?.[dest]?.sites || sites(G,dest);
  if(G.atWar(a.o,S.prov.o[dest]))return list.findIndex(s=>s.kind==='transport');
  if(a.priority?.p===dest && list[a.priority.i]) return a.priority.i;
  const origin=W.provinces[from];
  if(from>=W.P) {
    const port=list.findIndex(s=>s.kind==='port');
    if(port>=0) return port;
  }
  let best=Infinity, index=0;
  for(const [i,s] of list.entries()) {
    if(!s.xy) continue;
    const distance=Math.hypot(origin.x-s.xy[0],origin.y-s.xy[1]);
    if(distance<best) { best=distance; index=i; }
  }
  return index;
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
  if(f.cityRules)f.capital??=S.nations[f.owner]?.cap===p;
  const by=S.prov.occBy[p];
  f.presence=Math.min(f.presence||0,rules.presenceCap);
  summarize(f,by);
  if(f.controller!==by) f.timer=0;
  f.status=f.controller===by && !f.sites.some(s=>s.contested)?'Under occupation':'Contested';
  S.prov.occ[p]=progress(f,by);
}
export function newFront(G,p) {
  const owner = G.S.prov.o[p];
  return {cityRules:G.S.scn?.classicCapture?0:1,capital:G.S.nations?.[owner]?.cap===p,delayed:[],owner,controller:owner,sites:sites(G,p),timer:0,status:'Contested',share:0,output:1};
}
export function clearFront(S,p) {
  delete S.fronts[p]; S.prov.occ[p]=0; S.prov.occBy[p]=-1;
}
// Recompute derived fields immediately on migration and peace, including when
// a game is paused. Do not award the next hour of consolidation until a tick.
function summarize(f, by) {
  f.share=0; f.output=1; f.held=0;
  f.required=Math.min(f.sites.length,rules.maxRequired,Math.max(rules.minSites,Math.ceil(f.sites.length/4)));
  const secured=s=>(s.owner===by || f.support?.includes(s.owner)) &&
    (!f.cityRules || (!s.contested && s.by==null));
  for(const s of f.sites) {
    if(secured(s)) { f.share+=s.weight; if(!f.cityRules||sectors.includes(s.kind))f.held++; }
    if(s.owner!==f.owner) f.output-=s.loss;
  }
  f.output=Math.max(.05,f.output);
  if(f.cityRules===1) {
    f.presence=0; f.required=areaGoal(f);
    const held=k=>f.sites.some(s=>s.kind===k && secured(s));
    const disputed=f.sites.find(s=>sectors.includes(s.kind) && (s.contested || s.by===f.owner));
    f.reason=!held('transport')?'Take the gate':!held('city')?'Secure Capitol':
      f.held<f.required?(disputed?disputed.name+' contested':'Secure '+(f.required-f.held)+' more'):'Consolidating';
    f.controller=held('city') && held('transport') && f.held>=f.required?by:f.owner;
    return;
  }
  f.controller=f.held>=f.required && f.share+(f.presence||0)>=rules.threshold?by:f.owner;
}
export function initFronts(G) {
  const {S,W}=G;
  // The pre-correction Tamaulipas slot now represents Nuevo Laredo. Keep
  // saved slot indices, occupying side and in-flight orders across the rename.
  const old='town:934,685.5', next='town:933.5,685.5';
  if(W.provinces[996]?.n==='Tamaulipas' &&
      (S.siteOrder?.[996]?.includes(old)||S.fronts?.[996]?.sites.some(s=>s.kind===old)) &&
      W.towns?.some(t=>t[0]==='Laredo' && t[5]===994)){
    const order=S.siteOrder?.[996];
    if(order && !order.includes(next)) S.siteOrder[996]=order.map(k=>k===old?next:k);
    const rows=S.fronts?.[996]?.sites;
    const slot=rows?.find(s=>s.kind===old);
    if(slot && !rows.some(s=>s.kind===next)) slot.kind=next;
  }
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
  if(f.cityRules===1){
    const partial=f.sites.reduce((n,s)=>n+(s.by===by&&sectors.includes(s.kind)?s.progress:0),0);
    const claimed=Math.min(f.controller===by?1:.96,(f.held+partial)/areaGoal(f));
    return .30+.40*claimed+.30*Math.min(1,f.timer/holdHours(f));
  }
  const partial=f.sites.reduce((n,s)=>n+(s.by===by?s.progress*s.weight:0),0);
  return (rules.contested+(rules.threshold-rules.contested)*Math.min(f.held<f.required ? .975 : 1,(f.share+partial+(f.presence||0))/rules.threshold)
    +(100-rules.threshold)*Math.min(1,f.timer/holdHours(f)))/100;
}
function readiness(a) { return .35+.65*(a.sup??1); }

export function marchStep(G,p,a,list,to) {
  const {W,S}=G;
  const start=list[a.site??0].xy, end=list[to].xy;
  const distance=start && end ? Math.hypot(start[0]-end[0],start[1]-end[1])*8
    : Math.sqrt(W.provinces[p].area||1);
  const scale=Math.max(1,Math.min(3,distance/180));
  const rail=list.find(s=>s.kind==='transport');
  const speed=rail?.owner===a.o && !rail.contested && rail.by==null?1+.2*getB(S,p,'infra'):1;
  const lane=localStreet(G,p,a,list,to);
  if(lane?.blocked)return 0;
  if(lane)return Math.min(.5,speed*readiness(a)/(1.2+lane.length/(onFoot(a)?55:80)));
  return Math.min(.5,PACE*speed*readiness(a)/(rules.marchHours*scale));
}

// A manual order lasts after the flag changes. Automatic detachments reserve
// different objectives and defenders can intercept them or retake empty sites.
// Count the final street into a position, not the number of army records.
// The same road remains one approach even when a column is split.
export function arrivalStreet(points,from,to) {
  const road=points.network.paths[from]?.[to];
  return road?.at(-3)?.join(',');
}
export function flankBonus(column,group,now) {
  const route=column.approach;
  if(!route || column.path?.length || column.march || route.p!==column.loc || route.site!==column.site || now>=route.until) return 0;
  let bonus=0;
  for(const a of group)if(a.o===column.o && a.loc===column.loc && a.site===column.site && !a.march &&
    a.approach?.p===route.p && a.approach.site===route.site && a.approach.until>now &&
    !a.path?.length) bonus=Math.max(bonus,crossfire(route,a.approach));
  return bonus;
}
function maneuver(G,p,troops,f) {
  const {S,W}=G, list=f?.sites || sites(G,p);
  const arrivals=[];
  const reserved=new Set();
  for(const a of troops) {
    a.site??=0;
    if(!list[a.site]) a.site=0;
    if(a.priority?.p===p && !list[a.priority.i]) a.priority=null;
    const i=a.priority?.p===p?a.priority.i:a.march?.to;
    if(i!=null) reserved.add(a.o+'|'+i);
  }
  for(const a of troops) {
    const current=list[a.site];
    if(f && G.atWar(a.o,f.owner)) {
      // A fresh order must not bypass gate combat or an uncleared barrier.
      if(current.kind==='transport' && G.atWar(a.o,current.owner)) {a.march=null;continue;}
      if(f.delayed?.includes(a.march?.to??a.site) || a.disruptedUntil>S.t)continue;
    }
    const manual=a.priority?.p===p;
    if(manual){
      for(const key of ['current','via']){
        const stop=a.priority[key];
        if(stop!=null&&(stop===a.site||!list[stop]))delete a.priority[key];
      }
    }
    let to=manual?(a.priority.current??a.priority.via??a.priority.i):a.march?.to;
    if(!manual && a.path.length && !G.atWar(a.o,S.prov.o[p])) { a.march=null; continue; }
    const mandate=!manual&&a.o===S.player&&f?.owner===a.o&&S.regional?.[p]?.mandate;
    if(mandate==='hold'){a.march=null;continue;}
    if(mandate==='guard'&&to!=null&&!['city','transport'].includes(list[to]?.kind)){a.march=null;to=null;}
    if(to==null && operationHolds(S,a,p))continue;
    if(to==null && f) {
      if(current.contested && current.owner===a.o)continue;
      if(f.controller===a.o && a.o!==f.owner && !f.sites.some(s=>s.contested || s.by===f.owner)) continue;
      const enemies=troops.filter(b=>G.atWar(a.o,b.o));
      if(enemies.some(b=>!b.march && b.site===a.site)) continue;
      const wounded=a.u.some(u=>u.hp<.7*UNITS[u.t].hp);
      const hasExport=list.some(s=>s.owner===a.o && ['industry','lab','mine','steelmill','munitions'].includes(s.art));
      const candidates=[];
      for(const [i,s] of list.entries()) {
        if(mandate==='guard'&&!['city','transport'].includes(s.kind))continue;
        const hostile=G.atWar(a.o,s.owner);
        // Counter visible pressure, never read a hostile queued destination.
        const danger=enemies.some(b=>b.site===i);
        const flanked=s.flank!=null&&G.atWar(a.o,s.flank);
        if(!manual&&f.cityRules&&i!==a.site&&localStreet(G,p,a,list,i)?.blocked)continue;
        if(!danger && !flanked && (!hostile || (f.cityRules && !sectors.includes(s.kind)))) continue;
        const logistics=(a.sup??1)<.7 ? s.supply*75 : s.supply*12;
        const service=(s.kind==='hospital' && wounded?26:0)+
          (hasExport && (s.kind==='transport' || s.kind==='port')?12:0);
        const score=(f.cityRules && ['city','transport'].includes(s.kind)?65:0)+service+(reserved.has(a.o+'|'+i)?-500:0)+(s.by===a.o?200:0)
          +(flanked?160:0)+(danger && a.o===f.owner?100:0)+(a.site===i && hostile?55:0)+s.weight+logistics+(s.kind==='fort'?8:0);
        candidates.push({i,score});
      }
      to=candidates.sort((x,y)=>y.score-x.score)[0]?.i;
    }
    if(to==null || !list[to]) { a.march=null; continue; }
    reserved.add(a.o+'|'+to);
    if(to===a.site) { a.march=null; continue; }
    if(a.march?.to!==to) a.march={to,progress:0};
    a.march.step=marchStep(G,p,a,list,to);
    a.march.progress+=a.march.step;
    if(a.march.progress>=1 && a.march.step>0)arrivals.push(a);
  }
  // Resolve after movement so the rendezvous is independent of army order.
  const ready=new Set(arrivals);
  for(const a of arrivals){
    const {to}=a.march, order=a.priority;
    if(order?.team && order.i===to && order.p===p && troops.some(b=>
      b.o===a.o && b.priority?.team===order.team && b.priority.i===to &&
      !b.path.length && b.site!==to && !(ready.has(b)&&b.march.to===to))){
      order.release??=S.t+6;
      if(S.t<order.release){a.march.progress=.999;a.march.step=0;continue;}
    }
    if(order)delete order.release;
    if(f?.cityRules===1){
      const path=localStreet(G,p,a,list,to)?.path;
      const street=path?.at(-2)?.join()||arrivalStreet(cityPlan(W.provinces[p]).points(list),a.site,to);
      a.approach=street?{p,site:to,street,angle:path?.length>=2?bearing(path):undefined,until:S.t+4}:null;
    }
    a.site=to; a.march=null;
  }
}

// Existing claimant retains priority; simultaneous arrivals resolve by stable campaign army ID.
export function cityClaimant(attackers,previous,sites,owner) {
  if(attackers.some(a=>a.o===previous))return previous;
  const ordered=[...attackers].sort((a,b)=>(a.id??Infinity)-(b.id??Infinity)||a.o-b.o);
  return ordered[0]?.o??sites.find(s=>s.owner!==owner)?.owner??previous;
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
    if(f?.cityRules)resolveWorks(G,p,f,troops);
    if(f || troops.some(a=>a.march || a.priority?.p===p)) maneuver(G,p,troops,f);
    if(f?.cityRules===1) {
      for(const site of f.sites){delete site.flank;delete site.flankPct;}
      for(const a of troops){
        const pct=Math.round(100*flankBonus(a,troops,S.t)),site=f.sites[a.site];
        if(pct>(site.flankPct||0)){site.flank=a.o;site.flankPct=pct;}
      }
    }
  }
  fight?.();
  for(const key of Object.keys(S.fronts)) {
    const p=+key,f=S.fronts[p]; if(!f) continue;
    const troops=(groups.get(p)||[]).filter(a=>a.u.length), owner=f.owner;
    const attackers=troops.filter(a=>!a.raid&&G.atWar(owner,a.o));
    const previous=S.prov.occBy[p];
    const by=f.cityRules===1?cityClaimant(attackers,previous,f.sites,owner):
      attackers.find(a=>a.o===previous)?.o ?? attackers[0]?.o ?? f.sites.find(s=>s.owner!==owner)?.owner ?? previous;
    if(by!==previous) { f.timer=0; f.presence=0; }
    // Friendly co-belligerents can share the burden without blocking each
    // other indefinitely. A withdrawn contingent no longer contributes.
    f.support=[...new Set(attackers.map(a=>a.o).filter(o=>o!==by && !G.atWar(o,by)))];
    let blocked=false, reclaimed=false;
    for(const [i,s] of f.sites.entries()) {
      const here=troops.filter(a=>!a.march && a.site===i);
      s.hours++;
      s.contested=here.some(a=>here.some(b=>G.atWar(a.o,b.o)));
      if(s.contested) { wearBunker(S,p,s); blocked=true; continue; }
      if(attackers.length && s.owner!==owner && s.owner!==by && !G.atWar(by,s.owner) &&
        !attackers.some(a=>a.o===s.owner)) { s.owner=owner; s.hours=0; s.by=null; s.progress=0; }
      const unit=here.find(a=>!a.raid && !(a.disruptedUntil>S.t) && G.atWar(a.o,s.owner) && (a.o===owner || G.atWar(a.o,owner)));
      if(!unit) { s.progress=0; s.by=null; delete s.unit; continue; }
      const side=unit.o;
      if(side!==owner && (f.delayed?.includes(i) || unit.disruptedUntil>S.t))continue;
      if(side===owner) blocked=true;
      s.unit=unit.id;
      if(s.by!==side) { s.progress=0; s.by=side; }
      const resistance=side===owner ? 1 : s.defense+(operates(S,p,'fort') ? .35*getB(S,p,'fort') : 0);
      const strength=Math.max(...here.filter(a=>!a.raid && a.o===side && !(a.disruptedUntil>S.t)).map(readiness));
      s.progress+=PACE*strength/(rules.captureHours*resistance);
      if(s.progress>=1) {
        if(side===owner) reclaimed=true;
        const before=s.owner;
        s.owner=side; s.progress=0; s.by=null; s.hours=0; delete s.unit;
        if(f.cityRules && (side===S.player||before===S.player||troops.some(a=>a.o===S.player)))
          addLog(S,'district-control',s.name+' · control changed',{p,district:s.kind,a:side,b:before});
      }
    }
    const holding=attackers.filter(a=>a.o===by && !a.march);
    const supply=holding.length?Math.max(...holding.map(readiness)):0;
    f.presence??=0;
    if(!f.cityRules && !blocked && supply) f.presence=Math.min(rules.presenceCap,f.presence+
      rules.threshold*PACE*supply/(rules.presenceHours*(1+.2*getB(S,p,'fort'))));
    if(!attackers.length || reclaimed) f.presence=0;
    summarize(f,by);
    if(f.cityRules===1) {
      const interrupted=blocked || !supply || f.controller!==by;
      f.timer=interrupted?0:f.timer+1;
      if(f.controller===by && interrupted) f.reason=blocked?'Fighting in progress':'Station troops to hold';
    } else if(!attackers.length || f.controller!==by || reclaimed) f.timer=0;
    else if(!blocked) f.timer+=supply*(1+Math.max(0,f.share-rules.threshold)/100);
    f.status=blocked || f.controller!==by?'Contested':'Under occupation';
    S.prov.occBy[p]=by;
    S.prov.occ[p]=progress(f,by);
    if(f.timer>=holdHours(f) && !blocked && supply) transfer(G,p,by);
    else if(!attackers.length && f.sites.every(s=>s.owner===owner)) clearFront(S,p);
  }
}
