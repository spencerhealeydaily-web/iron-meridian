// The Frontier mode: a second map beside Earth, like a builder base (DESIGN.md "The Frontier", ROADMAP_FRONTIER.md F8).
// Switch with the planet button in the top bar. Earth keeps running while you are here, and you can ignore this for good.
// Controls follow the Earth map and Call of War: drag to pan, wheel or pinch to zoom, click a region or a force to
// select it, right-click (or the panel's Move button) to send the selected force; moving into a nation you are at peace
// with asks whether to declare war.
import { surface, hexXY, TERRAIN, BODY_KEYS } from './frontmap.js';
import * as FW from './frontwar.js';
import { PLAYER_COLOR } from './map.js';
import { sfx } from './sound.js';
import * as SC from './starcmd.js';
import { BODIES } from './cosmos.js';
import * as EG from './endgame.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const BODY_NAME = { sys: 'Solar system', deep: 'Beyond', luna: 'Moon', mars: 'Mars', belt: 'Asteroid belt', europa: 'Europa', titan: 'Titan', venus: 'Venus', ganymede: 'Ganymede', callisto: 'Callisto', enceladus: 'Enceladus' };
const RES_NAME = { ice: 'Water ice', metal: 'Metals', rare: 'Rare elements', he3: 'Helium-3', null: 'Regolith' };
// ground palettes: [low, high] RGB per body, and a tint per terrain
const PAL = {
  luna: [[78, 78, 82], [168, 166, 160]], mars: [[120, 58, 34], [206, 128, 82]], belt: [[58, 50, 44], [140, 118, 96]],
  europa: [[150, 170, 184], [232, 238, 240]], titan: [[120, 78, 30], [204, 150, 76]],
  venus: [[214, 176, 110], [252, 232, 178]], ganymede: [[96, 90, 84], [190, 184, 172]], callisto: [[58, 52, 48], [140, 128, 112]], enceladus: [[190, 210, 225], [248, 252, 255]],
};
const TINT = { plains: 0, highlands: 0.22, crater: -0.18, canyon: -0.3, ice: 0.45, sea: -0.6, rock: 0.05, clouds: 0.1 };
const SPACE = { luna: '#07090d', mars: '#0b0706', belt: '#05060a', europa: '#060a10', titan: '#0d0904', venus: '#120c05', ganymede: '#07080b', callisto: '#060607', enceladus: '#050a12' };
const PX = 34; // cache pixels per hex unit
const R = 1 / Math.sqrt(3); // pointy hex radius in hex units (hex width 1)

function hash(a, b) { let h = (a * 374761393 + b * 668265263) >>> 0; h = (h ^ (h >>> 13)) * 1274126177 >>> 0; return (h & 0xffff) / 0xffff; }
function hexPath(ctx, x, y, r) { ctx.moveTo(x, y - r); for (let i = 1; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3; ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } ctx.closePath(); }
const hexToRgb = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return [128, 128, 128]; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

export class FrontView {
  constructor(ui) {
    this.ui = ui; this.on = false; this.body = 'sys'; this.views = {}; this.sel = null; this.layers = {}; this.dirty = true;
    this.cv = $('#fmap'); this.ctx = this.cv.getContext('2d'); this.panel = $('#fpanel'); this.bar = $('#fbar');
    this.bind();
  }
  get G() { return this.ui.G; }
  get P() { return this.ui.P; }
  K() { return this.G.S.cos; }
  color(o) { return o === this.P ? PLAYER_COLOR : this.ui.map.colors[o] || '#888'; }
  // ---- mode ----
  toggle(v = !this.on) {
    this.on = v; document.body.classList.toggle('frontier', v); this.ui.close?.(); this.ui.openTab?.(null);
    if (v) { this.resize(); this.fit(); this.refresh(true); }
    $('#frontBtn')?.classList.toggle('on', v); sfx('click');
  }
  resize() { const r = this.cv.getBoundingClientRect(); const d = window.devicePixelRatio || 1; this.cv.width = Math.max(1, r.width * d); this.cv.height = Math.max(1, r.height * d); this.dpr = d; }
  fit() {
    if (this.body === 'deep') { const w = this.cv.width / this.dpr, h = this.cv.height / this.dpr; const wide = w > 760; const aw = wide ? w - 380 : w, top = wide ? 60 : 130, ah = (wide ? h : h * 0.55) - top; this.views.deep ||= { k: Math.min(aw, ah) / 900, x: aw / 2, y: top + ah / 2 }; this.view = this.views.deep; return; }
    if (this.body === 'sys') { const w = this.cv.width / this.dpr, h = this.cv.height / this.dpr; const wide = w > 760; const aw = wide ? w - 380 : w, top = wide ? 60 : 130, ah = (wide ? h : h * 0.55) - top; this.views.sys ||= { k: Math.min(aw, ah) / 640, x: aw / 2, y: top + ah / 2 }; this.view = this.views.sys; return; }
    const M = surface(this.body); const w = this.cv.width / this.dpr, h = this.cv.height / this.dpr; const wide = w > 760; const aw = wide ? w - 380 : w, top = wide ? 60 : 130, ah = (wide ? h : h * 0.55) - top;
    const mw = M.W + 0.5, mh = M.H * 0.866 + 0.3; const k = Math.max(6, Math.min(ah / mh, 2.2 * aw / mw));
    if (!this.views[this.body]) { this.views[this.body] = { k, x: (aw - mw * k) / 2, y: top + Math.max(0, (ah - mh * k) / 2) }; this.view = this.views[this.body];
      const mine = this.K()?.sites.find(s => s.b === this.body && s.o === this.P); if (mine && mw * k > aw) { const g = M.regions[mine.k]; this.view.x = aw / 2 - g.cx * k; } }
    this.view = this.views[this.body];
  }
  setBody(b) { this.body = b; this.sel = null; this.hover = null; this.fit(); this.refresh(true); }
  // ---- input ----
  bind() {
    const cv = this.cv; let drag = null, moved = false; const pts = new Map(); let pinch = null;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.offsetX, e.offsetY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: this.view.k }; } drag = { x: e.offsetX, y: e.offsetY, vx: this.view.x, vy: this.view.y, btn: e.button }; moved = false; });
    cv.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) { this.hover = this.hit(e.offsetX, e.offsetY); return; } pts.set(e.pointerId, [e.offsetX, e.offsetY]);
      if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); this.zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, pinch.k * d / pinch.d / this.view.k); moved = true; return; }
      if (!drag) return; const dx = e.offsetX - drag.x, dy = e.offsetY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) moved = true; if (moved && drag.btn === 0) { this.view.x = drag.vx + dx; this.view.y = drag.vy + dy; }
    });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!drag) return; const d = drag; drag = null; if (moved) return; if (d.btn === 2) this.order(e.offsetX, e.offsetY); else if (d.btn === 0) this.click(e.offsetX, e.offsetY); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); drag = null; pinch = null; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('wheel', e => { e.preventDefault(); this.zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
    window.addEventListener('resize', () => { if (this.on) this.resize(); });
    this.bar.addEventListener('click', e => this.act(e));
    this.panel.addEventListener('click', e => this.act(e));
    this.bar.addEventListener('change', e => { if (e.target.id === 'fother' && e.target.value) { this.setBody(e.target.value); return; } if (e.target.id === 'froe') { FW.setROE(this.G, this.P, e.target.value); this.ui.toast(FW.ROE[e.target.value].name + ': ' + FW.ROE[e.target.value].desc); this.refresh(true); } });
    window.addEventListener('keydown', e => { if (!this.on || e.target.closest?.('input,textarea,select')) return; if (e.key === 'Escape') { this.sel = null; this.refresh(true); } });
  }
  zoomAt(x, y, f) { const v = this.view; const k = Math.max(6, Math.min(160, v.k * f)); f = k / v.k; v.x = x - (x - v.x) * f; v.y = y - (y - v.y) * f; v.k = k; }
  // screen → hex region (wrapping east–west), or a force plate
  hit(sx, sy) {
    if (this.body === 'deep') { let best = null, bd = 26; for (const q of this.deepPts || []) { const d = Math.hypot(q.x - sx, q.y - sy); if (d < bd) { bd = d; best = q.st; } } return best ? { star: best } : null; }
    if (this.body === 'sys') { let best = null, bd = 22; for (const q of this.sysPts || []) { const d = Math.hypot(q.x - sx, q.y - sy); if (d < bd) { bd = d; best = q.o; } } return best ? { orb: best } : null; }
    const M = surface(this.body); const v = this.view; let x = (sx - v.x) / v.k, y = (sy - v.y) / v.k;
    for (const f of this.plates || []) if (Math.abs(sx - f.x) < f.w / 2 + 2 && Math.abs(sy - f.y) < f.h / 2 + 2) return { force: f.id, region: f.k };
    const r = Math.round(y / 0.866); if (r < 0 || r >= M.H) return null; let c = Math.round(x - (r % 2 ? 0.5 : 0)); c = ((c % M.W) + M.W) % M.W;
    const k = M.cells[r * M.W + c]; return k >= 0 ? { region: k } : null;
  }
  click(x, y) {
    const h = this.hit(x, y); const sel = this.sel;
    if (this.body === 'deep') { this.sel = h ? { star: h.star } : null; if (h) sfx('select'); this.refresh(true); return; }
    if (this.body === 'sys') { this.sel = h ? { orb: h.orb } : null; if (h) sfx('select'); this.refresh(true); return; }
    if (h?.force != null) { const a = this.K().troops.find(t => t.id === h.force); this.sel = { force: h.force, region: a?.loc }; sfx('select'); }
    else if (h) this.sel = { region: h.region, force: sel?.force != null && this.myForce(sel.force) ? sel.force : null }; else this.sel = null;
    this.refresh(true);
  }
  myForce(id) { return this.K().troops.find(t => t.id === id && t.o === this.P); }
  order(x, y) { if (this.body === 'deep') return; if (this.body === 'sys') { const h = this.hit(x, y); if (h && h.orb !== 'l5') this.flagTo(h.orb === 'leo' ? 'leo' : h.orb); return; } const h = this.hit(x, y); if (!h || this.sel?.force == null) return; this.moveTo(this.sel.force, h.region); }
  flagTo(b) { const r = SC.flagGo(this.G, this.P, b); this.ui.toast(r.msg, !r.ok); sfx(r.ok ? 'order' : 'error'); this.refresh(true); }
  moveTo(id, k) {
    const G = this.G; const why = FW.moveProblem(G, this.P, id, k);
    const go = () => { const r = FW.moveTroops(G, this.P, id, k); this.ui.toast(r.msg, !r.ok); sfx(r.ok ? 'order' : 'error'); if (r.ok) this.sel = { region: k, force: id }; this.refresh(true); };
    if (why === 'not-at-war') { const s = FW.regionSite(G, this.body, k); return this.ui.warPrompt(s.o, go); }
    go();
  }
  // ---- buttons in the bar and the panel ----
  act(e) {
    const b = e.target.closest('[data-f]'); if (!b) return; const G = this.G, P = this.P; const d = b.dataset; let r = null;
    switch (d.f) {
      case 'body': this.setBody(d.b); return;
      case 'earth': this.toggle(false); return;
      case 'commission': r = SC.commission(G, P); break;
      case 'flaggo': this.flagTo(d.b); return;
      case 'station': r = SC.buildStation(G, P, d.k, d.o); break;
      case 'surface': this.setBody(d.b); return;
      case 'probe': r = EG.launchProbe(G, P, d.s); break;
      case 'colony': r = EG.sendColony(G, P, d.s, +d.w); break;
      case 'focus': r = EG.setFocus(G, P, +d.id, d.v); break;
      case 'gate': r = EG.buildGate(G, P, d.s); break;
      case 'reunite': r = EG.reunite(G, P, +d.id); break;
      case 'ark': r = EG.launchArk(G, P); break;
      case 'space': this.toggle(false); this.ui.openTab('space'); return;
      case 'supply': r = FW.supplyRun(G, P, +d.n); break;
      case 'build': r = FW.buildHere(G, P, +d.s, d.k); break;
      case 'outpost': r = FW.foundOutpost(G, P, +d.s); this.dirty = true; break;
      case 'raise': r = FW.raise(G, P, +d.s, d.t, +(d.n || 1)); break;
      case 'force': { const a = this.K().troops.find(t => t.id === +d.id); this.sel = { force: +d.id, region: a?.loc }; if (a && a.b !== this.body) this.setBody(a.b); this.refresh(true); return; }
      case 'move': this.moveTo(+d.id, +d.k); return;
      case 'split': r = FW.splitTroops(G, P, +d.id, [d.t]); if (r.ok) this.sel = { force: this.K().troops.at(-1).id, region: this.sel?.region }; break;
      case 'stop': { const a = this.myForce(+d.id); if (a) { a.path = []; a.prog = 0; r = { ok: true, msg: 'Halted.' }; } break; }
      case 'goto': { const s = this.K().sites[+d.s]; if (s) { if (s.b !== this.body) this.setBody(s.b); this.sel = { region: s.k }; this.centerOn(s.k); this.refresh(true); } return; }
    }
    if (r) { this.ui.toast(r.msg, !r.ok); sfx(r.ok ? 'build' : 'error'); }
    this.refresh(true);
  }
  centerOn(k) { const M = surface(this.body); const g = M.regions[k]; const w = this.cv.width / this.dpr, h = this.cv.height / this.dpr; this.view.x = w / 2 - g.cx * this.view.k; this.view.y = h / 2 - g.cy * this.view.k; }
  // ---- the ground layer: terrain, owners and borders, cached per body and redrawn when ownership changes ----
  layer() {
    const b = this.body; const M = surface(b); const K = this.K(); const sig = K.sites.filter(s => s.b === b).map(s => s.o + (s.o >= 0 ? ':' + s.lvl + JSON.stringify(s.bl || {}) + (s.q ? s.q.k : '') : '')).join(',') + '|' + this.P;
    const L = this.layers[b]; if (L && L.sig === sig) return L.cv;
    const cv = L?.cv || document.createElement('canvas'); cv.width = Math.ceil((M.W + 0.5) * PX); cv.height = Math.ceil((M.H * 0.866 + 0.6) * PX); const c = cv.getContext('2d');
    c.clearRect(0, 0, cv.width, cv.height); const [lo, hi] = PAL[b]; const own = k => FW.regionSite(this.G, b, k)?.o ?? -1;
    for (let r = 0; r < M.H; r++) for (let q = 0; q < M.W; q++) {
      const k = M.cells[r * M.W + q]; if (k < 0) { if (b === 'belt' && hash(q, r) > 0.93) { const [x, y] = hexXY(q, r); c.fillStyle = 'rgba(220,220,240,.5)'; c.fillRect((x + 0.5) * PX, (y + 0.5) * PX, 1.4, 1.4); } continue; }
      const g = M.regions[k]; const n = hash(q * 7 + 3, r * 13 + 1) * 0.35 + hash(q >> 1, r >> 1) * 0.35 + 0.15 + TINT[g.t]; const t = Math.max(0, Math.min(1, n));
      let rgb = lo.map((v, i) => Math.round(v + (hi[i] - v) * t)); if (g.t === 'sea') rgb = [40, 32, 22];
      const o = own(k); if (o >= 0) { const oc = hexToRgb(this.color(o)); rgb = rgb.map((v, i) => Math.round(v * 0.55 + oc[i] * 0.45)); }
      const [x, y] = hexXY(q, r); c.beginPath(); hexPath(c, (x + 0.5) * PX, (y + 0.5) * PX, R * PX + 0.6); c.fillStyle = `rgb(${rgb})`; c.fill();
      if (g.t === 'crater' && hash(q, r * 3) > 0.7) { c.beginPath(); c.arc((x + 0.5) * PX, (y + 0.5) * PX, PX * 0.22, 0, 7); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.2; c.stroke(); }
    }
    // region borders: an edge between two hexes of different regions (thicker where owners differ)
    const nb = (q, r) => { const odd = r % 2; return [[q + 1, r, 0], [q + odd, r + 1, 1], [q - 1 + odd, r + 1, 2]]; };
    const corner = (x, y, i) => { const a = -Math.PI / 2 + i * Math.PI / 3; return [x + R * PX * Math.cos(a), y + R * PX * Math.sin(a)]; };
    const EDGE = [[1, 2], [2, 3], [3, 4]]; // shared edge corners for neighbours east, south-east, south-west
    for (let r = 0; r < M.H; r++) for (let q = 0; q < M.W; q++) {
      const k = M.cells[r * M.W + q]; const [x0, y0] = hexXY(q, r); const x = (x0 + 0.5) * PX, y = (y0 + 0.5) * PX;
      for (const [qq, rr, e] of nb(q, r)) {
        if (rr >= M.H) continue; const k2 = M.cells[rr * M.W + ((qq + M.W) % M.W)]; if (k2 === k || (k < 0 && k2 < 0)) continue; if (q === M.W - 1 && e === 0) continue;
        const [a, bb] = EDGE[e].map(i => corner(x, y, i)); const ownerEdge = k >= 0 && k2 >= 0 && own(k) !== own(k2); const coast = k < 0 || k2 < 0;
        c.beginPath(); c.moveTo(...a); c.lineTo(...bb); c.strokeStyle = ownerEdge ? 'rgba(15,12,8,.85)' : coast ? 'rgba(0,0,0,.55)' : 'rgba(20,16,10,.32)'; c.lineWidth = ownerEdge ? 2.4 : coast ? 1.6 : 1; c.stroke();
      }
    }
    // colonies: domes, towers, solar fields, mines and pads on the region's hexes, joined by roads
    for (const st of K.sites) if (st.b === b && st.o >= 0) this.colony(c, M, st);
    this.layers[b] = { sig, cv }; return cv;
  }

  colony(c, M, st) {
    const g = M.regions[st.k]; if (!g) return; const col = this.color(st.o); const cx = (g.cx + 0.5) * PX, cy = (g.cy + 0.5) * PX;
    let spots = g.hexes.map(h => { const [x, y] = hexXY(h % M.W, Math.floor(h / M.W)); return [(x + 0.5) * PX, (y + 0.5) * PX]; }).filter(([x]) => Math.abs(x - cx) < M.W * PX / 2).sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy));
    const items = []; for (const [k, n] of Object.entries(st.bl || {})) for (let j = 0; j < n; j++) items.push(k); if (st.q) items.push('build');
    let slots = spots.slice(1); let u = PX * 0.3; if (items.length + st.lvl * 2 > slots.length) { slots = slots.flatMap(([x, y]) => [[x - PX * 0.2, y - PX * 0.1], [x + PX * 0.2, y + PX * 0.12]]); u = PX * 0.2; } spots = [spots[0], ...slots];
    const place = slots.slice(0, items.length).map((p, j) => [items[j], p]);
    // roads first, under everything
    c.strokeStyle = 'rgba(40,36,30,.55)'; c.lineWidth = 2.2; for (const [, [x, y]] of place) { c.beginPath(); c.moveTo(cx, cy); c.lineTo(x, y); c.stroke(); } c.strokeStyle = 'rgba(210,200,180,.35)'; c.lineWidth = 0.8; for (const [, [x, y]] of place) { c.beginPath(); c.moveTo(cx, cy); c.lineTo(x, y); c.stroke(); }
    // solar fields around the centre grow with the settlement
    for (let j = 0; j < st.lvl * 2; j++) { const [x, y] = spots[1 + items.length + j] || []; if (x == null) break; c.save(); c.translate(x, y); c.rotate(-0.3); for (let r = -1; r <= 1; r++) { c.fillStyle = '#1d2c4a'; c.fillRect(-u * 1.1, r * u * 0.55 - u * 0.2, u * 2.2, u * 0.4); c.fillStyle = 'rgba(140,180,255,.35)'; c.fillRect(-u * 1.1, r * u * 0.55 - u * 0.2, u * 2.2, u * 0.08); } c.restore(); }
    const dome = (x, y, r) => { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + r * 0.15, y + r * 0.35, r * 1.05, r * 0.45, 0, 0, 7); c.fill(); const gg = c.createRadialGradient(x - r * 0.35, y - r * 0.5, r * 0.1, x, y, r); gg.addColorStop(0, 'rgba(255,255,255,.95)'); gg.addColorStop(0.5, 'rgba(190,220,235,.85)'); gg.addColorStop(1, 'rgba(90,120,140,.9)'); c.fillStyle = gg; c.beginPath(); c.arc(x, y, r, Math.PI, 0); c.ellipse(x, y, r, r * 0.35, 0, 0, Math.PI); c.fill(); c.strokeStyle = col; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y, r, r * 0.35, 0, 0, Math.PI); c.stroke(); };
    const lights = (x, y, n, r) => { for (let j = 0; j < n; j++) { c.fillStyle = 'rgba(255,214,120,.9)'; c.fillRect(x + (hash(j, x | 0) - 0.5) * r, y + (hash(j, y | 0) - 0.5) * r * 0.6, 1.2, 1.2); } };
    // the settlement itself
    if (st.lvl >= 3) { for (const [dx, h] of [[-u * 1.2, u * 2.4], [0, u * 3.4], [u * 1.1, u * 2]]) { c.fillStyle = '#2a2e36'; c.fillRect(cx + dx - u * 0.4, cy - h, u * 0.8, h); c.fillStyle = col; c.fillRect(cx + dx - u * 0.4, cy - h, u * 0.8, u * 0.25); for (let w = 0; w < h / 4; w++) if (hash(w, dx | 0) > 0.4) { c.fillStyle = 'rgba(255,220,140,.9)'; c.fillRect(cx + dx - u * 0.25 + (w % 2) * u * 0.3, cy - h + u * 0.4 + w * 3.5, 1.5, 1.5); } } dome(cx - u * 1.6, cy + u * 0.4, u * 0.9); dome(cx + u * 1.7, cy + u * 0.3, u * 0.8); }
    else if (st.lvl === 2) { dome(cx - u * 0.8, cy + u * 0.2, u * 0.9); dome(cx + u * 0.9, cy + u * 0.3, u * 0.75); dome(cx, cy - u * 0.4, u * 1.1); lights(cx, cy, 6, u * 3); }
    else { dome(cx, cy, u * 1.0); c.strokeStyle = '#bbb'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx + u * 1.2, cy + u * 0.3); c.lineTo(cx + u * 1.2, cy - u * 1.4); c.stroke(); c.fillStyle = col; c.fillRect(cx + u * 1.2, cy - u * 1.4, u * 0.7, u * 0.45); }
    for (const [k, [x, y]] of place) this.struct(c, k, x, y, u, col, dome);
  }
  struct(c, k, x, y, u, col, dome) {
    c.save(); c.lineWidth = 1.2;
    switch (k) {
      case 'hab': dome(x - u * 0.6, y, u * 0.65); dome(x + u * 0.6, y, u * 0.65); c.fillStyle = '#c8ccd0'; c.fillRect(x - u * 0.1, y - u * 0.15, u * 0.2, u * 0.25); break;
      case 'mine': c.fillStyle = 'rgba(20,16,12,.75)'; c.beginPath(); c.ellipse(x, y + u * 0.2, u * 1.1, u * 0.5, 0, 0, 7); c.fill(); c.strokeStyle = '#d9b44a'; c.beginPath(); c.moveTo(x - u * 0.6, y + u * 0.2); c.lineTo(x, y - u * 1.2); c.lineTo(x + u * 0.6, y + u * 0.2); c.moveTo(x - u * 0.35, y - u * 0.4); c.lineTo(x + u * 0.35, y - u * 0.4); c.stroke(); c.fillStyle = '#8a8580'; c.fillRect(x + u * 0.7, y - u * 0.1, u * 0.7, u * 0.4); break;
      case 'ice': c.fillStyle = '#5fa8d8'; c.fillRect(x - u * 0.9, y - u * 0.8, u * 0.8, u * 1.2); c.fillStyle = '#bfe4ff'; c.fillRect(x - u * 0.9, y - u * 0.8, u * 0.8, u * 0.2); c.strokeStyle = '#ddd'; c.beginPath(); c.moveTo(x + u * 0.4, y + u * 0.4); c.lineTo(x + u * 0.4, y - u * 1.3); c.moveTo(x + u * 0.1, y - u * 1.3); c.lineTo(x + u * 0.7, y - u * 1.3); c.stroke(); break;
      case 'he3': c.fillStyle = 'rgba(200,190,170,.35)'; c.beginPath(); c.ellipse(x - u * 1.1, y + u * 0.2, u * 0.9, u * 0.3, 0, 0, 7); c.fill(); c.fillStyle = '#d6a43c'; c.fillRect(x - u * 0.6, y - u * 0.5, u * 1.2, u * 0.7); c.fillStyle = '#333'; c.fillRect(x - u * 0.7, y + u * 0.2, u * 1.4, u * 0.25); break;
      case 'fab': c.fillStyle = '#4a4f58'; c.fillRect(x - u, y - u * 0.5, u * 2, u); c.fillStyle = '#6b717c'; for (let j = 0; j < 3; j++) { c.beginPath(); c.moveTo(x - u + j * u * 0.67, y - u * 0.5); c.lineTo(x - u + j * u * 0.67 + u * 0.33, y - u * 0.95); c.lineTo(x - u + (j + 1) * u * 0.67, y - u * 0.5); c.fill(); } c.fillStyle = col; c.fillRect(x - u, y + u * 0.3, u * 2, u * 0.2); c.fillStyle = 'rgba(255,170,80,.9)'; c.fillRect(x - u * 0.2, y - u * 0.1, u * 0.4, u * 0.3); break;
      case 'pad': c.fillStyle = '#5a5c60'; c.beginPath(); c.arc(x, y, u * 1.05, 0, 7); c.fill(); c.strokeStyle = '#e8d070'; c.beginPath(); c.arc(x, y, u * 0.75, 0, 7); c.stroke(); c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(x - u * 0.3, y - u * 0.35); c.lineTo(x - u * 0.3, y + u * 0.35); c.moveTo(x + u * 0.3, y - u * 0.35); c.lineTo(x + u * 0.3, y + u * 0.35); c.moveTo(x - u * 0.3, y); c.lineTo(x + u * 0.3, y); c.stroke(); break;
      case 'relay': c.strokeStyle = '#ccc'; c.beginPath(); c.moveTo(x, y + u * 0.5); c.lineTo(x, y - u * 1.4); c.moveTo(x - u * 0.4, y + u * 0.5); c.lineTo(x, y - u * 0.6); c.lineTo(x + u * 0.4, y + u * 0.5); c.stroke(); c.fillStyle = '#e6e6e6'; c.beginPath(); c.arc(x + u * 0.35, y - u * 1.1, u * 0.45, Math.PI * 0.6, Math.PI * 1.6); c.fill(); c.fillStyle = '#ff5a46'; c.fillRect(x - 1, y - u * 1.5, 2, 2); break;
      case 'def': c.fillStyle = '#3c4048'; c.beginPath(); c.arc(x, y, u * 0.75, 0, 7); c.fill(); c.strokeStyle = col; c.stroke(); c.strokeStyle = '#9aa0a8'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + u * 1.1, y - u * 0.7); c.stroke(); break;
      case 'build': c.strokeStyle = '#e8b84a'; c.lineWidth = 1; for (let j = -1; j <= 1; j++) { c.beginPath(); c.moveTo(x + j * u * 0.5, y + u * 0.5); c.lineTo(x + j * u * 0.5, y - u * 0.8); c.stroke(); } c.beginPath(); c.moveTo(x - u * 0.5, y - u * 0.2); c.lineTo(x + u * 0.5, y - u * 0.2); c.moveTo(x - u * 0.5, y + u * 0.3); c.lineTo(x + u * 0.5, y - u * 0.8); c.stroke(); break;
    }
    c.restore();
  }
  // ---- per frame ----
  draw(now) {
    if (!this.on || !this.view) return; const G = this.G; const K = this.K(); const ctx = this.ctx; const d = this.dpr; const W = this.cv.width / d, H = this.cv.height / d; const v = this.view; const b = this.body; const M = b === 'sys' || b === 'deep' ? null : surface(b);
    ctx.setTransform(d, 0, 0, d, 0, 0); if (b === 'sys') return this.drawSys(now, W, H); if (b === 'deep') return this.drawDeep(now, W, H); ctx.fillStyle = SPACE[b]; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { ctx.fillStyle = `rgba(255,255,255,${0.15 + hash(i, 9) * 0.5})`; ctx.fillRect(hash(i, 1) * W, hash(i, 2) * H, 1.2, 1.2); }
    if (!K?.troops) return;
    const L = this.layer(); const mw = (M.W) * v.k; const s = v.k / PX;
    // draw the ground three times across so the surface wraps east–west like a globe
    for (const off of [-2 * mw, -mw, 0, mw, 2 * mw]) { const x = v.x + off - 0.5 * v.k; if (x + L.width * s < 0 || x > W) continue; ctx.drawImage(L, x, v.y - 0.5 * v.k, L.width * s, L.height * s); }
    const sx = (gx, gy) => { let x = v.x + gx * v.k, y = v.y + gy * v.k; while (x < W / 2 - mw / 2) x += mw; while (x > W / 2 + mw / 2) x -= mw; return [x, y]; };
    // selection and hover
    const ring = (k, col, w) => { const g = M.regions[k]; if (!g) return; ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; for (const hidx of g.hexes) { const [hx, hy] = hexXY(hidx % M.W, Math.floor(hidx / M.W)); const [x, y] = sx(hx, hy); ctx.beginPath(); hexPath(ctx, x, y, R * v.k * 0.82); ctx.stroke(); } ctx.restore(); };
    if (this.hover?.region != null && this.hover.region !== this.sel?.region) ring(this.hover.region, 'rgba(255,255,255,.18)', 1);
    if (this.sel?.region != null) ring(this.sel.region, 'rgba(255,240,200,.55)', 1.5);
    // labels
    const big = v.k > 15; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const g of M.regions) {
      const st = FW.regionSite(G, b, g.k); const [x, y] = sx(g.cx, g.cy); if (x < -80 || x > W + 80 || y < -40 || y > H + 40) continue;
      if (big || g.res) { ctx.font = `600 ${Math.max(9, Math.min(13, v.k * 0.42))}px "Barlow Condensed",sans-serif`; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillText(g.name, x + 1, y - v.k * 0.55 + 1); ctx.fillStyle = 'rgba(255,248,230,.9)'; ctx.fillText(g.name, x, y - v.k * 0.55); }
      if (st && st.o >= 0) { // settlement pip: level and buildings
        ctx.fillStyle = this.color(st.o); ctx.strokeStyle = '#111'; ctx.lineWidth = 1; ctx.beginPath(); ctx.rect(x - 4, y + v.k * 0.1 - 4, 8, 8); ctx.fill(); ctx.stroke();
        if (st.q) { ctx.strokeStyle = '#ffd36b'; ctx.beginPath(); ctx.arc(x, y + v.k * 0.1, 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.05, 1 - (st.q.done - G.S.t) / (FW.FBLD[st.q.k].days * 24))); ctx.stroke(); }
      }
      if (g.res && v.k > 10 && !(st && st.o >= 0)) { ctx.font = `700 ${Math.max(8, v.k * 0.3)}px "Barlow Condensed",sans-serif`; ctx.fillStyle = 'rgba(255,214,120,.85)'; ctx.fillText(({ ice: 'ICE', metal: 'METAL', rare: 'RARE', he3: 'He-3' })[g.res], x, y + v.k * 0.55); }
    }
    // forces: plates with a short type code and size; paths for moving ones
    this.plates = []; const byLoc = new Map();
    for (const a of K.troops) { if (a.b !== b) continue; const l = byLoc.get(a.loc) || []; l.push(a); byLoc.set(a.loc, l); }
    for (const [k, list] of byLoc) list.forEach((a, i) => {
      const g = M.regions[k]; let [x, y] = sx(g.cx, g.cy); x += (i - (list.length - 1) / 2) * 34; y += v.k * 0.1 - 18;
      if (a.path.length) { const nx = M.regions[a.path[0]]; const [px, py] = sx(nx.cx, nx.cy); x += (px - x) * a.prog * 0.8; y += (py - y + v.k * 0.1 - 18) * a.prog * 0.8;
        ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = a.o === this.P ? 'rgba(255,240,170,.8)' : 'rgba(255,120,100,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y); for (const p of a.path) { const [qx, qy] = sx(M.regions[p].cx, M.regions[p].cy); ctx.lineTo(qx, qy + v.k * 0.1 - 18); } ctx.stroke(); ctx.restore(); }
      const top = this.mainType(a); const txt = `${FW.FUNITS[top].short} ${a.u.length}`; ctx.font = '700 11px "Barlow Condensed",sans-serif'; const w = ctx.measureText(txt).width + 12, h = 17;
      const sel = this.sel?.force === a.id; const fight = this.fighting(a);
      ctx.fillStyle = this.color(a.o); ctx.strokeStyle = sel ? '#fff6c8' : fight ? '#ff5a46' : '#0c0c0c'; ctx.lineWidth = sel || fight ? 2.2 : 1.2; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 4); ctx.fill(); ctx.stroke();
      const hp = a.u.reduce((t, u) => t + u.hp / FW.FUNITS[u.t].hp, 0) / a.u.length; ctx.fillStyle = '#111'; ctx.fillRect(x - w / 2 + 2, y + h / 2 - 3, w - 4, 2); ctx.fillStyle = hp > 0.6 ? '#7fd36a' : hp > 0.3 ? '#e8b84a' : '#e0553f'; ctx.fillRect(x - w / 2 + 2, y + h / 2 - 3, (w - 4) * hp, 2);
      ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 2; ctx.fillText(txt, x, y - 1); ctx.shadowBlur = 0;
      if (fight && Math.floor(now / 300) % 2) { ctx.fillStyle = '#ff7a5c'; ctx.beginPath(); ctx.arc(x + w / 2, y - h / 2, 3, 0, 7); ctx.fill(); }
      this.plates.push({ id: a.id, k: a.loc, x, y, w, h });
    });
  }
  mainType(a) { const n = {}; for (const u of a.u) n[u.t] = (n[u.t] || 0) + 1; const order = ['frame', 'crew', 'rail', 'swarm', 'rover', 'pdl', 'node']; return order.filter(t => n[t]).sort((x, y) => n[y] - n[x])[0] || a.u[0].t; }
  fighting(a) { const G = this.G; return this.K().troops.some(t => t !== a && t.b === a.b && t.loc === a.loc && G.atWar(a.o, t.o)) || (() => { const s = FW.regionSite(G, a.b, a.loc); return s && s.o >= 0 && s.o !== a.o && G.atWar(a.o, s.o); })(); }
  // ---- HUD and panel (refreshed with the rest of the UI, twice a second) ----
  refresh(force) {
    if (!this.on) return; const now = performance.now(); if (!force && now - (this._rt || 0) < 900) return; this._rt = now;
    const G = this.G, P = this.P; const K = this.K(); if (!K?.troops) { this.bar.innerHTML = `<button data-f="earth" class="fback">← Earth</button><span class="fnote">The Frontier opens when your space programme begins.</span>`; this.panel.innerHTML = ''; return; }
    const r = FW.fres(G, P); const room = FW.crewRoom(G, P), used = FW.crewUsed(G, P); const roe = FW.roeOf(G, P); const pad = K.sites.some(s => s.o === P && s.bl?.pad);
    const MAIN = ['luna', 'mars', 'belt']; const OTHER = BODY_KEYS.filter(b => !MAIN.includes(b));
    const tab = b => { const mine = K.sites.filter(s => s.b === b && s.o === P).length; const tot = K.sites.filter(s => s.b === b).length; const held = K.sites.filter(s => s.b === b && s.o >= 0).length; return `<button data-f="body" data-b="${b}" class="${b === this.body ? 'on' : ''}" title="${held} of ${tot} regions claimed by someone">${b === 'belt' ? 'Belt' : BODY_NAME[b]}${mine ? ` <b>${mine}</b>` : ''}</button>`; };
    const tabs = `<button data-f="body" data-b="sys" class="${this.body === 'sys' ? 'on' : ''}" title="The solar system: your flagship, fleets and stations">☉ System</button>` + MAIN.map(tab).join('') + `<select id="fother" class="${OTHER.includes(this.body) ? 'on' : ''}" title="The outer worlds and Venus"><option value="">More worlds…</option>${OTHER.map(b => { const mine = K.sites.filter(s => s.b === b && s.o === P).length; return `<option value="${b}" ${b === this.body ? 'selected' : ''}>${BODY_NAME[b]}${mine ? ` (${mine})` : ''}</option>`; }).join('')}</select>` + `<button data-f="body" data-b="deep" class="${this.body === 'deep' ? 'on' : ''}" title="Other stars and other universes">✧ Beyond</button>`;
    if (!['froe', 'fother'].includes(document.activeElement?.id)) this.bar.innerHTML = `<button data-f="earth" class="fback" title="Back to Earth (the Frontier keeps running)">← Earth</button><div class="fbodies">${tabs}</div>
      <div class="fres"><span title="Materials: build, found outposts, make units">⛏ <b>${Math.round(r.mat)}</b></span><span title="Water ice: life support for crews (½ a day each)">💧 <b>${Math.round(r.ice)}</b></span><span title="Crew in service / room in habitats">👤 <b>${used}</b>/${used + Math.max(0, room)}</span></div>
      <span class="fsup">${pad ? `<button data-f="supply" data-n="1" title="$1B from Earth: 12 materials, 6 ice">Supply $1B</button><button data-f="supply" data-n="5" title="$5B: 60 materials, 30 ice">$5B</button>` : `<span class="fnote" title="Build a landing pad in one of your regions">No landing pad</span>`}</span>
      ${this.flagChip()}<label class="froe" title="Who decides when machines fire">ROE <select id="froe">${Object.entries(FW.ROE).map(([k, x]) => `<option value="${k}" ${k === roe ? 'selected' : ''}>${x.name}</option>`).join('')}</select></label>`;
    this.panel.innerHTML = this.panelHTML();
  }
  panelHTML() {
    if (this.body === 'sys') return this.sysHTML();
    if (this.body === 'deep') return this.deepHTML();
    const G = this.G, P = this.P, K = this.K(), b = this.body, M = surface(b); const sel = this.sel;
    const myAll = K.troops.filter(t => t.o === P);
    const forceRow = a => `<div class="nl" data-f="force" data-id="${a.id}"><i style="background:${this.color(a.o)}"></i><span>${a.o === P ? '' : esc(this.ui.nmOf?.(a.o) || G.W.countries[G.W.codes[a.o]].name) + ' · '}${a.u.length} unit${a.u.length > 1 ? 's' : ''} · ${esc(FW.FUNITS[this.mainType(a)].name)}</span><span class="note">${this.fighting(a) ? 'fighting' : a.path.length ? '→ ' + esc(M.regions[a.path.at(-1)]?.name || '') : 'holding'}</span></div>`;
    if (sel?.force != null) { const a = K.troops.find(t => t.id === sel.force); if (!a) { this.sel = null; return this.panelHTML(); } return this.forceHTML(a) + (a.b === b ? `<div class="fsplit"></div>` + this.regionHTML(sel.region ?? a.loc) : ''); }
    if (sel?.region != null) return this.regionHTML(sel.region);
    // overview of this body
    const mine = K.sites.filter(s => s.b === b && s.o === P); const others = {}; for (const s of K.sites) if (s.b === b && s.o >= 0 && s.o !== P) others[s.o] = (others[s.o] || 0) + 1;
    let h = `<h3>${BODY_NAME[b]}</h3>`;
    if (!K.sites.some(s => s.o === P)) h += `<p class="fnote">You have no foothold anywhere yet. Research the space branch, build a spaceport and settler transports in the <b>Space</b> tab, and colonize a site; your first outpost on a world comes with a landing pad and starter supplies.</p><button data-f="space">Open the Space tab</button>`;
    else if (!mine.length) h += `<p class="fnote">No regions here yet. Land settlers on ${BODY_NAME[b]} from the Space tab, or march crews over from a neighbouring region of ours.</p><button data-f="space">Open the Space tab</button>`;
    h += `<div class="sec"><div class="row"><span>Your regions here</span><b>${mine.length} of ${M.regions.length}</b></div>${Object.entries(others).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([o, n]) => `<div class="row"><span><i class="sw" style="background:${this.color(+o)}"></i>${esc(G.W.countries[G.W.codes[o]].name)}</span><span>${n}</span></div>`).join('')}</div>`;
    if (mine.length) h += `<div class="sec"><b>Your settlements</b>${mine.map(s => `<div class="nl" data-f="goto" data-s="${s.id}"><span>${esc(s.name)}</span><span class="note">${s.q ? 'building ' + FW.FBLD[s.q.k].name.toLowerCase() : Object.entries(s.bl || {}).filter(([, n]) => n).map(([k, n]) => FW.FBLD[k].name.split(' ')[0] + (n > 1 ? '×' + n : '')).join(', ') || 'bare'}</span></div>`).join('')}</div>`;
    const here = myAll.filter(t => t.b === b); if (here.length) h += `<div class="sec"><b>Your forces</b>${here.map(forceRow).join('')}</div>`;
    h += `<p class="fhint">Click a region or force. With a force selected, right-click a region to move or attack. Only crews (and, after superintelligence, assault frames) can take and hold ground.</p>`;
    return h;
  }
  regionHTML(k) {
    const G = this.G, P = this.P, K = this.K(), b = this.body, M = surface(b); const g = M.regions[k]; const s = FW.regionSite(G, b, k); const r = FW.fres(G, P);
    let h = `<h3>${esc(g.name)}</h3><div class="sub">${TERRAIN[g.t].name} · ${RES_NAME[g.res]} · defence ×${TERRAIN[g.t].def}</div>`;
    const owner = s?.o ?? -1; h += `<div class="sec"><div class="row"><span>Held by</span><b>${owner < 0 ? 'no one' : owner === P ? 'us' : esc(G.W.countries[G.W.codes[owner]].name)}</b></div>${owner >= 0 ? `<div class="row"><span>Garrison strength</span><span>${Math.round(s.def)}</span></div><div class="row"><span>Settlers</span><span>${Math.round(s.pop)}k</span></div>` : ''}</div>`;
    const sel = this.sel?.force != null ? this.myForce(this.sel.force) : null;
    if (sel && sel.loc !== k && sel.b === b) { const why = FW.moveProblem(G, P, sel.id, k); h += `<button class="${why === 'not-at-war' ? 'btn-red' : 'btn-go'}" data-f="move" data-id="${sel.id}" data-k="${k}" ${why && why !== 'not-at-war' ? `disabled title="${esc(why)}"` : ''}>${why === 'not-at-war' ? 'Attack (declare war)…' : owner >= 0 && owner !== P && G.atWar(P, owner) ? 'Attack with selected force' : 'Move selected force here'}</button>`; }
    if (s && owner === P) {
      h += `<div class="sec"><b>Buildings</b>${s.q ? `<div class="row"><span>Building ${FW.FBLD[s.q.k].name}</span><span>${Math.max(0, Math.ceil((s.q.done - G.S.t) / 24))} days</span></div>` : ''}<div class="fgrid">`;
      for (const [bk, B] of Object.entries(FW.FBLD)) { if (bk === 'he3' && s.r !== 'he3') continue; const why = FW.buildProblem(G, P, s.id, bk); h += `<button data-f="build" data-s="${s.id}" data-k="${bk}" ${why ? `disabled` : ''} title="${esc(B.desc)}${why ? ' — ' + esc(why) : ''}">${B.name} <span class="c">${s.bl[bk] || 0}/3 · ${B.mat}⛏</span></button>`; }
      h += `</div></div>`;
      if (s.bl.fab) { h += `<div class="sec"><b>Raise forces</b><div class="fgrid">`; for (const [t, U] of Object.entries(FW.FUNITS)) { const why = FW.unitProblem(G, P, s.id, t); if (why === 'Needs research') { h += `<button disabled title="${esc(U.desc)} — needs research">${U.name} <span class="c">locked</span></button>`; continue; } h += `<button data-f="raise" data-s="${s.id}" data-t="${t}" ${why ? 'disabled' : ''} title="${esc(U.desc)}${why ? ' — ' + esc(why) : ''}">${U.name} <span class="c">${U.mat}⛏${U.money ? ` $${U.money}B` : ''}${U.crew ? ' 👤' : ''}</span></button>`; } h += `</div></div>`; }
      else h += `<p class="fnote">Build a fabricator here to raise forces.</p>`;
    } else if (s && owner < 0) { const why = FW.outpostProblem(G, P, s.id); h += `<button class="btn-go" data-f="outpost" data-s="${s.id}" ${why ? `disabled title="${esc(why)}"` : ''}>Found an outpost (${FW.OUTPOST_MAT}⛏)</button>${why ? `<div class="fnote">${esc(why)}</div>` : ''}`; void r; }
    const here = K.troops.filter(t => t.b === b && t.loc === k); if (here.length) h += `<div class="sec"><b>Forces here</b>${here.map(a => `<div class="nl" data-f="force" data-id="${a.id}"><i style="background:${this.color(a.o)}"></i><span>${a.o === P ? 'Ours' : esc(G.W.countries[G.W.codes[a.o]].name)} · ${a.u.length} unit${a.u.length > 1 ? 's' : ''}</span><span class="note">${this.fighting(a) ? 'fighting' : a.path.length ? 'moving' : 'holding'}</span></div>`).join('')}</div>`;
    h += `<div class="fnote">Next to: ${g.adj.map(x => esc(M.regions[x].name)).join(', ')}</div>`;
    return h;
  }
  forceHTML(a) {
    const G = this.G, P = this.P, M = surface(a.b); const mine = a.o === P; const n = {}; for (const u of a.u) (n[u.t] ||= []).push(u);
    let h = `<h3>${mine ? 'Our force' : esc(G.W.countries[G.W.codes[a.o]].name) + ' force'}</h3><div class="sub">at ${esc(M.regions[a.loc].name)}${a.path.length ? ' → ' + esc(M.regions[a.path.at(-1)].name) : ''}${this.fighting(a) ? ' · <b style="color:var(--red)">in battle</b>' : ''}</div><div class="sec">`;
    for (const [t, us] of Object.entries(n)) { const U = FW.FUNITS[t]; const hp = Math.round(us.reduce((s, u) => s + u.hp, 0) / (us.length * U.hp) * 100); h += `<div class="row"><span title="${esc(U.desc)}">${us.length} × ${U.name}</span><span>${hp}%${mine && Object.keys(n).length > 1 ? ` <button class="mini" data-f="split" data-id="${a.id}" data-t="${t}" title="Split these off into their own force">split</button>` : ''}</span></div>`; }
    h += `</div>`;
    if (mine) { const hold = a.u.some(u => FW.FUNITS[u.t].hold); h += `<p class="fhint">Right-click a region to move${hold ? ' or take it' : ''}. ${hold ? '' : 'Machines alone cannot take ground: add crews or assault frames.'}</p>${a.path.length ? `<button data-f="stop" data-id="${a.id}">Halt</button>` : ''}`; }
    return h;
  }

  // ---- the solar system: flagship, fleets, stations (not to scale; planets move with game time) ----
  sysPos(o, t) {
    const day = t / 24; const P = (r, per, off) => { const a = off + 2 * Math.PI * day / per; return [Math.cos(a) * r, Math.sin(a) * r * 0.62]; };
    const E = P(110, 365, 0.4), J = P(340, 4333, 2.2), Sa = P(425, 10759, 4.1); const moon = (c, r, per, off) => { const [x, y] = P(r, per, off); return [c[0] + x, c[1] + y]; };
    switch (o) { case 'earth': case 'leo': return E; case 'luna': return moon(E, 38, 27.3, 1); case 'l5': { const a = 1 + 2 * Math.PI * day / 27.3 - Math.PI / 3; return [E[0] + Math.cos(a) * 38, E[1] + Math.sin(a) * 38 * 0.62]; }
      case 'venus': return P(72, 225, 2.6); case 'ganymede': return moon(J, 27, 7.15, 1); case 'callisto': return moon(J, 36, 16.7, 3); case 'enceladus': return moon(Sa, 12, 1.37, 0.5);
      case 'mars': return P(165, 687, 1.3); case 'belt': return P(245, 1680, 5.2); case 'jupiter': return J; case 'europa': return moon(J, 18, 3.55, 0); case 'saturn': return Sa; case 'titan': return moon(Sa, 20, 15.9, 2); case 'sun': return [0, 0]; }
    return [0, 0];
  }
  drawSys(now, W, H) {
    const G = this.G, P = this.P, K = this.K(), ctx = this.ctx, v = this.view; const t = G.S.t + (this.ui.map?.frac || 0); const f = SC.flagOf(G, P);
    ctx.fillStyle = '#03050a'; ctx.fillRect(0, 0, W, H);
    // stars drift while the flagship is under way: the voyage is felt, not skipped
    const drift = f?.dest ? now * 0.004 : 0; for (let i = 0; i < 220; i++) { const z = 0.3 + hash(i, 4) * 0.7; const x = ((hash(i, 1) * W - drift * z * 6) % W + W) % W; ctx.fillStyle = `rgba(${200 + hash(i, 5) * 55 | 0},${210 + hash(i, 6) * 45 | 0},255,${0.15 + z * 0.55})`; ctx.fillRect(x, hash(i, 2) * H, z * 1.6, z * 1.6); }
    const sp = o => { const [x, y] = this.sysPos(o, t); return [v.x + x * v.k, v.y + y * v.k]; };
    // orbits
    ctx.lineWidth = 1; for (const [r, a] of [[72, 0.14], [110, 0.18], [165, 0.16], [340, 0.12], [425, 0.1]]) { ctx.strokeStyle = `rgba(160,190,230,${a})`; ctx.beginPath(); ctx.ellipse(v.x, v.y, r * v.k, r * 0.62 * v.k, 0, 0, 7); ctx.stroke(); }
    for (let i = 0; i < 260; i++) { const a = hash(i, 11) * 6.283 + t / 24 / 1680 * 6.283, r = 230 + hash(i, 12) * 32; ctx.fillStyle = 'rgba(190,170,140,.45)'; ctx.fillRect(v.x + Math.cos(a) * r * v.k, v.y + Math.sin(a) * r * 0.62 * v.k, 1.3, 1.3); }
    // the sun
    const g = ctx.createRadialGradient(v.x, v.y, 0, v.x, v.y, 46 * v.k); g.addColorStop(0, '#fff6d0'); g.addColorStop(0.25, '#ffcf5a'); g.addColorStop(1, 'rgba(255,140,40,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(v.x, v.y, 46 * v.k, 0, 7); ctx.fill();
    const planet = (o, r, c1, c2, label, ring, side) => { const [x, y] = sp(o); const R2 = Math.max(3, r * v.k); const gg = ctx.createRadialGradient(x - R2 * 0.4, y - R2 * 0.4, R2 * 0.1, x, y, R2); gg.addColorStop(0, c1); gg.addColorStop(1, c2); if (ring) { ctx.strokeStyle = 'rgba(220,200,150,.6)'; ctx.lineWidth = Math.max(1, R2 * 0.25); ctx.beginPath(); ctx.ellipse(x, y, R2 * 2, R2 * 0.6, -0.3, 0, 7); ctx.stroke(); } ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, R2, 0, 7); ctx.fill(); if (label) { ctx.font = `600 ${side ? 11 : 12}px "Barlow Condensed",sans-serif`; ctx.textAlign = side ? 'left' : 'center'; ctx.fillStyle = side ? 'rgba(200,210,225,.75)' : 'rgba(230,235,245,.9)'; if (side) ctx.fillText(label, x + R2 + 4, y + 4); else if (o === 'earth') ctx.fillText(label, x, y - R2 - 5); else ctx.fillText(label, x, y + R2 + 13); } return [x, y, R2]; };
    this.sysPts = [];
    const pts = { leo: planet('earth', 7, '#9fd0ff', '#1d4f8f', 'Earth'), luna: planet('luna', 3, '#eee', '#777', 'Moon', false, true), mars: planet('mars', 5, '#f0a070', '#8a3a1c', 'Mars'), belt: planet('belt', 3, '#d8c8a8', '#6a5a48', 'Ceres · the belt') };
    planet('jupiter', 16, '#f0dcc0', '#9a6a40', 'Jupiter'); pts.europa = planet('europa', 2.5, '#fff', '#a9b8c4', 'Europa', false, true); planet('saturn', 13, '#f4e2b0', '#a4884c', 'Saturn', true); pts.titan = planet('titan', 3, '#f0c070', '#8a5a20', 'Titan', false, true);
    pts.venus = planet('venus', 5, '#fff2c8', '#c8a050', 'Venus'); pts.ganymede = planet('ganymede', 2.6, '#ddd', '#777', 'Ganymede', false, true); pts.callisto = planet('callisto', 2.4, '#aaa', '#444', 'Callisto', false, true); pts.enceladus = planet('enceladus', 2, '#fff', '#bcd', 'Enceladus', false, true);
    { const [x, y] = sp('l5'); ctx.strokeStyle = 'rgba(150,220,255,.5)'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.font = '600 10px "Barlow Condensed",sans-serif'; ctx.fillStyle = 'rgba(150,220,255,.7)'; ctx.textAlign = 'center'; ctx.fillText('L5', x, y - 8); pts.l5 = [x, y, 5]; }
    for (const [o, [x, y, r]] of Object.entries(pts)) { this.sysPts.push({ o, x, y }); // who holds ground there: arcs in each owner's colour
      const b = o === 'leo' || o === 'l5' ? null : o; if (b) { const own = {}; let n = 0; for (const q of K.sites) if (q.b === b) { n++; if (q.o >= 0) own[q.o] = (own[q.o] || 0) + 1; } let a0 = -Math.PI / 2; for (const [oo, c] of Object.entries(own).sort((a, c2) => (+c2[0] === P) - (+a[0] === P))) { const a1 = a0 + Math.PI * 2 * c / n; ctx.strokeStyle = this.color(+oo); ctx.lineWidth = +oo === P ? 3 : 2; ctx.beginPath(); ctx.arc(x, y, r + 5, a0, a1); ctx.stroke(); a0 = a1; } }
      if (this.sel?.orb === o) { ctx.strokeStyle = '#fff6c8'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, r + 10, 0, 7); ctx.stroke(); } }
    // stations: rotating rings and cylinders near their orbit
    for (const st of K.stations || []) { const [x0, y0] = sp(st.at === 'leo' ? 'earth' : st.at); const a = st.ang + t / 24 * 0.3; const x = x0 + Math.cos(a) * (st.at === 'l5' ? 0 : 14), y = y0 + Math.sin(a) * (st.at === 'l5' ? 0 : 9);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a * 2); ctx.globalAlpha = st.open ? 1 : 0.5; ctx.strokeStyle = this.color(st.o); ctx.lineWidth = 1.6;
      if (st.k === 'ring') { ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.2, 0, 0, 7); ctx.stroke(); } else { ctx.fillStyle = '#cfd8e0'; ctx.fillRect(-7, -2.2, 14, 4.4); ctx.strokeRect(-7, -2.2, 14, 4.4); ctx.fillStyle = 'rgba(120,200,120,.8)'; ctx.fillRect(-5, -0.8, 10, 1.6); } ctx.restore(); }
    // fleets under way, and the flagships
    for (const fl of K.fleets || []) { if (!fl.dest) continue; const [ax, ay] = sp(fl.at === 'leo' ? 'earth' : fl.at), [bx, by] = sp(fl.dest === 'leo' ? 'earth' : fl.dest); const q = Math.max(0, Math.min(1, (t - fl.t0) / Math.max(1, fl.eta - fl.t0))); ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.fillStyle = this.color(fl.o); ctx.beginPath(); ctx.arc(ax + (bx - ax) * q, ay + (by - ay) * q, 2.5, 0, 7); ctx.fill(); }
    for (const [i, fg] of Object.entries(K.flag || {})) { const me = +i === P; let x, y, ang = 0; const at = o => sp(o === 'leo' ? 'earth' : o);
      if (fg.dest) { const [ax, ay] = at(fg.from || fg.at), [bx, by] = at(fg.dest); const q = SC.flagProg(G, fg); x = ax + (bx - ax) * q; y = ay + (by - ay) * q; ang = Math.atan2(by - ay, bx - ax); if (me) { ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(255,230,150,.55)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]); } }
      else { const [px, py] = at(fg.at); const a = now / 3000 + +i; x = px + Math.cos(a) * 11; y = py + Math.sin(a) * 7; ang = a + Math.PI / 2; }
      if (!me && v.k < 0.6) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); const s2 = me ? 7 : 4.5; if (me) { ctx.shadowColor = '#ffe08a'; ctx.shadowBlur = 10; } ctx.fillStyle = me ? '#ffe9a8' : this.color(+i); ctx.beginPath(); ctx.moveTo(s2, 0); ctx.lineTo(-s2 * 0.7, s2 * 0.6); ctx.lineTo(-s2 * 0.35, 0); ctx.lineTo(-s2 * 0.7, -s2 * 0.6); ctx.closePath(); ctx.fill(); if (fg.dest && me) { ctx.fillStyle = 'rgba(120,200,255,.8)'; ctx.fillRect(-s2 * 1.4 - Math.random() * 3, -1, s2 * 0.7, 2); } ctx.restore();
      if (me) { ctx.font = '700 11px "Barlow Condensed",sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffe9a8'; ctx.fillText(fg.name, x + 9, y - 6); } }
  }
  flagChip() { const f = SC.flagOf(this.G, this.P); if (!f) return ''; return `<span class="fflag" title="Your flagship: you command the Frontier from it">✦ ${esc(f.name)} · ${f.dest ? `→ ${esc(BODIES[f.dest].name)} ${Math.max(0, Math.ceil((f.eta - this.G.S.t) / 24))}d` : esc(BODIES[f.at].name)}</span>`; }
  sysHTML() {
    const G = this.G, P = this.P, K = this.K(); const f = SC.flagOf(G, P); const cls = SC.flagClass(G, P); const o = this.sel?.orb; let h = '';
    if (o) { const b = o === 'leo' || o === 'l5' ? null : o; const name = o === 'leo' ? 'Earth orbit' : o === 'l5' ? 'Earth–Moon L5' : BODIES[o].name; h += `<h3>${esc(name)}</h3>`;
      if (b) { const mine = K.sites.filter(q => q.b === b && q.o === P).length; const tot = K.sites.filter(q => q.b === b).length; h += `<div class="sub">${mine} of ${tot} regions ours · ${K.sites.filter(q => q.b === b && q.o >= 0).length} claimed</div><button data-f="surface" data-b="${b}">Open the surface map</button>`; }
      if (o !== 'l5' && f) { const why = SC.flagGoProblem(G, P, o); h += `<button class="btn-go" data-f="flaggo" data-b="${o}" ${why ? `disabled title="${esc(why)}"` : ''}>Send the flagship here (${SC.flagDays(G, P, o)} days)</button>`; }
      const so = SC.ORBITS[o] ? o : null; if (so) { h += `<div class="sec"><b>Stations in ${esc(SC.ORBITS[so])}</b>`; const here = (K.stations || []).filter(x => x.at === so); for (const st of here) h += `<div class="row"><span><i class="sw" style="background:${this.color(st.o)}"></i>${esc(SC.STATIONS[st.k].name)}${st.o === P ? '' : ' · ' + esc(G.W.countries[G.W.codes[st.o]].name)}</span><span>${st.open ? Math.round(st.pop) + 'k people' : 'building, ' + Math.ceil((st.done - G.S.t) / 24) + 'd'}</span></div>`; if (!here.length) h += `<div class="fnote">None yet.</div>`;
        h += `<div class="fgrid">${Object.entries(SC.STATIONS).map(([k, S0]) => { const why = SC.stationProblem(G, P, k, so); return `<button data-f="station" data-k="${k}" data-o="${so}" ${why ? 'disabled' : ''} title="${esc(S0.desc)}${why ? ' — ' + esc(why) : ''}">${S0.name}<span class="c">$${S0.money}B · ${S0.mat}⛏ · ${S0.days}d</span></button>`; }).join('')}</div></div>`; }
      return h + `<p class="fhint">Right-click a world to send the flagship there.</p>`; }
    h += `<h3>The solar system</h3>`;
    if (!f) { const why = SC.commissionProblem(G, P); h += `<p class="fnote">Command the Frontier from a flagship: it travels between worlds, and where it is, your forces fight better and build faster.</p><button class="btn-go" data-f="commission" ${why ? `disabled title="${esc(why)}"` : ''}>Commission a flagship ($${SC.FLAG_COST}B)</button>${why ? `<div class="fnote">${esc(why)}</div>` : ''}`; }
    else { const days = f.dest ? Math.max(0, Math.ceil((f.eta - G.S.t) / 24)) : 0; h += `<div class="sec"><div class="row"><span>Flagship</span><b>${esc(f.name)}</b></div><div class="row"><span>Class</span><span title="${esc(cls.desc)}">${esc(cls.name)}</span></div><div class="row"><span>${f.dest ? 'Under way to' : 'At'}</span><span>${esc(BODIES[f.dest || f.at].name)}${f.dest ? ` · ${days} day${days === 1 ? '' : 's'}` : ''}</span></div><div class="row"><span>Command presence</span><span>+${Math.round(cls.cmd * 100)}% fire, faster building</span></div></div>`;
      const next = SC.FLAGS.slice(0, SC.FLAGS.indexOf(cls)).at(-1); if (next) h += `<div class="fnote">Next refit: ${esc(next.name)} with research (${esc(next.desc)})</div>`; }
    const st = (K.stations || []).filter(x => x.o === P); if (st.length) h += `<div class="sec"><b>Your stations</b>${st.map(x => `<div class="row"><span>${esc(SC.STATIONS[x.k].name)} · ${esc(SC.ORBITS[x.at])}</span><span>${x.open ? Math.round(x.pop) + 'k' : 'building'}</span></div>`).join('')}</div>`;
    const fl = (K.fleets || []).filter(x => x.o === P && x.dest); if (fl.length) h += `<div class="sec"><b>Fleets under way</b>${fl.map(x => `<div class="row"><span>→ ${esc(BODIES[x.dest].name)}</span><span>${Math.max(0, Math.ceil((x.eta - G.S.t) / 24))}d</span></div>`).join('')}</div>`;
    h += `<p class="fhint">Click a world or the L5 point for its stations and surface. Right-click a world to send the flagship. Build fleets and settle new worlds from the Space tab.</p><button data-f="space">Open the Space tab</button>`;
    return h;
  }

  // ---- beyond the solar system: nearby stars (distance on a square-root scale) and other universes ----
  starXY(st) { const S0 = EG.STARS[st]; const a = Math.atan2(S0.y, S0.x); const r = Math.sqrt(S0.ly) * 62; return [Math.cos(a) * r, Math.sin(a) * r]; }
  drawDeep(now, W, H) {
    const G = this.G, P = this.P, ctx = this.ctx, v = this.view; const E = EG.initEnd(G); const t = G.S.t;
    ctx.fillStyle = '#020309'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 420; i++) { const z = hash(i, 8); ctx.fillStyle = `rgba(210,220,255,${0.08 + z * 0.45})`; ctx.fillRect(hash(i, 1) * W, hash(i, 2) * H, z * 1.5 + 0.3, z * 1.5 + 0.3); }
    // a faint band of the galaxy
    const gb = ctx.createLinearGradient(0, H * 0.2, W, H * 0.8); gb.addColorStop(0, 'rgba(90,80,140,0)'); gb.addColorStop(0.5, 'rgba(120,110,170,.12)'); gb.addColorStop(1, 'rgba(90,80,140,0)'); ctx.fillStyle = gb; ctx.fillRect(0, 0, W, H);
    const sp = st => { const [x, y] = st === 'sun' ? [0, 0] : this.starXY(st); return [v.x + x * v.k, v.y + y * v.k]; };
    ctx.strokeStyle = 'rgba(150,170,220,.12)'; ctx.lineWidth = 1; ctx.textAlign = 'left'; ctx.font = '10px "Barlow Condensed",sans-serif';
    for (const ly of [5, 10, 20, 40]) { const r = Math.sqrt(ly) * 62 * v.k; ctx.beginPath(); ctx.arc(v.x, v.y, r, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(150,170,220,.35)'; ctx.textAlign = 'center'; ctx.fillText(`${ly} light-years`, v.x, v.y + r + 11); }
    const glow = (x, y, r, c) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(0.3, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
    { const [x, y] = sp('sun'); glow(x, y, 16, '#ffd36b'); ctx.fillStyle = '#ffe9a8'; ctx.font = '700 12px "Barlow Condensed",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('The Sun', x, y + 24); }
    this.deepPts = []; const COL = { acen: '#ffe8b0', barnard: '#ff9a70', wolf: '#ff8060', eri: '#ffc890', tauceti: '#fff0c0', trappist: '#ff7050' };
    for (const st of Object.keys(EG.STARS)) { const [x, y] = sp(st); const S0 = EG.STARS[st]; glow(x, y, 12, COL[st]); this.deepPts.push({ st, x, y });
      if (EG.surveyed(G, P, st)) { ctx.strokeStyle = 'rgba(120,220,255,.6)'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
      if (E.gates.some(g => g.star === st && g.done <= t)) { ctx.strokeStyle = 'rgba(190,140,255,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 22, 8, now / 2000, 0, 7); ctx.stroke(); ctx.lineWidth = 1; }
      S0.worlds.forEach((w, k) => { const x2 = x - (S0.worlds.length - 1) * 5 + k * 10, y2 = y - 22; const col = E.worlds.find(q => q.star === st && q.w === k); ctx.fillStyle = col ? (col.o === -1 ? '#b8b8b8' : this.color(col.o)) : 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(x2, y2, 3.5, 0, 7); ctx.fill(); });
      ctx.fillStyle = 'rgba(235,240,255,.9)'; ctx.font = '600 12px "Barlow Condensed",sans-serif'; ctx.textAlign = 'center'; ctx.fillText(S0.name, x, y + 26); ctx.fillStyle = 'rgba(180,190,210,.7)'; ctx.font = '10px "Barlow Condensed",sans-serif'; ctx.fillText(`${S0.ly} ly`, x, y + 38);
      if (this.sel?.star === st) { ctx.strokeStyle = '#fff6c8'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.stroke(); ctx.lineWidth = 1; } }
    // voyages: probes (small, slow) and colony ships (bright)
    const voyage = (o, st, t0, eta, big) => { const [ax, ay] = sp('sun'), [bx, by] = sp(st); const q = Math.max(0, Math.min(1, (t - t0) / Math.max(1, eta - t0))); const x = ax + (bx - ax) * q, y = ay + (by - ay) * q; ctx.strokeStyle = o === P ? 'rgba(255,230,150,.35)' : 'rgba(255,255,255,.08)'; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = o === P ? (big ? '#ffe9a8' : '#9fe0ff') : this.color(o); ctx.beginPath(); ctx.arc(x, y, big ? 3.5 : 2, 0, 7); ctx.fill(); };
    for (const p of E.probes) voyage(p.o, p.star, p.t0, p.eta, false); for (const sh of E.ships) voyage(sh.o, sh.star, sh.t0, sh.eta, true);
    // other universes: portals along the edge, swirling
    const mine = E.unis.filter(u => u.o === P); mine.forEach((u, k) => { const x = 40 + k * 70, y = H - 60; for (let r = 18; r > 2; r -= 3) { ctx.strokeStyle = `hsla(${(u.seed % 360 + r * 8 + now / 20) % 360},80%,65%,${0.25 + (18 - r) / 30})`; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, now / 1500 + r, 0, 7); ctx.stroke(); } ctx.fillStyle = 'rgba(230,220,255,.85)'; ctx.font = '600 10px "Barlow Condensed",sans-serif'; ctx.textAlign = 'center'; ctx.fillText(u.eta > t ? 'crossing…' : u.name.replace(' universe', ''), x, y + 28); });
  }
  deepHTML() {
    const G = this.G, P = this.P; const E = EG.initEnd(G); const st = this.sel?.star; const tl = (id, name) => `<div class="row"><span>${name}</span><span>${G.hasT(P, id) ? '<b style="color:var(--green)">ready</b>' : 'needs research'}</span></div>`;
    if (st) { const S0 = EG.STARS[st]; let h = `<h3>${esc(S0.name)}</h3><div class="sub">${S0.ly} light-years · orders take ${EG.lightDelay(st)} days at light speed${E.gates.some(g => g.o === P && g.star === st && g.done <= G.S.t) ? ' · <b>gated</b>' : ''}</div>`;
      if (!EG.surveyed(G, P, st)) { const w = EG.probeProblem(G, P, st); h += `<p class="fnote">Not surveyed by us yet. A probe takes ${EG.voyageDays(G, P, st, 'probe')} days.</p><button class="btn-go" data-f="probe" data-s="${st}" ${w ? `disabled title="${esc(w)}"` : ''}>Launch a probe ($20B)</button>${w ? `<div class="fnote">${esc(w)}</div>` : ''}`; }
      h += `<div class="sec"><b>Worlds</b>`; S0.worlds.forEach(([name, r], k) => { const x = E.worlds.find(q => q.star === st && q.w === k); const own = x ? (x.o === P ? 'ours' : x.o === -1 ? 'independent' : esc(G.W.countries[G.W.codes[x.o]].name)) : 'unsettled';
        h += `<div class="row"><span>${esc(x?.name || name)} <span class="fnote">(${esc(RES_NAME[r] || r)})</span></span><span>${own}${x ? ` · ${Math.round(x.pop)}k` : ''}</span></div>`;
        if (!x) { const w = EG.colonyProblem(G, P, st, k); h += `<button data-f="colony" data-s="${st}" data-w="${k}" ${w ? `disabled title="${esc(w)}"` : ''}>Send a colony ship ($${EG.SHIP_COST.money}B, ${EG.SHIP_COST.mat}⛏, ${EG.voyageDays(G, P, st, 'ship')} days)</button>`; }
        else if (x.o === P) h += `<div class="wrapbtns">${Object.entries(EG.FOCUS).map(([f, l]) => `<button class="mini ${x.f === f ? 'on' : ''}" data-f="focus" data-id="${x.id}" data-v="${f}">${l}</button>`).join('')}</div><div class="fnote">Standing orders: ${EG.FOCUS[x.f]}${x.next ? ` → ${EG.FOCUS[x.next.f]} in ${Math.ceil((x.next.at - G.S.t) / 24)} days` : ''}. Drift from home: ${Math.round(x.drift)}%.</div>`;
        else if (x.o === -1 && x.was === P) { const w = EG.reuniteProblem(G, P, x.id); h += `<button data-f="reunite" data-id="${x.id}" ${w ? `disabled title="${esc(w)}"` : ''}>Try to reunite ($50B)</button>`; } });
      h += `</div>`; const gw = EG.gateProblem(G, P, st); if (G.hasT(P, 'gate') || E.worlds.some(q => q.o === P && q.star === st)) h += `<button data-f="gate" data-s="${st}" ${gw ? `disabled title="${esc(gw)}"` : ''}>Build a jump gate ($200B, 60 days)</button>`;
      return h; }
    let h = `<h3>Beyond the solar system</h3><p class="fnote">Probes survey nearby stars; colony ships built at an O'Neill cylinder settle them. Far colonies hear from home only at light speed, so they run on standing orders and slowly drift apart. Voyage times are compressed for play.</p><div class="sec">${tl('probes', 'Interstellar probes')}${tl('nearlight', 'Near-light colony ships')}${tl('warp', 'Warp field theory (speculative)')}${tl('gate', 'Jump gates (speculative)')}${tl('brane', 'Brane drive (science fiction)')}</div>`;
    const mine = E.worlds.filter(x => x.o === P); if (mine.length) h += `<div class="sec"><b>Our star colonies</b>${mine.map(x => `<div class="row"><span>${esc(x.name)} · ${esc(EG.STARS[x.star].name)}</span><span>${Math.round(x.pop)}k · drift ${Math.round(x.drift)}%</span></div>`).join('')}</div>`;
    const fly = [...E.probes, ...E.ships].filter(x => x.o === P); if (fly.length) h += `<div class="sec"><b>Under way</b>${fly.map(x => `<div class="row"><span>${x.w != null ? 'Colony ship' : 'Probe'} → ${esc(EG.STARS[x.star].name)}</span><span>${Math.max(0, Math.ceil((x.eta - G.S.t) / 24))}d</span></div>`).join('')}</div>`;
    const U = E.unis.filter(u => u.o === P); h += `<div class="sec"><b>Other universes</b>`; for (const u of U) { const ph = EG.physicsOf(u); h += `<div class="row"><span>${esc(u.name)}</span><span>${u.eta > G.S.t ? `crossing, ${Math.ceil((u.eta - G.S.t) / 24)}d` : `${u.worlds.filter(w => w.settled).length}/${u.worlds.length} worlds`}</span></div><div class="fnote">${esc(ph.name)}: ${esc(ph.desc)}</div>`; }
    const aw = EG.arkProblem(G, P); h += `<button class="btn-go" data-f="ark" ${aw ? `disabled title="${esc(aw)}"` : ''}>Launch a brane ark ($${EG.ARK.money}B, ${EG.ARK.mat}⛏)</button>${aw ? `<div class="fnote">${esc(aw)}</div>` : ''}<div class="fnote">Science fiction, flagged as such: each universe has its own physics and settles itself once the ark arrives.</div></div>`;
    return h + `<p class="fhint">Click a star for its worlds.</p>`;
  }
}
