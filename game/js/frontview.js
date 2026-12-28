// The Frontier mode: a second map beside Earth, like a builder base (DESIGN.md "The Frontier", ROADMAP_FRONTIER.md F8).
// Switch with the planet button in the top bar. Earth keeps running while you are here, and you can ignore this for good.
// Controls follow the Earth map and Call of War: drag to pan, wheel or pinch to zoom, click a region or a force to
// select it, right-click (or the panel's Move button) to send the selected force; moving into a nation you are at peace
// with asks whether to declare war.
import { surface, hexXY, TERRAIN, BODY_KEYS, KIND } from './frontmap.js';
import * as FW from './frontwar.js';
import { PLAYER_COLOR } from './map.js';
import { sfx } from './sound.js';
import * as SC from './starcmd.js';
import { BODIES } from './cosmos.js';
import * as EG from './endgame.js';
import * as SW from './starwar.js';
import { visibleFleetBattles, drawFleetBattle } from './fleetBattle.js';
import { FlagshipRoom } from './flagshipRoom.js';
import { tradeRoutes, tradeQuote, tradeProblem, startTradeRoute, stopTradeRoute } from './spaceTrade.js';
import { globe as getGlobe, project as gProject, invert as gInvert, discR, FLAT } from './globe.js';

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
const RES_PX = 24; // projection pixels per hex unit
const HUE = { luna: [150, 200, 230], mars: [255, 140, 80], belt: [210, 170, 120], europa: [140, 210, 255], titan: [255, 170, 80], venus: [255, 210, 120], ganymede: [170, 190, 220], callisto: [150, 160, 190], enceladus: [170, 235, 255], ocean: [90, 190, 255], eyeball: [255, 150, 110], super: [130, 230, 160], ice: [170, 225, 255], desert: [255, 190, 110] };
const hueOf = b => HUE[b] || HUE[KIND[b]] || [120, 210, 255];
const R = 1 / Math.sqrt(3); // pointy hex radius in hex units (hex width 1)

function hash(a, b) { let h = (a * 374761393 + b * 668265263) >>> 0; h = (h ^ (h >>> 13)) * 1274126177 >>> 0; return (h & 0xffff) / 0xffff; }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const sm = t => t * t * (3 - 2 * t); const a = hash(xi + 500, yi + 500), b = hash(xi + 501, yi + 500), c = hash(xi + 500, yi + 501), d = hash(xi + 501, yi + 501); const u = sm(xf), w = sm(yf); return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w; }
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 7, y * 2.1 + 3) * 0.28 + vnoise(x * 4.3 + 1, y * 4.3 + 9) * 0.17;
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
    if (!v) this.room?.close();
    this.on = v; document.body.classList.toggle('frontier', v); this.ui.close?.(); this.ui.openTab?.(null);
    if (v) { this.resize(); this.fit(); this.refresh(true); }
    $('#frontBtn')?.classList.toggle('on', v); sfx('click');
  }
  resize() { const r = this.cv.getBoundingClientRect(); const d = window.devicePixelRatio || 1; this.cv.width = Math.max(1, r.width * d); this.cv.height = Math.max(1, r.height * d); this.dpr = d; }
  fit() {
    if (this.body === 'deep') { const w = this.cv.width / this.dpr, h = this.cv.height / this.dpr; const wide = w > 760; const aw = wide ? w - 380 : w, top = wide ? 60 : 130, ah = (wide ? h : h * 0.55) - top; this.views.deep ||= { k: Math.min(aw, ah) / 900, x: aw / 2, y: top + ah / 2 }; this.view = this.views.deep; return; }
    if (this.body === 'sys') { const w = this.cv.width / this.dpr, h = this.cv.height / this.dpr; const wide = w > 760; const aw = wide ? w - 380 : w, top = wide ? 60 : 130, ah = (wide ? h : h * 0.55) - top; this.views.sys ||= { k: Math.min(aw, ah) / 640, x: aw / 2, y: top + ah / 2 }; this.view = this.views.sys; return; }
    const M = surface(this.body); const w = this.cv.width / this.dpr, h = this.cv.height / this.dpr; const wide = w > 760; const aw = wide ? w - 380 : w, top = wide ? 60 : 130, ah = (wide ? h : h * 0.55) - top;
    // a planet is a globe on the table, big enough that most of a hemisphere is in play without turning it
    const kFor = r => r * 2 * Math.PI / M.W; const k = kFor(ah * 0.7); const fitK = kFor(Math.min(aw, ah) * 0.44 * FLAT); this.box = { aw, top, ah, fitK };
    if (!this.views[this.body]) { const mine = this.K()?.sites.find(s => s.b === this.body && s.o === this.P); const g = mine ? M.regions[mine.k] : null; this.views[this.body] = { k, fitK, lon0: g ? this.g2ll(g.cx, g.cy)[0] : 0, lat0: g ? Math.max(-50, Math.min(50, this.g2ll(g.cx, g.cy)[1])) : 15 }; }
    this.view = this.views[this.body]; this.view.fitK = fitK;
  }
  // surface coordinates (hex units) <-> longitude and latitude, matching the projection texture
  g2ll(gx, gy) { const M = surface(this.body); return [gx / M.W * 360 - 180, 90 - gy / (M.H * 0.866) * 180]; }
  ll2g(lon, lat) { const M = surface(this.body); return [(lon + 180) / 360 * M.W, (90 - lat) / 180 * M.H * 0.866]; }
  gview() { const v = this.view, M = surface(this.body); const b = this.box || { aw: this.cv.width / this.dpr, top: 60, ah: this.cv.height / this.dpr - 60 }; const r = v.k * M.W / (2 * Math.PI); v.ox = 0; v.oy = 0; return { cx: b.aw / 2 + v.ox, cy: b.top + b.ah / 2 + v.oy, r, lon0: v.lon0, lat0: v.lat0 }; }
  // where a province's centre is on screen now (null on the far side)
  screenOf(k) { const g = surface(this.body).regions[k]; if (!g) return null; const [lon, lat] = this.g2ll(g.cx, g.cy); const [x, y, z] = gProject(this.gview(), lon, lat); return z > 0 ? [x, y] : null; }
  // dragging and zooming turn the globe so the place ll = [lon, lat] stays under the pointer (sx, sy)
  grab(ll, sx, sy) { const v = this.view; for (let i = 0; i < 4; i++) { const q = gInvert(this.gview(), sx, sy); if (!q) break; const dl = ((ll[0] - q[0] + 540) % 360) - 180, dp = ll[1] - q[1]; if (Math.abs(dl) + Math.abs(dp) < 1e-4) break; this.turn(dl, dp); } }
  turn(dlon, dlat) { const v = this.view; if (!v || v.lon0 == null) return; v.lon0 = ((v.lon0 + dlon + 540) % 360) - 180; v.lat0 = Math.max(-80, Math.min(80, v.lat0 + dlat)); }
  setBody(b) { this.body = b; this.sel = null; this.hover = null; this.fit(); this.refresh(true); }
  // ---- input ----
  bind() {
    const cv = this.cv; let drag = null, moved = false; const pts = new Map(); let pinch = null;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.offsetX, e.offsetY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: this.view.k }; } drag = { x: e.offsetX, y: e.offsetY, vx: this.view.x, vy: this.view.y, btn: e.button, ...(this.view.lon0 != null ? { ll: gInvert(this.gview(), e.offsetX, e.offsetY), lon0: this.view.lon0, lat0: this.view.lat0 } : {}) }; moved = false; });
    cv.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) { this.hover = this.hit(e.offsetX, e.offsetY); return; } pts.set(e.pointerId, [e.offsetX, e.offsetY]);
      if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); this.zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, pinch.k * d / pinch.d / this.view.k); moved = true; return; }
      if (!drag) return; const dx = e.offsetX - drag.x, dy = e.offsetY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) moved = true; if (moved && drag.btn === 0) { if (this.view.lon0 != null) { if (drag.ll) this.grab(drag.ll, e.offsetX, e.offsetY); else { const r = this.gview().r; this.view.lon0 = drag.lon0; this.view.lat0 = drag.lat0; this.turn(-dx / r * 57.3, dy / r * 57.3); } } else { this.view.x = drag.vx + dx; this.view.y = drag.vy + dy; } this.clampView(); }
    });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!drag) return; const d = drag; drag = null; if (moved) return; if (d.btn === 2) this.order(e.offsetX, e.offsetY); else if (d.btn === 0) this.click(e.offsetX, e.offsetY); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); drag = null; pinch = null; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('wheel', e => { e.preventDefault(); this.zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
    window.addEventListener('resize', () => { if (this.on) { this.resize(); this.clampView(); } });
    this.bar.addEventListener('click', e => this.act(e));
    this.panel.addEventListener('click', e => this.act(e));
    this.bar.addEventListener('change', e => { if (e.target.id === 'fother' && e.target.value) { this.setBody(e.target.value); return; } if (e.target.id === 'froe') { FW.setROE(this.G, this.P, e.target.value); this.ui.toast(FW.ROE[e.target.value].name + ': ' + FW.ROE[e.target.value].desc); this.refresh(true); } });
    window.addEventListener('keydown', e => { if (!this.on || this.room?.open || e.target.closest?.('input,textarea,select')) return; if (e.key === 'Escape') { this.sel = null; this.refresh(true); }
      const step = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key]; if (step) { e.preventDefault(); e.stopPropagation(); if (this.view?.lon0 != null) this.turn(...step); else if (this.view) { this.view.x -= step[0] * 4; this.view.y += step[1] * 4; } } }, true);
  }
  zoomAt(x, y, f) { const v = this.view; if (v.lon0 != null) { const ll = gInvert(this.gview(), x, y); v.k = Math.max(v.fitK * 0.9, Math.min(160, v.k * f)); if (ll) this.grab(ll, x, y); return; } const wide = this.body === 'sys' || this.body === 'deep'; const lo = v.fitK ? v.fitK * 0.9 : wide ? 0.35 : 6; const k = Math.max(lo, Math.min(wide ? 12 : 160, v.k * f)); f = k / v.k; v.x = x - (x - v.x) * f; v.y = y - (y - v.y) * f; v.k = k; this.clampView(); }
  // a surface map stays on the table: no repeating edges, and it cannot be dragged away
  clampView() { const v = this.view; if (!v?.fitK || this.body === 'sys' || this.body === 'deep') return; if (v.lon0 != null) return this.turn(0, 0); const M = surface(this.body); const W = this.cv.width / this.dpr, H = this.cv.height / this.dpr; const mw = M.W * v.k, mh = M.H * 0.866 * v.k; const b = this.box || { aw: W, top: 60, ah: H - 60 };
    const fr = this.frame(); v.x = fr.x - ((((fr.x - v.x) % mw) + mw) % mw); if (mh <= b.ah) v.y = b.top + (b.ah - mh) / 2; else v.y = Math.min(b.top + 40, Math.max(b.top + b.ah - mh - 40, v.y)); }
  // the window the surface shows through: the whole map when it fits, the play area when zoomed in; the surface turns inside it like a globe
  frame() { const v = this.view, M = surface(this.body); const b = this.box || { aw: this.cv.width / this.dpr, top: 60, ah: this.cv.height / this.dpr - 60 }; const mw = M.W * v.k, mh = M.H * 0.866 * v.k;
    const x = mw <= b.aw - 40 ? (b.aw - mw) / 2 : 20, w = mw <= b.aw - 40 ? mw : b.aw - 40; const y = mh <= b.ah - 20 ? v.y : b.top + 10, h = mh <= b.ah - 20 ? mh : b.ah - 20; return { x, y, w, h }; }
  // screen → hex region (wrapping east–west), or a force plate
  hit(sx, sy) {
    if (this.body === 'deep') { let best = null, bd = 26; for (const q of this.deepPts || []) { const d = Math.hypot(q.x - sx, q.y - sy); if (d < bd) { bd = d; best = q.st; } } return best ? { star: best } : null; }
    if (this.body === 'sys') { let best = null, bd = 22; for (const q of this.sysPts || []) { const d = Math.hypot(q.x - sx, q.y - sy); if (d < bd) { bd = d; best = q.o; } } return best ? { orb: best } : null; }
    const M = surface(this.body); const v = this.view; let x = (sx - v.x) / v.k, y = (sy - v.y) / v.k;
    for (const f of this.plates || []) if (Math.abs(sx - f.x) < f.w / 2 + 2 && Math.abs(sy - f.y) < f.h / 2 + 2) return { force: f.id, region: f.k };
    const Pj = this.projection(this.body); const ll = gInvert(this.gview(), sx, sy); if (!ll) return null; [x, y] = this.ll2g(ll[0], ll[1]); const px = Math.floor((((x % M.W) + M.W) % M.W) * RES_PX), py = Math.floor(y * RES_PX); if (py < 0 || py >= Pj.h) return null; const k = Pj.reg[py * Pj.w + Math.min(Pj.w - 1, px)]; return k >= 0 ? { region: k } : null;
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
      case 'bridge': if (SC.flagOf(G, P)) (this.room ||= new FlagshipRoom(this)).show(); return;
      case 'trade-origin': this.tradeFrom=+d.id; this.refresh(true); return;
      case 'trade-start': r=startTradeRoute(G,P,this.tradeFrom,+d.id,d.escort==='yes'); break;
      case 'trade-stop': r=stopTradeRoute(G,P,+d.id); break;
      case 'flaggo': this.flagTo(d.b); return;
      case 'station': r = SC.buildStation(G, P, d.k, d.o); break;
      case 'surface': this.setBody(d.b); return;
      case 'probe': r = EG.launchProbe(G, P, d.s); break;
      case 'colony': r = EG.sendColony(G, P, d.s, +d.w); break;
      case 'focus': r = EG.setFocus(G, P, +d.id, d.v); break;
      case 'gate': r = EG.buildGate(G, P, d.s); break;
      case 'reunite': r = EG.reunite(G, P, +d.id); break;
      case 'ark': r = EG.launchArk(G, P); break;
      case 'sfleet': r = SW.sendStarFleet(G, P, d.s, d.o, +d.w, +d.l); break;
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
  centerOn(k) { const M = surface(this.body); const g = M.regions[k]; if (!g) return; const [lon, lat] = this.g2ll(g.cx, g.cy); this.view.lon0 = lon; this.view.lat0 = Math.max(-80, Math.min(80, lat)); this.view.ox = 0; this.view.oy = 0; }
  // ---- the surface as a holographic projection on the war-room table ----
  // Provinces are smooth, Earth-like shapes (a warped Voronoi of the real features), not hexes; the same map decides
  // clicks. Terrain shows as elevation contours; ground someone holds glows in their colour.
  projection(b) {
    const M = surface(b); if (M.proj) return M.proj; const w = Math.ceil(M.W * RES_PX), h = Math.ceil(M.H * 0.866 * RES_PX); const reg = new Int16Array(w * h), el = new Float32Array(w * h); const belt = b === 'belt'; const G2 = M.regions;
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const x = px / RES_PX, y = py / RES_PX; const wx = x + (fbm(x * 0.32, y * 0.32) - 0.5) * 1.7, wy = y + (fbm(x * 0.32 + 40, y * 0.32 + 40) - 0.5) * 1.7; let best = -1, bd = 1e9;
      for (const g of G2) { let dx = Math.abs(wx - g.x); dx = Math.min(dx, M.W - dx); const d = dx * dx + (wy - g.y) * (wy - g.y) * 1.3; if (d < bd) { bd = d; best = g.k; } }
      if (belt && bd > 2.2 + fbm(x * 1.3, y * 1.3) * 2.2) best = -1; const i = py * w + px; reg[i] = best; el[i] = fbm(x * 0.55 + 3, y * 0.55 + 7);
    }
    return (M.proj = { w, h, reg, el });
  }
  layer() {
    const b = this.body; const M = surface(b); const K = this.K(); const sig = K.sites.filter(s => s.b === b).map(s => s.o).join(',') + '|' + this.P;
    const L = this.layers[b]; if (L && L.sig === sig) return L.cv; const Pj = this.projection(b); const { w, h, reg, el } = Pj;
    const cv = L?.cv || document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); const img = c.createImageData(w, h); const D = img.data;
    const own = M.regions.map(g => FW.regionSite(this.G, b, g.k)?.o ?? -1); const oc = own.map(o => o >= 0 ? hexToRgb(this.color(o)) : null); const hue = hueOf(b).map((c, q) => c * 0.6 + [110, 205, 255][q] * 0.4); const TL = { plains: 0, highlands: 0.12, crater: -0.05, canyon: -0.12, ice: 0.2, sea: -0.2, rock: 0.05, clouds: 0.1 };
    const lonStep = M.W / 12, latStep = M.H * 0.866 / 6;
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const i = py * w + px; const k = reg[i]; const o4 = i * 4; if (k < 0) { D[o4 + 3] = 0; continue; }
      const e = el[i]; const t = M.regions[k].t; let lum = 0.16 + e * 0.42 + (TL[t] || 0); let r = 5 + hue[0] * lum * 0.5, g = 12 + hue[1] * lum * 0.5, bb = 22 + hue[2] * lum * 0.55;
      if (t === 'sea') { r *= 0.5; g *= 0.8; bb = bb * 1.1 + 20; }
      const band = Math.floor(e * 11); if ((px + 1 < w && Math.floor(el[i + 1] * 11) !== band) || (py + 1 < h && Math.floor(el[i + w] * 11) !== band)) { r += hue[0] * 0.22; g += hue[1] * 0.22; bb += hue[2] * 0.25; } // contour lines
      const x = px / RES_PX, y = py / RES_PX; if (x % lonStep < 0.05 || y % latStep < 0.05) { r += 10; g += 22; bb += 30; } // the projection grid
      const ok = own[k]; if (oc[k]) { const C2 = oc[k]; r = r * 0.62 + C2[0] * 0.38; g = g * 0.62 + C2[1] * 0.38; bb = bb * 0.62 + C2[2] * 0.38; }
      const kr = px + 1 < w ? reg[i + 1] : reg[i - w + 1 >= 0 ? i - px : i]; const kd = py + 1 < h ? reg[i + w] : k; const kl = px > 0 ? reg[i - 1] : reg[i + w - 1]; const ku = py > 0 ? reg[i - w] : k;
      const edge = kr !== k || kd !== k || kl !== k || ku !== k; if (edge) { const n2 = [kr, kd, kl, ku].find(z => z !== k); const diff = n2 == null || n2 < 0 ? true : own[n2] !== ok;
        if (oc[k] && diff) { const C2 = oc[k]; r = C2[0] * 0.9 + 25; g = C2[1] * 0.9 + 25; bb = C2[2] * 0.9 + 25; } else { r = r * 0.4 + 150 * 0.6 * (diff ? 1 : 0.55); g = g * 0.4 + 225 * 0.6 * (diff ? 1 : 0.55); bb = bb * 0.4 + 255 * 0.6 * (diff ? 1 : 0.55); } }
      D[o4] = Math.min(255, r); D[o4 + 1] = Math.min(255, g); D[o4 + 2] = Math.min(255, bb); D[o4 + 3] = 255;
    }
    c.putImageData(img, 0, 0); this.layers[b] = { sig, cv }; return cv;
  }
  // the projection plus the hover and selection glow, as one image for the globe's texture
  globeTex(now) { const b = this.body; const L = this.layer(); const hv = this.hover?.region ?? -1, sl = this.sel?.region ?? -1; const key = b + '|' + this.layers[b].sig + '|' + hv + '|' + sl;
    if (this._tex?.key === key) return this._tex; const cv = this._tex?.cv || document.createElement('canvas'); cv.width = L.width; cv.height = L.height; const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(L, 0, 0);
    if (hv >= 0 && hv !== sl) { c.globalAlpha = 0.14; c.drawImage(this.mask(b, hv, '170,230,255'), 0, 0); } if (sl >= 0) { c.globalAlpha = 0.22; c.drawImage(this.mask(b, sl, '255,236,170'), 0, 0); } c.globalAlpha = 1; return (this._tex = { key, cv }); }
  // a glow over one province (hover, selection), cached per province
  mask(b, k, rgb) {
    const key = b + ':' + k + ':' + rgb; this.masks ||= {}; if (this.masks[key]) return this.masks[key]; const { w, h, reg } = this.projection(b); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); const img = c.createImageData(w, h); const D = img.data; const [r, g, bb] = rgb.split(',').map(Number);
    for (let i = 0; i < w * h; i++) if (reg[i] === k) { D[i * 4] = r; D[i * 4 + 1] = g; D[i * 4 + 2] = bb; D[i * 4 + 3] = 255; } c.putImageData(img, 0, 0); return (this.masks[key] = cv);
  }
  // a colony as a hologram: zoomed out, a beacon; zoomed in, the settlement and everything built there
  colony(ctx, st, x, y, z, now) {
    const col = this.color(st.o); const own = st.o === this.P; const bl = st.bl || {}; const pulse = 0.5 + 0.5 * Math.sin(now / 500 + st.id);
    if (z < 18) { const r = 3 + st.lvl * 1.6; ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.strokeStyle = `rgba(160,230,255,${0.35 + pulse * 0.4})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r + 4 + pulse * 2, 0, 7); ctx.stroke(); if (st.q) this.buildRing(ctx, st, x, y, r + 8); return; }
    const u = Math.min(18, z * 0.17); const items = []; for (const [k, n] of Object.entries(bl)) for (let j = 0; j < n; j++) items.push(k); if (st.q) items.push('build');
    const pos = items.map((k, j) => { const ring = j < 6 ? 0 : 1; const idx = ring ? j - 6 : j; const cnt = ring ? Math.max(1, items.length - 6) : Math.min(6, items.length); const a = idx / cnt * Math.PI * 2 + (ring ? 0.5 : 0) + st.id; const rr = u * (ring ? 6.2 : 3.8); return [k, x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.62]; });
    // solar fields and roads under everything
    for (let j = 0; j < st.lvl * 2; j++) { const a = j / (st.lvl * 2) * Math.PI * 2 + 0.3 + st.id; const rr = u * 8.4; const sx2 = x + Math.cos(a) * rr, sy2 = y + Math.sin(a) * rr * 0.62; ctx.save(); ctx.translate(sx2, sy2); ctx.rotate(-0.35); ctx.strokeStyle = 'rgba(120,200,255,.55)'; ctx.fillStyle = 'rgba(40,90,170,.45)'; for (let q = -1; q <= 1; q++) { ctx.fillRect(-u * 1.2, q * u * 0.6 - u * 0.2, u * 2.4, u * 0.4); ctx.strokeRect(-u * 1.2, q * u * 0.6 - u * 0.2, u * 2.4, u * 0.4); } ctx.restore(); }
    ctx.strokeStyle = 'rgba(140,220,255,.35)'; ctx.lineWidth = Math.max(1, u * 0.18); for (const [, px, py] of pos) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(px, py); ctx.stroke(); }
    // the core: domes, then a spire, then towers
    const dome = (dx, dy, r) => { const X = x + dx, Y = y + dy; ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(X, Y + r * 0.2, r * 1.05, r * 0.4, 0, 0, 7); ctx.fill(); const gg = ctx.createRadialGradient(X - r * 0.3, Y - r * 0.5, r * 0.1, X, Y, r); gg.addColorStop(0, 'rgba(220,245,255,.85)'); gg.addColorStop(1, 'rgba(70,150,200,.35)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(X, Y, r, Math.PI, 0); ctx.ellipse(X, Y, r, r * 0.35, 0, 0, Math.PI); ctx.fill(); ctx.strokeStyle = 'rgba(170,235,255,.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(X, Y, r, Math.PI, 0); ctx.stroke(); ctx.beginPath(); ctx.ellipse(X, Y, r, r * 0.35, 0, 0, Math.PI * 2); ctx.strokeStyle = col; ctx.stroke(); for (let q = 1; q < 3; q++) { ctx.beginPath(); ctx.ellipse(X, Y, r * q / 3, r, 0, Math.PI, 0); ctx.strokeStyle = 'rgba(170,235,255,.3)'; ctx.stroke(); } };
    ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 8 + pulse * 6;
    if (st.lvl >= 3) { for (const [dx, hh] of [[-u * 1.3, u * 3.2], [0, u * 4.6], [u * 1.2, u * 2.6]]) { ctx.fillStyle = 'rgba(20,40,60,.9)'; ctx.fillRect(x + dx - u * 0.45, y - hh, u * 0.9, hh); ctx.strokeStyle = 'rgba(160,230,255,.9)'; ctx.strokeRect(x + dx - u * 0.45, y - hh, u * 0.9, hh); ctx.fillStyle = col; ctx.fillRect(x + dx - u * 0.45, y - hh, u * 0.9, u * 0.3); for (let wdw = 0; wdw < hh / (u * 0.6) - 1; wdw++) if (hash(wdw, dx | 0) > 0.35) { ctx.fillStyle = 'rgba(255,220,150,.9)'; ctx.fillRect(x + dx - u * 0.25, y - hh + u * 0.5 + wdw * u * 0.6, u * 0.18, u * 0.18); ctx.fillRect(x + dx + u * 0.08, y - hh + u * 0.5 + wdw * u * 0.6, u * 0.18, u * 0.18); } } ctx.shadowBlur = 0; dome(-u * 2.4, u * 0.5, u * 1.1); dome(u * 2.3, u * 0.4, u); }
    else if (st.lvl === 2) { ctx.strokeStyle = 'rgba(170,235,255,.9)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - u * 3); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y - u * 3, u * 0.3, 0, 7); ctx.fill(); ctx.shadowBlur = 0; dome(-u, u * 0.2, u * 1.05); dome(u * 1.05, u * 0.3, u * 0.9); dome(0, -u * 0.3, u * 1.3); }
    else { ctx.shadowBlur = 0; dome(0, 0, u * 1.2); }
    ctx.restore();
    for (const [k, px, py] of pos) this.struct(ctx, k, px, py, u, col, dome2 => 0, now, st);
    // its name, and how it is doing
    ctx.font = `600 ${Math.max(10, Math.min(14, u * 1.1))}px Rajdhani,"Barlow Condensed",sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = own ? '#ffe9a8' : col; ctx.fillText(st.name.toUpperCase(), x, y + u * 8.6 * 0.62 + 14);
    ctx.font = `500 ${Math.max(9, Math.min(12, u * 0.9))}px Rajdhani,"Barlow Condensed",sans-serif`; ctx.fillStyle = 'rgba(170,220,240,.85)'; ctx.fillText(`${['', 'OUTPOST', 'COLONY', 'CITY'][st.lvl] || ''} · ${Math.round(st.pop)}K${bl.med ? ' · ✚' : ''}`, x, y + u * 8.6 * 0.62 + 27);
  }
  buildRing(ctx, st, x, y, r) { const G = this.G; const f = Math.max(0.05, 1 - (st.q.done - G.S.t) / (FW.FBLD[st.q.k].days * 24)); ctx.strokeStyle = '#ffd36b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); ctx.stroke(); ctx.lineWidth = 1; }
  struct(ctx, k, x, y, u, col, _, now, st) {
    ctx.save(); ctx.lineWidth = 1.1; const line = 'rgba(170,235,255,.95)'; const fill = col + '66'; ctx.strokeStyle = line; ctx.fillStyle = fill;
    const box = (w2, h2) => { ctx.fillRect(x - w2 / 2, y - h2 / 2, w2, h2); ctx.strokeRect(x - w2 / 2, y - h2 / 2, w2, h2); };
    switch (k) {
      case 'hab': for (const dx of [-0.6, 0.6]) { ctx.beginPath(); ctx.arc(x + dx * u, y, u * 0.6, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.strokeRect(x - u * 0.2, y - u * 0.2, u * 0.4, u * 0.2); break;
      case 'mine': ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.ellipse(x, y + u * 0.3, u * 1.1, u * 0.45, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#ffcf6b'; ctx.beginPath(); ctx.moveTo(x - u * 0.6, y + u * 0.3); ctx.lineTo(x, y - u * 1.2); ctx.lineTo(x + u * 0.6, y + u * 0.3); ctx.moveTo(x - u * 0.35, y - u * 0.4); ctx.lineTo(x + u * 0.35, y - u * 0.4); ctx.stroke(); break;
      case 'ice': ctx.fillStyle = 'rgba(90,180,255,.55)'; box(u * 0.9, u * 1.3); ctx.beginPath(); ctx.moveTo(x + u * 0.8, y + u * 0.5); ctx.lineTo(x + u * 0.8, y - u * 1.3); ctx.stroke(); break;
      case 'he3': ctx.fillStyle = 'rgba(255,190,80,.55)'; box(u * 1.4, u * 0.8); ctx.strokeStyle = 'rgba(255,220,150,.5)'; ctx.beginPath(); ctx.moveTo(x - u * 2, y + u * 0.5); ctx.lineTo(x - u * 0.7, y + u * 0.5); ctx.stroke(); break;
      case 'fab': box(u * 2, u * 1.1); for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.moveTo(x - u + j * u * 0.67, y - u * 0.55); ctx.lineTo(x - u + j * u * 0.67 + u * 0.33, y - u); ctx.lineTo(x - u + (j + 1) * u * 0.67, y - u * 0.55); ctx.stroke(); } ctx.fillStyle = `rgba(255,170,80,${0.5 + 0.5 * Math.sin(now / 300)})`; ctx.fillRect(x - u * 0.2, y - u * 0.1, u * 0.4, u * 0.3); break;
      case 'pad': ctx.beginPath(); ctx.ellipse(x, y, u * 1.2, u * 0.75, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#ffe08a'; ctx.beginPath(); ctx.moveTo(x - u * 0.35, y - u * 0.35); ctx.lineTo(x - u * 0.35, y + u * 0.35); ctx.moveTo(x + u * 0.35, y - u * 0.35); ctx.lineTo(x + u * 0.35, y + u * 0.35); ctx.moveTo(x - u * 0.35, y); ctx.lineTo(x + u * 0.35, y); ctx.stroke(); break;
      case 'relay': ctx.beginPath(); ctx.moveTo(x, y + u * 0.5); ctx.lineTo(x, y - u * 1.5); ctx.stroke(); ctx.beginPath(); ctx.arc(x + u * 0.35, y - u * 1.1, u * 0.5, Math.PI * 0.6, Math.PI * 1.6); ctx.stroke(); const ring = (now / 40) % (u * 3); ctx.strokeStyle = `rgba(120,220,255,${1 - ring / (u * 3)})`; ctx.beginPath(); ctx.arc(x, y - u * 1.5, ring, 0, 7); ctx.stroke(); break;
      case 'def': ctx.beginPath(); ctx.arc(x, y, u * 0.75, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); const a = now / 1200 + (st?.id || 0); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * u * 1.3, y + Math.sin(a) * u * 0.8); ctx.stroke(); break;
      case 'med': ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.roundRect(x - u * 0.9, y - u * 0.8, u * 1.8, u * 1.6, u * 0.3); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff5a5a'; ctx.fillRect(x - u * 0.15, y - u * 0.55, u * 0.3, u * 1.1); ctx.fillRect(x - u * 0.55, y - u * 0.15, u * 1.1, u * 0.3); break;
      case 'build': ctx.setLineDash([3, 3]); ctx.lineDashOffset = -now / 60; ctx.strokeStyle = '#ffd36b'; box(u * 1.6, u * 1.2); ctx.setLineDash([]); break;
    }
    ctx.restore();
  }
  // the war-room frame: scanlines, corner brackets and the readout
  hud(ctx, W, H, title, sub) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,6,14,.65)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(120,210,255,.035)'; for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
    ctx.strokeStyle = 'rgba(120,210,255,.55)'; ctx.lineWidth = 1.5; const m = 14, L2 = 28; for (const [cx, cy, sx, sy] of [[m, m + 50, 1, 1], [W - m, m + 50, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { ctx.beginPath(); ctx.moveTo(cx, cy + sy * L2); ctx.lineTo(cx, cy); ctx.lineTo(cx + sx * L2, cy); ctx.stroke(); }
    ctx.textAlign = 'center'; ctx.font = '700 13px Rajdhani,"Barlow Condensed",sans-serif'; ctx.fillStyle = 'rgba(150,225,255,.9)'; ctx.fillText(title, W / 2, H - 34); ctx.font = '500 11px Rajdhani,"Barlow Condensed",sans-serif'; ctx.fillStyle = 'rgba(150,225,255,.6)'; ctx.fillText(sub, W / 2, H - 18);
  }
  warRoom() { const f = SC.flagOf(this.G, this.P); const cyl = (this.K().stations || []).find(s => s.o === this.P && s.k === 'oneill' && s.open); return `WAR ROOM · ${f ? f.name.toUpperCase() : cyl ? "O'NEILL CYLINDER, " + SC.ORBITS[cyl.at].toUpperCase() : 'EARTH ORBIT COMMAND'}`; }
  // ---- per frame ----
  draw(now) {
    if (!this.on || !this.view) return; const G = this.G; const K = this.K(); const ctx = this.ctx; const d = this.dpr; const W = this.cv.width / d, H = this.cv.height / d; const v = this.view; const b = this.body; const M = b === 'sys' || b === 'deep' ? null : surface(b);
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.letterSpacing = '1px'; if (b === 'sys') { this.drawSys(now, W, H); return this.hud(ctx, W, H, this.warRoom(), 'STRATEGIC DISPLAY · THE SOLAR SYSTEM'); } if (b === 'deep') { this.drawDeep(now, W, H); return this.hud(ctx, W, H, this.warRoom(), 'LONG-RANGE DISPLAY · NEARBY STARS'); }
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#020711'); bg.addColorStop(1, '#03101c'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(90,170,230,.07)'; ctx.lineWidth = 1; for (let x = (v.x % 40 + 40) % 40; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = (v.y % 40 + 40) % 40; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    if (!K?.troops) return;
    // the planet is a hologram globe on the war-room table: drag or use the arrow keys to turn it, the wheel to zoom
    const o = this.gview(); this.plates = []; const gl = getGlobe('planet');
    if (gl.ok) { const tex = this.globeTex(now); if (this._texKey !== tex.key) { gl.setTexture(tex.cv); this._texKey = tex.key; } gl.mount('gplanet', this.cv); gl.cv.style.visibility = 'visible'; gl.render(W, H, d, o, { holo: true, glow: hueOf(b).map(c => c / 255 * 0.5 + 0.3) }); ctx.clearRect(0, 0, W, H); }
    else { const L = this.layer(); ctx.save(); ctx.beginPath(); ctx.arc(o.cx, o.cy, discR(o), 0, 7); ctx.clip(); ctx.drawImage(L, o.cx - o.r * 2, o.cy - o.r, o.r * 4, o.r * 2); ctx.restore(); }
    // latitude and longitude rings, like a holographic globe
    ctx.strokeStyle = 'rgba(140,220,255,.16)'; ctx.lineWidth = 1; for (let lat = -60; lat <= 60; lat += 30) { ctx.beginPath(); let on = false; for (let lon = -180; lon <= 180; lon += 6) { const [x, y, z] = gProject(o, lon, lat); if (z > 0) { on ? ctx.lineTo(x, y) : ctx.moveTo(x, y); on = true; } else on = false; } ctx.stroke(); }
    for (let lon = -180; lon < 180; lon += 30) { ctx.beginPath(); let on = false; for (let lat = -88; lat <= 88; lat += 4) { const [x, y, z] = gProject(o, lon, lat); if (z > 0) { on ? ctx.lineTo(x, y) : ctx.moveTo(x, y); on = true; } else on = false; } ctx.stroke(); }
    ctx.strokeStyle = 'rgba(140,220,255,.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(o.cx, o.cy, discR(o), 0, 7); ctx.stroke();
    const sx = (gx, gy) => { const [lon, lat] = this.g2ll(gx, gy); return gProject(o, lon, lat); };
    // province names and resources, then colonies
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const big = v.k > 14; const placed = [];
    const order = [...M.regions].sort((a, c) => (FW.regionSite(G, b, c.k)?.o >= 0) - (FW.regionSite(G, b, a.k)?.o >= 0) || (!!c.res - !!a.res) || c.hexes.length - a.hexes.length);
    for (const g of order) { const st = FW.regionSite(G, b, g.k); const [x, y, z] = sx(g.cx, g.cy); if (z < 0.12 || x < -120 || x > W + 120 || y < -80 || y > H + 80) continue; const held = st && st.o >= 0;
      const fsz = Math.max(9, Math.min(13, v.k * 0.4)); ctx.font = `600 ${fsz}px Rajdhani,"Barlow Condensed",sans-serif`; const lw = ctx.measureText(g.name.toUpperCase()).width + 8; const ly = y - (held ? 16 : v.k * 0.5); const box = [x - lw / 2, ly - fsz / 2 - 2, x + lw / 2, ly + fsz / 2 + 14]; const clash = placed.some(q => box[0] < q[2] && box[2] > q[0] && box[1] < q[3] && box[3] > q[1]);
      if (!clash) placed.push(box);
      if ((big || g.res) && !(held && v.k >= 18) && !clash) { ctx.font = `600 ${Math.max(9, Math.min(13, v.k * 0.4))}px Rajdhani,"Barlow Condensed",sans-serif`; ctx.fillStyle = held ? this.color(st.o) : 'rgba(170,225,250,.75)'; ctx.fillText(g.name.toUpperCase(), x, y - (held ? 16 : v.k * 0.5)); }
      if (g.res && !held && v.k > 9 && !clash) { ctx.strokeStyle = 'rgba(255,210,120,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 4, y); ctx.closePath(); ctx.stroke(); ctx.font = `700 ${Math.max(8, Math.min(11, v.k * 0.3))}px Rajdhani,"Barlow Condensed",sans-serif`; ctx.fillStyle = 'rgba(255,210,120,.8)'; ctx.fillText(({ ice: 'ICE', metal: 'METAL', rare: 'RARE', he3: 'HE-3' })[g.res], x, y + 12); }
      if (held) this.colony(ctx, st, x, y, v.k, now); }
    // forces: holo plates with a type code, size and health; dashed routes
    const byLoc = new Map();
    for (const a of K.troops) { if (a.b !== b) continue; const l = byLoc.get(a.loc) || []; l.push(a); byLoc.set(a.loc, l); }
    for (const [k, list] of byLoc) list.forEach((a, i) => {
      const g = M.regions[k]; const off = Math.min(60, v.k * 1.4); let [x, y, z0] = sx(g.cx, g.cy); if (z0 < 0.12) return; x += (i - (list.length - 1) / 2) * 38; y -= off;
      if (a.path.length) { const nx = M.regions[a.path[0]]; const [px, py] = sx(nx.cx, nx.cy); x += (px - x) * a.prog * 0.8; y += (py - off - y) * a.prog * 0.8;
        ctx.save(); ctx.setLineDash([5, 5]); ctx.lineDashOffset = -now / 50; ctx.strokeStyle = a.o === this.P ? 'rgba(255,230,150,.85)' : 'rgba(255,110,90,.7)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y); for (const p of a.path) { const [qx, qy] = sx(M.regions[p].cx, M.regions[p].cy); ctx.lineTo(qx, qy - off); } ctx.stroke(); ctx.restore(); }
      const top = this.mainType(a); const txt = `${FW.FUNITS[top].short} ${a.u.length}`; ctx.font = '700 12px Rajdhani,"Barlow Condensed",sans-serif'; const w = ctx.measureText(txt).width + 16, h = 18;
      const sel = this.sel?.force === a.id; const fight = this.fighting(a); const col = this.color(a.o);
      ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = sel ? 14 : 6; ctx.fillStyle = 'rgba(4,14,26,.88)'; ctx.beginPath(); ctx.moveTo(x - w / 2 + 5, y - h / 2); ctx.lineTo(x + w / 2, y - h / 2); ctx.lineTo(x + w / 2, y + h / 2 - 5); ctx.lineTo(x + w / 2 - 5, y + h / 2); ctx.lineTo(x - w / 2, y + h / 2); ctx.lineTo(x - w / 2, y - h / 2 + 5); ctx.closePath(); ctx.fill(); ctx.strokeStyle = sel ? '#fff3c4' : fight ? '#ff5a46' : col; ctx.lineWidth = sel ? 2 : 1.4; ctx.stroke(); ctx.restore();
      ctx.fillStyle = col; ctx.fillRect(x - w / 2 + 3, y - h / 2 + 3, 3, h - 6);
      const hp = a.u.reduce((t, u) => t + u.hp / FW.FUNITS[u.t].hp, 0) / a.u.length; ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x - w / 2 + 8, y + h / 2 - 3, w - 12, 2); ctx.fillStyle = hp > 0.6 ? '#7fe3a0' : hp > 0.3 ? '#ffc65a' : '#ff6a50'; ctx.fillRect(x - w / 2 + 8, y + h / 2 - 3, (w - 12) * hp, 2);
      ctx.fillStyle = '#dff6ff'; ctx.fillText(txt, x + 3, y - 1); ctx.strokeStyle = 'rgba(160,230,255,.4)'; ctx.beginPath(); ctx.moveTo(x, y + h / 2); ctx.lineTo(x, y + off - 4); ctx.stroke();
      if (fight && Math.floor(now / 300) % 2) { ctx.fillStyle = '#ff7a5c'; ctx.beginPath(); ctx.arc(x + w / 2, y - h / 2, 3, 0, 7); ctx.fill(); }
      this.plates.push({ id: a.id, k: a.loc, x, y, w, h });
    });
    { ctx.font = '600 10px Rajdhani,"Barlow Condensed",sans-serif'; ctx.fillStyle = 'rgba(150,220,255,.7)'; ctx.textAlign = 'left'; ctx.fillText(`CENTRE ${Math.abs(Math.round(v.lat0))}°${v.lat0 >= 0 ? 'N' : 'S'} ${Math.abs(Math.round(v.lon0))}°${v.lon0 >= 0 ? 'E' : 'W'} · DRAG OR ARROW KEYS TO TURN · WHEEL TO ZOOM`, 20, H - 60); }
    const name = BODIES[b]?.dyn ? `${BODIES[b].name.toUpperCase()}${BODIES[b].star ? ' · ' + EG.STARS[BODIES[b].star].name.toUpperCase() : ''}` : (BODY_NAME[b] || b).toUpperCase();
    this.hud(ctx, W, H, this.warRoom(), `TACTICAL DISPLAY · SURFACE PROJECTION · ${name}`);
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
      ${this.crumb()}${this.flagChip()}<label class="froe" title="Who decides when machines fire">ROE <select id="froe">${Object.entries(FW.ROE).map(([k, x]) => `<option value="${k}" ${k === roe ? 'selected' : ''}>${x.name}</option>`).join('')}</select></label>`;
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
    let h = `<h3>${esc(BODY_NAME[b] || BODIES[b]?.name || b)}</h3>`;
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
    { const bg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.7); bg.addColorStop(0, '#04121f'); bg.addColorStop(1, '#01040a'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); }
    // stars drift while the flagship is under way: the voyage is felt, not skipped
    const drift = f?.dest ? now * 0.004 : 0; for (let i = 0; i < 220; i++) { const z = 0.3 + hash(i, 4) * 0.7; const x = ((hash(i, 1) * W - drift * z * 6) % W + W) % W; ctx.fillStyle = `rgba(${200 + hash(i, 5) * 55 | 0},${210 + hash(i, 6) * 45 | 0},255,${0.15 + z * 0.55})`; ctx.fillRect(x, hash(i, 2) * H, z * 1.6, z * 1.6); }
    const sp = o => { const [x, y] = this.sysPos(o, t); return [v.x + x * v.k, v.y + y * v.k]; };
    // orbits
    ctx.lineWidth = 1; for (let q = 1; q <= 8; q++) { ctx.strokeStyle = 'rgba(90,170,230,.05)'; ctx.beginPath(); ctx.moveTo(v.x, v.y); ctx.lineTo(v.x + Math.cos(q * Math.PI / 4) * 2000, v.y + Math.sin(q * Math.PI / 4) * 2000 * 0.62); ctx.stroke(); } for (const [r, a] of [[72, 0.3], [110, 0.36], [165, 0.32], [340, 0.26], [425, 0.22]]) { ctx.strokeStyle = `rgba(110,200,255,${a})`; ctx.beginPath(); ctx.ellipse(v.x, v.y, r * v.k, r * 0.62 * v.k, 0, 0, 7); ctx.stroke(); }
    for (let i = 0; i < 260; i++) { const a = hash(i, 11) * 6.283 + t / 24 / 1680 * 6.283, r = 230 + hash(i, 12) * 32; ctx.fillStyle = 'rgba(190,170,140,.45)'; ctx.fillRect(v.x + Math.cos(a) * r * v.k, v.y + Math.sin(a) * r * 0.62 * v.k, 1.3, 1.3); }
    // the sun
    const g = ctx.createRadialGradient(v.x, v.y, 0, v.x, v.y, 46 * v.k); g.addColorStop(0, '#fff6d0'); g.addColorStop(0.25, '#ffcf5a'); g.addColorStop(1, 'rgba(255,140,40,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(v.x, v.y, 46 * v.k, 0, 7); ctx.fill();
    const planet = (o, r, c1, c2, label, ring, side) => { const [x, y] = sp(o); const R2 = Math.max(3, r * v.k);
      if (ring) { ctx.strokeStyle = 'rgba(200,220,255,.45)'; ctx.lineWidth = Math.max(1, R2 * 0.12); ctx.beginPath(); ctx.ellipse(x, y, R2 * 2, R2 * 0.6, -0.3, 0, 7); ctx.stroke(); }
      const gg = ctx.createRadialGradient(x - R2 * 0.4, y - R2 * 0.4, R2 * 0.1, x, y, R2); gg.addColorStop(0, c1); gg.addColorStop(0.7, c2); gg.addColorStop(1, 'rgba(0,10,20,.9)'); ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, R2, 0, 7); ctx.fill(); ctx.restore();
      ctx.save(); ctx.shadowColor = c1; ctx.shadowBlur = 10; ctx.strokeStyle = 'rgba(160,230,255,.85)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, R2, 0, 7); ctx.stroke(); ctx.restore();
      if (R2 > 5) { ctx.strokeStyle = 'rgba(160,230,255,.28)'; const spin = now / 4000; for (let q = 1; q < 4; q++) { ctx.beginPath(); ctx.ellipse(x, y, R2 * Math.abs(Math.cos(spin + q * 0.8)), R2, 0, 0, 7); ctx.stroke(); } for (const f of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.ellipse(x, y + f * R2, R2 * Math.sqrt(1 - f * f), R2 * 0.18, 0, 0, 7); ctx.stroke(); } }
      if (label) { ctx.font = `600 ${side ? 11 : 12}px Rajdhani,"Barlow Condensed",sans-serif`; ctx.textAlign = side ? 'left' : 'center'; ctx.fillStyle = side ? 'rgba(160,215,240,.75)' : 'rgba(190,235,255,.95)'; const L2 = label.toUpperCase(); if (side) { if (v.k >= 1.8 || this.sel?.orb === o) ctx.fillText(L2, x + R2 + 4, y + 4); } else if (o === 'earth') ctx.fillText(L2, x, y - R2 - 6); else ctx.fillText(L2, x, y + R2 + 14); } return [x, y, R2]; };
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
    // Commercial lanes and the actual loaded or returning freighter.
    for (const route of tradeRoutes(G,P)) {
      const a=sp(route.a), b=sp(route.b); ctx.save();ctx.setLineDash([3,5]);ctx.strokeStyle='#66d5b2';ctx.globalAlpha=.65;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();ctx.setLineDash([]);
      const outbound=route.status==='outbound', moving=outbound||route.status==='returning';
      const q=moving?Math.max(0,Math.min(1,(t-route.t0)/Math.max(1,route.eta-route.t0))):0;
      const p=outbound?q: moving?1-q:0;
      ctx.fillStyle='#9bf6d0';ctx.fillRect(a[0]+(b[0]-a[0])*p-3,a[1]+(b[1]-a[1])*p-3,6,6);ctx.restore();
    }
    // fleets under way, and the flagships
    for (const fl of K.fleets || []) { if (!fl.dest) continue; const [ax, ay] = sp(fl.at === 'leo' ? 'earth' : fl.at), [bx, by] = sp(fl.dest === 'leo' ? 'earth' : fl.dest); const q = Math.max(0, Math.min(1, (t - fl.t0) / Math.max(1, fl.eta - fl.t0))); ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.fillStyle = this.color(fl.o); ctx.beginPath(); ctx.arc(ax + (bx - ax) * q, ay + (by - ay) * q, 2.5, 0, 7); ctx.fill(); }
    for (const [i, fg] of Object.entries(K.flag || {})) { const me = +i === P; let x, y, ang = 0; const at = o => sp(o === 'leo' ? 'earth' : o);
      if (fg.dest) { const [ax, ay] = at(fg.from || fg.at), [bx, by] = at(fg.dest); const q = SC.flagProg(G, fg); x = ax + (bx - ax) * q; y = ay + (by - ay) * q; ang = Math.atan2(by - ay, bx - ax); if (me) { ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(255,230,150,.55)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]); } }
      else { const [px, py] = at(fg.at); const a = now / 3000 + +i; x = px + Math.cos(a) * 11; y = py + Math.sin(a) * 7; ang = a + Math.PI / 2; }
      if (!me && v.k < 0.6) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); const s2 = me ? 7 : 4.5; if (me) { ctx.shadowColor = '#ffe08a'; ctx.shadowBlur = 10; } ctx.fillStyle = me ? '#ffe9a8' : this.color(+i); ctx.beginPath(); ctx.moveTo(s2, 0); ctx.lineTo(-s2 * 0.7, s2 * 0.6); ctx.lineTo(-s2 * 0.35, 0); ctx.lineTo(-s2 * 0.7, -s2 * 0.6); ctx.closePath(); ctx.fill(); if (fg.dest && me) { ctx.fillStyle = 'rgba(120,200,255,.8)'; ctx.fillRect(-s2 * 1.4 - Math.random() * 3, -1, s2 * 0.7, 2); } ctx.restore();
      if (me) { ctx.font = '700 11px "Barlow Condensed",sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffe9a8'; ctx.fillText(fg.name, x + 9, y - 6); } }
    for (const battle of visibleFleetBattles(K, P, G.S.t)) {
      if (!pts[battle.place]) continue;
      const [x, y] = pts[battle.place];
      drawFleetBattle(ctx, x, y, battle, P, now, window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    }
  }
  crumb() { const B = BODIES[this.body]; if (!B?.dyn) return ''; const u = B.uni != null ? EG.initEnd(this.G).unis.find(x => x.id === B.uni) : null; return `<span class="fflag"><button class="mini" data-f="body" data-b="deep">✧ Beyond</button> › ${esc(u ? u.name : EG.STARS[B.star]?.name || '')} › <b>${esc(B.name)}</b></span>`; }
  flagChip() { const f = SC.flagOf(this.G, this.P); if (!f) return ''; return `<span class="fflag" title="Your flagship: you command the Frontier from it">✦ ${esc(f.name)} · ${f.dest ? `→ ${esc(BODIES[f.dest].name)} ${Math.max(0, Math.ceil((f.eta - this.G.S.t) / 24))}d` : esc(BODIES[f.at].name)}</span>`; }
  tradeHTML(){
    const G=this.G,P=this.P,K=this.K();
    const origins=K.sites.filter(s=>s.o===P&&s.lvl>0&&s.r&&!BODIES[s.b]?.dyn&&K.fleets.some(f=>f.o===P&&f.at===s.b&&!f.dest&&f.ships.transport));
    const candidates=K.sites.filter(s=>s.lvl>0&&s.o>=0&&(s.o===P||G.allied(P,s.o))&&!BODIES[s.b]?.dyn);
    const source=origins.find(s=>s.id===this.tradeFrom);
    let h='<div class="sec"><b>Commercial shipping lanes</b>';
    const routes=tradeRoutes(G,P);
    for(const r of routes){
      const due=Math.max(0,Math.ceil((r.eta-G.S.t)/24));
      h+=`<div class="site"><b>${esc(BODIES[r.a].name)} → ${esc(BODIES[r.b].name)}</b><p class="fnote">${esc(r.status)}${r.status==='paused'?' · '+esc(r.reason||''):' · '+due+'d'} · ${r.delivered} delivered, ${r.lost} lost · net ${(r.earned-r.spent).toFixed(2)}B</p><p class="fnote">${r.cargo?r.cargo.units+' '+esc(RES_NAME[r.cargo.goods])+' aboard · ':''}${esc(r.last||'')}${r.escort?' · escorted':''}</p><button data-f="trade-stop" data-id="${r.id}" ${r.stop?'disabled':''}>${r.stop?'Ending after return':'End contract'}</button></div>`;
    }
    if(!origins.length)return h+'<p class="fnote">Park a transport above an owned producing settlement to establish a commercial route.</p></div>';
    h+='<p class="fnote">Choose the departure settlement.</p><div class="fgrid">'+origins.map(s=>`<button data-f="trade-origin" data-id="${s.id}" ${s===source?'class="on"':''}>${esc(s.name)}<span class="c">${esc(BODIES[s.b].name)} · ${esc(RES_NAME[s.r])}</span></button>`).join('')+'</div>';
    if(source){
      const other=candidates.filter(s=>s.b!==source.b);
      h+='<p class="fnote">Destination: choose a cargo contract or attach an available warship. The convoy repeats until you end the contract.</p>';
      for(const s of other){
        const q=tradeQuote(G,P,source.id,s.id);if(!q)continue;
        h+=`<div class="site"><b>${esc(s.name)} · ${esc(BODIES[s.b].name)}</b><p class="fnote">${q.units} units · ${q.days}d each way · load ${q.cost.toFixed(2)}B · sale ${q.gross.toFixed(2)}B if delivered</p>`;
        for(const escort of [false,true]){const why=tradeProblem(G,P,source.id,s.id,escort);h+=`<button data-f="trade-start" data-id="${s.id}" data-escort="${escort?'yes':'no'}" ${why?'disabled title="'+esc(why)+'"':''}>${escort?'Escorted':'Unescorted'} route</button>`;}h+='</div>';
      }
    }
    return h+'</div>';
  }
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
    else { h += `<button data-f="bridge" class="btn-go">Enter flagship command deck</button>`; const days = f.dest ? Math.max(0, Math.ceil((f.eta - G.S.t) / 24)) : 0; h += `<div class="sec"><div class="row"><span>Flagship</span><b>${esc(f.name)}</b></div><div class="row"><span>Class</span><span title="${esc(cls.desc)}">${esc(cls.name)}</span></div><div class="row"><span>${f.dest ? 'Under way to' : 'At'}</span><span>${esc(BODIES[f.dest || f.at].name)}${f.dest ? ` · ${days} day${days === 1 ? '' : 's'}` : ''}</span></div><div class="row"><span>Command presence</span><span>+${Math.round(cls.cmd * 100)}% fire, faster building</span></div></div>`;
      const next = SC.FLAGS.slice(0, SC.FLAGS.indexOf(cls)).at(-1); if (next) h += `<div class="fnote">Next refit: ${esc(next.name)} with research (${esc(next.desc)})</div>`; }
    const st = (K.stations || []).filter(x => x.o === P); if (st.length) h += `<div class="sec"><b>Your stations</b>${st.map(x => `<div class="row"><span>${esc(SC.STATIONS[x.k].name)} · ${esc(SC.ORBITS[x.at])}</span><span>${x.open ? Math.round(x.pop) + 'k' : 'building'}</span></div>`).join('')}</div>`;
    const fl = (K.fleets || []).filter(x => x.o === P && x.dest); if (fl.length) h += `<div class="sec"><b>Fleets under way</b>${fl.map(x => `<div class="row"><span>→ ${esc(BODIES[x.dest].name)}</span><span>${Math.max(0, Math.ceil((x.eta - G.S.t) / 24))}d</span></div>`).join('')}</div>`;
    h += this.tradeHTML();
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
    for (const battle of visibleFleetBattles(E, P, t)) {
      if (!EG.STARS[battle.place]) continue;
      const [x, y] = sp(battle.place);
      drawFleetBattle(ctx, x, y, battle, P, now, window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    }
    // other universes: portals along the edge, swirling
    const mine = E.unis.filter(u => u.o === P); mine.forEach((u, k) => { const x = 40 + k * 70, y = H - 60; for (let r = 18; r > 2; r -= 3) { ctx.strokeStyle = `hsla(${(u.seed % 360 + r * 8 + now / 20) % 360},80%,65%,${0.25 + (18 - r) / 30})`; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, now / 1500 + r, 0, 7); ctx.stroke(); } ctx.fillStyle = 'rgba(230,220,255,.85)'; ctx.font = '600 10px "Barlow Condensed",sans-serif'; ctx.textAlign = 'center'; ctx.fillText(u.eta > t ? 'crossing…' : u.name.replace(' universe', ''), x, y + 28); });
  }
  deepHTML() {
    const G = this.G, P = this.P; const E = EG.initEnd(G); const st = this.sel?.star; const tl = (id, name) => `<div class="row"><span>${name}</span><span>${G.hasT(P, id) ? '<b style="color:var(--green)">ready</b>' : 'needs research'}</span></div>`;
    if (st) { const S0 = EG.STARS[st]; let h = `<h3>${esc(S0.name)}</h3><div class="sub">${S0.ly} light-years · orders take ${EG.lightDelay(st)} days at light speed${E.gates.some(g => g.o === P && g.star === st && g.done <= G.S.t) ? ' · <b>gated</b>' : ''}</div>`;
      if (!EG.surveyed(G, P, st)) { const w = EG.probeProblem(G, P, st); h += `<p class="fnote">Not surveyed by us yet. A probe takes ${EG.voyageDays(G, P, st, 'probe')} days.</p><button class="btn-go" data-f="probe" data-s="${st}" ${w ? `disabled title="${esc(w)}"` : ''}>Launch a probe ($20B)</button>${w ? `<div class="fnote">${esc(w)}</div>` : ''}`; }
      { const rp = SW.lastReport(G, P, st); if (rp) h += `<div class="fnote">Last report: ${rp.age} day${rp.age === 1 ? '' : 's'} old — ${esc(rp.text)}</div>`; }
      h += `<div class="sec"><b>Worlds</b>`; S0.worlds.forEach(([name, r], k) => { const x = E.worlds.find(q => q.star === st && q.w === k); const own = x ? (x.o === P ? 'ours' : x.o === -1 ? 'independent' : esc(G.W.countries[G.W.codes[x.o]].name)) : 'unsettled';
        h += `<div class="row"><span>${esc(x?.name || name)} <span class="fnote">(${esc(RES_NAME[r] || r)})</span></span><span>${own}${x ? ` · ${Math.round(x.pop)}k` : ''}</span></div>`;
        if (!x) { const w = EG.colonyProblem(G, P, st, k); h += `<button data-f="colony" data-s="${st}" data-w="${k}" ${w ? `disabled title="${esc(w)}"` : ''}>Send a colony ship ($${EG.SHIP_COST.money}B, ${EG.SHIP_COST.mat}⛏, ${EG.voyageDays(G, P, st, 'ship')} days)</button>`; }
        if (x && SW.isDyn(SW.worldKey(x))) h += `<button data-f="surface" data-b="${SW.worldKey(x)}">Open the surface map</button>`;
        if (!x) { } else if (x.o === P) h += `<div class="wrapbtns">${Object.entries(EG.FOCUS).map(([f, l]) => `<button class="mini ${x.f === f ? 'on' : ''}" data-f="focus" data-id="${x.id}" data-v="${f}">${l}</button>`).join('')}</div><div class="fnote">Standing orders: ${EG.FOCUS[x.f]}${x.next ? ` → ${EG.FOCUS[x.next.f]} in ${Math.ceil((x.next.at - G.S.t) / 24)} days` : ''}. Drift from home: ${Math.round(x.drift)}%.</div>`;
        else if (x.o === -1 && x.was === P) { const w = EG.reuniteProblem(G, P, x.id); h += `<button data-f="reunite" data-id="${x.id}" ${w ? `disabled title="${esc(w)}"` : ''}>Try to reunite ($50B)</button>`; } });
      h += `</div>`;
      { const leo = G.S.cos.fleets.find(f => f.o === P && f.at === 'leo' && !f.dest); const w = (leo?.ships.warship || 0) + (leo?.ships.torch || 0), l = leo?.ships.lander || 0; const mine = EG.initEnd(G).sf.filter(f => f.o === P && f.star === st);
        h += `<div class="sec"><b>Fleets</b>${mine.map(f => `<div class="row"><span>${f.ships.warship + f.ships.torch} warships, ${f.ships.lander} landers · ${SW.ORDERS[f.order]}</span><span>${f.here ? 'on station' : Math.max(0, Math.ceil((f.eta - G.S.t) / 24)) + 'd out'}</span></div>`).join('')}<div class="fnote">Earth orbit: ${w} warships, ${l} landers. Sent with sealed orders; they cannot be recalled.</div><div class="wrapbtns">${Object.entries(SW.ORDERS).map(([o, lab]) => { const why = SW.starFleetProblem(G, P, st, o, w, o === 'attack' ? l : 0); return `<button class="mini" data-f="sfleet" data-s="${st}" data-o="${o}" data-w="${w}" data-l="${o === 'attack' ? l : 0}" ${why ? `disabled title="${esc(why)}"` : ''}>${lab}</button>`; }).join('')}</div></div>`; }
      const gw = EG.gateProblem(G, P, st); if (G.hasT(P, 'gate') || E.worlds.some(q => q.o === P && q.star === st)) h += `<button data-f="gate" data-s="${st}" ${gw ? `disabled title="${esc(gw)}"` : ''}>Build a jump gate ($200B, 60 days)</button>`;
      return h; }
    let h = `<h3>Beyond the solar system</h3><p class="fnote">Probes survey nearby stars; colony ships built at an O'Neill cylinder settle them. Far colonies hear from home only at light speed, so they run on standing orders and slowly drift apart. Voyage times are compressed for play.</p><div class="sec">${tl('probes', 'Interstellar probes')}${tl('nearlight', 'Near-light colony ships')}${tl('warp', 'Warp field theory (speculative)')}${tl('gate', 'Jump gates (speculative)')}${tl('brane', 'Brane drive (science fiction)')}</div>`;
    const mine = E.worlds.filter(x => x.o === P); if (mine.length) h += `<div class="sec"><b>Our star colonies</b>${mine.map(x => `<div class="row"><span>${esc(x.name)} · ${esc(EG.STARS[x.star].name)}</span><span>${Math.round(x.pop)}k · drift ${Math.round(x.drift)}%</span></div>`).join('')}</div>`;
    const fly = [...E.probes, ...E.ships].filter(x => x.o === P); if (fly.length) h += `<div class="sec"><b>Under way</b>${fly.map(x => `<div class="row"><span>${x.w != null ? 'Colony ship' : 'Probe'} → ${esc(EG.STARS[x.star].name)}</span><span>${Math.max(0, Math.ceil((x.eta - G.S.t) / 24))}d</span></div>`).join('')}</div>`;
    const U = E.unis.filter(u => u.o === P); h += `<div class="sec"><b>Other universes</b>`; for (const u of U) { const ph = EG.physicsOf(u); h += `<div class="row"><span>${esc(u.name)}</span><span>${u.eta > G.S.t ? `crossing, ${Math.ceil((u.eta - G.S.t) / 24)}d` : `${u.worlds.filter(w => w.settled).length}/${u.worlds.length} worlds`}</span></div><div class="fnote">${esc(ph.name)}: ${esc(ph.desc)}</div><div class="wrapbtns">${u.worlds.map((w, k) => w.settled && SW.isDyn(`u${u.id}_${k}`) ? `<button class="mini" data-f="surface" data-b="u${u.id}_${k}">${esc(w.name)}</button>` : '').join('')}</div>`; }
    const aw = EG.arkProblem(G, P); h += `<button class="btn-go" data-f="ark" ${aw ? `disabled title="${esc(aw)}"` : ''}>Launch a brane ark ($${EG.ARK.money}B, ${EG.ARK.mat}⛏)</button>${aw ? `<div class="fnote">${esc(aw)}</div>` : ''}<div class="fnote">Science fiction, flagged as such: each universe has its own physics and settles itself once the ark arrives.</div></div>`;
    return h + `<p class="fhint">Click a star for its worlds.</p>`;
  }
}
