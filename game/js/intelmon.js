// [Claude] Release 1 · The Situation Room intelligence monitors. Styled after the
// two screens painted beside the wall map (a teal trend chart over a network
// map), filled from live campaign data. Enemy figures come from intelEstimate,
// so they carry the same fog, sources and errors as the rest of the game.
import { nm, atWar, allied, op } from './sim.js';
import { intelEstimate, seen, updateIntel } from './spy.js';
import { nationStats, series } from './stats.js';
import * as INC from './incidents.js';
import { fmtDate } from './state.js';
import { NEON, side } from './wallmap.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : Math.round(n).toLocaleString('en-US');

// Nations worth watching: enemies first, then the least friendly strong powers nearby.
export function watchList(G, n = 7) {
  const { S, W } = G, P = S.player, st = nationStats(G), cap = S.nations[P].cap;
  const score = j => (atWar(G, P, j) ? 1e6 : 0) + Math.max(0, -op(G, P, j)) * 40 + st.mil[j] / 50 - W.dist(cap, S.nations[j].cap) / 400;
  return S.nations.map((x, j) => j).filter(j => j !== P && S.nations[j].alive && !allied(G, P, j) && S.nations[j].cap != null)
    .sort((a, b) => score(b) - score(a)).slice(0, n);
}

export class IntelMonitor {
  constructor(res) { this.res = res; this.ui = res.ui; this.focus = null; }
  get G() { return this.ui.G; }
  open() {
    const el = this.el = document.createElement('section');
    el.className = 'intelmon';
    el.innerHTML = `<div class="im-screen" role="dialog" aria-label="Intelligence monitors">
      <nav><button data-im="back">‹ Situation room</button><strong>Intelligence · live</strong><time></time></nav>
      <div class="im-grid">
        <div class="im-mon im-trend"><h3>Military power · trend</h3><div data-im="chart"></div><div class="im-readouts" data-im="readouts"></div><h3 class="im-sub">Hostile contacts in sight</h3><div data-im="contacts"></div></div>
        <div class="im-mon im-net"><h3>Watch list</h3><div data-im="net"></div><div data-im="detail"></div></div>
        <div class="im-mon im-reports"><h3>Reports</h3><div data-im="reports"></div></div>
      </div></div>`;
    this.res.el.append(el);
    el.onclick = e => {
      const b = e.target.closest('[data-im],[data-watch]'); if (!b) return;
      if (b.dataset.watch != null) { this.focus = +b.dataset.watch; this.stamp = null; return this.render(); }
      switch (b.dataset.im) {
        case 'back': return this.res.closeIntel();
        case 'file': return this.ui.openTab('incidents');
        case 'locate': return this.locate(+b.dataset.o);
        case 'contact': { const q = this.G.W.provinces[+b.dataset.p]; this.res.closeIntel(); return this.res.openWallMap({ cx: q.x, cy: q.y, k: 2 }); }
        case 'diplo': return this.ui.openDiplo(+b.dataset.o);
      }
    };
    this.render();
  }
  close() { this.el?.remove(); this.el = null; }
  // Show a watched nation's largest known force on the wall map.
  locate(o) {
    const est = intelEstimate(this.G, o), loc = est.top?.[0]?.loc ?? this.G.S.nations[o].cap;
    const q = this.G.W.provinces[loc];
    this.res.closeIntel();
    this.res.openWallMap({ cx: q.x, cy: q.y, k: 1.6 });
  }
  render() {
    if (!this.el) return;
    const { G } = this, { S, W } = G, P = S.player;
    if (this.stamp === S.t) return; this.stamp = S.t;
    updateIntel(G);
    this.el.querySelector('time').textContent = fmtDate(S.t);
    const watch = watchList(G);
    if (this.focus == null || !watch.includes(this.focus)) this.focus = watch[0] ?? null;
    // Trend: the player against the watched nation in focus.
    const st = nationStats(G);
    // Weekly history from the save, then an hourly trace kept in memory for this session.
    const trace = G._milTrace ||= [];
    if (trace.at(-1)?.[0] !== S.t) { trace.push([S.t, st.mil.slice()]); if (trace.length > 240) trace.splice(0, trace.length - 240); }
    const line = i => {
      const s = series(G, 'mil', i).filter(([t]) => t < trace[0][0]);
      for (const [t, v] of trace) s.push([t, v[i] || 0]);
      if (s.length < 2) s.unshift([s[0][0] - 24, s[0][1]]);
      return s;
    };
    const a = line(P), b = this.focus != null ? line(this.focus) : [];
    this.el.querySelector('[data-im=chart]').innerHTML = chart(a, b, nm(G, P), this.focus != null ? nm(G, this.focus) : '');
    const wars = S.wars.filter(w => w.includes(P)).length;
    const hostile = S.armies.filter(x => x.u.length && x.o !== P && atWar(G, P, x.o) && seen(G, P, x));
    const I = G.intel || {};
    const sats = G.hasT(P, 'sat1');
    const open = INC.incidents(G).filter(x => x.vic === P && !x.closed && !x.acted && x.truth !== 'staged');
    this.el.querySelector('[data-im=readouts]').innerHTML = [
      ['Active wars', wars, wars ? 'war' : ''], ['Hostile contacts', hostile.length, hostile.length ? 'war' : ''],
      ['Contested provinces', Object.keys(S.fronts).filter(p => S.prov.o[p] === P).length, ''],
      ['Open reports', open.length, open.length ? 'other' : ''],
      ['Satellites', sats ? 'Online' : 'None', sats ? 'own' : ''],
      ['Tracked reports', Object.keys(I.at || {}).length, '']
    ].map(([k, v, c]) => `<div class="${c}"><small>${k}</small><b>${v}</b></div>`).join('');
    const cap = S.nations[P].cap;
    const near = hostile.slice().sort((x, y) => W.dist(cap, x.loc) - W.dist(cap, y.loc)).slice(0, 5);
    this.el.querySelector('[data-im=contacts]').innerHTML = near.length ? near.map(x => `<button class="im-contact" data-im="contact" data-p="${x.loc}"><b>${esc(W.codes[x.o])}</b><span>${esc(W.provinces[x.loc].n)}</span><small>${x.u.length} units${x.path?.length ? ' · moving' : ''}</small></button>`).join('') : '<p class="im-muted">No enemy forces in sight.</p>';
    // Network: the player in the middle, watched nations around it.
    const R = 92, cx = 150, cy = 112, nodes = watch.map((o, i) => {
      const t = -Math.PI / 2 + i / watch.length * Math.PI * 2;
      return { o, x: cx + Math.cos(t) * R * 1.35, y: cy + Math.sin(t) * R, est: intelEstimate(G, o) };
    });
    let svg = `<svg viewBox="0 0 300 224" role="img" aria-label="Watch list network">`;
    for (const n of nodes) {
      const s = side(G, n.o), w = s === 'war' ? 2.4 : 1 + Math.max(0, -op(G, P, n.o)) / 40;
      svg += `<line x1="${cx}" y1="${cy}" x2="${n.x}" y2="${n.y}" stroke="${NEON[s]}" stroke-width="${w.toFixed(1)}" opacity=".7" ${s === 'war' ? '' : 'stroke-dasharray="3 3"'}/>`;
    }
    svg += `<circle cx="${cx}" cy="${cy}" r="9" fill="#0f4a33" stroke="${NEON.own}" stroke-width="2"/><text x="${cx}" y="${cy + 22}" fill="${NEON.own}">${esc(W.codes[P])}</text>`;
    for (const n of nodes) {
      const s = side(G, n.o), on = n.o === this.focus;
      svg += `<g data-watch="${n.o}" class="${on ? 'on' : ''}" tabindex="0"><circle cx="${n.x}" cy="${n.y}" r="${on ? 9 : 7}" fill="#021a18" stroke="${NEON[s]}" stroke-width="${on ? 2.6 : 1.6}"/>
        <text x="${n.x}" y="${n.y + (n.y < cy ? -12 : 20)}" fill="${NEON[s]}">${esc(W.codes[n.o])}</text></g>`;
    }
    svg += '</svg>';
    this.el.querySelector('[data-im=net]').innerHTML = svg;
    const f = nodes.find(n => n.o === this.focus);
    let d = '';
    if (f) {
      const e = f.est, s = side(G, f.o);
      d = `<div class="im-focus"><b class="${s}">${esc(nm(G, f.o))}</b> <small>${s === 'war' ? 'At war' : s === 'other' ? 'Opinion ' + Math.round(op(G, P, f.o)) : 'Allied'}</small>`;
      d += e.known ? `<p>${fmt(e.troops)} troops${e.air ? ' · ' + fmt(e.air) + ' aircraft' : ''}${e.ships ? ' · ' + fmt(e.ships) + ' ships' : ''} <small>±${Math.round(e.err * 100)}% · by ${e.by}${e.age ? ' · ' + Math.round(e.age / 24) + ' days old' : ''}</small></p>
        <p class="im-muted">Largest groups: ${e.top.map(g => esc(W.provinces[g.loc].n)).join(', ')}</p>` : '<p class="im-muted">No current picture of their forces. Spies or satellites would give one.</p>';
      d += `<div class="im-btns"><button data-im="locate" data-o="${f.o}">Show on wall map</button><button data-im="diplo" data-o="${f.o}">Diplomacy</button></div></div>`;
    }
    this.el.querySelector('[data-im=detail]').innerHTML = d;
    const day = t => Math.max(0, Math.round((S.t - t) / 24));
    let r = open.slice(-5).reverse().map(x => `<div class="im-rep"><b>${esc(INC.KINDS[x.kind].name)}</b><span>${esc(INC.claimOf(G, x))}</span><small class="${x.conf >= 0.75 ? 'own' : x.conf >= 0.5 ? 'other' : 'war'}">${esc(INC.confWord(x.conf))} confidence · ${esc(x.src)} · ${day(x.t)}d</small></div>`).join('');
    if (!r) r = '<p class="im-muted">No open reports. New ones arrive with a confidence level and can be wrong.</p>';
    this.el.querySelector('[data-im=reports]').innerHTML = r + `<div class="im-btns"><button data-im="file">Open the incidents file</button></div>`;
  }
}

// A two-line trend in the painted monitor's style.
function chart(a, b, la, lb) {
  const W = 300, H = 120, all = [...a, ...b], t0 = Math.min(...all.map(p => p[0])), t1 = Math.max(...all.map(p => p[0]), t0 + 1);
  const top = Math.max(1, ...all.map(p => p[1])) * 1.1;
  const pts = s => s.map(([t, v]) => `${(6 + (t - t0) / (t1 - t0) * (W - 12)).toFixed(1)},${(H - 6 - v / top * (H - 16)).toFixed(1)}`).join(' ');
  let g = '';
  for (let i = 1; i < 4; i++) g += `<line x1="0" x2="${W}" y1="${i * H / 4}" y2="${i * H / 4}" stroke="#0f4a44"/>`;
  for (let i = 1; i < 6; i++) g += `<line y1="0" y2="${H}" x1="${i * W / 6}" x2="${i * W / 6}" stroke="#0f4a44"/>`;
  const single = s => s.length < 2;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Military power trend">${g}
    ${b.length ? `<polyline points="${pts(b)}" fill="none" stroke="${NEON.war}" stroke-width="1.6" ${single(b) ? '' : ''}/>` : ''}
    <polyline points="${pts(a)}" fill="none" stroke="${NEON.line}" stroke-width="2" style="filter:drop-shadow(0 0 3px ${NEON.line})"/></svg>
    <div class="im-legend"><span style="color:${NEON.line}">━ ${esc(la)} ${fmt(a.at(-1)[1])}</span>${lb ? `<span style="color:${NEON.war}">━ ${esc(lb)} ${fmt(b.at(-1)[1])}</span>` : ''}</div>`;
}
