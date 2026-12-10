// AI-to-AI diplomacy and world news (no DOM; runs in Node). DESIGN.md "Diplomacy".
// Every week: opinions between computer nations move with shared enemies and wars on friends; alliance blocs
// form against common threats, take in new members, and break when members fall out or fight each other;
// strong nations make demands of weak neighbours; governments send each other public messages. All of it
// goes into S.news, the world news feed the player reads (and can ask Claude to brief them on).
import { NATO, CSTO, EU } from './data.js';
import { addNews } from './state.js';
import { op, addOp, atWar, allied, hasTreaty, addTreaty, cancelTreaty, enemiesOf, nationStrength, gift, nm, fmtB, dailyIncome } from './sim.js';
import { neighborsOf } from './ai.js';
import { trait, leaderOf } from './personality.js';

const MAJOR = new Set(['USA', 'CHN', 'RUS', 'IND', 'GBR', 'FRA', 'DEU', 'JPN', 'BRA', 'TUR', 'IRN', 'SAU', 'ISR', 'PAK', 'KOR', 'PRK', 'UKR', 'POL', 'EGY', 'IDN']);
export const isMajor = (G, i) => MAJOR.has(G.W.codes[i]);

export function initBlocs(G) {
  const { S, W } = G; if (S.blocs) return;
  const ix = l => l.map(c => W.cidx[c]).filter(x => x != null);
  S.blocs = [
    { id: 1, name: 'NATO', kind: 'alliance', lead: W.cidx.USA, m: ix(NATO), t: 0, fixed: true },
    { id: 2, name: 'CSTO', kind: 'alliance', lead: W.cidx.RUS, m: ix(CSTO), t: 0, fixed: true },
    { id: 3, name: 'European Union', kind: 'trade', lead: W.cidx.DEU, m: ix(EU), t: 0, fixed: true },
  ];
  S.nextBloc = 4; S.news ||= [];
}
export const blocsOf = (G, i) => (G.S.blocs || []).filter(b => b.m.includes(i));
const inAllianceBloc = (G, i) => blocsOf(G, i).some(b => b.kind === 'alliance');
const P_ = G => G.S.player;

// the region a nation belongs to, for naming new blocs
function region(G, i) { const c = G.W.countries[G.W.codes[i]]; return c?.sub || c?.cont || 'Regional'; }

function join(G, b, i, why) {
  const { S } = G; if (b.m.includes(i)) return;
  for (const j of b.m) if (b.kind === 'alliance' && !allied(G, i, j) && !atWar(G, i, j)) addTreaty(G, i, j, 'alliance'); else if (b.kind === 'trade' && !hasTreaty(G, i, j, 'trade') && !atWar(G, i, j)) addTreaty(G, i, j, 'trade');
  b.m.push(i);
  addNews(S, { kind: 'bloc', a: i, b: b.lead, head: `${nm(G, i)} joins ${b.name}`, text: why || `${nm(G, i)} has formally joined ${b.name}, which now has ${b.m.length} members.` });
}
function leave(G, b, i, why) {
  const { S } = G; b.m = b.m.filter(x => x !== i);
  if (b.kind === 'alliance') for (const j of b.m) if (allied(G, i, j)) cancelTreaty(G, i, j, 'alliance');
  addNews(S, { kind: 'bloc', a: i, b: b.lead, head: `${nm(G, i)} quits ${b.name}`, text: why });
  if (b.lead === i && b.m.length) b.lead = b.m.slice().sort((x, y) => nationStrength(G, y) - nationStrength(G, x))[0];
}

// weekly: called from the daily step every 7th day
export function weeklyDiplomacy(G) {
  const { S, W } = G; initBlocs(G); const N = W.N; const P = P_(G); const alive = i => S.nations[i].alive;
  // 1. opinions among computer nations: a common enemy draws nations together; fighting someone's ally pushes them apart
  for (const [a, b] of S.wars) {
    for (let j = 0; j < N; j++) {
      if (j === a || j === b || j === P || !alive(j)) continue;
      if (allied(G, j, a)) { addOp(G, j, b, -3); }
      if (allied(G, j, b)) { addOp(G, j, a, -3); }
    }
  }
  for (let i = 0; i < N; i++) { if (i === P || !alive(i)) continue; const en = enemiesOf(G, i); if (!en.length) continue; for (const j of neighborsOf(G, i)) if (j !== P && en.some(e => atWar(G, j, e))) { addOp(G, i, j, 2); } }
  // 2. blocs break: members at war with each other, or fallen out with the leader
  for (const b of S.blocs) {
    for (const i of [...b.m]) {
      if (!alive(i)) { b.m = b.m.filter(x => x !== i); continue; }
      if (i === P) continue; // the player leaves or stays by their own treaties
      const warAge = j => { const w = S.wars.find(w => (w[0] === i && w[1] === j) || (w[0] === j && w[1] === i)); return w ? (S.t - w[2]) / 24 : 0; };
      const fight = b.m.find(j => j !== i && atWar(G, i, j) && warAge(j) >= (b.fixed ? 14 : 7)); // a lasting war between members, not a border skirmish
      if (fight != null) { leave(G, b, i, `${nm(G, i)} has left ${b.name} after going to war with fellow member ${nm(G, fight)}.`); continue; }
      if (b.kind === 'alliance' && !b.fixed && leaderOf(G, i) === 'isolationist' && i !== b.lead && G.rnd() < 0.05) { leave(G, b, i, `${nm(G, i)}'s isolationist government is pulling out of foreign commitments, including ${b.name}.`); continue; }
      if (i !== b.lead && op(G, i, b.lead) < (b.fixed ? -45 : -20) && G.rnd() < 0.5) leave(G, b, i, `Relations between ${nm(G, i)} and ${nm(G, b.lead)} have collapsed; ${nm(G, i)} walks out of ${b.name}.`);
    }
    if (b.m.length < 2) { addNews(S, { kind: 'bloc', a: b.lead, head: `${b.name} dissolves`, text: `With too few members left, ${b.name} has been wound up.` }); b.dead = true; }
  }
  S.blocs = S.blocs.filter(b => !b.dead);
  // 3. joins: friendly neighbours of a bloc that feel threatened ask to join
  for (const b of S.blocs) {
    if (b.kind !== 'alliance' || G.rnd() < 0.5) continue;
    const cand = new Set(); for (const i of b.m) for (const j of neighborsOf(G, i)) if (!b.m.includes(j) && j !== P && alive(j)) cand.add(j);
    for (const j of cand) {
      if (inAllianceBloc(G, j) || b.m.some(i => atWar(G, i, j))) continue;
      const avg = b.m.reduce((t, i) => t + op(G, j, i) + op(G, i, j), 0) / (2 * b.m.length);
      const threat = neighborsOf(G, j).some(k => (op(G, j, k) < -40 || atWar(G, j, k)) && nationStrength(G, k) > nationStrength(G, j) * 1.3);
      if (avg > 35 && (threat || G.rnd() < 0.15) && G.rnd() < Math.min(1, trait(G, j, 'join'))) { /* isolationists rarely sign up */ join(G, b, j, `${nm(G, j)} has joined ${b.name}${threat ? ', seeking protection from a hostile neighbour' : ''}. The bloc now counts ${b.m.length + 1} members.`); break; }
    }
  }
  // 4. a new bloc against a common threat (at most one a week)
  formBloc(G);
  // 5. demands: a strong nation leans on a weak, hostile neighbour
  for (let i = 0; i < N; i++) {
    if (i === P || !alive(i) || G.rnd() > 0.05) continue;
    for (const j of neighborsOf(G, i)) {
      if (atWar(G, i, j) || op(G, i, j) > -40 || allied(G, i, j)) continue;
      const ratio = nationStrength(G, i) / (nationStrength(G, j) + 1); if (ratio < 3) continue;
      const amt = Math.max(0.1, (dailyIncome(G, j) || 0.05) * 20);
      if (j === P) { G.ultimatum?.(i, amt); break; } // the player gets a deadline to answer (security.js)
      if (op(G, j, i) > -80 && ratio > 4 && S.nations[j].money > amt) { gift(G, j, i, amt); addNews(S, { kind: 'demand', a: i, b: j, head: `${nm(G, j)} gives in to ${nm(G, i)}`, text: `Facing a far stronger neighbour, ${nm(G, j)} has paid $${fmtB(amt)} to ${nm(G, i)} to ease tensions.` }); }
      else { addOp(G, j, i, -8); addNews(S, { kind: 'demand', a: i, b: j, head: `${nm(G, j)} rejects ${nm(G, i)}'s ultimatum`, text: `${nm(G, i)} demanded $${fmtB(amt)} from ${nm(G, j)}, which refused. Tensions are rising.`, quote: cable(G, j, i, 'defiant') }); }
      break;
    }
  }
  // 6. public messages between governments (cables): the week's sharpest relationships
  const pairs = [];
  for (let i = 0; i < N; i++) { if (i === P || !alive(i)) continue; for (const j of neighborsOf(G, i)) if (j > i && j !== P && alive(j)) pairs.push([i, j, op(G, i, j)]); }
  const hot = pairs.filter(x => x[2] < -55).sort((x, y) => x[2] - y[2]).slice(0, 6); const warm = pairs.filter(x => x[2] > 70).slice(0, 20);
  for (const [i, j] of hot.filter(() => G.rnd() < 0.35).slice(0, 2)) { const [a, b] = nationStrength(G, i) >= nationStrength(G, j) ? [i, j] : [j, i]; addNews(S, { kind: 'cable', a, b, head: `${nm(G, a)} warns ${nm(G, b)}`, text: cable(G, a, b, atWar(G, a, b) ? 'war' : 'threat') }); }
  if (warm.length && G.rnd() < 0.3) { const [i, j] = warm[Math.floor(G.rnd() * warm.length)]; addNews(S, { kind: 'cable', a: i, b: j, head: `${nm(G, i)} and ${nm(G, j)} reaffirm ties`, text: cable(G, i, j, 'friendly') }); }
  for (const [a, b] of S.wars) if (a !== P && b !== P && G.rnd() < 0.15) { const [w, l] = nationStrength(G, a) >= nationStrength(G, b) ? [a, b] : [b, a]; addNews(S, { kind: 'cable', a: w, b: l, head: `${nm(G, w)} to ${nm(G, l)}: "lay down your arms"`, text: cable(G, w, l, 'war') }); }
}

function formBloc(G) {
  const { S, W } = G; const N = W.N; const P = P_(G);
  for (let t = 0; t < N; t++) {
    if (!S.nations[t].alive || G.rnd() > 0.15) continue;
    const tStr = nationStrength(G, t);
    // nations near t that fear it and are not yet in an alliance bloc
    const near = new Set(neighborsOf(G, t)); for (const j of [...near]) for (const k of neighborsOf(G, j)) near.add(k); near.delete(t);
    const scared = [...near].filter(j => j !== P && S.nations[j].alive && !inAllianceBloc(G, j) && !allied(G, j, t) && op(G, j, t) < -35 && nationStrength(G, j) < tStr);
    if (scared.length < 2) continue;
    const core = scared.sort((a, b) => nationStrength(G, b) - nationStrength(G, a)).slice(0, 5);
    const m = core.filter(j => core.filter(k => k !== j).every(k => op(G, j, k) > 5 && !atWar(G, j, k)));
    if (m.length < 2) continue;
    const lead = m[0]; const name = `${region(G, lead)} Security Pact`.replace(/^(Regional )?/, '');
    const b = { id: S.nextBloc++, name: S.blocs.some(x => x.name === name) ? `${nm(G, lead)}-led Coalition` : name, kind: 'alliance', lead, m: [lead], t: S.t, against: t };
    S.blocs.push(b);
    addNews(S, { kind: 'bloc', a: lead, b: t, head: `New alliance: ${b.name}`, text: `${m.map(j => nm(G, j)).join(', ')} have formed ${b.name}, a defensive alliance widely seen as aimed at ${nm(G, t)}.`, quote: cable(G, lead, t, 'pact') });
    for (const j of m.slice(1)) { for (const k of b.m) if (!allied(G, j, k)) addTreaty(G, j, k, 'alliance'); b.m.push(j); }
    for (const j of m) addOp(G, t, j, -10);
    return;
  }
}

// a line of public diplomacy, in the voice of `a` addressed to `b`
const LINES = {
  threat: ['{A} will not tolerate provocations on its border. {B} should think carefully about its next steps.', 'Our patience with {B} is not unlimited. Any aggression will be answered.', '{A} calls on {B} to stop its hostile campaign at once, or face the consequences.', 'We are watching {B}\'s military build-up closely and are ready for any contingency.'],
  war: ['{B} can end this war today: withdraw and negotiate, or lose everything.', 'The fighting will continue until {B} accepts our terms.', '{A} is prepared to talk peace, but only on terms that guarantee our security.'],
  friendly: ['{A} and {B} stand together, today and in the years ahead.', 'Our partnership with {B} has never been stronger.', 'We welcome closer cooperation with our friends in {B}.'],
  defiant: ['{B}\'s threats do not frighten us. Our sovereignty is not for sale.', 'We reject {B}\'s ultimatum. We will defend ourselves.'],
  pact: ['This pact threatens no one. But {B} should understand that an attack on one is an attack on all.', 'Together we are stronger. {B} has given us every reason to stand united.'],
};
export function cable(G, a, b, kind) { const l = LINES[kind] || LINES.threat; return l[Math.floor(G.rnd() * l.length)].replace(/\{A\}/g, nm(G, a)).replace(/\{B\}/g, nm(G, b)); }

// rule briefing when Claude is unavailable: the top stories of the last two weeks
export function ruleBrief(G) {
  const { S } = G; const recent = (S.news || []).filter(n => n.t > S.t - 24 * 14);
  const score = n => (n.kind === 'war' ? 5 : n.kind === 'bloc' ? 4 : n.kind === 'peace' ? 3 : n.kind === 'demand' ? 2 : 1) + (isMajor(G, n.a) ? 2 : 0) + (n.b != null && isMajor(G, n.b) ? 1 : 0);
  return [...new Set(recent.sort((x, y) => score(y) - score(x) || y.t - x.t).map(n => n.head))].slice(0, 5);
}
