import {consequence} from './decisions.js';
// The United Nations (no DOM; runs in Node). DESIGN.md "United Nations".
// Resolutions are tabled by computer nations (after wars of aggression) or by the player, voted on over
// three days, then take effect:
//  - condemn    (General Assembly, simple majority): world opinion of the target falls, its stability dips
//  - ceasefire  (Security Council): the warring sides are called to stop; computer governments mostly
//               comply (doves readily, hawks rarely); defying it for 30 days brings a sanctions vote
//  - sanctions  (Security Council): a UN sanctions regime for 180 days: members cut trade with the target
//               and its income falls 15%
//  - peacekeep  (Security Council): blue helmets on a border after a war; while they serve (180 days) the
//               former aggressor cannot attack across that border without world outrage and sanctions
// The Security Council is the five permanent members (with veto) and ten elected members; a Council
// resolution needs nine yes votes and no veto.
import { addNews, addLog } from './state.js';
import { op, addOp, atWar, allied, hasTreaty, cancelTreaty, makePeace, nationStrength, nm, enemiesOf } from './sim.js';
import { trait, leaderOf } from './personality.js';

export const KINDS = {
  condemn: { name: 'Condemnation', body: 'GA', desc: 'Condemns the target. World opinion of it falls; its stability dips.' },
  ceasefire: { name: 'Ceasefire demand', body: 'SC', two: true, desc: 'Calls on two warring nations to stop fighting. Defiance brings a sanctions vote.' },
  sanctions: { name: 'Sanctions regime', body: 'SC', desc: 'UN members cut trade with the target for 180 days; its income falls 15%.' },
  peacekeep: { name: 'Peacekeeping mission', body: 'SC', two: true, desc: 'Blue helmets on the border between two nations for 180 days: attacking across it brings world outrage and sanctions.' },
};
export const P5 = ['USA', 'GBR', 'FRA', 'RUS', 'CHN'];
const VOTE_H = 72, REGIME_D = 180;
const un = G => (G.S.un ||= { res: [], next: 1, sc: null, scT: -1 });

// the Security Council: P5 plus ten elected members, re-drawn every two years from mid-sized nations
export function council(G) {
  const { S, W } = G; const U = un(G); const term = Math.floor(S.t / (24 * 730));
  if (U.scT !== term || !U.sc) {
    const p5 = P5.map(c => W.cidx[c]);
    const pool = W.codes.map((c, i) => i).filter(i => !p5.includes(i) && S.nations[i].alive && W.coreProvs[i].length >= 3);
    const pick = []; let k = term * 7 + 3; while (pick.length < 10 && pool.length) { k = (k * 1103515245 + 12345) >>> 0; pick.push(pool.splice(k % pool.length, 1)[0]); }
    U.sc = [...p5, ...pick]; U.scT = term;
  }
  return U.sc;
}
const isP5 = (G, i) => P5.includes(G.W.codes[i]);

// how nation i votes on resolution r: 1 yes, -1 no, 0 abstain
export function voteOf(G, i, r) {
  const { S } = G; const t = r.a, v = r.b; if (i === t) return -1; if (v != null && i === v) return 1;
  if (allied(G, i, t) || op(G, i, t) > 45) return -1;
  if (v != null && (allied(G, i, v) || op(G, i, v) > 45)) return 1;
  if (op(G, i, t) < -35) return 1;
  const lead = leaderOf(G, i);
  let s = (op(G, i, r.by) - op(G, i, t)) / 50 + (r.kind === 'ceasefire' || r.kind === 'peacekeep' ? 0.3 : 0) - (r.kind === 'sanctions' ? 0.15 : 0);
  if(r.emergency&&r.evidence)s+=r.kind==='condemn' ? .35 : .2;
  if (lead === 'dove') s += 0.2; if (lead === 'isolationist') s *= 0.4; if (lead === 'hawk' && r.kind !== 'condemn') s -= 0.1;
  return s > 0.25 ? 1 : s < -0.25 ? -1 : 0;
}
export function problem(G, by, kind, a, b) {
  const { S } = G; const K = KINDS[kind]; if (!K) return 'Unknown resolution';
  if (a == null || !S.nations[a]?.alive) return 'Choose a target nation';
  if (K.two && (b == null || b === a || !S.nations[b]?.alive)) return 'Choose the second nation';
  if (un(G).res.some(r => r.status === 'voting' && r.kind === kind && r.a === a)) return 'A vote on this is already under way';
  if (kind === 'ceasefire' && !atWar(G, a, b)) return 'They are not at war';
  if (kind === 'peacekeep' && atWar(G, a, b)) return 'Peacekeepers deploy after the fighting stops: demand a ceasefire first';
  if (kind === 'sanctions' && regime(G, a)) return 'A UN sanctions regime is already in force';
  return null;
}
export function propose(G, by, kind, a, b = null, why = '') {
  const pr = problem(G, by, kind, a, b); if (pr) return { ok: false, msg: pr };
  const U = un(G); const r = { id: U.next++, kind, a, b, by, t: G.S.t, due: G.S.t + VOTE_H, status: 'voting', why };
  U.res.push(r); if (U.res.length > 60) U.res.splice(0, U.res.length - 60);
  addNews(G.S, { kind: 'un', a, b, head: `UN vote tabled: ${KINDS[kind].name.toLowerCase()} — ${nm(G, a)}${b != null ? ` and ${nm(G, b)}` : ''}`, text: `${nm(G, by)} has tabled a ${KINDS[kind].body === 'SC' ? 'Security Council' : 'General Assembly'} resolution${why ? `: ${why}` : ''}. The vote closes in three days.` });
  return { ok: true, msg: `Resolution tabled: the vote closes in three days`, r };
}
function tally(G, r) {
  const { S, W } = G; const voters = KINDS[r.kind].body === 'SC' ? council(G) : W.codes.map((c, i) => i).filter(i => S.nations[i].alive);
  const v = { yes: [], no: [], abst: [] }; for (const i of voters) { const x = i === S.player ? (r.pv ?? 0) : voteOf(G, i, r); (x > 0 ? v.yes : x < 0 ? v.no : v.abst).push(i); }
  return v;
}
export function liveTally(G, r) { return tally(G, r); }

export const regime = (G, a) => un(G).res.find(r => r.kind === 'sanctions' && r.status === 'passed' && r.a === a && r.until > G.S.t);
export const keepers = G => un(G).res.filter(r => r.kind === 'peacekeep' && r.status === 'passed' && r.until > G.S.t);
// blue helmets between a and b: does an attack across their line break a UN mission?
export function guarded(G, a, b) { return keepers(G).some(r => (r.a === a && r.b === b) || (r.a === b && r.b === a)); }
export const unSanctionLoss = (G, i) => regime(G, i) ? 0.15 : 0;

function resolve(G, r) {
  const { S, W } = G; const v = tally(G, r); r.votes = { yes: v.yes.length, no: v.no.length, abst: v.abst.length };
  const sc = KINDS[r.kind].body === 'SC'; const veto = sc ? v.no.find(i => isP5(G, i)) : undefined;
  const pass = sc ? veto === undefined && v.yes.length >= 9 : v.yes.length > v.no.length;
  r.status = pass ? 'passed' : veto !== undefined ? 'vetoed' : 'failed'; r.veto = veto;
  const K = KINDS[r.kind]; const who = `${nm(G, r.a)}${r.b != null ? ` and ${nm(G, r.b)}` : ''}`;
  addNews(S, { kind: 'un', a: r.a, b: r.b, head: pass ? `UN passes ${K.name.toLowerCase()}: ${who}` : veto !== undefined ? `${nm(G, veto)} vetoes UN ${K.name.toLowerCase()} on ${who}` : `UN ${K.name.toLowerCase()} on ${who} fails`, text: `${v.yes.length} in favour, ${v.no.length} against, ${v.abst.length} abstaining.` });
  if (r.a === S.player || r.b === S.player || r.by === S.player) addLog(S, 'diplo', `UN vote on the ${K.name.toLowerCase()} (${who}): ${r.status} — ${v.yes.length} for, ${v.no.length} against.`);
  if(r.emergency){
    consequence(S,r.decision,'UN '+r.kind+' · '+r.status+' · '+v.yes.length+' for, '+v.no.length+' against'+(veto!=null?' · veto by '+nm(G,veto):''));
    if(pass&&r.kind==='condemn'&&v.yes.length>=2*v.no.length&&atWar(G,r.a,r.victim)){
      const vote=propose(G,r.by,'sanctions',r.a,null,'after Assembly condemnation over '+r.evidence);
      if(vote.ok){
        Object.assign(vote.r,{emergency:true,evidence:r.evidence,decision:r.decision,victim:r.victim});
        consequence(S,r.decision,'Security Council sanctions vote opened.');
      }
    }
  }
  if (!pass) return;
  if (r.kind === 'condemn') { for (let j = 0; j < W.N; j++) if (j !== r.a && !allied(G, j, r.a)) addOp(G, j, r.a, -5); S.nations[r.a].stab = Math.max(0, S.nations[r.a].stab - 2); }
  if (r.kind === 'sanctions') { r.until = S.t + 24 * REGIME_D; for (const j of v.yes) if (j !== r.a && j !== S.player && hasTreaty(G, j, r.a, 'trade')) cancelTreaty(G, j, r.a, 'trade'); }
  if (r.kind === 'peacekeep') r.until = S.t + 24 * REGIME_D;
  if (r.kind === 'ceasefire') { r.until = S.t + 24 * 30; for (const x of [r.a, r.b]) if (x !== S.player) { const p = 0.25 * trait(G, x, 'peace') * (leaderOf(G, x) === 'hawk' ? 0.5 : 1); if (G.rnd() < p * 3) { const y = x === r.a ? r.b : r.a; if (atWar(G, x, y)) makePeace(G, x, y); } } }
}

// hourly: votes close on time
export function closeVotes(G) { const U = G.S.un; if (!U) return; for (const r of U.res) if (r.status === 'voting' && G.S.t >= r.due) resolve(G, r); }
// daily: close votes; defiance of ceasefires; computer nations table resolutions
export function unDaily(G) {
  const { S, W } = G; const U = un(G); council(G);
  closeVotes(G);
  // defying a ceasefire for 30 days: sanctions on the side that started the war
  for (const r of U.res) if (r.kind === 'ceasefire' && r.status === 'passed' && !r.done && S.t >= r.until) { r.done = true; if (atWar(G, r.a, r.b)) { const w = S.wars.find(w => (w[0] === r.a && w[1] === r.b) || (w[0] === r.b && w[1] === r.a)); const agg = w ? w[0] : r.a; propose(G, r.b === agg ? r.a : r.b, 'sanctions', agg, null, `for defying the Security Council's ceasefire`); } }
  if (S.t % (24 * 7) !== 0) return;
  // weekly, computer nations table resolutions about wars of aggression
  for (const [a, b, t0] of S.wars) {
    const days = (S.t - t0) / 24; const sponsor = (x, y) => W.codes.map((c, i) => i).filter(i => i !== x && i !== y && i !== S.player && S.nations[i].alive && op(G, i, x) < -15).sort((p, q) => nationStrength(G, q) - nationStrength(G, p))[0] ?? y;
    if (days >= 3 && days < 10 && !U.res.some(r => r.kind === 'condemn' && r.a === a && r.t > t0)) propose(G, sponsor(a, b), 'condemn', a, null, `for its attack on ${nm(G, b)}`);
    if (days >= 21 && days < 30 && !U.res.some(r => r.kind === 'ceasefire' && r.a === a && r.b === b && r.t > t0)) propose(G, sponsor(a, b), 'ceasefire', a, b, `to end the war ${nm(G, a)} began against ${nm(G, b)}`);
  }
  // after a war ends, peacekeepers between the former enemies (once per pair)
  for (const l of S.log.slice(-60)) if (l.kind === 'peace' && l.t > S.t - 24 * 7 && l.a != null && l.b != null && !U.res.some(r => r.kind === 'peacekeep' && ((r.a === l.a && r.b === l.b) || (r.a === l.b && r.b === l.a)) && r.t > S.t - 24 * 200)) {
    const w = S.log.find(x => x.kind === 'war' && ((x.a === l.a && x.b === l.b) || (x.a === l.b && x.b === l.a)));
    if (w && l.t - w.t > 24 * 20) propose(G, l.b, 'peacekeep', w.a, w.b, `to keep the peace between ${nm(G, w.a)} and ${nm(G, w.b)}`);
  }
}
// called when a declares war on b: breaking a UN peacekeeping line is an outrage
export function onWar(G, a, b) {
  const { S, W } = G;
  if (guarded(G, a, b)) {
    for (let j = 0; j < W.N; j++) if (j !== a && !allied(G, j, a)) addOp(G, j, a, -20);
    addNews(S, { kind: 'un', a, b, head: `${nm(G, a)} attacks across a UN peacekeeping line`, text: `The attack on ${nm(G, b)} breaks a UN mission. Governments around the world condemn it.` });
    propose(G, b, 'sanctions', a, null, 'for attacking UN peacekeepers');
  }
}

// Table an emergency session only on a verified campaign event. The Assembly
// vote is advisory. A sanctions mandate still needs nine votes and no veto.
export function emergencySession(G,a,b,evidence,decision){
  if(a===b||!G.S.nations[b]?.alive)return;
  const motion=propose(G,b,'condemn',a,null,'over '+evidence);
  if(!motion.ok)return;
  Object.assign(motion.r,{emergency:true,evidence,decision,victim:b});
  consequence(G.S,decision,'UN emergency session opened over '+evidence+'.');
  return motion.r;
}
