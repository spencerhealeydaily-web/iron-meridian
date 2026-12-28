import {warRecord,consequence} from './decisions.js';

export function availableAims(G,a,b){
  const {W,S}=G;
  const aims=[{kind:'peace',label:'Negotiated settlement · Sign a peace agreement'},
    {kind:'surrender',label:'Surrender · Secure capitulation or a subject treaty'}];
  const territory=W.coreProvs[b].filter(p=>S.prov.o[p]===b);
  if(territory.length)aims.push({kind:'territory',label:'Territorial concessions · Retain at least one new enemy homeland province',territory});
  for(const ally of G.enemies(b))if(ally!==a&&G.allied(a,ally))
    aims.push({kind:'defense',ally,label:'Defend '+W.codes[ally]+' · End the attack with the ally independent and intact'});
  const occupied=W.coreProvs[a].filter(p=>S.prov.o[p]===b);
  if(occupied.length)aims.push({kind:'liberate',occupied,label:'Liberation · Recover all occupied homeland provinces'});
  if(S.peace?.puppets?.[a]===b)aims.push({kind:'independence',label:'Independence · Leave the subject treaty and survive'});
  const regime=S.nations[b].gov?.regime;
  if(regime)aims.push({kind:'change',regime,label:'Government change · Replace the opposing regime or impose a subject treaty'});
  return aims;
}

export function achieved(G,r,signed){
  const {S,W}=G,me=S.player,b=r.opponent,a=r.aim;
  if(!S.nations[me].alive)return false;
  const subject=S.peace?.puppets?.[b]===me;
  switch(a?.kind){
    case 'territory':return a.territory.some(p=>S.prov.o[p]===me);
    case 'defense':return S.nations[a.ally].alive&&S.peace?.puppets?.[a.ally]==null&&!G.atWar(a.ally,b)&&W.coreProvs[a.ally].every(p=>S.prov.o[p]!==b);
    case 'liberate':return a.occupied.every(p=>S.prov.o[p]===me);
    case 'independence':return S.peace?.puppets?.[me]==null;
    case 'surrender':return subject||!S.nations[b].alive;
    case 'change':return subject||S.nations[b].alive&&S.nations[b].gov?.regime!==a.regime;
    case 'home':return W.coreProvs[me].every(p=>S.prov.o[p]!==b);
    default:return signed;
  }
}
export function settleAim(G,a,b,signed){
  const {S}=G,r=warRecord(S,a,b);
  if(!r?.aim||r.outcome)return;
  r.outcome=achieved(G,r,signed)?'Achieved':'Failed';
  consequence(S,r.id,r.outcome+' · '+r.objective);
}

// The numeric estimate is for AI use only. Old saves lack initial strength.
export function willingness(G,ai,other){
  const {S,W}=G,n=S.nations[ai],r=warRecord(S,ai,other);
  const w=S.wars.find(([a,b])=>a===ai&&b===other||b===ai&&a===other);
  if(!w)return 0;
  const share=i=>W.coreProvs[i].filter(p=>S.prov.o[p]!==i).length/Math.max(1,W.coreProvs[i].length);
  const strain=Math.max(0,50-n.stab)*.4+Math.max(0,50-(n.gov?.approval??50))*.4+(n.money<0?12:0);
  const lost=Object.values(r?.opposingLosses||{}).reduce((a,v)=>a+v,0);
  const goals=r?.aim&&r.aim.kind!=='peace'&&!achieved(G,r,false)?-8:0;
  return Math.max(0,Math.min(100,(S.t-w[2])/20+strain+Math.min(25,lost*2)+share(ai)*100-share(other)*30+goals));
}
