// War among the stars, maps for new worlds, and AI leaders who plan the long road (no DOM; runs in Node).
// ROADMAP_FRONTIER.md F17–F19.
// - F18: every star-colony world and every world in another universe gets a surface map of its own, generated from a
//   seed by world type (ocean world, tidally locked "eyeball", super-Earth, ice world, desert). The definitions live in
//   the save (S.eg.dyn) and are registered again on load. A universe's physics changes the rules on its worlds.
// - F17: fleets sent to other stars with sealed orders; colony defences; battles and landings at a star; breakaway
//   branches that arm and raid; news from far stars that arrives only at light speed.
// - F19: computer countries keep a long-term plan for the Frontier and are held to it; Gemini reviews can write it;
//   allies invite you into joint colonies and losing enemies offer settlements for peace.
import { addLog, addNews } from './state.js';
import { BODIES } from './cosmos.js';
import { battleSide, recordFleetBattle } from './fleetBattle.js';
import { registerBody, surface } from './frontmap.js';
import { nationStrength } from './sim.js';
import { initEnd, STARS, voyageDays, lightDelay, physicsOf, surveyed, colonyProblem, sendColony, gateProblem, buildGate, launchProbe, probeProblem, proposeLaw, lawProblem, joinPact, inPact, pactProblem } from './endgame.js';

const DAY = 24;
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const EG = G => initEnd(G);
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const hashStr = str => [...str].reduce((t, c) => (t * 31 + c.charCodeAt(0)) >>> 0, 7);

// ================= F18 maps for new worlds =================
export const WTYPES = {
  ocean: { name: 'Ocean world', terr: ['sea', 'sea', 'sea', 'plains', 'highlands'], res: ['ice', 'ice', 'rare', null] },
  eyeball: { name: 'Tidally locked world', terr: ['ice', 'plains', 'canyon', 'highlands', 'crater'], res: ['ice', 'metal', 'rare', null] },
  super: { name: 'Super-Earth', terr: ['highlands', 'plains', 'canyon', 'highlands', 'crater'], res: ['metal', 'metal', 'rare', null] },
  ice: { name: 'Ice world', terr: ['ice', 'ice', 'plains', 'canyon'], res: ['ice', 'ice', 'he3', null] },
  desert: { name: 'Desert world', terr: ['plains', 'canyon', 'crater', 'highlands'], res: ['metal', 'rare', 'he3', null] },
};
const SYL = ['ar', 'bel', 'cor', 'dun', 'esk', 'far', 'gal', 'hal', 'ist', 'jor', 'kel', 'lom', 'mar', 'nev', 'ost', 'pel', 'quor', 'ros', 'sul', 'tor', 'ul', 'ven', 'wyn', 'zar'];
const SUF = ['Basin', 'Highlands', 'Plain', 'Rift', 'Shelf', 'Reach', 'Sound', 'Terrace', 'Expanse', 'Ridge', 'Bay', 'Mesa'];
const word = r => { const n = 2 + Math.floor(r() * 2); let s = ''; for (let k = 0; k < n; k++) s += SYL[Math.floor(r() * SYL.length)]; return s[0].toUpperCase() + s.slice(1); };
export const typeFor = (res, seed) => res === 'ice' ? (seed % 2 ? 'ocean' : 'ice') : res === 'metal' ? (seed % 3 ? 'super' : 'desert') : res === 'rare' ? 'eyeball' : 'desert';
function genFeatures(type, seed) {
  const r = rng(seed); const T = WTYPES[type]; const n = 14 + Math.floor(r() * 5); const out = [];
  for (let k = 0; k < n; k++) { const lat = (r() * 2 - 1) * 70, lon = (r() * 2 - 1) * 178; let terr = T.terr[Math.floor(r() * T.terr.length)]; if (type === 'eyeball') terr = lon > 60 || lon < -60 ? 'ice' : Math.abs(lon) < 25 ? 'canyon' : terr; if (Math.abs(lat) > 62 && type !== 'desert') terr = 'ice';
    out.push([`${word(r)} ${SUF[Math.floor(r() * SUF.length)]}`, +lat.toFixed(1), +lon.toFixed(1), T.res[Math.floor(r() * T.res.length)], terr]); }
  return out;
}
// make (or re-register after loading) a world map; d = { name, type, seed, star?, uni?, w }
export function registerWorld(G, key, d) {
  if (!BODIES[key]) BODIES[key] = { name: d.name, need: 'probes', x: 99, dyn: true, star: d.star, uni: d.uni };
  registerBody(key, genFeatures(d.type, d.seed), [34, 18], d.type);
  const K = G.S.cos; if (K && !K.sites.some(s => s.b === key)) surface(key).regions.forEach(g => K.sites.push({ id: K.sites.length, b: key, k: g.k, name: g.name, r: g.res, o: -1, lvl: 0, pop: 0, def: 0, odef: 0, since: 0, bl: {} }));
}
export function syncWorlds(G) { const E = EG(G); E.dyn ||= {}; for (const [key, d] of Object.entries(E.dyn)) if (!BODIES[key] || !surface(key)) registerWorld(G, key, d); }
export function ensureWorldMap(G, key, d) { const E = EG(G); E.dyn ||= {}; if (!E.dyn[key]) E.dyn[key] = d; registerWorld(G, key, E.dyn[key]); return key; }
export const isDyn = b => !!BODIES[b]?.dyn;
export const worldKey = x => `w${x.id}`;
// a first settlement on a new world: region 0 with a pad and a habitat
export function landColony(G, key, o, pop = 1) { const s = G.S.cos.sites.find(y => y.b === key && y.k === 0 && y.o === -1) || G.S.cos.sites.find(y => y.b === key && y.o === -1); if (s) Object.assign(s, { o, lvl: 1, pop, def: 8, since: G.S.t, bl: { pad: 1, hab: 1 }, q: null }); }
// hand a world's settlements over; a breakaway's regions are marked so that only they come back, not every free region
export function transferWorld(G, key, from, to) { for (const s of G.S.cos.sites) { if (s.b !== key) continue; if (from === -1 ? s.br : s.o === from) { s.o = to; s.q = null; if (to === -1) s.br = true; else delete s.br; } } }
// a universe's physics on its worlds
export const physAt = (G, b) => { if (!b || b[0] !== 'u') return null; const u = EG(G).unis.find(x => b.startsWith(`u${x.id}_`)); return u ? physicsOf(u) : null; };
export const physMove = (G, b) => ({ grav: 0.75, fast: 1.25 })[physAt(G, b)?.k] || 1;
export const physBuild = (G, b) => ({ thin: 0.75, grav: 1.15 })[physAt(G, b)?.k] || 1;

// ================= F17 war among the stars =================
export const FOCUS_DEF = 'defend';
export const defOf = x => 5 + x.pop / 40 + (x.f === FOCUS_DEF ? 15 + x.pop / 20 : 0);
const leoFleet = (G, i) => G.S.cos?.fleets.find(f => f.o === i && f.at === 'leo' && !f.dest);
const reachable = (G, i, st) => G.hasT(i, 'nearlight') || EG(G).gates.some(g => g.o === i && g.star === st && g.done <= G.S.t);
export const ORDERS = { attack: 'Attack', blockade: 'Blockade', escort: 'Escort' };
export function starFleetProblem(G, i, st, order, w = 1, l = 0) { if (!STARS[st]) return 'No such star'; if (!ORDERS[order]) return 'No such order'; if (!reachable(G, i, st)) return 'Needs the Near-Light Drive or a jump gate there'; const f = leoFleet(G, i); if (!f) return 'Needs a fleet in Earth orbit'; if ((f.ships.warship || 0) + (f.ships.torch || 0) < w || (f.ships.lander || 0) < l || w + l < 1) return 'Not enough ships in Earth orbit'; return null; }
export function sendStarFleet(G, i, st, order, w = 1, l = 0) {
  const why = starFleetProblem(G, i, st, order, w, l); if (why) return { ok: false, msg: why }; const f = leoFleet(G, i); const ships = { warship: 0, torch: 0, lander: l };
  for (let k = 0; k < w; k++) { if (f.ships.torch > 0) { f.ships.torch--; ships.torch++; } else { f.ships.warship--; ships.warship++; } } f.ships.lander -= l; const d = voyageDays(G, i, st, 'ship');
  EG(G).sf.push({ id: EG(G).next++, o: i, star: st, ships, order, t0: G.S.t, eta: G.S.t + d * DAY }); return { ok: true, msg: `${w + l} ship${w + l > 1 ? 's' : ''} leave for ${STARS[st].name} with sealed orders (${ORDERS[order]}): ${d} days. They cannot be recalled.` };
}
const pow = sh => (sh.warship || 0) * 10 + (sh.torch || 0) * 30;
// news from a far star reaches each country only at light speed (at once through a gate)
function report(G, st, who, text) { const E = EG(G); const t = G.S.t; for (const i of new Set(who)) { if (i < 0) continue; const gate = E.gates.some(g => g.o === i && g.star === st && g.done <= t); E.rep.push({ o: i, star: st, t, seen: t + (gate ? 0 : lightDelay(st) * DAY), text }); } }
export function lastReport(G, i, st) { const E = EG(G); const r = E.rep.filter(x => x.o === i && x.star === st && x.seen <= G.S.t).at(-1) || E.seen?.[i]?.[st]; return r ? { age: Math.round((G.S.t - r.t) / DAY), text: r.text } : null; }
export function dailyStarWar(G) {
  const { S } = G; const E = EG(G); E.sf ||= []; E.rep ||= []; E.seen ||= {};
  // arrivals
  for (const f of E.sf) if (!f.here && f.eta <= S.t) { f.here = true; report(G, f.star, [f.o], `Our fleet arrived at ${STARS[f.star].name} (${ORDERS[f.order]}).`); }
  for (const st of Object.keys(STARS)) {
    const here = E.sf.filter(f => f.here && f.star === st); const branches = E.worlds.filter(x => x.star === st && x.o === -1 && (x.bships || 0) > 0);
    // battles: fleets of countries at war; branch fleets fight their old masters
    const sides = [...here.map(f => ({ o: f.o, f })), ...branches.map(x => ({ o: -2, x }))]; const foe = (a, b) => a.o >= 0 && b.o >= 0 ? G.atWar(a.o, b.o) : a.o === -2 ? b.f && b.o === a.x.was : b.o === -2 ? a.f && a.o === b.x.was : false;
    const own = sides.filter(a => a.o === S.player);
    const observed = sides.filter(a => a.o === S.player || own.some(b => foe(b, a)));
    const involved = own.length > 0 && observed.length > own.length;
    const snapshot = a => battleSide(a.o, a.f ? a.f.ships : { warship: a.x.bships }, !!a.x);
    const before = involved ? observed.map(snapshot) : [];
    let fought = false;
    for (const a of sides) { const enemies = sides.filter(b => b !== a && foe(a, b)); if (!enemies.length) continue; const fp = enemies.reduce((t, b) => t + (b.f ? pow(b.f.ships) : b.x.bships * 10), 0); const mine = a.f ? pow(a.f.ships) : a.x.bships * 10; const p = fp / (fp + mine + 1) * 0.35; fought = true;
      if (a.f) for (const k of ['warship', 'torch', 'lander']) { let lost = 0; for (let n = 0; n < a.f.ships[k]; n++) if (G.rnd() < p * (k === 'torch' ? 0.5 : 1)) lost++; a.f.ships[k] -= lost; } else { let lost = 0; for (let n = 0; n < a.x.bships; n++) if (G.rnd() < p) lost++; a.x.bships -= lost; } }
    if (involved) {
      const immediate = E.gates.some(g => g.o === S.player && g.star === st && g.done <= S.t);
      recordFleetBattle(E, S.player, st, S.t, immediate ? 0 : lightDelay(st) * DAY, before, observed.map(snapshot));
    }
    if (fought) report(G, st, sides.filter(s => s.o >= 0).map(s => s.o), `Battle in the ${STARS[st].name} system.`);
    E.sf = E.sf.filter(f => f.ships.warship + f.ships.torch + f.ships.lander > 0);
    // landings: attack orders put troops down on enemy (or breakaway) colonies once no enemy warships remain
    for (const f of E.sf.filter(f => f.here && f.star === st && f.order === 'attack' && f.ships.lander > 0)) {
      const tgt = E.worlds.find(x => x.star === st && ((x.o >= 0 && x.o !== f.o && G.atWar(f.o, x.o)) || (x.o === -1))); if (!tgt) continue;
      const guarded = E.sf.some(g => g !== f && g.star === st && g.here && (g.o === tgt.o) && pow(g.ships) > 0) || (tgt.o === -1 && (tgt.bships || 0) > 0); if (guarded) continue;
      const atk = f.ships.lander * 10; const was = tgt.o;
      if (atk > defOf(tgt)) { f.ships.lander = 0; const key = worldKey(tgt); transferWorld(G, key, was, f.o); if (was === -1 && !G.S.cos.sites.some(s => s.b === key && s.o === f.o)) landColony(G, key, f.o, 3); Object.assign(tgt, { o: f.o, drift: 0, since: S.t, name: tgt.name.replace(/^Free /, ''), bships: 0 }); report(G, st, [f.o, was], `${nm(G, f.o)} took ${tgt.name} by force.`); addNews(S, { kind: 'war', a: f.o, b: was >= 0 ? was : undefined, head: `${nm(G, f.o)} seizes ${tgt.name} at ${STARS[st].name}`, text: was >= 0 ? `The colony belonged to ${nm(G, was)}.` : 'The breakaway colonists could not hold out.' }); }
      else { f.ships.lander = Math.floor(f.ships.lander / 2); report(G, st, [f.o, was], `A landing on ${tgt.name} was thrown back.`); }
    }
    // blockades: a colony with enemy warships overhead and none of its own produces nothing
    for (const x of E.worlds.filter(x => x.star === st && x.o >= 0)) x.blockaded = here.some(f => f.o !== x.o && G.atWar(f.o, x.o) && pow(f.ships) > 0 && (f.order !== 'escort')) && !here.some(f => f.o === x.o && pow(f.ships) > 0);
  }
  // branches arm and raid their old masters
  for (const x of E.worlds.filter(x => x.o === -1 && x.was != null)) {
    if (x.pop > 40 && (S.t - (x.armed || x.since)) > 45 * DAY && (x.bships || 0) < 6) { x.bships = (x.bships || 0) + 1; x.armed = S.t; }
    if ((x.bships || 0) >= 2 && G.rnd() < 0.01) { const tgt = E.worlds.filter(y => y.o === x.was && Math.hypot(STARS[y.star].x - STARS[x.star].x, STARS[y.star].y - STARS[x.star].y) <= 8).sort((a, b) => b.pop - a.pop)[0];
      if (tgt) { tgt.pop *= 0.9; report(G, tgt.star, [x.was], `${x.name} raided ${tgt.name}: a tenth of its people lost.`); } }
  }
  // reports reaching home
  for (const r of E.rep) if (!r.done && r.seen <= S.t) { r.done = true; (E.seen[r.o] ||= {})[r.star] = { t: r.t, text: r.text }; if (r.o === S.player) addLog(S, 'war', `Report from ${STARS[r.star].name}${r.seen > r.t ? ` (${Math.round((r.seen - r.t) / DAY)} days old)` : ''}: ${r.text}`); }
  E.rep = E.rep.filter(r => !r.done || S.t - r.seen < 5 * DAY);
}

// ================= F19 AI leaders who plan the long road =================
export function planFor(G, i) { const E = EG(G); return E.plans?.[i] || null; }
export function setPlan(G, i, p, by = 'rule') {
  const E = EG(G); E.plans ||= {}; const stars = (Array.isArray(p.stars) ? p.stars : []).filter(s => STARS[s]).slice(0, 3);
  E.plans[i] = { t: G.S.t, by, text: String(p.text || '').slice(0, 200), stars, law: ['ost', 'strict', 'claims'].includes(p.law) ? p.law : null, pact: ['join', 'stay_out', 'leave'].includes(p.pact) ? p.pact : null }; return E.plans[i];
}
function rulePlan(G, i) {
  const { S } = G; const n = S.nations[i]; const sites = (S.cos?.sites || []).filter(s => s.o === i).length; const lt = n.lead?.type; const x = S.fr?.nat[i];
  const stars = Object.keys(STARS).sort((a, b) => STARS[a].ly - STARS[b].ly).slice(0, lt === 'hawk' ? 3 : 2);
  const lead = Object.values(S.fr?.first || {}).includes(i);
  return { text: `${sites > 6 ? 'Hold and grow our worlds' : 'Win a foothold'}${G.hasT(i, 'probes') ? `; reach ${STARS[stars[0]].name}` : ''}${lead ? '; keep the lead in AI' : '; do not fall behind in AI'}.`, stars, law: sites > 6 ? 'claims' : lt === 'dove' ? 'strict' : null, pact: lead && (x?.risk || 0) < 30 ? 'stay_out' : lt === 'hawk' ? 'stay_out' : 'join' };
}
// offers that bring the Frontier into diplomacy (ui.js shows them with the others)
export const OFFER_LABEL = { jointcol: 'Joint colony', sitepeace: 'Peace for a settlement' };
function offerSite(G, from, type, sid, text) { const S = G.S; S.offers ||= []; if (S.offers.some(o => o.from === from && o.type === type)) return; S.offers.push({ id: (S.nextOffer = (S.nextOffer || 0) + 1), from, type, sid, text, t: S.t }); }
export function aiStarWar(G, i) {
  const { S } = G; if (i === S.player) return; const n = S.nations[i]; const E = EG(G); const K = S.cos; if (!K) return;
  const space = K.sites.some(s => s.o === i) || G.hasT(i, 'launch1'); if (!space) return;
  let p = planFor(G, i); if (!p || S.t - p.t > 90 * DAY) p = setPlan(G, i, rulePlan(G, i), p?.by === 'gemini' && S.t - p.t < 120 * DAY ? 'gemini' : 'rule');
  // held to the plan: probes and colonies go to its stars first; votes and the pact follow it
  for (const st of p.stars) { if (!probeProblem(G, i, st) && n.money > 60 && G.rnd() < 0.3) launchProbe(G, i, st); if (surveyed(G, i, st)) { const w = STARS[st].worlds.findIndex((_, k) => !colonyProblem(G, i, st, k)); if (w >= 0 && n.money > 250 && G.rnd() < 0.3) sendColony(G, i, st, w); } if (!gateProblem(G, i, st) && n.money > 400 && G.rnd() < 0.2) buildGate(G, i, st); }
  if (p.law && !lawProblem(G, i, p.law) && G.rnd() < 0.01) proposeLaw(G, i, p.law);
  if (p.pact === 'join' && E.pact.members.length && !inPact(G, i) && !pactProblem(G, i) && G.rnd() < 0.15) joinPact(G, i);
  // war among the stars: with near-light ships and a war, send warships to the enemy's colonies
  const foes = G.enemies?.(i) || []; const tgt = E.worlds.find(x => foes.includes(x.o)); if (tgt && !E.sf.some(f => f.o === i && f.star === tgt.star) && !starFleetProblem(G, i, tgt.star, 'attack', 2, 1) && G.rnd() < 0.3) sendStarFleet(G, i, tgt.star, 'attack', 2, 1);
  // colonies under threat stand on the defensive
  for (const x of E.worlds.filter(x => x.o === i)) if (E.sf.some(f => f.star === x.star && G.atWar(f.o, i)) && x.f !== FOCUS_DEF && !x.next) x.next = { f: FOCUS_DEF, at: S.t + lightDelay(x.star) * DAY };
  // diplomacy: allies invite the player into a joint colony; a losing enemy offers a settlement for peace
  const P = S.player; const mine = K.sites.filter(s => s.o === i && !isDyn(s.b));
  if (G.allied(i, P) && mine.length >= 3 && G.rnd() < 0.02) { const s = mine.find(x => x.co == null); if (s) offerSite(G, i, 'jointcol', s.id, `${nm(G, i)} invites us to share ${s.name} (${BODIES[s.b].name}) as a joint colony.`); }
  if (G.atWar(i, P) && mine.length && nationStrength(G, i) < nationStrength(G, P) * 0.6 && G.rnd() < 0.05) { const s = mine.sort((a, b) => b.lvl - a.lvl)[0]; offerSite(G, i, 'sitepeace', s.id, `${nm(G, i)} offers us ${s.name} (${BODIES[s.b].name}) for peace.`); }
}
// the briefing a Gemini review sees about the race beyond Earth
export function raceFacts(G, i, spyLevel) {
  const { S, W } = G; const E = EG(G); const K = S.cos; if (!K) return undefined;
  const board = S.nations.map((n, j) => [j, K.sites.filter(s => s.o === j).length, E.worlds.filter(x => x.o === j).length]).filter(r => r[1] || r[2]).sort((a, b) => b[1] + b[2] * 5 - a[1] - a[2] * 5).slice(0, 6).map(([j, s, w]) => `${W.codes[j]} ${s} regions${w ? `, ${w} star colonies` : ''}`);
  const open = Object.keys(STARS).filter(st => STARS[st].worlds.some((_, k) => !E.worlds.some(x => x.star === st && x.w === k && x.o !== -1)));
  const mine = E.worlds.filter(x => x.o === i).map(x => `${x.name} (${STARS[x.star].name}): ${Math.round(x.pop)}k, drift ${Math.round(x.drift)}%`);
  const known = Object.entries(E.plans || {}).filter(([j]) => +j !== i && (spyLevel ? spyLevel(G, i, +j) >= 20 : false)).slice(0, 3).map(([j, p]) => `${W.codes[j]}: ${p.text}`);
  return { leaders: board, open_stars: open, our_star_colonies: mine.length ? mine : undefined, rivals_plans: known.length ? known : undefined, our_plan: planFor(G, i)?.text };
}
