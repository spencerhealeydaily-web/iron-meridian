import { paintAtlas } from './atlas.js';
import { marchPlan } from './march.js';
import { drawLandscape } from './landscape.js';
import { placeSites, transportNetwork, drawRoads, drawControl, drawWater } from './districts.js';
import { sites, entrySite } from './territory.js';
// Canvas map renderer: provinces, borders, armies, battles, missiles. Camera + input.
import { globe as getGlobe, project as gProject, invert as gInvert, earthToLL, llToEarth, NE, discR } from './globe.js';
import { UNITS } from './data.js';
import { getB } from './state.js';
import { BICON } from './icons.js';
import { buildingArtSVG, unitArtSVG, unitImgSrc, buildingImgSrc, unitSprite } from './art.js';
import { embPath } from './emblems.js';
import { drawSites, sitePoint, siteAt, localRoute } from './battlefield.js';
import { OIL, STEEL, URANIUM } from './data.js';
import { drawSymbol, drawToken, unitStyle, stackType, echelon } from './symbols.js';
import { badge, orderStrength, columnSize } from './forces.js';
import { supplyMapCached } from './supply.js';
import { provSeason } from './seasons.js';
import { opProgress, STAGES } from './ops.js';
import { airRange, kmScale, isAir } from './airwar.js';
import { MISSILES } from './missiles.js';
import { seen, ghosts, inSight } from './spy.js';
import { protestIn } from './politics.js';
import { provCrime, CORRIDORS } from './crime.js';
import { atWar, allied, hasTreaty, op, armyDomain, armyHolds, nm, pathDays, displayProg, armyStrength } from './sim.js';

const TAU = Math.PI * 2;
const GK = 731.1585762806722 * 0.8707; // globe radius in pixels per unit of map zoom (Natural Earth scale at the equator)
const COVER_RGB = { jungle: [28, 96, 44], forest: [62, 128, 66], farmland: [178, 202, 118], steppe: [206, 186, 128], desert: [236, 214, 160], tundra: [170, 188, 186], ice: [246, 249, 252], rock: [146, 136, 128], wetland: [96, 150, 160], urban: [176, 72, 150] };
const WORK_NAMES = { road: 'Road', tunnel: 'Tunnel', bridge: 'Bridge', rail: 'Rail' };
export const PLAYER_COLOR = '#3f6fc4';

function hashHue(code) { let h = 0; for (const c of code) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
function nationColor(code) { // map-paint colours: mid-tone and fairly saturated, softened by the terrain underneath
  const h = hashHue(code); const hue = (h % 360); const s = 30 + (h >> 9) % 16; const l = 46 + (h >> 13) % 10;
  return `hsl(${hue} ${s}% ${l}%)`;
}
const rgbOf = c => { const m = /^hsl\((\d+)\s+([\d.]+)%\s+([\d.]+)%\)/.exec(c); if (m) { const h = +m[1] / 360, s = +m[2] / 100, l = +m[3] / 100; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]; } const x = parseInt(c.slice(1), 16); return [x >> 16, (x >> 8) & 255, x & 255]; };
// the land under the paint: a muted version of the province's land cover (forest, farmland, desert…)
// Geographic map (the default, as in Call of War): provinces painted by what the land is, in a muted
// atlas palette, with no national colours at all. Nations show through bold inked borders and their names.
// Call of War–style campaign map: parchment land with muted forests, shaded by the relief
const GEO_TREE = [82, 100, 62]; // the ink of the little trees stippled over forest
const GEO_SEA = ['#255e75', '#123549']; // calm grey-blue: centre, edges
// pattern tiles: [size, draw(ctx, size)]; drawn once, deterministic
const prng = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const PAT = {
  wave: [96, (x) => { x.strokeStyle = 'rgba(214,228,232,0.30)'; x.lineWidth = 1; x.lineCap = 'round';
    for (const [a, b] of [[10, 14], [58, 8], [34, 40], [80, 52], [14, 70], [52, 82], [88, 90]]) { x.beginPath(); x.arc(a, b, 5, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); x.beginPath(); x.arc(a + 9, b, 5, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); } }],
  // little round-crowned trees, each with a shadow side and a stub of trunk, scattered loosely
  tree: [64, (x, S) => { const r = prng(97); const [R, G, B] = GEO_TREE;
    for (let i = 0; i < 34; i++) { const cx = r() * S, cy = r() * S, s = 1.5 + r() * 1.0;
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const X = cx + ox, Y = cy + oy; if (X < -4 || X > S + 4 || Y < -4 || Y > S + 4) continue;
        x.fillStyle = `rgba(${R - 30},${G - 30},${B - 25},0.45)`; x.fillRect(X - 0.4, Y + s * 0.5, 0.9, s * 0.9);
        x.beginPath(); x.arc(X, Y, s, 0, TAU); x.fillStyle = `rgba(${R},${G},${B},0.75)`; x.fill();
        x.beginPath(); x.arc(X - s * 0.3, Y - s * 0.3, s * 0.45, 0, TAU); x.fillStyle = 'rgba(200,210,160,0.35)'; x.fill(); } } }],
  // paper grain: fine speckle and a few faint fibres, near white, for a multiply pass
  paper: [256, (x, S) => { const r = prng(4242); const im = x.createImageData(S, S); const d = im.data;
    for (let i = 0; i < d.length; i += 4) { const v = 240 + r() * 15; d[i] = v; d[i + 1] = v - 1; d[i + 2] = v - 3; d[i + 3] = 255; } x.putImageData(im, 0, 0);
    x.strokeStyle = 'rgba(150,130,100,0.10)'; x.lineWidth = 0.7; for (let i = 0; i < 40; i++) { const a = r() * S, b = r() * S, an = r() * TAU, l = 6 + r() * 16; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(an + 0.4) * l / 2, b + Math.sin(an + 0.4) * l / 2, a + Math.cos(an) * l, b + Math.sin(an) * l); x.stroke(); } }],
};
const PAINT_COVER = { jungle: [70, 104, 58], forest: [92, 118, 72], farmland: [168, 172, 112], steppe: [178, 160, 110], desert: [206, 182, 132], tundra: [160, 166, 150], ice: [232, 234, 236], rock: [140, 128, 112], wetland: [102, 128, 104], urban: [150, 130, 112] };

// a sprawl of rooftops, made once per variant and reused: dense and taller in the middle, thinning out, with streets
const SPRITES = [];
// city art: miniature towns built from Kenney's isometric building tiles (CC0, kenney.nl), six variants
const CITY_IMG = typeof Image !== 'undefined' ? Array.from({ length: 6 }, (_, i) => { const im = new Image(); im.src = `data/art/city${i}.png`; return im; }) : [];
function citySprite(seed) {
  { const im = CITY_IMG[Math.abs(seed) % 6]; if (im?.complete && im.naturalWidth) return im; }
  const v = Math.abs(seed) % 8; if (SPRITES[v]) return SPRITES[v]; const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  let s = 1234567 + v * 7919; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const ROOF = ['#c98f86', '#b9787a', '#d9aaa1', '#a86868', '#c7a29a', '#8f8d93', '#b4a8a4', '#e2c3bb', '#9e5f62'];
  g.strokeStyle = 'rgba(70,60,55,.35)'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { const a = rnd() * TAU; g.beginPath(); g.moveTo(S / 2, S / 2); g.lineTo(S / 2 + Math.cos(a) * S * 0.48, S / 2 + Math.sin(a) * S * 0.48); g.stroke(); }
  const blobs = Array.from({ length: 4 }, () => [S / 2 + (rnd() - 0.5) * S * 0.35, S / 2 + (rnd() - 0.5) * S * 0.35, S * (0.18 + rnd() * 0.16)]);
  { const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * 0.48); gr.addColorStop(0, 'rgba(120,95,90,.35)'); gr.addColorStop(0.7, 'rgba(120,95,90,.18)'); gr.addColorStop(1, 'rgba(120,95,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); }
  for (let i = 0; i < 4200; i++) {
    const [bx, by, br] = blobs[i % blobs.length]; const a = rnd() * TAU, d = Math.pow(rnd(), 0.75) * br * 1.5; const x = bx + Math.cos(a) * d, y = by + Math.sin(a) * d; const far = Math.hypot(x - S / 2, y - S / 2) / (S / 2); if (far > 0.96 || rnd() < far * far * 0.9) continue;
    const w = 2.2 + rnd() * 3.6 * (1 - far * 0.45), h = 2.2 + rnd() * 3.6 * (1 - far * 0.45); const ang = Math.floor(rnd() * 4) * 0.4 - 0.6;
    g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = 'rgba(40,30,30,.45)'; g.fillRect(-w / 2 + 0.8, -h / 2 + 0.8, w, h); g.fillStyle = ROOF[Math.floor(rnd() * ROOF.length)]; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-w / 2, -h / 2, w, 0.8); g.restore();
  }
  return (SPRITES[v] = c);
}
export class MapView {
  constructor(canvas, G) {
    this.cv = canvas; this.ctx = canvas.getContext('2d'); this.G = G; const W = G.W;
    this.cam = { x: 0, y: 0, k: 1 }; this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.sel = null; this.selArmy = null; this.selArmies = new Set(); this.box = null; this.mode = 'geo'; this.hover = -1;
    this.onClick = () => {}; this.onRight = () => {}; this.hoverOrder = () => null; this.onDragMove = () => {}; this.onBoxSelect = () => {}; this.onLongPress = () => {}; this.boxMode = false; this.fling = null; this.coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches; this.preview = null; this.dragArmy = null; this.dirty = true; this.cacheOk = false;
    this.armyRects = []; this.battleRects = []; this.floats = []; this.frac = 0; this.stats = { redraws: 0 };
    // decode arcs
    const q = W.q;
    this.arcs = W.arcs.map(d => { const out = new Float32Array(d.length); let x = 0, y = 0; for (let i = 0; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; out[i] = x / q; out[i + 1] = y / q; } return out; });
    this.arcSides = new Map();
    this.paths = W.provinces.slice(0, W.P).map(p => { // land only: sea zones are grid cells, drawn and picked by zoneRect()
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
    this.colors = W.codes.map(c => nationColor(c)); this.rgb = [];
    this.colors[G.S.player] = PLAYER_COLOR;
    this.rebuildBorders(); this.rebuildLabels();
    this.cache = document.createElement('canvas');
    // terrain hillshade (neutral gray = flat), blended over province colors; loads in the background
    this.forceFlat = (() => { try { return localStorage.getItem('im-mapview') === 'flat'; } catch { return false; } })(); // Menu: the flat map instead of the globe
    this.relief = null; this.showRelief = (() => { try { return localStorage.getItem('im-relief') !== '0'; } catch { return true; } })();
    const img = new Image(); img.onload = () => { this.relief = img; this.invalidate(); setTimeout(() => { this.reliefLayers(); this.invalidate(); }, 30); }; img.onerror = () => {}; img.src = 'data/relief.jpg';
    // Clip Natural Earth II once on decode, outside the camera render loop.
    const earth=new Image();
    earth.onload=()=>{
      const layer=document.createElement('canvas');
      layer.width=W.w; layer.height=W.h;
      const c=layer.getContext('2d');
      for(const {path} of this.paths) c.fill(path,'evenodd');
      c.globalCompositeOperation='source-in';
      c.filter='contrast(1.16) saturate(1.35) brightness(.83)';
      c.drawImage(earth,0,0,W.w,W.h);
      this.earth=layer;
      this.invalidate();
    };
    earth.decoding='async';
    earth.src='data/earth.webp';
    this.bindInput(); this.resize();
    new ResizeObserver(() => this.resize()).observe(canvas);
  }
  setG(G) { this.G = G; this.rgb = []; this.colors = G.W.codes.map(c => nationColor(c)); this.colors[G.S.player] = PLAYER_COLOR; this.rebuildBorders(); this.rebuildLabels(); this.invalidate(); }
  invalidate() { this.cacheOk = false; this.dirty = true; this._links = null; this._worldDirty = true; this._detDirty = true; } // map data or look changed: redraw the base map
  camMoved() { this.dirty = true; this.camT = performance.now(); } // camera only: reuse the cached base map
  ownersChanged() { this.rebuildBorders(); this.rebuildLabels(); this.invalidate(); }

  rebuildBorders() {
    const o = this.G.S.prov.o; const coast = new Path2D(), nat = new Path2D(), prov = new Path2D(), front = new Path2D(); const fa = [];
    const add = (path, a) => { const pts = this.arcs[a]; for (let i = 0; i < pts.length; i += 2) i ? path.lineTo(pts[i], pts[i + 1]) : path.moveTo(pts[i], pts[i + 1]); };
    const P = this.G.S.player;
    for (const [a, s] of this.arcSides) {
      if (s.length === 1) { add(coast, a); continue; }
      const A = o[s[0]], B = o[s[1]];
      if (A === B) add(prov, a); else { add(nat, a); if ((A === P || B === P) && atWar(this.G, A, B)) { add(front, a); fa.push(a); } }
    }
    this.bCoast = coast; this.bNat = nat; this.bProv = prov; this.bFront = front; this.frontArcs = fa;
  }
  // one name per piece of a nation's land, so ground you capture carries your name. A piece is a run of provinces
  // with the same owner joined by land; tiny pieces get no room for a name when drawn.
  rebuildLabels() {
    const { W, S } = this.G; const o = S.prov.o; const seen = new Uint8Array(W.P); const out = [];
    for (const p0 of W.provinces) {
      if (p0.zone || p0.id >= W.P || seen[p0.id]) continue; const own = o[p0.id]; if (own == null || own < 0) continue;
      const A = { x: 0, y: 0, w: 0, area: 0 }; const st = [p0.id]; seen[p0.id] = 1; const x0 = p0.x;
      while (st.length) {
        const q = st.pop(); const p = W.provinces[q]; const w = Math.sqrt(p.area); let x = p.x; if (x - x0 > W.w / 2) x -= W.w; else if (x0 - x > W.w / 2) x += W.w; // across the date line
        A.x += x * w; A.y += p.y * w; A.w += w; A.area += p.area;
        for (const n of p.nb || []) if (n < W.P && !seen[n] && o[n] === own && !W.provinces[n].zone) { seen[n] = 1; st.push(n); }
      }
      if (A.w) out.push({ i: own, x: ((A.x / A.w) % W.w + W.w) % W.w, y: A.y / A.w, size: Math.sqrt(A.area) });
    }
    this.labels = out.sort((a, b) => b.size - a.size);
  }

  resize() {
    const r = this.cv.getBoundingClientRect(); if (!r.width) return;
    this.cv.width = Math.round(r.width * this.dpr); this.cv.height = Math.round(r.height * this.dpr);
    this.M = Math.round(Math.max(r.width, r.height) * 0.22); // cache margin around the screen, CSS px
    this.cache.width = Math.round((r.width + 2 * this.M) * this.dpr); this.cache.height = Math.round((r.height + 2 * this.M) * this.dpr);
    this.vw = r.width; this.vh = r.height;
    if (!this.inited) { this.inited = true; this.fitWorld(); }
    this.clampCam(); this.invalidate();
  }
  // the flat map, centred on the player's country (it wraps east–west, so the rest of the world sits either side)
  centerFlat() { const W = this.G.W; const S = this.G.S; const cap = W.provinces[S.nations[S.player]?.cap ?? 0]; this.fitWorld(); const c = this.cam; c.k *= 0.72; c.y = (this.vh - W.h * c.k) / 2; /* a little over one world across: what lies beyond each edge shows on the other side too */ if (cap) { c.x = this.vw / 2 - cap.x * c.k; this.clampCam(); } this.camMoved(); }
  // switch between the globe and the flat map (remembered in this browser)
  setFlat(flat) {
    this.forceFlat = !!flat; try { localStorage.setItem('im-mapview', flat ? 'flat' : 'globe'); } catch { }
    document.body.classList.toggle('flatmap', this.forceFlat); this.fling = null;
    if (flat) { this.globeMain = false; this.centerFlat(); } else this.globeMain = undefined; // the globe sets itself up on the next frame
    this.invalidate();
  }
  fitWorld() { const W = this.G.W; const k = Math.min(this.vw / W.w, this.vh / W.h) * 1.05; this.cam = { k, x: (this.vw - W.w * k) / 2, y: (this.vh - W.h * k) / 2 }; }
  minK() { return Math.min(this.vw / this.G.W.w, this.vh / this.G.W.h) * 0.6; } // zoomed out, the wrapped flat map shows more than one world across
  // offsets of the world's copies (one world-width apart) that overlap a strip of the screen [0, width]
  wrapOffs(x, width) { const mw = this.G.W.w * this.cam.k; const out = []; let o = -Math.ceil((x + mw) / mw) * mw; for (let n = 0; n < 8 && x + o < width; n++, o += mw) if (x + o + mw > 0) out.push(o); return out.length ? out : [0]; }
  clampCam() { const W = this.G.W, c = this.cam; if (this.globeMain) { c.k = Math.max(this.vh * 0.33 / GK, Math.min(160, c.k)); c.x = this.vw / 2; c.y = this.vh / 2; return; } c.k = Math.max(this.minK(), Math.min(160, c.k)); const mw = W.w * c.k, mh = W.h * c.k; c.x = ((c.x % mw) + mw) % mw - mw; if (c.x + mw < this.vw * 0.5) c.x += mw; c.y = Math.min(this.vh * 0.6, Math.max(this.vh * 0.4 - mh, c.y)); }
  toWorld(sx, sy) { if (this.globeMain) { const ll = gInvert(this.gview(), sx, sy); return ll ? llToEarth(ll[0], ll[1]) : [NaN, NaN]; } return [(sx - this.cam.x) / this.cam.k, (sy - this.cam.y) / this.cam.k]; }
  toScreen(x, y) { if (this.globeMain) { const [lon, lat] = earthToLL(x, y); const [sx, sy, z] = gProject(this.gview(), lon, lat); return z > 0.03 ? [sx, sy] : [-1e5, -1e5]; } return [x * this.cam.k + this.cam.x, y * this.cam.k + this.cam.y]; }
  focus(p, k) { const pr = this.G.W.provinces[p]; const c = this.cam; if (this.globeMain) { const [lon, lat] = earthToLL(pr.x, pr.y); this.gv.lon0 = lon; this.gv.lat0 = Math.max(-80, Math.min(80, lat)); c.k = Math.max(c.k, k || 3); c.x = this.vw / 2; c.y = this.vh / 2; this.clampCam(); this.camMoved(); return; } c.k = Math.max(c.k, k || 3); c.x = this.vw / 2 - pr.x * c.k; c.y = this.vh / 2 - pr.y * c.k; this.clampCam(); this.camMoved(); }
  zoomAt(sx, sy, f) { const c = this.cam; if (this.globeMain) { const ll = gInvert(this.gview(), sx, sy); c.k *= f; this.clampCam(); if (ll) this.grab(ll, sx, sy); this.camMoved(); return; } const [wx, wy] = this.toWorld(sx, sy); c.k *= f; this.clampCam(); c.x = sx - wx * c.k; c.y = sy - wy * c.k; this.clampCam(); this.camMoved(); }

  pick(sx, sy) {
    const site=siteAt(this,sx,sy);
    if(site && this.targetSites) return site;
    for (const r of this.battleRects) if (Math.hypot(sx - r.x, sy - r.y) <= r.r) return { battle: r.p, prov: r.p };
    for (const r of this.armyRects) if (sx >= r.x && sx <= r.x + r.w && sy >= r.y && sy <= r.y + r.h) return { army: r.a };
    if(site) return site;
    for (const r of this.ghostRects || []) if (sx >= r.x && sx <= r.x + r.w && sy >= r.y && sy <= r.y + r.h) return { ghost: r.g, prov: r.g.loc };
    let [x, y] = this.toWorld(sx, sy); x = ((x % this.G.W.w) + this.G.W.w) % this.G.W.w; const ctx = this.ctx; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    let hit = -1;
    for (let i = 0; i < this.paths.length; i++) { const b = this.paths[i].bb; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; if (ctx.isPointInPath(this.paths[i].path, x, y, 'evenodd')) { hit = i; break; } }
    ctx.restore();
    if (hit < 0 && this.G.W.seas) { const z = this.zoneAt(x, y); if (z != null) hit = z; } // open water: the sea zone under the pointer
    return { prov: hit };
  }
  // sea zones are cells of a regular grid; the zone's centre lies inside its own cell
  zoneRect(p) { const W = this.G.W, c = W.seas.size, pr = W.provinces[p]; return [Math.floor(pr.x / c) * c, Math.floor(pr.y / c) * c, c]; }
  zoneAt(x, y) {
    const W = this.G.W; if (!this._zg) { this._zg = new Map(); const c = W.seas.size; for (let p = W.P; p < W.NN; p++) { const pr = W.provinces[p]; this._zg.set(Math.floor(pr.x / c) + ',' + Math.floor(pr.y / c), p); } }
    const c = W.seas.size; return this._zg.get(Math.floor(x / c) + ',' + Math.floor(y / c)) ?? null;
  }
  drawZones(ctx, k) { // faint sea-zone grid once zoomed in, so fleets have places to go
    const W = this.G.W; if (!W.seas || k < 2.2) return; const c = this.cam, s = W.seas.size;
    const x0 = -c.x / k - s, y0 = -c.y / k - s, x1 = (this.vw - c.x) / k, y1 = (this.vh - c.y) / k;
    ctx.beginPath(); for (let p = W.P; p < W.NN; p++) { const pr = W.provinces[p]; if (pr.x < x0 || pr.x > x1 + s || pr.y < y0 || pr.y > y1 + s) continue; const [rx, ry] = this.zoneRect(p); ctx.rect(rx, ry, s, s); }
    ctx.strokeStyle = 'rgba(190,225,240,0.07)'; ctx.lineWidth = 1 / k; ctx.stroke();
  }

  bindInput() {
    const cv = this.cv; const pts = new Map(); let drag = null, pinch = null, moved = false, press = null, lastTap = null; const trail = [];
    const touchy = e => e.pointerType === 'touch' || e.pointerType === 'pen';
    this.grip = (x, y) => this.globeMain ? { ll: gInvert(this.gview(), x, y), lon0: this.gv.lon0, lat0: this.gv.lat0 } : {}; // dragging turns the globe: the place grabbed stays under the pointer
    const cancelPress = () => { if (press) { clearTimeout(press.timer); press = null; } };
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.offsetX, e.offsetY]); moved = false; this.fling = null;
      if (pts.size === 1) {
        drag = { x: e.offsetX, y: e.offsetY, cx: this.cam.x, cy: this.cam.y, btn: e.button, touch: touchy(e), ...this.grip(e.offsetX, e.offsetY) }; trail.length = 0; trail.push([performance.now(), e.offsetX, e.offsetY]);
        // Mouse, as in Call of War: left click selects and left drag pans; hold the right button and draw round
        // armies to lasso them (Shift + left drag, or the Lasso button, does the same). A right click gives orders.
        // On touch there is no right button: drag an army's marker to move it, or use the Lasso button.
        if (drag.touch) { if (this.boxMode) drag.box = true; else if (this.planning && e.button === 0) { const h = this.pick(e.offsetX, e.offsetY); if (h.army && h.army.o === this.G.S.player) drag.army = h.army; } }
        else if (this.planning && e.button===0 && !this.boxMode) {
          const h=this.pick(e.offsetX,e.offsetY);
          if(h.army && this.isSel(h.army)) drag.army=h.army;
        }
        else if (e.button === 2 || (e.button === 0 && (e.shiftKey || this.boxMode))) drag.box = true;
        // long-press (touch): province menu
        if (drag.touch && !drag.box) { const x = e.offsetX, y = e.offsetY; press = { timer: setTimeout(() => { if (!drag || moved || pts.size !== 1) return; drag.used = true; press = null; navigator.vibrate?.(12); this.onLongPress(this.pick(x, y), x, y); }, 480) }; }
      }
      else if (pts.size === 2) { cancelPress(); const [a, b] = [...pts.values()]; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; const [wx, wy] = this.toWorld(mx, my); pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, k: this.cam.k, wx, wy }; drag = null; this.preview = null; this.dragArmy = null; this.box = null; } });
    let hoverT = 0;
    cv.addEventListener('pointerleave', () => { if (this.hoverPreview) { this.preview = null; this.hoverPreview = false; } this.hover = -1; });
    cv.addEventListener('pointermove', e => { 
      if (!pts.has(e.pointerId)) { // the mouse moving with no button held: preview only while choosing an explicit order
        if (touchy(e)) return; const now = performance.now(); if (now - hoverT < 40) return; hoverT = now; const h = this.pick(e.offsetX, e.offsetY); this.hover = h.prov ?? -1; this.hoverSite=h.site;
        const list = this.hoverOrder(h); if (list && list.length) { this.setPreview(list, h.army ? h.army.loc : h.prov, e.shiftKey,h.site,h.army?.o); this.hoverPreview = !!this.preview; } else if (this.hoverPreview) { this.preview = null; this.hoverPreview = false; }
        cv.style.cursor=this.preview?(this.preview.attack?'crosshair':'pointer'):(h.army || h.site!=null)?'pointer':'';
        return; } pts.set(e.pointerId, [e.offsetX, e.offsetY]);
      if (pinch && pts.size === 2) { // pinch zooms and pans together: the world point under the fingers stays under them
        const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; const c = this.cam;
        if (this.globeMain) { this.zoomAt(mx, my, pinch.k * d / pinch.d / c.k); moved = true; return; } c.k = pinch.k * d / pinch.d; this.clampCam(); c.x = mx - pinch.wx * c.k; c.y = my - pinch.wy * c.k; this.clampCam(); this.camMoved(); moved = true; return;
      }
      if (drag) {
        const dx = e.offsetX - drag.x, dy = e.offsetY - drag.y; if (Math.abs(dx) + Math.abs(dy) > (drag.touch ? 10 : 5)) { moved = true; cancelPress(); }
        if (moved && drag.box) { const L = this.lasso || (this.lasso = [[drag.x, drag.y]]); const q = L[L.length - 1]; if (Math.hypot(e.offsetX - q[0], e.offsetY - q[1]) > 3) L.push([e.offsetX, e.offsetY]); this.box = { x0: drag.x, y0: drag.y, x1: e.offsetX, y1: e.offsetY }; return; }
        if (moved && drag.army && this.planning) { this.dragArmy = drag.army; const h = this.pick(e.offsetX, e.offsetY); this.setPreview(this.selArmies.has(drag.army) ? [...this.selArmies] : [drag.army], h.army ? h.army.loc : h.prov, e.shiftKey,h.site); return; }
        if (moved && this.globeMain) { this.spinning=true; if (drag.ll) this.grab(drag.ll, e.offsetX, e.offsetY); else { this.gv.lon0 = drag.lon0; this.gv.lat0 = drag.lat0; this.spin(dx, dy); } this.camMoved(); trail.push([performance.now(), e.offsetX, e.offsetY]); if (trail.length > 6) trail.shift(); }
        else if (moved) { this.cam.x = drag.cx + dx; this.cam.y = drag.cy + dy; this.clampCam(); this.camMoved(); trail.push([performance.now(), e.offsetX, e.offsetY]); if (trail.length > 6) trail.shift(); }
      }
    });
    const up = e => { 
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); this.spinning=false; cancelPress();
      if (pinch && pts.size === 1) { // one finger left after a pinch: carry on panning from it
        pinch = null; const [p] = [...pts.values()]; drag = { x: p[0], y: p[1], cx: this.cam.x, cy: this.cam.y, btn: 0, touch: true, used: true, ...this.grip(p[0], p[1]) }; moved = true; return;
      }
      if (pts.size < 2) pinch = null;
      if (drag?.used) { /* long-press handled it */ }
      else if (drag && moved && drag.box && pts.size === 0) { const L = this.lasso; this.lasso = null; this.box = null; if (L) this.onBoxSelect(this.armiesInLasso(L), e); }
      else if (drag && moved && drag.army && pts.size === 0) { const pv = this.preview; this.dragArmy = null; this.preview = null; const target=siteAt(this,e.offsetX,e.offsetY); if(target) this.onDragMove(drag.army,target.prov,e.shiftKey,target.site); else if (pv && pv.items.some(it => it.a === drag.army) && (pv.dest !== drag.army.loc || pv.add)) this.onDragMove(drag.army, pv.dest, pv.add); }
      else if (drag && moved && pts.size === 0 && (drag.touch || this.globeMain)) { // flick: keep gliding (the globe keeps turning)
        const now = performance.now(); const t0 = trail.find(t => now - t[0] < 120); const t1 = trail[trail.length - 1];
        if (t0 && t1 && t1[0] > t0[0] && now - t1[0] < 60) { const vx = (t1[1] - t0[1]) / (t1[0] - t0[0]), vy = (t1[2] - t0[2]) / (t1[0] - t0[0]); if (Math.hypot(vx, vy) > 0.3) this.fling = { vx, vy, t: now }; }
      }
      else if (drag && !moved && pts.size === 0) {
        const hit = this.pick(e.offsetX, e.offsetY);
        if (drag.touch) { // double-tap zooms in
          const now = performance.now(); if (lastTap && now - lastTap.t < 320 && Math.hypot(e.offsetX - lastTap.x, e.offsetY - lastTap.y) < 30) { lastTap = null; this.zoomAt(e.offsetX, e.offsetY, 2); if (pts.size === 0) drag = null; return; }
          lastTap = { t: now, x: e.offsetX, y: e.offsetY };
        }
        if (drag.btn === 2) this.onRight(hit, e); else this.onClick(hit, e);
      }
      if (pts.size === 0) drag = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); this.spinning=false; cancelPress(); drag = null; pinch = null; this.dragArmy = null; this.preview = null; this.box = null; this.lasso = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); this.zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
    cv.addEventListener('dblclick', e => { if (e.pointerType !== 'touch' && !this.coarse) this.zoomAt(e.offsetX, e.offsetY, 2); });
  }

  // ---- the globe: the Earth is shown as a globe, kept centred. Dragging and the arrow keys turn it; the
  // wheel or a pinch zooms. this.cam keeps the screen position of the globe's centre (x, y) and the zoom (k: screen
  // pixels per map unit at the centre), so the rest of the map code works as before; toScreen and toWorld go through
  // the globe. The world is drawn once as a texture; the part in view is drawn again, sharp, as a detail texture. ----
  initGlobe() {
    this.globeMain = !!getGlobe().ok && !this.forceFlat; document.body.classList.toggle('flatmap', !this.globeMain); if (!this.globeMain) { if (this.inited) this.centerFlat(); return; } const S = this.G.S; const cap = this.G.W.provinces[S.nations[S.player]?.cap ?? 0];
    const [lon, lat] = cap ? earthToLL(cap.x, cap.y) : [0, 20]; this.gv = { lon0: lon, lat0: Math.max(-60, Math.min(70, lat)) }; this.cam = { x: this.vw / 2, y: this.vh / 2 + 10, k: this.vh * 0.9 / GK }; this.clampCam(); this._worldDirty = true; this._detDirty = true;
  }
  // turn the globe so that the place ll = [lon, lat] sits under the screen point (sx, sy): dragging and zooming
  grab(ll, sx, sy) { const g = this.gv; for (let i = 0; i < 4; i++) { const q = gInvert(this.gview(), sx, sy); if (!q) break; const dl = ((ll[0] - q[0] + 540) % 360) - 180, dp = ll[1] - q[1]; if (Math.abs(dl) + Math.abs(dp) < 1e-4) break; g.lon0 = ((g.lon0 + dl + 540) % 360) - 180; g.lat0 = Math.max(-80, Math.min(80, g.lat0 + dp)); } }
  // turn by a screen distance in pixels (a fling, or a drag that started off the globe)
  spin(dx, dy) { const r = this.cam.k * GK; const g = this.gv; g.lon0 = ((g.lon0 - dx / r * 57.3 / Math.max(0.3, Math.cos(g.lat0 / 57.3)) + 540) % 360) - 180; g.lat0 = Math.max(-80, Math.min(80, g.lat0 + dy / r * 57.3)); }
  gview() { return { cx: this.cam.x, cy: this.cam.y, r: this.cam.k * GK, lon0: this.gv.lon0, lat0: this.gv.lat0 }; }
  // the arrow keys: a step is smaller when zoomed in
  turnGlobe(dx, dy) { if (!this.globeMain) return; const r = this.cam.k * GK; const s = Math.min(1, this.vh * 0.9 / r); const g = this.gv; g.lon0 = ((g.lon0 + dx * s + 540) % 360) - 180; g.lat0 = Math.max(-80, Math.min(80, g.lat0 + dy * s)); this.camMoved(); }
  // a line through map points, drawn on the globe (broken where it goes round the back)
  gLine(ctx, pts) { let on = false; for (const [x, y] of pts) { const [sx, sy] = this.toScreen(x, y); if (sx < -5e4) { on = false; continue; } on ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); on = true; } }
  // draw part of the flat map (a box in map units) at k pixels per unit into a canvas
  renderRegion(cv, x0, y0, k, w, h) {
    const save = { vw: this.vw, vh: this.vh, cam: this.cam, M: this.M, dpr: this.dpr, cacheCam: this.cacheCam, globeMain: this.globeMain };
    cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); this.vw = cv.width; this.vh = cv.height; this.M = 0; this.dpr = 1; this.cam = { x: -x0 * k, y: -y0 * k, k }; this.globeMain = false;
    try { const c = cv.getContext('2d'); this.drawLand(c); c.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); this.drawZones(c, k); } finally { Object.assign(this, save); this.cacheCam = save.cacheCam; } return cv;
  }
  updateGlobeTex(now) {
    const gl = getGlobe(); const { W } = this.G; const k = this.cam.k;
    if (!this._gtex || (this._worldDirty && now - (this._gtexT || 0) > 2500)) { this._gtex = this.renderRegion(this._gtex || document.createElement('canvas'), 0, 0, 4096 / W.w, 4096, W.h * 4096 / W.w); gl.setTexture(this._gtex); this._gtexT = now; this._worldDirty = false; }
    // The global texture fills outside the last detail tile during a gesture.
    // Defer expensive canvas rasterization and GPU uploads until the view rests.
    if (this.interacting && this._det) return;
    // the box of the map in view: sample the screen, unwrap east–west around the centre
    if (k < 1.2) { if (this._det) { this._det = null; gl.setDetail(null, null); } return; }
    const o = this.gview(); const cx0 = earthToLL(...this.toWorldC()); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const midX = llToEarth(cx0[0], cx0[1])[0];
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const ll = gInvert(o, this.vw * i / 8, this.vh * j / 8); if (!ll) continue; let [x, y] = llToEarth(ll[0], ll[1]); if (x - midX > W.w / 2) x -= W.w; else if (midX - x > W.w / 2) x += W.w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (!isFinite(x0) || x1 - x0 > W.w * 0.6) { if (this._det) { this._det = null; gl.setDetail(null, null); } return; }
    // Compare camera scale with the previous camera scale. The baked detail
    // texture may have been downsampled to fit the WebGL size limit.
    const D=this._det, ratio=D?k/D.cameraScale:1;
    const moving=now-(this.camT||0)<150;
    const inside=D && x0>=D.x0 && x1<=D.x1 && y0>=D.y0 && y1<=D.y1
      && (moving ? ratio<2 && ratio>.5 : ratio<1.5 && ratio>.66);
    if (!inside || (this._detDirty && now - (D?.t || 0) > 800)) {
      const mx = (x1 - x0) * 0.3, my = (y1 - y0) * 0.3; x0 -= mx; x1 += mx; y0 = Math.max(0, y0 - my); y1 = Math.min(W.h, y1 + my); const kd = Math.min(k * 1.15, 3600 / (x1 - x0), 3600 / (y1 - y0));
      const base = this.renderRegion(D?.base || document.createElement('canvas'), x0, y0, kd, (x1 - x0) * kd, (y1 - y0) * kd); this._det = { base, x0, y0, x1, y1, cameraScale:k, k: kd, t: now, cv: D?.cv || document.createElement('canvas') }; this._detDirty = false; this._detKey = null;
    }
    // the selection and the province under the pointer, drawn onto the detail
    const Dt = this._det; const key = this.sel + ':' + (moving?-1:this.hover) + ':' + Dt.t; if (this._detKey !== key) { this._detKey = key; const c = Dt.cv; c.width = Dt.base.width; c.height = Dt.base.height; const g = c.getContext('2d'); g.drawImage(Dt.base, 0, 0);
      for (const off of [-W.w, 0, W.w]) { g.setTransform(Dt.k, 0, 0, Dt.k, (off - Dt.x0) * Dt.k, -Dt.y0 * Dt.k);
        if (this.sel != null && this.sel >= 0 && this.sel < W.P) { g.fillStyle = 'rgba(248,203,114,0.09)'; g.fill(this.paths[this.sel].path, 'evenodd'); this.highlight(g,Dt.k); }
        if (!moving && this.hover >= 0 && this.hover < W.P && this.hover !== this.sel) { g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 1.4 / Dt.k; g.stroke(this.paths[this.hover].path); } }
      gl.setDetail(c, [Dt.x0, Dt.y0, Dt.x1, Dt.y1]); }
  }
  toWorldC() { const ll = gInvert(this.gview(), this.vw / 2, this.vh / 2) || [this.gv.lon0, this.gv.lat0]; return llToEarth(ll[0], ll[1]); }
  drawGlobe(now) {
    const ctx = this.ctx, d = this.dpr; const { S, W } = this.G; const o = this.gview(); const gl = getGlobe(); const R0 = discR(o);
    if (this.fling) { const f = this.fling; const dt = Math.min(50, now - f.t); f.t = now; this.spin(f.vx * dt, f.vy * dt); this.camMoved(); const decay = Math.pow(0.0035, dt / 1000); f.vx *= decay; f.vy *= decay; if (Math.hypot(f.vx, f.vy) < 0.02) this.fling = null; }
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, this.vw, this.vh);
    if (R0 < Math.hypot(this.vw, this.vh)) for (let i = 0; i < 160; i++) { const h = (i * 2654435761 >>> 0) / 4294967296, h2 = (i * 1597334677 >>> 0) / 4294967296; const x = h * this.vw, y = h2 * this.vh; if (Math.hypot(x - o.cx, y - o.cy) < R0 * 1.05) continue; ctx.fillStyle = `rgba(255,255,255,${0.15 + (i % 5) * 0.08})`; ctx.fillRect(x, y, 1.2, 1.2); }
    this.interacting=!!this.spinning || !!this.fling || (this.camT!=null && now-this.camT<180);
    this.updateGlobeTex(now); gl.mount('gearth', this.cv);
    // Keep the text and unit canvas sharp, including on high-density screens.
    const terrainDpr=this.interacting ? Math.min(1,d) : d;
    gl.render(this.vw, this.vh, terrainDpr, o, { earth: true, glow: [0.55, 0.78, 1] }); // composited by the page under this canvas
    // routes of our armies (and of a selected one), on the globe
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    this.trackArrivals(now); // [Claude] own routes only, kept until arrival or cancellation
    for (const a of S.armies) { if (!a.path.length || a.o !== S.player) continue; const [sx, sy] = this.armyPos(a); const pts = [[sx, sy], ...a.path.map((p,i)=>this.routePoint(a,p,a.path[i-1]??a.loc))]; const atk = this.hostile(a.path[a.path.length - 1]); const sel = this.isSel(a);
      ctx.beginPath(); this.gLine(ctx, pts); ctx.strokeStyle = 'rgba(15,15,12,0.45)'; ctx.lineWidth = sel ? 4.6 : 3.6; ctx.stroke(); ctx.strokeStyle = atk ? '#ff8a72' : '#f4f1e0'; ctx.lineWidth = sel ? 2.4 : 1.8; ctx.setLineDash([7, 4]); ctx.lineDashOffset = -now / 50; ctx.stroke(); ctx.setLineDash([]);
      const [ex, ey] = this.toScreen(pts.at(-1)[0], pts.at(-1)[1]); const [px, py] = this.toScreen(pts.at(-2)[0], pts.at(-2)[1]); if (ex > -5e4 && px > -5e4) { const ang = Math.atan2(ey - py, ex - px), L = sel ? 9 : 7; ctx.beginPath(); ctx.moveTo(ex + Math.cos(ang) * L * 0.4, ey + Math.sin(ang) * L * 0.4); ctx.lineTo(ex - Math.cos(ang - 0.5) * L, ey - Math.sin(ang - 0.5) * L); ctx.lineTo(ex - Math.cos(ang + 0.5) * L, ey - Math.sin(ang + 0.5) * L); ctx.closePath(); ctx.fillStyle = atk ? '#ff8a72' : '#f4f1e0'; ctx.fill(); } }
    for (const a of S.armies) { if (!a.mis) continue; const mine = a.o === S.player; if (!mine && S.prov.o[a.mis.p] !== S.player && !this.isSel(a)) continue; const b = W.provinces[a.loc], t = W.provinces[a.mis.p]; ctx.beginPath(); this.gLine(ctx, [[b.x, b.y], [(b.x * 2 + t.x) / 3, (b.y * 2 + t.y) / 3], [(b.x + t.x * 2) / 3, (b.y + t.y * 2) / 3], [t.x, t.y]]); ctx.strokeStyle = mine ? 'rgba(255,190,90,.7)' : 'rgba(255,90,80,.7)'; ctx.lineWidth = 1.4; ctx.setLineDash([2, 4]); ctx.stroke(); ctx.setLineDash([]); }
    // everything else is drawn in screen space and lands on the globe through toScreen
    this.armyRects = []; this.battleRects = []; this.ghostRects = []; this._wrapI = 0;
    this.drawLabels(ctx); this.drawSnow(ctx); this.drawWorks(ctx, now); drawSites(this,ctx); this.drawBlown(ctx); this.drawOps(ctx, now); this.drawFront(ctx, now); this.drawArmies(ctx); this.drawEtas(ctx); this.drawArrivals(ctx, now); this.drawBattles(ctx, now); this.drawFloats(ctx, now); this.drawPreview(ctx);
    if (this.mode === 'crime') this.drawDrugRoutes(ctx); if (this.mode === 'migration') this.drawMigrationFlows(ctx);
    ctx.setTransform(d, 0, 0, d, 0, 0); this.drawFx(ctx);
    ctx.font = '600 11px "Barlow Condensed", sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(230,240,245,.55)'; ctx.fillText('DRAG OR ARROW KEYS TO TURN THE GLOBE · WHEEL TO ZOOM', 72, this.vh - 50);
  }

  fillColor(p) {
    const { S, W } = this.G; const o = S.prov.o[p]; const P = S.player;
    switch (this.mode) {
      case 'airdef': { // each province's defense against missiles: air defense within 300 km and national missile defense
        const c = this.adCover(p); const t = c.cruise / MISSILES.cruise.cap;
        if (c.cruise < 0.01 && c.ballistic < 0.01) return '#d9d6cf';
        return c.ballistic >= 0.2 ? `hsl(${265 - t * 30} ${40 + t * 30}% ${76 - t * 34}%)` : `hsl(205 ${35 + t * 40}% ${80 - t * 40}%)`;
      }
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
      case 'terrain': {
        const t = W.provinces[p].t; if (!t) return '#bbb'; let r = 0, g = 0, b = 0, n = 0;
        t.lc.forEach((v, i) => { if (!v) return; const c = COVER_RGB[W.terrain.cover[i]]; r += c[0] * v; g += c[1] * v; b += c[2] * v; n += v; });
        if (!n) return '#bbb'; r /= n; g /= n; b /= n;
        const ss = provSeason(W, p, S.t); // the season shows: mud browns the land, deep cold frosts it
        if (ss.mud) { r = r * 0.6 + 110 * 0.4; g = g * 0.6 + 82 * 0.4; b = b * 0.6 + 50 * 0.4; }
        if (ss.cold && ss.winter > 0.6) { r = r * 0.55 + 235 * 0.45; g = g * 0.55 + 242 * 0.45; b = b * 0.55 + 250 * 0.45; }
        return `rgb(${r | 0},${g | 0},${b | 0})`;
      }
      case 'supply': {
        const sm = supplyMapCached(this.G, P); const lv = sm.lvl[p];
        if (sm.cost[p] === 0) return o === P ? '#9fcfa0' : '#b9d9b9'; // home ground (yours, or allied)
        if (!Number.isFinite(sm.cost[p]) || lv <= 0) return '#c9c7c2';
        const h = Math.round(lv * 120); return `hsl(${h} 62% ${58 - lv * 8}%)`; // red → amber → green
      }
      case 'migration': { // net migration: blue where people arrive, orange where they leave
        const pop = Math.max(1, W.coreProvs[o]?.reduce((t, q) => t + S.prov.pop[q], 0) || 1); const r = (S.mig?.[o] || 0) * 52 / pop * 100; // % of the population a year
        const v = Math.max(-1, Math.min(1, r / 0.6)); return v >= 0 ? `hsl(205 ${25 + v * 50}% ${80 - v * 35}%)` : `hsl(28 ${25 - v * 55}% ${80 + v * 28}%)`;
      }
      case 'crime': { // organised crime: pale where it's weak, deep red where cartels run things
        const v = provCrime(this.G, p) / 100; return `hsl(${Math.round(45 - v * 45)} ${30 + v * 55}% ${82 - v * 42}%)`;
      }
      case 'geo': {
        const t = W.provinces[p].t; let r = 130, g = 146, b = 108;
        if (t) { let n = 0; r = g = b = 0; t.lc.forEach((v, i) => { if (!v) return; const c = PAINT_COVER[W.terrain.cover[i]] || [130, 146, 108]; r += c[0] * v; g += c[1] * v; b += c[2] * v; n += v; }); if (n) { r /= n; g /= n; b /= n; } else { r = 130; g = 146; b = 108; } }
        return 'rgb('+[r,g,b].map(Math.round).join(',')+')';
      }
      default: { // political: the nation's colour washed over its land cover, so terrain reads through the borders
        const t = W.provinces[p].t; const nc = this.rgb[o] || (this.rgb[o] = rgbOf(this.colors[o]));
        let r = 150, g = 145, b = 120;
        if (t) { let n = 0; r = g = b = 0; t.lc.forEach((v, i) => { if (!v) return; const c = PAINT_COVER[W.terrain.cover[i]] || [150, 145, 120]; r += c[0] * v; g += c[1] * v; b += c[2] * v; n += v; }); if (n) { r /= n; g /= n; b /= n; } else { r = 150; g = 145; b = 120; } }
        const a = o === S.player ? 0.6 : 0.55; return `rgb(${(nc[0] * a + r * (1 - a)) | 0},${(nc[1] * a + g * (1 - a)) | 0},${(nc[2] * a + b * (1 - a)) | 0})`;
      }
    }
  }
  // borders drawn by what they are (terrain map mode): mountains, hills, rivers. Built once, terrain doesn't move.
  terrainBorders() {
    if (this.tb) return this.tb; const W = this.G.W; const mtn = new Path2D(), hill = new Path2D(), riv = new Path2D();
    for (const [a, sides] of this.arcSides) {
      if (sides.length !== 2) continue; const [p, q] = sides; const e = W.edges[p].find(e => e.to === q && !e.sea); if (!e?.terr) continue;
      const t = e.terr; const path = t.kind === 3 || (t.rr >= 0 && t.rr <= 5) ? riv : t.sev >= 2 ? mtn : t.sev === 1 ? hill : null; if (!path) continue;
      const pts = this.arcs[a]; path.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) path.lineTo(pts[i], pts[i + 1]);
    }
    return (this.tb = { mtn, hill, riv });
  }

  // cached pattern tiles for the campaign-map look, made once (screen-sized: scaled by 1/k when used)
  patTile(key, S, draw) {
    const c = this._pt || (this._pt = {}); if (c[key] === undefined) { try { const cv = document.createElement('canvas'); cv.width = cv.height = S; draw(cv.getContext('2d'), S); c[key] = cv; } catch { c[key] = null; } }
    return c[key];
  }
  pattern(ctx, key, k) { const t = this.patTile(key, ...PAT[key]); if (!t) return null; const p = ctx.createPattern(t, 'repeat'); p.setTransform(new DOMMatrix().scale(1 / k)); return p; }
  wavePattern(ctx) { const t = this.patTile('wave', ...PAT.wave); return t ? ctx.createPattern(t, 'repeat') : null; }
  // the share of each province under forest or jungle (0..1), for the tree stipple
  forestShare() {
    if (this._fs) return this._fs; const W = this.G.W; const f = new Float32Array(W.P); const fi = W.terrain.cover.indexOf('forest'), ji = W.terrain.cover.indexOf('jungle');
    for (let p = 0; p < W.P; p++) { const t = W.provinces[p].t; if (!t) continue; let n = 0; t.lc.forEach(v => n += v || 0); if (n) f[p] = ((t.lc[fi] || 0) + (t.lc[ji] || 0)) / n; }
    return (this._fs = f);
  }
  // the hillshade split into a shadow layer and a light layer (alpha from how far each pixel is from flat grey),
  // so the relief darkens and lightens the parchment without pushing its colour about as 'overlay' does
  reliefLayers() {
    if (this._rl !== undefined) return this._rl; this._rl = null; const im = this.relief; if (!im) return null;
    try { const t0 = performance.now(); const w = im.naturalWidth, h = im.naturalHeight; const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
      // the shading is a mix of a blurred relief (soft, broad slopes that read from afar) and the sharp one (the ridges)
      const src = mk(); const sg = src.getContext('2d', { willReadFrequently: true }); sg.drawImage(im, 0, 0); const d = sg.getImageData(0, 0, w, h).data;
      sg.filter = 'blur(3px)'; sg.drawImage(im, 0, 0); sg.filter = 'none'; const db = sg.getImageData(0, 0, w, h).data;
      const sh = mk(), li = mk(); const sd = sh.getContext('2d').createImageData(w, h), ld = li.getContext('2d').createImageData(w, h); const S = sd.data, L = ld.data;
      for (let i = 0; i < d.length; i += 4) { const v = (db[i] - 128) * 0.65 + (d[i] - 128) * 0.45;
        if (v < 0) { S[i] = 70; S[i + 1] = 62; S[i + 2] = 54; S[i + 3] = Math.min(215, -v * 3.2); }
        else if (v > 0) { L[i] = 255; L[i + 1] = 252; L[i + 2] = 240; L[i + 3] = Math.min(190, v * 2.6); } }
      sh.getContext('2d').putImageData(sd, 0, 0); li.getContext('2d').putImageData(ld, 0, 0); this._rl = { sh, li }; this.stats.reliefMs = Math.round(performance.now() - t0);
    } catch { this._rl = null; }
    return this._rl;
  }
  biomeTiles(ctx,k,visible) {
    if(k<1.8) return;
    if(!this._biomes) {
      this._biomes=[];
      const img=new Image();
      img.onload=()=>{
        for(let i=0;i<4;i++) {
          // Mirror the edges for continuous tiling with no seams.
          const tile=document.createElement('canvas'); tile.width=tile.height=1024;
          const c=tile.getContext('2d');
          for(const dx of [-1,1]) for(const dy of [-1,1]) {
            c.setTransform(dx,0,0,dy,512,512);
            c.drawImage(img,3+627*(i%2),3+627*(i>>1),620,620,0,0,512,512);
          }
          this._biomes.push(tile);
        }
        this.invalidate();
      };
      img.src='assets/districts/terrain.webp';
    }
    if(!this._biomes.length) return;
    const scale=Math.max(.086,.46/k);
    const patterns=this._biomes.map(t=>{const pat=ctx.createPattern(t,'repeat'); pat.setTransform(new DOMMatrix().scale(scale)); return pat;});
    ctx.save();
    for(const i of visible) {
      const t=this.G.W.provinces[i].t;
      if(!t || t.lc[6]>40 || t.lc[5]>55) continue;
      const type=t.lc[4]>40?3:t.sl>17||t.lc[7]>45?2:t.lc[0]+t.lc[1]>40?1:0;
      ctx.globalAlpha=Math.min(.68,(k-1.8)*.058)*(t.lc[3]>60 ? .44 : 1);
      ctx.fillStyle=patterns[type]; ctx.fill(this.paths[i].path,'evenodd');
    }
    ctx.restore();
  }
  drawLand(ctx) {
    const { S, W } = this.G; const M = this.M; const c = { x: this.cam.x + M, y: this.cam.y + M, k: this.cam.k }, d = this.dpr; const k = c.k;
    const VW = this.vw + 2 * M, VH = this.vh + 2 * M; this.cacheCam = { ...this.cam };
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const geo = this.mode === 'geo';
    const far=geo ? Math.max(0,Math.min(1,(7-k)/5)) : 0;
    const natural=this.earth && this.showRelief ? far*far*(3-2*far) : 0;
    const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#5f7c86'); g.addColorStop(1, '#55717b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    const fs = geo ? this.forestShare() : null; const rl = this.relief && this.showRelief ? this._rl : null; // built off the first frame, once the relief image loads
    // the world wraps east–west like a globe: draw every copy that shows
    for (const off of this.wrapOffs(c.x, VW)) { const cx = c.x + off;
      ctx.setTransform(d * k, 0, 0, d * k, d * cx, d * c.y);
      const og = ctx.createRadialGradient(W.w / 2, W.h / 2, W.h * 0.1, W.w / 2, W.h / 2, W.w * 0.62); og.addColorStop(0, GEO_SEA[0]); og.addColorStop(1, GEO_SEA[1]);
      ctx.fillStyle = og; ctx.fillRect(0, 0, W.w, W.h); // the ocean fills the whole strip so the copies meet without a seam
      { const pat = this.pattern(ctx, 'wave', k); if (pat) { ctx.save(); ctx.fillStyle = pat; ctx.globalAlpha = .55*(1-far); ctx.fillRect(0, 0, W.w, W.h); ctx.restore(); } } // gentle wave strokes, screen-sized
      ctx.strokeStyle = 'rgba(220,232,236,0.08)'; ctx.lineWidth = 1 / k; ctx.stroke(this.grat);
      // lighter shallows along the coasts (the land covers the inner half), then a pale shoreline
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(150,180,188,0.16)'; ctx.lineWidth = (26-20*far) / k; ctx.stroke(this.bCoast);
      ctx.strokeStyle = 'rgba(160,190,196,0.20)'; ctx.lineWidth = (13-9*far) / k; ctx.stroke(this.bCoast);
      ctx.strokeStyle = 'rgba(184,208,210,0.30)'; ctx.lineWidth = (5-3*far) / k; ctx.stroke(this.bCoast);
      const x0 = -cx / k, y0 = -c.y / k, x1 = (VW - cx) / k, y1 = (VH - c.y) / k;
      const vis = [];
      for (let i = 0; i < this.paths.length; i++) {
        const b = this.paths[i].bb; if (b[2] < x0 || b[0] > x1 || b[3] < y0 || b[1] > y1) continue; vis.push(i);
        const fc = this.fillColor(i); ctx.fillStyle = fc; ctx.fill(this.paths[i].path, 'evenodd');
        if (geo) { ctx.strokeStyle = fc; ctx.lineWidth = 1 / k; ctx.stroke(this.paths[i].path); } // a hairline in the same colour closes the seams between fills
      }
      if(natural) {
        ctx.save();
        ctx.globalAlpha=.95*natural;
        ctx.drawImage(this.earth,0,0,W.w,W.h);
        ctx.restore();
      }
      if(geo && (k<10 || !this._atlas?.length)) this.biomeTiles(ctx,k,vis);
      for(const i of vis) {
        const b=this.paths[i].bb;
        if (S.prov.fall[i] > 1) { ctx.fillStyle = `rgba(180,200,40,${Math.min(0.55, S.prov.fall[i] / 140)})`; ctx.fill(this.paths[i].path, 'evenodd'); }
        if (!S.fronts[i] && this.mode==='diplomatic' && W.cidx[W.provinces[i].c]!==S.prov.o[i]) {
          ctx.save(); ctx.clip(this.paths[i].path,'evenodd');
          ctx.strokeStyle=this.colors[W.cidx[W.provinces[i].c]]; ctx.globalAlpha=.55;
          ctx.lineWidth=3/k; ctx.beginPath();
          for(let x=b[0]-(b[3]-b[1]);x<b[2];x+=9/k) { ctx.moveTo(x,b[3]); ctx.lineTo(x+b[3]-b[1],b[1]); }
          ctx.stroke(); ctx.restore();
        }
      }
      // forests: a stipple of little trees, as thick as the province is wooded
      if (geo && k<10) { const tp = this.pattern(ctx, 'tree', k); if (tp) { ctx.save(); ctx.fillStyle = tp;
        for (const i of vis) { const f = fs[i]; if (f < 0.1) continue; ctx.globalAlpha = Math.min(.68, .18 + (f-.1)) * Math.min(1,Math.max(0,(k-.8)/3),(10-k)/3); ctx.fill(this.paths[i].path, 'evenodd'); }
        ctx.restore(); } }
      if (rl) { // the hillshade: a soft shadow pass and a light pass, strongest at the zooms the 4000px relief suits
        const a = k <= 3 ? 0.82 + 0.06 * Math.log2(Math.max(1, k)) : Math.max(0.38, 0.92 - 0.3 * Math.log2(k / 3));
        ctx.save(); ctx.imageSmoothingQuality = 'high'; ctx.globalAlpha = a*(1-.72*natural)*Math.min(1,.32+k*.22); ctx.drawImage(rl.sh, 0, 0, W.w, W.h); ctx.globalAlpha = a * .7*(1-.72*natural); ctx.drawImage(rl.li, 0, 0, W.w, W.h); ctx.restore();
      } else if (this.relief && this.showRelief) {
        ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.6; ctx.drawImage(this.relief, 0, 0, W.w, W.h); ctx.restore();
      }
      if (geo) { const pp = this.pattern(ctx, 'paper', k); if (pp) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = pp; ctx.fillRect(0, 0, W.w, W.h); ctx.restore(); } } // a faint paper grain over it all
      if(geo) paintAtlas(ctx,this,k,vis);
      if(geo && k>6 && !this._atlas?.length) for(const i of vis) {
        ctx.save(); ctx.clip(this.paths[i].path,'evenodd'); drawLandscape(ctx,this,i,k); ctx.restore();
      }
      const water=geo ? drawWater(ctx,this,k,[x0,y0,x1,y1]) : [];
      if(geo && k>4) for(const i of vis) drawRoads(ctx,this,i,k,water);
      for(const i of vis) if(S.fronts[i]) drawControl(ctx,this,i,k);
      if (k > 1.2) { ctx.strokeStyle = `rgba(52,40,26,${Math.min(0.5, 0.18 + (k - 1.2) * 0.12)})`; ctx.lineWidth = 0.8 / k; ctx.stroke(this.bProv); } // thin inked province lines, as on a campaign map
      if (k > 2 && this.mode !== 'terrain' && (!geo || k<10)) this.drawLinks(ctx,k);
      if(geo && k>2 && !W.rivers) {
        ctx.strokeStyle='rgba(52,121,151,'+Math.min(.78,(k-2)*.14)+')';
        ctx.lineWidth=1.7/k; ctx.stroke(this.terrainBorders().riv);
      }
      if (this.mode === 'terrain') { const tb = this.terrainBorders();
        ctx.strokeStyle = 'rgba(160,130,90,0.75)'; ctx.lineWidth = 1.1 / k; ctx.stroke(tb.hill);
        ctx.strokeStyle = 'rgba(122,32,24,0.9)'; ctx.lineWidth = 2.2 / k; ctx.stroke(tb.mtn);
        ctx.strokeStyle = 'rgba(40,110,210,0.9)'; ctx.lineWidth = 2 / k; ctx.stroke(tb.riv); }
      if (this.mode !== 'terrain') { // national borders: a soft halo, then a thick dark-brown inked line
        ctx.strokeStyle = 'rgba(60,36,20,0.13)'; ctx.lineWidth = 9 / k; ctx.stroke(this.bNat);
        ctx.strokeStyle = 'rgba(60,36,20,0.22)'; ctx.lineWidth = 5 / k; ctx.stroke(this.bNat); }
      ctx.strokeStyle = geo ? `rgba(252,229,168,${.9-.18*far})` : 'rgba(22,17,10,0.88)'; ctx.lineWidth = (this.mode === 'terrain' ? 0.8 : geo ? 1.55-.45*far : 1.5) / k; ctx.stroke(this.bNat);
      ctx.strokeStyle = geo ? 'rgba(40,46,46,0.8)' : 'rgba(12,22,26,0.85)'; ctx.lineWidth = 1.2 / k; ctx.stroke(this.bCoast);
      ctx.strokeStyle = 'rgba(226,71,58,.45)'; ctx.lineWidth = 2 / k; ctx.stroke(this.bFront); // the animated front line is drawn over this (drawFront)
    }
  }

  // migration map mode: the biggest flows of people as arcs between capitals
  drawMigrationFlows(ctx) {
    const { S, W } = this.G; const F = S.migr?.flows; if (!F) return; const top = Object.entries(F).sort((a, b) => b[1] - a[1]).slice(0, 24); if (!top.length) return; const mx = top[0][1];
    ctx.save(); ctx.lineCap = 'round';
    for (const [k, v] of top) {
      const [a, b] = k.split('>').map(Number); const pa = S.nations[a]?.cap, pb = S.nations[b]?.cap; if (pa == null || pb == null) continue;
      const [x0, y0] = this.toScreen(W.provinces[pa].x, W.provinces[pa].y), [x1, y1] = this.toScreen(W.provinces[pb].x, W.provinces[pb].y);
      const mxp = (x0 + x1) / 2 - (y1 - y0) * 0.2, myp = (y0 + y1) / 2 + (x1 - x0) * 0.2; const w = 1.2 + 5 * Math.sqrt(v / mx);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mxp, myp, x1, y1); ctx.strokeStyle = 'rgba(10,20,30,0.5)'; ctx.lineWidth = w + 2.5; ctx.stroke();
      ctx.strokeStyle = 'rgba(120,190,255,0.9)'; ctx.lineWidth = w; ctx.setLineDash([w * 2, w * 1.5]); ctx.lineDashOffset = -performance.now() / 50; ctx.stroke(); ctx.setLineDash([]);
      const ang = Math.atan2(y1 - myp, x1 - mxp); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - Math.cos(ang - 0.45) * (w * 2.5 + 6), y1 - Math.sin(ang - 0.45) * (w * 2.5 + 6)); ctx.lineTo(x1 - Math.cos(ang + 0.45) * (w * 2.5 + 6), y1 - Math.sin(ang + 0.45) * (w * 2.5 + 6)); ctx.closePath(); ctx.fillStyle = 'rgba(150,205,255,0.95)'; ctx.fill();
    }
    ctx.restore(); this.dirty = true;
  }
  // crime map mode: the drug corridors, thick where much gets through, redder where much is seized
  drawDrugRoutes(ctx) {
    const { S, W } = this.G; const K = S.crime; if (!K) return; const cap = c => { const i = W.cidx[c]; const p = i != null ? S.nations[i]?.cap : null; return p != null ? this.toScreen(W.provinces[p].x, W.provinces[p].y) : null; };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const k of CORRIDORS) {
      const f = K.flow[k.id]; if (!f) continue; const src = Object.entries(k.src).sort((a, b) => b[1] - a[1])[0][0];
      const pts = [src, ...k.via, k.to[0]].map(cap).filter(Boolean); if (pts.length < 2) continue;
      const w = 1.5 + Math.sqrt(f.delivered) * 0.9; const sz = f.seized;
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) ctx.lineTo(q[0], q[1]);
      ctx.strokeStyle = 'rgba(20,10,10,0.55)'; ctx.lineWidth = w + 3; ctx.stroke();
      ctx.strokeStyle = `hsl(${Math.round(40 - sz * 40)} 85% ${58 - sz * 12}%)`; ctx.lineWidth = w; ctx.setLineDash([w * 2.2, w * 1.4]); ctx.lineDashOffset = -performance.now() / 60; ctx.stroke(); ctx.setLineDash([]);
      const [ex, ey] = pts[pts.length - 1], [px, py] = pts[pts.length - 2]; const a = Math.atan2(ey - py, ex - px); // arrowhead
      ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - Math.cos(a - 0.45) * (w * 3 + 6), ey - Math.sin(a - 0.45) * (w * 3 + 6)); ctx.lineTo(ex - Math.cos(a + 0.45) * (w * 3 + 6), ey - Math.sin(a + 0.45) * (w * 3 + 6)); ctx.closePath(); ctx.fillStyle = `hsl(${Math.round(40 - sz * 40)} 85% 55%)`; ctx.fill();
    }
    ctx.restore(); this.dirty = true;
  }
  // the routes between neighbouring land provinces, as in Call of War: drawn once zoomed in, fading up.
  // Solid road where vehicles can pass; a faint dotted track where only foot troops can (no road over the mountains).
  drawLinks(ctx, k) {
    const W = this.G.W;
    if (!this._links) {
      const road = new Path2D(), foot = new Path2D();
      W.edges.forEach((es, from) => { if (from >= W.P) return; for (const e of es) { if (e.sea || e.to >= W.P || e.to < from) continue;
        const a = W.provinces[from], b = W.provinces[e.to]; const pth = e.mv && e.mv.v === 0 && !(e.wk && (e.wk.road || e.wk.tunnel) && !e.wk.cut) ? foot : road; pth.moveTo(a.x, a.y); pth.lineTo(b.x, b.y); } });
      this._links = { road, foot };
    }
    const f = Math.min(1, (k - 2) / 1.5,this.mode==='geo'?(10-k)/5:1); ctx.save(); ctx.lineCap = 'round';
    // Call of War's roads: dashed tan lines on a faint pale bed; a finer dotted track where only foot troops pass
    ctx.strokeStyle = `rgba(250,242,220,${0.45 * f})`; ctx.lineWidth = 2.6 / k; ctx.stroke(this._links.road);
    ctx.strokeStyle = `rgba(132,100,62,${0.85 * f})`; ctx.lineWidth = 1.3 / k; ctx.setLineDash([6 / k, 3.5 / k]); ctx.stroke(this._links.road);
    ctx.strokeStyle = `rgba(132,100,62,${0.55 * f})`; ctx.lineWidth = 1 / k; ctx.setLineDash([1.6 / k, 3.2 / k]); ctx.stroke(this._links.foot);
    ctx.setLineDash([]);
    // a small node at each province centre, where routes meet
    if (k > 2.6) { const x0 = -this.cam.x / k, y0 = -this.cam.y / k, x1 = (this.vw + 2 * this.M - this.cam.x) / k, y1 = (this.vh + 2 * this.M - this.cam.y) / k; ctx.beginPath();
      for (let p = 0; p < W.P; p++) { const q = W.provinces[p]; if (q.x < x0 - 50 || q.x > x1 + 50 || q.y < y0 - 50 || q.y > y1 + 50) continue; ctx.moveTo(q.x + 1.6 / k, q.y); ctx.arc(q.x, q.y, 1.6 / k, 0, TAU); }
      ctx.fillStyle = `rgba(214,196,160,${0.7 * f})`; ctx.fill(); ctx.strokeStyle = `rgba(90,66,40,${0.5 * f})`; ctx.lineWidth = 0.7 / k; ctx.stroke(); }
    ctx.restore();
  }
  // works that change a link (a new road or tunnel, one blown up) need the links redrawn
  invalidateLinks() { this._links = null; }

  routePoint(a,p,from,site) {
    const {W}=this.G, q=W.provinces[p];
    if(this.cam.k<4 || p>=W.P) return [q.x,q.y];
    const domain=armyDomain(a);
    if(domain!=='land') {
      const i=this.siteList(p).findIndex(s=>s.kind===(domain==='naval'?'port':'airbase'));
      if(i>=0) return sitePoint(this,p,i);
      if(domain==='naval' && q.coast) return this.districtPoints(p).shore || [q.x,q.y];
      return [q.x,q.y];
    }
    return sitePoint(this,p,site??entrySite(this.G,a,from,p,this.siteList(p)));
  }
  // [Claude] Notice when one of the player's routes ends at its destination and
  // flash a short ring there; a cancelled route just disappears.
  trackArrivals(now) {
    const S = this.G.S, P = S.player, seen = this._routes ||= new Map(), live = new Set();
    for (const a of S.armies) {
      if (a.o !== P) continue;
      if (a.path.length) { seen.set(a.id, a.path.at(-1)); live.add(a.id); continue; }
      const dest = seen.get(a.id);
      if (dest != null && a.loc === dest) (this.arrivals ||= []).push({ p: dest, t: now });
    }
    for (const id of seen.keys()) if (!live.has(id)) seen.delete(id);
    if (this.arrivals?.length) this.arrivals = this.arrivals.filter(x => now - x.t < 1400);
  }
  drawArrivals(ctx, now) {
    if (!this.arrivals?.length) return;
    const W = this.G.W;
    for (const x of this.arrivals) {
      const q = W.provinces[x.p], [sx, sy] = this.toScreen(q.x, q.y), f = (now - x.t) / 1400;
      if (sx < -60 || sy < -60 || sx > this.vw + 60 || sy > this.vh + 60) continue;
      ctx.save(); ctx.globalAlpha = 1 - f; ctx.strokeStyle = '#f4f1e0'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(sx, sy, 8 + 26 * f, 0, TAU); ctx.stroke(); ctx.restore();
    }
  }
  armyPos(a) {
    const W = this.G.W; const p = W.provinces[a.loc];
    if(this.cam.k>=4 && (!a.path.length || a.march) && a.loc<W.P && armyDomain(a)==='land' &&
       (a.site!=null || a.march || this.G.S.fronts[a.loc] || this._shownProvinces?.has(a.loc))) {
      if(a.march) return localRoute(this,a,a.march.to)[0];
      const from=sitePoint(this,a.loc,a.site??0);
      if(from) return from;
    }
    if (!a.path.length) return this._shownProvinces?.has(a.loc)?this.routePoint(a,a.loc,a.loc,a.site??0):[p.x,p.y];
    const e = W.edges[a.loc].find(e => e.to === a.path[0]); if (!e) return [p.x, p.y];
    const start=this.routePoint(a,a.loc,a.loc,a.site??0);
    const t=Math.min(1,displayProg(this.G,a,this.frac)/e.km);
    if(!t) return start;
    const dest=this.routePoint(a,a.path[0],a.loc);
    return start.map((v,i)=>v+(dest[i]-v)*t);
  }
  // route preview for one or more armies toward a province: { list:[{a,path|null,days}], dest, add, t }
  setPreview(sel, dest, add, site, strike) {
    const list = (Array.isArray(sel) ? sel : [sel]).filter(Boolean);
    if (!list.length || dest == null || dest < 0) { this.preview = null; return; }
    const key = list.map(a => a.id).join(',') + '|' + dest + '/' + site + '/' + strike + '|' + !!add + '|' + this.G.S.t;
    if (this.preview?.key === key) return;
    const {items,wars}=marchPlan(this.G,list,dest,{site,add,strike});
    this.preview = {key,dest,site,add:!!add,items,wars,attack:!!wars.length || this.hostile(dest)};
  }
  // is a province a target to attack: held by a nation we're at war with, or holding its forces
  hostile(p) {
    const { S } = this.G; const P = S.player; if (p == null || p < 0) return false; const o = S.prov.o[p];
    if (o != null && o !== P && atWar(this.G, P, o)) return true;
    return S.armies.some(a => a.loc === p && a.o !== P && atWar(this.G, P, a.o));
  }
  drawPreview(ctx) {
    const pv = this.preview; if (!pv) return; const { W } = this.G; const k = this.cam.k; const d = this.dpr;
    const items = pv.items.filter(it => this.G.S.armies.includes(it.a)); if (!items.length) return;
    const go = items.filter(it => it.path && it.path.length), bad = items.filter(it => !it.path);
    const border=pv.wars?.length;
    const ink=border?'#ffce6c':pv.attack?'#ff7a63':'#7fe0a0';
    if(pv.site!=null) {
      const pt=sitePoint(this,pv.dest,pv.site);
      if(pt) {
        const [x,y]=this.toScreen(...pt);
        ctx.save(); ctx.setTransform(d,0,0,d,0,0);
        ctx.strokeStyle=pv.attack?'#ff9677':'#fff3b2'; ctx.lineWidth=2;
        ctx.setLineDash([6,4]); ctx.beginPath(); ctx.arc(x,y-18,34,0,TAU); ctx.stroke();
        for(const {a,path} of items) if(path) {
          const from=path.length?null:this.armyPos(a);
          if(from && armyDomain(a)==='land') {
            ctx.beginPath(); ctx.moveTo(...this.toScreen(...from));
            for(const next of localRoute(this,{...a,march:null},pv.site).slice(1)) ctx.lineTo(...this.toScreen(...next));
            ctx.lineDashOffset=-performance.now()/55; ctx.stroke();
          }
        }
        const local=items.filter(it=>it.path?.length===0 && armyDomain(it.a)==='land');
        if(local.length && !go.length) {
          ctx.setLineDash([]);
          this.tag(ctx,x,y-66,orderStrength(local.map(it=>it.a)),'#191b19','#ffe099');
        }
        ctx.restore();
      }
    }
    if (!go.length && !bad.length) return; // already there
    const route=it=>it.path.map((p,i)=>this.routePoint(it.a,p,it.path[i-1]??it.a.loc,p===pv.dest?pv.site:undefined));
    const [dx,dy]=this.toScreen(...this.routePoint(items[0].a,pv.dest,items[0].path?.at(-2)??items[0].a.loc,pv.site));
    if (this.globeMain) { ctx.setTransform(d, 0, 0, d, 0, 0); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; for (const it of go) { ctx.beginPath(); const [sx, sy] = this.armyPos(it.a); this.gLine(ctx, [[sx, sy], ...route(it)]); ctx.strokeStyle = 'rgba(10,30,20,0.55)'; ctx.lineWidth = 5; ctx.stroke(); ctx.save(); ctx.strokeStyle=ink; ctx.lineWidth=2.6; ctx.setLineDash([10,4]); ctx.lineDashOffset=-performance.now()/50; ctx.stroke(); ctx.restore(); } }
    else { ctx.setTransform(d * k, 0, 0, d * k, d * this.cam.x, d * this.cam.y); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; }
    for (const it of this.globeMain ? [] : go) {
      const [sx, sy] = this.armyPos(it.a); ctx.beginPath(); ctx.moveTo(sx, sy);
      for(const pt of route(it)) ctx.lineTo(...pt);
      ctx.strokeStyle = 'rgba(10,30,20,0.55)'; ctx.lineWidth = 5 / k; ctx.stroke();
      ctx.save(); ctx.strokeStyle=ink; ctx.lineWidth=2.6/k;
      ctx.setLineDash([10/k,4/k]); ctx.lineDashOffset=-performance.now()/(50*k);
      ctx.stroke(); ctx.restore();
      if (go.length === 1) for (const p of it.path.slice(0, -1)) { const q = W.provinces[p]; ctx.beginPath(); ctx.arc(q.x, q.y, 1.8 / k, 0, TAU); ctx.fillStyle = ink; ctx.fill(); }
    }
    ctx.setTransform(d, 0, 0, d, 0, 0);
    if (go.length) {
      const atk = pv.attack, col=ink;
      ctx.beginPath(); ctx.arc(dx, dy, 7, 0, TAU); ctx.fillStyle = atk ? 'rgba(255,122,99,0.25)' : 'rgba(127,224,160,0.25)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
      if (atk) { ctx.beginPath(); ctx.moveTo(dx - 4, dy - 4); ctx.lineTo(dx + 4, dy + 4); ctx.moveTo(dx + 4, dy - 4); ctx.lineTo(dx - 4, dy + 4); ctx.stroke(); }
      const days = Math.max(...go.map(it => it.days)); const t = days < 1 ? Math.max(1, Math.round(days * 24)) + ' h' : (days < 10 ? days.toFixed(1) : Math.round(days)) + ' days';
      const lbl = `${atk ? 'Attack · ' : 'Move · '}${orderStrength(go.map(it=>it.a))} · ${bad.length ? go.length+'/'+items.length+' armies · ' : ''}${t}${pv.add ? ' total' : ''}`;
      const ty=Math.max(border?34:12,dy-(pv.site!=null?72:22));
      if(border) {
        const names=pv.wars.map(t=>nm(this.G,t)).join(', ');
        this.tag(ctx,Math.max(115,Math.min(this.vw-115,dx)),ty-22,'War required · '+names,'#362611','#ffdc8c');
      }
      this.tag(ctx, dx, ty, lbl, bad.length ? '#3a2a10' : atk ? '#3a1612' : '#123222', bad.length ? '#ffe2a8' : atk ? '#ffd3c8' : '#c9f5d8');
    } else {
      ctx.strokeStyle = '#ff6b5e'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(dx - 6, dy - 6); ctx.lineTo(dx + 6, dy + 6); ctx.moveTo(dx + 6, dy - 6); ctx.lineTo(dx - 6, dy + 6); ctx.stroke();
      const why = bad.find(it => it.why)?.why; this.tag(ctx, dx, dy - 18, why ? why.short : 'No route', '#3a1210', '#ffd3cf');
      if (why?.to!=null && why.from!=null) { const q = this.G.W.provinces[why.to], f0 = this.G.W.provinces[why.from]; const [mx, my] = this.toScreen((q.x + f0.x) / 2, (q.y + f0.y) / 2); ctx.strokeStyle = '#ff6b5e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(mx - 7, my - 7); ctx.lineTo(mx + 7, my + 7); ctx.moveTo(mx + 7, my - 7); ctx.lineTo(mx - 7, my + 7); ctx.stroke(); }
    }
  }
  tag(ctx, x, y, text, bg, fg) {
    ctx.font = '600 12px "Barlow", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 12; ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 9, w, 18, 4); ctx.fill();
    ctx.fillStyle = fg; ctx.fillText(text, x, y + 0.5);
  }

  highlight(ctx,k) {
    ctx.save(); ctx.lineJoin='round';
    ctx.strokeStyle='rgba(39,20,4,.38)'; ctx.lineWidth=6/k; ctx.stroke(this.paths[this.sel].path);
    ctx.strokeStyle='#fff0ab'; ctx.shadowColor='#ff9d16'; ctx.shadowBlur=10;
    ctx.lineWidth=2.4/k; ctx.stroke(this.paths[this.sel].path);
    ctx.shadowBlur=3; ctx.strokeStyle='#fff8db'; ctx.lineWidth=1/k; ctx.stroke(this.paths[this.sel].path); ctx.restore();
  }
  draw(now) {
    const fronts=this.G.S.fronts;
    if(this._frontTick!==this.G.S.t || this._fronts!==fronts) {
      const key=Object.keys(fronts||{}).map(p=>p+'/'+fronts[p].sites.map(s=>[s.owner,s.by,+s.contested].join(':')).join('|')).join(',');
      if(key!==this._frontKey) { this._frontKey=key; this.invalidate(); }
      this._frontTick=this.G.S.t; this._fronts=fronts;
    }
    if (this.globeMain === undefined) this.initGlobe(); if (this.globeMain) return this.drawGlobe(now);
    if ((this.mode === 'terrain' || this.mode === 'supply' || this.mode === 'airdef') && this._day !== Math.floor(this.G.S.t / 24)) { this._day = Math.floor(this.G.S.t / 24); this._ad = null; this.invalidate(); } // seasons, supply and air defense change daily
    const ctx = this.ctx, d = this.dpr; const { S, W } = this.G; const k = this.cam.k;
    if (this.fling) { const f = this.fling; const dt = Math.min(50, now - f.t); f.t = now; this.cam.x += f.vx * dt; this.cam.y += f.vy * dt; this.clampCam(); this.camMoved(); const decay = Math.pow(0.0035, dt / 1000); f.vx *= decay; f.vy *= decay; if (Math.hypot(f.vx, f.vy) < 0.02) this.fling = null; }
    this.blitBase(ctx);
    // everything over the map is drawn once per copy of the world on screen; pick boxes collect across copies
    const camX = this.cam.x; this.armyRects = []; this.battleRects = []; this.ghostRects = [];
    this.wrapOffs(camX, this.vw).forEach((off, wi) => { this._wrapI = wi; this.cam.x = camX + off;
      ctx.setTransform(d * k, 0, 0, d * k, d * this.cam.x, d * this.cam.y);
      // selection
      this.drawZones(ctx, k);
      const zr = p => { const [x, y, s] = this.zoneRect(p); const r = new Path2D(); r.rect(x, y, s, s); return r; };
      if (this.sel != null && this.sel >= W.P) { const r = zr(this.sel); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill(r); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6 / k; ctx.stroke(r); }
      else if (this.sel != null && this.sel >= 0) { ctx.fillStyle = 'rgba(248,203,114,0.09)'; ctx.fill(this.paths[this.sel].path, 'evenodd'); this.highlight(ctx,k); }
      if (this.hover >= 0 && this.hover !== this.sel) { ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.2 / k; ctx.stroke(this.hover >= W.P ? zr(this.hover) : this.paths[this.hover].path); }
      // paths of player armies
      ctx.lineCap = 'round';
      // [Claude] Every committed route of the player's own forces stays animated until
      // it arrives or is cancelled; other nations' orders are never drawn, even when selected.
      if (wi === 0) this.trackArrivals(now);
      for (const a of S.armies) {
        if (!a.path.length || a.o !== S.player) continue;
        const [sx, sy] = this.armyPos(a); ctx.beginPath(); ctx.moveTo(sx, sy);
        const route=a.path.map((p,i)=>this.routePoint(a,p,a.path[i-1]??a.loc));
        for (const pt of route) ctx.lineTo(...pt);
        const atk = this.hostile(a.path[a.path.length - 1]); const col = atk ? '#ff8a72' : '#f4f1e0'; const sel = this.isSel(a);
        ctx.strokeStyle = 'rgba(15,15,12,0.45)'; ctx.lineWidth = (sel ? 4.6 : 3.6) / k; ctx.stroke();
        ctx.strokeStyle = col; ctx.globalAlpha = sel ? 1 : 0.8; ctx.lineWidth = (sel ? 2.4 : 1.8) / k; ctx.setLineDash([7 / k, 4 / k]); ctx.lineDashOffset = -now / 50 / k; ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        // an arrowhead at the end, pointing the way it is going
        const [x,y]=route.at(-1), last={x,y}, [px,py]=route.at(-2)||[sx,sy], prev={x:px,y:py}; const ang = Math.atan2(last.y - prev.y, last.x - prev.x); const L = (sel ? 9 : 7) / k;
        ctx.beginPath(); ctx.moveTo(last.x + Math.cos(ang) * L * 0.4, last.y + Math.sin(ang) * L * 0.4); ctx.lineTo(last.x - Math.cos(ang - 0.5) * L, last.y - Math.sin(ang - 0.5) * L); ctx.lineTo(last.x - Math.cos(ang + 0.5) * L, last.y - Math.sin(ang + 0.5) * L); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = 'rgba(15,15,12,0.6)'; ctx.lineWidth = 1 / k; ctx.stroke();
      }
      this.drawAir(ctx, k, now);
      if ((S.nw || 0) > 20) { ctx.save(); ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); ctx.fillStyle = `rgba(60,58,55,${Math.min(0.45, ((S.nw || 0) - 20) / 200)})`; ctx.fillRect(0, 0, this.vw, this.vh); ctx.restore(); } // nuclear winter darkens the world
      if (S.prot) for (const [p, x] of Object.entries(S.prot)) { if (x.until <= S.t) continue; const q = W.provinces[+p]; ctx.beginPath(); ctx.arc(q.x, q.y + 6 / k, 4 / k, 0, TAU); ctx.fillStyle = x.riot ? '#d2473b' : '#e0a526'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 ${6 / k}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', q.x, q.y + 6.3 / k); } // protests and riots
      // screen space overlays
      ctx.setTransform(d, 0, 0, d, 0, 0);
      this.drawLabels(ctx);
      this.drawSnow(ctx);
      this.drawWorks(ctx, now); drawSites(this,ctx);
      this.drawBlown(ctx);
      this.drawOps(ctx, now);
      this.drawArmies(ctx);
      this.drawFront(ctx, now); this.drawEtas(ctx); this.drawArrivals(ctx, now); this.drawBattles(ctx, now);
      this.drawFloats(ctx, now);
      this.drawPreview(ctx);
      if (this.mode === 'crime') this.drawDrugRoutes(ctx);
      if (this.mode === 'migration') this.drawMigrationFlows(ctx);
  
    }); this.cam.x = camX; this._wrapI = 0;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    this.drawFx(ctx);
  }

  // Base map: reuse the cached image (moved/scaled) while the camera moves; redraw it when the
  // view runs past the cached margin, when zoom drifts too far, or once the camera settles.
  blitBase(ctx) {
    const M = this.M, c = this.cam, d = this.dpr; const now = performance.now();
    let redo = !this.cacheOk || !this.cacheCam;
    let s = 1, dx = 0, dy = 0;
    if (!redo) {
      const cc = this.cacheCam; s = c.k / cc.k; dx = c.x - (cc.x + M) * s; dy = c.y - (cc.y + M) * s;
      const cw = (this.vw + 2 * M) * s, ch = (this.vh + 2 * M) * s;
      const covered = dx <= 0.5 && dy <= 0.5 && dx + cw >= this.vw - 0.5 && dy + ch >= this.vh - 0.5;
      const settled = now - (this.camT || 0) > 160;
      const off = s !== 1 || Math.abs(dx + M) > M * 0.35 || Math.abs(dy + M) > M * 0.35;
      redo = !covered || s > 1.8 || s < 0.55 || (settled && off);
    }
    if (redo) { this.drawLand(this.cache.getContext('2d')); this.cacheOk = true; this.stats.redraws++; s = 1; dx = -M; dy = -M; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (s === 1) ctx.drawImage(this.cache, Math.round(dx * d), Math.round(dy * d));
    else { ctx.imageSmoothingEnabled = true; ctx.drawImage(this.cache, dx * d, dy * d, this.cache.width * s, this.cache.height * s); }
  }

  drawLabels(ctx) {
    const { S, W } = this.G; const k = this.cam.k; const placed = [];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.miterLimit = 2;
    for (const L of this.labels) {
      if(k>6) break;
      const px = L.size * k * 0.012; if (px < 9) continue; const fs = Math.min(30, px);
      const [x, y] = this.toScreen(L.x, L.y); if (x < -100 || y < -50 || x > this.vw + 100 || y > this.vh + 50) continue;
      const name = W.countries[W.codes[L.i]].name.toUpperCase();
      ctx.font = `700 ${fs}px "Barlow Condensed", "Arial Narrow", sans-serif`; const w = ctx.measureText(name).width + fs * 0.14 * name.length;
      const r = [x - w / 2, y - fs / 2, x + w / 2, y + fs / 2]; if (placed.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) continue; placed.push(r);
      ctx.lineWidth = Math.max(2.5, fs * 0.16); ctx.strokeStyle = 'rgba(240,228,198,0.42)'; ctx.fillStyle = L.i === S.player ? '#0b2150' : 'rgba(34,24,12,0.8)';
      ctx.letterSpacing = `${fs * 0.14}px`; ctx.strokeText(name, x, y); ctx.fillText(name, x, y); ctx.letterSpacing = '0px';
    }
    this.drawCrossings(ctx, placed);
    this.drawTowns(ctx, placed);
    if (k > 7 && k < 15) {
      ctx.font = `italic 500 11px "Barlow", sans-serif`; ctx.textAlign = 'center';
      for (const p of W.provinces) {
        const [x, y] = this.toScreen(p.x, p.y); if (x < 0 || y < 0 || x > this.vw || y > this.vh) continue;
        if (Math.sqrt(p.area) * k * 0.012 < 3.2) continue;
        const r = [x - 40, y + 14, x + 40, y + 26]; if (placed.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) continue; placed.push(r);
        ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(240,228,198,0.35)'; ctx.strokeText(p.n, x, y + 20); ctx.fillStyle = 'rgba(34,24,12,0.7)'; ctx.fillText(p.n, x, y + 20);
      }
    }
  }

  // named passes, tunnels and bridges (W.terrain.crossings): icons from 1.4x zoom, names from 3x
  drawCrossings(ctx, placed) {
    const C = this.G.W.terrain?.crossings; const k = this.cam.k; if (!C || k < 1.4) return;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    for (const c of C) {
      const [x, y] = this.toScreen(c.x, c.y); if (x < -20 || y < -20 || x > this.vw + 20 || y > this.vh + 20) continue;
      if (c.k === 'sea') { const [ax, ay] = this.toScreen(c.ax, c.ay), [bx, by] = this.toScreen(c.bx, c.by); ctx.setLineDash([4, 3]); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]); }
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1b1d20'; ctx.lineWidth = 1.5;
      if (c.k === 'pass') { ctx.beginPath(); ctx.moveTo(x - 6, y + 4); ctx.lineTo(x, y - 5); ctx.lineTo(x + 6, y + 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      else if (c.k === 'tunnel') { ctx.beginPath(); ctx.moveTo(x - 6, y + 4); ctx.lineTo(x - 6, y); ctx.arc(x, y, 6, Math.PI, 0); ctx.lineTo(x + 6, y + 4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y + 1, 3, Math.PI, 0); ctx.lineTo(x + 3, y + 4); ctx.lineTo(x - 3, y + 4); ctx.closePath(); ctx.fillStyle = '#1b1d20'; ctx.fill(); }
      else { ctx.fillRect(x - 6, y - 3, 12, 6); ctx.strokeRect(x - 6, y - 3, 12, 6); ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y); ctx.stroke(); }
      if (k > 6) {
        const label = `${c.n}${c.el > 400 ? ' ' + c.el.toLocaleString() + ' m' : ''}`; ctx.font = 'italic 600 11px "Barlow", sans-serif'; const w = ctx.measureText(label).width;
        const r = [x + 8, y - 7, x + 12 + w, y + 7]; if (placed.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) continue; placed.push(r);
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.strokeText(label, x + 10, y); ctx.fillStyle = '#3a2a12'; ctx.fillText(label, x + 10, y);
      }
    }
  }
  // cities as Call of War draws them: a sprawl of rooftops sized by population, with the name on a dark band.
  // Big cities show first, smaller ones as you zoom in; towns under 100,000 people are left out.
  drawTowns(ctx, placed) {
    const T = this.G.W.towns; if (!T) return; const k = this.cam.k; const { S } = this.G;
    const minPop = k > 10 ? 100 : k > 6 ? 450 : k > 2.8 ? 1400 : k > 1.7 ? 2000 : k > 1.15 ? 6000 : Infinity; const capsOn = k > 1.15;
    if (!capsOn) return;
    const list = T; // only real cities (100,000 people or more, and capitals): no small towns, to keep the map clean
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const t of list) {
      const [n, x, y, pop, cap0, pid] = t; if(k>=4 && pid!=null) continue; const cap = cap0 && (pid == null || S.nations[S.prov.o[pid]]?.cap === pid); if (!(cap0 || pop >= minPop)) continue; // a fallen capital loses its star
      const [sx, sy] = this.toScreen(x, y); if (sx < -120 || sy < -120 || sx > this.vw + 120 || sy > this.vh + 120) continue;
      const grow = pid == null ? 1 : Math.max(0.7, Math.min(1.9, Math.sqrt((S.prov.gdp[pid] || 1) / (this.G.W.provinces[pid].gdp || S.prov.gdp[pid] || 1)) * (1 + 0.06 * (getB(S, pid, 'industry') + getB(S, pid, 'infra'))))); // cities grow with their economy and what you build
      const rw = (0.5 + Math.sqrt(pop) * 0.075) * grow; const rp = Math.min(48, rw * k * Math.min(.84,k/9)); // the city's footprint
      const big = cap || pop >= 5000; const fs = big ? 11 : 10; ctx.font = `600 ${fs}px Georgia, "Times New Roman", serif`; ctx.letterSpacing = '1px';
      const label = n.toUpperCase(); const w = ctx.measureText(label).width; const ly = sy + Math.max(6, rp * 0.45); const r = [sx - w / 2 - 10, ly - fs / 2 - 3, sx + w / 2 + 10, ly + fs / 2 + 3];
      if (placed.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) { ctx.letterSpacing = '0px'; continue; } placed.push(r);
      if (rp >= 5) { const regional = k>5 && pid!=null ? this.bImg(cap?'capital':big?'hall':'town',1,this.G.W.provinces[pid]) : null;
        const sp = regional?.naturalWidth ? regional : citySprite((x * 7 + y * 13) | 0); ctx.globalAlpha = Math.min(1, (rp - 4) / 6); ctx.drawImage(sp, sx - rp, sy - rp, rp * 2, rp * 2); ctx.globalAlpha = 1; }
      if (rp >= 5 && pid != null && S.prov.q[pid]?.length && S.prov.o[pid] === S.player) { const cx = sx + rp * 0.55, cy = sy - rp * 0.55, h = Math.max(7, Math.min(16, rp * 0.4)); ctx.lineWidth = 1.6; ctx.strokeStyle = '#f0c040'; ctx.beginPath(); ctx.moveTo(cx, cy + h); ctx.lineTo(cx, cy - h); ctx.lineTo(cx + h * 1.1, cy - h); ctx.moveTo(cx + h * 0.9, cy - h); ctx.lineTo(cx + h * 0.9, cy - h * 0.3 + Math.sin(performance.now() / 400) * 2); ctx.stroke(); } // a crane: something is being built here
      if (rp < 5) { ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0, TAU); ctx.fillStyle = '#c99289'; ctx.fill(); ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(30,25,20,.7)'; ctx.stroke(); }
      ctx.fillStyle = 'rgba(28,30,30,0.74)'; ctx.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
      if (cap) { const cx = r[0] - 8; ctx.beginPath(); ctx.arc(cx, ly, 7, 0, TAU); ctx.fillStyle = '#17160f'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#e2b24a'; ctx.stroke(); ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 2.2 : 5.2; ctx.lineTo(cx + Math.cos(a) * rr, ly + Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = '#f0c35a'; ctx.fill(); }
      ctx.fillStyle = cap ? '#f3d27a' : '#f4f1e8'; ctx.fillText(label, sx + 1.5, ly + 0.5); ctx.letterSpacing = '0px';
      if (k >= 7 && pid === this.sel && big) { // chips under the name: what the province mainly yields, and the city's size as stars
        const code = this.G.W.codes[S.prov.o[pid]]; const res = URANIUM[code] && pid % 3 === 0 ? 'r_uranium' : (OIL[code] || 0.4) > (STEEL[code] || 1) * 0.8 ? 'r_oil' : (STEEL[code] || 1) >= 1 ? 'r_steel' : 'r_money';
        const lv = Math.max(1, Math.min(10, Math.round(Math.log2(Math.max(1, pop / 60))))); const cy = r[3] + 3, ch = 17;
        const lvTxt = '★ ' + lv; ctx.font = '700 11px "Barlow Condensed", sans-serif'; const lw = ctx.measureText(lvTxt).width + 10; const tot = ch + 3 + lw; let cx = sx - tot / 2;
        ctx.fillStyle = 'rgba(28,30,30,0.82)'; ctx.beginPath(); ctx.roundRect(cx, cy, ch, ch, 3); ctx.fill();
        ctx.save(); ctx.translate(cx + 2.5, cy + 2.5); ctx.scale((ch - 5) / 512, (ch - 5) / 512); ctx.fillStyle = { r_oil: '#e0634a', r_steel: '#c9d0d6', r_money: '#e7c76a', r_uranium: '#9be05a' }[res]; ctx.fill(embPath(res)); ctx.restore();
        cx += ch + 3; ctx.fillStyle = 'rgba(28,30,30,0.82)'; ctx.beginPath(); ctx.roundRect(cx, cy, lw, ch, 3); ctx.fill(); ctx.fillStyle = '#e7a93a'; ctx.textAlign = 'center'; ctx.fillText(lvTxt, cx + lw / 2, cy + ch / 2 + 0.5);
        placed.push([sx - tot / 2, cy, sx + tot / 2, cy + ch]);
      }
    }
  }

  // your war fronts: a glowing line with dashes that march along it
  drawFront(ctx, now) {
    const A = this.frontArcs; if (!A?.length) return; ctx.save(); ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const path = new Path2D(); for (const a of A) { const pts = this.arcs[a]; let on = false; for (let i = 0; i < pts.length; i += 2) { const [sx, sy] = this.toScreen(pts[i], pts[i + 1]); if (sx < -5e4) { on = false; continue; } on ? path.lineTo(sx, sy) : path.moveTo(sx, sy); on = true; } }
    const pulse = 0.5 + 0.5 * Math.sin(now / 500);
    ctx.strokeStyle = `rgba(255,90,60,${0.18 + 0.14 * pulse})`; ctx.lineWidth = 7; ctx.stroke(path);
    ctx.strokeStyle = '#ff6b4f'; ctx.lineWidth = 2.2; ctx.setLineDash([7, 6]); ctx.lineDashOffset = -now / 60; ctx.stroke(path); ctx.restore();
  }
  // the time left on each of our armies' routes, in real time, at the destination
  drawEtas(ctx) {
    const { S, W } = this.G; if (this.cam.k < 0.9) return; ctx.save(); ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    for (const a of S.armies) {
      if (!a.path.length || !this.isSel(a) || a.o !== S.player) continue; if (a._etaT !== S.t || a._etaD !== a.path.at(-1)) { a._etaT = S.t; a._etaD = a.path.at(-1); a._eta = pathDays(this.G, a, a.path) * 24; }
      const d = W.provinces[a.path.at(-1)]; const [x, y] = this.toScreen(d.x, d.y); if (x < -50 || y < -50 || x > this.vw + 50 || y > this.vh + 50) continue;
      const m = Math.max(1, Math.round(a._eta / (S.rate || 4.8) * 60)); const txt = m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + ' min' : ''}`.trim();
      this.tag(ctx, x, y - 22, '⏱ ' + txt, this.hostile(a.path.at(-1)) ? '#5a1d16' : '#1e2a1a', '#fff');
    }
    ctx.restore();
  }
  drawBattles(ctx, now) {
    const { S, W } = this.G; const P = S.player; if (!this._wrapI) this.battleRects = [];
    for (const p of this.G.btl) {
      const local=this.cam.k>=4 && S.fronts[p]?.sites;
      const fights=local ? local.flatMap((s,i)=>s.contested?[i]:[]) : [];
      for(const index of fights.length?fights:[null]) {
      const point=index!=null && sitePoint(this,p,index);
      const [x0, y] = this.toScreen(...(point || [W.provinces[p].x,W.provinces[p].y])); const x = x0 - 44; // left of the unit stack
      if (x < -30 || y < -30 || x > this.vw + 30 || y > this.vh + 30) continue;
      const here = S.armies.filter(a => a.loc === p && (index==null || (!a.march && (a.site??0)===index))); const mineIn = here.some(a => a.o === P);
      const far = this.cam.k < 0.8; if (far && !mineIn) continue;
      if (!mineIn && !inSight(this.G, P, p)) continue; // fog of war
      for (let i = 0; i < 4; i++) { const ph = ((now / 900 + i * 0.25 + p * 0.137) % 1); const h1 = Math.sin(p * 12.9898 + i * 78.233 + Math.floor(now / 900 + i * 0.25 + p * 0.137) * 3.1) * 43758.5453; const ox = ((h1 - Math.floor(h1)) - 0.5) * 46, oy = ((h1 * 7 - Math.floor(h1 * 7)) - 0.5) * 26; // shell bursts around the fight
        ctx.globalAlpha = (1 - ph) * 0.85; ctx.beginPath(); ctx.arc(x0 + ox, y + oy, 2 + ph * 9, 0, TAU); ctx.fillStyle = ph < 0.25 ? '#fff3b0' : ph < 0.5 ? '#ff9a3a' : 'rgba(90,85,80,.8)'; ctx.fill(); } ctx.globalAlpha = 1;
      const pulse = 0.5 + 0.5 * Math.sin(now / 220); const R = mineIn ? 12 : 9;
      ctx.beginPath(); ctx.arc(x, y, R + 2 + pulse * 3, 0, TAU); ctx.fillStyle = `rgba(226,71,58,${0.22 + pulse * 0.2})`; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fillStyle = mineIn ? '#c8322b' : '#8f3a34'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
      // crossed swords
      const s = R * 0.55; ctx.lineCap = 'round'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - s, y + s); ctx.lineTo(x + s, y - s); ctx.moveTo(x + s, y + s); ctx.lineTo(x - s, y - s); ctx.stroke();
      ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - s * 0.95, y + s * 0.3); ctx.lineTo(x - s * 0.3, y + s * 0.95); ctx.moveTo(x + s * 0.95, y + s * 0.3); ctx.lineTo(x + s * 0.3, y + s * 0.95); ctx.stroke();
      if (mineIn) { // balance of forces: your side (with allies) vs everyone at war with you
        let us = 0, them = 0; for (const a of here) { const v = armyStrength(a); if (a.o === P || allied(this.G, a.o, P)) us += v; else if (atWar(this.G, a.o, P)) them += v; }
        const f = us + them ? us / (us + them) : 0.5; const bw = 34, bx = x - bw / 2, by = y + R + 4;
        ctx.fillStyle = '#c8322b'; ctx.fillRect(bx, by, bw, 4); ctx.fillStyle = '#2f6fd6'; ctx.fillRect(bx, by, bw * f, 4); ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(bx, by, bw, 4);
      }
      this.battleRects.push({ x, y, r: R + (this.coarse ? 10 : 4), p });
      }
    }
  }
  // passes snowed shut this season: a snowflake on the crossing (named ones at their real spot)
  drawSnow(ctx) {
    if (this.cam.k < 1.2) return; const { W } = this.G; const T = W.terrain; const seen = new Set();
    ctx.save(); ctx.strokeStyle = '#eaf4ff'; ctx.lineCap = 'round';
    W.edges.forEach((es, from) => { for (const e of es) {
      if (e.sea || !e.sn?.closed || from > e.to || (e.wk?.tunnel && !e.wk.cut)) continue;
      const c = (e.terr?.cross || []).map(i => T.crossings[i]).find(c => c.road);
      let wx, wy; if (c) { wx = c.x; wy = c.y; } else { const a = W.provinces[from], b = W.provinces[e.to]; wx = (a.x + b.x) / 2; wy = (a.y + b.y) / 2; }
      const [x, y] = this.toScreen(wx, wy); if (x < -10 || y < -10 || x > this.vw + 10 || y > this.vh + 10) continue;
      const k = Math.round(x / 14) + ':' + Math.round(y / 14); if (seen.has(k)) continue; seen.add(k);
      ctx.fillStyle = 'rgba(30,60,110,.75)'; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 5.5, y - Math.sin(a) * 5.5); ctx.lineTo(x + Math.cos(a) * 5.5, y + Math.sin(a) * 5.5); ctx.stroke(); }
    } });
    ctx.restore();
  }
  // military works: railways (sleepers), military roads (brown), tunnels (portal arch), construction (dashed, with %)
  // buildings on the map, as in Call of War: small painted pictures above each province's unit stack when zoomed
  // in (one per building, its level on a badge), and a faded picture with a progress bar while one goes up
  bImg(k, lv, province) {
    const key = buildingImgSrc(k,lv,province); const c = (this._bimg ||= {}); if (c[key]) return c[key];
    const img = new Image();
    img.onerror=()=>{ img.onerror=null; img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(buildingArtSVG(k,lv)); };
    img.src=key; c[key] = img; return img;
  }
  // Use the same winding rule as hit testing. Sample once, in world
  // coordinates, so a district never moves when zooming or rotating.
  districtPoints(p) {
    const cache=this._districts ||= [];
    const list=this.siteList(p);
    if(cache[p]?.list===list) return cache[p];
    const key=list.map(s=>s.kind+'/'+s.art).join('|');
    if(cache[p]?.key===key) { cache[p].list=list; return cache[p]; }
    const {path,bb:[l,t,r,b]}=this.paths[p], q=this.G.W.provinces[p];
    const c=this._probe ||= document.createElement('canvas').getContext('2d');
    const inside=([x,y])=>c.isPointInPath(path,x,y,'evenodd');
    const candidates=[];
    for(let i=0;i<12;i++) for(let j=0;j<12;j++) {
      const pt=[l+(r-l)*(i+.5)/12,t+(b-t)*(j+.5)/12];
      if(inside(pt)) candidates.push(pt);
    }
    // Thin islands and fragmented coastlines can miss a coarse grid.
    if(candidates.length<16) {
      for(let i=0;i<48;i++) for(let j=0;j<48;j++) {
        const pt=[l+(r-l)*(i+.5)/48,t+(b-t)*(j+.5)/48];
        if(inside(pt)) candidates.push(pt);
      }
    }
    const shore=[];
    const coast=[];
    if(q.coast) for(const poly of q.g) for(const id of poly[0]) {
      const index=id<0?~id:id;
      if(this.arcSides.get(index)?.length!==1) continue;
      const arc=this.arcs[index];
      for(let i=0;i<arc.length;i+=2) coast.push([arc[i],arc[i+1]]);
    }
    const stride=Math.max(1,Math.floor(coast.length/48));
    for(let i=0;i<coast.length;i+=stride) {
      const [x,y]=coast[i], step=Math.min(r-l,b-t)*.009;
      for(let n=0;n<8;n++) {
        const pt=[x+step*Math.cos(n*Math.PI/4),y+step*Math.sin(n*Math.PI/4)];
        if(inside(pt)) { shore.push(pt); break; }
      }
    }
    const pts=placeSites(list,candidates,inside,shore,[q.x,q.y]);
    pts.network=transportNetwork(pts,inside);
    // A queued building has no control value. Predict its completed footprint
    // with the same placement rules, once per construction type.
    pts.preview=art=>{
      if(pts.plan?.art!==art) {
        const future=list.concat({art,kind:art});
        pts.plan={art,point:placeSites(future,candidates,inside,shore,[q.x,q.y]).at(-1)};
      }
      return pts.plan.point;
    };
    // [Claude] Empty building lots: where each not-yet-built building would stand,
    // placed together with the same rules so lots never overlap each other or a site.
    pts.lots=arts=>{
      const want=arts.join();
      if(pts._lots?.want!==want) {
        const placed=placeSites(list.concat(arts.map(art=>({art,kind:art}))),candidates,inside,shore,[q.x,q.y]);
        pts._lots={want,points:placed.slice(list.length)};
      }
      return pts._lots.points;
    };
    pts.key=key; pts.list=list;
    return cache[p]=pts;
  }
  siteList(p) {
    const S=this.G.S;
    if(S.fronts[p]) return S.fronts[p].sites;
    if(this._siteState!==S || this._siteTime!==S.t) {
      this._siteState=S; this._siteTime=S.t; this._siteLists=[];
    }
    return this._siteLists[p] ||= sites(this.G,p);
  }
  focusDistrict(p,i) {
    const q=this.G.W.provinces[p];
    const pts=this.siteList(p).map((_,n)=>sitePoint(this,p,n)).filter(Boolean);
    const [x,y]=pts[i] || [q.x,q.y];
    const dx=Math.max(1,...pts.map(pt=>Math.abs(pt[0]-x)));
    const dy=Math.max(1,...pts.map(pt=>Math.abs(pt[1]-y)));
    const k=i==null ? Math.max(7,Math.min(this.vw*.39/dx,this.vh*.37/dy))
      : Math.max(16,this.cam.k,105/Math.min(...pts.filter(pt=>pt!==pts[i]).map(pt=>Math.hypot(pt[0]-x,pt[1]-y))));
    this.fling=null;
    const c=this.cam; c.k=k; this.clampCam();
    if(this.globeMain) {
      const [lon,lat]=earthToLL(x,y); this.gv.lon0=lon; this.gv.lat0=lat;
    } else { c.x=this.vw/2-x*c.k; c.y=this.vh/2-y*c.k; }
    this.clampCam(); this.camMoved();
  }
  drawWorks(ctx, now) {
    const { S, W } = this.G; if (this.cam.k < 0.9) return; const seg = (a, b) => { const pa = W.provinces[a], pb = W.provinces[b]; return [this.toScreen(pa.x, pa.y), this.toScreen(pb.x, pb.y)]; };
    const off = ([x0, y0], [x1, y1]) => x0 < -40 && x1 < -40 || y0 < -40 && y1 < -40 || x0 > this.vw + 40 && x1 > this.vw + 40 || y0 > this.vh + 40 && y1 > this.vh + 40;
    ctx.save(); ctx.lineCap = 'round';
    for (const [key, w] of Object.entries(S.works || {})) {
      const [a, b] = key.split('_').map(Number); const [p0, p1] = seg(a, b); if (off(p0, p1)) continue; const cut = (w.cutUntil || 0) > S.t;
      if (w.road) { ctx.setLineDash(cut && w.cutKind === 'road' ? [3, 6] : []); ctx.strokeStyle = 'rgba(40,25,10,.55)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(...p0); ctx.lineTo(...p1); ctx.stroke(); ctx.strokeStyle = cut && w.cutKind === 'road' ? '#ff6b5e' : '#c99a5b'; ctx.lineWidth = 2.5; ctx.stroke(); }
      if (w.rail) { ctx.setLineDash([]); ctx.strokeStyle = cut && w.cutKind === 'rail' ? '#ff6b5e' : '#2a2d31'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(...p0); ctx.lineTo(...p1); ctx.stroke();
        const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); const ux = (p1[0] - p0[0]) / L, uy = (p1[1] - p0[1]) / L; ctx.lineWidth = 1.5;
        for (let t = 6; t < L - 4; t += 7) { const x = p0[0] + ux * t, y = p0[1] + uy * t; ctx.beginPath(); ctx.moveTo(x - uy * 3.5, y + ux * 3.5); ctx.lineTo(x + uy * 3.5, y - ux * 3.5); ctx.stroke(); } }
      if (w.tunnel) { const x = (p0[0] + p1[0]) / 2, y = (p0[1] + p1[1]) / 2; ctx.setLineDash([]); ctx.fillStyle = 'rgba(27,29,32,.85)'; ctx.beginPath(); ctx.roundRect(x - 11, y - 9, 22, 18, 4); ctx.fill();
        ctx.strokeStyle = cut && w.cutKind === 'tunnel' ? '#ff6b5e' : '#e0c27a'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x - 6, y + 5); ctx.lineTo(x - 6, y); ctx.arc(x, y, 6, Math.PI, 0); ctx.lineTo(x + 6, y + 5); ctx.stroke(); }
    }
    for (const c of (S.builds || []).filter(c => !c.done)) {
      const [p0, p1] = seg(c.from, c.to); if (off(p0, p1)) continue;
      ctx.setLineDash([4, 5]); ctx.lineDashOffset = -now / 60; ctx.strokeStyle = c.wait ? '#d2473b' : '#e0a526'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(...p0); ctx.lineTo(...p1); ctx.stroke(); ctx.setLineDash([]);
      if (this.cam.k > 1.6) this.tag(ctx, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 - 12, `${WORK_NAMES[c.kind]} ${Math.round((1 - c.left / c.total) * 100)}%`, '#2a1f08', '#ffe2a8');
    }
    ctx.restore();
  }
  // blown bridges: a broken span in red where the river border is, visible from regional zoom
  drawBlown(ctx) {
    const B = this.G.S.bridges; if (!B || this.cam.k < 0.8) return; const W = this.G.W;
    for (const [key, b] of Object.entries(B)) {
      if (b.s !== 'blown') continue; const [a, c] = key.split('_').map(Number); const pa = W.provinces[a], pc = W.provinces[c];
      const [x, y] = this.toScreen((pa.x + pc.x) / 2, (pa.y + pc.y) / 2); if (x < -20 || y < -20 || x > this.vw + 20 || y > this.vh + 20) continue;
      ctx.save(); ctx.lineCap = 'round';
      ctx.fillStyle = 'rgba(27,29,32,.85)'; ctx.beginPath(); ctx.roundRect(x - 13, y - 9, 26, 18, 4); ctx.fill();
      ctx.strokeStyle = '#ff6b5e'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(x - 9, y + 3); ctx.quadraticCurveTo(x - 5, y - 5, x - 2, y - 1); ctx.moveTo(x + 2, y + 1); ctx.quadraticCurveTo(x + 5, y - 5, x + 9, y + 3); ctx.stroke(); // broken arch
      ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - 1, y + 2); ctx.lineTo(x - 3, y + 6); ctx.moveTo(x + 1, y + 2); ctx.lineTo(x + 3, y + 6); ctx.stroke(); // falling rubble
      ctx.restore();
    }
  }
  // crossing operations: a dashed haul line over the mountains with a winch marker and progress
  drawOps(ctx, now) {
    const { S, W } = this.G; const ops = (S.ops || []).filter(o => !o.done && (o.o === S.player || allied(this.G, o.o, S.player))); if (!ops.length) return;
    for (const op of ops) {
      const a = W.provinces[op.from], b = W.provinces[op.to]; const [x0, y0] = this.toScreen(a.x, a.y), [x1, y1] = this.toScreen(b.x, b.y);
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - Math.hypot(x1 - x0, y1 - y0) * 0.25;
      const hot = (op.events || []).some(e => this.G.S.t - e.t < 4 && e.kind !== 'pushed'); const flash = hot && Math.sin(now / 120) > 0;
      ctx.save(); ctx.setLineDash([7, 5]); ctx.lineDashOffset = -now / 50; ctx.lineWidth = hot ? 4 : 3; ctx.strokeStyle = op.wait || flash ? '#d2473b' : '#e0a526';
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1); ctx.stroke(); ctx.restore();
      const t = Math.min(0.97, opProgress(op)); const px = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1, py = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * y1;
      ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.fillStyle = '#1b1d20'; ctx.fill(); ctx.strokeStyle = '#e0a526'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#e0a526'; ctx.beginPath(); ctx.moveTo(px - 4, py + 3); ctx.lineTo(px - 4, py - 4); ctx.lineTo(px + 4, py - 4); ctx.moveTo(px + 2, py - 4); ctx.lineTo(px + 2, py + 1); ctx.stroke();
      const st = STAGES[op.stage]; const lbl = op.stranded ? 'Stranded!' : op.wait ? 'Halted' : hot ? 'Under attack' : st.k === 'haul' ? `Hauling ${op.moved}/${op.total}` : st.name;
      this.tag(ctx, (x0 + x1) / 2, my + 6, lbl, op.wait ? '#3a1210' : '#2a1f08', op.wait ? '#ffd3cf' : '#ffe2a8');
    }
  }
  // floating damage numbers: hits = [{loc, o, d}] from the sim, merged per province and side
  addHits(hits) {
    if (typeof document !== 'undefined' && document.hidden) return;
    const now = performance.now(); const P = this.G.S.player;
    for (const h of hits) {
      const side = h.o === P ? 'me' : allied(this.G, h.o, P) ? 'ally' : atWar(this.G, h.o, P) ? 'foe' : 'other'; if (side === 'other' && this.cam.k < 1.5) continue;
      const f = this.floats.find(q => q.loc === h.loc && q.side === side && now - q.t0 < 450);
      if (f) f.d += h.d; else this.floats.push({ loc: h.loc, side, d: h.d, t0: now, j: (Math.random() - 0.5) * 18 });
    }
    if (this.floats.length > 80) this.floats.splice(0, this.floats.length - 80);
  }
  drawFloats(ctx, now) {
    const W = this.G.W; this.floats = this.floats.filter(f => now - f.t0 < 1600);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const f of this.floats) {
      const t = (now - f.t0) / 1600; const p = W.provinces[f.loc]; const [x, y] = this.toScreen(p.x, p.y);
      if (x < -40 || y < -40 || x > this.vw + 40 || y > this.vh + 40) continue;
      const v = Math.round(f.d); if (v < 1) continue;
      const fs = Math.min(18, 11 + Math.log2(1 + v) * 1.4); const dy = -26 - t * 34; const dx = -44 + (f.side === 'me' || f.side === 'ally' ? -22 : 22) + f.j * 0.4;
      ctx.globalAlpha = t < 0.15 ? t / 0.15 : 1 - Math.max(0, (t - 0.55) / 0.45);
      ctx.font = `700 ${fs}px "Barlow Condensed", sans-serif`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.strokeText('−' + v, x + dx, y + dy);
      ctx.fillStyle = f.side === 'me' ? '#ff6b5e' : f.side === 'ally' ? '#ffb0a8' : f.side === 'foe' ? '#ffe28a' : '#ddd'; ctx.fillText('−' + v, x + dx, y + dy);
    }
    ctx.globalAlpha = 1;
  }

  affOf(o) { const P = this.G.S.player; return o === P || allied(this.G, o, P) ? 'friend' : atWar(this.G, o, P) ? 'hostile' : 'neutral'; }
  // air: the selected wing's range ring, and lines from bases to mission targets (yours, and enemy strikes on you)
  drawAir(ctx, k, now) {
    const { S, W } = this.G; const sel = this.selArmy;
    if (sel && isAir(sel) && !sel.path.length) {
      const b = W.provinces[sel.loc]; const r = airRange(sel) * kmScale(W, sel.loc);
      ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, TAU); ctx.fillStyle = 'rgba(255,210,63,0.05)'; ctx.fill();
      ctx.setLineDash([6 / k, 5 / k]); ctx.strokeStyle = 'rgba(255,210,63,0.75)'; ctx.lineWidth = 1.6 / k; ctx.stroke(); ctx.setLineDash([]);
    }
    for (const a of S.armies) {
      if (!a.mis) continue; const mine = a.o === S.player; const vsMe = !mine && S.prov.o[a.mis.p] === S.player;
      if (!mine && !vsMe) continue; // [Claude] selecting a foreign wing no longer reveals its orders
      const b = W.provinces[a.loc], t = W.provinces[a.mis.p]; const col = mine ? (a.mis.k === 'patrol' ? '120,200,255' : a.mis.k === 'superiority' ? '160,230,160' : '255,170,60') : '255,90,80';
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(t.x, t.y); ctx.strokeStyle = `rgba(${col},${this.isSel(a) ? 0.95 : 0.55})`; ctx.lineWidth = 1.4 / k; ctx.setLineDash([2 / k, 4 / k]); ctx.lineDashOffset = -now / 40 / k; ctx.stroke(); ctx.setLineDash([]);
      const rr = (a.mis.k === 'patrol' ? 9 : 5) / k; ctx.beginPath(); ctx.arc(t.x, t.y, rr, 0, TAU); ctx.strokeStyle = `rgba(${col},0.9)`; ctx.lineWidth = 1.6 / k; ctx.stroke();
      if (a.mis.k === 'strike' || a.mis.k === 'interdict') { ctx.beginPath(); ctx.moveTo(t.x - rr * 1.4, t.y); ctx.lineTo(t.x + rr * 1.4, t.y); ctx.moveTo(t.x, t.y - rr * 1.4); ctx.lineTo(t.x, t.y + rr * 1.4); ctx.stroke(); }
    }
  }
  // missile-defense coverage of a province, from its owner's view (air defense positions cached per redraw day)
  adCover(p) {
    const { S, W } = this.G; const day = Math.floor(S.t / 24);
    if (!this._ad || this._adDay !== day) { this._adDay = day; this._ad = { list: S.armies.filter(a => a.loc < W.P).map(a => [a.o, a.loc, a.u.filter(u => u.t === 'airdef').length]).filter(x => x[2]), cache: new Map() }; }
    let c = this._ad.cache.get(p); if (c) return c;
    const o = S.prov.o[p]; let ad = 0; for (const [ao, loc, k] of this._ad.list) if ((ao === o || allied(this.G, ao, o)) && (loc === p || W.dist(loc, p) <= 300)) ad += k;
    const md = ['md1', 'md2', 'md3'].filter(t => S.nations[o].techs.includes(t)).length; const f = k => Math.min(MISSILES[k].cap, ad * MISSILES[k].vsAD + md * MISSILES[k].vsMD);
    c = { cruise: f('cruise'), ballistic: f('ballistic'), hyper: f('hypersonic'), ad, md }; this._ad.cache.set(p, c); return c;
  }
  isSel(a) { return a === this.selArmy || this.selArmies.has(a); }
  // troop filter: 'all', 'foes' (ours and those at war with us) or 'mine'
  showUnit(a) { const P = this.G.S.player; if (a.o === P || this.isSel(a) || !this.troops || this.troops === 'all') return true; return this.troops === 'foes' && atWar(this.G, a.o, P); }
  drawArmies(ctx) {
    const { S, W } = this.G; const k = this.cam.k; if (!this._wrapI) this.armyRects = [];
    const groups = new Map();
    for (const a of S.armies) {
      const far = k < 1.5; if (far && a.o !== S.player && !atWar(this.G, a.o, S.player) && !this.isSel(a)) continue;
      if (!seen(this.G, S.player, a)) continue; // fog of war: out of sight
      if (!this.showUnit(a)) continue; // the troop filter (bottom bar): everyone, ours and enemies, or ours only
      const local=k>=4 && !a.path.length && a.loc<W.P;
      const key = (local && a.march) || a.path.length && displayProg(this.G, a, this.frac) > 0 ? 'm' + a.id : 'p' + a.loc+(local ? '/'+armyDomain(a)+'/'+(a.site??0) : ''); let g = groups.get(key); if (!g) groups.set(key, g = []); g.push(a);
    }
    const s = (k < 0.9 ? 8 : k < 2.5 ? 10 : 12) + (this.coarse ? 3 : 0); // symbol half-height in px; bigger close up and for fingers
    for (const [, list] of groups) {
      const [wx, wy] = this.armyPos(list[0]); const [x, y] = this.toScreen(wx, wy);
      if (x < -50 || y < -50 || x > this.vw + 50 || y > this.vh + 50) continue;
      list.sort((a, b) => (b.o === S.player) - (a.o === S.player) || b.u.length - a.u.length);
      const fig = k>=2.1 && unitStyle() === 'figures';
      if(k<2.1) list.sort((a,b)=>Number(this.isSel(b))-Number(this.isSel(a)));
      const shown = list.slice(0, k<2.1?1:fig ? 3 : 4); const step = fig ? s * 3 + 6 : s * 2.2 + 10;
      shown.forEach((a, i) => {
        const cy = y + (k>=4 && !a.path.length && !a.march && (a.site!=null || S.fronts[a.loc] || this._shownProvinces?.has(a.loc)) ? 51+i*step : (i - (shown.length - 1) / 2) * step); const cx = x - (fig ? 14 : 6);
        const aff = this.affOf(a.o); const sel = this.isSel(a);
        const known = seen(this.G, S.player, a); // beyond your sight and your spies, only the presence of a force is known
        const tok = unitStyle() === 'token'; const col = a.o === S.player ? PLAYER_COLOR : this.colors[a.o];
        if (fig) { this.drawFigure(ctx, a, cx, cy, s, known, sel, aff); return; }
        if (tok) drawToken(ctx, cx, cy, { aff: a.o === S.player ? 'you' : aff === 'friend' ? 'ally' : aff, type: known ? stackType(a.u) : 'unknown', s, color: col, sel });
        else drawSymbol(ctx, cx, cy, { aff, type: known ? stackType(a.u) : 'unknown', s, echelon: k > 0.9 && known ? echelon(a.u.length) : null, color: col, sel });
        // unit count badge: a dark plate (brass when selected)
        const lbl = badge(a.u); ctx.font = `700 ${s + 2}px "Barlow Condensed", sans-serif`; // troops (48k), aircraft (216✈) or ships (12⚓)
        const bx = cx + s * (tok ? 1.55 : 1.5) + 1, by = cy - s * 0.8, bh = s * 1.6, bwid = Math.max(14, ctx.measureText(known ? lbl : '?').width + 8);
        ctx.beginPath(); ctx.roundRect(bx, by, bwid, bh, 3); ctx.fillStyle = sel ? '#ffd24a' : '#17160f'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = sel ? '#6d5520' : 'rgba(226,178,74,0.55)'; ctx.stroke();
        ctx.fillStyle = sel ? '#17160f' : '#f6eed6'; ctx.font = `700 ${s + 2}px "Barlow Condensed", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(known ? lbl : '?', bx + bwid / 2, cy + 0.5);
        // strength bar
        const hp = a.u.reduce((t, u) => t + u.hp, 0) / a.u.reduce((t, u) => t + UNITS[u.t].hp, 0); const bw = s * 3 + 16, bx0 = cx - s * 1.5;
        const hy = cy + s * 1.1 + 3; if (known) { ctx.fillStyle = '#17160f'; ctx.fillRect(bx0 - 1, hy - 1, bw + 2, 5); } ctx.fillStyle = !known ? 'rgba(0,0,0,0)' : hp > 0.6 ? '#7fc46a' : hp > 0.3 ? '#e2b24a' : '#e0473a'; ctx.fillRect(bx0, hy, bw * Math.min(1, hp), 3);
        if (a.path.length && a.o === S.player) { ctx.beginPath(); ctx.moveTo(bx0 - 7, cy - 4); ctx.lineTo(bx0 - 2, cy); ctx.lineTo(bx0 - 7, cy + 4); ctx.fillStyle = '#fff'; ctx.fill(); }
        if ((a.sup ?? 1) < 0.5 && (a.o === S.player || k > 1.5)) { const sx = bx0 - 2, sy = cy - s - 6; ctx.beginPath(); ctx.moveTo(sx, sy - 6); ctx.lineTo(sx + 6, sy + 5); ctx.lineTo(sx - 6, sy + 5); ctx.closePath(); ctx.fillStyle = a.sup < 0.25 ? '#d2473b' : '#e0a526'; ctx.fill(); ctx.strokeStyle = '#1b1d20'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = '700 8px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', sx, sy + 1.5); } // out of supply
        this.armyRects.push({ x: cx - s * 1.6, y: cy - s * 1.3, w: s * 3.2 + bwid + 4, h: s * 2.6 + 6, a, cx, cy });
      });
      if (list.length > shown.length) { ctx.fillStyle = '#fff'; ctx.font = '600 10px Barlow, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`+${list.length - shown.length} more`, x, y + (shown.length / 2) * step + 8); }
    }
    this.ghostRects = []; // heavier fog: reports of forces out of sight are not drawn on the map (see the country's panel)
    if (this.lasso && this.lasso.length > 1) { // the lasso being drawn
      const L = this.lasso; ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]); for (const q of L) ctx.lineTo(q[0], q[1]); ctx.closePath();
      ctx.fillStyle = 'rgba(255,214,90,0.13)'; ctx.fill(); ctx.strokeStyle = 'rgba(20,18,10,0.7)'; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = '#ffd65a'; ctx.lineWidth = 1.8; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]);
    } else if (this.box) { const b = this.box; ctx.fillStyle = 'rgba(255,210,63,0.12)'; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 3]); ctx.fillRect(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1), Math.abs(b.x1 - b.x0), Math.abs(b.y1 - b.y0)); ctx.strokeRect(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1), Math.abs(b.x1 - b.x0), Math.abs(b.y1 - b.y0)); ctx.setLineDash([]); }
  }
  // Call of War style: a little group of soldiers, a tank, a plane or a ship standing on a disc in the side's
  // colour, with a cream badge: the strength, the owner's colour strip and a health bar
  figImg(t) { const c = (this._fig ||= {}); if (c[t]) return c[t]; const img = new Image(); img.src = unitImgSrc(t, 'fig') || 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(unitArtSVG(t)); return (c[t] = img); }
  drawFigure(ctx, a, cx, cy, s, known, sel, aff) {
    const { S } = this.G; const P = S.player; const type = known ? stackType(a.u) : 'infantry'; const w = s * 4.6, h = w * 0.625;
    const column=known && this.cam.k>=4 && (a.path.length || a.march) && armyDomain(a)==='land' && a.loc<this.G.W.P;
    const ring = a.o === P ? '#3f8fe0' : aff === 'hostile' ? '#d2473b' : aff === 'friend' || aff === 'ally' ? '#4fa36a' : '#8f8c80';
    ctx.save();
    ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.34, w * 0.42, h * 0.16, 0, 0, TAU); ctx.fillStyle = ring + (sel ? 'cc' : '66'); ctx.fill(); ctx.lineWidth = sel ? 2.4 : 1.2; ctx.strokeStyle = sel ? '#ffd24a' : ring; ctx.stroke();
    const img = this.figImg(type); if (img.complete && img.naturalWidth) {
      if (!known) ctx.globalAlpha = 0.45; const sp = unitSprite(type);
      if (column) {
        // Stagger the ranks and draw rear ranks first, using the original unit art.
        const n=columnSize(a.u), ranks=Math.ceil(n/4);
        const phase=performance.now()/165;
        const moving=!S.paused && !S.over && (a.march || !armyHolds(this.G,a));
        let offset=0;
        for(let row=0;row<ranks;row++) {
          const count=Math.ceil((n-offset)/(ranks-row));
          for(let j=0;j<count;j++,offset++) {
            const part=this.figImg(a.u[Math.floor(offset*a.u.length/n)].t);
            const pic=part.naturalWidth?part:img;
            const scale=Math.min(w*.39/pic.naturalWidth,h*.75/pic.naturalHeight)*(1-.08*(ranks-1-row));
            const x=cx+(j-(count-1)/2)*w*.30+(row-(ranks-1)/2)*w*.10;
            const gait=moving?Math.sin(phase+offset*1.9):0;
            const y=cy+h*(.43-(ranks-1-row)*.31-(j%2)*.09)+gait*.95;
            ctx.drawImage(pic,x-pic.naturalWidth*scale/2,y-pic.naturalHeight*scale,pic.naturalWidth*scale,pic.naturalHeight*scale);
          }
        }
      } else if (sp) { // a roster sprite: fit it in the box without stretching, feet on the disc; infantry stand three together
        const n = sp.formation || 1, ar = img.naturalWidth / img.naturalHeight, gy = cy + h * 0.34;
        let fh = n > 1 ? h * 1.05 : Math.min(h * 1.1, w * 0.92 / ar), fw = fh * ar; if (n === 1 && fw > w * 0.92) { fw = w * 0.92; fh = fw / ar; }
        const sp0 = n > 1 ? fw * 0.62 : 0, x0 = cx - sp0 * (n - 1) / 2;
        const order = [...Array(n).keys()].sort((p, q) => (p === n >> 1) - (q === n >> 1)); // back figures first, the middle one in front
        for (const i of order) { const back = n > 1 && i !== (n >> 1), k = back ? 0.86 : 1; const ww = fw * k, hh = fh * k, x = x0 + i * sp0;
          ctx.drawImage(img, x - ww / 2, gy - hh * sp.anchor[1] - (back ? h * 0.06 : 0), ww, hh); }
      } else ctx.drawImage(img, cx - w / 2, cy - h / 2 - h * 0.08, w, h);
      ctx.globalAlpha = 1; }
    const lbl = column && a.o===P ? orderStrength([a]) : known ? badge(a.u) : '?'; ctx.font = `700 ${s + 1}px "Barlow Condensed", sans-serif`; const tw = ctx.measureText(lbl).width;
    const bh = s * 1.7, bw = tw + 16 + (bh - 3), bx = cx + w * (column ? .70 : .42), by = cy - bh / 2 - h * 0.05;
    const oc = a.o === P ? PLAYER_COLOR : this.colors[a.o]; // the badge wears the owner's colour, so every side reads at a glance
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 3); ctx.fillStyle = oc; ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill(); ctx.lineWidth = sel ? 2.2 : 1.2; ctx.strokeStyle = sel ? '#ffd24a' : aff === 'hostile' ? '#ff6a55' : '#1d1b13'; ctx.stroke();
    ctx.fillStyle = oc; ctx.fillRect(bx + 1.5, by + 1.5, 4, bh - 3);
    { const isz = bh - 5; ctx.save(); ctx.translate(bx + 7, by + 2.5); ctx.scale(isz / 512, isz / 512); ctx.fillStyle = '#fff'; ctx.fill(embPath(known ? type : 'unknown')); ctx.restore(); } // the unit-type emblem
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 2; ctx.fillText(lbl, bx + 6 + (bh - 3) + tw / 2 + 1, by + bh / 2 + 0.5); ctx.shadowBlur = 0;
    if (known) { const hp = a.u.reduce((t, u) => t + u.hp, 0) / a.u.reduce((t, u) => t + UNITS[u.t].hp, 0); const hx = bx + bw - 6; ctx.fillStyle = '#1d1b13'; ctx.fillRect(hx, by + 2, 4, bh - 4); ctx.fillStyle = hp > 0.6 ? '#57b947' : hp > 0.3 ? '#e2b24a' : '#e0473a'; const hh = (bh - 4) * Math.min(1, hp); ctx.fillRect(hx, by + 2 + (bh - 4 - hh), 4, hh); }
    if (a.path.length && a.o === P) { ctx.beginPath(); ctx.moveTo(cx - w * 0.5, cy - 4); ctx.lineTo(cx - w * 0.5 + 5, cy); ctx.lineTo(cx - w * 0.5, cy + 4); ctx.fillStyle = '#fff'; ctx.fill(); }
    if ((a.sup ?? 1) < 0.5 && (a.o === P || this.cam.k > 1.5)) { const sx = bx + bw + 6, sy = by + 3; ctx.beginPath(); ctx.moveTo(sx, sy - 5); ctx.lineTo(sx + 5, sy + 4); ctx.lineTo(sx - 5, sy + 4); ctx.closePath(); ctx.fillStyle = a.sup < 0.25 ? '#d2473b' : '#e2b24a'; ctx.fill(); }
    ctx.restore();
    this.armyRects.push({ x: cx - w * (column ? .73 : .5), y: cy - h * (column ? .92 : .5), w: w * (column?1.43:1) + bw + 4, h: h * (column?1.42:1), a, cx, cy });
  }
  // fog of war: faded "last seen" markers from satellite passes and agents' reports, with their age
  drawGhosts(ctx, s) {
    const { S } = this.G; if (!this._wrapI) this.ghostRects = []; const k = this.cam.k; if (k < 0.55) return;
    const byLoc = new Map(); for (const g of ghosts(this.G)) { const l = byLoc.get(g.loc); l ? l.push(g) : byLoc.set(g.loc, [g]); }
    for (const [loc, list] of byLoc) {
      const pr = this.G.W.provinces[loc]; const [x, y] = this.toScreen(pr.x, pr.y); if (x < -50 || y < -50 || x > this.vw + 50 || y > this.vh + 50) continue;
      list.sort((a, b) => b.u.length - a.u.length); const shown = list.slice(0, 3); const step = s * 2.2 + 10;
      shown.forEach((g, i) => {
        const cy = y + (i - (shown.length - 1) / 2) * step + 4, cx = x + 4; ctx.save(); ctx.globalAlpha = 0.5;
        const aff = this.affOf(g.o); const tok = unitStyle() === 'token';
        if (tok) drawToken(ctx, cx, cy, { aff, type: stackType(g.u), s, color: this.colors[g.o], sel: false }); else drawSymbol(ctx, cx, cy, { aff, type: stackType(g.u), s, color: this.colors[g.o], sel: false });
        ctx.restore();
        const age = S.t - g.t; const lbl = `${badge(g.u)}${age < 1 ? '' : age < 48 ? ' · ' + Math.round(age) + 'h' : ' · ' + Math.round(age / 24) + 'd'}`;
        ctx.font = `600 ${s + 1}px "Barlow Condensed", sans-serif`; const bx = cx + s * 1.55 + 1, bh = s * 1.5, bw = ctx.measureText(lbl).width + 8;
        ctx.beginPath(); ctx.roundRect(bx, cy - bh / 2, bw, bh, 3); ctx.fillStyle = 'rgba(23,22,15,0.6)'; ctx.fill(); ctx.setLineDash([3, 2]); ctx.strokeStyle = 'rgba(226,178,74,0.5)'; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(246,238,214,0.8)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lbl, bx + bw / 2, cy + 0.5);
        this.ghostRects.push({ x: cx - s * 1.6, y: cy - s * 1.3, w: s * 3.2 + bw + 4, h: s * 2.6, g });
      });
    }
  }
  // player's armies inside a lasso drawn on screen. A lasso that is nearly a straight line is read as a box
  // from its first point to its last, so a quick diagonal drag still selects a rectangle.
  armiesInLasso(L) {
    const xs = L.map(q => q[0]), ys = L.map(q => q[1]); let area = 0;
    for (let i = 0; i < L.length; i++) { const [x0, y0] = L[i], [x1, y1] = L[(i + 1) % L.length]; area += x0 * y1 - x1 * y0; }
    const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
    if (L.length < 4 || Math.abs(area / 2) < 0.15 * bw * bh) { const a = L[0], b = L[L.length - 1]; return this.armiesInBox({ x0: a[0], y0: a[1], x1: b[0], y1: b[1] }); }
    const inside = (x, y) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const [xi, yi] = L[i], [xj, yj] = L[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
    const P = this.G.S.player; const out = new Set();
    for (const r of this.armyRects) if (r.a.o === P && inside(r.cx, r.cy)) out.add(r.a);
    for (const a of this.G.S.armies) { if (a.o !== P || out.has(a)) continue; const [sx, sy] = this.toScreen(...this.armyPos(a)); if (inside(sx, sy)) out.add(a); }
    return [...out];
  }
  // player's armies whose marker centre falls inside a screen rectangle
  armiesInBox(b) {
    const x0 = Math.min(b.x0, b.x1), x1 = Math.max(b.x0, b.x1), y0 = Math.min(b.y0, b.y1), y1 = Math.max(b.y0, b.y1); const P = this.G.S.player;
    const out = new Set(); for (const r of this.armyRects) if (r.a.o === P && r.cx >= x0 && r.cx <= x1 && r.cy >= y0 && r.cy <= y1) out.add(r.a);
    // also armies hidden behind "+N more" in a province whose centre is inside the box
    for (const a of this.G.S.armies) { if (a.o !== P || out.has(a)) continue; const [sx, sy] = this.toScreen(...this.armyPos(a)); if (sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1) out.add(a); }
    return [...out];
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
