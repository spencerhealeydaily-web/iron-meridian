// AI leaders that think: a strategic review for the computer-run governments (no DOM; `ask` is injected).
// Every few game days, one model call briefs a batch of governments (8 by default) on the world as they see it:
// the headlines (game and real-world), their wars, threats, economy, society, the incidents that involve them, and
// what each of them can do. Each government answers in its own voice with an assessment of the news, a goal, its
// stance toward the countries that matter to it, and up to three concrete actions. The actions are checked against
// the game's own rules (the same *Problem checks the player faces) and carried out; rejected ones are reported back
// in the next briefing. While a government has a fresh plan, the rule-based AI (ai.js) stops making its strategic
// choices at random: no more wars "after months of rising tension" out of nowhere. Armies, battles and nuclear
// retaliation stay with the rule AI, which reacts every hour.
// Cost control: one request at a time, a minimum gap between requests, a daily budget (Google's free tier counts
// requests per project per day, reset at midnight Pacific), and a back-off when the provider says the quota is used.
// With no AI available, or out of budget, the game falls back to the rule AI without interruption.
import {
  op, addOp, atWar, allied, hasTreaty, enemiesOf, treatiesOf, nationStrength, declareWar, makePeace, addTreaty, cancelTreaty,
  gift, sanction, nm, dailyIncome, fmtB, TREATY_NAME,
} from './sim.js';
import { offer, pushMsg, neighborsOf } from './ai.js';
import { LEADERS } from './personality.js';
import { doctrineOf } from './nuclear.js';
import { fundNetwork, runOp, opProblem as spyProblem, OPS, level as spyLevel } from './spy.js';
import * as INC from './incidents.js';
import * as IV from './intervene.js';
import * as TR from './terror.js';
import * as LV from './living.js';
import * as SO from './society.js';
import * as MD from './media.js';
import { fmtDate, addNews, addLog } from './state.js';
import { office } from './voice.js';

const DAY = 24;
export const DEFAULTS = { on: true, budget: 400, gapSec: 20, batch: 8, everyDays: 3 };
const ST = G => (G.S.strat ||= { plans: {}, queue: {}, last: {}, log: [], rejected: {}, calls: 0, lastT: -1e9 });
export const stratState = ST;

// ---- the action catalogue (what a government can do in one review) ----
export const ACTIONS = {
  declare_war: 'target: a country you are not at war with',
  offer_peace: 'target: a country you are at war with',
  propose_alliance: 'target', propose_trade: 'target', propose_nap: 'target (non-aggression pact)', propose_access: 'target (military access)',
  cancel_treaty: 'target, arg: alliance|trade|nap|access',
  sanction: 'target', lift_sanctions: 'target', give_aid: 'target, arg: billions of dollars',
  mobilize: 'build up the armed forces (no target)', stand_down: 'stop building up (no target)', focus_front: 'target: the enemy your army should concentrate on',
  spy_network: 'target: grow an intelligence network there', spy_op: `target, arg: ${Object.keys(OPS).join('|')}`,
  influence_campaign: 'target: covert media influence operation', meddle_election: 'target, arg: keep|oust (their incumbent)',
  stage_false_flag: `target: the country to blame, arg: ${Object.keys(INC.KINDS).filter(k => k !== 'terror').join('|')}`,
  respond_incident: 'arg: "<incident id>:<war|strike|sanction|condemn|investigate|dismiss>"',
  back_proxy: 'target, arg: rebels|opposition|coup|separ',
  cut_banks: 'target: cut them off from international payments', seize_reserves: 'target',
  precision_strike: 'target, arg: leaders|wmd|air|navy', no_fly_zone: 'target (or lift it)',
  regime_change: 'target, arg: keep|purge (only after taking their capital in a war)', occupation: 'target, arg: reconstruct|elections|leave|purge',
  counter_terror: 'arg: "watch:<0-2>" or "screen:<0-2>" or "raid:<group id>" or "drone:<group id>"',
  propose_law: 'arg: "<law>=<option>" (see laws)', religion: 'arg: "state=<state|neutral|secular>" or "fund=<0-2>"',
  media: 'arg: "theme:<theme>" or "campaign:<war|calm|blame>" (target for war) or "license:<free|pressured|controlled>" or "platforms:<open|throttled|banned>"',
  economy: 'arg: "rate:<percent>" (captured central bank only) or "cb:<indep|captured>" or "subsidy_energy:<0-2>" or "subsidy_food:<0-2>" or "health:<0-2>" or "lockdown:<on|off>" or "borders:<open|closed>" or "corruption:<genuine|purge>"',
};

// ---- who thinks this time ----
export function queueNation(G, i, why, w = 40) { if (i == null || i === G.S.player) return; const q = ST(G).queue; q[i] = Math.max(q[i] || 0, w); }
export function pickBatch(G, size = DEFAULTS.batch) {
  const { S, W } = G; const X = ST(G); const P = S.player; const score = [];
  const recent = new Map(); for (const nw of (S.news || []).slice(-60)) for (const k of [nw.a, nw.b]) if (k != null) recent.set(k, (recent.get(k) || 0) + (nw.kind === 'real' ? 3 : 1)); // real-world news about a country makes it rethink
  const nbP = new Set(neighborsOf(G, P));
  for (let i = 0; i < W.N; i++) {
    const n = S.nations[i]; if (i === P || !n.alive) continue;
    const inc = dailyIncome(G, i) || 0; const since = (S.t - (X.last[i] ?? -1e9)) / DAY;
    let s = Math.log10(1 + inc * 1000) * 8 + Math.min(40, since * 1.2) + (enemiesOf(G, i).length ? 30 : 0) + Math.min(24, (recent.get(i) || 0) * 4) + (X.queue[i] || 0) + (nbP.has(i) ? 10 : 0) + (atWar(G, i, P) ? 25 : 0) + (n.warheads ? 6 : 0);
    if (since < 4) s -= 60; // just thought
    score.push([i, s]);
  }
  return score.sort((a, b) => b[1] - a[1]).slice(0, size).map(([i]) => i);
}

// ---- what each government knows ----
const R = x => Math.round(x);
function relevant(G, i) {
  const { S, W } = G; const set = new Map(); const add = (j, w) => { if (j != null && j !== i && S.nations[j]?.alive) set.set(j, (set.get(j) || 0) + w); };
  for (const e of enemiesOf(G, i)) add(e, 100); for (const j of neighborsOf(G, i)) add(j, 20 + Math.abs(op(G, i, j)) / 5);
  for (const t of treatiesOf(G, i)) add(t.a === i ? t.b : t.a, t.type === 'alliance' ? 25 : 8); add(S.player, 15);
  const big = S.nations.map((n, j) => j).filter(j => S.nations[j].alive).sort((a, b) => (dailyIncome(G, b) || 0) - (dailyIncome(G, a) || 0)).slice(0, 6); big.forEach((j, k) => add(j, 30 - k * 3)); // the great powers matter to everyone
  for (let j = 0; j < W.N; j++) if (j !== i && S.nations[j].alive && op(G, i, j) < -50) add(j, 10);
  return [...set.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([j]) => j);
}
export function briefNation(G, i) {
  const { S, W } = G; const n = S.nations[i]; const g = n.gov; const code = W.codes[i]; const X = ST(G);
  const e = LV.econOf(G, i); const so = SO.socOf(G, i); const md = MD.mediaOf(G, i); const ct = TR.ctOf(G, i);
  const myStr = nationStrength(G, i) || 1;
  const rel = relevant(G, i).map(j => ({ code: W.codes[j], name: nm(G, j), our_opinion: op(G, i, j), their_opinion: op(G, j, i), strength_vs_us: +(nationStrength(G, j) / myStr).toFixed(2), treaties: treatiesOf(G, i).filter(t => t.a === j || t.b === j).map(t => t.type), at_war: atWar(G, i, j) || undefined, sanctioning_us: (S.sanctions || []).some(s => s[0] === j && s[1] === i) || undefined, we_sanction: (S.sanctions || []).some(s => s[0] === i && s[1] === j) || undefined, warheads: S.nations[j].warheads || undefined, is_player: j === S.player || undefined }));
  const wars = enemiesOf(G, i).map(j => { const core = W.coreProvs[i]; const lost = core.filter(p => S.prov.o[p] !== i).length / Math.max(1, core.length); const theirs = W.coreProvs[j]; const won = theirs.filter(p => S.prov.o[p] === i).length / Math.max(1, theirs.length); const w = S.wars.find(w => w.includes(i) && w.includes(j)); return { with: W.codes[j], days: R((S.t - w[2]) / DAY), our_land_lost: R(lost * 100) + '%', their_land_taken: R(won * 100) + '%', public_support: MD.warSupport(G, i, j) + '%', capital_taken: IV.rcProblem(G, i, j) == null || undefined }; });
  const incs = INC.incidents(G).filter(x => !x.closed && !x.known && (x.vic === i || x.acc === i) && S.t - x.t < DAY * 60 && x.truth !== 'staged').slice(-4).map(x => ({ id: x.id, report: INC.claimOf(G, x), confidence: R(x.conf * 100) + '%', against_us: x.acc === i || undefined, acted: x.acted || undefined, inquiry: x.inv ? (x.inv.done ? `finding: ${x.found}` : 'under way') : undefined }));
  const groups = TR.groups(G).filter(gp => gp.cells[i] || gp.foes.includes(i)).slice(0, 3).map(gp => ({ id: gp.id, name: gp.name, home: W.codes[gp.home], cells_here: gp.cells[i] || 0, strength: R(gp.str) }));
  const occ = Object.entries(S.interv?.occ || {}).filter(([, o]) => o.by === i).map(([k, o]) => ({ country: W.codes[+k], phase: o.phase, insurgency: R(o.insurg), our_dead: o.deaths }));
  const plan = X.plans[i]; const rej = X.rejected[i]; const P = S.player;
  const thread = (S.msgs?.[code] || []).slice(-6); const unanswered = thread.length && thread[thread.length - 1].who === 'me';
  const withPlayer = { thread: thread.map(m => `${fmtDate(m.t)} ${m.who === 'me' ? 'Player' : 'Us'}: ${String(m.text).slice(0, 300)}`), player_wrote_last_and_awaits_reply: unanswered || undefined, recent_events: S.log.filter(l => (l.a === i && l.b === P) || (l.a === P && l.b === i)).slice(-5).map(l => `${fmtDate(l.t)}: ${l.msg}`) };
  return {
    code, name: nm(G, i), government: g?.regime, leader: n.lead ? `${LEADERS[n.lead.type].name}: ${LEADERS[n.lead.type].desc}` : undefined, character: n.persona || undefined,
    economy: { income_per_day: fmtB(dailyIncome(G, i)), treasury: fmtB(n.money), inflation: e && +e.infl.toFixed(1), interest_rate: e && +e.rate.toFixed(1), central_bank: e?.cb, unemployment: e && +e.unemp.toFixed(1), cost_of_living_pain: e && R(e.col), corruption: R((S.crime?.nat?.[i]?.corr || 0) * 100) },
    politics: { stability: R(n.stab), approval: g?.approval, legitimacy: g?.legit, war_weariness: R(n.ww || 0), unhappy_blocs: g ? Object.entries(g.blocs).filter(([, v]) => v < 35).map(([k]) => k) : [], next_election_days: n.lead?.elect ? R((n.lead.elect - S.t) / DAY) : undefined },
    society: so ? { values: Object.fromEntries(Object.entries(so.val).map(([k, v]) => [k, R(v)])), religion: so.religion, laws: so.laws, movements: so.moves.map(m => `${m.k} ${R(m.str)}`) } : undefined,
    media: md ? { press_freedom: R(md.free), themes: md.themes, campaign: md.camp?.until > S.t ? md.camp.k : undefined } : undefined,
    military: { strength: R(myStr), warheads: n.warheads || 0, nuclear_doctrine: n.warheads ? doctrineOf(G, i) : undefined, posture: plan?.posture },
    wars, security: { terror_threat: TR.threat(G, i), groups, watch_lists: ct?.watch, screening: ct?.screen }, occupations: occ.length ? occ : undefined,
    incidents: incs.length ? incs : undefined, countries_that_matter: rel,
    news_about_us: (S.news || []).filter(x => (x.a === i || x.b === i) && !NOISE.test(x.head || '')).slice(-6).map(x => `${fmtDate(x.t)}: ${x.head}${x.text ? ' — ' + String(x.text).slice(0, 160) : ''}`),
    with_the_player: withPlayer, considering: X.consider?.[i] && S.t - X.consider[i].t < DAY * 20 ? `your generals and ministers urge ${X.consider[i].what}; decide whether it is wise` : undefined,
    your_last_plan: plan ? { goal: plan.goal, days_ago: R((S.t - plan.t) / DAY) } : undefined, rejected_last_time: rej?.length ? rej : undefined,
  };
}
const NOISE = /bets on |shares .* with |technology transfer/i;
export function worldBrief(G) {
  const { S, W } = G; const P = S.player;
  const heads = (S.news || []).filter(x => ['war', 'diplo', 'intel', 'politics', 'nuke'].includes(x.kind) && !NOISE.test(x.head || '')).slice(-16).map(x => `${fmtDate(x.t)}: ${x.head}${x.text ? ' — ' + String(x.text).slice(0, 140) : ''}`);
  return { date: fmtDate(S.t), oil_price_vs_normal: +(((S.mkt?.p?.oil ?? 0.003) / 0.003)).toFixed(2), wars: S.wars.slice(0, 14).map(w => `${W.codes[w[0]]} vs ${W.codes[w[1]]}`), headlines: heads, real_world_news: (S.news || []).filter(x => x.kind === 'real').slice(-8).map(x => `${fmtDate(x.t)}: ${x.head} — ${String(x.text || '').slice(0, 220)}`),
    player: { code: W.codes[P], name: nm(G, P), strength: R(nationStrength(G, P)), at_war_with: enemiesOf(G, P).map(j => W.codes[j]), warheads: S.nations[P].warheads || 0 } };
}
export function buildPrompt(G, picks) {
  const lawList = Object.fromEntries(Object.entries(SO.LAWS).map(([k, L]) => [k, Object.keys(L.opts)]));
  return `You are the leaderships of several governments in "War", a present-day grand strategy game with the real countries of the world. The game never ends; decisions should follow from each government's real interests, history, alliances, doctrine and character, from the news below, and from what it can actually do. Do not act at random. Most weeks most governments make no dramatic move; a sound reason in the news or in their situation comes before war, strikes, covert operations or false flags. Respect deterrence: nuclear-armed countries and strong alliances are rarely attacked. Weigh public support, the economy and elections. One government is human-played (marked is_player): treat it as you would that country.
These leaders are competent, well-informed people who write back. When a government has reason to address the human player (the player wrote and awaits a reply, the player did something that affects it, it wants a deal, a warning, or an end to a war), write message_to_player as its head of government would: first person plural, specific, referring to real facts from the briefing, 1-4 sentences, no greeting formulas, never naming a real person. Otherwise leave it empty. A government's message and its actions must agree.

WORLD: ${JSON.stringify(worldBrief(G))}

ACTIONS each government may take (0-3 per review; give "target" as a country code where needed, "arg" as described):
${JSON.stringify(ACTIONS)}
Laws and their options: ${JSON.stringify(lawList)}. Media themes: ${Object.keys(MD.THEMES).join(', ')}.

GOVERNMENTS to play this review (each decides independently, from its own point of view; what it knows is below):
${JSON.stringify(picks.map(i => briefNation(G, i)))}

Reply with ONLY a JSON array, one object per government:
[{"code": "<code>", "assessment": "how the latest news and situation affect us, max 30 words", "goal": "our main aim for the coming weeks, max 12 words",
  "stance": {"<code>": "ally|friendly|neutral|wary|hostile"} (up to 6 countries), "posture": "steady|mobilize|stand_down",
  "actions": [{"do": "<action>", "target": "<code or omitted>", "arg": "<string or omitted>", "why": "max 18 words"}],
  "message_to_player": "a short message to the human player, or \\"\\""}]`;
}

// ---- carrying out a decision ----
const STANCE = { ally: 60, friendly: 30, neutral: 0, wary: -25, hostile: -60 };
const accepts = (G, to, from, type) => { const o = op(G, to, from); return type === 'nap' ? o > -20 : type === 'trade' ? o > 5 : type === 'access' ? o > 40 : type === 'alliance' ? o > 50 && !enemiesOf(G, from).some(e => allied(G, to, e)) : o > 30; };
const peaceOk = (G, to, from) => { const w = G.S.wars.find(w => w.includes(to) && w.includes(from)); const days = w ? (G.S.t - w[2]) / DAY : 0; const ratio = (nationStrength(G, to) + 1) / (nationStrength(G, from) + 1); return ratio < 0.8 || (days > 20 && G.S.nations[to].ww > 30) || (days > 60 && ratio < 1.5); };
export function execute(G, i, a) {
  const { S, W } = G; const P = S.player; const t = a.target != null ? W.cidx[String(a.target).toUpperCase()] : null; const arg = a.arg != null ? String(a.arg) : '';
  const need = () => (t == null || t === i || !S.nations[t]?.alive) ? 'needs a valid target country' : null;
  const res = (ok, msg) => ({ ok, msg }); const r2 = r => res(!!r?.ok, r?.msg || (r?.ok ? 'done' : 'refused'));
  const plan = ST(G).plans[i];
  switch (a.do) {
    case 'declare_war': { const w = need(); if (w) return res(false, w); if (atWar(G, i, t)) return res(false, 'already at war'); if (allied(G, i, t)) return res(false, 'they are an ally: cancel the alliance first'); if (S.peace?.puppets?.[i] != null) return res(false, 'a client state cannot start wars'); declareWar(G, i, t, a.why ? `: ${String(a.why).slice(0, 90)}` : 'after a strategic review'); return res(true, 'war declared'); }
    case 'offer_peace': { const w = need(); if (w) return res(false, w); if (!atWar(G, i, t)) return res(false, 'not at war'); if (t === P) { offer(G, i, 'peace', `${nm(G, i)} proposes an end to the war.`); return res(true, 'offered to the player'); } if (!peaceOk(G, t, i)) return res(false, `${nm(G, t)} refuses peace for now`); makePeace(G, i, t); return res(true, 'peace agreed'); }
    case 'propose_alliance': case 'propose_trade': case 'propose_nap': case 'propose_access': { const w = need(); if (w) return res(false, w); const type = a.do.slice(8); if (hasTreaty(G, i, t, type)) return res(false, 'already have it'); if (atWar(G, i, t)) return res(false, 'at war'); if (t === P) { offer(G, i, type, String(a.why || `${nm(G, i)} proposes a ${TREATY_NAME[type]}.`).slice(0, 200)); return res(true, 'offered to the player'); } if (!accepts(G, t, i, type)) return res(false, `${nm(G, t)} declined`); addTreaty(G, i, t, type); return res(true, `${TREATY_NAME[type]} signed`); }
    case 'cancel_treaty': { const w = need(); if (w) return res(false, w); if (!hasTreaty(G, i, t, arg)) return res(false, 'no such treaty'); cancelTreaty(G, i, t, arg); return res(true, 'cancelled'); }
    case 'sanction': { const w = need(); if (w) return res(false, w); if ((S.sanctions || []).some(s => s[0] === i && s[1] === t)) return res(false, 'already sanctioned'); sanction(G, i, t); return res(true, 'sanctions imposed'); }
    case 'lift_sanctions': { const w = need(); if (w) return res(false, w); const n0 = (S.sanctions || []).length; S.sanctions = (S.sanctions || []).filter(s => !(s[0] === i && s[1] === t)); if (S.sanctions.length === n0) return res(false, 'no sanctions to lift'); addOp(G, t, i, 10); return res(true, 'sanctions lifted'); }
    case 'give_aid': { const w = need(); if (w) return res(false, w); const amt = Math.min(+arg || 0, S.nations[i].money * 0.2); if (!(amt > 0)) return res(false, 'no money to give'); gift(G, i, t, amt); return res(true, `$${fmtB(amt)} given`); }
    case 'mobilize': case 'stand_down': if (plan) plan.posture = a.do; return res(true, a.do === 'mobilize' ? 'building up the armed forces' : 'standing down');
    case 'focus_front': { const w = need(); if (w) return res(false, w); if (!atWar(G, i, t)) return res(false, 'not at war with them'); if (plan) plan.focus = t; return res(true, 'army concentrates on them'); }
    case 'spy_network': { const w = need(); if (w) return res(false, w); const r = fundNetwork(G, i, t); return res(r?.ok !== false, r?.msg || 'network funded'); }
    case 'spy_op': { const w = need(); if (w) return res(false, w); if (!OPS[arg]) return res(false, 'unknown operation'); const p = spyProblem(G, i, t, arg); if (p) return res(false, p); return r2(runOp(G, i, t, arg)); }
    case 'influence_campaign': { const w = need(); if (w) return res(false, w); return r2(MD.covertOp(G, i, t, 'influence')); }
    case 'meddle_election': { const w = need(); if (w) return res(false, w); return r2(MD.covertOp(G, i, t, 'election', arg === 'keep' ? 'keep' : 'oust')); }
    case 'stage_false_flag': { const w = need(); if (w) return res(false, w); const k = INC.KINDS[arg] && arg !== 'terror' ? arg : 'border'; const ag = Object.entries(S.nations[i].gov?.agencies || {}).sort((x, y) => (y[1].loy + y[1].comp * 50) - (x[1].loy + x[1].comp * 50))[0]?.[0] || 'foreign'; return r2(INC.stageFalseFlag(G, i, t, k, ag)); }
    case 'respond_incident': { const [id, how] = arg.split(':'); const x = INC.incidentOf(G, +id); if (!x || x.vic !== i) return res(false, 'no such incident reported to us'); if (how === 'investigate') return r2(INC.investigate(G, +id)); if (how === 'dismiss') return r2(INC.dismiss(G, +id)); return r2(INC.act(G, +id, how)); }
    case 'back_proxy': { const w = need(); if (w) return res(false, w); return r2(IV.backProxy(G, i, t, arg)); }
    case 'cut_banks': { const w = need(); if (w) return res(false, w); return r2(IV.cutBanks(G, i, t)); }
    case 'seize_reserves': { const w = need(); if (w) return res(false, w); return r2(IV.seizeReserves(G, i, t)); }
    case 'precision_strike': { const w = need(); if (w) return res(false, w); return r2(IV.precisionStrike(G, i, t, arg)); }
    case 'no_fly_zone': { const w = need(); if (w) return res(false, w); return r2(IV.toggleNfz(G, i, t)); }
    case 'regime_change': { const w = need(); if (w) return res(false, w); return r2(IV.regimeChange(G, i, t, { purge: arg === 'purge' })); }
    case 'occupation': { const w = need(); if (w) return res(false, w); return r2(arg === 'reconstruct' ? IV.reconstruct(G, i, t) : arg === 'elections' ? IV.holdElections(G, i, t) : arg === 'leave' ? IV.leave(G, i, t) : arg === 'purge' ? IV.setPurge(G, i, t) : { ok: false, msg: 'unknown occupation step' }); }
    case 'counter_terror': { const [k, v] = arg.split(':'); if (k === 'watch' || k === 'screen') return r2(TR.setCT(G, i, k, +v)); const gp = TR.groups(G).find(x => x.id === +v); if (!gp) return res(false, 'no such group'); if (k === 'raid') return r2(TR.raid(G, i, gp.id, gp.cells[i] ? i : gp.home)); if (k === 'drone') return r2(TR.droneStrike(G, i, gp.id)); return res(false, 'unknown counter-terror step'); }
    case 'propose_law': { const [k, v] = arg.split('='); return r2(SO.propose(G, i, k, v)); }
    case 'religion': { const [k, v] = arg.split('='); return r2(SO.setReligion(G, i, k, k === 'fund' ? +v : v)); }
    case 'media': { const [k, v] = arg.split(':'); if (k === 'theme') return r2(MD.setMedia(G, i, 'theme', v)); if (k === 'campaign') return r2(MD.campaign(G, i, v, t)); if (k === 'license') return r2(MD.setMedia(G, i, 'lic', v)); if (k === 'platforms') return r2(MD.setMedia(G, i, 'plat', v)); return res(false, 'unknown media step'); }
    case 'economy': { const [k, v] = arg.split(':'); const map = { rate: ['rate', +v], cb: ['cb', v], subsidy_energy: ['subE', +v], subsidy_food: ['subF', +v], health: ['health', +v], lockdown: ['lock', v === 'on' ? 'lockdown' : 'none'], borders: ['border', v === 'closed'] }; if (k === 'corruption') return r2(LV.corruptionDrive(G, i, v)); const m = map[k]; if (!m) return res(false, 'unknown economic step'); const r = LV.setLiving(G, i, m[0], m[1]); return res(r.ok, r.msg || (r.ok ? 'set' : 'refused')); }
    default: return res(false, `unknown action ${a.do}`);
  }
}
const SERIOUS = new Set(['declare_war', 'offer_peace', 'stage_false_flag', 'back_proxy', 'cut_banks', 'seize_reserves', 'precision_strike', 'no_fly_zone', 'regime_change', 'propose_alliance', 'cancel_treaty', 'sanction']);
export function applyDecisions(G, picks, out) {
  const { S, W } = G; const X = ST(G); const P = S.player; const done = [];
  for (const r of Array.isArray(out) ? out : []) {
    const i = W.cidx[String(r?.code || '').toUpperCase()]; if (i == null || !picks.includes(i) || !S.nations[i].alive) continue;
    const stance = {}; for (const [c, v] of Object.entries(r.stance || {}).slice(0, 6)) { const j = W.cidx[String(c).toUpperCase()]; if (j != null && j !== i && STANCE[v] != null) stance[j] = v; }
    const plan = X.plans[i] = { t: S.t, goal: String(r.goal || '').slice(0, 120), assessment: String(r.assessment || '').slice(0, 260), stance, posture: ['mobilize', 'stand_down'].includes(r.posture) ? r.posture : 'steady', focus: X.plans[i]?.focus };
    const acts = []; const rej = [];
    for (const a of (Array.isArray(r.actions) ? r.actions : []).slice(0, 3)) {
      if (!a || !ACTIONS[a.do]) { rej.push(`${a?.do}: not an action`); continue; }
      let res; try { res = execute(G, i, { do: a.do, target: a.target, arg: a.arg, why: String(a.why || '').slice(0, 120) }); } catch (e) { res = { ok: false, msg: 'error: ' + String(e.message || e).slice(0, 60) }; }
      acts.push({ do: a.do, target: a.target || null, arg: a.arg ?? null, why: String(a.why || '').slice(0, 120), ok: res.ok, msg: res.msg });
      if (!res.ok) rej.push(`${a.do}${a.target ? ' ' + a.target : ''}: ${res.msg}`);
      else if (SERIOUS.has(a.do)) addNews(S, { kind: a.do === 'declare_war' ? 'war' : 'diplo', a: i, b: W.cidx[String(a.target || '').toUpperCase()] ?? null, head: `${nm(G, i)}: ${a.do.replace(/_/g, ' ')}${a.target ? ` (${nm(G, W.cidx[String(a.target).toUpperCase()])})` : ''}`, text: String(a.why || '').slice(0, 140) });
    }
    plan.actions = acts; X.rejected[i] = rej.slice(0, 4); X.last[i] = S.t; delete X.queue[i];
    const msg = String(r.message_to_player || '').trim().slice(0, 600); if (msg && i !== P) { const o = office(G, i); pushMsg(G, i, 'them', `${msg}\n— ${o.charAt(0).toUpperCase() + o.slice(1)}`); }
    if (X.consider) delete X.consider[i];
    X.log.push({ t: S.t, i, goal: plan.goal, assessment: plan.assessment, actions: acts }); if (X.log.length > 200) X.log.splice(0, X.log.length - 200);
    done.push(i);
  }
  return done;
}
// weekly: stances pull opinions; old plans expire (the rule AI takes over again)
export function weeklyStrategy(G) {
  const { S } = G; const X = S.strat; if (!X) return;
  for (const [k, p] of Object.entries(X.plans)) {
    const i = +k; if (!S.nations[i]?.alive || S.t - p.t > DAY * 45) { delete X.plans[k]; continue; }
    for (const [jk, v] of Object.entries(p.stance || {})) { const j = +jk; const want = STANCE[v]; const now = op(G, i, j); if (Math.abs(want - now) > 8) addOp(G, i, j, want > now ? 2 : -2); }
  }
}
export const planOf = (G, i) => { const p = G.S.strat?.plans?.[i]; return p && G.S.t - p.t < DAY * 45 ? p : null; };
// what the player can see of another government's thinking: depends on our spy network there (or an alliance)
export function readOf(G, i) { const P = G.S.player; const p = planOf(G, i); if (!p) return null; const lv = spyLevel(G, P, i); const close = allied(G, P, i); return lv >= 40 || close ? { full: true, ...p } : lv >= 15 ? { full: false, goal: p.goal, t: p.t } : null; }

// ---- the driver: called from the game loop; at most one request at a time ----
let busy = false; let pauseUntil = 0; let backoff = 5 * 60e3; export let lastError = ''; let lastAt = 0;
const pacificDay = () => { try { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' }); } catch { return new Date().toISOString().slice(0, 10); } };
export function settings(store, site = true) { let s = {}; try { s = JSON.parse(store?.getItem('war.ai.settings') || '{}'); } catch { } return { ...DEFAULTS, on: site, ...s }; }
// localStorage that never throws (it can be blocked inside some embeds)
export const localStore = () => ({ getItem: k => { try { return localStorage.getItem(k); } catch { return null; } }, setItem: (k, v) => { try { localStorage.setItem(k, v); } catch { } } });
let SITE = true; export function setSite(v) { SITE = !!v; }
export function saveSettings(store, s) { try { store?.setItem('war.ai.settings', JSON.stringify(s)); } catch { } }
export function usage(store) { let u = {}; try { u = JSON.parse(store?.getItem('war.ai.usage') || '{}'); } catch { } return u.day === pacificDay() ? u : { day: pacificDay(), n: 0 }; }
function count(store) { const u = usage(store); u.n++; try { store?.setItem('war.ai.usage', JSON.stringify(u)); } catch { } return u.n; }
export const status = () => ({ busy, pauseUntil, lastError, lastAt });
// is the AI writing and deciding right now? (when not, the built-in AI decides big things itself and voice.js writes)
export function isLive(G, ask, store, now = Date.now()) { if (!ask) return false; const s = settings(store, SITE); return !!s.on && now >= pauseUntil && usage(store).n < s.budget; }
export function shouldRun(G, ask, store, now = Date.now()) {
  if (!ask || busy || G.S.over || G.S.paused) return false; const s = settings(store, SITE); if (!s.on) return false;
  if (now < pauseUntil || now - lastAt < s.gapSec * 1000) return false; if (usage(store).n >= s.budget) return false;
  return G.S.t - ST(G).lastT >= DAY * s.everyDays;
}
export async function runReview(G, ask, store, opts = {}) {
  const s = settings(store, SITE); const picks = opts.picks || pickBatch(G, s.batch); if (!picks.length) return { used: 'none', done: [] };
  busy = true; lastAt = Date.now(); ST(G).lastT = G.S.t; count(store);
  try {
    const out = await ask(buildPrompt(G, picks), { max_tokens: 6000 });
    const done = applyDecisions(G, picks, out); ST(G).calls++; lastError = done.length ? '' : 'The AI answered without usable decisions.'; backoff = 5 * 60e3;
    return { used: 'ai', done };
  } catch (e) {
    const code = e?.code || ''; lastError = String(e?.message || e).slice(0, 160);
    if (code === 'rate_limited' || /429|quota|rate/i.test(lastError)) { pauseUntil = Date.now() + backoff; backoff = Math.min(backoff * 2, 60 * 60e3); }
    return { used: 'error', error: lastError, code, done: [] };
  } finally { busy = false; }
}
export function tickStrategist(G, ask, store, onDone) { if (!shouldRun(G, ask, store)) return false; runReview(G, ask, store).then(r => onDone?.(r)); return true; }
