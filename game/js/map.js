// Canvas map renderer: provinces, borders, armies, battles, missiles. Camera + input.
import { UNITS } from './data.js';
import { getB } from './state.js';
import { atWar, allied, hasTreaty, op, armyDomain, findPath, extendMove, pathDays, displayProg } from './sim.js';

const TAU = Math.PI * 2;
export const PLAYER_COLOR = '#2f6fd6';

function hashHue(code) { let h = 0; for (const c of code) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
function nationColor(code) {
  const h = hashHue(code); const hue = (h % 360); const s = 26 + (h >> 9) % 18; const l = 63 + (h >> 13) % 12;
  return `hsl(${hue} ${s}% ${l}%)`;
}

export class MapView {
  constructor(canvas, G) {
    this.cv = canvas; this.ctx = canvas.getContext('2d'); this.G = G; const W = G.W;
    this.cam = { x: 0, y: 0, k: 1 }; this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.sel = null; this.selArmy = null; this.mode = 'political'; this.hover = -1;
    this.onClick = () => {}; this.onRight = () => {}; this.onDragMove = () => {}; this.preview = null; this.dragArmy = null; this.dirty = true; this.cacheOk = false;
    this.armyRects = []; this.frac = 0;
    // decode arcs
    const q = W.q;
    this.arcs = W.arcs.map(d => { const out = new Float32Array(d.length); let x = 0, y = 0; for (let i = 0; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; out[i] = x / q; out[i + 1] = y / q; } return out; });
    this.arcSides = new Map();
    this.paths = W.provinces.map(p => {
      const path = new Path2D(); let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
      for (const poly of p.g) for (const ring of poly) {
        let first = true;
        for (const ai of ring) {
          const a = ai < 0 ? ~ai : ai; const pts = this.arcs[a]; const rev = ai < 0; const n = pts.length / 2;
          const s = this.arcSides.get(a); if (s) { if (!s.includes(p.id)) s.push(p.id); } else this.arcSides.set(a, [p.id]);
          for (let k = 0; k < n; k++) {
            const j = rev ? n - 1 - k : k; const x = pts[j * 2], y = pts[j * 2 + 1];
            if (first) { path.moveTo(x, y); first = false; } else if (k > 0) path.lineTo(x, y);
            if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
          }
        }
        path.closePath();
      }
      return { path, bb: [minX, minY, maxX, maxY] };
    });
    this.grat = new Path2D(); for (const l of W.grat) l.forEach(([x, y], i) => i ? this.grat.lineTo(x, y) : this.grat.moveTo(x, y));
    this.outline = new Path2D(); W.outline.forEach(([x, y], i) => i ? this.outline.lineTo(x, y) : this.outline.moveTo(x, y)); this.outline.closePath();
    this.colors = W.codes.map(c => nationColor(c));
    this.colors[G.S.player] = PLAYER_COLOR;
    this.rebuildBorders(); this.rebuildLabels();
    this.cache = document.createElement('canvas');
    this.bindInput(); this.resize();
    new ResizeObserver(() => this.resize()).observe(canvas);
  }
  setG(G) { this.G = G; this.colors = G.W.codes.map(c => nationColor(c)); this.colors[G.S.player] = PLAYER_COLOR; this.rebuildBorders(); this.rebuildLabels(); this.invalidate(); }
  invalidate() { this.cacheOk = false; this.dirty = true; }
  ownersChanged() { this.rebuildBorders(); this.rebuildLabels(); this.invalidate(); }

  rebuildBorders() {
    const o = this.G.S.prov.o; const coast = new Path2D(), nat = new Path2D(), prov = new Path2D(), front = new Path2D();
    const add = (path, a) => { const pts = this.arcs[a]; for (let i = 0; i < pts.length; i += 2) i ? path.lineTo(pts[i], pts[i + 1]) : path.moveTo(pts[i], pts[i + 1]); };
    const P = this.G.S.player;
    for (const [a, s] of this.arcSides) {
      if (s.length === 1) { add(coast, a); continue; }
      const A = o[s[0]], B = o[s[1]];
      if (A === B) add(prov, a); else { add(nat, a); if ((A === P || B === P) && atWar(this.G, A, B)) add(front, a); }
    }
    this.bCoast = coast; this.bNat = nat; this.bProv = prov; this.bFront = front;
  }
  rebuildLabels() {
    const { W, S } = this.G; const acc = W.codes.map(() => ({ x: 0, y: 0, w: 0, area: 0 }));
    for (const p of W.provinces) {
      const o = S.prov.o[p.id]; const c = S.nations[o]?.cap; const cp = W.provinces[c];
      if (cp && Math.hypot(cp.x - p.x, cp.y - p.y) > 620) continue;
      const w = Math.sqrt(p.area); const A = acc[o]; A.x += p.x * w; A.y += p.y * w; A.w += w; A.area += p.area;
    }
    this.labels = acc.map((A, i) => A.w ? { i, x: A.x / A.w, y: A.y / A.w, size: Math.sqrt(A.area) } : null).filter(Boolean).sort((a, b) => b.size - a.size);
  }

  resize() {
    const r = this.cv.getBoundingClientRect(); if (!r.width) return;
    this.cv.width = Math.round(r.width * this.dpr); this.cv.height = Math.round(r.height * this.dpr);
    this.cache.width = this.cv.width; this.cache.height = this.cv.height;
    this.vw = r.width; this.vh = r.height;
    if (!this.inited) { this.inited = true; this.fitWorld(); }
    this.clampCam(); this.invalidate();
  }
  fitWorld() { const W = this.G.W; const k = Math.min(this.vw / W.w, this.vh / W.h) * 1.05; this.cam = { k, x: (this.vw - W.w * k) / 2, y: (this.vh - W.h * k) / 2 }; }
  minK() { return Math.min(this.vw / this.G.W.w, this.vh / this.G.W.h) * 0.9; }
  clampCam() { const W = this.G.W, c = this.cam; c.k = Math.max(this.minK(), Math.min(40, c.k)); const mw = W.w * c.k, mh = W.h * c.k; c.x = Math.min(this.vw * 0.6, Math.max(this.vw * 0.4 - mw, c.x)); c.y = Math.min(this.vh * 0.6, Math.max(this.vh * 0.4 - mh, c.y)); }
  toWorld(sx, sy) { return [(sx - this.cam.x) / this.cam.k, (sy - this.cam.y) / this.cam.k]; }
  toScreen(x, y) { return [x * this.cam.k + this.cam.x, y * this.cam.k + this.cam.y]; }
  focus(p, k) { const pr = this.G.W.provinces[p]; const c = this.cam; c.k = Math.max(c.k, k || 3); c.x = this.vw / 2 - pr.x * c.k; c.y = this.vh / 2 - pr.y * c.k; this.clampCam(); this.invalidate(); }
  zoomAt(sx, sy, f) { const c = this.cam; const [wx, wy] = this.toWorld(sx, sy); c.k *= f; this.clampCam(); c.x = sx - wx * c.k; c.y = sy - wy * c.k; this.clampCam(); this.invalidate(); }

  pick(sx, sy) {
    for (const r of this.armyRects) if (sx >= r.x && sx <= r.x + r.w && sy >= r.y && sy <= r.y + r.h) return { army: r.a };
    const [x, y] = this.toWorld(sx, sy); const ctx = this.ctx; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    let hit = -1;
    for (let i = 0; i < this.paths.length; i++) { const b = this.paths[i].bb; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; if (ctx.isPointInPath(this.paths[i].path, x, y, 'evenodd')) { hit = i; break; } }
    ctx.restore(); return { prov: hit };
  }

  bindInput() {
    const cv = this.cv; const pts = new Map(); let drag = null, pinch = null, moved = false;
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.offsetX, e.offsetY]); moved = false;
      if (pts.size === 1) {
        drag = { x: e.offsetX, y: e.offsetY, cx: this.cam.x, cy: this.cam.y, btn: e.button };
        if (e.button === 0) { const h = this.pick(e.offsetX, e.offsetY); if (h.army && h.army.o === this.G.S.player) drag.army = h.army; }
      }
      else if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: this.cam.k }; drag = null; } });
    cv.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.offsetX, e.offsetY]);
      if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; this.zoomAt(mx, my, (pinch.k * d / pinch.d) / this.cam.k); moved = true; return; }
      if (drag) {
        const dx = e.offsetX - drag.x, dy = e.offsetY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 5) moved = true;
        if (moved && drag.army) { this.dragArmy = drag.army; const h = this.pick(e.offsetX, e.offsetY); this.setPreview(drag.army, h.army ? h.army.loc : h.prov, e.shiftKey); return; }
        if (moved) { this.cam.x = drag.cx + dx; this.cam.y = drag.cy + dy; this.clampCam(); this.invalidate(); }
      }
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
      if (drag && moved && drag.army && pts.size === 0) { const pv = this.preview; this.dragArmy = null; this.preview = null; if (pv && pv.a === drag.army && pv.dest !== drag.army.loc) this.onDragMove(drag.army, pv.dest, pv.add); }
      else if (drag && !moved && pts.size === 0) { const hit = this.pick(e.offsetX, e.offsetY); if (drag.btn === 2) this.onRight(hit, e); else this.onClick(hit, e); }
      if (pts.size === 0) drag = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); drag = null; pinch = null; this.dragArmy = null; this.preview = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); this.zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
    cv.addEventListener('dblclick', e => this.zoomAt(e.offsetX, e.offsetY, 2));
  }

  fillColor(p) {
    const { S, W } = this.G; const o = S.prov.o[p]; const P = S.player;
    switch (this.mode) {
      case 'diplomatic': {
        if (o === P) return PLAYER_COLOR;
        if (atWar(this.G, o, P)) return '#d2473b';
        if (allied(this.G, o, P)) return '#4fa36a';
        if (hasTreaty(this.G, o, P, 'trade') || hasTreaty(this.G, o, P, 'nap')) return '#8cc0d8';
        const v = op(this.G, o, P); const t = (v + 100) / 200;
        return `hsl(${Math.round(8 + t * 110)} ${28 + Math.abs(v) / 4}% ${70 - Math.abs(v) / 10}%)`;
      }
      case 'economic': {
        const g = S.prov.gdp[p], pop = S.prov.pop[p] || 1; const pc = g * 1e6 / pop; const t = Math.max(0, Math.min(1, Math.log10(Math.max(300, pc)) / 5 - 0.45));
        return `hsl(${Math.round(30 + t * 120)} ${40 + t * 20}% ${78 - t * 38}%)`;
      }
      default: return this.colors[o];
    }
  }

  drawLand(ctx) {
    const { S, W } = this.G; const c = this.cam, d = this.dpr; const k = c.k;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, this.vh); g.addColorStop(0, '#16384a'); g.addColorStop(1, '#0c2331');
    ctx.fillStyle = g; ctx.fillRect(0, 0, this.vw, this.vh);
    ctx.setTransform(d * k, 0, 0, d * k, d * c.x, d * c.y);
    ctx.fillStyle = '#1a4258'; ctx.fill(this.outline);
    ctx.strokeStyle = 'rgba(190,225,240,0.08)'; ctx.lineWidth = 1 / k; ctx.stroke(this.grat);
    ctx.strokeStyle = 'rgba(190,225,240,0.18)'; ctx.lineWidth = 1.2 / k; ctx.stroke(this.outline);
    // coast glow
    ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(150,215,235,0.16)'; ctx.lineWidth = 7 / k; ctx.stroke(this.bCoast);
    ctx.strokeStyle = 'rgba(150,215,235,0.22)'; ctx.lineWidth = 3 / k; ctx.stroke(this.bCoast);
    const [x0, y0] = this.toWorld(0, 0), [x1, y1] = this.toWorld(this.vw, this.vh);
    for (let i = 0; i < this.paths.length; i++) {
      const b = this.paths[i].bb; if (b[2] < x0 || b[0] > x1 || b[3] < y0 || b[1] > y1) continue;
      ctx.fillStyle = this.fillColor(i); ctx.fill(this.paths[i].path, 'evenodd');
      if (S.prov.fall[i] > 1) { ctx.fillStyle = `rgba(180,200,40,${Math.min(0.55, S.prov.fall[i] / 140)})`; ctx.fill(this.paths[i].path, 'evenodd'); }
      const occ = W.cidx[W.provinces[i].c] !== S.prov.o[i];
      if (occ && this.mode === 'political') { ctx.save(); ctx.clip(this.paths[i].path, 'evenodd'); ctx.strokeStyle = this.colors[W.cidx[W.provinces[i].c]]; ctx.globalAlpha = 0.55; ctx.lineWidth = 3 / k; ctx.beginPath(); for (let x = b[0] - (b[3] - b[1]); x < b[2]; x += 9 / k) { ctx.moveTo(x, b[3]); ctx.lineTo(x + (b[3] - b[1]), b[1]); } ctx.stroke(); ctx.restore(); }
    }
    if (k > 1.6) { ctx.strokeStyle = 'rgba(40,40,40,0.16)'; ctx.lineWidth = 0.7 / k; ctx.stroke(this.bProv); }
    ctx.strokeStyle = 'rgba(28,30,34,0.72)'; ctx.lineWidth = 1.25 / k; ctx.stroke(this.bNat);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.5 / k; ctx.stroke(this.bCoast);
    ctx.strokeStyle = '#e2473a'; ctx.lineWidth = 2.6 / k; ctx.setLineDash([6 / k, 4 / k]); ctx.stroke(this.bFront); ctx.setLineDash([]);
  }

  armyPos(a) {
    const W = this.G.W; const p = W.provinces[a.loc];
    if (!a.path.length) return [p.x, p.y];
    const e = W.edges[a.loc].find(e => e.to === a.path[0]); if (!e) return [p.x, p.y];
    const prog = displayProg(this.G, a, this.frac); if (!prog) return [p.x, p.y];
    const q = W.provinces[a.path[0]]; const t = Math.min(1, prog / e.km); return [p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t];
  }
  // route preview for an army toward a province: { a, dest, path|null, days, add }
  setPreview(a, dest, add) {
    if (!a || dest == null || dest < 0) { this.preview = null; return; }
    const pv = this.preview; if (pv && pv.a === a && pv.dest === dest && pv.add === !!add && pv.t === this.G.S.t) return;
    let path = null;
    if (dest !== a.loc) {
      if (add && a.path.length) { const tmp = { ...a, path: a.path.slice() }; path = extendMove(this.G, tmp, dest).ok ? tmp.path : null; }
      else path = findPath(this.G, a, dest);
    }
    this.preview = { a, dest, add: !!add, t: this.G.S.t, path, days: path ? pathDays(this.G, a, path) : 0 };
  }
  drawPreview(ctx) {
    const pv = this.preview; if (!pv || !this.G.S.armies.includes(pv.a)) return; const { W } = this.G; const k = this.cam.k;
    const d = W.provinces[pv.dest]; const [dx, dy] = this.toScreen(d.x, d.y);
    if (pv.dest === pv.a.loc && !pv.add) return;
    if (pv.path && pv.path.length) {
      ctx.setTransform(this.dpr * k, 0, 0, this.dpr * k, this.dpr * this.cam.x, this.dpr * this.cam.y);
      const [sx, sy] = this.armyPos(pv.a); ctx.beginPath(); ctx.moveTo(sx, sy);
      for (const p of pv.path) ctx.lineTo(W.provinces[p].x, W.provinces[p].y);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(10,30,20,0.55)'; ctx.lineWidth = 5 / k; ctx.stroke();
      ctx.strokeStyle = '#7fe0a0'; ctx.lineWidth = 2.4 / k; ctx.stroke();
      for (const p of pv.path.slice(0, -1)) { const q = W.provinces[p]; ctx.beginPath(); ctx.arc(q.x, q.y, 1.8 / k, 0, TAU); ctx.fillStyle = '#7fe0a0'; ctx.fill(); }
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.beginPath(); ctx.arc(dx, dy, 7, 0, TAU); ctx.fillStyle = 'rgba(127,224,160,0.25)'; ctx.fill(); ctx.strokeStyle = '#7fe0a0'; ctx.lineWidth = 2; ctx.stroke();
      const days = pv.days; const lbl = `${days < 1 ? Math.max(1, Math.round(days * 24)) + ' h' : (days < 10 ? days.toFixed(1) : Math.round(days)) + ' days'}${pv.add ? ' total' : ''}`;
      this.tag(ctx, dx, dy - 18, lbl, '#123222', '#c9f5d8');
    } else {
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.strokeStyle = '#ff6b5e'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(dx - 6, dy - 6); ctx.lineTo(dx + 6, dy + 6); ctx.moveTo(dx + 6, dy - 6); ctx.lineTo(dx - 6, dy + 6); ctx.stroke();
      this.tag(ctx, dx, dy - 18, 'No route', '#3a1210', '#ffd3cf');
    }
  }
  tag(ctx, x, y, text, bg, fg) {
    ctx.font = '600 12px "Barlow", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 12; ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 9, w, 18, 4); ctx.fill();
    ctx.fillStyle = fg; ctx.fillText(text, x, y + 0.5);
  }

  draw(now) {
    const ctx = this.ctx, d = this.dpr; const { S, W } = this.G; const k = this.cam.k;
    if (!this.cacheOk) { const cc = this.cache.getContext('2d'); this.drawLand(cc); this.cacheOk = true; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(this.cache, 0, 0);
    ctx.setTransform(d * k, 0, 0, d * k, d * this.cam.x, d * this.cam.y);
    // selection
    if (this.sel != null && this.sel >= 0) { ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill(this.paths[this.sel].path, 'evenodd'); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 / k; ctx.stroke(this.paths[this.sel].path); }
    if (this.hover >= 0 && this.hover !== this.sel) { ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.2 / k; ctx.stroke(this.paths[this.hover].path); }
    // paths of player armies
    ctx.lineCap = 'round';
    for (const a of S.armies) {
      if (!a.path.length || (a.o !== S.player && a !== this.selArmy)) continue;
      const [sx, sy] = this.armyPos(a); ctx.beginPath(); ctx.moveTo(sx, sy);
      for (const p of a.path) ctx.lineTo(W.provinces[p].x, W.provinces[p].y);
      ctx.strokeStyle = a === this.selArmy ? '#fff' : 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2 / k; ctx.setLineDash([5 / k, 4 / k]); ctx.lineDashOffset = -now / 60 / k; ctx.stroke(); ctx.setLineDash([]);
      const last = W.provinces[a.path[a.path.length - 1]]; ctx.beginPath(); ctx.arc(last.x, last.y, 3.5 / k, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
    }
    // screen space overlays
    ctx.setTransform(d, 0, 0, d, 0, 0);
    this.drawLabels(ctx);
    this.drawBattles(ctx, now);
    this.drawArmies(ctx);
    this.drawPreview(ctx);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    this.drawFx(ctx);
  }

  drawLabels(ctx) {
    const { S, W } = this.G; const k = this.cam.k; const placed = [];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const L of this.labels) {
      const px = L.size * k * 0.012; if (px < 9) continue; const fs = Math.min(30, px);
      const [x, y] = this.toScreen(L.x, L.y); if (x < -100 || y < -50 || x > this.vw + 100 || y > this.vh + 50) continue;
      const name = W.countries[W.codes[L.i]].name.toUpperCase();
      ctx.font = `600 ${fs}px "Barlow Condensed", "Arial Narrow", sans-serif`; const w = ctx.measureText(name).width + fs * 0.3 * name.length * 0.1;
      const r = [x - w / 2, y - fs / 2, x + w / 2, y + fs / 2]; if (placed.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) continue; placed.push(r);
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.fillStyle = L.i === S.player ? '#0d2a5c' : 'rgba(30,32,36,0.72)';
      ctx.letterSpacing = `${fs * 0.08}px`; ctx.strokeText(name, x, y); ctx.fillText(name, x, y); ctx.letterSpacing = '0px';
    }
    if (k > 3.2) {
      ctx.font = `500 11px "Barlow", sans-serif`;
      for (const p of W.provinces) {
        const [x, y] = this.toScreen(p.x, p.y); if (x < 0 || y < 0 || x > this.vw || y > this.vh) continue;
        if (Math.sqrt(p.area) * k * 0.012 < 3.2) continue;
        const r = [x - 40, y + 14, x + 40, y + 26]; if (placed.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) continue; placed.push(r);
        ctx.fillStyle = 'rgba(25,25,28,0.62)'; ctx.fillText(p.n, x, y + 20);
        if (S.nations[S.prov.o[p.id]].cap === p.id) { ctx.beginPath(); ctx.arc(x, y - 1, 4, 0, TAU); ctx.fillStyle = '#1b1d20'; ctx.fill(); ctx.beginPath(); ctx.arc(x, y - 1, 2, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); }
      }
    }
  }

  drawBattles(ctx, now) {
    const W = this.G.W;
    for (const p of this.G.btl) {
      const [x, y] = this.toScreen(W.provinces[p].x, W.provinces[p].y - 0); if (x < -20 || y < -20 || x > this.vw + 20 || y > this.vh + 20) continue;
      const pulse = 0.5 + 0.5 * Math.sin(now / 220);
      ctx.beginPath(); ctx.arc(x, y - 22, 11 + pulse * 3, 0, TAU); ctx.fillStyle = `rgba(226,71,58,${0.25 + pulse * 0.2})`; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y - 22, 9, 0, TAU); ctx.fillStyle = '#c8322b'; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 4, y - 26); ctx.lineTo(x + 4, y - 18); ctx.moveTo(x + 4, y - 26); ctx.lineTo(x - 4, y - 18); ctx.stroke();
    }
  }

  drawArmies(ctx) {
    const { S, W } = this.G; const k = this.cam.k; this.armyRects = [];
    if (k < this.minK() * 1.25 && !this.selArmy) {
      // zoomed far out: only the player's armies and those at war with the player
    }
    const groups = new Map();
    for (const a of S.armies) {
      const far = k < 0.55; if (far && a.o !== S.player && !atWar(this.G, a.o, S.player)) continue;
      const key = a.path.length && displayProg(this.G, a, this.frac) > 0 ? 'm' + a.id : 'p' + a.loc; let g = groups.get(key); if (!g) groups.set(key, g = []); g.push(a);
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [, list] of groups) {
      const [wx, wy] = this.armyPos(list[0]); const [x, y] = this.toScreen(wx, wy);
      if (x < -40 || y < -40 || x > this.vw + 40 || y > this.vh + 40) continue;
      list.sort((a, b) => (a.o === S.player ? -1 : 0) - (b.o === S.player ? -1 : 0));
      list.slice(0, 4).forEach((a, i) => {
        const w = 38, h = 20; const cx = x - w / 2 + (i % 2) * 6, cy = y - h / 2 + i * 13 - (list.length > 1 ? 6 : 0);
        const mine = a.o === S.player; const war = atWar(this.G, a.o, S.player);
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(cx + 1.5, cy + 2, w, h);
        ctx.fillStyle = mine ? '#f4f1e8' : war ? '#fbe3df' : '#ecebe6'; ctx.fillRect(cx, cy, w, h);
        ctx.fillStyle = mine ? PLAYER_COLOR : this.colors[a.o]; ctx.fillRect(cx, cy, 6, h);
        ctx.strokeStyle = a === this.selArmy ? '#ffd23f' : war ? '#c8322b' : 'rgba(20,20,20,0.75)'; ctx.lineWidth = a === this.selArmy ? 2.5 : 1.2; ctx.strokeRect(cx, cy, w, h);
        const dom = armyDomain(a); ctx.strokeStyle = '#1b1d20'; ctx.lineWidth = 1.1;
        const ix = cx + 9, iy = cy + 4, iw = 12, ih = 12; ctx.strokeRect(ix, iy, iw, ih);
        ctx.beginPath();
        if (dom === 'air') { ctx.moveTo(ix + 2, iy + 8); ctx.quadraticCurveTo(ix + 6, iy + 2, ix + 10, iy + 8); }
        else if (dom === 'naval') { ctx.moveTo(ix + 2, iy + 7); ctx.lineTo(ix + 10, iy + 7); ctx.moveTo(ix + 3, iy + 9); ctx.lineTo(ix + 9, iy + 9); }
        else if (a.u.some(u => u.t === 'armor')) { ctx.ellipse(ix + 6, iy + 6, 4, 2.5, 0, 0, TAU); }
        else { ctx.moveTo(ix, iy); ctx.lineTo(ix + iw, iy + ih); ctx.moveTo(ix + iw, iy); ctx.lineTo(ix, iy + ih); }
        ctx.stroke();
        ctx.fillStyle = '#1b1d20'; ctx.font = '700 11px "Barlow Condensed", sans-serif'; ctx.fillText(String(a.u.length), cx + 29, cy + h / 2 + 0.5);
        const hp = a.u.reduce((s, u) => s + u.hp, 0) / a.u.reduce((s, u) => s + UNITS[u.t].hp, 0);
        ctx.fillStyle = '#2b2b2b'; ctx.fillRect(cx, cy + h, w, 3); ctx.fillStyle = hp > 0.6 ? '#4fa36a' : hp > 0.3 ? '#e0a526' : '#d2473b'; ctx.fillRect(cx, cy + h, w * Math.min(1, hp), 3);
        this.armyRects.push({ x: cx, y: cy, w, h: h + 3, a });
      });
      if (list.length > 4) { ctx.fillStyle = '#fff'; ctx.font = '600 10px Barlow, sans-serif'; ctx.fillText(`+${list.length - 4}`, x + 26, y + 40); }
    }
  }

  drawFx(ctx) {
    const now = Date.now(); const { S, W } = this.G; S.fx = S.fx.filter(f => now - f.at < 6000);
    for (const f of S.fx) {
      if (now < f.at) continue; const t = (now - f.at) / 1000;
      if (f.type === 'launch') {
        const a = W.provinces[f.from], b = W.provinces[f.to]; const [x0, y0] = this.toScreen(a.x, a.y), [x1, y1] = this.toScreen(b.x, b.y);
        const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - Math.hypot(x1 - x0, y1 - y0) * 0.35; const u = Math.min(1, t / 2.6);
        ctx.strokeStyle = 'rgba(255,120,60,0.5)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1); ctx.stroke(); ctx.setLineDash([]);
        const px = (1 - u) ** 2 * x0 + 2 * (1 - u) * u * mx + u * u * x1, py = (1 - u) ** 2 * y0 + 2 * (1 - u) * u * my + u * u * y1;
        if (u < 1) { ctx.beginPath(); ctx.arc(px, py, 4, 0, TAU); ctx.fillStyle = '#ffb347'; ctx.shadowColor = '#ff6a00'; ctx.shadowBlur = 14; ctx.fill(); ctx.shadowBlur = 0; }
      } else if (f.type === 'nuke') {
        const p = W.provinces[f.p]; const [x, y] = this.toScreen(p.x, p.y);
        const r = 8 + t * 45 * Math.sqrt(f.hits || 1); const al = Math.max(0, 1 - t / 6);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,230,${al})`); g.addColorStop(0.35, `rgba(255,170,60,${al * 0.8})`); g.addColorStop(1, 'rgba(255,60,20,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        ctx.strokeStyle = `rgba(255,240,200,${al * 0.7})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r * 1.3, 0, TAU); ctx.stroke();
      }
    }
    return S.fx.length > 0;
  }
}
