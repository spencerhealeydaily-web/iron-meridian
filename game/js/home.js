// The Home page (Menu → Home): a calm screen to idle on. A dotted globe turns slowly under a starfield,
// with the real Eastern clock, the latest headlines drifting by, and your worlds to continue or start.
// Session worlds pause while Home is open; live worlds keep running on the real clock.
import { project } from './globe.js';
import { etParts } from './state.js';
import { scenarioLabel } from './scenario.js';
import { ambience, sound } from './sound.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let raf = 0;

export function showHome(o) {
  // o: { W, G, slots, active, onContinue(id), onNew(), onDelete(id), onBack() }
  const W = o.W; const S = o.G?.S; let el = document.getElementById('home');
  if (!el) { el = document.createElement('div'); el.id = 'home'; document.body.appendChild(el); }
  if (S && S.scn?.pace === 'session') S.paused = true; // a session world waits while you idle here
  const close = () => { cancelAnimationFrame(raf); raf = 0; el.classList.add('hidden'); el.innerHTML = ''; if (S && S.scn?.pace === 'session') S.paused = false; };
  const P = S?.player; const owner = S?.prov?.o;
  const pts = W.provinces.filter(p => p.id < W.P && p.lon != null).map(p => [p.lon, p.lat, owner ? owner[p.id] : -1]);
  const heads = (S?.news || []).slice(-12).reverse().map(x => x.head).filter(Boolean);
  const draw = () => {
    const slots = o.slots.slice().sort((a, b) => b.t - a.t);
    el.className = ''; el.innerHTML = `<canvas id="homecv"></canvas><div class="hm">
      <div class="hmtop"><div><h1>WAR</h1><div class="hmclock"><b id="hmtime"></b><span id="hmdate"></span></div></div>
        <div class="hmtools"><button data-h="amb">${ambience.on && sound.on ? 'Music on' : 'Music off'}</button>${o.G ? '<button class="btn-blue" data-h="back">Back to the game</button>' : ''}</div></div>
      ${heads.length ? `<div class="hmnews" id="hmnews">${esc(heads[0])}</div>` : ''}
      <div class="hmworlds"><h3>Your worlds</h3><div class="hmgrid">${slots.map(x => `<div class="hmw${x.id === o.active ? ' on' : ''}"><b>${esc(W.countries[x.code]?.name || x.code)}</b><small>${esc(scenarioLabel(x.scn))}${x.alive === false ? ' · fallen' : ''}</small><small>${esc(x.name)} · saved ${esc(new Date(x.t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}</small>
          <div class="actions">${x.id === o.active ? '<button class="btn-blue" data-h="back">Playing</button>' : `<button class="btn-blue" data-h="go" data-id="${esc(x.id)}">Continue</button><button data-h="del" data-id="${esc(x.id)}">Delete</button>`}</div></div>`).join('')}
        <div class="hmw new"><b>New world</b><small>Any nation, live or session pace, realistic or fair, a challenge or free play.</small><div class="actions"><button class="btn-green" data-h="new">Start</button></div></div></div></div></div>`;
    const tick = () => { const q = etParts(); const d = new Date(Date.UTC(q.y, q.mo, q.d, q.h, q.mi)); const t = el.querySelector('#hmtime'); if (!t) return; t.textContent = `${String(q.h).padStart(2, '0')}:${String(q.mi).padStart(2, '0')}`; el.querySelector('#hmdate').textContent = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) + ' · Eastern time'; };
    tick();
    let hk = 0; const hn = el.querySelector('#hmnews');
    // the scene
    const cv = el.querySelector('#homecv'); const ctx = cv.getContext('2d'); const dpr = Math.min(2, window.devicePixelRatio || 1);
    const stars = Array.from({ length: 160 }, () => [Math.random(), Math.random(), Math.random() * 1.3 + 0.2, Math.random() * 6]);
    let lon0 = S ? (W.provinces[S.nations[P]?.cap]?.lon ?? 0) - 40 : -30; let lastT = performance.now(), lastClock = 0;
    const frame = now => {
      if (el.classList.contains('hidden')) return; const dt = Math.min(100, now - lastT); lastT = now; lon0 += dt * 0.0022;
      const w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); const g = ctx.createRadialGradient(w * 0.7, h * 0.55, 0, w * 0.7, h * 0.55, Math.max(w, h)); g.addColorStop(0, '#0d1a2b'); g.addColorStop(1, '#03060c'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      for (const [x, y, r, ph] of stars) { ctx.globalAlpha = 0.35 + 0.35 * Math.sin(now / 1400 + ph); ctx.fillStyle = '#dfe8ff'; ctx.fillRect(x * w, y * h, r, r); } ctx.globalAlpha = 1;
      const R = Math.min(w, h) * 0.36; const view = { cx: w > 900 ? w * 0.7 : w * 0.5, cy: h * 0.55, r: R * 0.72, lon0: ((lon0 + 540) % 360) - 180, lat0: 18 };
      const glow = ctx.createRadialGradient(view.cx, view.cy, R * 0.6, view.cx, view.cy, R * 1.25); glow.addColorStop(0, 'rgba(60,120,200,.10)'); glow.addColorStop(1, 'rgba(60,120,200,0)'); ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(view.cx, view.cy, R * 1.25, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(14,30,52,.65)'; ctx.beginPath(); ctx.arc(view.cx, view.cy, view.r / 0.72, 0, 7); ctx.fill();
      for (const [lo, la, ow] of pts) { const [x, y, z] = project(view, lo, la); if (z <= 0) continue; const mine = ow === P && P != null; ctx.globalAlpha = 0.25 + 0.75 * z; ctx.fillStyle = mine ? '#7fc4ff' : '#d9bf75'; const s = mine ? 2.4 : 1.6; ctx.fillRect(x - s / 2, y - s / 2, s, s); } ctx.globalAlpha = 1;
      if (now - lastClock > 1000) { lastClock = now; tick(); if (hn && heads.length > 1 && (hk = (hk + 1) % (heads.length * 8)) % 8 === 0) { hn.style.opacity = 0; setTimeout(() => { hn.textContent = heads[(hk / 8) % heads.length]; hn.style.opacity = 1; }, 600); } }
      raf = requestAnimationFrame(frame);
    };
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  };
  el.onclick = e => {
    const b = e.target.closest('[data-h]'); if (!b) return; const k = b.dataset.h;
    if (k === 'back') { close(); o.onBack?.(); }
    else if (k === 'go') { close(); o.onContinue(b.dataset.id); }
    else if (k === 'new') { close(); o.onNew(); }
    else if (k === 'amb') { if (ambience.on && sound.on) ambience.set(false); else { if (!sound.on) sound.setOn(true); ambience.set(true); } draw(); }
    else if (k === 'del') { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Delete for good?'; return; } o.onDelete(b.dataset.id).then(list => { if (list) o.slots = list; draw(); }); }
  };
  draw();
}
