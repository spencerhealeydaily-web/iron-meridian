// Crossing operations (no DOM; runs in Node). Getting vehicles over a mountain border with no
// road is an operation, not a move: survey, build staging depots on both sides, haul the
// vehicles across in batches with cranes and winches (or fly the lighter ones with heavy-lift
// helicopters, or cable light guns over on a ropeway), then descend and reassemble.
// It takes real days, costs steel, oil and money, and the units in transit are out of their
// army, exposed on the mountain. DESIGN.md "Terrain and environment".
import { UNITS } from './data.js';
import { newArmy, addLog } from './state.js';
import { canPass, hasT, nm, pn, emit, atWar, allied, maxHP } from './sim.js';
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
  const snowed = e.sn?.closed && !(e.wk?.tunnel && !e.wk.cut);
  if (!e.mv || (!snowed && (e.mv.v > 0 || (e.wk && (e.wk.road || e.wk.tunnel) && !e.wk.cut)))) return 'Vehicles can already cross here by road';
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
  if (op.cargo.length && opThreats(G, op).startLost) { op.stranded = true; return; } // can't come back down a side the enemy holds
  const a = S.armies.find(x => x.id === op.army);
  if (op.cargo.length) { // units on the line come back down to the start side
    const home = a && a.loc === op.from ? a : newArmy(S, op.o, op.from, []); home.u.push(...op.cargo); op.cargo = [];
  }
  op.done = true; op.res = 'cancelled'; addLog(S, 'op', `Crossing operation into ${pn(G, op.to)} called off${why ? ': ' + why : ''}.`, { p: op.from, a: op.o });
  emit(G, { type: 'op', op, ev: 'cancel' });
}

function pay(n, c, op) { for (const [r, v] of Object.entries(c)) if ((n[r] || 0) < v) return r; for (const [r, v] of Object.entries(c)) { n[r] -= v; if (op) (op.spent ||= {})[r] = ((op.spent[r] || 0) + v); } return null; }

// ---------- the enemy: air strikes, contested landing zones, ambushes, sabotage, stranding ----------
const R_AIR = { fighter: 900, drone: 1200, bomber: 2500 }; // km: combat radius that puts the line in reach of enemy aircraft
function km(W, a, b) { const p = W.provinces[a], q = W.provinces[b]; const r = Math.PI / 180, dl = (q.lat - p.lat) * r, dn = (q.lon - p.lon) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(p.lat * r) * Math.cos(q.lat * r) * Math.sin(dn / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); }
const AIR_W = { bomber: 1.5, drone: 1, fighter: 0.6 };
// distance to the middle of the line, where the depots and the haul actually are
function kmMid(W, p, op) { const a = W.provinces[op.from], b = W.provinces[op.to]; const m = { lat: (a.lat + b.lat) / 2, lon: (a.lon + b.lon) / 2 }; const q = W.provinces[p]; const r = Math.PI / 180, dl = (m.lat - q.lat) * r, dn = (m.lon - q.lon) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(q.lat * r) * Math.cos(m.lat * r) * Math.sin(dn / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); }
// What the enemy can throw at this operation right now. Pure read of the world: used by the tick and the UI.
export function opThreats(G, op) {
  const { S, W } = G; const foe = o => atWar(G, o, op.o); const a = S.armies.find(x => x.id === op.army);
  let air = 0, cover = 0; const near = [];
  for (const x of S.armies) {
    if (!x.u.some(u => AIR_W[u.t])) continue;
    const d = Math.min(km(W, x.loc, op.from), km(W, x.loc, op.to), kmMid(W, x.loc, op));
    for (const u of x.u) {
      if (!AIR_W[u.t] || d > R_AIR[u.t]) continue;
      if (foe(x.o)) air += AIR_W[u.t]; else if (allied(G, x.o, op.o) && u.t === 'fighter') cover += 0.8;
    }
  }
  if (a && a.loc === op.from) cover += a.u.filter(u => u.t === 'airdef').length * 1.2;
  const airNet = Math.max(0, air - cover);
  // ground: enemies in the landing zone (it can't be used) or next to it (ambushes on the descent)
  const inLZ = S.armies.filter(x => x.loc === op.to && foe(x.o) && x.u.some(u => UNITS[u.t].cls !== 'air' && UNITS[u.t].cls !== 'naval'));
  const lzStr = inLZ.reduce((t, x) => t + x.u.length, 0);
  const adj = new Set(W.provinces[op.to].nb); let ambush = 0;
  for (const x of S.armies) if (adj.has(x.loc) && x.loc !== op.from && foe(x.o)) ambush += x.u.filter(u => UNITS[u.t].cls === 'soft' || UNITS[u.t].cls === 'hard').length;
  // special forces within two borders of either end
  const ring = new Set([op.from, op.to]); for (const p of [op.from, op.to]) for (const q of W.provinces[p].nb) { ring.add(q); for (const r of W.provinces[q].nb) ring.add(r); }
  let sof = 0; for (const x of S.armies) if (ring.has(x.loc) && foe(x.o)) sof += x.u.filter(u => u.t === 'sof').length;
  const owner = S.prov.o[op.from]; const startLost = owner !== op.o && !allied(G, owner, op.o);
  return { air: +air.toFixed(1), cover: +cover.toFixed(1), airNet: +airNet.toFixed(1), lz: lzStr, ambush, sof, startLost };
}
export function threatLevel(t) { const v = t.airNet * 1 + (t.lz ? 6 : 0) + t.ambush * 0.4 + t.sof * 0.8 + (t.startLost ? 10 : 0); return v <= 0 ? 'none' : v < 3 ? 'low' : v < 8 ? 'high' : 'severe'; }
function hurt(G, op, units, lo, hi, why) {
  const n = G.S.nations[op.o]; let dead = 0, dmg = 0;
  for (const u of units) { const d = (lo + G.rnd() * (hi - lo)) * maxHP(n, u.t) / 100; u.hp -= d; dmg += d; if (u.hp <= 0.5) dead++; }
  const before = op.cargo.length; op.cargo = op.cargo.filter(u => u.hp > 0.5); const lost = before - op.cargo.length; op.lost = (op.lost || 0) + lost;
  if (dmg > 0) emit(G, { type: 'hits', hits: [{ loc: op.from, o: op.o, d: dmg }] });
  return { lost, dmg };
}
function report(G, op, kind, msg) {
  op.events ||= []; op.events.push({ t: G.S.t, kind, msg }); if (op.events.length > 12) op.events.shift();
  const quiet = (kind === 'strike' || kind === 'ambush') && G.S.t - (op.logT?.[kind] ?? -99) < 12; // repeated strikes: one log line per 12 h
  if (!quiet) { (op.logT ||= {})[kind] = G.S.t; addLog(G.S, 'op', msg, { p: op.from, a: op.o }); }
  emit(G, { type: 'op', op, ev: kind, msg, quiet });
}

// one hour of enemy action against a running operation
function enemyHour(G, op, a) {
  const t = opThreats(G, op); op.threat = threatLevel(t); const W = G.W; const where = `${pn(G, op.from)} → ${pn(G, op.to)}`;
  if (op.dep == null) op.dep = 0;
  // air strikes on the depots and on whatever hangs on the line
  if (t.airNet > 0 && op.stage >= 1 && G.rnd() < Math.min(0.25, 0.02 * t.airNet)) {
    const hit = 15 + G.rnd() * 20; op.dep = Math.max(0, op.dep - hit);
    const r = op.cargo.length ? hurt(G, op, op.cargo.filter(() => G.rnd() < 0.45), 8, 22) : { lost: 0 };
    if (a) for (const u of a.u.filter(u => ['crane', 'ropeway'].includes(u.t) && G.rnd() < 0.25)) u.hp -= 0.2 * maxHP(G.S.nations[op.o], u.t);
    if (a) a.u = a.u.filter(u => u.hp > 0.5);
    report(G, op, 'strike', `Air strike on the crossing ${where}: depots at ${Math.round(op.dep)}%${r.lost ? `, ${r.lost} vehicle${r.lost > 1 ? 's' : ''} destroyed on the line` : ''}.`);
    if (op.dep <= 0 && op.stage >= 2) { op.stage = 1; op.left = Math.round(STAGES[1].h * op.k); op.paid = null; report(G, op, 'depots', `Staging depots for ${where} destroyed. They must be rebuilt before hauling continues.`); }
  }
  // the landing zone is held by the enemy: nothing can reassemble; vehicles waiting at the top take fire
  if (t.lz && op.cargo.length && op.stage >= 2) {
    if (G.rnd() < Math.min(0.5, 0.08 + 0.02 * t.lz)) { const r = hurt(G, op, op.cargo.filter(() => G.rnd() < 0.5), 4, 12); if (r.lost) report(G, op, 'ambush', `Enemy fire on the descent into ${pn(G, op.to)}: ${r.lost} vehicle${r.lost > 1 ? 's' : ''} lost.`); }
  } else if (t.ambush && op.cargo.length && op.stage >= 2 && G.rnd() < Math.min(0.2, 0.02 * t.ambush)) {
    const r = hurt(G, op, op.cargo.filter(() => G.rnd() < 0.35), 10, 30); report(G, op, 'ambush', `Ambush on the descent into ${pn(G, op.to)}${r.lost ? `: ${r.lost} vehicle${r.lost > 1 ? 's' : ''} lost` : ''}.`);
  }
  // sabotage: cut cables, wreck winches, burn fuel; the line stops for a while
  if (t.sof && !op.sab && op.stage >= 1 && G.rnd() < Math.min(0.08, 0.01 * t.sof)) {
    op.sab = 12 + Math.round(G.rnd() * 18); const rig = a?.u.find(u => ['crane', 'ropeway'].includes(u.t) && G.rnd() < 0.5);
    if (rig) { rig.hp -= 0.4 * maxHP(G.S.nations[op.o], rig.t); a.u = a.u.filter(u => u.hp > 0.5); }
    report(G, op, 'sabotage', `Sabotage on the crossing ${where}: work stopped for ${op.sab} hours${rig ? `, a ${UNITS[rig.t].name} damaged` : ''}.`);
  }
  // stranded: the start of the line has fallen, so whatever is on the mountain can't go back
  if (t.startLost && op.cargo.length) {
    if (!op.stranded) { op.stranded = true; report(G, op, 'stranded', `${op.cargo.length} vehicle${op.cargo.length > 1 ? 's are' : ' is'} stranded on the mountain above ${pn(G, op.to)}: the start of the line has fallen.`); }
    hurt(G, op, op.cargo, 1.2, 2.2); // cold, no fuel, no resupply
  }
  if (op.cargo.length === 0 && op.stranded && op.stage >= 2) { op.done = true; op.res = 'lost'; report(G, op, 'lost', `The crossing into ${pn(G, op.to)} is lost: no vehicles survived on the mountain.`); }
  return t;
}
// Stranded vehicles (or anyone on the line) can push through: they come down at once, disorganised, into whatever waits below
export function pushThrough(G, op) {
  const { S } = G; if (op.done || !op.cargo.length) return { ok: false, msg: 'Nothing on the line to push through' };
  const t = opThreats(G, op); const n = S.nations[op.o];
  for (const u of op.cargo) u.hp = Math.min(u.hp, maxHP(n, u.t) * 0.7);
  const far = newArmy(S, op.o, op.to, []); far.u = op.cargo; op.cargo = []; op.done = true; op.res = 'pushed'; op.farArmy = far.id;
  report(G, op, 'pushed', `${far.u.length} vehicle${far.u.length > 1 ? 's' : ''} pushed down into ${pn(G, op.to)} without reassembling${t.lz ? ', straight into enemy troops' : ''}.`);
  return { ok: true, army: far };
}

// hourly
export function tickOps(G) {
  const { S } = G; if (!S.ops?.length) return;
  for (const op of S.ops) {
    if (op.done) continue;
    const a = S.armies.find(x => x.id === op.army); const n = S.nations[op.o];
    const t = enemyHour(G, op, a); if (op.done) continue;
    if (op.stranded) { op.wait = 'Stranded: the start of the line has fallen. Push through, or they will freeze on the mountain'; continue; }
    // the operation needs its army at the start side with engineers and its lifting gear
    const ok = a && a.loc === op.from && !a.path.length && a.u.some(u => u.t === 'engineer');
    if (!ok) { op.wait = a ? (a.loc !== op.from || a.path.length ? 'The army left the start of the line' : 'No engineers left in the army') : 'The army was destroyed'; continue; }
    if (op.sab > 0) { op.sab--; op.wait = `Sabotaged: repairs, ${op.sab + 1} h`; continue; }
    if (STAGES[op.stage].k === 'descend' && t.lz) { op.wait = `Landing zone held by the enemy in ${pn(G, op.to)}: clear it, or push through under fire`; continue; }
    op.wait = null;
    if (op.stage === 1) op.dep = Math.min(100, (op.dep || 0) + 100 / (STAGES[1].h * op.k)); // depots go up as they are built
    else if (op.stage > 1 && op.dep < 100) op.dep = Math.min(100, op.dep + 0.5); // field repairs
    const st = STAGES[op.stage];
    if (st.k === 'haul') {
      const plan = cargoPlan(a).filter(p => p.m);
      if (!plan.length) { op.stage++; op.left = Math.round(STAGES[op.stage].h * op.k); continue; }
      if (typeof op.acc !== 'object') op.acc = {};
      let miss = null; const r = haulHour(op.acc, lifters(a), op.k, plan, () => !(miss = pay(n, HAUL_COST, op)));
      for (const {u} of r.out) {
        const party=u.formation?a.u.filter(v=>v.formation===u.formation):[u];
        for(const v of party) { a.u.splice(a.u.indexOf(v),1); op.cargo.push(v); }
        op.moved++;
      } // on the mountain now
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
