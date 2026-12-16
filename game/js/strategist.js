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
import { fmtDate, addNews, addLog, getB } from './state.js';
import { office } from './voice.js';
import { BRANCHES } from './ai.js';
import { PATHS, pathOf } from './devpath.js';
import { rating } from './debt.js';
import { stabParts } from './politics.js';
import * as CR from './crime.js';
import * as MG from './migration.js';
import { TECHS, BUILDINGS } from './data.js';
import * as FR from './frontier.js';
import * as CO from './cosmos.js';
import * as FW from './frontwar.js';
import * as SC from './starcmd.js';
import * as EG from './endgame.js';
import * as SW from './starwar.js';
import { techCost } from './techtrade.js';

// The governing rulebook every review follows: how a competent government runs and develops a country.
export const RULEBOOK = `HOW A COMPETENT GOVERNMENT RUNS ITS COUNTRY (follow these unless the situation clearly demands otherwise):
1. Interests first: security, prosperity and the survival of the government, in the way this particular country and its system pursue them (a democracy answers to voters and courts, an autocracy to its elites and security services).
2. Grow the economy over decades: in peacetime put money into development and research; keep the treasury positive; avoid debt that markets punish; welfare enough to keep stability above 50.
3. Spend on the military in proportion to real threats: neighbours that are hostile and strong, wars under way, alliance duties. Do not build armies you cannot pay for; do not leave the country defenceless.
4. Research what the country needs: the economy and society first in peace, the arms that answer the threats it actually faces, intelligence when rivals are active. Nuclear weapons only for countries that already have them or face an existential threat. Big economies with space programmes race for artificial intelligence and for the Moon, Mars and beyond: claim the best sites before rivals do, defend them, and use AI's gains to pay for the people it puts out of work (retraining, robot taxes, a basic income) and keep advanced AI safe (alignment research, safety spending, regulation).
5. Fight inflation with an independent central bank and higher rates; subsidise food and energy only in a real crisis; build housing when prices outrun incomes; keep unemployment down; treat the drug trade and organised crime as threats to the state.
6. Laws should fit what the society believes; change them gradually, and only for a reason. Censorship, purges and emergency powers cost legitimacy and friends abroad.
7. Diplomacy before force: trade and agreements with partners, deterrence against rivals, coalitions against aggressors. Wars need a reason the public accepts, a fair chance of success, and an exit.
8. React to the news: attacks, incidents, sanctions, elections, protests, prices and disasters call for a response proportionate to their size; most weeks call for steady management, not drama.
9. Be consistent: keep to your goals unless something changes, and make your words match your deeds.`;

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
  ai_policy: 'arg: "ubi:<0-2>" or "retrain:<0-2>" or "robotax:<0-2>" or "compute:<0-2>" or "safety:<0-2>" or "reg:<open|licensed|restricted>" or, after superintelligence, "aiRights:<0-2>" / "aiGov:<0-2>" (AI in government), "augment:<0-2>" (brain-computer interfaces), "week4:<0|1>" (a four-day week), or "pact:<join|leave>" (the international pause on superintelligence) (artificial intelligence and automation)',
  space: 'arg: "port" (build a spaceport) or "build:<transport|lander|warship|torch>:<n>" or "colonize:<luna|mars|belt|europa|titan>" or "invade:<body>" (target: the country whose settlement to seize) or "strike" (target: a country at war with you; kinetic bombardment from orbit) or "supply:<$B 1-10>" (a supply run to your surface bases) or "flagship" (commission a command ship) / "flagship:<body>" (send it; forces there fight better and build faster) or "station:<ring|oneill>:<leo|l5|luna|mars|belt|europa|titan>" (orbital habitats that grow, pay and research) or "colony:<star>:<world 0-3>" (a colony ship) or "gate:<star>" or "ark" (into another universe) or "starfleet:<star>:<attack|blockade|escort>" (warships to another star, sealed orders) or "focus:<star>:<grow|industry|science|defend>" (standing orders, arriving at light speed) or "share:<ally code>" (a joint colony) or "law:<ost|strict|claims>" (put a space-law regime to a UN vote) or "probe:<acen|barnard|wolf|eri|tauceti|trappist>" (an interstellar probe) or "roe:<in|on|out>" (rules of engagement for autonomous weapons on the Frontier: human in the loop, on the loop, or full autonomy, which is deadlier but makes mistakes)',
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
    frontier: frontierFacts(G, i),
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
  return `You are the leaderships of several governments in "War", a present-day grand strategy game with the real countries of the world. The game never ends; decisions should follow from each government's real interests, history, alliances, doctrine and character, from the news below, and from what it can actually do. Do not act at random. Most weeks most governments make no dramatic move; a sound reason in the news or in their situation comes before war, strikes, covert operations or false flags. Respect deterrence: nuclear-armed countries and strong alliances are rarely attacked. Weigh public support, the economy and elections.
${RULEBOOK} One government is human-played (marked is_player): treat it as you would that country.
Each message must answer the latest request, identify a concrete shared concern from the supplied facts and give one specific next step. Use silence over empty pleasantries. Do not claim an action succeeded without evidence. When a government has reason to address the human player (the player wrote and awaits a reply, the player did something that affects it, it wants a deal, a warning, or an end to a war), write message_to_player as its head of government would: first person plural, specific, referring to real facts from the briefing, 1-4 sentences, no greeting formulas, never naming a real person. Otherwise leave it empty. A government's message and its actions must agree.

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
    case 'ai_policy': { const [k, v] = arg.split(':'); if (k === 'pact') return r2(v === 'leave' ? EG.leavePact(G, i) : EG.joinPact(G, i)); return r2(FR.setFrontier(G, i, k, k === 'reg' ? v : +v)); }
    case 'space': { const [k, v, n2] = arg.split(':'); const K = S.cos; const leo = K.fleets.find(f => f.o === i && f.at === 'leo' && !f.dest);
      if (k === 'port') return r2(CO.buildPort(G, i));
      if (k === 'roe') { const r = FW.setROE(G, i, v); return res(r.ok, r.ok ? `rules of engagement on the Frontier: ${FW.ROE[v].name}` : r.msg); }
      if (k === 'flagship') return r2(SC.flagOf(G, i) ? SC.flagGo(G, i, v) : SC.commission(G, i));
      if (k === 'station') return r2(SC.buildStation(G, i, v, n2 || 'l5'));
      if (k === 'law') return r2(EG.proposeLaw(G, i, v));
      if (k === 'colony') return r2(EG.sendColony(G, i, v, +n2 || 0));
      if (k === 'gate') return r2(EG.buildGate(G, i, v));
      if (k === 'ark') return r2(EG.launchArk(G, i));
      if (k === 'starfleet') return r2(SW.sendStarFleet(G, i, v, n2 || 'attack', 2, 1));
      if (k === 'focus') { const x = EG.initEnd(G).worlds.find(y => y.o === i && y.star === v); return x ? r2(EG.setFocus(G, i, x.id, n2)) : res(false, 'no colony there'); }
      if (k === 'share') { const j = W.cidx[v]; const s2 = (S.cos?.sites || []).find(x => x.o === i && x.co == null && !SW.isDyn(x.b)); return j == null || !s2 ? res(false, 'nothing to share') : r2(EG.shareSite(G, i, s2.id, j)); }
      if (k === 'probe') return r2(EG.launchProbe(G, i, v));
      if (k === 'supply') return r2(FW.supplyRun(G, i, Math.max(1, Math.min(10, +v || 1))));
      if (k === 'build') return r2(CO.buildShips(G, i, v, Math.max(1, Math.min(10, +n2 || 1))));
      if (k === 'colonize') { const site = CO.sitesOf(G, v).find(s => s.o === -1); if (!site) return res(false, 'no free site there'); const here = K.fleets.find(f => f.o === i && f.at === v && !f.dest && f.ships.transport); if (here) return r2(CO.colonize(G, i, site.id)); if (!leo?.ships.transport) return res(false, 'no transport in Earth orbit: build one first'); return r2(CO.sendFleet(G, i, leo.id, v, 'transport', { k: 'colonize', site: site.id })); }
      if (k === 'invade') { const w = need(); if (w) return res(false, w); const site = CO.sitesOf(G, v).filter(s => s.o === t).sort((a, b) => b.lvl - a.lvl)[0]; if (!site) return res(false, 'they have no settlement there'); const here = K.fleets.find(f => f.o === i && f.at === v && !f.dest && f.ships.lander); if (here) return r2(CO.invade(G, i, site.id)); if (!leo?.ships.lander) return res(false, 'no landers in Earth orbit'); return r2(CO.sendFleet(G, i, leo.id, v, 'war', { k: 'invade', site: site.id })); }
      if (k === 'strike') { const w = need(); if (w) return res(false, w); const p = S.nations[t].cap; return r2(CO.orbitalStrike(G, i, p)); }
      return res(false, 'unknown space order'); }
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
// ---- cabinet reviews: running the country at home ----
export function pickCabinet(G, size = DEFAULTS.batch) {
  const { S, W } = G; const P = S.player; const score = [];
  for (let i = 0; i < W.N; i++) {
    const n = S.nations[i]; if (i === P || !n.alive) continue; const since = (S.t - (n.policy?.t ?? -1e9)) / DAY; if (since < 30) continue;
    const e = LV.econOf(G, i); const trouble = (n.stab < 40 ? 20 : 0) + (e && e.col > 20 ? 15 : 0) + (e && e.unemp > e.nat + 2 ? 10 : 0) + (n.money < 0 ? 20 : 0);
    score.push([i, Math.log10(1 + (dailyIncome(G, i) || 0) * 1000) * 14 + Math.min(60, since * 0.5) + trouble * 0.6]); // big economies first, then countries in trouble
  }
  return score.sort((a, b) => b[1] - a[1]).slice(0, size).map(([i]) => i);
}
export function cabinetBrief(G, i) {
  const { S, W } = G; const n = S.nations[i]; const g = n.gov; const e = LV.econOf(G, i); const so = SO.socOf(G, i); const c = S.crime?.nat?.[i]; const m = S.migr?.nat?.[i]; const inc = dailyIncome(G, i) || 0;
  const parts = stabParts(G, i, { wars: enemiesOf(G, i).length }).parts.filter(([, v]) => v < -1).sort((a, b) => a[1] - b[1]).slice(0, 5).map(([k, v]) => `${k} ${R(v)}`);
  const avail = {}; for (const br of BRANCHES) { const o = TECHS.filter(t => t.br === br && !n.techs.includes(t.id) && t.req.every(r => n.techs.includes(r))).map(t => `${t.name} (${techCost(G, i, t.id)} RP: ${t.eff})`).slice(0, 3); if (o.length) avail[br] = o; }
  const blds = {}; for (const k of Object.keys(BUILDINGS)) blds[k] = 0; for (const p of W.coreProvs[i]) if (S.prov.o[p] === i) for (const k of Object.keys(BUILDINGS)) blds[k] += getB(S, p, k) || 0;
  let upkeep = 0; for (const a of S.armies) if (a.o === i) upkeep += a.u.length; const hostile = neighborsOf(G, i).filter(j => op(G, i, j) < -40).map(j => `${W.codes[j]} (strength ×${(nationStrength(G, j) / (nationStrength(G, i) + 1)).toFixed(1)})`);
  return {
    code: W.codes[i], name: nm(G, i), government: g?.regime, leader: n.lead ? LEADERS[n.lead.type].name : undefined, character: n.persona || undefined, development_level: ['', 'advanced', 'upper-middle', 'middle', 'developing', 'fragile'][n.tier],
    money: { income_per_day: fmtB(inc), treasury: fmtB(n.money), debt_vs_year_of_income: +((n.debt || 0) / Math.max(0.01, inc * 365)).toFixed(2), credit_rating: rating(G, i), budget_now: n.budget, research_points: R(n.rp) },
    economy: e ? { inflation: +e.infl.toFixed(1), rate: +e.rate.toFixed(1), central_bank: e.cb === 'indep' ? 'independent (sets the rate itself; you cannot)' : 'under government control (you set the rate)', unemployment: +e.unemp.toFixed(1), normal_unemployment: e.nat, inequality: R(e.ineq), prices_vs_start: { energy: R(e.energy), food: R(e.food), housing: R(e.house) }, cost_of_living_pain: R(e.col), subsidies: e.subs, health_funding: e.health, strike: e.strike > S.t || undefined } : undefined,
    development_path: pathOf(G, i)?.k || 'none', paths: Object.keys(PATHS), buildings: blds, army_units: upkeep, hostile_neighbours: hostile, wars: enemiesOf(G, i).map(j => W.codes[j]),
    stability: R(n.stab), stability_drags: parts, approval: g?.approval, legitimacy: g?.legit, unhappy_blocs: g ? Object.entries(g.blocs).filter(([, v]) => v < 40).map(([k, v]) => `${k} ${R(v)}`) : [], next_election_days: n.lead?.elect ? R((n.lead.elect - S.t) / DAY) : undefined,
    society: so ? { values: Object.fromEntries(Object.entries(so.val).map(([k, v]) => [k, R(v)])), misfit_laws: Object.keys(so.laws).filter(k => SO.lawFit(G, i, k).gap > 0.25), movements: so.moves.map(x => `${x.k} ${R(x.str)}`) } : undefined,
    crime: c ? { cartels: R(c.str), homicides_per_100k: c.hom, overdoses_per_100k: c.od && W.countries[W.codes[i]]?.pop ? +(c.od / (W.countries[W.codes[i]].pop / 1e5)).toFixed(1) : undefined, corruption: R(c.corr * 100) + '%', police: c.police, drug_law: c.law } : undefined,
    migration: m ? { policy: m.pol, arrivals_per_week: R(m.inW), leaving_per_week: R(m.outW), public_mood: +(m.mood || 0).toFixed(2) } : undefined,
    terror_threat: TR.threat(G, i), frontier: frontierFacts(G, i), research_options: avail, last_policy: n.policy ? { aims: n.policy.aims, days_ago: R((S.t - n.policy.t) / DAY) } : undefined,
  };
}
export function buildCabinetPrompt(G, picks) {
  return `You are the cabinets of several governments in "War", a present-day grand strategy game with the real countries of the world. The game never ends: run each country competently for the long term, the way its real government would at its best, and develop it at a realistic pace.
${RULEBOOK}

DATE: ${fmtDate(G.S.t)}. WORLD HEADLINES: ${JSON.stringify(worldBrief(G).headlines.slice(-10))}

For each country decide its home policy for the next few months:
- "budget": shares of gross income for research ("res"), development ("dev": growth) and welfare ("wel": stability), each 0-0.4; the rest pays the army, interest and savings. Typical peacetime: res 0.1-0.25, dev 0.1-0.3, wel 0.06-0.15. Lower them when the treasury is negative or debt is high.
- "army": grow | hold | shrink.
- "research": the branches to research, most important first, from ${JSON.stringify(BRANCHES)}.
- "build": building types to build first, from ${JSON.stringify(Object.keys(BUILDINGS))}.
- "path": a development path from the list (it can change only every two years), or "keep".
- "actions": up to 3 domestic actions from: ${JSON.stringify(Object.fromEntries(['propose_law', 'religion', 'media', 'economy', 'ai_policy', 'space', 'counter_terror', 'crime', 'migration'].map(k => [k, ACTIONS[k] || (k === 'crime' ? 'arg: "police:<0-2>" or "border:<0-2>" or "treat:<0-2>" or "drug_law:<prohibition|decrim|legal>" or "guns:<loose|moderate|strict>"' : 'arg: "policy:<open|managed|closed>" or "asylum:<restrictive|standard|generous>" or "program:<none|amnesty|deport>"')])))}. Laws: ${JSON.stringify(Object.fromEntries(Object.entries(SO.LAWS).map(([k, L]) => [k, Object.keys(L.opts)])))}.
- Only a government that controls its central bank can set the interest rate ("economy" rate:<percent>); with an independent bank, change policy by other means or take control first (cb:captured), which markets punish.
- "aims": what this cabinet is trying to achieve at home, max 20 words.
- "long_plan" (only for countries with a space programme; optional): {"text": "max 25 words", "stars": ["acen", "barnard", "wolf", "eri", "tauceti", "trappist"], "law": "ost|strict|claims", "pact": "join|stay_out|leave"}: the country's plan beyond Earth for the next months. Later reviews and its own officials are held to it, so keep it unless the world has changed.

COUNTRIES (their situation as their ministries report it):
${JSON.stringify(picks.map(i => cabinetBrief(G, i)))}

Reply with ONLY a JSON array: [{"code": "<code>", "aims": "...", "budget": {"res": 0.15, "dev": 0.2, "wel": 0.1}, "army": "hold", "research": ["Economy", "..."], "build": ["industry", "..."], "path": "keep", "actions": [{"do": "economy", "arg": "rate:6", "why": "max 15 words"}]}]`;
}
// where a government stands in the AI and space races (for both kinds of review)
function frontierFacts(G, i) {
  const { S, W } = G; const x = FR.frOf(G, i); const c = CO.cosmosSummary(G, i); const K = S.cos;
  const reach = Object.keys(CO.BODIES).filter(b => b !== 'leo' && !CO.BODIES[b].dyn && CO.canReach(G, i, b));
  const rivals = S.nations.map((n, j) => [j, CO.cosmosSummary(G, j)]).filter(([j, s]) => j !== i && s.sites).sort((a, b) => b[1].sites - a[1].sites).slice(0, 4).map(([j, s]) => `${W.codes[j]} ${s.sites} sites`);
  if (!x && !c.sites && !G.hasT(i, 'launch1')) return undefined;
  return { ai_level: FR.level(G, i), automation: x ? Math.round(x.auto) + '%' : undefined, workers_displaced: x ? +FR.displacedPts(G, i).toFixed(1) : undefined, ai_policy: x ? { ubi: x.ubi, retrain: x.retrain, robotax: x.robotax, compute: x.compute, safety: x.safety, reg: x.reg } : undefined, ai_risk: x ? Math.round(x.risk) : undefined,
    space: G.hasT(i, 'launch1') ? { spaceport: CO.portOf(G, i), can_reach: reach, settlements: c.sites, people_k: c.pop, ships: c.ships, free_sites: Object.fromEntries(reach.map(b => [b, CO.sitesOf(G, b).filter(s => s.o === -1).length])), rivals, ships_can_build: Object.keys(CO.SHIPS).filter(k => G.hasT(i, CO.SHIPS[k].need)), surface: c.sites ? { ...FW.frontSummary(G, i), roe: FW.roeOf(G, i), ...SC.starSummary(G, i) } : undefined, beyond: EG.endSummary(G, i), race: SW.raceFacts(G, i, spyLevel) } : undefined };
}
const num = (x, a, b, d) => { const v = +x; return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
export function applyCabinet(G, picks, out) {
  const { S, W } = G; const X = ST(G); const done = [];
  for (const r of Array.isArray(out) ? out : []) {
    const i = W.cidx[String(r?.code || '').toUpperCase()]; if (i == null || !picks.includes(i) || !S.nations[i].alive) continue; const n = S.nations[i];
    const b = r.budget || {}; let res = num(b.res, 0, 0.4, 0.12), dev = num(b.dev, 0, 0.4, 0.15), wel = num(b.wel, 0, 0.4, 0.08); const sum = res + dev + wel; if (sum > 0.7) { res *= 0.7 / sum; dev *= 0.7 / sum; wel *= 0.7 / sum; }
    const research = (Array.isArray(r.research) ? r.research : []).filter(x => BRANCHES.includes(x)).slice(0, 5); const build = (Array.isArray(r.build) ? r.build : []).filter(x => BUILDINGS[x]).slice(0, 4);
    if (r.long_plan && typeof r.long_plan === 'object') SW.setPlan(G, i, r.long_plan, 'gemini');
    n.policy = { t: S.t, aims: String(r.aims || '').slice(0, 160), budget: { res: +res.toFixed(3), dev: +dev.toFixed(3), wel: +wel.toFixed(3) }, army: ['grow', 'hold', 'shrink'].includes(r.army) ? r.army : 'hold', research, build, path: PATHS[r.path] ? r.path : null };
    const acts = [];
    for (const a of (Array.isArray(r.actions) ? r.actions : []).slice(0, 3)) {
      if (!a) continue; let res2;
      try {
        if (a.do === 'crime') { const [k, v] = String(a.arg || '').split(':'); const key = { police: 'police', border: 'border', treat: 'treat', drug_law: 'law', guns: 'gun' }[k]; res2 = key ? (CR.setPolicy(G, i, key, ['police', 'border', 'treat'].includes(key) ? +v : v) || { ok: true }) : { ok: false, msg: 'unknown crime policy' }; }
        else if (a.do === 'migration') { const [k, v] = String(a.arg || '').split(':'); const key = { policy: 'pol', asylum: 'asy', program: 'prog' }[k]; res2 = key ? (MG.setPolicy(G, i, key, v) || { ok: true }) : { ok: false, msg: 'unknown migration policy' }; }
        else if (['propose_law', 'religion', 'media', 'economy', 'ai_policy', 'space', 'counter_terror'].includes(a.do)) res2 = execute(G, i, { do: a.do, arg: a.arg, target: a.target });
        else res2 = { ok: false, msg: 'not a domestic action' };
      } catch (e) { res2 = { ok: false, msg: 'error: ' + String(e.message || e).slice(0, 60) }; }
      acts.push({ do: a.do, arg: a.arg ?? null, why: String(a.why || '').slice(0, 100), ok: res2?.ok !== false, msg: res2?.msg || '' });
    }
    n.policy.actions = acts;
    X.log.push({ t: S.t, i, kind: 'cabinet', goal: n.policy.aims, assessment: '', actions: acts }); if (X.log.length > 200) X.log.splice(0, X.log.length - 200);
    done.push(i);
  }
  return done;
}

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
  const s = settings(store, SITE); const X = ST(G); const kind = opts.kind || (X.nextKind === 'cabinet' ? 'cabinet' : 'foreign'); X.nextKind = kind === 'cabinet' ? 'foreign' : 'cabinet'; // alternate: foreign policy, then home affairs
  let picks = opts.picks || (kind === 'cabinet' ? pickCabinet(G, s.batch) : pickBatch(G, s.batch)); if (!picks.length && kind === 'cabinet' && !opts.picks) picks = pickBatch(G, s.batch); if (!picks.length) return { used: 'none', done: [] };
  const asCabinet = kind === 'cabinet' && (opts.picks || pickCabinet(G, s.batch).length);
  busy = true; lastAt = Date.now(); X.lastT = G.S.t; count(store);
  try {
    const out = await ask(asCabinet ? buildCabinetPrompt(G, picks) : buildPrompt(G, picks), { max_tokens: 6000 });
    const done = asCabinet ? applyCabinet(G, picks, out) : applyDecisions(G, picks, out); ST(G).calls++; lastError = done.length ? '' : 'The AI answered without usable decisions.'; backoff = 5 * 60e3;
    return { used: 'ai', done };
  } catch (e) {
    const code = e?.code || ''; lastError = String(e?.message || e).slice(0, 160);
    if (code === 'rate_limited' || /429|quota|rate/i.test(lastError)) { pauseUntil = Date.now() + backoff; backoff = Math.min(backoff * 2, 60 * 60e3); }
    return { used: 'error', error: lastError, code, done: [] };
  } finally { busy = false; }
}
export function tickStrategist(G, ask, store, onDone) { if (!shouldRun(G, ask, store)) return false; runReview(G, ask, store).then(r => onDone?.(r)); return true; }
