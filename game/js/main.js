// Bootstrap: load world, storage, game loop, real-time catch-up.
import { buildWorld, createGame, packState, unpackState } from './state.js';
import { makeG, tick, nm, fmtB } from './sim.js';
import { MapView } from './map.js';
import { UI, startScreen } from './ui.js';
import { initClaude, chronicleClaude, chronicleAuto } from './claude.js';
import { chronicles } from './chronicle.js';
import { sfx } from './sound.js';

const $ = s => document.querySelector(s);
const TICK_MS = { 1: 150000, 6: 25000, 24: 6250, 120: 1250 };
const AWAY_MS = TICK_MS[1];            // time away always runs at 1x
const MAX_CATCHUP_H = 24 * 400;        // up to 400 game days
const CHUNK = 190000;                  // chars per db document (limit 256 KiB)
let catchingUp = false, W, G, map, ui, last = performance.now(), acc = 0, lastUi = 0, lastSave = Date.now(), saving = false, savedAt = null;
const store = { db: null, uid: null, mode: 'browser' };

function loadMsg(t) { $('#loadMsg').textContent = t; }

async function fetchWorld() {
  const res = await fetch('data/world.json');
  const total = +res.headers.get('Content-Length') || 0; const reader = res.body.getReader(); const parts = []; let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; loadMsg(`Downloading map data… ${(got / 1048576).toFixed(1)} MB${total ? ' of ' + (total / 1048576).toFixed(1) : ''}`); }
  const blob = new Blob(parts); return JSON.parse(await blob.text());
}

const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
async function initStore() {
  if (!window.claude) return;
  loadMsg('Connecting to your saved world…');
  try {
    const [user, db] = await withTimeout(Promise.all([window.claude.use('user'), window.claude.use('db')]), 8000) || [];
    if (user && db) { const id = await user.id(); if (id) { store.db = db; store.uid = id; store.mode = 'cloud'; } }
  } catch { /* browser storage only */ }
}
const metaRef = () => store.db.doc(`data/users/${store.uid}/save`);
const chunkRef = i => store.db.doc(`data/users/${store.uid}/chunk${i}`);

async function readSave() {
  let cloud = null, local = null;
  try { const raw = localStorage.getItem('im-save'); if (raw) local = JSON.parse(raw); } catch { }
  if (store.db) {
    try {
      const m = await withTimeout(metaRef().get(), 10000);
      if (m?.exists) { const meta = m.data(); const parts = []; for (let i = 0; i < meta.n; i++) { const c = await chunkRef(i).get(); parts.push(c.exists ? c.data().d : ''); } cloud = { t: meta.t, s: parts.join('') }; }
    } catch { }
  }
  const best = [cloud, local].filter(x => x && x.s).sort((a, b) => b.t - a.t)[0];
  if (!best) return null;
  try { return await unpackState(best.s); } catch (e) { console.error('save unreadable', e); return null; }
}
async function save(force) {
  if (!G || saving) return; saving = true;
  try {
    G.S.lastReal = Date.now(); const s = await packState(G.S); const t = Date.now();
    try { localStorage.setItem('im-save', JSON.stringify({ t, s })); } catch { }
    if (store.db) {
      const n = Math.ceil(s.length / CHUNK);
      for (let i = 0; i < n; i++) await chunkRef(i).set({ d: s.slice(i * CHUNK, (i + 1) * CHUNK) });
      await metaRef().set({ n, t, v: G.S.v, player: G.W.codes[G.S.player] });
    }
    savedAt = t; lastSave = t;
  } catch (e) { console.error('save failed', e); if (force) ui?.toast('Could not save to the cloud — kept a copy in this browser', true); }
  finally { saving = false; }
}

function attach(S) {
  G = makeG(W, S);
  G.listeners.push(ev => {
    const P = G.S.player;
    if (ev.type === 'war') { map?.ownersChanged(); if (ev.b === P) ui?.toast(`${nm(G, ev.a)} declared war on you!`, true); }
    if (ev.type === 'owner') map?.ownersChanged();
    if (ev.type === 'achievement' && !catchingUp) { ui?.toast(`Achievement unlocked: ${ev.name}`); sfx('victory'); }
    if (ev.type === 'chronicle' && !catchingUp) { ui?.toast(`The Meridian Chronicle: ${ev.month} review is out (World tab)`); if (chronicleAuto()) { const e = chronicles(G).at(-1); chronicleClaude(G, e).then(() => { if (ui?.tab === 'news') { ui._dh = null; ui.renderDrawer(); } }); } }
    if (ev.type === 'nuke-launch' && ev.to === P) ui?.toast(`Incoming nuclear missiles from ${nm(G, ev.a)}!`, true);
    if (ev.type === 'nuke-impact') map?.invalidate();
    if (ev.type === 'alarm') { sfx('siren'); hooks.setSpeed(0); ui?.alarmModal(); } // early-warning alert: the game pauses for the decision
    if (ev.type === 'hits') map?.addHits(ev.hits);
    if (ev.type === 'supply' && ev.o === P && !catchingUp) { ui?.toast(ev.msg, true); sfx('alert'); }
    if (ev.type === 'works') { map?.invalidate(); if (!catchingUp) { if (ev.ev === 'built' && ev.c.o === P) { ui?.toast(`${ev.c.kind === 'rail' ? 'Railway' : ev.c.kind === 'tunnel' ? 'Tunnel' : ev.c.kind === 'bridge' ? 'Bridge' : 'Military road'} completed: ${G.W.provinces[ev.c.from].n} → ${G.W.provinces[ev.c.to].n}`); sfx('victory'); } else if ((ev.ev === 'struck' && ev.by !== P && [G.S.prov.o[ev.a], G.S.prov.o[ev.b]].includes(P)) || (ev.ev === 'sabotage' && ev.victim === P)) { ui?.toast(ev.msg, true); sfx('alert'); } } }
    if (ev.type === 'bridge') { map?.invalidate(); const near = [G.S.prov.o[ev.from], G.S.prov.o[ev.to]].includes(P) || G.S.armies.some(a => a.o === P && (a.loc === ev.from || a.loc === ev.to)); if (!catchingUp && ev.by !== P && ev.ev === 'blown' && near) { ui?.toast(ev.msg, true); sfx('shelling'); } }
    if (ev.type === 'op' && ev.op.o === P && !catchingUp && !ev.quiet && ['strike', 'depots', 'ambush', 'sabotage', 'stranded', 'lost'].includes(ev.ev)) { ui?.toast(ev.msg, true); sfx(ev.ev === 'strike' ? 'shelling' : 'alert'); }
    if (ev.type === 'op' && ev.op.o === P && !catchingUp) { if (ev.ev === 'done') { ui?.toast(`Crossing complete: ${ev.op.moved} vehicles reassembled in ${G.W.provinces[ev.op.to].n}`); } else if (ev.ev === 'stage') ui?.toast(`Crossing operation: ${G.W.provinces[ev.op.to].n} — next stage`); }
    if (!catchingUp) { // sounds
      if (ev.type === 'war' && (ev.a === P || ev.b === P)) sfx('war');
      else if (ev.type === 'nuke-launch' && (ev.a === P || ev.to === P)) sfx('siren');
      else if (ev.type === 'nuke-impact') sfx('nuke');
      else if (ev.type === 'battle-start') sfx('battle');
      else if (ev.type === 'battle-end') sfx(ev.b.res === 'won' ? 'victory' : ev.b.res === 'lost' ? 'defeat' : 'alert');
      else if (ev.type === 'owner' && ev.to === P) sfx('capture');
      else if (ev.type === 'owner' && ev.from === P) sfx('alert');
      else if (ev.type === 'hits') { const mine = ev.hits.filter(h => G.S.battles?.[h.loc]); if (mine.length) { sfx('gunfire'); if (mine.some(h => h.d > 40)) sfx('shelling'); } }
    }
    if (ev.type === 'battle-end' && !catchingUp) ui?.toast(ev.msg + ' Tap for the report.', ev.b.res === 'lost', () => ui.battleReport(ev.b.id));
  });
  if (!map) map = new MapView($('#map'), G); else map.setG(G);
  if (!ui) ui = new UI(G, map, hooks); else ui.setG(G);
  ui.deltas = G.S.flow?.[G.S.player] || null;
  ui.refresh();
  window.__im = { G, map, ui }; // handy for debugging from the console
}

function catchUp(S0) {
  return new Promise(resolve => {
    const S = G.S; if (S.paused || S.over) { S.lastReal = Date.now(); return resolve(null); }
    const away = Math.max(0, Date.now() - (S.lastReal || Date.now())) + (S.carry || 0);
    let hours = Math.floor(away / AWAY_MS); S.carry = away - hours * AWAY_MS; hours = Math.min(hours, MAX_CATCHUP_H);
    if (hours < 1) { S.lastReal = Date.now(); return resolve(null); }
    const P = S.player; const before = { money: S.nations[P].money, rp: S.nations[P].rp, provs: S.prov.o.filter(o => o === P).length, t: S.t };
    let done = 0; $('#loading').classList.remove('hidden'); catchingUp = true;
    const step = () => {
      const t0 = performance.now();
      while (done < hours && performance.now() - t0 < 60) { tick(G); done++; }
      loadMsg(`The world moved on while you were away… day ${Math.floor(done / 24)} of ${Math.floor(hours / 24)}`);
      if (done < hours) return setTimeout(step, 0);
      $('#loading').classList.add('hidden'); S.lastReal = Date.now(); catchingUp = false;
      const n = S.nations[P]; const ms = away;
      const realLabel = ms > 864e5 ? `${(ms / 864e5).toFixed(1)} days` : ms > 36e5 ? `${(ms / 36e5).toFixed(1)} hours` : `${Math.round(ms / 6e4)} minutes`;
      resolve({ fromT: before.t, days: Math.floor(hours / 24), realLabel, delta: { money: n.money - before.money, rp: n.rp - before.rp, provs: S.prov.o.filter(o => o === P).length - before.provs } });
    };
    step();
  });
}

const hooks = {
  setSpeed(s) { if (!G) return; if (s === 0) G.S.paused = true; else { G.S.paused = false; G.S.speed = s; } acc = 0; },
  togglePause() { if (G) G.S.paused = !G.S.paused; },
  save: f => save(f),
  saveInfo: () => `${store.mode === 'cloud' ? 'Saved to your Claude account' : 'Saved in this browser only'}${savedAt ? ' · last ' + new Date(savedAt).toLocaleTimeString() : ''}`,
  exportSave: () => packState(G.S),
  async importSave(code) { try { const S = await unpackState(code); if (!S?.nations) return false; S.lastReal = Date.now(); attach(S); await save(); return true; } catch { return false; } },
  newGame() { startScreen(W, false, code => begin(code), null); },
};

function begin(code) {
  const S = createGame(W, code); attach(S);
  for (let i = 0; i < 24; i++) tick(G); // settle the first day so the economy has figures
  G.S.lastReal = Date.now(); ui.deltas = G.S.flow?.[G.S.player]; ui.refresh();
  map.focus(G.S.nations[G.S.player].cap, code === 'USA' ? 1.2 : 3);
  save();
}

function frame(now) {
  const dt = Math.min(2000, now - last); last = now;
  if (G) {
    const S = G.S;
    if (!S.paused && !S.over) {
      acc += dt; const tl = TICK_MS[S.speed] || TICK_MS[1]; let n = 0;
      while (acc >= tl && n < 40) { acc -= tl; const day = Math.floor(S.t / 24); tick(G); n++; if (Math.floor(S.t / 24) !== day) ui.deltas = S.flow?.[S.player]; }
      if (n && S.over) ui.gameOver();
    }
    S.lastReal = Date.now();
    map.frac = S.paused || S.over ? 0 : Math.min(1, acc / (TICK_MS[S.speed] || TICK_MS[1]));
    map.draw(now);
    if (now - lastUi > 500) { lastUi = now; ui.refresh(); }
    if (Date.now() - lastSave > 90000) save();
  }
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', async () => {
  if (!G) return;
  if (document.hidden) { save(); return; }
  const info = await catchUp(); if (info && info.days >= 1) ui.briefing(info); map.invalidate();
});

(async function boot() {
  try {
    const [world] = await Promise.all([fetchWorld(), initStore(), initClaude()]);
    loadMsg('Building the map…'); W = buildWorld(world);
    loadMsg('Looking for your saved world…');
    const S = await readSave();
    $('#loading').classList.add('hidden');
    if (S && S.nations && S.v === 1) {
      startScreen(W, true, code => begin(code), async () => {
        attach(S); const info = await catchUp(); ui.deltas = G.S.flow?.[G.S.player]; map.focus(G.S.nations[G.S.player].cap, 1.4); if (info && info.days >= 1) ui.briefing(info); else ui.toast(`Welcome back. ${nm(G, G.S.player)} awaits your orders.`);
      });
    } else startScreen(W, false, code => begin(code), null);
    requestAnimationFrame(frame);
  } catch (e) { console.error(e); loadMsg('Something went wrong loading the world: ' + (e.message || e)); }
})();
