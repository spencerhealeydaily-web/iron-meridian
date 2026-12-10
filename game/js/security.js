// The security commander and timed threats to the player.
// Some threats give the player a short time to answer: an early-warning alarm (2 game hours, about 25 real
// minutes) and an ultimatum from a stronger neighbour (one game day, 5 real hours) that can end in war. When the
// time runs out and the player hasn't answered, the security commander (on by default) takes the cautious holding
// action and leaves the real decision open:
//   - an alarm: it holds fire and keeps forces on alert (never launch on warning), for up to one more game day;
//     if no missiles arrive in that time it stands the forces down;
//   - an ultimatum: it opens talks and buys another game day, up to MAX_TALKS times (each costs a little goodwill);
//     when the other side's patience runs out it follows the player's standing order: pay if the sum is small
//     (under 10% of the treasury), or refuse.
// Without the commander an alarm resolves by doctrine and an ignored ultimatum counts as refused.
// No DOM: runs in the simulation. ctx (from sim.js) supplies op, addOp, gift, declareWar, strength, emit.
import { addLog, addNews } from './state.js';

export const MAX_TALKS = 4;
export const ULT_HOURS = 24; // game hours to answer an ultimatum (5 real hours)
export const HOLD_HOURS = 24; // game hours the commander keeps an alarm on hold (5 real hours)
const nm = (G, i) => G.W.countries[G.W.codes[i]].name;
const money = b => b >= 1000 ? `$${(b / 1000).toFixed(1)}T` : b >= 1 ? `$${b.toFixed(1)}B` : `$${Math.round(b * 1000)}M`;

export function secOf(G) { return (G.S.sec ||= { on: true, fallback: 'cheap', log: [] }); }
export const ultimatums = G => (G.S.ult ||= []);
function note(G, msg, ev, ctx) { const s = secOf(G); s.log.push({ t: G.S.t, msg }); if (s.log.length > 40) s.log.splice(0, s.log.length - 40); addLog(G.S, 'security', msg); ctx?.emit?.({ type: 'security', msg, ev }); }

// a stronger neighbour demands money from the player, with a deadline
export function issueUltimatum(G, from, amt, ctx) {
  const { S } = G; if (ultimatums(G).some(u => u.from === from)) return null;
  const u = { id: (S.ultN = (S.ultN || 0) + 1), from, amt: Math.max(0.1, +amt.toFixed(2)), t: S.t, due: S.t + ULT_HOURS, talks: 0 };
  ultimatums(G).push(u);
  addLog(S, 'diplo', `ULTIMATUM: ${nm(G, from)} demands ${money(u.amt)} within one game day (5 real hours), or there may be war.`, { a: from });
  ctx?.emit?.({ type: 'ultimatum', u });
  return u;
}

// the player's answer, or the commander's: 'pay', 'refuse' or 'talk' (ask for more time)
export function answerUltimatum(G, id, choice, ctx, by = 'you') {
  const { S } = G; const L = ultimatums(G); const k = L.findIndex(u => u.id === id); if (k < 0) return { ok: false, msg: 'That ultimatum is no longer open' };
  const u = L[k]; const P = S.player; const who = nm(G, u.from);
  if (choice === 'talk') {
    if (u.talks >= MAX_TALKS) return { ok: false, msg: `${who} will not talk any longer` };
    u.talks++; u.due = Math.max(u.due, S.t) + ULT_HOURS; ctx.addOp(u.from, P, -3);
    return { ok: true, msg: `Talks with ${who}: one more game day to answer (${MAX_TALKS - u.talks} extension${MAX_TALKS - u.talks === 1 ? '' : 's'} left).` };
  }
  L.splice(k, 1);
  if (choice === 'pay') {
    if (S.nations[P].money < u.amt) { L.splice(k, 0, u); return { ok: false, msg: 'Not enough money in the treasury' }; }
    ctx.gift(P, u.from, u.amt); ctx.addOp(u.from, P, 6);
    addNews(S, { kind: 'demand', a: u.from, b: P, head: `${nm(G, P)} gives in to ${who}`, text: `${nm(G, P)} paid ${money(u.amt)} to ${who} to end a standoff.` });
    return { ok: true, msg: `Paid ${money(u.amt)} to ${who}. The crisis is over.` };
  }
  // refused: tensions rise, and a far stronger, hostile neighbour may attack
  ctx.addOp(u.from, P, -10); ctx.addOp(P, u.from, -5);
  const ratio = ctx.strength(u.from) / (ctx.strength(P) + 1); const hostile = ctx.op(u.from, P) < -50;
  const war = !ctx.atWar(u.from, P) && hostile && ratio >= 3 && G.rnd() < Math.min(0.8, 0.25 + 0.1 * ratio);
  addNews(S, { kind: 'demand', a: u.from, b: P, head: `${nm(G, P)} rejects ${who}'s ultimatum`, text: `${who} demanded ${money(u.amt)} from ${nm(G, P)}, which refused${by === 'commander' ? ' (its security commander had run out of time)' : ''}.` });
  if (war) ctx.declareWar(u.from, P, 'after its ultimatum was refused');
  return { ok: true, war, msg: war ? `${who} has declared war.` : `Refused. Relations with ${who} worsen, but there is no war yet.` };
}

// every game hour, before the alarm clock: deadlines that ran out
export function secTick(G, ctx) {
  const { S } = G; const sec = secOf(G); const P = S.player;
  const A = S.alarm;
  if (A && !A.held && S.t >= A.due && sec.on) {
    A.held = true; A.due = S.t + HOLD_HOURS;
    note(G, `Security commander: no answer to the early-warning alarm (${nm(G, A.from)}). Holding fire with forces on alert; the decision is yours. If no missiles arrive within a game day, forces stand down.`, 'alarm', ctx);
  }
  for (const u of [...ultimatums(G)]) {
    if (S.t < u.due) continue;
    if (!S.nations[u.from]?.alive || !S.nations[P]?.alive || ctx.atWar(u.from, P)) { ultimatums(G).splice(ultimatums(G).indexOf(u), 1); continue; }
    if (sec.on && u.talks < MAX_TALKS) { answerUltimatum(G, u.id, 'talk', ctx); note(G, `Security commander: opened talks with ${nm(G, u.from)} over its ultimatum and bought one more game day (5 real hours) for your answer.`, 'talk', ctx); continue; }
    const cheap = sec.on && sec.fallback === 'cheap' && u.amt <= S.nations[P].money * 0.1;
    const r = answerUltimatum(G, u.id, cheap ? 'pay' : 'refuse', ctx, sec.on ? 'commander' : 'you');
    if (sec.on) note(G, `Security commander: ${nm(G, u.from)}'s patience ran out. ${cheap ? `Following your standing order, paid ${money(u.amt)} (under 10% of the treasury).` : 'Following your standing order, refused.'} ${r.war ? 'They declared war.' : ''}`.trim(), cheap ? 'paid' : 'refused', ctx);
  }
}
