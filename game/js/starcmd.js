// Command from the stars (no DOM; runs in Node). ROADMAP_FRONTIER.md F9, DESIGN.md "The Frontier".
// - The flagship: once a country has a spaceport it can commission a command ship. You command the whole Frontier from
//   it. It travels between worlds in game time, slowly at first, faster with better drives, and where it is, your
//   forces fight better and your builders work faster. As research advances it is refitted: a command corvette, a
//   cruiser, a torch carrier, a world-ship and, with a near-light drive, a starship.
// - Stations: orbital habitats built from Frontier materials and money. A habitat ring is the first; O'Neill cylinders
//   (kilometres-long rotating worlds holding up to a million people) come later. They grow, pay and research.
import { addLog, addNews } from './state.js';
import { BODIES, travel, portOf } from './cosmos.js';
import { fres } from './frontwar.js';

const DAY = 24;
const C = G => G.S.cos;
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
// flagship classes, best first; each needs its research
export const FLAGS = [
  { k: 'star', name: 'Starship', need: 'nearlight', speed: 1, cmd: 0.3, desc: 'Near-light drive: anywhere in the solar system in days; the first step to other stars.' },
  { k: 'world', name: 'World-ship', need: 'terra', speed: 1, cmd: 0.25, desc: 'A small city under way: command, factories and a garrison.' },
  { k: 'carrier', name: 'Torch carrier', need: 'sfleet2', speed: 1, cmd: 0.2, desc: 'Fusion-driven command carrier.' },
  { k: 'cruiser', name: 'Command cruiser', need: 'sfleet1', speed: 1, cmd: 0.15, desc: 'Armed command ship.' },
  { k: 'corvette', name: 'Command corvette', need: 'orbit1', speed: 1, cmd: 0.1, desc: 'A small crewed ship with the command staff aboard.' },
];
export const FLAG_COST = 10;
// where stations can be built: Earth orbit, the Earth-Moon L5 point, and orbit around each world
export const ORBITS = { leo: 'Earth orbit', l5: 'Earth–Moon L5', luna: 'Lunar orbit', venus: 'Venus orbit', mars: 'Mars orbit', belt: 'Ceres orbit', europa: 'Jupiter orbit', titan: 'Saturn orbit' };
export const STATIONS = {
  ring: { name: 'Habitat ring', need: 'orbit1', money: 15, mat: 150, days: 30, cap: 20, desc: 'A rotating ring for 20,000 people: research and trade.' },
  oneill: { name: "O'Neill cylinder", need: 'oneill', money: 120, mat: 1200, days: 120, cap: 1000, desc: 'A rotating cylinder kilometres long, with land, air and sky inside: up to a million people.' },
};
// the space elevator makes everything lifted to orbit cheaper
export const stationCost = (G, i, k) => { const m = G.hasT(i, 'elevator') ? 0.7 : 1; return { money: Math.round(STATIONS[k].money * m), mat: Math.round(STATIONS[k].mat * m) }; };
const reachOrbit = (G, i, o) => o === 'leo' || o === 'l5' ? G.hasT(i, o === 'l5' ? 'lunar1' : 'orbit1') : G.hasT(i, BODIES[o].need);
const bodyOf = o => o === 'l5' ? 'luna' : o;

export function initStar(G) { const K = C(G); if (!K) return; K.flag ||= {}; K.stations ||= []; }
export const flagOf = (G, i) => C(G)?.flag?.[i] || null;
export const flagClass = (G, i) => FLAGS.find(f => G.hasT(i, f.need)) || FLAGS.at(-1);
export function commissionProblem(G, i) { if (!portOf(G, i)) return 'Build a spaceport first (Space tab)'; if (flagOf(G, i)) return 'You already have a flagship'; if (G.S.nations[i].money < FLAG_COST) return `Needs $${FLAG_COST}B`; return null; }
export function commission(G, i, name) {
  initStar(G); const why = commissionProblem(G, i); if (why) return { ok: false, msg: why }; G.S.nations[i].money -= FLAG_COST;
  C(G).flag[i] = { name: name || `${G.W.codes[i]} ${['Resolute', 'Meridian', 'Endeavour', 'Horizon', 'Vanguard'][i % 5]}`, at: 'leo', dest: null, from: null, t0: 0, eta: 0, hp: 100 };
  return { ok: true, msg: `The flagship is commissioned in Earth orbit. Command the Frontier from it.` };
}
// days for the flagship from where it is to b
export const flagDays = (G, i, b) => { const f = flagOf(G, i); return f ? travel(G, i, f.at, b) : Infinity; };
export function flagGoProblem(G, i, b) { const f = flagOf(G, i); if (!f) return 'No flagship'; if (!BODIES[b] || BODIES[b].dyn) return 'No such place'; if (!G.hasT(i, BODIES[b].need)) return `Needs ${BODIES[b].need} research`; if (f.dest) return `Under way to ${BODIES[f.dest].name}: new orders when it arrives`; if (f.at === b) return 'Already there'; return null; }
export function flagGo(G, i, b) {
  const why = flagGoProblem(G, i, b); if (why) return { ok: false, msg: why }; const f = flagOf(G, i); const days = travel(G, i, f.at, b);
  Object.assign(f, { from: f.at, dest: b, t0: G.S.t, eta: G.S.t + days * DAY }); return { ok: true, msg: `${f.name} under way to ${BODIES[b].name}: ${days} day${days > 1 ? 's' : ''}.` };
}
// progress 0..1 of a trip (for drawing)
export const flagProg = (G, f) => f?.dest ? Math.max(0, Math.min(1, (G.S.t - f.t0) / Math.max(1, f.eta - f.t0))) : 1;
// command presence: forces fight better and builders work faster where the flagship is
export const presence = (G, i, b) => { const f = flagOf(G, i); return f && !f.dest && f.at === b ? flagClass(G, i).cmd : 0; };

// ---- stations ----
export function stationProblem(G, i, k, o) {
  const S0 = STATIONS[k]; if (!S0) return 'No such station'; if (!ORBITS[o]) return 'No such orbit'; if (!G.hasT(i, S0.need)) return 'Needs research'; if (!reachOrbit(G, i, o)) return 'Out of reach: needs research';
  if (o !== 'leo' && !C(G).sites.some(s => s.o === i && s.b === bodyOf(o))) return `Needs a region of ours on ${BODIES[bodyOf(o)].name}`;
  if (!portOf(G, i)) return 'Needs a spaceport'; if ((C(G).stations || []).filter(s => s.o === i && s.at === o).length >= 3) return 'Three stations here already';
  const c = stationCost(G, i, k); if (G.S.nations[i].money < c.money) return `Needs $${c.money}B`; if (fres(G, i).mat < c.mat) return `Needs ${c.mat} materials`; return null;
}
export function buildStation(G, i, k, o) {
  initStar(G); const why = stationProblem(G, i, k, o); if (why) return { ok: false, msg: why }; const S0 = STATIONS[k]; const c = stationCost(G, i, k); G.S.nations[i].money -= c.money; fres(G, i).mat -= c.mat;
  const st = { id: (C(G).snext = (C(G).snext || 0) + 1), o: i, k, at: o, pop: 0, done: G.S.t + Math.round(S0.days * DAY * (1 - presence(G, i, bodyOf(o)))), ang: G.rnd() * 6.28 };
  C(G).stations.push(st); return { ok: true, msg: `${S0.name} under construction in ${ORBITS[o]}: ${Math.ceil((st.done - G.S.t) / DAY)} days.` };
}
// ---- hourly and daily ----
export function hourlyStar(G) {
  const { S } = G; const K = C(G); if (!K) return; initStar(G);
  for (const [i, f] of Object.entries(K.flag)) if (f.dest && f.eta <= S.t) { f.at = f.dest; f.dest = null; f.from = null; if (+i === S.player) addLog(S, 'diplo', `${f.name} has arrived at ${BODIES[f.at].name}. Command presence: forces here fight better and build faster.`); }
}
export function dailyStar(G) {
  const { S } = G; const K = C(G); if (!K) return; initStar(G);
  for (const st of [...K.stations]) {
    const n = S.nations[st.o]; if (!n?.alive) { K.stations.splice(K.stations.indexOf(st), 1); continue; }
    if (st.done > S.t) continue; const S0 = STATIONS[st.k];
    if (!st.open) { st.open = true; st.pop = S0.cap * 0.05; if (st.o === S.player) addLog(S, 'diplo', `${S0.name} complete in ${ORBITS[st.at]}.`); if (st.k === 'oneill') addNews(S, { kind: 'econ', a: st.o, head: `${nm(G, st.o)} opens an O'Neill cylinder in ${ORBITS[st.at]}`, text: 'A rotating world with its own fields and sky. Settlers are moving in.' }); }
    st.pop = Math.min(S0.cap, st.pop * 1.01 + S0.cap * 0.002); n.money += st.pop * 0.0015; n.rp += st.pop * 0.01;
  }
}
// ---- computer players ----
export function aiStar(G, i) {
  const { S } = G; const K = C(G); if (i === S.player || !K) return; initStar(G); const n = S.nations[i]; const mine = K.sites.filter(s => s.o === i); if (!mine.length) return;
  if (!flagOf(G, i) && n.money > 60 && !commissionProblem(G, i)) commission(G, i);
  const f = flagOf(G, i); if (f && !f.dest) { // go where the fighting is, else where most of our regions are
    const foes = G.enemies?.(i) || []; const war = mine.find(s => K.troops.some(t => t.b === s.b && foes.includes(t.o))); const cnt = {}; for (const s of mine) cnt[s.b] = (cnt[s.b] || 0) + 1;
    const best = war?.b || Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0]; if (best !== f.at && !flagGoProblem(G, i, best) && G.rnd() < 0.5) flagGo(G, i, best);
  }
  if (n.money > 150) for (const k of ['oneill', 'ring']) { const o = ['l5', 'mars', 'leo', 'luna'].find(x => !stationProblem(G, i, k, x)); if (o && G.rnd() < 0.3) { buildStation(G, i, k, o); break; } }
}
export function starSummary(G, i) { const K = C(G); const f = flagOf(G, i); return { flagship: f ? { name: f.name, cls: flagClass(G, i).name, at: f.at, to: f.dest, days: f.dest ? Math.ceil((f.eta - G.S.t) / DAY) : 0 } : null, stations: (K?.stations || []).filter(s => s.o === i).map(s => ({ k: s.k, at: s.at, pop: Math.round(s.pop), open: !!s.open })) }; }
