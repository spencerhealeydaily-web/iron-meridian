// War and work on the Frontier's surfaces (no DOM; runs in Node). ROADMAP_FRONTIER.md F8, DESIGN.md "The Frontier".
// The Frontier is a second game beside Earth, like a builder base: its own regions (frontmap.js), resources, buildings
// and forces. It shares the clock, the research, the treasury link and the diplomacy with Earth, and it can be ignored.
//
// What warfare looks like there follows today's evidence (ROADMAP_FRONTIER.md, "Research"):
// - cheap machines do most of the fighting and dying: robot rovers and drone swarms give mass and make open ground a
//   kill zone; railgun batteries strike the next region; an AI command node orchestrates autonomous units at a speed
//   no human staff can, more so with general and superintelligence;
// - but people still take and hold ground: only crewed troops (or, after superintelligence, autonomous assault frames)
//   can capture a region; drones and rovers alone cannot;
// - humans keep judgement over force: rules of engagement put them in the loop (slower, fewer mistakes), on the loop
//   (the default) or out of it (faster and deadlier, with mistakes the world notices and AI risk rising);
// - logistics decide: crews need habitats and water ice for life support; materials come from mines; a landing pad
//   brings supply runs from Earth; a comms relay keeps the machines connected.
import { addLog, addNews } from './state.js';
import { PACE } from './data.js';
import { surface, TERRAIN } from './frontmap.js';
import { presence } from './starcmd.js';
import { dispute, elevator, breach, regime } from './endgame.js';
import { physMove, physBuild } from './starwar.js';

const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const DAY = 24;
const C = G => G.S.cos;
export const FUNITS = {
  crew: { name: 'Crewed troops', short: 'CRW', atk: 6, def: 9, hp: 100, speed: 1.5, mat: 30, money: 1, crew: 1, hold: true, auto: false, need: 'orbit1', desc: 'Soldiers in pressure suits. Slow, costly and the only ones who can take and hold ground until superintelligence.' },
  rover: { name: 'Robot rovers', short: 'ROV', atk: 5, def: 5, hp: 60, speed: 3, mat: 15, money: 0, crew: 0, hold: false, auto: true, need: 'ai1', desc: 'Armed ground robots: cheap mass, supply runs and firepower. They cannot hold ground.' },
  swarm: { name: 'Drone swarm', short: 'SWM', atk: 11, def: 2, hp: 30, speed: 4, mat: 10, money: 0, crew: 0, hold: false, auto: true, need: 'agents', desc: 'Hundreds of small drones: they turn open ground into a kill zone. Point-defense lasers cut them down.' },
  rail: { name: 'Railgun battery', short: 'RGN', atk: 13, def: 3, hp: 50, speed: 0.8, mat: 40, money: 1, crew: 0, hold: false, auto: true, need: 'sfleet1', range: true, desc: 'Strikes enemies in neighbouring regions too.' },
  pdl: { name: 'Point-defense laser', short: 'PDL', atk: 2, def: 6, hp: 70, speed: 1, mat: 35, money: 1, crew: 0, hold: false, auto: true, need: 'olaser', desc: 'Burns drones out of the sky: enemy swarms in its region lose 60% of their punch.' },
  node: { name: 'AI command node', short: 'AIC', atk: 0, def: 4, hp: 60, speed: 1.5, mat: 50, money: 3, crew: 0, hold: false, auto: true, need: 'agi', desc: 'Orchestrates every autonomous unit with it: +25% (+50% with superintelligence).' },
  frame: { name: 'Autonomous assault frame', short: 'AAF', atk: 15, def: 13, hp: 150, speed: 2, mat: 80, money: 4, crew: 0, hold: true, auto: true, need: 'asi', desc: 'Superintelligence-run war machines that can hold ground without people.' },
};
export const FBLD = {
  hab: { name: 'Habitat', mat: 30, days: 4, desc: 'Room and life support for 6 crew' },
  mine: { name: 'Mine', mat: 25, days: 3, desc: '+3 materials a day (×2 on metals and rare elements)' },
  ice: { name: 'Ice mine', mat: 25, days: 3, desc: '+3 water ice a day (×2 on water ice): life support and fuel' },
  he3: { name: 'Helium-3 extractor', mat: 40, days: 5, desc: 'Fusion fuel sold to Earth: +$0.1B a day (helium-3 regions only)' },
  fab: { name: 'Fabricator', mat: 40, days: 5, desc: 'Builds units here' },
  pad: { name: 'Landing pad', mat: 30, days: 3, desc: 'Supply runs from Earth land here' },
  relay: { name: 'Comms relay', mat: 30, days: 3, desc: 'Autonomous units within 2 regions fight 20% better' },
  med: { name: 'Medical center', mat: 35, days: 4, desc: 'Heals crews here (+10 health a day); settlers grow faster' },
  def: { name: 'Defense battery', mat: 45, days: 5, desc: 'The region defends 50% better and shoots down drones' },
};
export const ROE = { in: { name: 'Human in the loop', desc: 'Every strike approved by a person: autonomous units −15%, no mistakes.' }, on: { name: 'Human on the loop', desc: 'Machines act, people supervise and can stop them.' }, out: { name: 'Full autonomy', desc: 'Autonomous units +20%; mistakes happen, the world notices and AI risk rises.' } };
export const OUTPOST_MAT = 40;

export function initFront(G) {
  const K = C(G); if (!K) return; K.troops ||= []; K.fres ||= {}; K.roe ||= {}; K.fnext ||= 1;
  for (const s of K.sites) s.bl ||= {};
}
export const fres = (G, i) => (C(G).fres[i] ||= { mat: 0, ice: 0 });
export const roeOf = (G, i) => C(G).roe[i] || 'on';
const site = (G, b, k) => C(G).sites.find(s => s.b === b && s.k === k);
export const regionSite = site;
export const troopsAt = (G, b, k) => C(G).troops.filter(t => t.b === b && t.loc === k);
const crewCap = (G, i) => C(G).sites.reduce((t, s) => t + (s.o === i ? (s.bl.hab || 0) * 6 + s.lvl * 2 : 0), 0);
export const crewUsed = (G, i) => C(G).troops.reduce((t, x) => t + (x.o === i ? x.u.filter(u => FUNITS[u.t].crew).length : 0), 0);
export const crewRoom = (G, i) => crewCap(G, i) - crewUsed(G, i);

// ---- buildings and outposts ----
export function buildProblem(G, i, sid, k) { const s = C(G).sites[sid]; const B = FBLD[k]; if (!s || s.o !== i) return 'Not ours'; if (!B) return 'No such building'; if (k === 'he3' && s.r !== 'he3') return 'Only on helium-3 ground'; if ((s.bl[k] || 0) >= 3) return 'Fully built'; if (s.q) return 'Already building'; const cost = Math.round(B.mat * physBuild(G, s.b)); if (fres(G, i).mat < cost) return `Needs ${cost} materials`; return null; }
export function buildHere(G, i, sid, k) { const why = buildProblem(G, i, sid, k); if (why) return { ok: false, msg: why }; const s = C(G).sites[sid]; fres(G, i).mat -= Math.round(FBLD[k].mat * physBuild(G, s.b)); s.q = { k, done: G.S.t + Math.round(FBLD[k].days * DAY * (1 - presence(G, i, s.b) * 2)) }; return { ok: true, msg: `${FBLD[k].name} under construction at ${s.name}: ${FBLD[k].days} days.` }; }
// expand over land from a neighbouring region of ours where our crew or frames stand
export function outpostProblem(G, i, sid) { const s = C(G).sites[sid]; if (!s) return 'No such region'; if (s.o !== -1) return 'Already claimed'; const M = surface(s.b); const reg = M.regions[s.k]; if (!troopsAt(G, s.b, s.k).some(t => t.o === i && t.u.some(u => FUNITS[u.t].hold))) return 'Move crewed troops (or assault frames) in first'; if (fres(G, i).mat < OUTPOST_MAT) return `Needs ${OUTPOST_MAT} materials`; return null; }
export function foundOutpost(G, i, sid) { const why = outpostProblem(G, i, sid); if (why) return { ok: false, msg: why }; const s = C(G).sites[sid]; fres(G, i).mat -= OUTPOST_MAT; Object.assign(s, { o: i, lvl: 1, pop: 1, def: 5, since: G.S.t, bl: s.bl || {} }); dispute(G, i, s); return { ok: true, msg: `Outpost founded at ${s.name}.` }; }
// a supply run from Earth: money becomes materials and ice at a landing pad
export function supplyProblem(G, i, amt) { if (!C(G).sites.some(s => s.o === i && s.bl.pad)) return 'Build a landing pad first'; if (!(amt > 0)) return 'Choose an amount'; if (G.S.nations[i].money < amt) return `Needs $${amt}B`; return null; }
export function supplyRun(G, i, amt) { const why = supplyProblem(G, i, amt); if (why) return { ok: false, msg: why }; G.S.nations[i].money -= amt; const r = fres(G, i); const m = elevator(G, i) ? 2 : 1; r.mat += amt * 12 * m; r.ice += amt * 6 * m; return { ok: true, msg: `Supply run: ${amt * 12 * m} materials and ${amt * 6 * m} ice on the way down${m > 1 ? ' (by space elevator)' : ''}.` }; }

// ---- raising forces ----
export function unitProblem(G, i, sid, t, n = 1) { const s = C(G).sites[sid]; const U = FUNITS[t]; if (!s || s.o !== i) return 'Not ours'; if (!U) return 'No such unit'; if (!G.hasT(i, U.need)) return `Needs research`; if (!(s.bl.fab > 0)) return 'Needs a fabricator here'; if (fres(G, i).mat < U.mat * n) return `Needs ${U.mat * n} materials`; if (G.S.nations[i].money < U.money * n) return `Needs $${U.money * n}B`; if (U.crew && crewRoom(G, i) < n) return 'No room for more crew: build habitats'; return null; }
export function raise(G, i, sid, t, n = 1) {
  const why = unitProblem(G, i, sid, t, n); if (why) return { ok: false, msg: why }; const s = C(G).sites[sid]; const U = FUNITS[t]; fres(G, i).mat -= U.mat * n; G.S.nations[i].money -= U.money * n;
  let a = C(G).troops.find(x => x.o === i && x.b === s.b && x.loc === s.k && !x.path.length); if (!a) C(G).troops.push(a = { id: C(G).fnext++, o: i, b: s.b, loc: s.k, path: [], prog: 0, u: [] });
  if (U.atk > 0) breach(G, i, `It raised ${U.name.toLowerCase()} on ${s.name}.`);
  for (let k = 0; k < n; k++) a.u.push({ t, hp: U.hp }); return { ok: true, msg: `${n} × ${U.name} ready at ${s.name}.` };
}
// ---- moving ----
export const tspeed = a => Math.min(...a.u.map(u => FUNITS[u.t].speed)) * PACE; // troops move PACE times faster than real life
function route(G, a, to) { const M = surface(a.b); const prev = new Map([[a.loc, -1]]); const q = [a.loc]; while (q.length) { const x = q.shift(); if (x === to) break; for (const y of M.regions[x].adj) if (!prev.has(y) && passable(G, a.o, a.b, y)) { prev.set(y, x); q.push(y); } } if (!prev.has(to)) return null; const p = []; for (let x = to; x !== a.loc; x = prev.get(x)) p.unshift(x); return p; }
function passable(G, i, b, k) { const s = site(G, b, k); const o = s?.o ?? -1; return o < 0 || o === i || G.atWar(i, o) || G.allied(i, o); }
export function moveProblem(G, i, id, to) { const a = C(G).troops.find(x => x.id === id && x.o === i); if (!a) return 'No such force'; if (to === a.loc) return 'Already there'; const s = site(G, a.b, to); if (s && s.o >= 0 && s.o !== i && !G.atWar(i, s.o) && !G.allied(i, s.o)) return 'not-at-war'; if (!route(G, a, to)) return 'No route'; return null; }
export function moveTroops(G, i, id, to) { const why = moveProblem(G, i, id, to); if (why) return { ok: false, msg: why === 'not-at-war' ? 'You are not at war with them' : why }; const a = C(G).troops.find(x => x.id === id); a.path = route(G, a, to); a.prog = 0; return { ok: true, msg: `Moving to ${site(G, a.b, to)?.name || 'there'}.` }; }
export function splitTroops(G, i, id, types) { const a = C(G).troops.find(x => x.id === id && x.o === i); if (!a) return { ok: false, msg: 'No such force' }; const take = a.u.filter(u => types.includes(u.t)); if (!take.length || take.length === a.u.length) return { ok: false, msg: 'Nothing to split off' }; a.u = a.u.filter(u => !types.includes(u.t)); const b = { id: C(G).fnext++, o: i, b: a.b, loc: a.loc, path: [], prog: 0, u: take }; C(G).troops.push(b); return { ok: true, id: b.id }; }
export function setROE(G, i, v) { if (!ROE[v]) return { ok: false, msg: 'No such rule' }; C(G).roe[i] = v; return { ok: true }; }

// ---- combat strength ----
function autoMult(G, i, b, k) {
  const roe = roeOf(G, i); let m = roe === 'in' ? 0.85 : roe === 'out' ? 1.2 : 1;
  const M = surface(b); const near = new Set([k, ...M.regions[k].adj, ...M.regions[k].adj.flatMap(x => M.regions[x].adj)]); if (C(G).sites.some(s => s.o === i && s.b === b && s.bl.relay && near.has(s.k))) m *= 1.2;
  if (C(G).troops.some(t => t.o === i && t.b === b && t.loc === k && t.u.some(u => u.t === 'node'))) m *= G.hasT(i, 'asi') ? 1.5 : 1.25;
  return m;
}
function firepower(G, i, b, k, foeHasPdl) { return firepower0(G, i, b, k, foeHasPdl) * (1 + presence(G, i, b)); }
function firepower0(G, i, b, k, foeHasPdl) { let f = 0; for (const t of C(G).troops) if (t.o === i && t.b === b && (t.loc === k || (t.u.some(u => u.t === 'rail') && surface(b).regions[t.loc].adj.includes(k)))) for (const u of t.u) { const U = FUNITS[u.t]; if (t.loc !== k && !U.range) continue; let a = U.atk * (u.hp / U.hp); if (U.auto) a *= autoMult(G, i, b, t.loc); if (u.t === 'swarm' && foeHasPdl) a *= 0.4; f += a; } return f; }
// ---- hourly: moving, fighting, taking ground, building ----
export function hourlyFront(G) {
  const { S } = G; const K = C(G); if (!K?.troops) return;
  for (const a of K.troops) if (a.path.length) { const M = surface(a.b); a.prog += tspeed(a) * TERRAIN[M.regions[a.path[0]].t].move * physMove(G, a.b) / DAY; if (a.prog >= 1) { a.prog = 0; a.loc = a.path.shift(); } }
  // merge idle forces of one owner in one region
  const idle = new Map(); for (const a of [...K.troops]) { if (a.path.length) continue; const key = a.o + ':' + a.b + ':' + a.loc; const x = idle.get(key); if (x && x !== a) { x.u.push(...a.u); K.troops.splice(K.troops.indexOf(a), 1); } else idle.set(key, a); }
  if (S.t % 6) return; // battles and captures every 6 hours
  const spots = new Set(K.troops.map(t => t.b + ':' + t.loc));
  for (const key of spots) {
    const [b, ks] = key.split(':'); const k = +ks; const here = K.troops.filter(t => t.b === b && t.loc === k); const owners = [...new Set(here.map(t => t.o))]; const s = site(G, b, k); const M = surface(b);
    const sides = owners.filter(o => owners.some(p => p !== o && G.atWar(o, p)) || (s && s.o >= 0 && s.o !== o && G.atWar(o, s.o)));
    for (const o of sides) {
      const foes = owners.filter(p => p !== o && G.atWar(o, p)); if (s && s.o >= 0 && s.o !== o && G.atWar(o, s.o) && !foes.includes(s.o)) foes.push(s.o); const defendSite = s && s.o === o; const pdl = (p) => here.some(t => t.o === p && t.u.some(u => u.t === 'pdl')) || (s && s.o === p && s.bl.def);
      // our fire lands on enemy units here, and on the site's garrison if it is theirs
      const fp = firepower(G, o, b, k, foes.some(pdl) || (s && foes.includes(s.o) && pdl(s.o))); if (fp <= 0) continue;
      const targets = here.filter(t => foes.includes(t.o)).flatMap(t => t.u); const tdef = TERRAIN[M.regions[k].t].def * (s && foes.includes(s.o) ? 1 + (s.bl.def || 0) * 0.5 : 1);
      let dmg = fp * 2.2 / tdef * PACE; if (roeOf(G, o) === 'out' && G.rnd() < 0.04) mistake(G, o, b, k);
      if (targets.length) { for (const u of targets.sort(() => G.rnd() - 0.5)) { const hit = Math.min(u.hp, dmg / Math.max(1, targets.length) * 1.5 / (FUNITS[u.t].def / 6)); u.hp -= hit; dmg -= hit * 0.5; if (dmg <= 0) break; } }
      else if (s && foes.includes(s.o)) s.def = Math.max(0, s.def - dmg * 0.05);
      void defendSite;
    }
    for (const t of here) t.u = t.u.filter(u => u.hp > 0);
    // taking ground: holders alone in an enemy (or empty) region after the garrison is broken
    const alive = here.filter(t => t.u.length); const holders = [...new Set(alive.filter(t => t.u.some(u => FUNITS[u.t].hold)).map(t => t.o))];
    if (s && holders.length === 1 && !alive.some(t => t.o !== holders[0] && G.atWar(holders[0], t.o))) {
      const o = holders[0]; if (s.o >= 0 && s.o !== o && G.atWar(o, s.o) && s.def <= 1) { const was = s.o; Object.assign(s, { o, def: 3, pop: Math.max(1, Math.round(s.pop * 0.7)) }); s.q = null;
        addNews(S, { kind: 'war', a: o, b: was, head: `${nm(G, o)} takes ${s.name} (${({ luna: 'the Moon', mars: 'Mars', belt: 'the asteroid belt', europa: 'Europa', titan: 'Titan' })[b]})`, text: 'Its troops hold the settlement after the garrison fell.' }); if (was === S.player) addLog(S, 'war', `We lost ${s.name} on the Frontier to ${nm(G, o)}.`); if (o === S.player) addLog(S, 'war', `Our troops hold ${s.name} on the Frontier.`); }
    }
  }
  K.troops = K.troops.filter(t => t.u.length);
}
function mistake(G, i, b, k) {
  const { S } = G; const s = site(G, b, k); for (let j = 0; j < G.W.N; j++) if (j !== i && S.nations[j].gov?.regime === 'democracy') G.addOp(j, i, -2);
  const x = S.fr?.nat?.[i]; if (x) x.risk = Math.min(100, x.risk + 2);
  addNews(S, { kind: 'war', a: i, head: `${nm(G, i)}'s autonomous weapons strike the wrong target${s ? ` near ${s.name}` : ''}`, text: 'No human approved the strike. Calls grow for a treaty on autonomous weapons.' });
  if (i === S.player) addLog(S, 'war', 'Our fully autonomous units struck the wrong target on the Frontier. Democracies are angry; AI risk rises.');
}
// ---- daily: production, construction, life support ----
export function dailyFront(G) {
  const { S } = G; const K = C(G); if (!K?.troops) return;
  for (const s of K.sites) {
    if (s.o < 0) continue; const r = fres(G, s.o); const bl = s.bl || (s.bl = {});
    if (s.q && s.q.done <= S.t) { bl[s.q.k] = (bl[s.q.k] || 0) + 1; if (s.o === S.player) addLog(S, 'diplo', `${FBLD[s.q.k].name} complete at ${s.name}.`); s.q = null; }
    r.mat += (bl.mine || 0) * 3 * (s.r === 'metal' || s.r === 'rare' ? 2 : 1) + s.lvl * 0.5; r.ice += (bl.ice || 0) * 3 * (s.r === 'ice' ? 2 : 1) + (s.r === 'ice' ? 1 : 0);
    if (bl.he3) S.nations[s.o].money += bl.he3 * 0.1;
    if (bl.def) s.def = Math.min(s.lvl * 15 + 5 + bl.def * 10, s.def + 0.5);
    // the colony grows with what is built there: houses and hospitals bring settlers; enough buildings make a colony, then a city
    s.pop = Math.min([0, 8, 60, 500][s.lvl] || 8, s.pop + ((bl.hab || 0) + (bl.med || 0) * 1.5) * 0.06); const nb = Object.values(bl).reduce((t, v) => t + v, 0);
    if ((s.lvl === 1 && nb >= 4) || (s.lvl === 2 && nb >= 9 && (bl.med || 0) >= 1)) { s.lvl++; s.def += 10; if (s.o === S.player) addLog(S, 'diplo', `${s.name} has grown into a ${s.lvl === 2 ? 'colony' : 'city'}.`); }
    if (bl.med) for (const t of K.troops) if (t.o === s.o && t.b === s.b && t.loc === s.k) for (const u of t.u) u.hp = Math.min(FUNITS[u.t].hp, u.hp + 10 * bl.med);
  }
  // life support: every crew member drinks water ice; without it, crews sicken
  for (const i of new Set(K.troops.map(t => t.o))) { const r = fres(G, i); const need = crewUsed(G, i) * 0.5; if (r.ice >= need) r.ice -= need; else { r.ice = 0; for (const t of K.troops) if (t.o === i) for (const u of t.u) if (FUNITS[u.t].crew) u.hp -= 8; if (i === S.player) addLog(S, 'war', 'Our Frontier crews are out of water ice: they are sickening. Build ice mines or send a supply run.'); } }
  K.troops = K.troops.map(t => ({ ...t, u: t.u.filter(u => u.hp > 0) })).filter(t => t.u.length);
}
// ---- computer players on the Frontier ----
export function aiFront(G, i) {
  const { S } = G; const K = C(G); if (i === S.player || !K?.troops) return; const mine = K.sites.filter(s => s.o === i); if (!mine.length) return; const r = fres(G, i); const n = S.nations[i];
  if (r.mat < 60 && n.money > 30 && mine.some(s => s.bl?.pad)) supplyRun(G, i, Math.min(5, Math.floor(n.money * 0.03)));
  // build: a pad, then mines and ice, a habitat, a fabricator, defenses where threatened
  const want = ['pad', 'ice', 'mine', 'hab', 'med', 'fab', 'he3', 'relay', 'def'];
  for (const s of mine) { if (s.q) continue; for (const k of want) { if (k === 'pad' && mine.some(x => x.bl.pad)) continue; if (k === 'fab' && mine.filter(x => x.bl.fab).length >= Math.ceil(mine.length / 3)) continue; if (k === 'def' && !(G.enemies?.(i) || []).length) continue; if ((s.bl[k] || 0) >= 1 || buildProblem(G, i, s.id, k)) continue; buildHere(G, i, s.id, k); break; } }
  // forces: a garrison of crew, and machines for mass
  const fab = mine.find(s => s.bl.fab); if (fab) { if (crewRoom(G, i) > 0 && !unitProblem(G, i, fab.id, 'crew')) raise(G, i, fab.id, 'crew'); const mech = ['frame', 'swarm', 'rover', 'rail'].find(t => !unitProblem(G, i, fab.id, t)); if (mech && r.mat > 120) raise(G, i, fab.id, mech); }
  // expand into free neighbouring regions; attack enemies on the same body
  const foes = G.enemies?.(i) || [];
  for (const a of K.troops.filter(t => t.o === i && !t.path.length)) {
    const M = surface(a.b); const here = site(G, a.b, a.loc);
    const free = M.regions[a.loc].adj.map(k => site(G, a.b, k)).find(x => x && x.o === -1);
    if (free && a.u.some(u => FUNITS[u.t].hold)) { if (outpostProblem(G, i, free.id) === 'Move crewed troops (or assault frames) in first') moveTroops(G, i, a.id, free.k); else if (!outpostProblem(G, i, free.id)) foundOutpost(G, i, free.id); continue; }
    if (here?.o === -1 && !outpostProblem(G, i, here.id)) { foundOutpost(G, i, here.id); continue; }
    if (foes.length && a.u.length >= 4) { const tgt = K.sites.filter(x => x.b === a.b && foes.includes(x.o)).sort((x, y) => Math.hypot(M.regions[x.k].cx - M.regions[a.loc].cx, M.regions[x.k].cy - M.regions[a.loc].cy) - Math.hypot(M.regions[y.k].cx - M.regions[a.loc].cx, M.regions[y.k].cy - M.regions[a.loc].cy))[0]; if (tgt) moveTroops(G, i, a.id, tgt.k); }
  }
  if (n.lead?.type === 'hawk' && G.hasT(i, 'agi') && roeOf(G, i) === 'on' && G.rnd() < 0.02) setROE(G, i, 'out');
}
export function frontSummary(G, i) { const K = C(G); if (!K?.troops) return null; const r = fres(G, i); return { regions: K.sites.filter(s => s.o === i).length, units: K.troops.filter(t => t.o === i).reduce((t, a) => t + a.u.length, 0), mat: Math.round(r.mat), ice: Math.round(r.ice), crew: crewUsed(G, i), crewCap: crewCap(G, i) }; }
