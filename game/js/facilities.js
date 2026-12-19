// Domestic requests use the ordinary construction queue. A host evaluates
// sponsorship before money changes hands and owns the resulting airfield.
import {getB,addLog} from './state.js';
import {BUILDINGS} from './data.js';
import {permission} from './airbridge.js';
import {canBuild,build,bCost,missing} from './sim.js';

const labels={airbase:'Air base',silo:'Missile silo',munitions:'Missile platform · Munitions factory',port:'Naval port'};
export function quoteBase(G,p,k){
  const {S,W}=G,owner=S.prov.o[p],o=S.player;
  if(!Object.hasOwn(labels,k)||!Number.isInteger(p)||p<0||p>=W.P)return {reason:'Invalid facility'};
  const hosted=owner!==o;
  const cost=bCost(G,o,p,k),queue=S.prov.q[p].filter(q=>q.k==='b');
  const hours=BUILDINGS[k].days*24;
  const reason=hosted&&(k!=='airbase'||!permission(G,o,p))?'Hosting rights required':
    S.fronts[p]||G.btl.has(p)?'Secure the area first':
    queue.some(q=>q.id===k)?'Already queued':
    canBuild(G,owner,p,k)|| (missing(S.nations[o],cost).length?'Insufficient reserves':null);
  return {reason,cost,owner,hosted,hours,level:getB(S,p,k),wait:Math.ceil(queue.reduce((t,q)=>t+q.left,0))};
}
export function requestBase(G,p,k){
  const {S}=G,q=quoteBase(G,p,k);
  if(q.reason)return {ok:false,msg:q.reason};
  if(!q.hosted){
    const result=build(G,S.player,p,k);
    if(result.ok)result.msg=labels[k]+' queued · '+(q.wait+q.hours)+' game hours';
    return result;
  }
  const list=S.hostRequests??=[];
  if(list.some(r=>r.p===p))return {ok:false,msg:'Host review pending'};
  list.push({p,host:q.owner,o:S.player,level:q.level,cost:q.cost,due:S.t+12});
  return {ok:true,msg:'Host review requested · Decision in 12 game hours'};
}
export function reviewBases(G){
  const {S,W}=G;
  if(!S.hostRequests?.length)return;
  S.hostRequests=S.hostRequests.filter(r=>{
    if(S.t<r.due)return true;
    const {p,host,o,cost}=r,q=quoteBase(G,p,'airbase');
    let why=q.reason;
    if(o!==S.player||host!==q.owner||q.level!==r.level||!S.nations[o]?.alive)why='Conditions changed';
    else if(!G.allied(o,host)&&G.op(host,o)<25)why='Host requires an alliance or +25 relations';
    else if(missing(S.nations[o],cost).length)why='Funding unavailable';
    if(!why){
      for(const [resource,value] of Object.entries(cost))S.nations[o][resource]-=value;
      S.prov.q[p].push({k:'b',id:'airbase',left:q.hours,tot:q.hours,c:cost,sponsor:o});
    }
    addLog(S,'build',W.provinces[p].n+' air base · '+(why?'Declined · '+why:'Approved · Host construction queued'),{p,a:o,b:host});
    return false;
  });
}
export function basePanel(G,p){
  const {S,W}=G,hosted=S.prov.o[p]!==S.player;
  if(hosted&&!permission(G,S.player,p))return '';
  const pending=S.hostRequests?.find(r=>r.p===p);
  const jobs=S.prov.q[p].filter(q=>q.k==='b'&&labels[q.id]);
  const rows=(hosted?['airbase']:Object.keys(labels)).filter(k=>k!=='port'||W.provinces[p].coast).map(k=>{
    const {reason,cost,level,hours,wait}=quoteBase(G,p,k);
    const job=jobs.find(j=>j.id===k);
    const status=job?Math.ceil(job.left)+' h of work left':pending?'Review · '+(pending.due-S.t)+' h':
      reason||'$'+cost.money.toFixed(2)+'B · '+cost.steel+' steel · '+hours+' h'+(wait?' after '+wait+' h queue':'');
    return '<div class="row"><div><b>'+labels[k]+' · '+level+'/3</b><br><small>'+status+'</small></div>'+
      (reason||pending?'':'<button class="mini" data-act="base-request" data-k="'+k+'">'+(hosted?'Sponsor':level?'Upgrade':'Request')+'</button>')+'</div>';
  });
  return '<details class="sec baseRequests"><summary>'+(hosted?'Request a hosted air base':'Request military construction')+(jobs.length?' · '+jobs.length+' queued':'')+'</summary>'+
    '<p class="note">'+(hosted?'The host owns the base. Access lasts while permission holds. Review takes 12 h and requires an alliance or +25 host relations. Payment on approval.':'Air bases support flights. Munitions factories support conventional launches. Research mobile launchers to add a strategic platform. Silos support strategic launches. Ports reload fleets.')+'</p>'+rows.join('')+'</details>';
}
