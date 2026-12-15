// Call of War-style empire features (no DOM; runs in Node):
//  - per-province morale (S.prov.mor, 0..100): lower far from the capital, in occupied land and with more wars;
//    it drifts 10% of the way to its target each game day and scales the province's output
//  - score and ranking (S.score): provinces weighted by population, GDP and city size, plus military strength
//  - the daily newspaper (S.papers): a front page built every game day from what happened that day
import { BLD_ORDER } from './data.js';

const NB = BLD_ORDER.length;
const bld = (S, p, k) => S.prov.b[p * NB + BLD_ORDER.indexOf(k)] || 0;
const nm = (W, i) => W.countries[W.codes[i]]?.name || '?';
const pn = (W, p) => W.provinces[p]?.n || '?';

// ---------- morale ----------
export const MOR = { dist: 0.025, distMax: 30, occupied: 25, perWar: 3, warMax: 15, rate: 0.1 };
const warsOf = (S, i) => { let k = 0; for (const w of S.wars) if (w[0] === i || w[1] === i) k++; return k; };
// where a province's morale is heading
export function moraleTarget(W, S, p, wars) {
  const o = S.prov.o[p]; const n = S.nations[o]; if (!n) return 50;
  const pr = W.provinces[p], c = W.provinces[n.cap] || pr;
  let t = n.stab;
  t -= Math.min(MOR.distMax, Math.hypot(pr.x - c.x, pr.y - c.y) * MOR.dist); // far from the capital
  if (pr.c !== W.codes[o]) t -= MOR.occupied; // occupied (not core) land
  t -= Math.min(MOR.warMax, MOR.perWar * (wars ?? warsOf(S, o)));
  t += Math.min(12, 3 * bld(S, p, 'hospital') + 2 * bld(S, p, 'fort'));
  return Math.max(0, Math.min(100, t));
}
export function initMorale(W, S) {
  const wars = S.nations.map((_, i) => warsOf(S, i));
  S.prov.mor = Array.from({ length: W.P }, (_, p) => Math.round(moraleTarget(W, S, p, wars[S.prov.o[p]]) * 10) / 10);
  return S.prov.mor;
}
export const moraleOf = (G, p) => { const m = G.S.prov.mor?.[p]; return m == null ? (G.S.nations[G.S.prov.o[p]]?.stab ?? 50) : m; };
// output factor from morale (replaces the national stability factor in province output)
export const moraleFactor = m => 0.45 + 0.55 * Math.max(0, Math.min(100, m)) / 100;
// daily: every province moves 10% of the way to its target; low morale in occupied land breeds unrest
export function moraleDaily(G) {
  const { W, S } = G; if (!Array.isArray(S.prov.mor) || S.prov.mor.length !== W.P) initMorale(W, S);
  const wars = S.nations.map((_, i) => warsOf(S, i)); const M = S.prov.mor;
  for (let p = 0; p < W.P; p++) {
    const o = S.prov.o[p]; const t = moraleTarget(W, S, p, wars[o]);
    M[p] = Math.round((M[p] + (t - M[p]) * MOR.rate) * 10) / 10;
    // unrest: occupied land at low morale may rise against the occupier (a protest cuts output there)
    if (M[p] < 25 && W.provinces[p].c !== W.codes[o] && G.rnd() < 0.02 * (25 - M[p]) / 25) {
      const pr = (S.prot ||= {}); if (!(pr[p]?.until > S.t)) { const riot = M[p] < 10; pr[p] = { until: S.t + 24 * (riot ? 6 : 4), riot };
        if (o === S.player) addLogLite(S, 'war', `${riot ? 'Riots' : 'Unrest'} in occupied ${pn(W, p)}: morale there is ${Math.round(M[p])}.`, { p }); }
    }
  }
}
function addLogLite(S, kind, msg, extra) { S.log.push({ t: S.t, kind, msg, ...(extra || {}) }); if (S.log.length > 400) S.log.splice(0, S.log.length - 400); }

// ---------- score and ranking ----------
// city level of a province, as on the map's "★ N" chip (largest town in it; 0 without a town)
export function cityLevel(W, p) {
  if (!W._cityLv) { W._cityLv = new Array(W.P).fill(0); for (const t of W.towns || []) { const [, , , pop, , pid] = t; if (pid == null || pid >= W.P) continue; W._cityLv[pid] = Math.max(W._cityLv[pid], Math.max(1, Math.min(10, Math.round(Math.log2(Math.max(1, pop / 60)))))); } }
  return W._cityLv[p] || 0;
}
// victory points of one province
export const provScore = (G, p) => { const { S, W } = G; return 1 + Math.sqrt(Math.max(0, S.prov.pop[p]) / 1e6) * 2 + Math.sqrt(Math.max(0, S.prov.gdp[p]) / 1000) + cityLevel(W, p) * 2; };
export const MIL_K = 0.05;
export function computeScores(G, strength) {
  const { S, W } = G; const sc = new Array(W.N).fill(0);
  for (let p = 0; p < W.P; p++) { const o = S.prov.o[p]; if (o != null) sc[o] += provScore(G, p); }
  for (let i = 0; i < W.N; i++) sc[i] = S.nations[i].alive ? Math.round(sc[i] + strength(i) * MIL_K) : 0;
  return sc;
}
// living nations by score: [{ i, v, rank }]
export function scoreRanking(G) {
  const { S } = G; const sc = S.score || [];
  return S.nations.map((n, i) => ({ i, v: sc[i] || 0 })).filter(x => S.nations[x.i].alive).sort((a, b) => b.v - a.v || a.i - b.i).map((x, k) => ({ ...x, rank: k + 1 }));
}
export const rankOfNation = (G, i) => scoreRanking(G).find(x => x.i === i)?.rank ?? null;
export function scoreDaily(G, strength) {
  const { S } = G; S.score = computeScores(G, strength);
  const r = rankOfNation(G, S.player); (S.scoreH ||= []).push({ t: S.t, s: S.score[S.player], r });
  if (S.scoreH.length > 30) S.scoreH.splice(0, S.scoreH.length - 30);
}

// ---------- the daily newspaper ----------
// facts recorded by the simulation during the day (cleared when the paper is printed)
const day = S => (S.day ||= { own: [], loss: {} });
export function noteTransfer(S, p, from, to) { const d = day(S); if (d.own.length < 400) d.own.push([p, from, to]); }
export function noteBattleLoss(S, p, o, k) { const L = day(S).loss; const x = (L[p] ||= {}); x[o] = (x[o] || 0) + k; }

const MAX_PAPERS = 7;
export function buildPaper(G) {
  const { S, W } = G; const P = S.player; const t1 = S.t, t0 = S.t - 24; const d = day(S);
  const logs = S.log.filter(l => l.t > t0 && l.t <= t1); const news = (S.news || []).filter(n => n.t > t0 && n.t <= t1);
  // provinces that changed hands (the last owner of the day counts)
  const last = new Map(); for (const [p, from, to] of d.own) { const x = last.get(p); last.set(p, { p, from: x ? x.from : from, to }); }
  const changes = [...last.values()].filter(c => c.from !== c.to).sort((a, b) => provScore(G, b.p) - provScore(G, a.p));
  // battles with losses
  const battles = Object.entries(d.loss).map(([p, sides]) => ({ p: +p, sides: Object.entries(sides).map(([o, k]) => ({ o: +o, k })).sort((a, b) => b.k - a.k), lost: Object.values(sides).reduce((s, k) => s + k, 0) })).sort((a, b) => b.lost - a.lost);
  const wars = logs.filter(l => l.kind === 'war' && / declared war on /.test(l.msg));
  const fallen = logs.filter(l => l.kind === 'war' && / has been conquered by /.test(l.msg));
  const capitals = logs.filter(l => l.kind === 'war' && /capital fell/.test(l.msg));
  const nukes = logs.filter(l => l.kind === 'nuke' && /Detonation|detonation/.test(l.msg));
  const peace = logs.filter(l => l.kind === 'peace');
  // gains per nation today
  const gain = {}; for (const c of changes) { gain[c.to] = (gain[c.to] || 0) + 1; gain[c.from] = (gain[c.from] || 0) - 1; }
  const topGain = Object.entries(gain).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])[0];
  let head = 'A quiet day on the world\'s fronts', dek = 'No great battle, no new war: the powers watch and wait.', kind = 'quiet';
  const strip = m => m.replace(/^☢\s*/, '').replace(/\.$/, '');
  if (fallen.length) { head = strip(fallen[0].msg); dek = 'A government ceases to exist as foreign armies complete their conquest.'; kind = 'fallen'; }
  else if (nukes.length) { head = strip(nukes[0].msg); dek = 'The atomic line has been crossed.'; kind = 'nuke'; }
  else if (capitals.length) { head = strip(capitals[0].msg); dek = 'The seat of government changes hands.'; kind = 'capital'; }
  else if (wars.length) { head = wars.length > 1 ? `${wars.length} declarations of war in a single day` : strip(wars[0].msg).replace(/ — .*/, ''); dek = 'Chancelleries scramble as the guns speak.'; kind = 'war'; }
  else if (battles.length && battles[0].lost >= 3) { const b = battles[0]; head = `Heavy fighting at ${pn(W, b.p)}: ${b.lost} units lost`; dek = b.sides.map(s => `${nm(W, s.o)} lost ${s.k}`).join(', ') + '.'; kind = 'battle'; }
  else if (topGain) { head = `${nm(W, +topGain[0])} advances, taking ${topGain[1]} province${topGain[1] > 1 ? 's' : ''}`; dek = changes.slice(0, 3).map(c => pn(W, c.p)).join(', ') + ' changed hands.'; kind = 'gains'; }
  else if (battles.length) { const b = battles[0]; head = `Fighting at ${pn(W, b.p)}`; dek = b.sides.map(s => `${nm(W, s.o)} lost ${s.k}`).join(', ') + '.'; kind = 'battle'; }
  else if (peace.length) { head = strip(peace[0].msg); dek = 'Diplomats bring the guns to silence.'; kind = 'peace'; }
  else if (news.length) { head = news.at(-1).head; dek = news.at(-1).text || ''; kind = 'news'; }
  const mine = logs.filter(l => l.a === P || l.b === P || ['loss', 'capture', 'build', 'battle'].includes(l.kind)).map(l => strip(l.msg)).slice(-6);
  const rk = scoreRanking(G); const me = rk.find(x => x.i === P);
  const numbers = { wars: S.wars.length, battles: battles.length, lost: battles.reduce((s, b) => s + b.lost, 0), changed: changes.length, alive: rk.length, leader: rk[0]?.i ?? null, rank: me?.rank ?? null, score: me?.v ?? 0 };
  const paper = { t: S.t, n: (S.paperN = (S.paperN || 0) + 1), head, dek, kind,
    changes: changes.slice(0, 8).map(c => ({ p: c.p, from: c.from, to: c.to })), moreChanges: Math.max(0, changes.length - 8),
    battles: battles.slice(0, 5), wars: wars.map(l => strip(l.msg)).slice(0, 4), peace: peace.map(l => strip(l.msg)).slice(0, 3),
    world: news.slice(-4).map(n => n.head), mine, numbers };
  (S.papers ||= []).push(paper); if (S.papers.length > MAX_PAPERS) S.papers.splice(0, S.papers.length - MAX_PAPERS);
  S.day = { own: [], loss: {} };
  return paper;
}
export const papers = G => G.S.papers || [];

// a short text for "world in numbers"
export function numbersLine(G, x) {
  const { W } = G; const v = x.numbers;
  return `${v.wars} war${v.wars === 1 ? '' : 's'} under way · ${v.battles} battle${v.battles === 1 ? '' : 's'} (${v.lost} units lost) · ${v.changed} province${v.changed === 1 ? '' : 's'} changed hands · ${v.alive} nations standing${v.leader != null ? ` · leader: ${nm(W, v.leader)}` : ''}${v.rank ? ` · you: #${v.rank} (${v.score} pts)` : ''}`;
}
