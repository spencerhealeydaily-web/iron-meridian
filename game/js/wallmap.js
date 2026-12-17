// [Claude] Release 1 · The Situation Room wall map. Zooming into the painted wall
// opens a live radar display of the campaign: neon coastlines and borders, a sweep
// centred on the capital, every force the player can see, and the same orders as
// the world map (select, move, attack, hold). It reads the campaign directly and
// issues orders through ui.command, so it keeps no state of its own besides the
// camera and the current selection. Opponents' routes are never drawn.
import { atWar, allied, armyDomain, displayProg, nm } from './sim.js';
import { marchPlan } from './march.js';
import { seen } from './spy.js';
import { badge, orderStrength } from './forces.js';
import { UNITS } from './data.js';
import { fmtDate } from './state.js';
import { sfx } from './sound.js';
import { MISSIONS, setMission, canPatrol, expendables, droneTargets, launchDrones, airRange, isAir, kmScale } from './airwar.js';

const TAU = Math.PI * 2;
const clamp = (x, l, r) => Math.max(l, Math.min(r, x));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const NEON = { own: '#5cffb0', ally: '#56c8ff', war: '#ff5a4e', other: '#ffc65a', line: '#3fe6d6', dim: '#0d3a38' };

// Which side a nation is on, from the player's point of view.
export function side(G, o) {
  const P = G.S.player;
  return o === P ? 'own' : allied(G, P, o) ? 'ally' : atWar(G, P, o) ? 'war' : 'other';
}
const isAirUnit = t => UNITS[t]?.cls === 'air';

// Where a force is drawn: its province, or partway along the leg it is marching.
export function forcePoint(G, a, frac = 0) {
  const W = G.W, here = W.provinces[a.loc];
  if (!a.path?.length) return [here.x, here.y];
  const e = W.edges[a.loc]?.find(e => e.to === a.path[0]);
  if (!e) return [here.x, here.y];
  const t = clamp(displayProg(G, a, frac) / e.km, 0, 1), next = W.provinces[a.path[0]];
  let dx = next.x - here.x; if (Math.abs(dx) > W.w / 2) dx -= Math.sign(dx) * W.w; // across the date line
  return [here.x + dx * t, here.y + (next.y - here.y) * t];
}

export class WallMap {
  constructor(res) {
    this.res = res; this.ui = res.ui;
    this.sel = new Set(); this.mode = null; this.hover = -1; this.plan = null;
    this.rects = []; this.base = null; this.baseKey = '';
  }
  get G() { return this.ui.G; }

  open(view) {
    const { G } = this, { W, S } = G;
    const el = this.el = document.createElement('section');
    el.className = 'wallmap';
    el.setAttribute('aria-label', 'Situation room wall map');
    el.innerHTML = `<canvas aria-label="Strategic display. Select your forces, then choose a destination."></canvas>
      <header><button data-wall="back">‹ Situation room</button>
        <div><small>Strategic display · ${esc(nm(G, S.player))}</small><b data-wall="clock"></b></div>
        <span data-wall="count"></span><button data-wall="full">Full map ↗</button></header>
      <aside data-wall="panel"></aside>
      <nav><button data-wall="in" aria-label="Zoom in">+</button><button data-wall="out" aria-label="Zoom out">−</button><button data-wall="home" aria-label="Centre on the capital">◎</button></nav>
      <footer data-wall="hint"></footer>`;
    this.res.el.append(el);
    this.cv = el.querySelector('canvas'); this.ctx = this.cv.getContext('2d');
    const cap = W.provinces[S.nations[S.player].cap] || W.provinces[0];
    this.resize();
    if (view) Object.assign(this, view);
    else { this.k = this.vw / (W.w * 0.42); this.cx = cap.x; this.cy = cap.y; }
    this.clampCam();
    this.bind();
    this.onResize = () => { this.resize(); this.baseKey = ''; };
    addEventListener('resize', this.onResize);
    this.t0 = performance.now();
    const loop = now => { if (!this.el?.isConnected) return; this.raf = requestAnimationFrame(loop); if (now - (this.last || 0) > 32) { this.last = now; this.draw(now); } };
    this.raf = requestAnimationFrame(loop);
    this.panel();
  }
  close() {
    cancelAnimationFrame(this.raf); removeEventListener('resize', this.onResize);
    this.el?.remove(); this.el = null; this.base = null;
  }
  view() { return { cx: this.cx, cy: this.cy, k: this.k }; }
  // Escape first drops a pending order, then the selection; false when there was neither.
  cancelOrder() {
    if (this.mode) { this.mode = null; this.plan = null; this.panel(); return true; }
    if (this.sel.size) { this.sel.clear(); this.plan = null; this.panel(); return true; }
    return false;
  }

  resize() {
    const d = this.dpr = Math.min(2, devicePixelRatio || 1);
    this.vw = this.el.clientWidth; this.vh = this.el.clientHeight;
    this.cv.width = this.vw * d; this.cv.height = this.vh * d;
  }
  clampCam() {
    const W = this.G.W;
    this.k = clamp(this.k, Math.min(this.vw / W.w, this.vh / W.h) * 0.95, 9);
    const hw = this.vw / 2 / this.k, hh = this.vh / 2 / this.k;
    this.cx = W.w < hw * 2 ? W.w / 2 : clamp(this.cx, hw, W.w - hw);
    this.cy = W.h < hh * 2 ? W.h / 2 : clamp(this.cy, hh, W.h - hh);
  }
  toScreen(x, y) { return [this.vw / 2 + (x - this.cx) * this.k, this.vh / 2 + (y - this.cy) * this.k]; }
  toWorld(sx, sy) { return [this.cx + (sx - this.vw / 2) / this.k, this.cy + (sy - this.vh / 2) / this.k]; }
  zoom(f, sx = this.vw / 2, sy = this.vh / 2) {
    const [wx, wy] = this.toWorld(sx, sy);
    this.k *= f; this.clampCam();
    const [nx, ny] = this.toWorld(sx, sy);
    this.cx += wx - nx; this.cy += wy - ny; this.clampCam();
  }

  // ---------- picking ----------
  pickProvince(sx, sy) {
    const [x, y] = this.toWorld(sx, sy), map = this.ui.map, ctx = this.ctx;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    let hit = -1;
    for (let i = 0; i < map.paths.length; i++) {
      const b = map.paths[i].bb;
      if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
      if (ctx.isPointInPath(map.paths[i].path, x, y, 'evenodd')) { hit = i; break; }
    }
    ctx.restore();
    if (hit < 0 && this.G.W.seas) hit = map.zoneAt(x, y) ?? -1;
    return hit;
  }
  pick(sx, sy) {
    for (const r of this.rects) if (Math.abs(sx - r.x) <= r.r && Math.abs(sy - r.y) <= r.r) return { army: r.a, prov: r.a.loc };
    return { prov: this.pickProvince(sx, sy) };
  }
  selected() { const S = this.G.S; for (const a of this.sel) if (!S.armies.includes(a) || !a.u.length) this.sel.delete(a); return [...this.sel]; }

  // ---------- input ----------
  bind() {
    const cv = this.cv, fingers = new Map();
    let start = null, dragged = false, pinch = 0;
    const gap = () => { const [a, b] = fingers.values(); return Math.hypot(a.x - b.x, a.y - b.y); };
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.onpointerdown = e => {
      cv.setPointerCapture(e.pointerId); fingers.set(e.pointerId, pos(e));
      if (fingers.size === 2) { pinch = gap(); dragged = true; }
      else { start = pos(e); dragged = false; }
    };
    cv.onpointermove = e => {
      const p = pos(e), old = fingers.get(e.pointerId);
      if (!old) { this.onHover(p.x, p.y); return; }
      fingers.set(e.pointerId, p);
      if (fingers.size === 2) {
        const [a, b] = fingers.values(), g = gap();
        if (pinch) this.zoom(g / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2); pinch = g; return;
      }
      if (!dragged && Math.hypot(p.x - start.x, p.y - start.y) > 6) dragged = true;
      if (dragged) { this.cx -= (p.x - old.x) / this.k; this.cy -= (p.y - old.y) / this.k; this.clampCam(); }
      else this.onHover(p.x, p.y);
    };
    const end = e => { fingers.delete(e.pointerId); if (fingers.size < 2) pinch = 0; };
    cv.onpointercancel = end;
    cv.onpointerup = e => {
      const p = pos(e); end(e);
      if (dragged || e.button === 2) return;
      this.onTap(p.x, p.y, e);
    };
    cv.oncontextmenu = e => { e.preventDefault(); const p = pos(e); this.order(this.pick(p.x, p.y), e.shiftKey, e.ctrlKey || e.metaKey); };
    cv.onwheel = e => { e.preventDefault(); const p = pos(e); this.zoom(Math.exp(-e.deltaY * 0.0016), p.x, p.y); };
    this.el.onclick = e => {
      const b = e.target.closest('[data-wall],[data-army],[data-prov]'); if (!b) return;
      const S = this.G.S;
      if (b.dataset.army != null) { const a = S.armies.find(a => a.id === +b.dataset.army); if (a) { this.sel = new Set([a]); this.center(a); this.panel(); } return; }
      switch (b.dataset.wall) {
        case 'back': return this.res.closeWallMap();
        case 'full': return this.res.leave();
        case 'in': return this.zoom(1.5);
        case 'out': return this.zoom(1 / 1.5);
        case 'home': { const c = this.G.W.provinces[S.nations[S.player].cap]; this.cx = c.x; this.cy = c.y; this.clampCam(); return; }
        case 'move': case 'attack': case 'patrol': case 'drones': if (this.selected().length) { this.mode = this.mode === b.dataset.wall ? null : b.dataset.wall; this.plan = null; sfx('click'); } this.panel(); return;
        case 'endmis': for (const a of this.selected()) a.mis = null; sfx('click'); return this.panel();
        case 'hold': return this.hold();
        case 'clear': this.sel.clear(); this.mode = null; this.plan = null; return this.panel();
        case 'mine': return this.selectAllHere(+b.dataset.p);
        case 'province': return this.openProvince(+b.dataset.p);
      }
    };
  }
  center(a) { const [x, y] = forcePoint(this.G, a); this.cx = x; this.cy = y; this.k = Math.max(this.k, 1.2); this.clampCam(); }
  onHover(sx, sy) {
    const sel = this.selected();
    const drop = () => { if (this.plan) { this.plan = null; this.panel(); } };
    if (!sel.length || this.mode === 'patrol' || this.mode === 'drones') return drop();
    const hit = this.pick(sx, sy), dest = hit.prov;
    if (dest == null || dest < 0 || (hit.army && hit.army.o === this.G.S.player)) return drop();
    if (this.plan?.dest === dest && this.plan.t === this.G.S.t && this.plan.mode === this.mode) return;
    const strike = hit.army ? hit.army.o : this.mode === 'attack' ? this.G.S.prov.o[dest] ?? undefined : undefined;
    try { this.plan = { dest, t: this.G.S.t, mode: this.mode, ...marchPlan(this.G, sel, dest, { strike }) }; } catch { this.plan = null; }
    this.panel();
  }
  onTap(sx, sy, e) {
    const { S } = this.G, P = S.player, hit = this.pick(sx, sy);
    const sel = this.selected();
    if (hit.army && hit.army.o === P && !this.mode) {
      if (e.shiftKey) this.sel.has(hit.army) ? this.sel.delete(hit.army) : this.sel.add(hit.army);
      else this.sel = new Set([hit.army]);
      sfx('click'); this.plan = null; this.focusProv = null; return this.panel();
    }
    if (sel.length && this.mode === 'patrol') return this.patrol(hit.prov);
    if (sel.length && this.mode === 'drones') return this.drones(hit.army);
    if (sel.length && (this.mode || (hit.army && hit.army.o !== P && side(this.G, hit.army.o) === 'war'))) return this.order(hit, e.shiftKey, this.mode === 'attack');
    if (sel.length && hit.prov >= 0) return this.order(hit, e.shiftKey, false);
    this.focusProv = hit.prov >= 0 ? hit.prov : null; this.panel();
  }
  order(hit, add, attack) {
    const list = this.selected();
    if (!list.length || hit.prov == null || hit.prov < 0) return;
    const before = new Map(list.map(a => [a, a.path.join()]));
    const target = hit.army && hit.army.o !== this.G.S.player ? { army: hit.army } : { prov: hit.prov };
    this.ui.command(list, target, add, attack);
    // An order that went through clears the pending mode; the war prompt keeps it until answered.
    if (list.some(a => a.path.join() !== before.get(a))) { this.mode = null; this.plan = null; }
    this.panel();
  }
  // [Claude] Patrol: every selected wing able to intercept covers the chosen province.
  patrol(p) {
    const wings = this.selected().filter(canPatrol);
    if (p == null || p < 0 || !wings.length) return;
    const results = wings.map(a => setMission(this.G, a, 'patrol', p));
    const ok = results.filter(r => r.ok).length;
    sfx(ok ? 'order' : 'error');
    this.ui.toast(ok ? `${ok} wing${ok > 1 ? 's' : ''} patrolling ${this.G.W.provinces[p].n}` : results[0].msg, !ok);
    if (ok) this.mode = null;
    this.panel();
  }
  // Drone strike: the expendable drones of the selected forces go after one enemy force.
  drones(target) {
    if (!target || target.o === this.G.S.player) return;
    let sent = 0, why = '';
    for (const a of this.selected()) {
      if (!expendables(a).length) continue;
      const r = launchDrones(this.G, a, target);
      if (r.ok) sent++; else why = r.msg;
    }
    sfx(sent ? 'order' : 'error');
    this.ui.toast(sent ? `Drones launched at ${this.G.W.codes[target.o]} forces in ${this.G.W.provinces[target.loc].n}` : why || 'No drones can reach that force', !sent);
    if (sent) this.mode = null;
    this.panel();
  }
  hold() {
    const W = this.G.W;
    for (const a of this.selected()) { a.path = []; a.prog = 0; a.mis = null; a.march = null; a.priority = armyDomain(a) === 'land' && a.loc < W.P ? { p: a.loc, i: a.site ?? 0 } : null; }
    this.mode = null; this.plan = null; this.ui.toast('Holding position'); sfx('order'); this.panel();
  }
  selectAllHere(p) { this.sel = new Set(this.G.S.armies.filter(a => a.o === this.G.S.player && a.loc === p && a.u.length)); this.focusProv = null; this.panel(); }
  openProvince(p) {
    const back = { room: this.res.room, station: 'wallmap', view: this.view() };
    this.res.leave(); this.ui.returnRoom = back;
    this.ui.map.focus(p, 5); this.ui.openProvince(p);
    if (p < this.G.W.P) this.ui.openLocalCity(p);
  }

  // ---------- readout panel ----------
  panel() {
    if (!this.el) return;
    const { G, ui } = this, { W, S } = G, P = S.player, el = this.el.querySelector('[data-wall=panel]');
    const sel = this.selected();
    const hint = this.el.querySelector('[data-wall=hint]');
    hint.textContent = this.mode === 'move' ? 'Move · choose a destination. Shift adds a waypoint. Esc cancels.' :
      this.mode === 'attack' ? 'Attack · choose a hostile province or force. Esc cancels.' :
      this.mode === 'patrol' ? 'Patrol · choose one of your or an allied province within range. Esc cancels.' :
      this.mode === 'drones' ? 'Drone strike · choose a highlighted enemy force. Esc cancels.' :
      sel.length ? 'Click a province to move there, an enemy force to attack it, or right-click to move.' :
      'Select one of your forces (green). Drag to pan, scroll or pinch to zoom.';
    let h = '';
    if (sel.length) {
      h += `<h3>${sel.length > 1 ? sel.length + ' forces selected' : 'Force #' + sel[0].id}</h3><p class="wm-big">${esc(orderStrength(sel) || 'No troops')}</p>`;
      for (const a of sel.slice(0, 6)) {
        const to = a.path.length ? W.provinces[a.path.at(-1)].n : null;
        h += `<div class="wm-row"><b>${esc(W.provinces[a.loc].n)}</b><span>${esc(ui.mix(a))}</span><small>${to ? '→ ' + esc(to) : a.mis ? esc(MISSIONS[a.mis.k].verb) + ' ' + esc(W.provinces[a.mis.p].n) : 'Holding'}</small></div>`;
      }
      if (this.plan?.items) {
        const ok = this.plan.items.filter(it => it.path), days = ok.length ? Math.max(...ok.map(it => it.days || 0)) : null;
        h += `<div class="wm-plan ${this.plan.wars?.length ? 'warn' : ''}">${esc(W.provinces[this.plan.dest].n)} · ${ok.length ? (days ? 'ETA ' + ui.realDur(days * 24) : 'Local') : 'No route'}${this.plan.wars?.length ? ' · Requires war with ' + esc(this.plan.wars.map(j => nm(G, j)).join(', ')) : ''}</div>`;
      }
      const patrol = sel.some(canPatrol), spend = sel.reduce((t, a) => t + expendables(a).length, 0), flying = sel.some(a => a.mis);
      if (spend) h += `<p class="wm-muted">${spend} expendable drone${spend > 1 ? 's' : ''} ready · ${sel.flatMap(a => droneTargets(G, a, x => seen(G, P, x))).length} targets in range</p>`;
      h += `<div class="wm-btns"><button data-wall="move" class="${this.mode === 'move' ? 'on' : ''}">Move</button><button data-wall="attack" class="${this.mode === 'attack' ? 'on' : ''} red">Attack</button>${patrol ? `<button data-wall="patrol" class="${this.mode === 'patrol' ? 'on' : ''}">Patrol</button>` : ''}${spend ? `<button data-wall="drones" class="${this.mode === 'drones' ? 'on' : ''} red">Drone strike</button>` : ''}${flying ? '<button data-wall="endmis">End mission</button>' : ''}<button data-wall="hold">Hold</button><button data-wall="clear">Deselect</button></div>`;
    } else if (this.focusProv != null) {
      const p = this.focusProv, o = p < W.P ? S.prov.o[p] : null;
      const here = S.armies.filter(a => a.loc === p && a.u.length && seen(G, P, a));
      h += `<h3>${esc(W.provinces[p].n)}</h3><p class="wm-big wm-${o == null ? 'other' : side(G, o)}">${o == null ? 'Open sea' : esc(nm(G, o))}${S.fronts[p] ? ' · Contested' : ''}</p>`;
      for (const a of here.slice(0, 6)) h += `<div class="wm-row wm-${side(G, a.o)}"><b>${esc(W.codes[a.o])} ${esc(badge(a.u))}</b><span>${esc(orderStrength([a]))}</span></div>`;
      if (!here.length) h += '<p class="wm-muted">No forces observed.</p>';
      h += `<div class="wm-btns">${here.some(a => a.o === P) ? `<button data-wall="mine" data-p="${p}">Select my forces</button>` : ''}${p < W.P ? `<button data-wall="province" data-p="${p}">Open province ↗</button>` : ''}</div>`;
    } else {
      const mine = S.armies.filter(a => a.o === P && a.u.length);
      const moving = mine.filter(a => a.path.length);
      h += `<h3>Forces</h3><p class="wm-big">${mine.length} formations · ${moving.length} on the move</p>`;
      const ranked = mine.slice().sort((a, b) => b.u.length - a.u.length).slice(0, 8);
      for (const a of ranked) h += `<button class="wm-row" data-army="${a.id}"><b>${esc(W.provinces[a.loc].n)}</b><span>${esc(orderStrength([a]))}</span></button>`;
    }
    el.innerHTML = h;
  }

  // ---------- drawing ----------
  // The static layer: land tinted by side, coasts and borders. Rebuilt only when
  // the camera or the political map changes.
  layers() {
    const map = this.ui.map, { G } = this, { W, S } = G;
    if (this._bNat === map.bNat && this._groups) return this._groups;
    this._bNat = map.bNat;
    const groups = { own: new Path2D(), ally: new Path2D(), war: new Path2D(), other: new Path2D() };
    const count = new Map();
    for (let p = 0; p < W.P; p++) {
      const o = S.prov.o[p]; if (o == null) continue;
      groups[side(G, o)].addPath(map.paths[p].path);
      count.set(o, (count.get(o) || 0) + 1);
    }
    this.sizes = count; this.baseKey = '';
    return this._groups = groups;
  }
  drawBase() {
    const groups = this.layers(), map = this.ui.map, { W } = this.G, d = this.dpr;
    const key = [this.cx, this.cy, this.k, this.vw, this.vh, this._bNat === map.bNat].join();
    if (this.base && key === this.baseKey) return this.base;
    this.baseKey = key;
    const c = this.base ||= document.createElement('canvas');
    c.width = this.cv.width; c.height = this.cv.height;
    const x = c.getContext('2d');
    x.setTransform(d, 0, 0, d, 0, 0);
    const g = x.createRadialGradient(this.vw / 2, this.vh / 2, 0, this.vw / 2, this.vh / 2, Math.hypot(this.vw, this.vh) / 2);
    g.addColorStop(0, '#04201f'); g.addColorStop(1, '#010807');
    x.fillStyle = g; x.fillRect(0, 0, this.vw, this.vh);
    // Graticule every 15 degrees of the projected map.
    x.save(); x.translate(this.vw / 2 - this.cx * this.k, this.vh / 2 - this.cy * this.k); x.scale(this.k, this.k);
    x.strokeStyle = '#0f4a44'; x.lineWidth = 1 / this.k; x.beginPath();
    for (let gx = 0; gx <= W.w; gx += W.w / 24) { x.moveTo(gx, 0); x.lineTo(gx, W.h); }
    for (let gy = 0; gy <= W.h; gy += W.h / 12) { x.moveTo(0, gy); x.lineTo(W.w, gy); }
    x.stroke();
    const fills = { own: '#0f4a33', ally: '#0b3346', war: '#4a1712', other: '#0a2a29' };
    for (const k of ['other', 'ally', 'war', 'own']) { x.fillStyle = fills[k]; x.fill(groups[k], 'evenodd'); }
    if (this.k > 2.2) { x.strokeStyle = '#1d6b62'; x.lineWidth = 0.6 / this.k; x.stroke(map.bProv); }
    x.strokeStyle = '#36cdbf'; x.lineWidth = 1 / this.k; x.globalAlpha = 0.75; x.stroke(map.bNat); x.globalAlpha = 1;
    x.shadowColor = NEON.line; x.shadowBlur = 8; x.strokeStyle = '#7ffff0'; x.lineWidth = 1.3 / this.k; x.stroke(map.bCoast);
    x.shadowBlur = 0;
    if (map.bFront) { x.strokeStyle = NEON.war; x.lineWidth = 2.4 / this.k; x.stroke(map.bFront); }
    x.restore();
    // Country names, largest first, skipping any that would overlap.
    const { S } = this.G, placed = [];
    x.font = '600 11px "Share Tech Mono", ui-monospace, monospace'; x.textAlign = 'center';
    const nations = [...this.sizes.entries()].sort((a, b) => b[1] - a[1]);
    for (const [o, n] of nations) {
      if (n < 3 / Math.max(0.3, this.k) && o !== S.player) continue;
      const cap = W.provinces[S.nations[o]?.cap]; if (!cap) continue;
      const [sx, sy] = this.toScreen(cap.x, cap.y + 14 / this.k);
      if (sx < 0 || sy < 0 || sx > this.vw || sy > this.vh) continue;
      const label = nm(this.G, o).toUpperCase(), w = x.measureText(label).width / 2 + 4;
      if (placed.some(([px, py, pw]) => Math.abs(px - sx) < pw + w && Math.abs(py - sy) < 14)) continue;
      placed.push([sx, sy, w]);
      x.fillStyle = { own: '#9dffd2', ally: '#9ad8ff', war: '#ff9b90', other: '#5fb3a9' }[side(this.G, o)];
      x.fillText(label, sx, sy);
    }
    return c;
  }
  draw(now) {
    const { G, ui } = this, { W, S } = G, P = S.player, c = this.ctx, d = this.dpr;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.drawBase(), 0, 0);
    c.setTransform(d, 0, 0, d, 0, 0);
    // Radar sweep around the capital.
    const capP = W.provinces[S.nations[P].cap];
    const [ox, oy] = capP ? this.toScreen(capP.x, capP.y) : [this.vw / 2, this.vh / 2];
    const ang = ((now - this.t0) / 4200 * TAU) % TAU, R = Math.hypot(this.vw, this.vh);
    c.save();
    if (c.createConicGradient) {
      const g = c.createConicGradient(ang - 0.9, ox, oy);
      g.addColorStop(0, '#3fe6d600'); g.addColorStop(0.14, '#3fe6d62a'); g.addColorStop(0.1433, '#7ffff080'); g.addColorStop(0.15, '#3fe6d600'); g.addColorStop(1, '#3fe6d600');
      c.fillStyle = g; c.fillRect(0, 0, this.vw, this.vh);
    }
    c.strokeStyle = '#2fd3c533'; c.lineWidth = 1;
    for (let r = 120; r < R; r += 160) { c.beginPath(); c.arc(ox, oy, r, 0, TAU); c.stroke(); }
    c.restore();
    // Battles pulse.
    for (const p of Object.keys(S.battles || {})) {
      const q = W.provinces[p]; if (!q) continue; const [x, y] = this.toScreen(q.x, q.y);
      const r = 10 + 6 * Math.sin(now / 220);
      c.strokeStyle = NEON.war; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    }
    // Forces. Only the player's own routes are drawn; others show where they stand.
    const frac = ui.map.frac || 0, rects = [], stacks = new Map();
    const sel = this.selected();
    for (const a of S.armies) {
      if (!a.u.length) continue;
      const mine = a.o === P;
      if (!mine && !seen(G, P, a)) continue;
      const [wx, wy] = forcePoint(G, a, frac);
      let [x, y] = this.toScreen(wx, wy);
      if (x < -20 || y < -20 || x > this.vw + 20 || y > this.vh + 20) continue;
      const n = stacks.get(a.loc) || 0; stacks.set(a.loc, n + 1);
      if (!a.path.length) { x += (n % 3) * 13 - 13 * (n > 0); y -= Math.floor(n / 3) * 13; }
      if (mine && a.path.length) this.drawRoute(c, a, x, y, now, this.sel.has(a));
      const s = side(G, a.o), col = NEON[s], r = clamp(5 + Math.sqrt(a.u.length) * 1.6, 6, 13);
      // Hostile blips glow brighter just after the sweep passes over them.
      let alpha = 1;
      if (!mine && s !== 'ally') { let da = (ang - Math.atan2(y - oy, x - ox) + TAU * 2) % TAU; alpha = 0.45 + 0.55 * Math.exp(-da * 1.3); }
      c.save(); c.globalAlpha = alpha; c.shadowColor = col; c.shadowBlur = 10; c.strokeStyle = col; c.fillStyle = col + '33'; c.lineWidth = 1.8;
      c.beginPath();
      if (a.u.every(u => isAirUnit(u.t))) { c.moveTo(x - r, y + r * 0.6); c.lineTo(x, y - r * 0.7); c.lineTo(x + r, y + r * 0.6); c.lineTo(x, y + r * 0.1); c.closePath(); }
      else if (s === 'war') { c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); }
      else if (armyDomain(a) === 'naval') { c.ellipse(x, y, r * 1.2, r * 0.6, 0, 0, TAU); }
      else c.rect(x - r, y - r * 0.75, r * 2, r * 1.5);
      c.fill(); c.stroke(); c.restore();
      if (this.sel.has(a)) { c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); c.arc(x, y, r + 6, 0, TAU); c.stroke(); c.setLineDash([]); }
      if (this.k > 0.9 || mine) { c.font = '10px ui-monospace, monospace'; c.fillStyle = col; c.textAlign = 'left'; c.globalAlpha = alpha; c.fillText(a.u.length + '', x + r + 3, y + 3); c.globalAlpha = 1; }
      rects.push({ a, x, y, r: r + 4 });
    }
    this.rects = rects.reverse();
    this.drawAir(c, now, rects);
    if (sel.length && this.plan) this.drawPlan(c, now);
    const clock = this.el.querySelector('[data-wall=clock]'); const ts = fmtDate(S.t);
    if (clock.textContent !== ts) { clock.textContent = ts; this.panel(); }
    const count = this.el.querySelector('[data-wall=count]');
    const hostile = S.armies.filter(a => a.u.length && a.o !== P && side(G, a.o) === 'war' && seen(G, P, a)).length;
    const txt = `${S.wars.filter(w => w.includes(P)).length} wars · ${hostile} hostile contacts`;
    if (count.textContent !== txt) count.textContent = txt;
  }
  // The player's own air missions, the range of selected wings and drone targets.
  drawAir(c, now, rects) {
    const { G } = this, { W, S } = G, P = S.player, sel = this.selected();
    for (const a of S.armies) {
      if (a.o !== P || !a.mis) continue;
      const b = W.provinces[a.loc], t = W.provinces[a.mis.p];
      const [bx, by] = this.toScreen(b.x, b.y), [tx, ty] = this.toScreen(t.x, t.y);
      const col = a.mis.k === 'patrol' ? NEON.ally : a.mis.target != null ? NEON.war : '#ffb54a';
      c.save(); c.strokeStyle = col; c.globalAlpha = this.sel.has(a) ? 1 : 0.65; c.lineWidth = 1.3;
      c.setLineDash([2, 4]); c.lineDashOffset = -(now / 40) % 6; c.beginPath(); c.moveTo(bx, by); c.lineTo(tx, ty); c.stroke(); c.setLineDash([]);
      if (a.mis.k === 'patrol') { const r = 16, ang = now / 700; c.beginPath(); c.arc(tx, ty, r, 0, TAU); c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(tx + Math.cos(ang) * r, ty + Math.sin(ang) * r, 3, 0, TAU); c.fill(); }
      else { c.beginPath(); c.arc(tx, ty, 8, 0, TAU); c.moveTo(tx - 12, ty); c.lineTo(tx + 12, ty); c.moveTo(tx, ty - 12); c.lineTo(tx, ty + 12); c.stroke(); }
      c.restore();
    }
    for (const a of sel) {
      if (a.path.length) continue;
      const air = isAir(a), spend = expendables(a);
      if (!air && !spend.length) continue;
      const km = air ? airRange(a) : Math.min(...spend.map(u => ({ swarm: 800, loiter: 700 })[u.t]));
      const b = W.provinces[a.loc], [x, y] = this.toScreen(b.x, b.y), r = km * kmScale(W, a.loc) * this.k;
      c.save(); c.strokeStyle = '#ffd24a'; c.globalAlpha = 0.6; c.setLineDash([6, 5]); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.restore();
    }
    if (this.mode === 'drones') {
      const ok = new Set(sel.flatMap(a => droneTargets(G, a, x => seen(G, P, x)).map(t => t.army)));
      for (const r of rects) if (ok.has(r.a)) { c.save(); c.strokeStyle = NEON.war; c.lineWidth = 2; c.globalAlpha = 0.6 + 0.4 * Math.sin(now / 180); c.beginPath(); c.arc(r.x, r.y, r.r + 7, 0, TAU); c.stroke(); c.restore(); }
    }
  }
  // A committed route: dashes run from the force toward each waypoint until it arrives.
  drawRoute(c, a, x, y, now, selected) {
    const W = this.G.W;
    c.save(); c.strokeStyle = selected ? '#d9fff0' : NEON.own; c.globalAlpha = selected ? 0.95 : 0.6; c.lineWidth = selected ? 2 : 1.4;
    c.setLineDash([7, 6]); c.lineDashOffset = -(now / 60) % 13;
    c.beginPath(); c.moveTo(x, y);
    let px = W.provinces[a.loc].x;
    for (const p of a.path) {
      const q = W.provinces[p]; let qx = q.x; if (Math.abs(qx - px) > W.w / 2) qx -= Math.sign(qx - px) * W.w; px = qx;
      c.lineTo(...this.toScreen(qx, q.y));
    }
    c.stroke(); c.setLineDash([]);
    const end = W.provinces[a.path.at(-1)], [ex, ey] = this.toScreen(end.x, end.y);
    c.beginPath(); c.arc(ex, ey, 4, 0, TAU); c.stroke(); c.restore();
  }
  drawPlan(c, now) {
    const { W } = this.G, pv = this.plan, col = pv.wars?.length || pv.mode === 'attack' ? NEON.war : '#e8fff6';
    c.save(); c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([2, 5]); c.lineDashOffset = -(now / 40) % 7;
    for (const it of pv.items || []) {
      if (!it.path) continue;
      c.beginPath(); c.moveTo(...this.toScreen(...forcePoint(this.G, it.a)));
      for (const p of it.path) c.lineTo(...this.toScreen(W.provinces[p].x, W.provinces[p].y));
      c.stroke();
    }
    c.setLineDash([]);
    const q = W.provinces[pv.dest], [x, y] = this.toScreen(q.x, q.y);
    c.beginPath(); c.arc(x, y, 9, 0, TAU); c.moveTo(x - 14, y); c.lineTo(x + 14, y); c.moveTo(x, y - 14); c.lineTo(x, y + 14); c.stroke();
    c.restore();
  }
}
