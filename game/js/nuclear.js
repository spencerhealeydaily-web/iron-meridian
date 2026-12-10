// Nuclear strategy (no DOM; runs in Node). DESIGN.md "Nuclear strategy".
// Doctrine: every nuclear power declares how it would use its weapons, and the world reads it.
//  - nfu  (no first use): it will never strike first. Neighbours fear it less; the world trusts it more
//  - flex (flexible response): it keeps the option to strike first if losing badly
//  - low  (launch on warning): it fires back as soon as missiles are detected, before they land. The
//         strongest deterrent, but a false alarm can start a nuclear war
import { addLog, addNews, getB } from './state.js';

export const DOCTRINES = {
  nfu: { name: 'No first use', desc: 'We will never use nuclear weapons first. Others fear us less and trust us more; a conventional attack on us is less risky for them.' },
  flex: { name: 'Flexible response', desc: 'We may use nuclear weapons first if our survival is at stake. Deters attack on us; the world is wary.' },
  low: { name: 'Launch on warning', desc: 'We retaliate the moment an attack is detected, before it lands. The strongest deterrent, but a false alarm can start a nuclear war.' },
};
const START = { CHN: 'nfu', IND: 'nfu', USA: 'flex', RUS: 'flex', GBR: 'flex', FRA: 'flex', PAK: 'flex', ISR: 'flex', PRK: 'low' };
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';

export function initDoctrine(G) { const { S, W } = G; S.nations.forEach((n, i) => { if (!n.doc) n.doc = START[W.codes[i]] || 'flex'; }); S.nukeUsers ||= []; }
export const doctrineOf = (G, i) => G.S.nations[i].doc || 'flex';
export const usedNukes = (G, i) => (G.S.nukeUsers || []).includes(i);

export function setDoctrine(G, i, d) {
  const { S, W } = G; const n = S.nations[i]; if (!DOCTRINES[d]) return { ok: false, msg: 'Unknown doctrine' };
  if (n.doc === d) return { ok: false, msg: 'Already our doctrine' };
  if (n.docT && S.t - n.docT < 24 * 180) return { ok: false, msg: `Doctrine can change again ${Math.ceil((n.docT + 24 * 180 - S.t) / 24)} days from now` };
  const was = n.doc; n.doc = d; n.docT = S.t;
  const shift = d === 'nfu' ? 6 : d === 'low' ? -6 : was === 'nfu' ? -4 : 0;
  if (shift) for (let j = 0; j < W.N; j++) if (j !== i) S.op[j * W.N + i] = Math.max(-100, Math.min(100, S.op[j * W.N + i] + shift));
  addNews(S, { kind: 'nuclear', a: i, head: `${nm(G, i)} adopts a "${DOCTRINES[d].name.toLowerCase()}" nuclear doctrine`, text: DOCTRINES[d].desc.replace(/We |we |our |us /g, m => ({ 'We ': 'It ', 'we ': 'it ', 'our ': 'its ', 'us ': 'it ' })[m]) });
  return { ok: true, msg: `Nuclear doctrine: ${DOCTRINES[d].name}` };
}
// may nation a strike first at b? (no-first-use forbids it unless b has used nuclear weapons)
export function firstUseBlocked(G, a, b) { return doctrineOf(G, a) === 'nfu' && !usedNukes(G, b) ? `Your doctrine is no first use: ${nm(G, b)} has not used nuclear weapons. Change doctrine first (Nuclear tab).` : null; }
// how much a nuclear-armed target deters an attack (0 none .. 1 total), as the attacker reads its doctrine
export function deterrence(G, attacker, target) {
  const { S } = G; const t = S.nations[target], a = S.nations[attacker]; if (!(t.warheads > 0)) return 0;
  const d = doctrineOf(G, target); let base = d === 'low' ? 1 : d === 'flex' ? 0.9 : 0.5;
  if (secondStrike(G, target) < 5) base *= 0.6; // an arsenal that would not survive a first strike deters less
  return a.warheads > t.warheads * 2 ? base * 0.6 : base; // a much bigger arsenal emboldens
}
export function noteUse(G, a) { const S = G.S; (S.nukeUsers ||= []); if (!S.nukeUsers.includes(a)) S.nukeUsers.push(a); }

// ---------- early warning ----------
// chance that a nation detects a launch against it in time
export function detection(G, b) { const up = !(G.S.spaceDown?.[b] > G.S.t); return Math.min(0.98, 0.3 + (G.hasT(b, 'ew1') ? 0.4 : 0) + (G.hasT(b, 'ews') && up ? 0.25 : 0) + (G.hasT(b, 'space1') && up ? 0.1 : 0)); }
// a nuclear rival: someone nuclear-armed this nation has very bad relations with (or is at war with)
function rival(G, i) { const { S, W } = G; let best = null, bo = -40; for (let j = 0; j < W.N; j++) { if (j === i || !(S.nations[j].warheads > 0)) continue; const o = G.atWar(i, j) ? -100 : S.op[i * W.N + j]; if (o < bo) { bo = o; best = j; } } return best; }
// weekly: false alarms at nuclear powers facing a nuclear rival. Under launch on warning, one can start a war.
export function weeklyAlarms(G, ctx) {
  const { S, W } = G;
  for (let i = 0; i < W.N; i++) {
    const n = S.nations[i]; if (!n.alive || !(n.warheads > 0)) continue; const r = rival(G, i); if (r == null) continue;
    const p = 0.006 * (G.hasT(i, 'ew1') ? 1.3 : 1) * (G.hasT(i, 'ews') ? 0.6 : 1); // more sensors, more alarms; satellites filter many out
    if (G.rnd() >= p) continue;
    if (i === S.player) { S.alarm = { from: r, t: S.t, n: 2 + Math.floor(G.rnd() * 8), sats: G.hasT(i, 'ews'), due: S.t + 2 }; ctx.emit({ type: 'alarm', from: r }); addLog(S, 'nuke', `EARLY WARNING: possible missile launch detected from ${nm(G, r)}. Decide now: retaliate or wait.`, { a: r }); continue; }
    const mistake = doctrineOf(G, i) === 'low' && G.rnd() < (G.hasT(i, 'ews') ? 0.1 : 0.3);
    if (mistake) { addNews(S, { kind: 'nuclear', a: i, b: r, head: `${nm(G, i)} launches on a false alarm`, text: `A faulty early-warning report led ${nm(G, i)} to fire nuclear missiles at ${nm(G, r)}.` }); ctx.mistake(i, r); }
    else addNews(S, { kind: 'nuclear', a: i, b: r, head: `False alarm at ${nm(G, i)}'s early-warning centre`, text: `${nm(G, i)}'s forces briefly went on alert after sensors reported a launch from ${nm(G, r)}. Officers judged it a false alarm and stood down.` });
  }
}
// the player's answer to an alarm: 'fire' or 'wait'. Under launch on warning with no answer, forces fire on their own
export function resolveAlarm(G, choice, ctx) {
  const { S } = G; const A = S.alarm; if (!A) return { ok: false, msg: 'No alarm' }; S.alarm = null;
  if (choice === 'fire') { const r = ctx.fire(A.from); addNews(S, { kind: 'nuclear', a: S.player, b: A.from, head: `${nm(G, S.player)} fires on a false alarm`, text: `Responding to an early-warning report that turned out to be false, ${nm(G, S.player)} launched nuclear missiles at ${nm(G, A.from)}.` }); return { ok: true, msg: 'Missiles away. There was no attack: it was a false alarm.', r }; }
  addLog(S, 'nuke', `It was a false alarm: no missiles were coming from ${nm(G, A.from)}. Forces stood down.`); return { ok: true, msg: 'Stood down. It was a false alarm.' };
}
export function alarmTick(G, ctx) { const A = G.S.alarm; if (A && G.S.t >= A.due) { if (doctrineOf(G, G.S.player) === 'low' && !A.held) { // the security commander's hold overrides launch on warning
     addLog(G.S, 'nuke', 'Launch on warning: with no order to stand down, your forces fired.'); resolveAlarm(G, 'fire', ctx); } else resolveAlarm(G, 'wait', ctx); } }

// ---------- second-strike survivability ----------
// Warheads are based at sea (missile submarines on patrol), on road-mobile launchers, in silos, or stored.
// A first strike destroys silos (unless hardened) and stored weapons; submarines at sea and mobile launchers
// mostly survive. The warheads that would survive are the nation's secure second strike.
export const SURVIVE = { sea: 0.95, mobile: 0.8, silo: 0.25, stored: 0.1 };
export function basing(G, i) {
  const { S, W } = G; const n = S.nations[i]; let left = Math.max(0, n.warheads || 0); const out = { sea: 0, mobile: 0, silo: 0, stored: 0 };
  let silos = 0; for (let p = 0; p < W.P; p++) if (S.prov.o[p] === i) silos += getB(S, p, 'silo') || 0;
  const subsAtSea = G.hasT(i, 'slbm') ? S.armies.filter(a => a.o === i && a.loc >= W.P).reduce((t, a) => t + a.u.filter(u => u.t === 'sub').length, 0) : 0;
  const caps = { sea: subsAtSea * 16, mobile: G.hasT(i, 'mobile1') ? 40 + Math.round(W.coreProvs[i].length * 2) : 0, silo: silos * 20 + (G.hasT(i, 'icbm') ? 30 : 0) };
  for (const k of ['sea', 'mobile', 'silo']) { const x = Math.min(left, caps[k]); out[k] = x; left -= x; }
  out.stored = left; out.caps = caps; return out;
}
export function siloSurvival(G, i) { return SURVIVE.silo + (G.hasT(i, 'hard1') ? 0.35 : 0); }
export function secondStrike(G, i) { const b = basing(G, i); return Math.round(b.sea * SURVIVE.sea + b.mobile * SURVIVE.mobile + b.silo * siloSurvival(G, i) + b.stored * SURVIVE.stored); }
// counterforce: warheads destroyed on the ground when nation `to`'s province p is hit by `hits` warheads
export function counterforce(G, to, p, hits) {
  const { S } = G; const n = S.nations[to]; if (!(n.warheads > 0) || !hits) return 0; const b = basing(G, to); let lost = 0;
  if ((getB(S, p, 'silo') || 0) > 0 || p === n.cap) lost += Math.min(b.silo, Math.round(hits * 12 * (1 - siloSurvival(G, to)) / (1 - SURVIVE.silo)));
  if (p === n.cap) lost += Math.min(b.stored, hits * 25);
  lost = Math.min(n.warheads, lost); n.warheads -= lost; return lost;
}

// ---------- escalation ladder ----------
// Each pair of nations climbs rungs: 0 conventional war, 1 nuclear alert, 2 tactical use on forces,
// 3 strategic strikes on military targets, 4 strikes on cities. Computer leaders answer at a rung of their
// choosing: tit for tat by default, harder for hawks and launch-on-warning states, softer for doves who may
// sue for peace instead. When Claude plays them, their leaders decide (decided as the player gives the order).
export const RUNGS = ['Conventional war', 'Nuclear alert', 'Tactical nuclear use', 'Strategic strikes on military targets', 'Strikes on cities'];
const ek = (a, b) => (a < b ? a + ':' + b : b + ':' + a);
export const escLevel = (G, a, b) => G.S.esc?.[ek(a, b)] || 0;
export function raise(G, a, b, lvl) { const S = G.S; S.esc ||= {}; const k = ek(a, b); if (lvl > (S.esc[k] || 0)) { S.esc[k] = lvl; addNews(S, { kind: 'nuclear', a, b, head: `Escalation: ${RUNGS[lvl].toLowerCase()} between ${nm(G, a)} and ${nm(G, b)}`, text: `The confrontation between ${nm(G, a)} and ${nm(G, b)} has reached a new rung: ${RUNGS[lvl].toLowerCase()}.` }); } }
// the rung a strike on province p represents
export function rungOf(G, to, p, yld) { const { S } = G; if (yld === 'tactical') return 2; return S.prov.pop[p] > 1.5e6 || S.nations[to].cap === p ? 4 : 3; }
// a computer leader's answer to a strike by `attacker` at rung `lvl`: 'none' | 'tactical' | 'military' | 'cities' | 'peace'
export function ruleResponse(G, who, attacker, lvl, lead) {
  const d = doctrineOf(G, who); let r = lvl; // tit for tat
  if (lead === 'hawk' || d === 'low') r = Math.min(4, lvl + 1);
  if (lead === 'dove' && G.rnd() < 0.5) return 'peace';
  if (secondStrike(G, who) < 3 && G.S.nations[attacker].warheads > G.S.nations[who].warheads * 5 && G.rnd() < 0.6) return 'peace'; // outgunned: seek terms
  return r <= 2 ? 'tactical' : r === 3 ? 'military' : 'cities';
}
// Claude's plan for a leader, if fresh (set by claude.js escalationPlans when the player orders a strike)
export function plannedResponse(G, who) { const p = G.S.escPlan?.[who]; return p && G.S.t - p.t <= 24 ? p : null; }

// ---------- nuclear winter ----------
// Cities burning after strategic strikes put soot into the stratosphere (S.nw). Past 20, harvests fail and
// economies everywhere shrink; it takes years to clear.
export const NW_START = 20;
export function addSoot(G, p, hits, yld) { const S = G.S; const before = S.nw || 0; S.nw = before + (yld === 'tactical' ? 0.1 : S.prov.pop[p] > 1e6 ? 1 : 0.4) * hits; announce(G, before, S.nw); }
export function winterFactor(G) { const x = (G.S.nw || 0) - NW_START; return x > 0 ? Math.max(0.4, 1 - x / 150) : 1; }
export function winterStab(G) { const x = (G.S.nw || 0) - NW_START; return x > 0 ? -Math.min(15, Math.round(x / 5)) : 0; }
function announce(G, a, b) {
  const S = G.S; for (const [t, head, text] of [[NW_START, 'Nuclear winter: the skies darken', 'Smoke from burning cities is spreading through the upper atmosphere. Temperatures are falling and harvests are failing worldwide.'], [60, 'Nuclear winter deepens', 'Crops fail across the northern hemisphere. Economies everywhere are contracting sharply.'], [120, 'A global famine', 'The world economy has collapsed to a fraction of its size. It will take years to recover.']])
    if (a < t && b >= t) { addNews(S, { kind: 'nuclear', head, text }); addLog(S, 'nuke', `${head}: ${text}`); }
}
export function winterDaily(G) { const S = G.S; if (S.nw) { S.nw = Math.max(0, S.nw * 0.997 - 0.005); if (S.nw < 0.01) S.nw = 0; } }

// ---------- non-proliferation ----------
// Most nations are in the NPT. A member that starts a nuclear program does it in secret: IAEA inspections every
// 90 days, and foreign spies with a deep network, may uncover it. A discovered program (or leaving the NPT)
// brings world condemnation and a UN sanctions vote. Computer nations under threat sometimes try it too;
// a program that survives about 18 months tests a bomb.
const NON_NPT = ['IND', 'PAK', 'ISR', 'PRK'];
export function initNPT(G) { const { S, W } = G; S.nations.forEach((n, i) => { if (n.npt == null) n.npt = !NON_NPT.includes(W.codes[i]); }); }
export const secretProgram = (G, i) => !!G.S.nations[i].prog?.secret;
// called when a nation acquires the Nuclear Program technology
export function startProgram(G, i, ctx) {
  const { S, W } = G; const n = S.nations[i]; n.prog = { t: S.t, secret: !!n.npt };
  if (!n.npt) { for (let j = 0; j < W.N; j++) if (j !== i && S.nations[j].tier <= 2) S.op[j * W.N + i] = Math.max(-100, S.op[j * W.N + i] - 15); addNews(S, { kind: 'nuclear', a: i, head: `${nm(G, i)} starts a nuclear weapons program`, text: `${nm(G, i)}, outside the NPT, has begun enriching uranium for weapons.` }); ctx?.sanction?.(i, 'for its nuclear weapons program'); }
  else if (i === S.player) addLog(S, 'diplo', 'Your nuclear program is secret: as an NPT member, IAEA inspections every 90 days and foreign spies may uncover it. Leaving the NPT makes it public.');
}
function expose(G, i, by, how, ctx) {
  const { S, W } = G; const n = S.nations[i]; n.prog.secret = false;
  for (let j = 0; j < W.N; j++) if (j !== i) S.op[j * W.N + i] = Math.max(-100, S.op[j * W.N + i] - 20);
  addNews(S, { kind: 'nuclear', a: i, b: by, head: `${how}: secret nuclear program in ${nm(G, i)}`, text: `${nm(G, i)} has been running an undeclared weapons program while a member of the NPT.` });
  if (i === S.player) addLog(S, 'diplo', `${how} has exposed your secret nuclear program. The world condemns you; a UN sanctions vote is coming.`);
  ctx?.sanction?.(i, 'for its secret nuclear weapons program', by);
}
export function leaveNPT(G, i, ctx) {
  const { S, W } = G; const n = S.nations[i]; if (!n.npt) return { ok: false, msg: 'Not an NPT member' };
  n.npt = false; for (let j = 0; j < W.N; j++) if (j !== i) S.op[j * W.N + i] = Math.max(-100, S.op[j * W.N + i] - 10);
  addNews(S, { kind: 'nuclear', a: i, head: `${nm(G, i)} withdraws from the NPT`, text: `${nm(G, i)} has left the Non-Proliferation Treaty, alarming its neighbours.` });
  if (n.prog?.secret) { n.prog.secret = false; ctx?.sanction?.(i, 'after leaving the NPT to build nuclear weapons'); }
  return { ok: true, msg: 'You have left the NPT' };
}
// weekly: inspections, spies, AI programs, and programs that reach a test
export function weeklyNonProlif(G, ctx) {
  const { S, W } = G;
  for (let i = 0; i < W.N; i++) {
    const n = S.nations[i]; if (!n.alive) continue;
    if (n.prog?.secret) {
      if (S.t - (n.prog.insp ?? n.prog.t) >= 24 * 90) { n.prog.insp = S.t; if (G.rnd() < 0.25 + (n.uranium > 50 ? 0.25 : 0)) { expose(G, i, null, 'IAEA inspectors', ctx); continue; } }
      for (let j = 0; j < W.N; j++) if (j !== i && (S.spy?.net?.[j + ':' + i] || 0) >= 50 && G.rnd() < 0.2) { expose(G, i, j, `${nm(G, j)}'s intelligence service`, ctx); break; }
    }
    // computer programs: a threatened, unarmed nation may try; a program that lasts 18 months tests a bomb
    if (i !== S.player && n.prog && !n.techs.includes('nuke2') && S.t - n.prog.t > 24 * 540) {
      n.techs.push('nuke2'); n.warheads = Math.max(n.warheads || 0, 3); n.prog.secret = false;
      addNews(S, { kind: 'nuclear', a: i, head: `${nm(G, i)} tests a nuclear weapon`, text: `Seismic stations detected an underground nuclear test in ${nm(G, i)}. It is now a nuclear power.` });
      for (let j = 0; j < W.N; j++) if (j !== i) S.op[j * W.N + i] = Math.max(-100, S.op[j * W.N + i] - 10);
    }
    if (i !== S.player && !n.prog && !(n.warheads > 0) && n.tier <= 3 && n.money > 30 && G.rnd() < 0.002) {
      const threat = W.codes.some((c, j) => S.nations[j].warheads > 0 && (G.atWar(i, j) || S.op[i * W.N + j] < -50));
      if (threat && (n.lead?.type === 'hawk' || G.rnd() < 0.3)) { if (!n.techs.includes('nuke1')) n.techs.push('nuke1'); startProgram(G, i, ctx); }
    }
  }
}

// ---------- arms control ----------
// Two nuclear powers can sign an arms cap (freeze at today's arsenals) or an arms reduction (cut 30% over the
// next months). Production stops at the cap; cuts dismantle warheads (saving their upkeep). Every 60 days
// inspectors verify: a side caught over its cap (computer hawks sometimes cheat) breaks the treaty.
export const ARMS = { arms_cap: 'Arms cap (freeze arsenals)', arms_cut: 'Arms reduction (−30%)' };
export const armsOf = (G, i) => (G.S.arms || []).filter(t => t.a === i || t.b === i);
export const capOf = (G, i) => { const t = armsOf(G, i); if (!t.length) return Infinity; return Math.min(...t.map(x => x.a === i ? x.capA : x.capB)); };
export function armsProblem(G, a, b, k) { const { S } = G; if (!(S.nations[a].warheads > 0 && S.nations[b].warheads > 0)) return 'Both sides need nuclear weapons'; if ((S.arms || []).some(t => (t.a === a && t.b === b) || (t.a === b && t.b === a))) return 'You already have an arms control treaty'; return null; }
export function signArms(G, a, b, k) {
  const { S, W } = G; const f = k === 'arms_cut' ? 0.7 : 1; const t = { a, b, k, capA: Math.floor(S.nations[a].warheads * f), capB: Math.floor(S.nations[b].warheads * f), t: S.t, next: S.t + 24 * 60 };
  (S.arms ||= []).push(t); for (let j = 0; j < W.N; j++) for (const x of [a, b]) if (j !== x) S.op[j * W.N + x] = Math.min(100, S.op[j * W.N + x] + 3);
  addNews(S, { kind: 'nuclear', a, b, head: `${nm(G, a)} and ${nm(G, b)} sign an ${k === 'arms_cut' ? 'arms reduction' : 'arms control'} treaty`, text: k === 'arms_cut' ? `Both will cut their arsenals by 30%, to ${t.capA} and ${t.capB} warheads, under inspection.` : `Both freeze their arsenals at ${t.capA} and ${t.capB} warheads, under inspection.` });
}
// daily: dismantling toward the caps, inspections, cheating
export function armsDaily(G) {
  const { S, W } = G; if (!S.arms?.length) return;
  for (const t of [...S.arms]) {
    for (const [x, cap] of [[t.a, t.capA], [t.b, t.capB]]) { const n = S.nations[x]; if (n.warheads > cap && !n._cheat) n.warheads = Math.max(cap, n.warheads - Math.max(1, Math.ceil(n.warheads * 0.01))); }
    if (S.t < t.next) continue; t.next = S.t + 24 * 60;
    for (const x of [t.a, t.b]) if (x !== S.player && S.nations[x].lead?.type === 'hawk' && S.op[x * W.N + (x === t.a ? t.b : t.a)] < 0 && G.rnd() < 0.3) { S.nations[x].warheads += 5; S.nations[x]._cheat = true; }
    const caught = [t.a, t.b].find(x => S.nations[x].warheads > (x === t.a ? t.capA : t.capB) + 2 && G.rnd() < 0.7);
    if (caught != null) {
      const other = caught === t.a ? t.b : t.a; S.arms = S.arms.filter(x => x !== t); S.nations[caught]._cheat = false;
      S.op[other * W.N + caught] = Math.max(-100, S.op[other * W.N + caught] - 25);
      addNews(S, { kind: 'nuclear', a: other, b: caught, head: `Inspectors catch ${nm(G, caught)} cheating; arms treaty collapses`, text: `Verification found ${nm(G, caught)} over its agreed cap. ${nm(G, other)} has torn up the treaty.` });
      if (caught === S.player || other === S.player) addLog(S, 'nuke', `The arms treaty between ${nm(G, t.a)} and ${nm(G, t.b)} has collapsed after inspectors found ${nm(G, caught)} over its cap.`);
    }
  }
}
