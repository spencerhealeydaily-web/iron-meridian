// Drafts last for the current campaign session, independently of drawer refreshes.
import { integrity, caucuses, policies, proposal, act, enact } from './integrity.js';
import { LAWS, socOf, propose, proposeProblem, odds } from './society.js';
import { fmtB } from './sim.js';

const drafts=new WeakMap();
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cash=v=>'$'+fmtB(v);
const button=(id,text,attrs='')=>`<button data-act="legislation" data-leg="${id}" ${attrs}>${esc(text)}</button>`;
function draftFor(ui) {
  if(!drafts.has(ui.G.S)) drafts.set(ui.G.S,{tab:'cases',title:'',body:'',policy:'disclosure'});
  return drafts.get(ui.G.S);
}

const topics=[
  ['speech.free',/free speech|freedom of speech/i],
  ['protest.free',/freedom of assembly|peaceful protest/i],
  ['surveil.limited',/privacy|limit surveillance/i],
  ['health.universal',/universal health|healthcare for all/i],
  ['tax.low',/cut taxes|tax cut|lower tax/i],
  ['tax.high',/raise taxes|increase taxes/i],
  ['school.free',/free university|free college/i],
  ['housing.rentcap',/rent (cap|control)/i],
  ['energy.green',/green energy|renewable energy/i],
  ['restore',/restore democracy|reinstate elections|checks and balances|term limits/i],
  ['executive',/executive|decree|autocra|dictator/i],
  ['ethics',/ethics|court|brib|conflict of interest|corrupt|penalt/i],
  ['audit',/audit|inspect|investigat|oversight/i],
  ['disclosure',/disclos|transparen|donor|funding|lobby|register/i],
];
const effectNames=Object.fromEntries(Object.entries(policies).map(([k,l])=>[k,l.name]));
for(const [k,l] of Object.entries(LAWS)) for(const [v,opt] of Object.entries(l.opts))
  effectNames[k+'.'+v]=l.name+' · '+opt.name;
const suggested=d=>topics.find(([k,re])=>(d.scenario || k.includes('.')) && effectNames[k] && re.test(d.title+' '+d.body))?.[0];
function suggestion(d) {
  const match=suggested(d);
  return match && match!==d.policy ? button('suggest','Suggested effect · '+effectNames[match]) : '';
}
function options(d) {
  const group=(name,keys)=>`<optgroup label="${esc(name)}">${keys.map(k=>`<option value="${esc(k)}" ${k===d.policy?'selected':''}>${esc(effectNames[k])}</option>`).join('')}</optgroup>`;
  return (d.scenario?group('Integrity and constitution',Object.keys(policies)):'')+
    Object.entries(LAWS).map(([k,l])=>group(l.name,Object.keys(l.opts).map(v=>k+'.'+v))).join('');
}
function societyReview(ui,d) {
  const G=ui.G,i=G.S.player,[k,v]=d.policy.split('.');
  const x=socOf(G,i), reg=G.S.nations[i].gov?.regime||'hybrid';
  const days=reg==='democracy'?21:reg==='hybrid'?7:0;
  const reason=proposeProblem(G,i,k,v)||(!d.title.trim()||!d.body.trim()?'Enter a title and bill text.':'');
  return `<strong>${esc(LAWS[k].name)}</strong><p>${esc(LAWS[k].opts[x.laws[k]]?.name)} → ${esc(LAWS[k].opts[v].name)}</p>
    <p>${days?'Parliament votes in about '+days+' game days · '+Math.round(100*odds(G,i,k,v))+'% estimated chance of a majority.':'Effective immediately by decree.'}
    ${LAWS[k].con && reg==='democracy'?'Courts may overturn restrictions on rights.':''}</p>
    ${reason?`<p class="leg-low">${esc(reason)}</p>`:''}
    ${button('enact',days?'Submit to parliament':'Issue decree','class="btn-blue" '+(reason?'disabled':''))}`;
}

function submitSociety(ui,d) {
  const G=ui.G,i=G.S.player,[k,v]=d.policy.split('.');
  const title=d.title.trim(),body=d.body.trim();
  if(!title || !body || title.length>80 || body.length>1200) return {ok:false,msg:'Enter a title and bill text.'};
  const state=integrity(G) || socOf(G,i);
  const result=propose(G,i,k,v);
  if(result.ok) {
    const due=socOf(G,i).pending.find(item=>item.k===k)?.t??null;
    (state.submissions??=[]).unshift({title,body,k,v,t:G.S.t,due,status:due==null?'decree':'submitted'});
  }
  return result;
}

function archive(ui,s) {
  const G=ui.G,x=socOf(G,G.S.player);
  if(!s.submissions?.length) return '';
  return '<h4>Society bills submitted</h4>'+s.submissions.map(l=>{
    const pending=x.pending.some(p=>p.k===l.k && p.v===l.v && p.t===l.due);
    const status=pending?'Submitted · vote in about '+Math.max(0,Math.ceil((l.due-G.S.t)/24))+' days':
      ({decree:'Issued by decree',passed:'Passed',rejected:'Rejected by parliament',struck:'Struck down by the courts'})[l.status]||'Review concluded';
    return `<article><strong>${esc(l.title)}</strong><p>${esc(effectNames[l.k+'.'+l.v])}<br>${status} · ${x.laws[l.k]===l.v?'Currently in force':'Not in force'}</p><div class="leg-text">${esc(l.body)}</div></article>`;
  }).join('');
}

function review(ui,d) {
  if(d.policy.includes('.')) return societyReview(ui,d);
  const p=proposal(ui.G,d.policy), law=policies[d.policy];
  const limits={executive:[65,65],restore:[50,40]}[d.policy];
  const scores=[['Votes',p.votes,p.needed],['Public',p.publicSupport,limits?.[0]],['Military',p.military,limits?.[1]]];
  const outreach=(key,label,score)=>{
    const wait=Math.ceil((integrity(ui.G).next[key]||0)-ui.G.S.t);
    const status=wait>0?wait+' h':score>=100?'Max':cash(.1);
    return button(key,label+' · '+status,wait>0 || score>=100?'disabled':'');
  };
  const reason=!d.title.trim() || !d.body.trim()?'Enter a title and bill text.':p.reason;
  return `<p>${esc(law.desc)}</p>
    <div class="leg-scores">${scores.map(([name,value,min])=>`<div>${name}<b class="${min && value<min?'leg-low':''}">${Math.floor(value)}${min?' / '+min:''}</b></div>`).join('')}</div>
    <p>${limits?'Constitutional amendment':'Ordinary law'} · 100 seats</p>
    <p>${caucuses(ui.G).map((name,i)=>esc(name)+' · '+p.byCaucus[i]+'/50').join('<br>')}</p>
    <div class="leg-controls">${outreach('rally','Public outreach',p.publicSupport)}${outreach('consult','Consult military',p.military)}</div>
    <p>Each adds up to 8 support once per game day.</p>
    ${reason?`<p class="leg-low">${esc(reason)}</p>`:''}
    ${button('enact','Submit for vote · '+cash(law.cost),'class="btn-blue" '+(reason?'disabled':''))}`;
}

function bills(ui,d) {
  return `<label>Bill title<input data-draft="title" maxlength="80" placeholder="Education Funding Act" value="${esc(d.title)}"></label>
    <label>Bill text<textarea rows="3" maxlength="1200" data-draft="body" placeholder="State who the law covers and what it requires.">${esc(d.body)}</textarea></label>
    <div class="leg-suggest">${suggestion(d)}</div>
    <label>Game effect<select data-draft="policy">${options(d)}</select></label>
    <p>Submitted wording enters the record. Only the selected effect changes the simulation.</p>
    <div class="leg-review">${review(ui,d)}</div>`;
}

function cases(ui,state) {
  const G=ui.G, names=caucuses(G);
  return `<p>Pressure scores show how strongly each fictional caucus resists oversight. It does not establish wrongdoing. Courts require an ethics law and at least 70 evidence.</p>
    ${state.actors.map(a=>{
      const name=G.W.countries[a.code]?.name||a.code;
      const code='data-code="'+esc(a.code)+'"';
      const stamp={open:'Unreviewed',investigating:'Inquiry open',documented:'Documented',cleared:'Cleared',resolved:'Resolved'}[a.status];
      let control='';
      if(a.status==='open') control=button('investigate','Investigate · '+cash(.1),code);
      if(a.status==='investigating') control=`<p>Report due in ${Math.max(0,Math.ceil(a.due-G.S.t))} game hours.</p>`;
      if(a.status==='documented') {
        const legal=state.laws.some(l=>l.policy==='ethics');
        control=legal?button('court','Seek civil judgment · '+cash(.05),code+(a.evidence<70?' disabled':'')):button('ethics','Draft ethics law');
      }
      return `<article><div class="leg-line"><strong>${esc(name)}</strong><small>${stamp}</small></div>
        <p>Fictional case · ${esc(a.conduct)}</p>
        ${names.map((n,i)=>`<div class="leg-gauge"><span>${esc(n)}</span><progress max="100" value="${+a.pressure[i]}"></progress><b>${Math.round(a.pressure[i])}</b></div>`).join('')}
        <div class="leg-line"><span>Evidence · ${Math.floor(a.evidence||0)}/100</span>${control}</div></article>`;
    }).join('')}`;
}

function records(ui,s) {
  return `${archive(ui,s)}<h4>Enacted bills</h4>${s.laws.map(l=>`<article><strong>${esc(l.title)}</strong><p>${esc(policies[l.policy]?.name)} · ${+l.votes}/100 votes · Day ${1+Math.floor(l.t/24)}</p><div class="leg-text">${esc(l.body)}</div></article>`).join('')||'<p>No bills enacted yet.</p>'}
    <h4>Proceedings</h4>${s.history.map(h=>`<p>${esc(h)}</p>`).join('')||'<p>No actions recorded.</p>'}`;
}

const wired=new WeakMap();
function bindDraft(ui) {
  const drawer=document.getElementById('drawer');
  if(!drawer || wired.get(drawer)?.ui===ui) return;
  const prev=wired.get(drawer);
  if(prev) drawer.removeEventListener('input',prev.handle);
  const handle=e=>{
    const field=e.target.dataset.draft;
    if(!['title','body','policy'].includes(field)) return;
    const root=e.target.closest('.legislation');
    if(!root) return;
    const d=draftFor(ui);
    d[field]=e.target.value;
    root.querySelector('.leg-suggest').innerHTML=suggestion(d);
    root.querySelector('.leg-review').innerHTML=review(ui,d);
  };
  drawer.addEventListener('input',handle);
  wired.set(drawer,{ui,handle});
}

export function legislationHTML(ui) {
  const state=integrity(ui.G), d=draftFor(ui);
  const head='<section class="legislation"><small>Fictional scenario</small><h3>Influence &amp; legislation</h3>';
  bindDraft(ui);
  d.scenario=!!state;
  if(!state){
    if(!d.policy.includes('.')) d.policy='health.universal';
    const ledger=socOf(ui.G,ui.P);
    return `<section class="legislation"><small>Office of legislation</small><h3>Parliamentary business</h3>
      <div class="leg-controls">${button('bills','Write a bill')}${button('records','Bill register')}</div>
      ${d.tab==='bills'?bills(ui,d):d.tab==='records'?archive(ui,ledger)||'<p>No bills submitted.</p>':''}
      <details class="leg-extra" ${ui.residence?.active?'':'open'}><summary>Optional scenario · Government influence</summary>
      <p>Investigate fictional cases and draft constitutional amendments. The cases are invented for this campaign.</p>
      ${button('start','Enable scenario','class="btn-blue"')}</details></section>`;
  }
  const tabs=[['cases','Investigate'],['bills','Write a bill'],['records','Record']];
  return head+`<nav>${tabs.map(([id,name])=>button(id,name,'aria-pressed="'+(id===d.tab)+'"')).join('')}</nav>
    ${d.tab==='cases'?cases(ui,state):d.tab==='bills'?bills(ui,d):records(ui,state)}</section>`;
}

export function legislationClick(ui,b) {
  const d=draftFor(ui), k=b.dataset.leg;
  let r;
  if(['cases','bills','records'].includes(k)) d.tab=k;
  else if(k==='ethics') { d.tab='bills'; d.policy='ethics'; }
  else if(k==='suggest') {
    d.policy=suggested(d)||d.policy;
  } else if(k==='enact') {
    r=d.policy.includes('.')?submitSociety(ui,d):enact(ui.G,d.policy,d.title,d.body);
    if(r.ok) { d.title=''; d.body=''; d.tab='records'; }
  } else {
    r=act(ui.G,k,b.dataset.code);
    if(k==='start' && r.ok) {
      d.tab='cases';
      if(!d.title && !d.body) d.policy='disclosure';
      const ledger=socOf(ui.G,ui.P);
      if(ledger?.submissions) {
        integrity(ui.G).submissions=ledger.submissions;
        delete ledger.submissions;
      }
    }
  }
  if(r) ui.toast(r.msg,!r.ok);
  ui._dh=null;
  ui.renderTop();
  ui.renderDrawer();
}
