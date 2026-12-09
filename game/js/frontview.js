// The Frontier mode: a second map beside Earth, like a builder base (DESIGN.md "The Frontier", ROADMAP_FRONTIER.md F8).
// Switch with the planet button in the top bar. Earth keeps running while you are here, and you can ignore this for good.
// Controls follow the Earth map and Call of War: drag to pan, wheel or pinch to zoom, click a region or a force to
// select it, right-click (or the panel's Move button) to send the selected force; moving into a nation you are at peace
// with asks whether to declare war.
import { surface, hexXY, TERRAIN, BODY_KEYS } from './frontmap.js';
import * as FW from './frontwar.js';
import { PLAYER_COLOR } from './map.js';
import { sfx } from './sound.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const BODY_NAME = { luna: 'Moon', mars: 'Mars', belt: 'Asteroid belt', europa: 'Europa', titan: 'Titan' };
const RES_NAME = { ice: 'Water ice', metal: 'Metals', rare: 'Rare elements', he3: 'Helium-3', null: 'Regolith' };
// ground palettes: [low, high] RGB per body, and a tint per terrain
const PAL = {
  luna: [[78, 78, 82], [168, 166, 160]], mars: [[120, 58, 34], [206, 128, 82]], belt: [[58, 50, 44], [140, 118, 96]],
  europa: [[150, 170, 184], [232, 238, 240]], titan: [[120, 78, 30], [204, 150, 76]],
};
const TINT = { plains: 0, highlands: 0.22, crater: -0.18, canyon: -0.3, ice: 0.45, sea: -0.6, rock: 0.05 };
const SPACE = { luna: '#07090d', mars: '#0b0706', belt: '#05060a', europa: '#060a10', titan: '#0d0904' };
const PX = 26; // cache pixels per hex unit
const R = 1 / Math.sqrt(3); // pointy hex radius in hex units (hex width 1)

function hash(a, b) { let h = (a * 374761393 + b * 668265263) >>> 0; h = (h ^ (h >>> 13)) * 1274126177 >>> 0; return (h & 0xffff) / 0xffff; }
function hexPath(ctx, x, y, r) { ctx.moveTo(x, y - r); for (let i = 1; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3; ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } ctx.closePath(); }
const hexToRgb = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return [128, 128, 128]; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

export class FrontView {
  constructor(ui) {
    this.ui = ui; this.on = false; this.body = 'luna'; this.views = {}; this.sel = null; this.layers = {}; this.dirty = true;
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
    if (v) { const K = this.K(); const mine = K?.sites.find(s => s.o === this.P && s.bl); if (mine && !this.views[this.body]) this.body = mine.b; this.resize(); this.fit(); this.refresh(true); }
    $('#frontBtn')?.classList.toggle('on', v); sfx('click');
  }
  resize() { const r = this.cv.getBoundingClientRect(); const d = window.devicePixelRatio || 1; this.cv.width = Math.max(1, r.width * d); this.cv.height = Math.max(1, r.height * d); this.dpr = d; }
  fit() {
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
    this.bar.addEventListener('change', e => { if (e.target.id === 'froe') { FW.setROE(this.G, this.P, e.target.value); this.ui.toast(FW.ROE[e.target.value].name + ': ' + FW.ROE[e.target.value].desc); this.refresh(true); } });
    window.addEventListener('keydown', e => { if (!this.on || e.target.closest?.('input,textarea,select')) return; if (e.key === 'Escape') { this.sel = null; this.refresh(true); } });
  }
  zoomAt(x, y, f) { const v = this.view; const k = Math.max(6, Math.min(160, v.k * f)); f = k / v.k; v.x = x - (x - v.x) * f; v.y = y - (y - v.y) * f; v.k = k; }
  // screen → hex region (wrapping east–west), or a force plate
  hit(sx, sy) {
    const M = surface(this.body); const v = this.view; let x = (sx - v.x) / v.k, y = (sy - v.y) / v.k;
    for (const f of this.plates || []) if (Math.abs(sx - f.x) < f.w / 2 + 2 && Math.abs(sy - f.y) < f.h / 2 + 2) return { force: f.id, region: f.k };
    const r = Math.round(y / 0.866); if (r < 0 || r >= M.H) return null; let c = Math.round(x - (r % 2 ? 0.5 : 0)); c = ((c % M.W) + M.W) % M.W;
    const k = M.cells[r * M.W + c]; return k >= 0 ? { region: k } : null;
  }
  click(x, y) {
    const h = this.hit(x, y); const sel = this.sel;
    if (h?.force != null) { const a = this.K().troops.find(t => t.id === h.force); this.sel = { force: h.force, region: a?.loc }; sfx('select'); }
    else if (h) this.sel = { region: h.region, force: sel?.force != null && this.myForce(sel.force) ? sel.force : null }; else this.sel = null;
    this.refresh(true);
  }
  myForce(id) { return this.K().troops.find(t => t.id === id && t.o === this.P); }
  order(x, y) { const h = this.hit(x, y); if (!h || this.sel?.force == null) return; this.moveTo(this.sel.force, h.region); }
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
    const b = this.body; const M = surface(b); const K = this.K(); const sig = K.sites.filter(s => s.b === b).map(s => s.o).join(',') + '|' + this.P;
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
    this.layers[b] = { sig, cv }; return cv;
  }
  // ---- per frame ----
  draw(now) {
    if (!this.on || !this.view) return; const G = this.G; const K = this.K(); const ctx = this.ctx; const d = this.dpr; const W = this.cv.width / d, H = this.cv.height / d; const v = this.view; const b = this.body; const M = surface(b);
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.fillStyle = SPACE[b]; ctx.fillRect(0, 0, W, H);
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
      if (g.res && v.k > 10) { ctx.font = `700 ${Math.max(8, v.k * 0.3)}px "Barlow Condensed",sans-serif`; ctx.fillStyle = 'rgba(255,214,120,.85)'; ctx.fillText(({ ice: 'ICE', metal: 'METAL', rare: 'RARE', he3: 'He-3' })[g.res], x, y + v.k * 0.55); }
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
    const tabs = BODY_KEYS.map(b => { const mine = K.sites.filter(s => s.b === b && s.o === P).length; const tot = K.sites.filter(s => s.b === b).length; const held = K.sites.filter(s => s.b === b && s.o >= 0).length; return `<button data-f="body" data-b="${b}" class="${b === this.body ? 'on' : ''}" title="${held} of ${tot} regions claimed by someone">${BODY_NAME[b]}${mine ? ` <b>${mine}</b>` : ''}</button>`; }).join('');
    if (document.activeElement?.id !== 'froe') this.bar.innerHTML = `<button data-f="earth" class="fback" title="Back to Earth (the Frontier keeps running)">← Earth</button><div class="fbodies">${tabs}</div>
      <div class="fres"><span title="Materials: build, found outposts, make units">⛏ <b>${Math.round(r.mat)}</b></span><span title="Water ice: life support for crews (½ a day each)">💧 <b>${Math.round(r.ice)}</b></span><span title="Crew in service / room in habitats">👤 <b>${used}</b>/${used + Math.max(0, room)}</span></div>
      <span class="fsup">${pad ? `<button data-f="supply" data-n="1" title="$1B from Earth: 12 materials, 6 ice">Supply $1B</button><button data-f="supply" data-n="5" title="$5B: 60 materials, 30 ice">$5B</button>` : `<span class="fnote" title="Build a landing pad in one of your regions">No landing pad</span>`}</span>
      <label class="froe" title="Who decides when machines fire">ROE <select id="froe">${Object.entries(FW.ROE).map(([k, x]) => `<option value="${k}" ${k === roe ? 'selected' : ''}>${x.name}</option>`).join('')}</select></label>`;
    this.panel.innerHTML = this.panelHTML();
  }
  panelHTML() {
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
}
