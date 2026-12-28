import { Residence } from './residence.js';
import { mountAtlas,updateAtlas } from './atlas.js';
import './web.js'; // website mode: accounts, cloud saves and Claude via /api (does nothing elsewhere)
// Bootstrap: load world, storage, game loop, real-time catch-up.
import { startChallenge } from './challenges.js';
import { showHome } from './home.js';
import { loadArt } from './art.js';
import { buildWorld, createGame, packState, unpackState, migrateState, fmtDate, lockClock, setCal, realTarget, hourFrac, HOUR, RATE } from './state.js';
import { makeG, tick, nm, fmtB } from './sim.js';
import { MapView } from './map.js';
import { UI, startScreen } from './ui.js';
import { initClaude, chronicleClaude, chronicleAuto, aiAsk, aiIsSite } from './claude.js';
import { tickStrategist, localStore, setSite, isLive } from './strategist.js';
const aiStore = localStore();
import { chronicles } from './chronicle.js';
import { applyFeed, realState } from './realnews.js';
import { sfx, ambience } from './sound.js';

const $ = s => document.querySelector(s);
// Time is locked to the real clock (US Eastern): the date shown is today's, and the simulation runs at RATE game
// hours per real hour (a game day every 5 real hours). There is no speed control or pause.
// Automated test browsers may fast-forward by setting S.speed above 1 (a test hook; real browsers ignore it):
// S.speed keeps its old meaning, game days per real hour.
const testWarp = S => navigator.webdriver && S.speed > 1 ? S.speed * 24 / (S.rate || RATE) : 0;
const MAX_CATCHUP_H = 24 * 400;        // up to 400 game days
const CHUNK = 190000;                  // chars per db document (limit 256 KiB)
let catchingUp = false, W, G, map, ui, last = performance.now(), lastUi = 0, lastSave = Date.now(), saving = false, savedAt = null;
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
// ---- Save slots ----
// Each slot is one world. 'main' keeps the original storage keys, so saves from before slots load as slot 1.
// Browser: localStorage im-save (main) / im-save-<id>, index im-slots, active slot im-active.
// Cloud (when signed in): docs save + chunk<i> (main) / save_<id> + chunk_<id>_<i>, index doc slots.
const MAX_SLOTS = 8;
let slots = [], active = 'main';
const metaRef = id => store.db.doc(`data/users/${store.uid}/${id === 'main' ? 'save' : `save_${id}`}`);
const chunkRef = (id, i) => store.db.doc(`data/users/${store.uid}/${id === 'main' ? `chunk${i}` : `chunk_${id}_${i}`}`);
const idxRef = () => store.db.doc(`data/users/${store.uid}/slots`);
const localKey = id => id === 'main' ? 'im-save' : `im-save-${id}`;
async function readIndex() {
  let local = null, cloud = null;
  try { local = JSON.parse(localStorage.getItem('im-slots') || 'null'); } catch { }
  if (store.db) try { const d = await withTimeout(idxRef().get(), 8000); if (d?.exists) cloud = JSON.parse(d.data().j || 'null'); } catch { }
  const best = [cloud, local].filter(x => x && Array.isArray(x.list)).sort((a, b) => (b.t || 0) - (a.t || 0))[0];
  slots = best?.list || []; active = best?.active || 'main';
}
async function writeIndex() {
  const x = { t: Date.now(), active, list: slots };
  try { localStorage.setItem('im-slots', JSON.stringify(x)); } catch { }
  if (store.db) try { await idxRef().set({ j: JSON.stringify(x) }); } catch { }
}
async function readSlot(id) {
  let cloud = null, local = null;
  try { const raw = localStorage.getItem(localKey(id)); if (raw) local = JSON.parse(raw); } catch { }
  if (store.db) {
    try {
      const m = await withTimeout(metaRef(id).get(), 10000);
      if (m?.exists && m.data().n) { const meta = m.data(); const parts = []; for (let i = 0; i < meta.n; i++) { const c = await chunkRef(id, i).get(); parts.push(c.exists ? c.data().d : ''); } cloud = { t: meta.t, s: parts.join('') }; }
    } catch { }
  }
  const best = [cloud, local].filter(x => x && x.s).sort((a, b) => b.t - a.t)[0];
  if (!best) return null;
  try { return await unpackState(best.s); } catch (e) { console.error('save unreadable', e); return null; }
}
const slotEntry = (id, name) => ({ id, name, code: G.W.codes[G.S.player], gt: G.S.t, t: Date.now(), v: G.S.v, scn: G.S.scn, start: G.S.start, alive: !!G.S.nations[G.S.player]?.alive });
async function save(force) {
  if (!G || saving || !active) return; // no slot: the open world was deleted
  saving = true;
  try {
    G.S.lastReal = Date.now(); const s = await packState(G.S); const t = Date.now(); const id = active;
    try { localStorage.setItem(localKey(id), JSON.stringify({ t, s })); } catch { }
    if (store.db) {
      const n = Math.ceil(s.length / CHUNK);
      for (let i = 0; i < n; i++) await chunkRef(id, i).set({ d: s.slice(i * CHUNK, (i + 1) * CHUNK) });
      await metaRef(id).set({ n, t, v: G.S.v, player: G.W.codes[G.S.player] });
    }
    const k = slots.findIndex(x => x.id === id); const e = slotEntry(id, k >= 0 ? slots[k].name : `Slot ${slots.length + 1}`);
    if (k >= 0) slots[k] = e; else slots.push(e); await writeIndex();
    savedAt = t; lastSave = t;
  } catch (e) { console.error('save failed', e); if (force) ui?.toast('Could not save to the cloud — kept a copy in this browser', true); }
  finally { saving = false; }
}
async function deleteSlot(id) {
  const open = id === active && G;
  slots = slots.filter(x => x.id !== id);
  try { localStorage.removeItem(localKey(id)); } catch { }
  if (store.db) try { await metaRef(id).set({ n: 0, t: Date.now() }); } catch { }
  if (id === active) active = null; // nothing is saved over a deleted world
  await writeIndex();
  if (open) { G.S.paused = true; ui?.close(); ui?.openTab(null); showStart('That world was deleted. Continue another one or start a new one.'); }
  return true;
}
const newSlotId = () => { let k = 2; while (slots.some(x => x.id === `s${k}`)) k++; return `s${k}`; };
// a fresh slot for a new world; when every slot is taken, the oldest one that isn't open is reused
function claimSlot() {
  if (slots.length < MAX_SLOTS) return newSlotId();
  const old = slots.filter(x => x.id !== active).sort((a, b) => a.t - b.t)[0]; slots = slots.filter(x => x !== old); return old.id;
}
async function loadSlot(id) {
  const S = await readSlot(id); if (!S) return { ok: false, reason: 'That save could not be read.' };
  const m = migrateState(S); if (!m.ok) return { ok: false, reason: `That save can't be opened: ${m.reason}.` };
  if (G) await save(); active = id; await writeIndex(); attach(S);
  const info = await catchUp(); ui.deltas = G.S.flow?.[G.S.player]; map.focus(G.S.nations[G.S.player].cap, 1.4); await save(); // the open world is the most recent
  resumeSession(); ambience.sync();
  ui.residence.show();
  return { ok: true, info };
}

function attach(S) {
  S.paused = false; lockClock(S); // no pausing: the world runs on the real clock
  G = makeG(W, S);
  G.listeners.push(ev => {
    const P = G.S.player;
    if (ev.type === 'war') { map?.ownersChanged(); if (ev.b === P) ui?.toast(`${nm(G, ev.a)} declared war on you!`, true); }
    if(ev.type==='capital-fell' && !catchingUp && [ev.from,ev.to].includes(P))ui?.toast(nm(G,ev.from)+' lost its capital · −20 stability, −12% cash, 14 days of disruption',true,()=>map.focus(ev.p,4));
    if (ev.type === 'owner') map?.ownersChanged();
    if (ev.type === 'achievement' && !catchingUp) { ui?.toast(`Achievement unlocked: ${ev.name}`); sfx('victory'); }
    if (ev.type === 'chronicle' && !catchingUp) { ui?.toast(`The World Chronicle: ${ev.month} review is out (World tab)`); if (chronicleAuto()) { const e = chronicles(G).at(-1); chronicleClaude(G, e).then(() => { if (ui?.tab === 'news') { ui._dh = null; ui.renderDrawer(); } }); } }
    if (ev.type === 'nuke-launch' && ev.to === P) ui?.toast(`Incoming nuclear missiles from ${nm(G, ev.a)}!`, true);
    if(ev.type==='landing'&&ev.o===P&&!catchingUp)ui?.toast(ev.msg,false,()=>map.focus(ev.p,4));
    if(ev.report&&!catchingUp){ui?.strikeNotice();map?.invalidate();}
    if (ev.type === 'nuke-impact') map?.invalidate();
    if (ev.type === 'alarm') { sfx('siren'); ui?.alarmModal(); } // early-warning alert: decide before the deadline (time does not stop)
    if (ev.type === 'mission' && !catchingUp) { ui?.toast(ev.ok ? `Mission complete: ${ev.m.title} (${ev.r})` : `Mission failed: ${ev.m.title}`, !ev.ok); sfx(ev.ok ? 'build' : 'alert'); }
    if (ev.type === 'covert' && !catchingUp) { ui?.toast(ev.ok ? `Covert mission in ${nm(G, ev.c.j)} succeeded: ${ev.c.result}` : `Covert mission in ${nm(G, ev.c.j)} failed: ${ev.c.log.at(-1)}`, !ev.ok); }
    if (ev.type === 'card' && !catchingUp) sfx('click');
    if (ev.type === 'challenge' && !catchingUp) { sfx(ev.r === 'won' ? 'build' : 'alert'); ui?.modal(`<div class="kick">Challenge ${ev.r === 'won' ? 'won' : 'lost'}</div><h2 class="ttl">${ev.name}</h2><p>${ev.r === 'won' ? 'Well done. The world carries on: keep playing as long as you like.' : 'It slipped away this time. The world carries on, or start the challenge again from New world.'}</p><div class="actions"><button class="btn-blue" data-m="ok">Continue</button></div>`, () => ui.closeModal()); }
    if (ev.type === 'ultimatum' && !catchingUp) { sfx('alert'); ui?.ultimatumModal(ev.u); } // a deadline to answer (security.js)
    if (ev.type === 'security' && !catchingUp) { ui?.toast(ev.msg.replace(/^Security commander: /, 'Security commander: '), ev.ev === 'refused'); sfx('alert'); }
    if (ev.type === 'hits') map?.addHits(ev.hits);
    if (ev.type === 'supply' && ev.o === P && !catchingUp) { ui?.toast(ev.msg, true); sfx('alert'); }
    if (ev.type === 'works') { map?.invalidate(); if (!catchingUp) { if (ev.ev === 'built' && ev.c.o === P) { ui?.toast(`${ev.c.kind === 'rail' ? 'Railway' : ev.c.kind === 'tunnel' ? 'Tunnel' : ev.c.kind === 'bridge' ? 'Bridge' : 'Military road'} completed: ${G.W.provinces[ev.c.from].n} → ${G.W.provinces[ev.c.to].n}`); sfx('victory'); } else if ((ev.ev === 'struck' && ev.by !== P && [G.S.prov.o[ev.a], G.S.prov.o[ev.b]].includes(P)) || (ev.ev === 'sabotage' && ev.victim === P)) { ui?.toast(ev.msg, true); sfx('alert'); } } }
    if (ev.type === 'bridge') { map?.invalidate(); const near = [G.S.prov.o[ev.from], G.S.prov.o[ev.to]].includes(P) || G.S.armies.some(a => a.o === P && (a.loc === ev.from || a.loc === ev.to)); if (!catchingUp && ev.by !== P && ev.ev === 'blown' && near) { ui?.toast(ev.msg, true); sfx('shelling'); } }
    if (ev.type === 'op' && ev.op.o === P && !catchingUp && !ev.quiet && ['strike', 'depots', 'ambush', 'sabotage', 'stranded', 'lost'].includes(ev.ev)) { ui?.toast(ev.msg, true); sfx(ev.ev === 'strike' ? 'shelling' : 'alert'); }
    if (ev.type === 'op' && ev.op.o === P && !catchingUp) { if (ev.ev === 'done') { ui?.toast(`Crossing complete: ${ev.op.moved} vehicles reassembled in ${G.W.provinces[ev.op.to].n}`); } else if (ev.ev === 'stage') ui?.toast(`Crossing operation: ${G.W.provinces[ev.op.to].n} — next stage`); }
    if (!catchingUp) { // sounds
      if (ev.type === 'war' && (ev.a === P || ev.b === P)) sfx('war');
      else if (ev.type === 'nuke-launch' && (ev.a === P || ev.to === P)) sfx('siren');
      else if (ev.type === 'nuke-impact' && ev.hits) sfx('nuke');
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
  ui.residence ??= new Residence(ui);
  ui.residence.leave();
  mountAtlas(map,ui);
  ui.deltas = G.S.flow?.[G.S.player] || null;
  ui.refresh();
  window.__im = { G, map, ui }; // handy for debugging from the console
}

// a session world reopened: show how the last session went, and start counting a new one
function resumeSession() {
  if (G.S.scn?.pace !== 'session') return; const r = G.S.lastRecap; G.S.leftAt = null;
  if (r && r.days >= 1 && !navigator.webdriver) ui.modal(ui.recapHTML(r, 'Last session') + `<div class="actions"><button class="btn-blue" data-m="ok">Carry on</button></div>`, () => ui.closeModal());
  G.S.lastRecap = null; ui.startSession();
}
// after time away: point to threats still waiting for an answer
function threatsWaiting() { const S = G?.S; const n = (S?.alarm ? 1 : 0) + (S?.ult?.length || 0); if (n) setTimeout(() => ui?.toast(`${n} threat${n > 1 ? 's' : ''} waiting for your answer: Military → Security commander`, true, () => ui.openTab('military')), 1500); }
function catchUp(S0) {
  return new Promise(resolve => {
    const S = G.S; lockClock(S); if (S.over) { S.lastReal = Date.now(); return resolve(null); }
    const away = Math.max(0, Date.now() - (S.lastReal || Date.now()));
    let hours = realTarget(S) - S.t;
    if (hours > MAX_CATCHUP_H) { S.rt0 += (hours - MAX_CATCHUP_H) * HOUR; hours = MAX_CATCHUP_H; } // very long absences replay the last 400 days only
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
  pullFeed: () => pullFeed(true),
  save: f => save(f),
  saveInfo: () => `${store.mode === 'cloud' ? (aiIsSite() ? 'Saved to your account' : 'Saved to your Claude account') : 'Saved in this browser only'}${savedAt ? ' · last ' + new Date(savedAt).toLocaleTimeString() : ''}`,
  exportSave: () => packState(G.S),
  async importSave(code) { try { const S = await unpackState(code); if (!S?.nations || !migrateState(S).ok) return false; S.lastReal = Date.now(); await save(); active = claimSlot(); attach(S); await save(); return true; } catch { return false; } },
  newGame() { showStart(); },
  home() { if (G) save(); showHome({ W, G, slots, active, onBack: () => { }, onNew: () => showStart(), onDelete: async id => { await deleteSlot(id); return slots; },
    onContinue: async id => { if (G && id === active) return; const r = await loadSlot(id); if (!r.ok) { showStart(r.reason); return; } if (r.info && r.info.days >= 1) ui.briefing(r.info); else ui.toast(`Welcome back. ${nm(G, G.S.player)} awaits your orders.`); threatsWaiting(); } }); },
  slots: () => ({ list: slots.slice().sort((a, b) => b.t - a.t), active, max: MAX_SLOTS }),
  async saveAs(name) { if (!G) return false; await save(); const id = claimSlot(); active = id; slots.push({ ...slotEntry(id, name || `Slot ${slots.length + 1}`) }); await save(true); return id; },
  async renameSlot(id, name) { const e = slots.find(x => x.id === id); if (!e || !name) return; e.name = String(name).slice(0, 40); await writeIndex(); },
  deleteSlot: id => deleteSlot(id),
  async loadSlot(id) { const r = await loadSlot(id); if (r.ok) { if (r.info && r.info.days >= 1) ui.briefing(r.info); else ui.toast(`Loaded ${slots.find(x => x.id === id)?.name || 'save'}.`); } return r; },
};

async function begin(code, scn, desk) {
  if (G) await save(); // the world you were playing stays in its slot
  if (G || slots.length) active = claimSlot(); else active = 'main';
  if (!slots.length && !G) active = 'main';
  const S = createGame(W, code, undefined, scn); attach(S);
  catchingUp = true; for (let i = 0; i < 24; i++) tick(G); catchingUp = false; // settle the first day so the economy has figures
  S.cards = null; S.board = null; // decisions and missions start with the player
  S.rt0 = null; S.cal0 = null; S.rate = null; lockClock(S); // the world starts now, on today's real date and time
  const first = S.log.find(l => l.kind === 'start'); if (first) first.msg = first.msg.replace(/^Game begins on [^.]*\./, `Game begins on ${fmtDate(S.t)}.`);
  startChallenge(G); ui.startSession(); ambience.sync(); // a challenge's opening moves (challenges.js); session statistics start now
  G.S.lastReal = Date.now(); ui.deltas = G.S.flow?.[G.S.player]; ui.refresh();
  map.focus(G.S.nations[G.S.player].cap, code === 'USA' ? 1.2 : 3);
  save();
  if(desk) ui.residence.show();
  else if (!navigator.webdriver) setTimeout(() => { if(!ui.residence.active) ui.offerTour(); }, 900); // first game: offer the guided tour (not to automated test browsers)
}

// ---- Real-world news wire ----
// A daily job (a scheduled Claude task) writes real headlines, already turned into game effects, to the shared
// database document feed/realworld as { j: JSON.stringify({ updated, items: [...] }) }. Each world applies the
// items it hasn't seen (realnews.js). Without a signed-in database the wire is silent; pasting headlines still works.
let lastFeed = 0;
async function pullFeed(force) {
  if (!G || !store.db || !realState(G).on) return 0; if (!force && Date.now() - lastFeed < 15 * 60000) return 0; lastFeed = Date.now();
  try {
    const d = await withTimeout(store.db.doc('feed/realworld').get(), 8000); if (!d?.exists) return 0;
    const raw = d.data(); const feed = typeof raw.j === 'string' ? JSON.parse(raw.j) : raw; const items = Array.isArray(feed?.items) ? feed.items : [];
    const fresh = items.filter(it => it && typeof it.id === 'string' && Array.isArray(it.events));
    const n = applyFeed(G, fresh); if (n) { ui?.toast(`Real-world news: ${n} new report${n > 1 ? 's' : ''} came in (World news)`); ui?.refresh(); }
    return n;
  } catch (e) { console.warn('real-world feed unavailable', e); return 0; }
}

function showStart(note) {
  startScreen(W, { slots: slots.slice().sort((a, b) => b.t - a.t), active, inGame: !!G && !!active, note, onDelete: async id => { await deleteSlot(id); if (!(G && !active)) showStart('Deleted.'); } }, (code, scn, desk) => begin(code, scn, desk), async id => {
    if (G && id === active) return; const r = await loadSlot(id); if (!r.ok) { showStart(r.reason); return; }
    if (r.info && r.info.days >= 1) ui.briefing(r.info); else ui.toast(`Welcome back. ${nm(G, G.S.player)} awaits your orders.`); threatsWaiting();
  });
}

function frame(now) {
  const dt = Math.min(2000, now - last); last = now;
  if (G) {
    const S = G.S;
    const warp = testWarp(S); if (warp && !S.paused) S.rt0 -= dt * (warp - 1);
    if (!S.paused && !S.over && !catchingUp) {
      const target = realTarget(S); let n = 0;
      while (S.t < target && n < 40) { const day = Math.floor(S.t / 24); tick(G); n++; if (Math.floor(S.t / 24) !== day) ui.deltas = S.flow?.[S.player]; }
      if (n && S.over) ui.gameOver();
    }
    S.lastReal = Date.now();
    map.frac = S.paused || S.over ? 0 : Math.max(0, Math.min(1, hourFrac(S))); // how far into the current hour
    if (ui.front?.on) ui.front.draw(now); else if(!ui.residence.active && !ui.localCity) map.draw(now);
    if (now - lastUi > 500) { lastUi = now; updateAtlas(map); ui.residence.refresh(); ui.refresh(); ui.front?.refresh(); }
    if (Date.now() - lastSave > 90000) save();
    if (Date.now() - lastFeed > 15 * 60000) pullFeed();
    setSite(aiIsSite()); if (G.S.strat || aiAsk()) (G.S.strat ||= { plans: {}, queue: {}, last: {}, log: [], rejected: {}, calls: 0, lastT: -1e9 }).live = isLive(G, aiAsk(), aiStore); tickStrategist(G, aiAsk(), aiStore, r => { if (r.done?.length) { ui.refresh(); ui.renderBadges?.(); map.ownersChanged?.(); } }); // AI leaders' strategic reviews
  }
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', async () => {
  if (!G) return;
  if (document.hidden) { if (G.S.scn?.pace === 'session') { G.S.lastRecap = ui.sessionStats(); G.S.leftAt = Date.now(); } save(); return; }
  if (G.S.scn?.pace === 'session' && G.S.leftAt && Date.now() - G.S.leftAt > 10 * 60000) resumeSession(); // back after a break: last session's recap, and a new session
  const info = await catchUp(); if (info && info.days >= 1) ui.briefing(info); map.invalidate(); threatsWaiting();
});

(async function boot() {
  try {
    const [world] = await Promise.all([fetchWorld(), initStore(), initClaude(), loadArt()]);
    loadMsg('Building the map…'); W = buildWorld(world);
    loadMsg('Looking for your saved world…');
    await readIndex();
    if (!slots.length) { const S = await readSlot('main'); if (S && migrateState(S).ok) { slots = [{ id: 'main', name: 'Slot 1', code: W.codes[S.player], gt: S.t, t: S.lastReal || Date.now(), v: S.v, scn: S.scn, start: S.start, alive: !!S.nations[S.player]?.alive }]; active = 'main'; } }
    $('#loading').classList.add('hidden');
    showStart();
    requestAnimationFrame(frame);
  } catch (e) { console.error(e); loadMsg('Something went wrong loading the world: ' + (e.message || e)); }
})();
