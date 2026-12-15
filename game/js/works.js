import { operates } from './territory.js';
// Persistent military infrastructure (no DOM; runs in Node). DESIGN.md "Terrain and environment".
// Roads, tunnels, bridges and railways are built on borders from a province you hold, as in Call of War:
// construction crews need no units; Engineers holding position there speed the work up (up to 2.5x). What they build stays on the map
// for whoever holds the ground, speeds later moves (and, for rail, trade), and can be bombed by
// aircraft or cut by special forces.
import { UNITS } from './data.js';
import { addLog } from './state.js';
import { bkey, isRiver, clearBlown } from './bridges.js';

// kinds of works. days: base build time; mountain severity 3 takes 1.5x. cost per project.
export const WORKS = {
  road:   { name: 'Military road', days: 6, cost: { steel: 40, oil: 10, money: 2 }, tech: null, desc: 'Graded road with switchbacks: vehicles can cross a roadless mountain border for good; elsewhere +15% speed' },
  tunnel: { name: 'Tunnel', days: 20, cost: { steel: 120, oil: 20, money: 8 }, tech: 'tunnel1', desc: 'Through the range, not over it: fast for everyone, no exposure, open in any weather' },
  bridge: { name: 'Bridge', days: 2, cost: { steel: 15, oil: 2, money: 0.5 }, tech: null, desc: 'Rebuild blown bridges, or bridge a river that never had one' },
  rail:   { name: 'Railway', days: 8, cost: { steel: 60, oil: 4, money: 3 }, tech: null, desc: 'Vehicles move 25% faster along it; links between your own provinces add trade income' },
};
export const WORK_ORDER = ['road', 'tunnel', 'bridge', 'rail'];
const W_ = G => (G.S.works ||= {});
const C_ = G => (G.S.builds ||= []);
const pn = (G, p) => G.W.provinces[p].n;
const nm = (G, i) => G.W.countries[G.W.codes[i]].name;
const edge = (G, a, b) => G.W.edges[a].find(e => e.to === b && !e.sea);
const has = (n, id) => !!n && n.techs.includes(id);

// runtime copy of the works onto both directed edges (moveMul reads e.wk); also called after load
export function syncWorks(G) {
  const Wk = W_(G); const t = G.S.t;
  G.W.edges.forEach((es, from) => { for (const e of es) if (!e.sea) { const w = Wk[bkey(from, e.to)]; e.wk = w ? { ...w, cut: (w.cutUntil || 0) > t } : null; } });
}
function setWork(G, a, b, kind, val) {
  const k = bkey(a, b); const w = (W_(G)[k] ||= {}); if (val == null) delete w[kind]; else w[kind] = val;
  if (!Object.keys(w).filter(x => x !== 'cutUntil' && x !== 'cutKind').length) delete W_(G)[k];
  syncEdge(G, a, b);
}
function syncEdge(G, a, b) { const w = W_(G)[bkey(a, b)]; for (const [x, y] of [[a, b], [b, a]]) { const e = edge(G, x, y); if (e) e.wk = w ? { ...w, cut: (w.cutUntil || 0) > G.S.t } : null; } }

// what this border lacks that a work would fix; null if the work makes no sense here
function useful(G, e, kind) {
  const m = e.mv; if (!m) return null; const w = e.wk || {};
  if (kind === 'road') return w.road || w.tunnel ? null : m.mountain && !m.road ? 'opens the border to vehicles' : m.mountain ? null : '+15% speed';
  if (kind === 'tunnel') return !m.mountain || w.tunnel ? null : 'fast, sheltered, all-weather';
  if (kind === 'bridge') return !isRiver(e) ? null : e.blown ? 'rebuilds the blown bridges' : m.br === 'none' && !w.bridge ? 'first bridge here' : null;
  if (kind === 'rail') return w.rail ? null : (m.mountain && !m.road && !w.road && !w.tunnel) ? null : 'faster vehicles, trade';
  return null;
}
export function buildTime(G, n, e, kind) {
  let d = WORKS[kind].days; if (e.terr?.sev >= 3 && (kind === 'road' || kind === 'tunnel' || kind === 'rail')) d *= 1.5;
  if (kind === 'bridge' && !e.mv.big) d *= 0.5; if (kind === 'bridge' && has(n, 'bridge1')) d *= 0.6;
  if ((kind === 'road' || kind === 'tunnel') && has(n, 'tunnel1')) d *= 0.7;
  return Math.round(d * 24); // hours
}
// Can `nation` build `kind` on the border from→to? null if yes, else the reason.
export function workProblem(G, nation, from, to, kind) {
  const { S } = G; const e = edge(G, from, to); const n = S.nations[nation]; const K = WORKS[kind];
  if (!e) return 'Not a land border';
  const why = useful(G, e, kind); if (!why) return kind === 'bridge' ? 'No bridge needed here' : kind === 'tunnel' ? 'Tunnels are for mountain borders' : kind === 'rail' && e.mv.mountain ? 'Needs a road or tunnel over the mountains first' : 'Already built';
  if (C_(G).some(c => !c.done && bkey(c.from, c.to) === bkey(from, to) && c.kind === kind)) return 'Already under construction';
  if (S.prov.o[from] !== nation) return 'You must hold this province';
  const far = S.prov.o[to]; const allied = S.treaties?.some(t => t.type === 'alliance' && ((t.a === nation && t.b === far) || (t.b === nation && t.a === far)));
  if (far !== nation && !allied) return `The far side is held by ${nm(G, far)}: take it, or build from an ally`;
  if (K.tech && !has(n, K.tech)) return `Needs ${K.tech === 'tunnel1' ? 'Rapid Tunneling' : K.tech} research`;
  if (kind === 'road' && e.mv.mountain && !e.mv.road && !has(n, 'mtn1')) return 'Needs Mountain Engineering research';
  for (const [r, v] of Object.entries(K.cost)) if ((n[r] || 0) < v) return `Not enough ${r}`;
  return null;
}
export function startWork(G, nation, from, to, kind) {
  const why = workProblem(G, nation, from, to, kind); if (why) return { ok: false, msg: why };
  const { S } = G; const n = S.nations[nation]; const e = edge(G, from, to);
  for (const [r, v] of Object.entries(WORKS[kind].cost)) n[r] -= v;
  const h = buildTime(G, n, e, kind);
  const c = { id: (S.nextBuild = (S.nextBuild || 0) + 1), o: nation, from, to, kind, left: h, total: h, t0: S.t, done: false, wait: null };
  C_(G).push(c);
  addLog(S, 'build', `${nm(G, nation)} began a ${WORKS[kind].name.toLowerCase()} between ${pn(G, from)} and ${pn(G, to)} (about ${Math.round(h / 24)} days).`, { p: from, a: nation });
  return { ok: true, c, msg: `${WORKS[kind].name} under way: about ${Math.round(h / 24)} days` };
}
export function cancelWork(G, c) { if (c.done) return; c.done = true; c.res = 'cancelled'; }

// hourly: crews work while engineers hold the near end and the near end is still yours
export function tickWorks(G) {
  const { S } = G; const list = S.builds; if (list?.length) {
    for (const c of list) {
      if (c.done) continue;
      if (S.prov.o[c.from] !== c.o) { c.done = true; c.res = 'lost'; addLog(S, 'build', `Construction between ${pn(G, c.from)} and ${pn(G, c.to)} was overrun.`, { p: c.from, a: c.o }); continue; }
      if (G.btl?.has(c.from)) { c.wait = 'Fighting in the province: work stops'; continue; }
      const eng = S.armies.filter(a => a.o === c.o && a.loc === c.from && !a.path.length).reduce((t, a) => t + a.u.filter(u => u.t === 'engineer').length, 0); c.wait = null;
      c.left -= Math.min(2.5, 1 + 0.5 * eng); // civilian crews; Engineers on site speed it up, up to 2.5x
      if (c.left > 0) continue;
      c.done = true; c.res = 'built';
      if (c.kind === 'bridge') { clearBlown(G, c.from, c.to); const e = edge(G, c.from, c.to); if (e?.mv.br === 'none') setWork(G, c.from, c.to, 'bridge', { o: c.o, t: S.t }); }
      else setWork(G, c.from, c.to, c.kind, { o: c.o, t: S.t });
      addLog(S, 'build', `${WORKS[c.kind].name} completed between ${pn(G, c.from)} and ${pn(G, c.to)}.`, { p: c.from, a: c.o });
      emitW(G, { ev: 'built', c });
    }
    if (list.length > 30) S.builds = list.filter(c => !c.done || S.t - c.t0 < 24 * 30);
  }
  // cut works come back on their own once the damage is repaired
  if (S.t % 24 === 0) for (const k of Object.keys(W_(G))) { const w = W_(G)[k]; if (w.cutUntil && w.cutUntil <= S.t) { delete w.cutUntil; delete w.cutKind; const [a, b] = k.split('_').map(Number); syncEdge(G, a, b); } }
}

// ---------- damage: air strikes and sabotage ----------
// Air: roads, railways and bridges are destroyed; a tunnel's portals collapse for 30 days.
export function strikeWork(G, nation, a, b, kind, atWar) {
  const { S } = G; const w = W_(G)[bkey(a, b)];
  if (!w || !w[kind]) return { ok: false, msg: 'Nothing to strike' };
  const owners = [S.prov.o[a], S.prov.o[b]]; if (!owners.some(o => o !== nation && atWar(G, nation, o))) return { ok: false, msg: 'Only in a war, on a border the enemy holds' };
  const ad = S.armies.filter(x => (x.loc === a || x.loc === b) && atWar(G, nation, x.o)).reduce((t, x) => t + x.u.filter(u => u.t === 'airdef').length, 0);
  const air = S.armies.filter(x => x.o === nation).reduce((t, x) => t + x.u.filter(u => u.t === 'bomber' || u.t === 'drone').length, 0);
  if (!air) return { ok: false, msg: 'No bombers or strike drones' };
  if (w.tried && S.t - w.tried < 24) return { ok: false, msg: 'Already struck today' };
  const p = Math.max(0.1, Math.min(0.85, 0.3 + 0.1 * Math.min(air, 8) - 0.12 * ad)); w.tried = S.t;
  if (G.rnd() >= p) return { ok: false, hit: false, msg: `The strike on the ${WORKS[kind].name.toLowerCase()} near ${pn(G, b)} missed`, p };
  if (kind === 'tunnel') { w.cutUntil = S.t + 24 * 30; w.cutKind = 'tunnel'; syncEdge(G, a, b); }
  else setWork(G, a, b, kind, null);
  const msg = kind === 'tunnel' ? `Bombs collapsed the tunnel portals between ${pn(G, a)} and ${pn(G, b)}: closed for about 30 days.` : `Air strike destroyed the ${WORKS[kind].name.toLowerCase()} between ${pn(G, a)} and ${pn(G, b)}.`;
  addLog(S, 'build', msg, { p: b, a: nation }); emitW(G, { ev: 'struck', a, b, kind, by: nation, msg });
  return { ok: true, hit: true, msg, p };
}
// Sabotage: once a day, enemy special forces in either end province may cut a road or railway for 3-7 days
export function sabotageWorks(G, atWar) {
  const { S } = G; for (const [k, w] of Object.entries(W_(G))) {
    if (w.cutUntil > S.t || !(w.road || w.rail)) continue; const [a, b] = k.split('_').map(Number);
    const holder = S.prov.o[a];
    const sof = S.armies.filter(x => (x.loc === a || x.loc === b) && atWar(G, x.o, holder)).reduce((t, x) => t + x.u.filter(u => u.t === 'sof').length, 0);
    if (!sof || G.rnd() > Math.min(0.5, 0.15 * sof)) continue;
    w.cutUntil = S.t + 24 * (3 + Math.floor(G.rnd() * 5)); w.cutKind = w.rail ? 'rail' : 'road'; syncEdge(G, a, b);
    const msg = `Saboteurs cut the ${w.cutKind === 'rail' ? 'railway' : 'military road'} between ${pn(G, a)} and ${pn(G, b)}.`;
    addLog(S, 'build', msg, { p: a, a: holder }); emitW(G, { ev: 'sabotage', a, b, msg, victim: holder });
  }
}
// Rail links between two provinces you hold add trade: 5% of their combined money output each
export function railIncome(G) {
  const { S, W } = G; const out = {};
  for (const [k, w] of Object.entries(W_(G))) {
    if (!w.rail || (w.cutUntil || 0) > S.t) continue; const [a, b] = k.split('_').map(Number); const o = S.prov.o[a]; if (S.prov.o[b] !== o) continue;
    if(!operates(S,a,'transport') || !operates(S,b,'transport')) continue;
    out[o] = (out[o] || 0) + (S.prov.gdp[a] + S.prov.gdp[b]) / 1000 * 0.3 / 365 * 0.05;
  }
  return out;
}
// movement effect of the works on a border (used by terrain.js moveMul); returns { v, f, noExposure } overrides
export function worksMove(e, mob) {
  const w = e.wk; if (!w) return null; let v = null, f = null, x = 1, shelter = false;
  if (w.tunnel && !(w.cut && w.cutKind === 'tunnel')) { v = 0.85; f = 0.9; shelter = true; }
  else if (w.road && !(w.cut && w.cutKind === 'road')) { if (e.mv.mountain && !e.mv.road) v = 0.35; else x *= 1.15; }
  if (w.bridge && e.mv.br === 'none') x *= 1 / (e.mv.big ? 0.6 : 0.8); // a new bridge where there was none
  if (w.rail && !(w.cut && w.cutKind === 'rail') && mob === 'vehicle') x *= 1.25;
  return { v, f, x, shelter };
}

let emitFn = null; export function setWorksEmitter(f) { emitFn = f; }
function emitW(G, ev) { emitFn?.(G, { type: 'works', ...ev }); }
