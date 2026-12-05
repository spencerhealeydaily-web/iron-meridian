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
export function symbolURL(type, aff = 'friend', s = 8) {
  const key = type + aff + s; if (cache.has(key)) return cache.get(key);
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas'); const d = 2; const W = s * 4, H = s * 3; c.width = W * d; c.height = H * d;
  const ctx = c.getContext('2d'); ctx.scale(d, d); drawSymbol(ctx, W / 2 - 0.5, H / 2 - 0.5, { type, aff, s });
  const url = c.toDataURL(); cache.set(key, url); return url;
}
