import {localOrders} from './localOrders.js';
import {sectors} from './strongpoints.js';
import { moraleOf } from './empire.js';
import { badge, orderStrength } from './forces.js';
// The bottom unit panel, in the manner of Call of War: when one of your armies is selected, a wide strip docked at the
// bottom of the screen shows its portrait, hitpoints, a card per unit type, its firepower and what it is doing, with
// the main orders at hand. The left dossier (#side) keeps the full detail; this is the quick view.
import { UNITS, UNIT_ORDER } from './data.js';
import { maxHP, armyDomain, armySpeed, pathDays, canMerge, nm, pn } from './sim.js';
import { unitArt } from './art.js';
import { embSVG } from './emblems.js';
import * as CMD from './command.js';
import { PLAYER_COLOR } from './map.js';
import { isAir } from './airwar.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hpCol = f => f > 0.6 ? 'var(--green)' : f > 0.3 ? 'var(--amber)' : 'var(--red)';
const VS = [['Infantry', 'INF'], ['Armor', 'ARM'], ['Air', 'AIR'], ['Ships', 'SEA']];
const IC = {
  attack:'<path d="M4 4l16 16M20 4 4 20M4 15l5 5m6 0 5-5"/>',
  hold:'<path d="M4 5l8-3 8 3v7q0 5-8 10-8-5-8-10Z"/>',
  fly:'<path d="M12 2v20m-9-7 9-7 9 7M8 22l4-3 4 3"/>',
  flank:'<path d="M3 20v-8l6-6M21 20v-8l-6-6M4 6h5v5M20 6h-5v5"/>',
  move: '<path d="M4 12h12M12 6l6 6-6 6"/>', split: '<path d="M6 4v6l6 4 6-4V4M12 14v6"/>', merge: '<path d="M6 20v-6l6-4 6 4v6M12 10V4"/>',
  prev: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;

export class UnitBar {
  constructor(ui) {
    this.ui = ui; this.html = '';
    const el = this.el = document.createElement('div'); el.id = 'unitbar'; el.className = 'hidden'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Selected army');
    document.body.append(el);
    el.addEventListener('click', e => this.onClick(e));
  }
  get G() { return this.ui.G; }
  // the army it should show: one of ours, selected on its own
  army() { const v = this.ui.view; const a = v?.type === 'army' ? v.a : null; return a && a.o === this.G.S.player && this.G.S.armies.includes(a) ? a : null; }
  mine() { const P = this.G.S.player; return this.G.S.armies.filter(a => a.o === P).sort((x, y) => x.id - y.id); }
  hide() { this.el.classList.add('hidden'); document.body.classList.remove('ubar'); }
  update() {
    const a = this.army(); if (!a) { this.hide(); return; }
    const h = this.render(a); if (h !== this.html) { this.el.innerHTML = h; this.html = h; }
    this.el.classList.remove('hidden'); document.body.classList.add('ubar');
  }
  cycle(d) { const l = this.mine(); if (!l.length) return; const a = this.army(); const i = l.indexOf(a); const b = l[((i < 0 ? 0 : i + d) % l.length + l.length) % l.length]; this.ui.setMove(false); this.ui.openArmy(b); }
  onClick(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const k = b.dataset.ub; if (k === 'prev' || k === 'next') { this.cycle(k === 'prev' ? -1 : 1); return; }
    if(k==='flank')return this.flank();
    if (b.dataset.act) this.ui.onSide(e); // move, split in half, merge, close: the same orders as the dossier's
  }
  // firepower against each kind of target and toughness, as the dossier's Firepower section works them out
  flank(){
    const a=this.army(),ui=this.ui,G=this.G;
    if(!a)return;
    const p=a.loc,list=ui.map.siteList(p);
    const wings=G.S.armies.filter(b=>b!==a&&b.loc===p&&b.o===a.o&&!b.path.length&&armyDomain(b)==='land');
    if(a.path.length||!wings.length){
      ui.toast('Flanking needs two ground formations in this province with no outbound orders.',true);return;
    }
    const goals=list.map((s,i)=>sectors.includes(s.kind)?'<option value="'+i+'">'+esc(s.name)+'</option>':'').join('');
    ui.modal(`<h2 class="ttl">Flank · ${esc(pn(G,p))}</h2>
      <p>Lead formation #${a.id} · Choose a second formation and a local objective.</p>
      <label>Wing <select id="wallWing">${wings.map(b=>'<option value="'+b.id+'">#'+b.id+' · '+badge(b.u)+'</option>').join('')}</select></label>
      <label>Objective <select id="wallGoal">${goals}</select></label>
      <p id="wallPlan" aria-live="polite"></p><p>Arrive within four hours. The lead waits up to six hours.</p>
      <div class="actions"><button data-m="send">Order flank</button><button data-m="no">Cancel</button></div>`,key=>{
      if(key==='send'){
        const error=plan(false);
        if(error){out.textContent=error;return;}
        ui.toast('Flank ordered');ui.map.invalidate();
      }
      ui.closeModal();
    });
    const wing=document.querySelector('#wallWing'),goal=document.querySelector('#wallGoal'),out=document.querySelector('#wallPlan');
    function plan(preview){
      const i=+goal.value,now=ui.map.siteList(p);
      if(!now[i]||now[i].kind!==list[i].kind)return 'Objective changed. Reopen orders.';
      return localOrders(G,p,now,[a,wings.find(b=>b.id===+wing.value)],'flank',i,preview);
    }
    wing.onchange=goal.onchange=()=>{out.textContent=plan(true);};
    for(const option of goal.options){
      goal.value=option.value;
      if(plan(true)?.startsWith('#'))break;
    }
    goal.onchange();
  }
  profile(a) {
    const n = this.G.S.nations[a.o]; const tot = [0, 0, 0, 0]; let tough = 0;
    for (const u of a.u) { const st = this.ui.unitStats(u.t, n); const f = 0.5 + 0.5 * u.hp / maxHP(n, u.t); for (let i = 0; i < 4; i++) tot[i] += st.atk[i] * f; tough += u.hp / UNITS[u.t].def; }
    return { tot, tough };
  }
  activity(a) {
    const G = this.G; const ui = this.ui;
    const f=G.S.fronts?.[a.loc];
    if(armyDomain(a)==='land' && a.loc<G.W.P) {
      const sites=ui.map.siteList(a.loc), site=sites[a.site??0];
      if(a.march) return {cls:'move',k:orderStrength([a])+' marching',d:Math.floor(a.march.progress*100)+'% · '+sites[a.march.to]?.name};
      if(site?.contested) return {cls:'fight',k:'Fighting',d:site.name};
      if(site?.by===a.o) return {cls:'fight',k:'Capturing',d:Math.floor(site.progress*100)+'% · '+site.name};
      if(a.priority?.recover) return {cls:'hold',k:'Recovering',d:'Automatic orders at 90% health'};
      if(f?.controller===a.o && f.owner!==a.o) return {cls:'hold',k:'Consolidating',d:Math.floor(G.S.prov.occ[a.loc]*100)+'% · '+pn(G,a.loc)};
      if(!a.path.length && (f || a.priority)) return {cls:'hold',k:'Defending',d:site?.name||pn(G,a.loc)};
    } else if(G.btl?.has(a.loc)) return {cls:'fight',k:'In battle',d:pn(G,a.loc)};
    if (a.path.length) { const dest = a.path[a.path.length - 1]; const hrs = pathDays(G, a, a.path) * 24; return { cls: 'move', k: `Moving to ${pn(G, dest)}`, d: `${orderStrength([a])} · ${ui.realDur(hrs)}`, dest }; }
    if (a.mis && isAir(a)) return { cls: 'move', k: 'On mission', d: `Over ${pn(G, a.mis.p)}` };
    return { cls: 'hold', k: 'Holding', d: `In ${pn(G, a.loc)}` };
  }
  render(a) {
    const G = this.G; const ui = this.ui; const n = G.S.nations[a.o];
    const types = [...new Set(a.u.map(u => u.t))].sort((x, y) => UNIT_ORDER.indexOf(x) - UNIT_ORDER.indexOf(y));
    const count = t => a.u.filter(u => u.t === t).length;
    const main = [...types].sort((x, y) => count(y) - count(x) || UNIT_ORDER.indexOf(y) - UNIT_ORDER.indexOf(x))[0];
    const col = ui.map.colors?.[a.o] || PLAYER_COLOR;
    const hp = a.u.reduce((s, u) => s + u.hp, 0), mx = a.u.reduce((s, u) => s + maxHP(n, u.t), 0); const f = mx ? hp / mx : 0;
    const g = CMD.genOf(G, a); const dom = armyDomain(a);
    const list = this.mine(); const idx = list.indexOf(a);
    const { tot, tough } = this.profile(a); const fmx = Math.max(10, ...tot);
    const act = this.activity(a);
    let h = `<div class="ub-por" style="--own:${col}"><div class="ub-art">${unitArt(main, 'card')}</div><span class="ub-emb">${embSVG(main)}</span><span class="ub-n" title="${orderStrength([a])}">${badge(a.u)}</span>`;
    h += `<div class="ub-nav"><button data-ub="prev" title="Previous army" aria-label="Previous army" ${list.length > 1 ? '' : 'disabled'}>${svg('prev')}</button><span>${idx + 1} / ${list.length}</span><button data-ub="next" title="Next army" aria-label="Next army" ${list.length > 1 ? '' : 'disabled'}>${svg('next')}</button></div></div>`;
    h += `<div class="ub-main"><div class="ub-head"><div class="ub-ttl"><h2>${esc(ui.sizeLabel(a.u))} · ${esc(CMD.genTitle(g))}</h2><small><i style="background:${col}"></i>${esc(nm(G, a.o))} · ${dom === 'air' ? 'Air wing' : dom === 'naval' ? 'Fleet' : 'Army'} in ${esc(pn(G, a.loc))}</small></div>`;
    const onLand=dom==='land'&&a.loc<G.W.P;
    if(onLand&&ui.map.wall&&!ui.view.expanded){
      return `<div class="wallOrders">
        <button data-act="army-details">${embSVG(main)} #${a.id} · ${esc(UNITS[main].name)} ▴</button>
        <button data-act="move">${svg('move')} Move</button>
        <button data-ub="flank">${svg('flank')} Flank</button>
        <button data-act="stop">${svg('hold')} Hold</button>
        <button data-act="close" aria-label="Close">${svg('close')}</button>
      </div>`;
    }
    if(onLand){
      h+='<div class="ub-tools">';
      if(ui.fieldDraft?.S===G.S&&ui.fieldDraft.ids.includes(a.id))h+='<button data-act="resume-field">Resume plan</button>';
      if(a.priority)h+='<button data-act="resume-auto">Auto</button>';
      if(!a.path.length)h+='<button data-act="localcity" data-p="'+a.loc+'">Province</button>';
      h+='<button data-act="army-details">'+(ui.view.expanded?'Less':'Army details')+'</button></div>';
    }
    h += `<button data-act="close" class="ub-x"  title="Close" aria-label="Close">${svg('close')}</button></div>`;
    h += `<div class="ub-hp"><span class="ub-k">${onLand?'Morale '+Math.round(moraleOf(G,a.loc))+'% · HP':'Hitpoints'}</span><div class="ub-bar"><i style="width:${(f * 100).toFixed(1)}%;background:${hpCol(f)}"></i><b>${Math.round(hp).toLocaleString()} / ${Math.round(mx).toLocaleString()}</b></div><span class="ub-pct">${Math.round(f * 100)}%</span></div>`;
    h += `<div class="ub-cards">`;
    for (const t of types) {
      const us = a.u.filter(u => u.t === t); const tf = us.reduce((s, u) => s + u.hp, 0) / us.reduce((s, u) => s + maxHP(n, u.t), 0);
      let pips; if (us.length <= 8) pips = us.map(u => { const q = u.hp / maxHP(n, u.t); return `<i style="background:${hpCol(q)};opacity:${(0.45 + 0.55 * q).toFixed(2)}"></i>`; }).join('');
      else { const on = Math.round(tf * 8); pips = Array.from({ length: 8 }, (_, i) => `<i style="background:${i < on ? hpCol(tf) : '#3a372a'}"></i>`).join(''); }
      h += `<div class="ub-card" title="${orderStrength([{u:us}])} · ${esc(`${us.length} × ${UNITS[t].name}: ${Math.round(tf * 100)}% strength`)}"><div class="ub-ca">${unitArt(t, 'card')}</div><span class="ub-ce">${embSVG(t)}</span><span class="ub-cn">${badge(us)}</span><div class="ub-pips">${pips}</div><small>${esc(UNITS[t].name)}</small></div>`;
    }
    h += `</div></div>`;
    const bar = (lbl, v, m, cls, txt) => `<div class="ub-st" title="${esc(lbl)}: ${v.toFixed(1)}"><span>${esc(lbl)}</span><div class="ub-sb ${cls}"><i style="width:${Math.max(2, Math.min(100, v / m * 100)).toFixed(0)}%"></i></div><b>${txt ?? Math.round(v)}</b></div>`;
    h += `<div class="ub-stat"><div class="ub-k">Status</div>${VS.map(([l], i) => bar('vs ' + l, tot[i], fmx, 'c' + i)).join('')}${bar('Toughness', tough, Math.max(tough, 600), 'ct')}`;
    const spd = Math.round(armySpeed(G, a)); const sup = a.sup ?? 1; const sp = Math.round(sup * 100);
    h += `<div class="ub-row"><span>Speed <b>${spd.toLocaleString()} km/day</b></span>${dom === 'land' ? `<span>Supply <b style="color:${sup >= 0.5 ? 'var(--green)' : sup >= 0.25 ? 'var(--amber)' : 'var(--red)'}">${sp}%</b></span>` : ''}</div></div>`;
    const air = isAir(a);
    h += `<div class="ub-act"><div class="ub-k">Activity</div><div class="ub-do ${act.cls}"><b>${esc(act.k)}</b><small>${esc(act.d)}</small></div><div class="ub-btns">`;
    h += `<button data-act="move" class="ub-go" title="${air ? 'Rebase' : 'Move'}">${svg('move')}<span>${air ? 'Rebase' : 'Move'}</span></button>`;
    if(onLand)h+='<button data-act="attack">'+svg('attack')+'<span>Attack</span></button><button data-act="stop">'+svg('hold')+'<span>Hold</span></button>';
    if(dom==='land')h+='<button data-act="fly" title="Airlift troops">'+svg('fly')+'<span>Airlift</span></button>';
    if(!onLand){
    h += `<button data-act="half" title="Split in half" ${a.u.length > 1 ? '' : 'disabled'}>${svg('split')}<span>Split</span></button>`;
    h += `<button data-act="merge" title="Merge with armies here" ${G.S.armies.some(b => canMerge(a, b, G)) ? '' : 'disabled'}>${svg('merge')}<span>Merge</span></button>`;
    }
    return h + `</div></div>`;
  }
}
