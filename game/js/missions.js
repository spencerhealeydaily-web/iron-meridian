import {fileMission} from './serviceRecords.js';
// The operations board: short missions with a deadline and a reward, so there is always a goal within reach,
// and covert missions that play out in three phases (infiltrate, act, get out) that can each go wrong.
// Offers are refreshed every game day from the situation (wars, borders, research, building); the player
// accepts up to MAX_ACTIVE. Rewards: money (days of income), research points, and experience for a general.
import { getB, setB, addLog, addNews } from './state.js';
import { TECHS } from './data.js';
import { op, addOp, atWar, enemiesOf, allied } from './sim.js';
import { giveXP } from './command.js';

export const MAX_ACTIVE = 3;
const H = 24;
const nm = (G, i) => G.W.countries[G.W.codes[i]].name;
const pn = (G, p) => G.W.provinces[p].n;
const inc = G => Math.max(0.05, G.S.flow?.[G.S.player]?.money ?? 0.1);
const units = (G, i) => G.S.armies.reduce((t, a) => t + (a.o === i ? a.u.length : 0), 0);
export const opsOf = G => (G.S.board ||= { offers: [], active: [], covert: [], done: 0, failed: 0, n: 0, last: -1 });

// ---- offers ----
function candidates(G) {
  const { S, W } = G; const P = S.player; const out = []; const R = G.rnd;
  const mine = []; for (let p = 0; p < W.P; p++) if (S.prov.o[p] === P) mine.push(p);
  const foes = new Set(enemiesOf(G, P));
  if (foes.size) {
    const front = new Set(), targets = new Set();
    for (const p of mine) for (const q of W.provinces[p].nb || []) if (q < W.P && foes.has(S.prov.o[q])) { front.add(p); targets.add(q); }
    const tl = [...targets]; if (tl.length) { const q = tl[Math.floor(R() * tl.length)]; out.push({ kind: 'take', p: q, days: 4, title: `Take ${pn(G, q)}`, desc: `Capture ${pn(G, q)} from ${nm(G, S.prov.o[q])}.`, pay: 3, rp: 10, xp: 30 }); }
    const fl = [...front]; if (fl.length) { const p = fl[Math.floor(R() * fl.length)]; out.push({ kind: 'hold', p, days: 4, title: `Hold ${pn(G, p)}`, desc: `Keep ${pn(G, p)} in our hands; the enemy is next door.`, pay: 2, rp: 5, xp: 20 }); }
  }
  const spots = mine.filter(p => getB(S, p, 'industry') < 3 && !S.prov.q[p].length).sort((a, b) => (S.prov.gdp[b] || 0) - (S.prov.gdp[a] || 0)).slice(0, 8);
  if (spots.length) { const p = spots[Math.floor(R() * spots.length)]; out.push({ kind: 'build', p, k: 'industry', lv: getB(S, p, 'industry'), days: 6, title: `Industrialize ${pn(G, p)}`, desc: `Raise the industry level of ${pn(G, p)}.`, pay: 2, rp: 15 }); }
  const n = S.nations[P]; const N = Math.max(2, Math.round(units(G, P) * 0.1));
  out.push({ kind: 'raise', base: units(G, P), need: N, days: 5, title: `Raise ${N} formations`, desc: `Train ${N} new formations of any kind.`, pay: 2, rp: 5 });
  const open = TECHS.filter(t => !n.techs.includes(t.id) && (t.req || []).every(r => n.techs.includes(r)));
  if (open.length) out.push({ kind: 'research', base: n.techs.length, days: 6, title: 'Push research', desc: 'Complete one new technology.', pay: 1, rp: 25 });
  const friends = S.nations.map((x, i) => i).filter(i => i !== P && S.nations[i].alive && !atWar(G, i, P) && op(G, i, P) > -20 && op(G, i, P) < 45);
  if (friends.length) { const j = friends[Math.floor(R() * friends.length)]; out.push({ kind: 'ties', j, to: Math.min(100, op(G, j, P) + 25), days: 8, title: `Win over ${nm(G, j)}`, desc: `Raise ${nm(G, j)}'s opinion of us to ${Math.min(100, op(G, j, P) + 25)} (gifts, trade, treaties).`, pay: 2, rp: 10 }); }
  return out;
}
export function refreshOffers(G) {
  const o = opsOf(G); const S = G.S; const day = Math.floor(S.t / H); if (o.last === day && o.offers.length) return; o.last = day;
  const busy = new Set(o.active.map(m => m.kind + (m.p ?? m.j ?? '')));
  o.offers = candidates(G).filter(m => !busy.has(m.kind + (m.p ?? m.j ?? ''))).sort(() => G.rnd() - 0.5).slice(0, 3).map(m => ({ ...m, id: ++o.n }));
}
export function accept(G, id) {
  const o = opsOf(G); const k = o.offers.findIndex(m => m.id === id); if (k < 0) return { ok: false, msg: 'That mission is no longer offered' };
  if (o.active.length >= MAX_ACTIVE) return { ok: false, msg: `At most ${MAX_ACTIVE} missions at once` };
  const m = o.offers.splice(k, 1)[0]; m.startLosses=G.S.totalCombatLosses||0; m.t = G.S.t; m.due = G.S.t + m.days * H; o.active.push(m);
  return { ok: true, msg: `Mission accepted: ${m.title} (${m.days} game days).` };
}
export function abandon(G, id) { const o = opsOf(G); const k = o.active.findIndex(m => m.id === id); if (k < 0) return false; closeMission(G,o.active[k],'Abandoned'); o.active.splice(k, 1); o.failed++; return true; }

const met = (G, m) => {
  const { S } = G; const P = S.player; const n = S.nations[P];
  switch (m.kind) {
    case 'take': return S.prov.o[m.p] === P;
    case 'build': return getB(S, m.p, m.k) > m.lv;
    case 'raise': return units(G, P) >= m.base + m.need;
    case 'research': return n.techs.length > m.base;
    case 'ties': return op(G, m.j, P) >= m.to;
    case 'hold': return S.t >= m.due && S.prov.o[m.p] === P;
  }
  return false;
};
const lost = (G, m) => m.kind === 'hold' && G.S.prov.o[m.p] !== G.S.player;

function reward(G, m) {
  const { S } = G; const n = S.nations[S.player]; const cash = +(inc(G) * m.pay).toFixed(2);
  n.money += cash; n.rp += m.rp || 0;
  let who = '';
  if (m.xp) { const a = S.armies.filter(x => x.o === S.player).sort((x, y) => (x.loc === m.p ? -1 : 0) - (y.loc === m.p ? -1 : 0) || y.u.length - x.u.length)[0]; if (a) who = giveXP(G, a, m.xp); }
  return `+$${cash >= 1 ? cash.toFixed(1) + 'B' : Math.round(cash * 1000) + 'M'}${m.rp ? `, +${m.rp} research` : ''}${who ? `, ${who}` : ''}`;
}

function closeMission(G,m,result){
  const {S}=G;
  const losses=m.startLosses==null?'No baseline':((S.totalCombatLosses||0)-m.startLosses)+' combat units lost nationwide during mission';
  fileMission(S,{objective:m.title,result,losses,cost:'No separate mission fee',confidence:'Confirmed',ready:'Mission slot released'});
}
// every game hour
export function missionsTick(G, ctx) {
  const { S } = G; const o = opsOf(G);
  if (S.t % H === 0) refreshOffers(G);
  for (const m of [...o.active]) {
    if (lost(G, m) || (S.t >= m.due && !met(G, m))) { o.active.splice(o.active.indexOf(m), 1); o.failed++; closeMission(G,m,lost(G,m)?'Province lost':'Deadline missed'); addLog(S, 'ops', `Mission failed: ${m.title}.`); ctx?.emit({ type: 'mission', ok: false, m }); continue; }
    if (met(G, m)) { o.active.splice(o.active.indexOf(m), 1); o.done++; const r = reward(G, m); closeMission(G,m,'Completed · '+r); addLog(S, 'ops', `Mission complete: ${m.title} (${r}).`); ctx?.emit({ type: 'mission', ok: true, m, r }); }
  }
  covertTick(G, ctx);
}

// ---- covert missions ----
export const COVERT = {
  steal: { name: 'Steal technology', desc: 'Lift research from their labs: we gain one of their technologies we lack (or research points).', odds: [0.85, 0.65, 0.85], cost: 2 },
  sabotage: { name: 'Sabotage industry', desc: 'Knock out a level of industry in one of their big cities.', odds: [0.85, 0.7, 0.8], cost: 1.5 },
  unrest: { name: 'Stir unrest', desc: 'Fund opposition and leaks: their stability falls.', odds: [0.9, 0.75, 0.9], cost: 1 },
};
export const PHASES = ['Infiltrate', 'Act', 'Get out'];
const PHASE_H = 8; // game hours per phase
export const covertCost = (G, kind) => +(inc(G) * COVERT[kind].cost).toFixed(2);
export function launchCovert(G, j, kind) {
  const { S } = G; const P = S.player; const n = S.nations[P]; const o = opsOf(G); const K = COVERT[kind];
  if (!K || j === P || !S.nations[j]?.alive) return { ok: false, msg: 'No such target' };
  if (o.covert.some(c => c.j === j)) return { ok: false, msg: `Our agents are already working in ${nm(G, j)}` };
  if (o.covert.length >= 2) return { ok: false, msg: 'At most 2 covert missions at once' };
  const cost = covertCost(G, kind); if (n.money < cost) return { ok: false, msg: 'Not enough money' };
  n.money -= cost;
  const edge = (n.techs.filter(t => /cyber|intel|spy/.test(t)).length - S.nations[j].techs.filter(t => /cyber|intel|spy/.test(t)).length) * 0.03;
  o.covert.push({ id: ++o.n, j, kind, cost, t: S.t, phase: 0, next: S.t + PHASE_H, edge, log: [] });
  return { ok: true, msg: `${K.name} in ${nm(G, j)}: agents on their way (3 phases, about ${PHASE_H * 3} game hours).` };
}
export const covertOdds = (c, ph) => Math.max(0.2, Math.min(0.97, COVERT[c.kind].odds[ph] + c.edge));

function covertReport(G,c,who,result){
  fileMission(G.S,{objective:COVERT[c.kind].name+' · '+who,result,confidence:'Agent report',
    losses:c.phase===2&&!result.startsWith('Completed')?'Team captured':'No capture reported',
    cost:c.cost==null?'Cost unrecorded':'$'+c.cost.toFixed(3)+'B',ready:'Covert slot released'});
}
function covertTick(G, ctx) {
  const { S } = G; const o = opsOf(G); const P = S.player;
  for (const c of [...o.covert]) {
    if (S.t < c.next) continue;
    const ok = G.rnd() < covertOdds(c, c.phase); const who = nm(G, c.j);
    if (!ok) {
      o.covert.splice(o.covert.indexOf(c), 1);
      if (c.phase === 2) { c.log.push('Caught on the way out.'); addOp(G, c.j, P, -15); addNews(S, { kind: 'spy', a: c.j, b: P, head: `${who} catches foreign agents`, text: `${who} says it caught agents working for ${nm(G, P)}.` }); }
      else if (c.phase === 1) { c.log.push('Blown during the operation; the team got away.'); addOp(G, c.j, P, -6); }
      else c.log.push('The cover was blown before they got in. Nothing gained.');
      o.failed++; covertReport(G,c,who,c.log.at(-1)); addLog(S, 'ops', `Covert mission in ${who} failed: ${c.log.at(-1)}`); ctx?.emit({ type: 'covert', ok: false, c }); continue;
    }
    c.log.push(`${PHASES[c.phase]}: done.`);
    if (c.phase === 1) c.result = covertEffect(G, c);
    c.phase++; c.next = S.t + PHASE_H;
    if (c.phase >= 3) { o.covert.splice(o.covert.indexOf(c), 1); o.done++; covertReport(G,c,who,'Completed · '+c.result); addLog(S, 'ops', `Covert mission in ${who} succeeded: ${c.result}`); ctx?.emit({ type: 'covert', ok: true, c }); }
  }
}
function covertEffect(G, c) {
  const { S, W } = G; const P = S.player; const me = S.nations[P]; const them = S.nations[c.j];
  if (c.kind === 'steal') {
    const t = them.techs.filter(x => !me.techs.includes(x) && (TECHS.find(y => y.id === x)?.req || []).every(r => me.techs.includes(r)));
    if (t.length) { const id = t[Math.floor(G.rnd() * t.length)]; me.techs.push(id); return `we obtained ${TECHS.find(y => y.id === id)?.name || id}.`; }
    me.rp += 40; return 'nothing we lacked, but the files were worth 40 research points.';
  }
  if (c.kind === 'sabotage') {
    let best = -1, g = -1; for (let p = 0; p < W.P; p++) if (S.prov.o[p] === c.j && getB(S, p, 'industry') > 0 && (S.prov.gdp[p] || 0) > g) { g = S.prov.gdp[p]; best = p; }
    if (best >= 0) { const lv = getB(S, best, 'industry'); setB(S, best, 'industry', lv - 1); return `industry in ${pn(G, best)} cut to level ${lv - 1}.`; }
    them.money = Math.max(0, them.money * 0.95); return 'a fire at a depot cost them 5% of their treasury.';
  }
  them.stab = Math.max(0, (them.stab ?? 50) - 8); return `${nm(G, c.j)}'s stability fell by 8.`;
}
