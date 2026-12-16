// Multi-item negotiation (no DOM except through the Claude sampling hook passed in). DESIGN.md "Diplomacy".
// A deal: what the player gives, what the other government gives, and treaties both sign.
//   { give: [item], get: [item], terms: ['trade' | 'nap' | 'access' | 'alliance' | 'peace'] }
//   item: { k: 'money' | 'steel' | 'oil' | 'uranium', v } | { k: 'prov', p } | { k: 'tech', id }
// The other side values the deal in days of its own income (rule model). With Claude, its leaders read the
// deal and the rule valuation and answer: accept, reject, or counter with a changed deal. Counter-offers
// are checked against what each side actually has before they can be accepted.
import { negotiatorEdge } from './endgame.js';
import { BODIES } from './cosmos.js';
import { TECH_BY_ID } from './data.js';
import { addLog } from './state.js';
import { op, addOp, atWar, allied, hasTreaty, addTreaty, makePeace, nationStrength, dailyIncome, nm, fmtB, hasT, TREATY_NAME } from './sim.js';
import { ruleEvaluate, pushMsg } from './ai.js';
import { trait } from './personality.js';
import { ARMS, armsProblem, signArms } from './nuclear.js';
import { goodsValue, price as mprice } from './market.js';
import { PEACE_KINDS, peaceLabel, peaceProblem, peaceDays, desperation, applyPeaceItem } from './peace.js';

export const PRICE = { money: 1, steel: 0.03, oil: 0.04, uranium: 0.6 }; // $B per unit
export const RES = ['money', 'steel', 'oil', 'uranium'];
const TERM_COST = { nap: 10, trade: 6, access: 30, alliance: 80, peace: 40, arms_cap: 15, arms_cut: 30 }; // days of income it takes to buy a treaty they don't want
const pn = (G, p) => G.W.provinces[p].n;

export function itemLabel(G, it) {
  if (RES.includes(it.k)) return it.k === 'money' ? `$${fmtB(it.v)}` : `${Math.round(it.v).toLocaleString()} ${it.k}`;
  if (it.k === 'prov') return `the province of ${pn(G, it.p)}`;
  if (it.k === 'tech') return `${TECH_BY_ID[it.id]?.name || it.id} technology`;
  if (it.k === 'site') { const s = G.S.cos?.sites[it.sid]; return s ? `the settlement of ${s.name} (${BODIES[s.b]?.name})` : 'a settlement'; }
  if (PEACE_KINDS.includes(it.k)) return peaceLabel(G, it);
  return '?';
}
export function dealText(G, d, ai) {
  const P = G.S.player; const L = l => l.length ? l.map(x => itemLabel(G, x)).join(', ') : 'nothing';
  return `${nm(G, P)} gives ${L(d.give)}; ${nm(G, ai)} gives ${L(d.get)}${d.terms.length ? `; both sign: ${d.terms.map(t => TREATY_NAME[t] || ARMS[t] || (t === 'peace' ? 'Peace Treaty' : t)).join(', ')}` : ''}`;
}

// what's wrong with the deal, if anything (each side must have what it gives)
export function dealProblem(G, ai, d) {
  const { S, W } = G; const P = S.player;
  if (!d.give.length && !d.get.length && !d.terms.length) return 'The deal is empty';
  const war = atWar(G, ai, P);
  for (const t of d.terms) {
    if (!TERM_COST[t]) return 'Unknown treaty';
    if (t === 'peace' ? !war : war) return t === 'peace' ? 'You are not at war' : 'Make peace before signing other treaties';
    if (ARMS[t]) { const w = armsProblem(G, P, ai, t); if (w) return w; continue; }
    if (t !== 'peace' && hasTreaty(G, ai, P, t)) return `You already have a ${TREATY_NAME[t]}`;
  }
  for (const [side, from, to] of [[d.give, P, ai], [d.get, ai, P]]) {
    const sum = {}; for (const it of side) if (RES.includes(it.k)) sum[it.k] = (sum[it.k] || 0) + it.v;
    for (const [k, v] of Object.entries(sum)) if (!(v > 0) || S.nations[from][k] < v) return `${nm(G, from)} does not have ${itemLabel(G, { k, v })}`;
    for (const it of side) {
      if (it.k === 'prov') { if (S.prov.o[it.p] !== from) return `${nm(G, from)} does not hold ${pn(G, it.p)}`; if (S.nations[from].cap === it.p) return `A capital (${pn(G, it.p)}) cannot be traded`; }
      if (PEACE_KINDS.includes(it.k)) { const w = peaceProblem(G, from, to, it, d.terms); if (w) return w; }
      if (it.k === 'site') { const s = S.cos?.sites[it.sid]; if (!s || s.o !== from) return `${nm(G, from)} does not hold that settlement`; }
      if (it.k === 'tech') { if (!hasT(S.nations[from], it.id)) return `${nm(G, from)} does not have ${TECH_BY_ID[it.id]?.name}`; if (hasT(S.nations[to], it.id)) return `${nm(G, to)} already has ${TECH_BY_ID[it.id]?.name}`; }
    }
  }
  return null;
}

// value to `ai` (in $B) of one item it receives (+) or gives (-)
function itemValue(G, ai, it, receiving) {
  const { S, W } = G; const P = S.player;
  if (RES.includes(it.k)) return goodsValue(G, it.k, it.v); // at today's world price
  if (it.k === 'prov') {
    const core = W.cidx[W.provinces[it.p].c]; const base = S.prov.gdp[it.p] / 1000 * 1.5 + 2 + S.prov.pop[it.p] / 2e6;
    return receiving ? base * (core === ai ? 1.6 : 1) : base * (core === ai ? 3 : 1.2); // their own homeland is dear
  }
  if (it.k === 'site') { const s = S.cos?.sites[it.sid]; const v = s ? 4 + s.lvl * 6 + Object.values(s.bl || {}).reduce((a, b) => a + b, 0) * 1.5 + (s.r === 'he3' || s.r === 'rare' ? 4 : 0) : 0; return receiving ? v : v * 1.4; }
  if (it.k === 'tech') { const v = (TECH_BY_ID[it.id]?.cost || 50) * 0.08; return receiving ? v : v * (op(G, ai, P) < 0 ? 1.5 : 0.35); } // sharing costs little, unless with a rival
  return 0;
}
// the rule model: utility to `ai` in days of its income, and why
export function valueDeal(G, ai, d) {
  const { S, W } = G; const P = S.player; const inc = Math.max(0.03, dailyIncome(G, ai) || 0.03);
  let B = 0; for (const it of d.give) B += itemValue(G, ai, it, true); for (const it of d.get) B -= itemValue(G, ai, it, false);
  let days = B / inc; const notes = [];
  const losing = d.terms.includes('peace') && atWar(G, ai, P) && desperation(G, ai, P, i => nationStrength(G, i)) > 0;
  for (const t of d.terms) {
    if (t === 'peace' && losing) continue; // a side that is losing wants peace: its price is in the terms
    if (ARMS[t]) { const lead = S.nations[ai].lead?.type; const v = (op(G, ai, P) > 10 ? 4 : -TERM_COST[t]) + (lead === 'dove' ? 10 : lead === 'hawk' ? -25 : 0) + (S.nations[ai].warheads < S.nations[P].warheads ? 8 : -4); days += v; notes.push(v >= 0 ? `open to an ${ARMS[t].toLowerCase()}` : `wary of an ${ARMS[t].toLowerCase()}`); continue; }
    if (ruleEvaluate(G, ai, t)) { days += t === 'peace' ? 20 : 3; notes.push(`willing to sign a ${TREATY_NAME[t] || 'peace treaty'}`); }
    else { let c = TERM_COST[t] * (t === 'peace' ? trait(G, ai, 'peaceCost') : 1 / trait(G, ai, 'treaty')); if (t === 'peace') { const ratio = nationStrength(G, ai) / (nationStrength(G, P) + 1); c *= Math.max(0.5, Math.min(3, ratio)); } days -= c; notes.push(`needs to be paid for a ${TREATY_NAME[t] || 'peace treaty'} (about ${Math.round(c)} days of its income)`); }
  }
  for (const it of d.give) if (PEACE_KINDS.includes(it.k)) days += peaceDays(G, ai, it, false);
  for (const it of d.get) if (PEACE_KINDS.includes(it.k)) { days += peaceDays(G, ai, it, true); notes.push(`would have to accept ${peaceLabel(G, it)}`); }
  if (d.terms.includes('peace') && atWar(G, ai, P)) { const des = desperation(G, ai, P, i => nationStrength(G, i)); if (des > 0) { days += des; notes.push(`is losing the war (worth about ${Math.round(des)} days of income to end it)`); } }
  days += op(G, ai, P) * 0.3; // goodwill or grudges
  { const e = negotiatorEdge(G, ai, P); if (e) { days -= e; notes.push(e > 0 ? 'their AI diplomats drive a hard bargain' : 'our AI diplomats out-negotiate theirs'); } }
  const ceded = d.get.filter(it => it.k === 'prov' && W.cidx[W.provinces[it.p].c] === ai).length; if (ceded) { days -= 60 * ceded; notes.push(`would have to give up its own homeland (${ceded} province${ceded > 1 ? 's' : ''})`); }
  return { days, inc, B, notes, ok: days >= 0 };
}
// rule counter-offer: ask for the shortfall in money or goods, or drop what it values most among its gives
export function ruleCounter(G, ai, d) {
  const { S } = G; const P = S.player; const v = valueDeal(G, ai, d); if (v.ok) return null;
  const need = -v.days * v.inc * 1.1; const me = S.nations[P];
  const c = { give: d.give.map(x => ({ ...x })), get: d.get.map(x => ({ ...x })), terms: [...d.terms] };
  const addMoney = (amt) => { const m = c.give.find(x => x.k === 'money'); if (m) m.v += amt; else c.give.push({ k: 'money', v: amt }); };
  const already = c.give.find(x => x.k === 'money')?.v || 0;
  if (me.money - already >= need) { addMoney(Math.ceil(need * 10) / 10); return c; }
  // drop their most costly give and try again
  if (c.get.length) { const worst = c.get.map((it, k) => [k, itemValue(G, ai, it, false)]).sort((a, b) => b[1] - a[1])[0]; c.get.splice(worst[0], 1); const v2 = valueDeal(G, ai, c); if (v2.ok) return c; const n2 = -v2.days * v2.inc * 1.1; if (me.money - already >= n2) { addMoney(Math.ceil(n2 * 10) / 10); return c; } }
  for (const k of ['oil', 'steel']) { const n = Math.ceil(need / mprice(G, k)); if (me[k] >= n) { c.give.push({ k, v: n }); return c; } }
  return null; // nothing the player can pay
}

export function executeDeal(G, ai, d) {
  const why = dealProblem(G, ai, d); if (why) return { ok: false, msg: why };
  const { S, W } = G; const P = S.player;
  for (const [side, from, to] of [[d.give, P, ai], [d.get, ai, P]]) for (const it of side) {
    if (RES.includes(it.k)) { S.nations[from][it.k] -= it.v; S.nations[to][it.k] += it.v; }
    if (it.k === 'prov') { S.prov.o[it.p] = to; S.prov.occ[it.p] = 0; S.prov.occBy[it.p] = -1; S.prov.q[it.p] = []; for (const a of S.armies) if (a.loc === it.p && a.o === from) a.path = []; }
    if (it.k === 'tech') { const t = S.nations[to].techs; if (!t.includes(it.id)) t.push(it.id); }
    if (it.k === 'site') { const s = S.cos?.sites[it.sid]; if (s) { s.o = to; s.q = null; s.co = null; } }
  }
  for (const t of d.terms) { if (t === 'peace') makePeace(G, ai, P); else if (ARMS[t]) signArms(G, P, ai, t); else addTreaty(G, ai, P, t); }
  for (const [side, from, to] of [[d.give, P, ai], [d.get, ai, P]]) for (const it of side) if (PEACE_KINDS.includes(it.k)) applyPeaceItem(G, from, to, it);
  addOp(G, ai, P, 4);
  addLog(S, 'diplo', `Deal with ${nm(G, ai)}: ${dealText(G, d, ai)}.`, { a: ai, b: P });
  (S.deals ||= []).push({ t: S.t, ai, d }); if (S.deals.length > 40) S.deals.shift();
  return { ok: true, msg: `Deal signed with ${nm(G, ai)}` };
}

// Claude's item grammar <-> deal items
const toJSON = (G, items) => items.map(it => RES.includes(it.k) ? { type: it.k, amount: +(+it.v).toFixed(2) } : it.k === 'prov' ? { type: 'province', name: pn(G, it.p) } : it.k === 'puppet' ? { type: 'puppet' } : it.k === 'repar' ? { type: 'reparations', share: it.v } : it.k === 'dmz' ? { type: 'demilitarize', name: pn(G, it.p) } : { type: 'tech', id: it.id, name: TECH_BY_ID[it.id]?.name });
function fromJSON(G, list, owner) {
  const { S, W } = G; const out = [];
  for (const x of Array.isArray(list) ? list : []) {
    const t = String(x?.type || '').toLowerCase();
    if (RES.includes(t) && +x.amount > 0) out.push({ k: t, v: +x.amount });
    else if (t === 'province') { const p = W.provinces.findIndex((q, i) => i < W.P && q.n.toLowerCase() === String(x.name || '').toLowerCase() && S.prov.o[i] === owner); if (p >= 0) out.push({ k: 'prov', p }); }
    else if (t === 'puppet') out.push({ k: 'puppet' });
    else if (t === 'reparations' && +x.share > 0) out.push({ k: 'repar', v: Math.max(0.05, Math.min(0.3, +x.share)) });
    else if (t === 'demilitarize') { const p = W.provinces.findIndex((q, i) => i < W.P && q.n.toLowerCase() === String(x.name || '').toLowerCase() && S.prov.o[i] === owner); if (p >= 0) out.push({ k: 'dmz', p }); }
    else if (t === 'tech') { const id = TECH_BY_ID[x.id] ? x.id : Object.values(TECH_BY_ID).find(q => q.name.toLowerCase() === String(x.name || x.id || '').toLowerCase())?.id; if (id) out.push({ k: 'tech', id }); }
  }
  return out;
}

// Propose a deal. sample: the Claude sampler (or null for rules). Returns { decision, reply, counter, used }
export async function proposeDeal(G, ai, d, text, sample, ctx = {}) {
  const { S } = G; const P = S.player; const why = dealProblem(G, ai, d); if (why) return { decision: 'invalid', reply: why };
  const v = valueDeal(G, ai, d); let res = null, used = 'rules';
  pushMsg(G, ai, 'me', `[Deal] ${dealText(G, d, ai)}${text ? ' — ' + text : ''}`);
  if (sample) {
    const prompt = `${ctx.rules || ''}
You are: ${nm(G, ai)}.${S.nations[ai].persona ? ` Character: ${S.nations[ai].persona}.` : ''}
Your nation: ${JSON.stringify(ctx.profile?.(ai) || {})}
The player's nation: ${JSON.stringify(ctx.profile?.(P) || {})}
Your opinion of the player: ${op(G, ai, P)}. At war with them: ${atWar(G, ai, P) ? 'yes' : 'no'}. Allied: ${allied(G, ai, P) ? 'yes' : 'no'}.
The player proposes a deal:
  The player gives you: ${JSON.stringify(toJSON(G, d.give))}
  You give the player: ${JSON.stringify(toJSON(G, d.get))}
  Treaties both sign: ${JSON.stringify(d.terms)}
${text ? `Their note: """${String(text).slice(0, 600)}"""` : ''}
Your treasury: $${fmtB(S.nations[ai].money)}, steel ${Math.round(S.nations[ai].steel)}, oil ${Math.round(S.nations[ai].oil)}. Theirs: $${fmtB(S.nations[P].money)}, steel ${Math.round(S.nations[P].steel)}, oil ${Math.round(S.nations[P].oil)}.
Your advisers' accounting: the deal is worth ${v.days.toFixed(0)} days of your national income to you (${v.notes.join('; ') || 'goods only'}). Positive means it favours you.
Decide as this government would: accept it, reject it, or make a counter-offer (change amounts, ask for more, drop or add items). Never offer what you do not have or ask for what they do not have. Provinces are given by name; resources are money ($ billions), steel, oil, uranium. With a peace treaty, the losing side may also give: becoming a puppet {"type":"puppet"}, reparations {"type":"reparations","share":0.05..0.3} (share of income for a year), or demilitarizing a province {"type":"demilitarize","name":...}.
Reply with ONLY a JSON object:
{"reply": string (1-3 sentences, max 70 words, in character), "decision": "accept" | "reject" | "counter",
 "counter": null or {"player_gives": [items], "you_give": [items], "treaties": [${Object.keys(TERM_COST).map(t => `"${t}"`).join(', ')}]}
 (items: {"type": "money"|"steel"|"oil"|"uranium", "amount": number} or {"type": "province", "name": string} or {"type": "tech", "id": string})}`;
    try { res = await sample.json(prompt, { cache: false }); used = 'claude'; } catch { res = null; }
  }
  let out;
  if (res && typeof res === 'object' && ['accept', 'reject', 'counter'].includes(res.decision)) {
    out = { decision: res.decision, reply: String(res.reply || '').slice(0, 500) };
    if (res.decision === 'counter' && res.counter) {
      const c = { give: fromJSON(G, res.counter.player_gives, P), get: fromJSON(G, res.counter.you_give, ai), terms: (res.counter.treaties || []).filter(t => TERM_COST[t]) };
      if (!dealProblem(G, ai, c)) out.counter = c; else { const rc = ruleCounter(G, ai, d); if (rc && !dealProblem(G, ai, rc)) out.counter = rc; else out.decision = 'reject'; }
    }
  } else {
    const rationale=v.notes[0] || 'the balance of the exchange at current market prices';
    if (v.ok) out = { decision: 'accept', reply: `We accept. ${dealText(G,d,ai)}.` };
    else { const c = ruleCounter(G, ai, d); out = c && !dealProblem(G, ai, c) ? { decision: 'counter', reply: `Our advisers put the shortfall at about ${Math.ceil(-v.days)} days of income, factoring in ${rationale}. We would sign the revised terms below.`, counter: c } : { decision: 'reject', reply: `Our advisers estimate a loss of ${Math.ceil(-v.days)} days of income, factoring in ${rationale}. Reduce what you ask us to give or offer more in return.` }; }
  }
  if (out.decision === 'accept') { const r = executeDeal(G, ai, d); if (!r.ok) { out.decision = 'reject'; out.reply += ` (${r.msg})`; } }
  if (out.decision === 'reject') addOp(G, ai, P, -1);
  pushMsg(G, ai, 'them', out.reply + (out.counter ? ` [Counter-offer] ${dealText(G, out.counter, ai)}` : ''));
  return { ...out, used, value: v };
}
// the player accepts a counter-offer: the other side already agreed to it
export function acceptCounter(G, ai, c) { return executeDeal(G, ai, c); }
