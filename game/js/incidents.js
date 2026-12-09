// Intelligence you can't fully trust (no DOM; runs in Node). ROADMAP_STATECRAFT.md Phase 22, DESIGN.md "Incidents".
// Reports of what other nations did (a chemical attack, a missile strike, troops massing, a secret nuclear programme,
// a border clash, an airliner shot down, sabotage) arrive with a confidence level. The truth is stored with each
// incident and comes out later: through an investigation, a leak, or history.
// Truths:
//   real     the accused did it
//   mistake  misidentified: someone else did it, or nothing happened (a source lied, a radar misread)
//   rogue    a disloyal faction of YOUR OWN agencies staged or faked it, without orders, to push you to war
//   foreign  a third country (often a rogue faction in its agencies) staged it to set you against the accused
//   staged   you ordered it yourself: a deliberate false flag
// You can act on a report (war, a limited strike, sanctions, a condemnation), investigate it first (real days and
// political capital, obstructed by the faction that staged it), or set it aside. Acting on a lie is costly when it
// comes out; a false flag of your own that is exposed is catastrophic.
import { addLog, addNews } from './state.js';

const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
// approval changes that last: publicApproval (government.js) adds g.amod, which fades about 10% a week
const bumpApproval = (g, d) => { if (!g) return; g.approval = clamp(g.approval + d); g.amod = Math.max(-40, Math.min(40, (g.amod || 0) + d)); };
const I = G => (G.S.inc ||= { list: [], next: 1 });
const DAY = 24;

export const KINDS = {
  chem: { name: 'Chemical attack', claim: (a, v) => `${a} used chemical weapons against civilians${v ? ` in ${v}` : ''}`, weight: 1.5 },
  missile: { name: 'Missile strike', claim: (a, v) => `${a} fired missiles at ${v || 'a neighbour'}`, weight: 1 },
  mass: { name: 'Troops massing', claim: (a, v) => `${a} is massing troops on the border with ${v || 'its neighbours'}`, weight: 0.6 },
  nuke: { name: 'Secret nuclear programme', claim: a => `${a} is secretly enriching uranium for a bomb`, weight: 1.2 },
  border: { name: 'Border clash', claim: (a, v) => `${a}'s forces killed ${v ? `soldiers of ${v}` : 'soldiers'} in a border clash`, weight: 0.8 },
  shoot: { name: 'Airliner shot down', claim: (a) => `${a} shot down a civilian airliner`, weight: 1.3 },
  terror: { name: 'Sponsoring terror', claim: (a, v) => `${a} was behind the terror attack${v ? ` in ${v}` : ''}`, weight: 1.4 },
  sabotage: { name: 'Sabotage', claim: (a, v) => `${a}'s agents blew up ${v ? `a pipeline in ${v}` : 'an undersea pipeline'}`, weight: 0.9 },
};
export const TRUTHS = { real: 'It was true', mistake: 'A mistake: misidentified or a source that lied', rogue: 'Staged by a rogue faction of our own agencies', foreign: 'Staged by another country to set us against them', staged: 'Our own false flag' };
export const ACTIONS = { war: 'Go to war', strike: 'Limited strike', sanction: 'Sanctions', condemn: 'Condemn' };
const SRC = { foreign: 'Foreign intelligence', military: 'Military intelligence', domestic: 'Domestic security' };

export const incidents = G => I(G).list;
export const incidentOf = (G, id) => I(G).list.find(x => x.id === id);
const gov = (G, i) => G.S.nations[i].gov;
const rogueOf = (G, i) => { const g = gov(G, i); if (!g) return { k: 'foreign', r: 0.05 }; let best = 'foreign'; for (const k of ['foreign', 'military', 'domestic']) if (g.agencies[k].rogue > g.agencies[best].rogue) best = k; return { k: best, r: g.agencies[best].rogue }; };
const hostile = (G, a, b) => G.atWar(a, b) || G.op(a, b) < -25;

// ---- creating incidents ----
// rep: { kind, acc, vic, truth, by, fac } -> incident
export function addIncident(G, rep) {
  const { S } = G; const K = I(G); const g = gov(G, rep.vic); const mil = g?.agencies.military.comp ?? 0.5;
  const base = rep.truth === 'real' ? 0.72 : rep.truth === 'staged' ? 0.8 : 0.58; const noise = (G.rnd() - 0.5) * 0.7 * (1.2 - mil);
  const x = { id: K.next++, t: S.t, kind: rep.kind, acc: rep.acc, vic: rep.vic, near: rep.near ?? true, truth: rep.truth, by: rep.by ?? null, fac: rep.fac ?? null, conf: +clamp(base + noise, 0.15, 0.95).toFixed(2), src: rep.src || SRC[['foreign', 'military', 'domestic'][Math.floor(G.rnd() * 3)]],
    reveal: S.t + DAY * Math.round(120 + G.rnd() * 500), known: false, acted: null, inv: null, found: null, closed: false };
  K.list.push(x); if (K.list.length > 80) K.list.splice(0, K.list.length - 80);
  const claim = claimOf(G, x);
  if (x.vic === S.player || x.truth === 'staged') addNews(S, { kind: 'intel', a: x.vic, b: x.acc, head: `Reports: ${claim}`, text: `${x.src} rates the report ${confWord(x.conf)}.` });
  else addNews(S, { kind: 'intel', a: x.vic, b: x.acc, head: `${nm(G, x.vic)} accuses ${nm(G, x.acc)}`, text: `${nm(G, x.vic)} says ${claim}.` });
  if (x.vic === S.player && x.truth !== 'staged') addLog(S, 'war', `Intelligence report (${confWord(x.conf)} confidence): ${claim}. Act, investigate or set it aside (Incidents tab).`);
  return x;
}
export const confWord = c => c >= 0.75 ? 'high' : c >= 0.5 ? 'moderate' : 'low';
export const claimOf = (G, x) => KINDS[x.kind].claim(nm(G, x.acc), x.vic !== x.acc && x.near !== false ? nm(G, x.vic) : null);

// weekly: new reports for the player, and accusations between other nations
function generate(G) {
  const { S, W } = G; const P = S.player;
  // the player's reports
  const foes = []; for (let j = 0; j < W.N; j++) if (j !== P && S.nations[j].alive && (G.atWar(P, j) || G.op(P, j) < -40)) foes.push(j);
  if (foes.length && G.rnd() < 0.05 + Math.min(0.06, foes.length * 0.008)) {
    const acc = foes[Math.floor(G.rnd() * foes.length)]; const rg = rogueOf(G, P);
    const third = []; for (let j = 0; j < W.N; j++) if (j !== P && j !== acc && S.nations[j].alive && G.op(j, acc) < -30 && G.op(j, P) > -10) third.push(j);
    const pRogue = Math.min(0.3, rg.r * 2.5), pForeign = third.length ? 0.1 : 0, pMistake = 0.2;
    const r = G.rnd(); let truth = 'real', by = acc, fac = null;
    if (r < pRogue) { truth = 'rogue'; by = P; fac = rg.k; } else if (r < pRogue + pForeign) { truth = 'foreign'; by = third[Math.floor(G.rnd() * third.length)]; } else if (r < pRogue + pForeign + pMistake) { truth = 'mistake'; by = null; }
    const near = (G.neighbors?.(P) || []).includes(acc); const kinds = Object.keys(KINDS).filter(k => k !== 'terror' && (k !== 'nuke' || !S.nations[acc].warheads) && (near || (k !== 'border' && k !== 'mass'))); const kind = kinds[Math.floor(G.rnd() * kinds.length)];
    addIncident(G, { kind, acc, vic: P, truth, by, fac, src: fac ? SRC[fac] : null, near });
  }
  // the rest of the world: occasional accusations; a hawkish government may act on them
  if (G.rnd() < 0.25) {
    const pairs = []; for (let a = 0; a < W.N; a++) if (a !== P && S.nations[a].alive) for (const b of G.neighbors?.(a) || []) if (b !== P && S.nations[b]?.alive && hostile(G, a, b)) pairs.push([a, b]);
    if (pairs.length) {
      const [vic, acc] = pairs[Math.floor(G.rnd() * pairs.length)]; const r = G.rnd();
      const truth = r < 0.6 ? 'real' : r < 0.8 ? 'mistake' : r < 0.9 ? 'rogue' : 'foreign'; const kind = ['chem', 'missile', 'mass', 'border', 'shoot', 'sabotage'][Math.floor(G.rnd() * 6)];
      const x = addIncident(G, { kind, acc, vic, truth, by: truth === 'real' ? acc : truth === 'rogue' ? vic : null });
      const sq = S.strat; if (sq) { sq.queue[vic] = Math.max(sq.queue[vic] || 0, 45); sq.queue[acc] = Math.max(sq.queue[acc] || 0, 30); } // both governments rethink at the next strategic review
      const n = S.nations[vic]; const thinking = sq?.plans?.[vic] && S.t - sq.plans[vic].t < 24 * 45; if (!thinking && !G.atWar(vic, acc) && n.lead?.type === 'hawk' && x.conf > 0.55 && G.rnd() < 0.2) { x.acted = 'war'; G.declareWar(vic, acc, `over reports that ${claimOf(G, x)}`); }
    }
  }
}

// ---- acting on a report ----
export function actProblem(G, id, how) { const x = incidentOf(G, id); if (!x || x.closed) return 'Closed'; if (x.acted) return 'Already acted on'; if (!ACTIONS[how]) return 'No such action'; if (how === 'war' && G.atWar(x.vic, x.acc)) return 'Already at war'; if (!G.S.nations[x.acc].alive) return 'They are gone'; return null; }
export function act(G, id, how) {
  const why = actProblem(G, id, how); if (why) return { ok: false, msg: why }; const { S, W } = G; const x = incidentOf(G, id); const P = x.vic; const a = x.acc; x.acted = how; x.actT = S.t;
  const just = x.conf * (x.found === 'real' ? 1.4 : x.found ? 0.3 : 1); // the world believes a well-sourced accusation more
  if (how === 'war') G.declareWar(P, a, `over ${KINDS[x.kind].name.toLowerCase()}`); // the world's reaction depends on how justified it looks (justified(), in declareWar)
  if (how === 'strike') { const n = S.nations[a]; n.stab = Math.max(0, n.stab - 6); n.money -= Math.max(0.2, (G._inc?.[a] || 0) * 3); G.addOp(a, P, -35); for (let j = 0; j < W.N; j++) if (j !== P && j !== a) G.addOp(j, P, Math.round(-3 + 3 * just)); }
  if (how === 'sanction') G.sanction?.(P, a);
  if (how === 'condemn') for (let j = 0; j < W.N; j++) if (j !== P && j !== a) G.addOp(j, a, -Math.round(4 * just));
  const msg = `${ACTIONS[how]}: ${nm(G, a)} answers for ${KINDS[x.kind].name.toLowerCase()}.`;
  addNews(S, { kind: how === 'war' ? 'war' : 'diplo', a: P, b: a, head: `${nm(G, P)} retaliates against ${nm(G, a)}`, text: `Citing ${KINDS[x.kind].name.toLowerCase()}, ${nm(G, P)} announced ${ACTIONS[how].toLowerCase()}.` });
  if (x.truth === 'rogue' && x.fac) { const g = gov(G, P); if (g) g.agencies[x.fac].rogue = Math.min(0.6, g.agencies[x.fac].rogue + 0.03); } // it worked: the faction is emboldened
  return { ok: true, msg };
}
export function dismiss(G, id) { const x = incidentOf(G, id); if (!x || x.closed) return { ok: false, msg: 'Closed' }; x.closed = true; x.dismissed = true; return { ok: true, msg: 'Set aside. The truth may still come out.' }; }

// ---- investigations ----
export function invProblem(G, id) { const x = incidentOf(G, id); if (!x) return 'No such incident'; if (x.inv) return x.inv.until > G.S.t ? 'Already under investigation' : 'Already investigated'; if (x.known) return 'The truth is out'; if (x.truth === 'staged') return 'You know what happened'; if (G.S.nations[x.vic].money < 0.5) return 'Needs $0.5B'; return null; }
export function investigate(G, id) {
  const why = invProblem(G, id); if (why) return { ok: false, msg: why }; const { S } = G; const x = incidentOf(G, id); const P = x.vic; const g = gov(G, P);
  S.nations[P].money -= 0.5; if (g) bumpApproval(g, -(2)); // political capital
  let days = 20 + Math.round(G.rnd() * 25); let obst = false;
  if (x.truth === 'rogue' && g) { const a = g.agencies[x.fac]; if (G.rnd() < 0.3 + (60 - a.loy) / 100 + a.rogue) { obst = true; days += 30; } } // the faction that staged it gets in the way
  if (x.truth === 'foreign' && G.rnd() < 0.4) { obst = true; days += 15; }
  x.inv = { t: S.t, until: S.t + DAY * days, obst };
  return { ok: true, msg: `Inquiry opened: about ${days} days.${obst ? '' : ''}` };
}
function finding(G, x) {
  // what the inquiry concludes: usually right; obstructed inquiries can be steered to the wrong answer
  const comp = gov(G, x.vic)?.agencies.domestic.comp ?? 0.5; const wrong = (x.inv.obst ? 0.35 : 0.08) + (0.6 - comp) * 0.2;
  if (G.rnd() < wrong) return x.truth === 'real' ? 'mistake' : 'real';
  return x.truth;
}

// ---- deliberate false flags ----
export const FF_AGENCIES = { foreign: 'Foreign intelligence', military: 'Military intelligence', domestic: 'Domestic security' };
export function ffRisk(G, i, ag) { const a = gov(G, i)?.agencies[ag]; if (!a) return 0.05; const many = { foreign: 1, military: 1.4, domestic: 1.2 }[ag]; return clamp(0.012 * many * (1.6 - a.comp) * (1.5 - a.loy / 100) * (1 + a.rogue * 5) * (1 + (G.S.media?.nat[i]?.free ?? 50) / 100), 0.004, 0.12); }
export function ffProblem(G, i, t, kind, ag) { const { S } = G; if (t === i || !S.nations[t]?.alive) return 'Choose a target'; if (!KINDS[kind]) return 'Choose what to stage'; if (!FF_AGENCIES[ag]) return 'Choose an agency'; if (S.nations[i].money < 2) return 'Needs $2B'; if (I(G).list.some(x => x.truth === 'staged' && x.by === i && !x.known && S.t - x.t < DAY * 60)) return 'One staged incident at a time (60 days)'; return null; }
export function stageFalseFlag(G, i, t, kind, ag) {
  const why = ffProblem(G, i, t, kind, ag); if (why) return { ok: false, msg: why }; const { S, W } = G; S.nations[i].money -= 2;
  const x = addIncident(G, { kind, acc: t, vic: i, truth: 'staged', by: i, fac: ag, src: FF_AGENCIES[ag] }); x.cb = S.t + DAY * 60; x.risk = ffRisk(G, i, ag);
  // it works, for now: the world believes it in proportion to how plausible it is
  const pl = x.conf; for (let j = 0; j < W.N; j++) if (j !== i && j !== t) G.addOp(j, t, -Math.round(10 * pl)); G.addOp(t, i, -15);
  const g = gov(G, i); if (g) { bumpApproval(g, (6)); g.blocs.military = clamp(g.blocs.military + 4); }
  return { ok: true, msg: `Done. The world now reads that ${claimOf(G, x)}. For 60 days a war against ${nm(G, t)} will look justified. Chance of exposure about ${Math.round(x.risk * 100)}% a week.` };
}
// a staged or reported incident makes a war look justified for a while
export function justified(G, a, b) { return I(G).list.some(x => x.vic === a && x.acc === b && !x.known && (x.cb ? x.cb > G.S.t : G.S.t - x.t < DAY * 60) && x.conf >= 0.5); }

// ---- the truth comes out ----
function reveal(G, x, how) {
  const { S, W } = G; if (x.known) return; x.known = true; x.closed = true; x.how = how; const P = x.vic; const g = gov(G, P); const mine = P === S.player;
  const claim = claimOf(G, x);
  if (x.truth === 'staged') {
    // catastrophic: legitimacy collapses, allies leave, a tribunal or regime change
    if (g) { g.legit = Math.max(0, g.legit - 30); bumpApproval(g, -(25)); g.blocs.military = clamp(g.blocs.military - 10); g.blocs.media = clamp(g.blocs.media - 20); }
    for (let j = 0; j < W.N; j++) if (j !== P) G.addOp(j, P, j === x.acc ? -60 : -30);
    for (const t of [...S.treaties]) if (t.type === 'alliance' && (t.a === P || t.b === P) && G.rnd() < 0.6) G.cancelTreaty?.(t.a === P ? t.b : t.a, P, 'alliance');
    G.makePeace?.(P, x.acc);
    const n = S.nations[P]; n.stab = Math.max(0, n.stab - 20);
    if (g?.regime === 'democracy' || g?.regime === 'hybrid') { if (n.lead) n.lead.elect = Math.min(n.lead.elect ?? Infinity, S.t + DAY * 45); n.tribunal = S.t; }
    else if (G.rnd() < 0.35) G.coup?.(P);
    addNews(S, { kind: 'intel', a: P, b: x.acc, head: `${nm(G, P)} staged the "${KINDS[x.kind].name.toLowerCase()}" it blamed on ${nm(G, x.acc)}`, text: `${how}. Allies are distancing themselves; there are calls for a tribunal.` });
    if (mine) addLog(S, 'war', `EXPOSED: our false flag against ${nm(G, x.acc)} (${how.toLowerCase()}). Legitimacy −30, approval −25, the world turns on us. ${g?.regime === 'democracy' ? 'A snap election is called.' : 'The officers are talking about a coup.'}`);
    return;
  }
  const lie = x.truth !== 'real';
  if (lie && x.acted && (x.acted === 'war' || x.acted === 'strike')) {
    const hit = x.found === 'real' ? 0.6 : x.found && x.found !== 'real' ? 1.5 : 1; // you were told and went ahead anyway
    if (g) { g.legit = Math.max(0, g.legit - Math.round(12 * hit)); bumpApproval(g, -(Math.round(14 * hit))); }
    for (let j = 0; j < W.N; j++) if (j !== P) G.addOp(j, P, j === x.acc ? -20 : S.nations[j].gov?.regime === 'democracy' ? -12 : -6);
    if (x.truth === 'foreign' && x.by != null) { G.addOp(P, x.by, -40); G.addOp(x.acc, x.by, -40); }
    addNews(S, { kind: 'intel', a: P, b: x.acc, head: `The case for ${nm(G, P)}'s ${x.acted === 'war' ? 'war' : 'strike'} on ${nm(G, x.acc)} was false`, text: `${how}: ${TRUTHS[x.truth].replace('our own', `${nm(G, P)}'s own`).replace('us', nm(G, P))}${x.truth === 'foreign' && x.by != null ? ` (${nm(G, x.by)})` : ''}.` });
    if (mine) addLog(S, 'war', `${how}: the report that ${claim} was false (${TRUTHS[x.truth].toLowerCase()}${x.truth === 'foreign' && x.by != null ? `: ${nm(G, x.by)}` : ''}). We acted on it: legitimacy and approval fall, the world is angry.`);
  } else if (lie) {
    if (x.truth === 'foreign' && x.by != null) { G.addOp(P, x.by, -25); G.addOp(x.acc, x.by, -25); }
    addNews(S, { kind: 'intel', a: P, b: x.acc, head: `${KINDS[x.kind].name} blamed on ${nm(G, x.acc)} was not what it seemed`, text: `${how}: ${TRUTHS[x.truth].replace('our own', `${nm(G, P)}'s own`).replace('us', nm(G, P))}${x.truth === 'foreign' && x.by != null ? ` (${nm(G, x.by)})` : ''}.` });
    if (mine) addLog(S, 'diplo', `${how}: the report that ${claim} was false (${TRUTHS[x.truth].toLowerCase()}${x.truth === 'foreign' && x.by != null ? `: ${nm(G, x.by)}` : ''}).${x.acted ? '' : ' We were right not to act.'}`);
    if (mine && !x.acted && g) bumpApproval(g, (3));
  } else {
    if (!x.acted && g) g.blocs.military = clamp(g.blocs.military - 3);
    if (mine) addLog(S, 'diplo', `${how}: the report that ${claim} was true.`);
    for (let j = 0; j < W.N; j++) if (j !== x.acc) G.addOp(j, x.acc, -5);
    // proven atrocities and state sponsorship of terror bring sanctions from the democracies
    if (['chem', 'terror', 'shoot'].includes(x.kind)) { let k = 0; for (let j = 0; j < W.N && k < 4; j++) if (j !== x.acc && j !== S.player && S.nations[j].alive && S.nations[j].gov?.regime === 'democracy' && G.op(j, x.acc) < 20 && !(S.sanctions || []).some(s => s[0] === j && s[1] === x.acc)) { G.sanction?.(j, x.acc); k++; } }
  }
}

// ---- weekly ----
export function weeklyIncidents(G) {
  const { S } = G; generate(G);
  for (const x of I(G).list) {
    if (x.known) continue; const P = x.vic; const g = gov(G, P);
    // investigations conclude
    if (x.inv && !x.inv.done && x.inv.until <= S.t) {
      x.inv.done = true; x.found = finding(G, x);
      if (P === S.player) addLog(S, 'diplo', `Inquiry into "${KINDS[x.kind].name.toLowerCase()}" (${nm(G, x.acc)}): ${x.found === 'real' ? 'the report is sound.' : TRUTHS[x.found] + (x.found === 'foreign' && x.by != null ? ` (${nm(G, x.by)})` : '') + '.'}${x.found === 'rogue' ? ` The trail leads to ${FF_AGENCIES[x.fac] || 'our agencies'}: consider a purge (Government tab).` : ''}`);
      if (x.found === x.truth && x.truth !== 'real' && (x.acted || G.rnd() < 0.5)) reveal(G, x, 'An official inquiry');
      continue;
    }
    // staged incidents: exposure each week
    if (x.truth === 'staged') { const risk = x.risk ?? ffRisk(G, P, x.fac); if (G.rnd() < risk + (G.S.nations[x.acc]?.gov?.agencies.foreign.comp ?? 0.5) * 0.01) { reveal(G, x, G.rnd() < 0.5 ? 'A whistleblower inside the operation' : `${nm(G, x.acc)}'s investigators`); continue; } }
    // leaks: officers who disagree talk to the press (more under a free press and disloyal ministers)
    if (x.truth !== 'real' && x.truth !== 'staged') { const free = (S.media?.nat[P]?.free ?? 50) / 100; const disl = g ? Object.values(g.cabinet).filter(m => m && m.loy < 35).length : 0; if (G.rnd() < 0.01 + free * 0.015 + disl * 0.006) { reveal(G, x, 'A leak to the press'); continue; } }
    if (S.t >= x.reveal) reveal(G, x, 'Historians and declassified files');
  }
}
export function incidentBrief(G) {
  const { S } = G; const P = S.player; const out = [];
  for (const x of I(G).list) if (x.vic === P && !x.closed && !x.acted && S.t - x.t < DAY * 14 && x.truth !== 'staged') out.push({ cat: 'intel', conf: confWord(x.conf), src: x.src, text: `Report: ${claimOf(G, x)}. Act, investigate or set it aside (Incidents tab).` });
  for (const x of I(G).list) if (x.vic === P && x.inv && !x.inv.done && x.inv.obst && S.t - x.inv.t < DAY * 8) out.push({ cat: 'home', conf: 'low', src: 'Inquiry chair', text: `The inquiry into ${KINDS[x.kind].name.toLowerCase()} is being obstructed: files are missing and witnesses won't talk.` });
  return out;
}
