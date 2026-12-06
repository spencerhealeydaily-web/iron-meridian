// The monthly world chronicle (no DOM; runs in Node). DESIGN.md "Chronicle".
// On the first day of each month the sim gathers what happened in the month just ended:
// wars begun and ended, land won and lost, fallen nations, revolutions, disasters and crises.
// A rule-based writer turns those facts into a short newspaper-style review at once;
// the UI can ask Claude to rewrite it (claude.js chronicleClaude), keeping the facts.
import { START_DATE } from './state.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
export const dateOf = t => new Date(START_DATE + Math.floor(t / 24) * 86400000);
export const monthLabel = t => { const d = dateOf(t); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
// the dateline of a news item: the capital city of the nation it is about, in capitals
export function dateline(G, item) {
  if (item.a == null) return ''; const n = G.S.nations[item.a]; const p = n && G.W.provinces[n.cap];
  return p ? String(p.city || p.n).toUpperCase() : '';
}

const C = G => (G.S.chron ||= { months: [], snap: null });
function snapshot(G) {
  const { S, W } = G; const pc = new Array(W.N).fill(0); for (let p = 0; p < W.P; p++) { const o = S.prov.o[p]; if (o != null) pc[o]++; }
  return { t: S.t, pc, alive: S.nations.map(n => !!n.alive), money: S.nations[S.player].money, stab: S.nations[S.player].stab };
}

// facts about the period since the last snapshot
export function gatherFacts(G, ctx = {}) {
  const { S, W } = G; const c = C(G); const s0 = c.snap || snapshot(G); const s1 = snapshot(G);
  const news = (S.news || []).filter(n => n.t >= s0.t && n.t < S.t);
  const delta = s1.pc.map((x, i) => x - s0.pc[i]);
  const order = delta.map((d, i) => [d, i]).filter(([d]) => d);
  const gains = order.filter(([d]) => d > 0).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([d, i]) => ({ i, d }));
  const losses = order.filter(([d]) => d < 0).sort((a, b) => a[0] - b[0]).slice(0, 3).map(([d, i]) => ({ i, d }));
  const fallen = s0.alive.map((a, i) => a && !s1.alive[i] ? i : -1).filter(i => i >= 0);
  const pick = k => news.filter(n => n.kind === k);
  const wars = pick('war').filter(n => / declares war on /.test(n.head));
  const P = S.player;
  const facts = {
    month: monthLabel(s0.t), from: s0.t, to: S.t,
    wars: wars.map(n => ({ a: n.a, b: n.b, head: n.head })),
    peace: pick('peace').map(n => n.head),
    nuclear: pick('nuclear').map(n => n.head),
    events: pick('event').map(n => n.head),
    politics: pick('politics').map(n => n.head),
    blocs: pick('bloc').map(n => n.head),
    gains, losses, fallen,
    atWar: (S.wars || []).filter(w => w[0] === P || w[1] === P).map(w => w[0] === P ? w[1] : w[0]),
    player: { i: P, provs: s1.pc[P], dp: delta[P], money: s1.money, dm: s1.money - s0.money, stab: Math.round(s1.stab), ds: Math.round(s1.stab - s0.stab) },
    top: news.slice(-40).map(n => n.head),
  };
  if (ctx.ranks) facts.ranks = ctx.ranks;
  return facts;
}

const list = xs => xs.length <= 1 ? (xs[0] || '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
const usd = x => (x = Math.abs(x)) >= 1000 ? `$${(x / 1000).toFixed(2)}T` : `$${x.toFixed(1)}B`;
// a short review in the manner of a newspaper's monthly world digest
export function writeChronicle(G, f) {
  const N = i => nm(G, i); const paras = []; let title = 'A quiet month for the powers', dek = '';
  if (f.fallen.length) { title = `${list(f.fallen.map(N))} ${f.fallen.length > 1 ? 'fall' : 'falls'}`; dek = 'A government ceases to exist as foreign armies complete their conquest.'; }
  else if (f.nuclear.length) { title = 'The atomic shadow falls across the world'; dek = f.nuclear[0] + '.'; }
  else if (f.wars.length) { title = f.wars.length > 1 ? `${f.wars.length} new wars break out` : `${N(f.wars[0].a)} goes to war with ${N(f.wars[0].b)}`; dek = 'Chancelleries scramble as the guns speak.'; }
  else if (f.peace.length) { title = 'Diplomats bring the guns to silence'; dek = f.peace[0] + '.'; }
  else if (f.events.length) { title = f.events[0]; dek = 'Nature and markets, not armies, set the month\'s course.'; }
  else if (f.politics.length) { title = f.politics[0]; }
  // war and conquest
  const w = [];
  if (f.wars.length) w.push(`War came ${f.wars.length > 1 ? 'in several places' : 'again'} this month: ${list(f.wars.slice(0, 3).map(x => `${N(x.a)} against ${N(x.b)}`))}${f.wars.length > 3 ? `, and ${f.wars.length - 3} more besides` : ''}.`);
  if (f.gains.length) w.push(`On the map, ${list(f.gains.map(g => `${N(g.i)} took ${g.d} province${g.d > 1 ? 's' : ''}`))}${f.losses.length ? `, at the expense chiefly of ${list(f.losses.map(l => N(l.i)))}` : ''}.`);
  if (f.fallen.length) w.push(`${list(f.fallen.map(N))} ${f.fallen.length > 1 ? 'have' : 'has'} been wiped from the map.`);
  if (f.peace.length) w.push(`Elsewhere the guns fell silent: ${list(f.peace.slice(0, 3).map(h => h.replace(/\.$/, '')))}.`);
  if (f.nuclear.length) w.push(`Atomic affairs troubled every capital: ${list(f.nuclear.slice(0, 2).map(h => h.replace(/\.$/, '')))}.`);
  if (!w.length) w.push('No frontier moved this month. The great powers watched one another and kept their armies at home.');
  paras.push(w.join(' '));
  // the wider world
  const o = [];
  if (f.politics.length) o.push(`In the halls of power: ${list(f.politics.slice(0, 3).map(h => h.replace(/\.$/, '')))}.`);
  if (f.events.length) o.push(`Nature and the markets dealt their own blows: ${list(f.events.slice(0, 3).map(h => h.replace(/\.$/, '').replace(/^[A-Z]/, c => c.toLowerCase())))}.`);
  if (f.blocs.length) o.push(`New alignments took shape: ${list(f.blocs.slice(0, 2).map(h => h.replace(/\.$/, '')))}.`);
  if (o.length) paras.push(o.join(' '));
  // at home
  const p = f.player; const h = [];
  h.push(`At home, ${N(p.i)} ${p.dp > 0 ? `gained ${p.dp} province${p.dp > 1 ? 's' : ''}` : p.dp < 0 ? `lost ${-p.dp} province${p.dp < -1 ? 's' : ''}` : 'held its borders'} and ends the month with ${p.provs}.`);
  h.push(`The treasury ${p.dm >= 0 ? 'grew' : 'shrank'} by ${usd(p.dm)} to ${usd(p.money)}, and public stability ${p.ds > 0 ? 'rose to' : p.ds < 0 ? 'fell to' : 'held at'} ${p.stab}.`);
  if (f.atWar.length) h.push(`The nation remains at war with ${list(f.atWar.map(N))}.`);
  paras.push(h.join(' '));
  return { title, dek, paras };
}

// daily hook: on the first of each month, file the review for the month just ended
export function chronicleDaily(G, ctx = {}) {
  const c = C(G); if (!c.snap) { c.snap = snapshot(G); return null; }
  if (dateOf(G.S.t).getUTCDate() !== 1 || G.S.t - c.snap.t < 24 * 20) return null;
  const facts = gatherFacts(G, ctx); const entry = { t: G.S.t, month: facts.month, facts, rule: writeChronicle(G, facts) };
  c.months.push(entry); if (c.months.length > 24) c.months.shift();
  c.snap = snapshot(G); ctx.emit?.({ type: 'chronicle', month: entry.month });
  return entry;
}
export const chronicles = G => C(G).months;
