import { embPath, EMB } from './emblems.js';
// NATO-style (APP-6 inspired) unit symbols drawn on a 2D canvas context. No DOM access
// except symbolURL(), which renders to an offscreen canvas for HTML panels.
import { UNITS } from './data.js';

// Frame by affiliation: friendly = rectangle (blue), hostile = diamond (red),
// neutral = square (green), other / unknown = rounded (yellow).
export const AFF = {
  friend:  { fill: '#a9d4f5', stroke: '#0d2a5c' },
  hostile: { fill: '#f6a8a0', stroke: '#6b0f0a' },
  neutral: { fill: '#aee6b4', stroke: '#14421d' },
  other:   { fill: '#f3e3a4', stroke: '#4a3b08' },
};

// Echelon marker by number of units in a stack.
export function echelon(n) { return n >= 13 ? 'XXX' : n >= 7 ? 'XX' : n >= 4 ? 'X' : n >= 2 ? 'III' : 'II'; }

// The type that best represents a stack: the most numerous, ties broken by combat weight.
const WEIGHT = { armor: 9, mech: 8, artillery: 7, sof: 6, infantry: 5, airdef: 4, militia: 3, engineer: 2, bridging: 1.5, crane: 1, ropeway: 1, bomber: 9, fighter: 8, drone: 7, heli: 3, swarm: 6, loiter: 5, navy: 9, sub: 8, carrier: 10 };
export function stackType(units) {
  const c = {}; for (const u of units) c[u.t] = (c[u.t] || 0) + 1;
  return Object.keys(c).sort((a, b) => c[b] - c[a] || (WEIGHT[b] || 0) - (WEIGHT[a] || 0))[0] || 'infantry';
}

// Frame path for a symbol centered at (cx, cy) with half-size s.
function framePath(ctx, aff, cx, cy, s, air) {
  ctx.beginPath();
  if (aff === 'hostile') { const r = s * 1.15; ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 1.15, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r * 1.15, cy); ctx.closePath(); return { w: r * 0.62, h: r * 0.55 }; }
  if (aff === 'neutral') { ctx.rect(cx - s, cy - s, s * 2, s * 2); return { w: s * 0.8, h: s * 0.75 }; }
  if (aff === 'other') { ctx.roundRect(cx - s * 1.1, cy - s, s * 2.2, s * 2, s * 0.6); return { w: s * 0.85, h: s * 0.7 }; }
  if (air) { // friendly air: half-dome open at the bottom is the APP-6 air frame; a rect with arch top reads better small
    ctx.moveTo(cx - s * 1.4, cy + s * 0.9); ctx.lineTo(cx - s * 1.4, cy - s * 0.1); ctx.quadraticCurveTo(cx - s * 1.4, cy - s * 1.1, cx, cy - s * 1.1); ctx.quadraticCurveTo(cx + s * 1.4, cy - s * 1.1, cx + s * 1.4, cy - s * 0.1); ctx.lineTo(cx + s * 1.4, cy + s * 0.9); ctx.closePath();
    return { w: s * 1.15, h: s * 0.75 };
  }
  ctx.rect(cx - s * 1.5, cy - s, s * 3, s * 2); return { w: s * 1.5, h: s };
}

// Inner icon (APP-6 land / air / sea function symbols, simplified)
function icon(ctx, t, cx, cy, w, h, col) {
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = Math.max(1, h * 0.14); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const X = () => { ctx.beginPath(); ctx.moveTo(cx - w, cy - h); ctx.lineTo(cx + w, cy + h); ctx.moveTo(cx + w, cy - h); ctx.lineTo(cx - w, cy + h); ctx.stroke(); };
  const oval = (k = 1) => { ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.62 * k, h * 0.5 * k, 0, 0, Math.PI * 2); ctx.stroke(); };
  const txt = (s, k = 1) => { ctx.font = `700 ${Math.round(h * 1.05 * k)}px "Barlow Condensed", "Arial Narrow", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, cx, cy + h * 0.06); };
  switch (t) {
    case 'infantry': X(); break;
    case 'militia': X(); ctx.font = `700 ${Math.round(h * 0.8)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('M', cx, cy - h * 0.05); break;
    case 'mech': X(); oval(0.85); break;
    case 'armor': oval(); break;
    case 'artillery': ctx.beginPath(); ctx.arc(cx, cy, h * 0.32, 0, Math.PI * 2); ctx.fill(); break;
    case 'airdef': ctx.beginPath(); ctx.moveTo(cx - w * 0.8, cy + h * 0.6); ctx.quadraticCurveTo(cx, cy - h * 1.3, cx + w * 0.8, cy + h * 0.6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - w * 0.8, cy + h * 0.6); ctx.lineTo(cx + w * 0.8, cy + h * 0.6); ctx.stroke(); break;
    case 'sof': txt('SF', 0.95); break;
    case 'fighter': txt('F'); break;
    case 'bomber': txt('B'); break;
    case 'drone': { ctx.beginPath(); ctx.moveTo(cx - w * 0.8, cy - h * 0.35); ctx.lineTo(cx, cy + h * 0.35); ctx.lineTo(cx + w * 0.8, cy - h * 0.35); ctx.stroke(); break; }
    case 'swarm': { for (const dx of [-0.55, 0, 0.55]) { ctx.beginPath(); ctx.moveTo(cx + w * (dx - 0.3), cy - h * 0.25); ctx.lineTo(cx + w * dx, cy + h * 0.2); ctx.lineTo(cx + w * (dx + 0.3), cy - h * 0.25); ctx.stroke(); } break; }
    case 'loiter': { ctx.beginPath(); ctx.moveTo(cx - w * 0.7, cy - h * 0.35); ctx.lineTo(cx, cy + h * 0.3); ctx.lineTo(cx + w * 0.7, cy - h * 0.35); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy + h * 0.45, h * 0.13, 0, Math.PI * 2); ctx.fill(); break; }
    case 'unknown': txt('?'); break;
    case 'navy': { ctx.beginPath(); ctx.moveTo(cx - w * 0.75, cy - h * 0.1); ctx.lineTo(cx + w * 0.75, cy - h * 0.1); ctx.lineTo(cx + w * 0.5, cy + h * 0.55); ctx.lineTo(cx - w * 0.5, cy + h * 0.55); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx, cy - h * 0.1); ctx.lineTo(cx, cy - h * 0.75); ctx.stroke(); break; }
    case 'carrier': { ctx.beginPath(); ctx.moveTo(cx - w * 0.85, cy + h * 0.1); ctx.lineTo(cx + w * 0.85, cy + h * 0.1); ctx.lineTo(cx + w * 0.6, cy + h * 0.5); ctx.lineTo(cx - w * 0.6, cy + h * 0.5); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - w * 0.4, cy - h * 0.45); ctx.lineTo(cx + w * 0.4, cy - h * 0.45); ctx.moveTo(cx, cy - h * 0.7); ctx.lineTo(cx, cy - h * 0.15); ctx.stroke(); break; }
    case 'sub': { ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.15, w * 0.8, h * 0.32, 0, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - w * 0.1, cy - h * 0.15); ctx.lineTo(cx - w * 0.1, cy - h * 0.55); ctx.lineTo(cx + w * 0.25, cy - h * 0.55); ctx.lineTo(cx + w * 0.25, cy - h * 0.15); ctx.stroke(); break; }
    case 'engineer': { ctx.beginPath(); ctx.moveTo(cx - w * 0.7, cy + h * 0.35); ctx.lineTo(cx - w * 0.7, cy - h * 0.35); ctx.lineTo(cx + w * 0.7, cy - h * 0.35); ctx.lineTo(cx + w * 0.7, cy + h * 0.35); ctx.moveTo(cx, cy - h * 0.35); ctx.lineTo(cx, cy + h * 0.35); ctx.stroke(); break; } // APP-6 engineer
    case 'bridging': { ctx.beginPath(); ctx.moveTo(cx - w * 0.8, cy + h * 0.3); ctx.quadraticCurveTo(cx, cy - h * 0.6, cx + w * 0.8, cy + h * 0.3); ctx.moveTo(cx - w * 0.8, cy - h * 0.1); ctx.lineTo(cx + w * 0.8, cy - h * 0.1); ctx.stroke(); break; }
    case 'crane': { ctx.beginPath(); ctx.moveTo(cx - w * 0.5, cy + h * 0.5); ctx.lineTo(cx - w * 0.5, cy - h * 0.55); ctx.lineTo(cx + w * 0.7, cy - h * 0.55); ctx.moveTo(cx + w * 0.5, cy - h * 0.55); ctx.lineTo(cx + w * 0.5, cy + h * 0.05); ctx.stroke(); ctx.fillRect(cx + w * 0.38, cy + h * 0.05, w * 0.24, h * 0.22); break; }
    case 'ropeway': { ctx.beginPath(); ctx.moveTo(cx - w * 0.85, cy + h * 0.35); ctx.lineTo(cx + w * 0.85, cy - h * 0.45); ctx.stroke(); ctx.fillRect(cx - w * 0.12, cy - h * 0.02, w * 0.26, h * 0.32); break; }
    case 'heli': { ctx.beginPath(); ctx.moveTo(cx - w * 0.85, cy - h * 0.45); ctx.lineTo(cx + w * 0.85, cy - h * 0.45); ctx.moveTo(cx, cy - h * 0.45); ctx.lineTo(cx, cy - h * 0.1); ctx.stroke(); ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.15, w * 0.45, h * 0.28, 0, 0, Math.PI * 2); ctx.stroke(); break; }
    default: X();
  }
}

// Draw a full symbol. opts: { aff, type, s (half-height px), echelon (string|null), color (nation stripe), sel }
export function drawSymbol(ctx, cx, cy, o) {
  const s = o.s || 9; const A = AFF[o.aff] || AFF.other; const cls = UNITS[o.type]?.cls;
  ctx.save();
  // shadow
  ctx.save(); ctx.translate(1.2, 1.8); framePath(ctx, o.aff, cx, cy, s, cls === 'air'); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill(); ctx.restore();
  const box = framePath(ctx, o.aff, cx, cy, s, cls === 'air');
  ctx.fillStyle = A.fill; ctx.fill();
  if (o.color && o.aff === 'friend') { ctx.save(); ctx.clip(); ctx.fillStyle = o.color; ctx.fillRect(cx - s * 1.6, cy - s * 1.3, s * 0.42, s * 2.6); ctx.restore(); }
  if (o.sel) { ctx.lineWidth = 3.5; ctx.strokeStyle = '#ffd23f'; ctx.stroke(); framePath(ctx, o.aff, cx, cy, s, cls === 'air'); }
  ctx.lineWidth = Math.max(1.1, s * 0.14); ctx.strokeStyle = A.stroke; ctx.stroke();
  ctx.save(); framePath(ctx, o.aff, cx, cy, s, cls === 'air'); ctx.clip(); icon(ctx, o.type, cx, cy, box.w, box.h, A.stroke); ctx.restore();
  if (o.echelon) { ctx.font = `700 ${Math.round(s * 0.85)}px "Barlow Condensed", "Arial Narrow", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; const ey = cy - (o.aff === 'hostile' ? s * 1.15 : s) - 1; ctx.strokeText(o.echelon, cx, ey); ctx.fillStyle = '#111'; ctx.fillText(o.echelon, cx, ey); }
  ctx.restore();
}

// Small symbol image for HTML (cached data URLs). Browser only.
const cache = new Map();
const TOKEN_COL = { friend: '#3d6fb8', hostile: '#9b3a30', neutral: '#5b7a4a', other: '#8a7a4a' }; // panel icons: owner colours aren't known there
export function symbolURL(type, aff = 'friend', s = 8) {
  const key = STYLE + type + aff + s; if (cache.has(key)) return cache.get(key);
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas'); const d = 2; const W = s * 4, H = s * 3; c.width = W * d; c.height = H * d;
  const ctx = c.getContext('2d'); ctx.scale(d, d);
  if (STYLE === 'token') drawToken(ctx, W / 2, H / 2, { type, aff: aff === 'friend' ? 'you' : aff, s: s * 0.95, color: TOKEN_COL[aff] || TOKEN_COL.friend });
  else drawSymbol(ctx, W / 2 - 0.5, H / 2 - 0.5, { type, aff, s });
  const url = c.toDataURL(); cache.set(key, url); return url;
}

// ---- Illustrated unit tokens (default look since v0.58) ----
// A plate in the owner's colour, rimmed by affiliation (gold: you, green: ally, red: enemy, dark: others),
// with a cream silhouette of the unit: soldier, tank, gun, plane, ship. NATO frames stay available (setUnitStyle).
// 'figures' (default): little soldiers, tanks, planes and ships on the map with a strength badge, as in Call of War
let STYLE = (() => { try { return localStorage.getItem('im-units2') || 'figures'; } catch { return 'figures'; } })();
export const unitStyle = () => STYLE;
export function setUnitStyle(s) { STYLE = ['nato', 'token', 'figures'].includes(s) ? s : 'figures'; cache.clear(); try { localStorage.setItem('im-units2', STYLE); } catch { } }
const RIM = { you: '#2f63c4', friend: '#2f63c4', ally: '#3f9e4a', hostile: '#d23a2c', neutral: '#55534c', other: '#55534c' }; // with white plates, the rim says whose it is
const CREAM = '#f6eed6', INK = '#16140e';
// token look: a white plate with a black emblem (details cut out in white); the rim colour says whose it is
let FG = INK, DETAIL = '#f4f3ef';

// silhouettes on a unit box: x in [-1, 1], y in [-0.7, 0.7]; P maps to pixels
function silhouette(ctx, t, P, u) {
  const L = (pts, close = true) => { ctx.beginPath(); pts.forEach(([x, y], i) => { const [a, b] = P(x, y); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); if (close) ctx.closePath(); };
  const C = (x, y, r) => { const [a, b] = P(x, y); ctx.beginPath(); ctx.arc(a, b, r * u, 0, Math.PI * 2); };
  const R = (x, y, w, h, rr = 0.08) => { const [a, b] = P(x, y); ctx.beginPath(); ctx.roundRect(a, b, w * u, h * u, rr * u); };
  const line = (x0, y0, x1, y1, w) => { const [a, b] = P(x0, y0), [c, d] = P(x1, y1); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.lineWidth = w * u * 1.35; ctx.stroke(); };
  const fill = () => ctx.fill();
  const plane = (span, sweep, len, k = 1) => { L([[0, -len], [0.09 * k, -len + 0.2], [0.09 * k, -0.08], [span, sweep], [span, sweep + 0.12], [0.09 * k, 0.12], [0.07 * k, len - 0.12], [0.3 * k, len], [-0.3 * k, len], [-0.07 * k, len - 0.12], [-0.09 * k, 0.12], [-span, sweep + 0.12], [-span, sweep], [-0.09 * k, -0.08], [-0.09 * k, -len + 0.2]]); fill(); };
  switch (t) {
    case 'infantry': case 'militia': case 'sof': {
      C(0, 0.02, 0.2); fill(); // head
      L([[-0.62, 0.68], [-0.5, 0.36], [-0.22, 0.24], [0.22, 0.24], [0.5, 0.36], [0.62, 0.68]]); fill(); // shoulders
      if (t === 'militia') { L([[-0.3, -0.12], [0.3, -0.12], [0.34, -0.02], [-0.34, -0.02]]); fill(); R(-0.2, -0.3, 0.4, 0.2, 0.06); fill(); } // cap
      else if (t === 'sof') { L([[-0.34, -0.08], [-0.24, -0.3], [0.2, -0.34], [0.36, -0.14], [0.3, -0.06]]); fill(); // beret, and a dagger instead of a rifle
        ctx.fillStyle = DETAIL; const st = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.08 : 0.19, a = -Math.PI / 2 + i * Math.PI / 5; st.push([r * Math.cos(a), 0.47 + r * Math.sin(a)]); } L(st); fill(); ctx.fillStyle = FG; }
      else { const [a, b] = P(0, -0.06); ctx.beginPath(); ctx.ellipse(a, b, 0.42 * u, 0.3 * u, 0, Math.PI, 0); ctx.closePath(); fill(); L([[-0.5, -0.08], [0.5, -0.08], [0.46, 0.0], [-0.46, 0.0]]); fill(); } // helmet
      line(0.62, 0.66, 0.9, -0.58, 0.09); // rifle
      break;
    }
    case 'mech': {
      L([[-0.88, 0.14], [-0.66, -0.22], [0.46, -0.22], [0.8, 0.02], [0.88, 0.14], [0.8, 0.42], [-0.8, 0.42]]); fill();
      R(-0.2, -0.38, 0.36, 0.18, 0.04); fill(); line(0.12, -0.3, 0.62, -0.42, 0.07);
      ctx.fillStyle = DETAIL; for (const x of [-0.58, -0.2, 0.2, 0.58]) { C(x, 0.46, 0.15); fill(); } ctx.fillStyle = FG; for (const x of [-0.58, -0.2, 0.2, 0.58]) { C(x, 0.46, 0.07); fill(); }
      break;
    }
    case 'armor': {
      R(-0.9, 0.16, 1.8, 0.4, 0.2); fill(); // tracks
      L([[-0.82, 0.18], [-0.7, -0.06], [0.74, -0.06], [0.86, 0.18]]); fill(); // hull
      R(-0.4, -0.36, 0.66, 0.32, 0.12); fill(); line(0.2, -0.22, 0.98, -0.28, 0.09); // turret and gun
      ctx.fillStyle = DETAIL; for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) { C(x, 0.36, 0.08); fill(); } ctx.fillStyle = FG;
      break;
    }
    case 'artillery': {
      line(-0.25, 0.18, 0.92, -0.5, 0.13); // barrel
      L([[-0.42, -0.12], [0.02, -0.26], [0.1, 0.24], [-0.38, 0.28]]); fill(); // shield
      line(-0.2, 0.3, -0.92, 0.6, 0.09); // trail
      C(-0.1, 0.4, 0.27); fill(); ctx.fillStyle = DETAIL; C(-0.1, 0.4, 0.1); fill(); ctx.fillStyle = FG;
      break;
    }
    case 'airdef': {
      R(-0.7, 0.3, 1.4, 0.3, 0.06); fill(); R(-0.3, 0.02, 0.5, 0.32, 0.06); fill();
      line(-0.02, 0.1, 0.62, -0.62, 0.09); line(0.14, 0.16, 0.86, -0.5, 0.09); // twin barrels
      break;
    }
    case 'engineer': { line(-0.6, 0.6, 0.5, -0.5, 0.12); R(0.32, -0.68, 0.36, 0.3, 0.05); fill(); line(0.5, 0.6, -0.4, -0.3, 0.1); L([[-0.62, -0.5], [-0.2, -0.5], [-0.36, -0.18]]); fill(); break; } // spade and pick
    case 'bridging': { L([[-0.95, 0.5], [-0.95, 0.2], [0, -0.3], [0.95, 0.2], [0.95, 0.5], [0.7, 0.5], [0, 0.0], [-0.7, 0.5]]); fill(); R(-0.95, 0.08, 1.9, 0.12, 0.02); fill(); break; }
    case 'crane': { line(-0.4, 0.62, -0.4, -0.6, 0.12); line(-0.5, -0.56, 0.8, -0.56, 0.1); line(0.6, -0.56, 0.6, 0.1, 0.05); R(0.48, 0.08, 0.24, 0.18, 0.03); fill(); R(-0.75, 0.48, 0.7, 0.18, 0.04); fill(); break; }
    case 'ropeway': { line(-0.95, 0.4, 0.95, -0.5, 0.06); line(-0.02, -0.04, -0.02, 0.16, 0.05); R(-0.22, 0.14, 0.4, 0.34, 0.06); fill(); break; }
    case 'fighter': plane(0.78, 0.18, 0.66); break;
    case 'bomber': { plane(0.98, -0.02, 0.62, 1.3); ctx.fillStyle = DETAIL; for (const x of [-0.6, -0.32, 0.32, 0.6]) { C(x, 0.0, 0.06); fill(); } ctx.fillStyle = FG; break; }
    case 'drone': { line(-0.98, -0.02, 0.98, -0.02, 0.08); line(0, -0.6, 0, 0.56, 0.12); line(0, 0.5, -0.26, 0.66, 0.06); line(0, 0.5, 0.26, 0.66, 0.06); break; }
    case 'swarm': { for (const [x, y] of [[-0.55, 0.25], [0, -0.3], [0.55, 0.25]]) { line(x - 0.32, y, x + 0.32, y, 0.07); line(x, y - 0.18, x, y + 0.2, 0.08); } break; }
    case 'loiter': { line(-0.7, 0.4, 0.8, -0.45, 0.14); L([[0.8, -0.45], [0.96, -0.56], [0.88, -0.38]]); fill(); line(-0.2, -0.24, 0.22, 0.3, 0.07); break; }
    case 'heli': { line(-0.95, -0.46, 0.95, -0.46, 0.06); line(0, -0.46, 0, -0.24, 0.07); const [a, b] = P(-0.1, 0.02); ctx.beginPath(); ctx.ellipse(a, b, 0.42 * u, 0.26 * u, 0, 0, Math.PI * 2); fill(); line(0.2, 0.0, 0.92, -0.12, 0.1); line(-0.4, 0.4, 0.3, 0.4, 0.06); break; }
    case 'navy': {
      L([[-0.98, 0.18], [0.98, 0.18], [0.74, 0.5], [-0.82, 0.5]]); fill();
      R(-0.36, -0.14, 0.6, 0.34, 0.04); fill(); R(-0.18, -0.38, 0.22, 0.26, 0.03); fill(); line(-0.06, -0.38, -0.06, -0.66, 0.05);
      R(0.42, 0.02, 0.22, 0.18, 0.05); fill(); line(0.58, 0.08, 0.86, 0.02, 0.06); R(-0.74, 0.02, 0.22, 0.18, 0.05); fill();
      break;
    }
    case 'carrier': { L([[-1, 0.08], [1, 0.08], [0.82, 0.44], [-0.86, 0.44]]); fill(); R(0.3, -0.34, 0.24, 0.44, 0.04); fill(); line(0.42, -0.34, 0.42, -0.6, 0.05); break; }
    case 'sub': { const [a, b] = P(0, 0.24); ctx.beginPath(); ctx.ellipse(a, b, 0.95 * u, 0.22 * u, 0, 0, Math.PI * 2); fill(); R(-0.18, -0.2, 0.32, 0.3, 0.06); fill(); line(-0.02, -0.2, -0.02, -0.46, 0.05); break; }
    default: { ctx.font = `700 ${Math.round(u * 1.2)}px "Barlow Condensed", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const [a, b] = P(0, 0.05); ctx.fillText('?', a, b); }
  }
}
function shade(hex, f) { // lighten (f > 0) or darken (f < 0) a hex or hsl() colour; returns rgb()
  let r, g, b; const m = /^hsl\((\d+)\s+([\d.]+)%\s+([\d.]+)%\)/.exec(hex);
  if (m) { const h = +m[1] / 360, s = +m[2] / 100, l = +m[3] / 100; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; const f2 = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; r = f2(h + 1 / 3) * 255; g = f2(h) * 255; b = f2(h - 1 / 3) * 255; }
  else { const x = parseInt(hex.slice(1), 16); r = x >> 16; g = (x >> 8) & 255; b = x & 255; }
  const t = f > 0 ? 255 : 0, a = Math.abs(f); return `rgb(${Math.round(r + (t - r) * a)},${Math.round(g + (t - g) * a)},${Math.round(b + (t - b) * a)})`;
}
// opts: { aff: you|friend|ally|hostile|neutral|other, type, s (half-height px), color, sel }
// The plate's shape tells the domain at a glance: land units on a square-cornered plate, aircraft on a plate
// with a pointed nose, ships on a plate with a rounded hull. The silhouette fills most of the plate.
const DOMAIN = { fighter: 'air', bomber: 'air', drone: 'air', swarm: 'air', loiter: 'air', heli: 'air', navy: 'sea', carrier: 'sea', sub: 'sea' };
function platePath(ctx, dom, x0, y0, w, h, s) {
  ctx.beginPath();
  if (dom === 'air') { const n = h * 0.42; ctx.moveTo(x0 + s * 0.3, y0); ctx.lineTo(x0 + w - n, y0); ctx.lineTo(x0 + w, y0 + h / 2); ctx.lineTo(x0 + w - n, y0 + h); ctx.lineTo(x0 + s * 0.3, y0 + h); ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - s * 0.3); ctx.lineTo(x0, y0 + s * 0.3); ctx.quadraticCurveTo(x0, y0, x0 + s * 0.3, y0); ctx.closePath(); }
  else if (dom === 'sea') { const r = h * 0.5; ctx.moveTo(x0, y0); ctx.lineTo(x0 + w, y0); ctx.lineTo(x0 + w, y0 + h - r); ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r * 1.4, y0 + h); ctx.lineTo(x0 + r * 1.4, y0 + h); ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r); ctx.closePath(); }
  else ctx.roundRect(x0, y0, w, h, s * 0.18);
}
export function drawToken(ctx, cx, cy, o) {
  const s = o.s || 9; const w = s * 3.1, h = s * 2.2, x0 = cx - w / 2, y0 = cy - h / 2; const col = o.color || '#777'; const dom = DOMAIN[o.type] || 'land';
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; platePath(ctx, dom, x0 + 1.5, y0 + 2.5, w, h, s); ctx.fill(); // drop shadow
  if (o.sel) { ctx.shadowColor = '#ffd24a'; ctx.shadowBlur = 10; }
  const g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#f1f0ec'); g.addColorStop(1, '#d6d4cc');
  platePath(ctx, dom, x0, y0, w, h, s); ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0;
  ctx.lineWidth = o.sel ? 3 : Math.max(2, s * 0.26); ctx.strokeStyle = o.sel ? '#ffd24a' : (RIM[o.aff] || RIM.other); ctx.stroke();
  const u = s; const K = dom === 'land' ? 1.55 : 1.45; const P = (x, y) => [cx - (dom === 'air' ? s * 0.14 : 0) + x * u * K, cy + y * u * K - (dom === 'sea' ? s * 0.12 : 0)];
  platePath(ctx, dom, x0 + 1, y0 + 1, w - 2, h - 2, s); ctx.clip(); // keep the silhouette inside the plate
  FG = INK; DETAIL = '#f4f3ef';
  ctx.fillStyle = FG; { const isz = h * 0.84; ctx.translate(cx - isz / 2, cy - isz / 2); ctx.scale(isz / 512, isz / 512); ctx.fill(embPath(EMB[o.type] ? o.type : 'unknown')); } // game-icons emblem (emblems.js)
  ctx.restore();
  return { w, h };
}
