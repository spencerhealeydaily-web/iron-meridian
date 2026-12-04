// Rivers and bridges (no DOM; runs in Node). DESIGN.md "Terrain and environment".
// Most river borders in settled country have road bridges, so rivers do not slow you while those
// bridges stand. Remote rivers (Amazon, Siberia, Congo) have none: ferries and fords, slow going.
// Bridges can be blown: demolished by your own troops on your side, or struck from the air.
// Over a major river with its bridges down, vehicles cannot cross without pontoons (a Bridging
// Unit), foot troops go over in boats, slowly; attacking across a river with no bridge, into
// defenders, is an assault crossing: heavy losses for the first day.
import { UNITS } from './data.js';
import { addLog } from './state.js';

export const bkey = (a, b) => a < b ? `${a}_${b}` : `${b}_${a}`;
const S_ = G => (G.S.bridges ||= {});
// river edges with a bridge that can be blown (i.e. one that exists)
export const isRiver = e => !e.sea && !!e.mv?.riverX;
export const hasBridge = e => isRiver(e) && e.mv.br !== 'none';
export const isBlown = (G, a, b) => S_(G)[bkey(a, b)]?.s === 'blown';
// sync the runtime flag on both directed edges (moveMul reads e.blown)
export function syncBridges(G) {
  const B = S_(G);
  G.W.edges.forEach((es, from) => { for (const e of es) if (isRiver(e)) e.blown = B[bkey(from, e.to)]?.s === 'blown'; });
}
function setBlown(G, a, b, by, how) {
  S_(G)[bkey(a, b)] = { s: 'blown', t: G.S.t, by, how };
  for (const [x, y] of [[a, b], [b, a]]) { const e = G.W.edges[x].find(e => e.to === y && !e.sea); if (e) e.blown = true; }
}
export function clearBlown(G, a, b) {
  delete S_(G)[bkey(a, b)];
  for (const [x, y] of [[a, b], [b, a]]) { const e = G.W.edges[x].find(e => e.to === y && !e.sea); if (e) e.blown = false; }
}
const riverName = (G, e) => e.terr?.river >= 0 ? G.W.terrain.rivers[e.terr.river] : 'the river';
const pn = (G, p) => G.W.provinces[p].n;
const nm = (G, i) => G.W.countries[G.W.codes[i]].name;

// ---------- demolition by troops on your side ----------
// You must hold `from` and have a land army there. Engineers do it in one go; it is always possible.
export function demolishProblem(G, nation, from, to) {
  const { S } = G; const e = G.W.edges[from].find(e => e.to === to && !e.sea);
  if (!e || !isRiver(e)) return 'There is no river on this border';
  if (!hasBridge(e)) return 'There is no bridge here to blow';
  if (isBlown(G, from, to)) return 'The bridges here are already down';
  if (S.prov.o[from] !== nation) return 'You must hold this side of the river';
  if (!S.armies.some(a => a.o === nation && a.loc === from && a.u.some(u => UNITS[u.t].cls === 'soft' || UNITS[u.t].cls === 'hard'))) return 'You need troops on this side of the river to lay the charges';
  return null;
}
export function demolish(G, nation, from, to) {
  const why = demolishProblem(G, nation, from, to); if (why) return { ok: false, msg: why };
  const e = G.W.edges[from].find(e => e.to === to && !e.sea);
  setBlown(G, from, to, nation, 'demolished');
  const msg = `${nm(G, nation)} blew the bridges over ${riverName(G, e)} between ${pn(G, from)} and ${pn(G, to)}.`;
  addLog(G.S, 'bridge', msg, { p: from, a: nation }); emitB(G, { ev: 'blown', from, to, by: nation, msg });
  return { ok: true, msg };
}

// ---------- air strikes on bridges ----------
const RANGE = { bomber: 2500, drone: 1200 };
function km(W, p, x, y) { const q = W.provinces[p]; const r = Math.PI / 180, dl = (y - q.lat) * r, dn = (x - q.lon) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(q.lat * r) * Math.cos(y * r) * Math.sin(dn / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); }
// your bombers and drones that can reach this bridge
export function strikersFor(G, nation, a, b) {
  const { S, W } = G; const pa = W.provinces[a], pb = W.provinces[b]; const mx = (pa.lon + pb.lon) / 2, my = (pa.lat + pb.lat) / 2;
  let n = 0; for (const x of S.armies) if (x.o === nation) for (const u of x.u) if (RANGE[u.t] && km(W, x.loc, mx, my) <= RANGE[u.t]) n += u.t === 'bomber' ? 1 : 0.6;
  return +n.toFixed(1);
}
export function strikeProblem(G, nation, a, b, atWar) {
  const { S } = G; const e = G.W.edges[a].find(e => e.to === b && !e.sea);
  if (!e || !isRiver(e)) return 'There is no river on this border';
  if (!hasBridge(e)) return 'There is no bridge here';
  if (isBlown(G, a, b)) return 'The bridges here are already down';
  const owners = [S.prov.o[a], S.prov.o[b]]; if (!owners.some(o => o !== nation && atWar(G, nation, o))) return 'You can only strike bridges in a war, on a border the enemy holds';
  if (strikersFor(G, nation, a, b) <= 0) return 'No bombers or strike drones in range (bombers 2,500 km, drones 1,200 km)';
  const last = S_(G)[bkey(a, b)]; if (last?.tried && G.S.t - last.tried < 24) return 'Already struck today: wait for the damage assessment';
  return null;
}
// one strike: success odds grow with the number of aircraft; air defense on either bank lowers them
export function strike(G, nation, a, b, atWar) {
  const why = strikeProblem(G, nation, a, b, atWar); if (why) return { ok: false, msg: why };
  const { S } = G; const e = G.W.edges[a].find(e => e.to === b && !e.sea);
  const ad = S.armies.filter(x => (x.loc === a || x.loc === b) && atWar(G, nation, x.o)).reduce((t, x) => t + x.u.filter(u => u.t === 'airdef').length, 0);
  const n = strikersFor(G, nation, a, b); const p = Math.max(0.1, Math.min(0.9, 0.35 + 0.12 * n - 0.12 * ad));
  const hit = G.rnd() < p;
  if (hit) setBlown(G, a, b, nation, 'air strike'); else (S_(G)[bkey(a, b)] = { ...(S_(G)[bkey(a, b)] || {}), tried: S.t });
  const msg = hit ? `Air strike dropped the bridges over ${riverName(G, e)} between ${pn(G, a)} and ${pn(G, b)}.` : `Air strike on the bridges over ${riverName(G, e)} near ${pn(G, b)} missed${ad ? ' (heavy air defense)' : ''}.`;
  addLog(S, 'bridge', msg, { p: b, a: nation }); emitB(G, { ev: hit ? 'blown' : 'missed', from: a, to: b, by: nation, msg });
  return { ok: hit, hit, p: +p.toFixed(2), msg };
}

// ---------- assault crossings ----------
// An army that crosses a river with no standing bridge straight into enemy troops is caught on the
// bank for the first day: it hits back at 60% and takes 50% more damage.
export const ASSAULT_H = 24;
export function riverAssault(G, a, e, enemiesThere) {
  if (!isRiver(e) || (hasBridge(e) && !e.blown) || !enemiesThere) return false;
  a.ford = G.S.t + ASSAULT_H; return true;
}
export const assaulting = (G, a) => (a.ford || 0) > G.S.t;

let emitFn = null; export function setEmitter(f) { emitFn = f; } // sim wires its emit in, avoiding an import cycle
function emitB(G, ev) { emitFn?.(G, { type: 'bridge', ...ev }); }
