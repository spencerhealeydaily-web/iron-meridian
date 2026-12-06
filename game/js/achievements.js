// Achievements and milestones (no DOM; runs in Node). DESIGN.md "Achievements".
// There is no win condition; these are personal goals measured against where your nation began.
// Checked daily for the player; each is earned once and kept in S.ach { id: game hour earned }.
import { nationStats, rankOf } from './stats.js';
import { renewShare } from './energy.js';
import { refugeesIn } from './pop.js';
import { rating } from './debt.js';
import { addLog } from './state.js';

const YEAR = 24 * 365;
// prog(G, P, x) returns [current, goal] so the UI can show progress; x = { st, s0, tally }
export const ACH = [
  // economy
  { id: 'grow25', cat: 'Economy', name: 'Economic Miracle', desc: 'Grow GDP 25% above where you started', prog: (G, P, x) => [x.st.gdp[P], x.s0.gdp * 1.25] },
  { id: 'grow100', cat: 'Economy', name: 'Tiger Economy', desc: 'Double your starting GDP', prog: (G, P, x) => [x.st.gdp[P], x.s0.gdp * 2] },
  { id: 'gdp10', cat: 'Economy', name: 'Among the Great Economies', desc: 'Reach the world\'s top 10 by GDP', prog: (G, P, x) => [rankOf(G, 'gdp', P, x.st) <= 10 ? 1 : 0, 1], skip: x => x.s0.gdpRank <= 10 },
  { id: 'gdp1', cat: 'Economy', name: 'The World\'s Workshop', desc: 'Become the largest economy on Earth', prog: (G, P, x) => [rankOf(G, 'gdp', P, x.st) === 1 ? 1 : 0, 1], skip: x => x.s0.gdpRank === 1 },
  { id: 'aaa', cat: 'Economy', name: 'Triple A', desc: 'Earn an AAA credit rating', prog: (G, P) => [rating(G, P) === 'AAA' ? 1 : 0, 1] },
  { id: 'warchest', cat: 'Economy', name: 'War Chest', desc: 'Hold a treasury of half a year\'s GDP', prog: (G, P, x) => [G.S.nations[P].money, x.st.gdp[P] * 0.5] },
  { id: 'green', cat: 'Economy', name: 'Green Grid', desc: 'Run half your economy on renewable energy', prog: (G, P) => [renewShare(G, P), 0.5] },
  // military
  { id: 'won1', cat: 'Military', name: 'Baptism of Fire', desc: 'Win a battle', prog: (G, P, x) => [x.tally.won || 0, 1] },
  { id: 'won25', cat: 'Military', name: 'Seasoned Commander', desc: 'Win 25 battles', prog: (G, P, x) => [x.tally.won || 0, 25] },
  { id: 'land5', cat: 'Military', name: 'New Frontiers', desc: 'Hold 5 provinces you did not start with', prog: (G, P, x) => [gained(G, P), 5] },
  { id: 'land25', cat: 'Military', name: 'Empire Builder', desc: 'Hold 25 provinces you did not start with', prog: (G, P, x) => [gained(G, P), 25] },
  { id: 'capital', cat: 'Military', name: 'Fall of a Capital', desc: 'Take another nation\'s capital', prog: (G, P) => [G.S.nations.some((n, j) => j !== P && G.S.prov.o[n.cap] === P) ? 1 : 0, 1] },
  { id: 'mil10', cat: 'Military', name: 'Great Power', desc: 'Reach the world\'s top 10 in military power', prog: (G, P, x) => [rankOf(G, 'mil', P, x.st) <= 10 ? 1 : 0, 1], skip: x => x.s0.milRank <= 10 },
  { id: 'mil1', cat: 'Military', name: 'Superpower', desc: 'Field the strongest military in the world', prog: (G, P, x) => [rankOf(G, 'mil', P, x.st) === 1 ? 1 : 0, 1], skip: x => x.s0.milRank === 1 },
  { id: 'veteran', cat: 'Military', name: 'Elite Forces', desc: 'Refit a unit to the highest level (★★★)', prog: (G, P) => [G.S.armies.some(a => a.o === P && a.u.some(u => (u.lv || 0) >= 3)) ? 1 : 0, 1] },
  { id: 'bomb', cat: 'Military', name: 'The Bomb', desc: 'Build nuclear weapons when you started without them', prog: (G, P) => [G.S.nations[P].warheads > 0 ? 1 : 0, 1], skip: x => x.s0.warheads > 0 },
  // diplomacy and intelligence
  { id: 'peace', cat: 'Diplomacy', name: 'Peacemaker', desc: 'Sign a peace agreement', prog: (G, P, x) => [x.tally.peace || 0, 1] },
  { id: 'allies5', cat: 'Diplomacy', name: 'Grand Alliance', desc: 'Hold 5 alliances at once', prog: (G, P) => [treaties(G, P, 'alliance'), 5] },
  { id: 'trade10', cat: 'Diplomacy', name: 'Merchant Nation', desc: 'Hold 10 trade agreements at once', prog: (G, P) => [treaties(G, P, 'trade'), 10] },
  { id: 'loved', cat: 'Diplomacy', name: 'Beloved', desc: 'Be liked (opinion above 50) by 30 nations', prog: (G, P) => [G.S.nations.filter((n, j) => j !== P && n.alive && G.S.op[j * G.W.N + P] > 50).length, 30] },
  { id: 'spy10', cat: 'Diplomacy', name: 'Spymaster', desc: 'Pull off 10 successful intelligence operations', prog: (G, P, x) => [x.tally.spy || 0, 10] },
  { id: 'refuge', cat: 'Diplomacy', name: 'Safe Harbour', desc: 'Shelter 100,000 refugees', prog: (G, P) => [refugeesIn(G, P), 1e5] },
  // nation
  { id: 'stab80', cat: 'Nation', name: 'Steady Hand', desc: 'Raise stability to 80', prog: (G, P) => [G.S.nations[P].stab, 80] },
  { id: 'tech50', cat: 'Nation', name: 'Age of Discovery', desc: 'Know 50 technologies', prog: (G, P) => [G.S.nations[P].techs.length, 50] },
  { id: 'tech100', cat: 'Nation', name: 'Frontier of Science', desc: 'Know 100 technologies', prog: (G, P) => [G.S.nations[P].techs.length, 100] },
  { id: 'space', cat: 'Nation', name: 'Into Orbit', desc: 'Put military satellites in orbit (Military Space Program)', prog: (G, P) => [G.S.nations[P].techs.includes('space1') ? 1 : 0, 1] },
  { id: 'year1', cat: 'Nation', name: 'First Year', desc: 'Lead your nation for a year', prog: G => [G.S.t, YEAR] },
  { id: 'year5', cat: 'Nation', name: 'A Long Reign', desc: 'Lead your nation for five years', prog: G => [G.S.t, YEAR * 5] },
];
export const ACH_BY_ID = Object.fromEntries(ACH.map(a => [a.id, a]));

function gained(G, P) { const core = new Set(G.W.coreProvs[P]); let n = 0; for (let p = 0; p < G.W.P; p++) if (G.S.prov.o[p] === P && !core.has(p)) n++; return n; }
const treaties = (G, P, type) => G.S.treaties.filter(t => t.type === type && (t.a === P || t.b === P)).length;

// the starting point, taken once
export function achStart(G) {
  const { S } = G; if (S.ach0) return S.ach0; const P = S.player; const st = nationStats(G);
  S.ach0 = { gdp: st.gdp[P], gdpRank: rankOf(G, 'gdp', P, st), milRank: rankOf(G, 'mil', P, st), warheads: S.nations[P].warheads || 0 };
  S.ach ||= {}; const x = { st, s0: S.ach0, tally: S.tally || {} };
  S.ach0.pre = ACH.filter(a => { if (a.skip && a.skip(x)) return false; const [c, g] = a.prog(G, P, x); return c >= g; }).map(a => a.id); // goals met before you began don't count
  return S.ach0;
}
const ctxOf = G => ({ st: nationStats(G), s0: achStart(G), tally: G.S.tally || {} });
export const achApplies = (a, x) => !(a.skip && a.skip(x)) && !(x.s0.pre || []).includes(a.id);
// progress of every achievement: [{ a, cur, goal, done, t }]
export function achProgress(G) {
  const P = G.S.player; const x = ctxOf(G); const got = G.S.ach || {};
  return ACH.filter(a => achApplies(a, x) || got[a.id]).map(a => { const [cur, goal] = a.prog(G, P, x); return { a, cur, goal, done: got[a.id] != null, t: got[a.id] }; });
}
// daily: award anything newly reached; returns the new ones
export function checkAchievements(G, ctx = {}) {
  const { S } = G; if (S.player == null || !S.nations[S.player]?.alive) return [];
  const x = ctxOf(G); const P = S.player; S.ach ||= {}; const out = [];
  for (const a of ACH) { if (S.ach[a.id] != null || !achApplies(a, x)) continue; const [cur, goal] = a.prog(G, P, x); if (cur >= goal) { S.ach[a.id] = S.t; out.push(a); addLog(S, 'diplo', `Achievement: ${a.name} (${a.desc.replace(/^./, c => c.toLowerCase())}).`); ctx.emit?.({ type: 'achievement', id: a.id, name: a.name, desc: a.desc }); } }
  return out;
}
export const achScore = G => Object.keys(G.S.ach || {}).length;
