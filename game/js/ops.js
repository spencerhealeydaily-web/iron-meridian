// Crossing operations (no DOM; runs in Node). Getting vehicles over a mountain border with no
// road is an operation, not a move: survey, build staging depots on both sides, haul the
// vehicles across in batches with cranes and winches (or fly the lighter ones with heavy-lift
// helicopters, or cable light guns over on a ropeway), then descend and reassemble.
// It takes real days, costs steel, oil and money, and the units in transit are out of their
// army, exposed on the mountain. DESIGN.md "Terrain and environment".
import { UNITS } from './data.js';
import { newArmy, addLog } from './state.js';
import { canPass, hasT, nm, pn, emit } from './sim.js';
import { mobilityOf } from './terrain.js';

// what each lifting method can carry
const CAN = {
  crane: () => true,                                                    // winched up, piece by piece: anything, tanks included
  heli: t => ['artillery', 'airdef', 'mech', 'bridging'].includes(t),  // external sling loads: no main battle tanks
  ropeway: t => ['artillery', 'airdef'].includes(t),                    // light guns and launchers on a cableway
};
const RATE = { crane: 1, heli: 1.5, ropeway: 0.7 }; // vehicles per day per rig / squadron
export const STAGES = [
  { k: 'survey', name: 'Survey the route', h: 24 },
  { k: 'staging', name: 'Build staging depots', h: 48, cost: { steel: 8, oil: 4, money: 0.3 } },
  { k: 'haul', name: 'Haul across' },
  { k: 'descend', name: 'Descend and reassemble', h: 24 },
];
const HAUL_COST = { oil: 2, money: 0.05 }; // per vehicle moved

const S_ = G => (G.S.ops ||= []);
const edgeOf = (G, from, to) => G.W.edges[from].find(e => e.to === to && !e.sea);
const lifters = a => ({ crane: a.u.filter(u => u.t === 'crane').length, heli: a.u.filter(u => u.t === 'heli').length, ropeway: a.u.filter(u => u.t === 'ropeway').length });
// the vehicles in the army that need lifting, and the best method for each
function cargoPlan(a) {
  const L = lifters(a); const out = [];
  for (const u of a.u) {
    if (UNITS[u.t].cls === 'air' || mobilityOf(u.t) !== 'vehicle' || u.t === 'crane') continue; // helicopters fly; the cranes stay to work the line
    const m = ['crane', 'heli', 'ropeway'].find(k => L[k] && CAN[k](u.t)); out.push({ u, m: m || null });
  }
  return out;
}

// One hour of hauling: each lifter type fills its own queue. Cranes take tanks first (only they can);
// helicopters and ropeways take what they can carry. Returns the units lifted this hour.
function haulHour(acc, L, k, rem, canPay) {
  const out = [];
  for (const m of ['crane', 'heli', 'ropeway']) {
    if (!L[m]) continue; acc[m] = (acc[m] || 0) + L[m] * RATE[m] / k / 24;
    while (acc[m] >= 1) {
      const pref = m === 'crane' ? rem.findIndex(p => !CAN.heli(p.u.t)) : -1; const i = pref >= 0 ? pref : rem.findIndex(p => CAN[m](p.u.t));
      if (i < 0) { acc[m] = Math.min(acc[m], 1); break; }
      if (canPay && !canPay()) { acc[m] = Math.min(acc[m], 1); return { out, stalled: true }; }
      out.push(rem.splice(i, 1)[0]); acc[m] -= 1;
    }
  }
  return { out, stalled: false };
}
// Can this army run a crossing operation into province `to`? Returns null if yes, else the reason.
export function opProblem(G, a, to) {
  const { S, W } = G; const n = S.nations[a.o]; const e = edgeOf(G, a.loc, to);
  if (!e) return 'Not a land border of this province';
  if (!e.mv || e.mv.v > 0) return 'Vehicles can already cross here by road';
  if (!canPass(G, a.o, S.prov.o[to])) return `You can't enter ${nm(G, S.prov.o[to])} territory`;
  if (a.path.length) return 'The army must be holding position';
  if (S_(G).some(o => o.army === a.id && !o.done)) return 'This army is already running an operation';
  if (!hasT(n, 'mtn1')) return 'Needs Mountain Engineering research';
  if (!a.u.some(u => u.t === 'engineer')) return 'Needs Engineers in the army';
  const plan = cargoPlan(a); if (!plan.length) return 'No vehicles in this army to bring across';
  const L = lifters(a); if (!L.crane && !L.heli && !L.ropeway) return 'Needs lifting gear: a Crane & Winch Rig, Heavy-Lift Helicopters or a Ropeway Rig';
  if (!plan.some(p => p.m)) return 'None of these vehicles can be lifted with the gear you have (tanks need cranes and winches)';
  return null;
}

// Time and cost estimate for planning
export function opEstimate(G, a, to) {
  const n = G.S.nations[a.o]; const plan = cargoPlan(a).filter(p => p.m); const L = lifters(a); const k = hasT(n, 'tunnel1') ? 0.7 : 1;
  const perDay = Object.entries(L).reduce((s, [m, c]) => s + (plan.some(p => CAN[m](p.u.t)) ? c * RATE[m] : 0), 0) / k;
  const rem = plan.slice(); const acc = {}; let haulH = 0; while (rem.length && haulH < 24 * 365) { haulH++; haulHour(acc, L, k, rem); }
  const hours = Math.round((STAGES[0].h + STAGES[1].h + STAGES[3].h) * k) + haulH;
  const cost = { steel: STAGES[1].cost.steel, oil: STAGES[1].cost.oil + HAUL_COST.oil * plan.length, money: STAGES[1].cost.money + HAUL_COST.money * plan.length };
  const left = cargoPlan(a).filter(p => !p.m).map(p => UNITS[p.u.t].name);
  return { units: plan.length, perDay: +perDay.toFixed(1), hours, cost, left: [...new Set(left)], methods: Object.keys(L).filter(m => L[m] && plan.some(p => CAN[m](p.u.t))) };
}

export function startOp(G, a, to) {
  const why = opProblem(G, a, to); if (why) return { ok: false, msg: why };
  const { S, W } = G; const e = edgeOf(G, a.loc, to); const k = hasT(S.nations[a.o], 'tunnel1') ? 0.7 : 1;
  const op = { id: (S.nextOp = (S.nextOp || 0) + 1), o: a.o, army: a.id, from: a.loc, to, stage: 0, left: Math.round(STAGES[0].h * k), k, t0: S.t,
    cargo: [], moved: 0, total: cargoPlan(a).filter(p => p.m).length, acc: {}, wait: null, done: false, res: null, range: e.terr?.range ?? -1 };
  S_(G).push(op);
  addLog(S, 'op', `${nm(G, a.o)} began a crossing operation from ${pn(G, a.loc)} into ${pn(G, to)}${op.range >= 0 ? ` over the ${W.terrain.ranges[op.range]}` : ''}.`, { p: to, a: a.o });
  emit(G, { type: 'op', op, ev: 'start' }); return { ok: true, op };
}

export function cancelOp(G, op, why) {
  const { S } = G; if (op.done) return;
  const a = S.armies.find(x => x.id === op.army);
  if (op.cargo.length) { // units on the line come back down to the start side
    const home = a && a.loc === op.from ? a : newArmy(S, op.o, op.from, []); home.u.push(...op.cargo); op.cargo = [];
  }
  op.done = true; op.res = 'cancelled'; addLog(S, 'op', `Crossing operation into ${pn(G, op.to)} called off${why ? ': ' + why : ''}.`, { p: op.from, a: op.o });
  emit(G, { type: 'op', op, ev: 'cancel' });
}

function pay(n, c, op) { for (const [r, v] of Object.entries(c)) if ((n[r] || 0) < v) return r; for (const [r, v] of Object.entries(c)) { n[r] -= v; if (op) (op.spent ||= {})[r] = ((op.spent[r] || 0) + v); } return null; }

// hourly
export function tickOps(G) {
  const { S } = G; if (!S.ops?.length) return;
  for (const op of S.ops) {
    if (op.done) continue;
    const a = S.armies.find(x => x.id === op.army); const n = S.nations[op.o];
    // the operation needs its army at the start side with engineers and its lifting gear
    const ok = a && a.loc === op.from && !a.path.length && a.u.some(u => u.t === 'engineer');
    if (!ok) { op.wait = a ? (a.loc !== op.from || a.path.length ? 'The army left the start of the line' : 'No engineers left in the army') : 'The army was destroyed'; continue; }
    op.wait = null;
    const st = STAGES[op.stage];
    if (st.k === 'haul') {
      const plan = cargoPlan(a).filter(p => p.m);
      if (!plan.length) { op.stage++; op.left = Math.round(STAGES[op.stage].h * op.k); continue; }
      if (typeof op.acc !== 'object') op.acc = {};
      let miss = null; const r = haulHour(op.acc, lifters(a), op.k, plan, () => !(miss = pay(n, HAUL_COST, op)));
      for (const { u } of r.out) { a.u.splice(a.u.indexOf(u), 1); op.cargo.push(u); op.moved++; } // on the mountain now
      if (r.stalled) op.wait = `Waiting for ${miss}`;
      continue;
    }
    if (op.left === Math.round(st.h * op.k) && st.cost) { const miss = pay(n, st.cost, op); if (miss) { op.wait = `Waiting for ${miss}`; continue; } op.paid = op.stage; }
    if (--op.left > 0) continue;
    if (st.k === 'descend') { // the hauled vehicles reassemble on the far side
      const S2 = S; const far = newArmy(S2, op.o, op.to, []); far.u = op.cargo; op.cargo = []; op.done = true; op.res = 'done'; op.farArmy = far.id;
      addLog(S, 'op', `Crossing operation complete: ${op.moved} vehicle${op.moved === 1 ? '' : 's'} reassembled in ${pn(G, op.to)}.`, { p: op.to, a: op.o });
      emit(G, { type: 'op', op, ev: 'done' }); continue;
    }
    op.stage++; const nx = STAGES[op.stage]; op.left = nx.h ? Math.round(nx.h * op.k) : 0;
    emit(G, { type: 'op', op, ev: 'stage' });
  }
  if (S.ops.length > 20) S.ops = S.ops.filter(o => !o.done || S.t - o.t0 < 24 * 30);
}

// progress 0..1 for display
export function opProgress(op) {
  if (op.done) return 1; const stH = [24, 48, 0, 24].map(h => h * op.k); const haulShare = 0.5;
  const pre = op.stage === 0 ? (1 - op.left / stH[0]) * 0.1 : op.stage === 1 ? 0.1 + (1 - op.left / stH[1]) * 0.2 : 0.3;
  if (op.stage <= 1) return pre;
  if (op.stage === 2) return 0.3 + haulShare * (op.total ? op.moved / op.total : 1);
  return 0.8 + 0.2 * (1 - op.left / stH[3]);
}
