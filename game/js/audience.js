// Staff reports observe the active campaign. Decisions stay with the player
// through the existing cabinet, legal, military and diplomacy controls.
import {enemiesOf,fmtB,fmtDate,nm,pn,armyDomain} from './sim.js';
import {orderStrength} from './forces.js';
import {BLOCS} from './government.js';
import {LAWS,socOf} from './society.js';
import {integrity} from './integrity.js';

const pct=n=>Math.round(n)+'%';
const count=(n,one,many=one+'s')=>n+' '+(n===1?one:many);
function civil(G) {
  const S=G.S, i=S.player, n=S.nations[i], g=n.gov;
  const briefs=[];
  if(g) {
    const weakest=Object.keys(g.blocs).sort((a,b)=>g.blocs[a]-g.blocs[b])[0];
    const approval=Math.round(g.approval);
    briefs.push({
      question:'How much support do we have?',tab:'gov',action:'Meet the cabinet',priority:approval<40?5:2,
      title:approval<40?'A fragile mandate':'Public confidence',
      report:`Public approval stands at ${approval}%. Our weakest rating is with the ${BLOCS[weakest].name.toLowerCase()} bloc, at ${pct(g.blocs[weakest])}. `+
        (g.blocs[weakest]<45?'I’d hear their concerns before we ask the cabinet to back a major reform.':'Let’s check how much influence they hold before we spend political capital.'),
      stats:[['Approval',pct(approval)],['Stability',pct(n.stab)],['Legitimacy',pct(g.legit)]]
    });
  }
  const flow=S.flow?.[i]?.money;
  const balance=flow==null?'Awaiting report':(flow<0?'−':'+')+'$'+fmtB(Math.abs(flow));
  const starving=n.oil<=0 || n.steel<=0;
  briefs.push({
    question:'What can we afford?',tab:'econ',action:'Review the economy',priority:n.money<0 || starving?6:1,
    title:starving?'A shortage at home':'The treasury',
    report:`The treasury stands at $${fmtB(n.money)}. `+
      (starving?`We’ve exhausted our ${n.oil<=0?'oil':'steel'} reserves. I’d check imports before we place another order.`:
        flow<0?`We’re running a daily deficit of $${fmtB(-flow)}. I’d review spending before funding new projects.`:
        'Before we expand industry, let’s compare our energy supply with what households and factories need.'),
    stats:[['Daily balance',balance],['Oil',Math.round(n.oil)],['Steel',Math.round(n.steel)]]
  });
  const pending=socOf(G,i)?.pending||[];
  const bill=[...pending].sort((a,b)=>a.t-b.t)[0];
  const oversight=integrity(G);
  const ready=oversight?.actors.filter(a=>a.status==='documented').length||0;
  const days=bill?Math.max(0,Math.ceil((bill.t-S.t)/24)):0;
  briefs.push({
    question:'What needs my signature?',tab:'laws',action:'Open the law book',priority:ready?4:bill?3:0,
    title:ready?'Civil review':bill?'The next vote':'The legislative agenda',
    report:ready?`Our fictional oversight inquiry has documented ${count(ready,'case')}. We can review the evidence and the legal requirements for a civil remedy.`:
      bill?`Parliament is due to consider a change to ${LAWS[bill.k].name.toLowerCase()} ${days?'in about '+count(days,'day'):'at its next sitting'}. The proposal is “${LAWS[bill.k].opts[bill.v].name}”. I’d review the likely support before the vote.`:
      'No society bills are waiting for a vote. If you want to change course on healthcare or education, I can show you the current law and our options.',
    stats:[['Pending bills',pending.length],['Stability',pct(n.stab)]]
  });
  return briefs;
}

export function military(G) {
  const S=G.S, i=S.player, n=S.nations[i];
  const all=S.armies.filter(a=>a.o===i && a.u.length);
  const land=all.filter(a=>armyDomain(a)==='land');
  const short=land.filter(a=>a.sup<.5).sort((a,b)=>a.sup-b.sup);
  const enemies=enemiesOf(G,i);
  const front=Object.keys(S.fronts||{}).filter(p=>S.prov.o[p]===i)
    .sort((a,b)=>S.prov.occ[b]-S.prov.occ[a])[0];
  const briefs=[];
  if(front!=null) {
    const p=+front, f=S.fronts[p], lost=f.sites.filter(s=>s.owner!==i);
    const target=f.sites.find(s=>s.contested || s.by!=null) || lost[0];
    briefs.push({
      title:pn(G,p)+' under attack',tab:'military',priority:10,action:'Review deployments',question:'Where is the front?',
      report:`We still govern ${pn(G,p)}, but the province is under attack. `+
        (target?`I’d send reinforcements to ${target.name} before the enemy consolidates.`:'I’d move a reserve into the province before we lose a strategic site.'),
      stats:[['Occupation',pct(S.prov.occ[p]*100)],['Sites lost',lost.length],['Local armies',land.filter(a=>a.loc===p).length]]
    });
  }
  briefs.push({
    question:'Are our armies ready?',tab:'military',action:'Inspect formations',priority:short.length?8:2,
    title:short.length?'Cut supply lines':'Force readiness',
    report:short.length?`At ${pn(G,short[0].loc)}, ${orderStrength([short[0]])} have just ${pct(short[0].sup*100)} supply. They can’t recover below 50%. I’d secure a supply route before advancing.`:
      land.length?`We have ${orderStrength(land)} in the field. Every land formation has at least half its supplies. Let’s check strength and marching orders before moving our reserves.`:
      'We have no land formations. We’ll need to recruit in a secure province before we can hold new ground.',
    stats:[['Land armies',land.length],['Low supply',short.length],['Moving',land.filter(a=>a.march||a.path.length).length]]
  });
  briefs.push({
    question:'How are our stockpiles?',tab:'econ',action:'Review resources',priority:n.ammo<=0 || n.oil<=0?9:0,
    title:'Military stores',
    report:(n.ammo<=0?'We’re out of munitions. Our forces are fighting at half firepower. ':n.oil<=0?'We’ve run out of oil. ':'Munitions production draws on both steel and money. ')+
      'I’d check our resource balance before authorizing a sustained offensive.',
    stats:[['Munitions',n.ammo==null?'Pending':Math.floor(n.ammo)],['Steel',Math.floor(n.steel)],['Oil',Math.floor(n.oil)]]
  });
  briefs.push({
    question:'Who are we fighting?',tab:'diplo',action:'Review diplomacy',priority:enemies.length?4:1,
    title:enemies.length?'Active wars':'Strategic relations',
    report:enemies.length?`We’re at war with ${enemies.slice(0,2).map(o=>nm(G,o)).join(' and ')}${enemies.length>2?' and '+count(enemies.length-2,'other country','other countries'):''}. I’d review our diplomatic options before we commit more troops.`:
      'We’re at peace. This is a good time to review relations with our neighbors and decide where we might need a nonaggression pact.',
    stats:[['Opponents',enemies.length],['Offers',S.offers?.length||0]]
  });
  return briefs;
}

let active=null;
export function dismissAdvisor() {
  if(!active) return;
  const {root,keyboard,timer,previous}=active;
  active=null;
  clearInterval(timer);
  window.removeEventListener('keydown',keyboard,true);
  root.remove();
  if(previous?.isConnected) previous.focus({preventScroll:true});
}

export function receiveAdvisor(ui,kind,open) {
  dismissAdvisor();
  const service=kind==='military';
  const name=service?'Military adviser':'Chief of staff';
  const img=service?'military':'civil';
  const root=document.createElement('div');
  root.id='audience';
  root.setAttribute('role','dialog');
  root.setAttribute('aria-modal','true');
  root.setAttribute('aria-labelledby','audience-name');
  root.innerHTML=`<img class="aud-portrait" alt="" src="assets/advisors/${img}.webp">
    <section class="aud-note">
      <div class="aud-head"><div><small id="audience-name">${name}</small><time></time></div>
        <button data-audience="close" aria-label="Dismiss adviser">×</button></div>
      <div aria-live="polite"><h2></h2><p class="aud-report"></p></div>
      <dl></dl>
      <button class="btn-blue" data-audience="open"></button>
      <button data-audience="next"></button>
      <button data-audience="done">That’s all for now</button>
    </section>`;
  const el=q=>root.querySelector(q);
  const current=ui.G.S;
  const previous=document.activeElement;
  let page=0, items=[], signature='';
  function render() {
    const item=items[page];
    const key=JSON.stringify(item);
    el('time').textContent=fmtDate(current.t);
    el('[data-audience=next]').textContent=items[(page+1)%items.length].question;
    if(key===signature) return;
    signature=key;
    el('h2').textContent=item.title;
    el('.aud-report').textContent='“'+item.report+'”';
    el('dl').replaceChildren(...item.stats.map(([label,value])=>{
      const cell=document.createElement('div');
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=label; dd.textContent=value;
      cell.append(dt,dd); return cell;
    }));
    el('[data-audience=open]').textContent=item.action+' →';
  }
  function update() {
    if(ui.G.S!==current || !root.isConnected) return dismissAdvisor();
    const title=items[page]?.question;
    items=(service?military:civil)(ui.G).sort((a,b)=>b.priority-a.priority);
    page=Math.max(0,items.findIndex(i=>i.question===title));
    render();
  }
  root.addEventListener('click',e=>{
    const action=e.target.closest('[data-audience]')?.dataset.audience;
    if(action==='next') { page=(page+1)%items.length; render(); }
    else if(action==='open') { const {tab}=items[page]; dismissAdvisor(); open(tab); }
    else if(action || e.target===root) dismissAdvisor();
  });
  function keyboard(e) {
    e.stopPropagation();
    if(e.key==='Escape') { e.preventDefault(); dismissAdvisor(); }
    if(e.key==='Tab') {
      e.preventDefault();
      const buttons=[...root.querySelectorAll('button')];
      const i=buttons.indexOf(document.activeElement);
      buttons[(i+buttons.length+(e.shiftKey?-1:1))%buttons.length].focus();
    }
  }
  document.body.append(root);
  window.addEventListener('keydown',keyboard,true);
  active={root,keyboard,previous,timer:setInterval(update,2000)};
  update();
  el('[data-audience=open]').focus({preventScroll:true});
}
