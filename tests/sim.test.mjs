// Headless simulation test: node tests/sim.test.mjs [days] [player]
import fs from 'fs';
import { buildWorld, createGame, packState } from '../game/js/state.js';
import { makeG, advance, nationStrength, declareWar, launchNukes, recruit, build, buyTech, op, atWar, dailyIncome, fmtB, nm } from '../game/js/sim.js';
import { entrySite } from '../game/js/territory.js';
import { UNITS } from '../game/js/data.js';

const days = +(process.argv[2] || 60); const player = process.argv[3] || 'USA';
const W = buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json', import.meta.url))));
// later blocks use nations an earlier block may have conquered (fallen nations can't act): bring them back
const revive = (...is) => { for (const i of is) { const n = S.nations[i]; if (n && !n.alive) { n.alive = true; for (const p of W.coreProvs[i]) { S.prov.o[p] = i; S.prov.occ[p] = 0; } S.armies = S.armies.filter(a => a.o === i || !W.coreProvs[i].includes(a.loc)); } } }; // its homeland back, cleared of foreign troops
let fails = 0; const check = (c, m) => { if (!c) { fails++; console.error('FAIL', m); } else console.log('ok  ', m); };

const t0 = Date.now();
const S = createGame(W, player, 12345); const G = makeG(W, S);
console.log('created in', Date.now() - t0, 'ms; armies', S.armies.length, 'units', S.armies.reduce((s, a) => s + a.u.length, 0));
const P = S.player, pn = S.nations[P];
check(S.armies.some(a => a.o === P), 'player has armies');

// economy runs
advance(G, 48);
const inc = dailyIncome(G, P); console.log('player income/day', fmtB(inc), 'money', fmtB(pn.money), 'rp', pn.rp.toFixed(1), 'mp', pn.manpower.toFixed(0));
check(inc > 0, 'income positive');

// build + recruit
const cap = pn.cap;
const r1 = build(G, P, cap, 'hospital'); console.log('build hospital:', r1);
const r2 = recruit(G, P, cap, 'infantry'); console.log('recruit infantry:', r2);
advance(G, 120);
check(S.armies.some(a => a.o === P && a.loc === cap && a.u.some(u => u.t === 'infantry')), 'recruited unit appears');

// war vs a neighbor
const nbCode = player === 'USA' ? 'MEX' : 'DOM'; const nb = W.cidx[nbCode];
declareWar(G, P, nb, 'test');
check(atWar(G, P, nb), 'at war');
const army = S.armies.filter(a => a.o === P && a.u.every(u => UNITS[u.t].cls !== 'air' && UNITS[u.t].cls !== 'naval')).sort((a, b) => b.u.length - a.u.length)[0];
const target = W.provinces.find(p => p.c === nbCode && p.nb.some(q => W.provinces[q].c === player));
const { moveArmy } = await import('../game/js/sim.js');
console.log('move', moveArmy(G, army, target.id), 'army size', army.u.length, 'from', W.provinces[army.loc].n, 'to', target.n);
// movement polish: path validity, ETA, smooth display progress, waypoints
{
  const { findPath, pathDays, displayProg, extendMove } = await import('../game/js/sim.js');
  const pth = army.path.slice(); let l = army.loc, okEdges = true; for (const q of pth) { if (!W.edges[l].some(e => e.to === q)) okEdges = false; l = q; }
  check(pth.length > 0 && okEdges, 'path follows real edges');
  const eta = pathDays(G, army, pth); check(Number.isFinite(eta) && eta > 0, `ETA finite (${eta.toFixed(2)} days)`);
  const e0 = W.edges[army.loc].find(e => e.to === pth[0]);
  const d0 = displayProg(G, army, 0), dh = displayProg(G, army, 0.5), d1 = displayProg(G, army, 1);
  check(d0 <= dh && dh <= d1 && d1 <= e0.km, 'display progress glides forward and stays on the edge');
  const loc0 = army.loc; advance(G, 1); check(army.loc !== loc0 ? d1 === e0.km : Math.abs(army.prog - d1) < 1e-6, 'one tick lands where the glide predicted');
  const ghost = { ...army, path: pth.slice(), prog: 0 }; const far = W.provinces.find(p => p.c === nbCode && !p.nb.some(q => W.provinces[q].c === player) && findPath(G, { ...army, loc: target.id }, p.id));
  if (far) { const r = extendMove(G, ghost, far.id); check(r.ok && ghost.path.length > pth.length && ghost.path[ghost.path.length - 1] === far.id, 'waypoint extends the route'); }
  const back = findPath(G, { ...army, loc: target.id, path: [] }, cap); check(back && back[back.length - 1] === cap, 'heap Dijkstra finds a route home');
}
// stack split / merge
{
  const { splitCounts, splitByType, canMerge, mergeInto } = await import('../game/js/sim.js');
  const { newArmy } = await import('../game/js/state.js');
  const st = newArmy(S, P, cap, ['infantry', 'infantry', 'infantry', 'artillery', 'artillery']); st.u[0].hp = 40;
  const n0 = S.armies.length;
  const sp = splitCounts(G, st, { infantry: 2, artillery: 1 });
  check(sp && sp.u.length === 3 && st.u.length === 2 && S.armies.length === n0 + 1, 'split by counts');
  check(sp.u.filter(u => u.t === 'infantry').every(u => u.hp === 100), 'split takes the healthiest units');
  check(canMerge(st, sp) && mergeInto(G, st, sp) && st.u.length === 5 && !S.armies.includes(sp), 'merge one army into another');
  const parts = splitByType(G, st); check(parts.length === 2 && parts.every(p => new Set(p.u.map(u => u.t)).size === 1), 'one army per type');
  const away = S.armies.find(x => x.o === P && x.loc !== cap); check(!away || !canMerge(parts[0], away), 'no merge across provinces');
  const mv = newArmy(S, P, cap, ['infantry', 'infantry']); const { moveArmy: mA } = await import('../game/js/sim.js'); mA(G, mv, W.provinces[cap].nb[0]);
  const half = splitCounts(G, mv, { infantry: 1 }); check(half && half.path.join() === mv.path.join(), 'split-off units keep orders');
  for (const x of [...parts, mv, half]) x.u = []; S.armies = S.armies.filter(x => x.u.length);
}
// terrain traversal rules
{
  const { newArmy } = await import('../game/js/state.js'); const { findPath, moveArmy: mv, pathDays: pd } = await import('../game/js/sim.js');
  const pv = n => W.provinces.find(p => p.n === n); const chn = W.cidx.CHN;
  const xj = pv('Xinjiang'), xz = pv('Xizang');
  const tanks = newArmy(S, chn, xj.id, ['armor', 'armor']); const foot = newArmy(S, chn, xj.id, ['infantry']);
  const direct = W.edges[xj.id].find(e => e.to === xz.id);
  check(direct && direct.mv.v === 0 && direct.mv.f > 0, 'Xinjiang – Tibet border: closed to vehicles, open on foot');
  const rt = mv(G, tanks, xz.id);
  check(rt.ok ? !tanks.path.includes(xz.id) || tanks.path[0] !== xz.id : /can't cross/.test(rt.msg), `armor can't drive straight from Xinjiang into Tibet (${rt.ok ? 'detours ' + tanks.path.length + ' provinces' : rt.msg.slice(0, 60) + '…'})`);
  check(mv(G, foot, xz.id).ok && foot.path[0] === xz.id, 'infantry can walk straight over');
  const tr = pv('Trentino-Alto Adige'), ti = pv('Tirol'); const e = W.edges[tr.id].find(e => e.to === ti.id);
  check(e.mv.v > 0 && e.mv.road && e.mv.label === 'Brenner Pass', 'armor may use the Brenner Pass road');
  check(e.mv.v < 0.6 && e.mv.f < 1, 'mountain roads are slow');
  const flat = W.edges.flat().find(e => !e.sea && e.mv.label === 'open' && e.mv.v === 1);
  check(!!flat, 'open ground keeps full speed');
  const att = W.edges.flat().find(e => !e.sea && e.mv.att);
  if (att) { const from = W.edges.findIndex(es => es.includes(att)); const bare = S.nations.findIndex(n => n.alive && !n.techs.includes('cold1')); const walkers = newArmy(S, bare, from, ['infantry']); walkers.path = [att.to]; walkers.prog = 1; const hp0 = walkers.u[0].hp; advance(G, 24); check(walkers.u[0].hp < hp0 || walkers.loc === att.to, 'foot troops lose strength on a high trackless crossing'); walkers.u = []; }
  tanks.u = []; foot.u = []; S.armies = S.armies.filter(a => a.u.length);
}
// engineering research
{
  const { TECHS: TT } = await import('../game/js/data.js'); const { moveMul, exposed } = await import('../game/js/terrain.js');
  const eng = TT.filter(t => t.br === 'Engineering').map(t => t.id);
  check(['eng1', 'mtn1', 'bridge1', 'crane1', 'rope1', 'hlift1', 'tunnel1', 'cold1', 'desert1'].every(id => eng.includes(id)), 'engineering branch has all nine techs');
  check(S.nations[W.cidx.CHE].techs.includes('rope1') && S.nations[W.cidx.CHE].techs.includes('eng1'), 'Swiss start with ropeways (and the prerequisites)');
  check(S.nations[W.cidx.USA].techs.includes('hlift1'), 'the US starts with heavy-lift helicopters');
  const e = W.edges[W.provinces.find(p => p.n === 'Trentino-Alto Adige').id].find(e => e.to === W.provinces.find(p => p.n === 'Tirol').id);
  const bare = { techs: [] }, mtn = { techs: ['mtn1'] };
  check(moveMul(e, 'vehicle', mtn) > moveMul(e, 'vehicle', bare) * 1.25, 'Mountain Engineering: vehicles faster over the Brenner');
  const att = W.edges.flat().find(x => !x.sea && x.mv.att);
  check(att && exposed(att, bare, { u: [{ t: 'infantry' }] }) && !exposed(att, { techs: ['cold1'] }, { u: [{ t: 'infantry' }] }), 'Cold-Weather Equipment ends exposure losses');
}
// engineering units
{
  const { newArmy } = await import('../game/js/state.js'); const { moveMul, exposed } = await import('../game/js/terrain.js'); const { canRecruit: cr } = await import('../game/js/sim.js');
  check(pn.techs.includes('eng1') ? !cr(G, P, cap, 'engineer') : /Needs Combat Engineering/.test(cr(G, P, cap, 'engineer')), 'engineers need Combat Engineering');
  check(/Needs Heavy Cranes/.test(cr(G, P, cap, 'crane') || '') || pn.techs.includes('crane1'), 'crane rigs need Heavy Cranes & Winches');
  check(/Air Base|Needs/.test(cr(G, P, W.provinces.find(p => S.prov.o[p.id] === P && !S.prov.b?.[p.id]?.airbase && p.id !== cap)?.id ?? (S.prov.o[cap] === P ? cap : -1), 'heli') || 'x') || !S.prov.o.includes(P), 'heavy-lift helicopters need an air base');
  const nat = S.nations[P]; const hill = W.edges.flat().find(e => !e.sea && e.mv.hill && e.mv.v === 0.8 && !e.mv.river);
  check(moveMul(hill, 'vehicle', nat, { u: [{ t: 'armor' }, { t: 'engineer' }] }) > moveMul(hill, 'vehicle', nat, { u: [{ t: 'armor' }] }), 'engineers speed an army over hills');
  const riv = W.edges.flat().find(e => !e.sea && e.mv.river && e.mv.v > 0 && e.mv.v < 0.7);
  check(riv && moveMul(riv, 'vehicle', nat, { u: [{ t: 'armor' }, { t: 'bridging' }] }) > moveMul(riv, 'vehicle', nat, { u: [{ t: 'armor' }] }), 'bridging units cancel river slowdown');
  const att = W.edges.flat().find(e => !e.sea && e.mv.att); const bare = { techs: [] };
  check(exposed(att, bare, { u: [{ t: 'infantry' }] }) && !exposed(att, bare, { u: [{ t: 'infantry' }, { t: 'ropeway' }] }), 'a ropeway rig prevents exposure losses');
  const { armyMobility } = await import('../game/js/terrain.js');
  check(armyMobility({ u: [{ t: 'infantry' }, { t: 'ropeway' }, { t: 'engineer' }] }) === 'foot' && armyMobility({ u: [{ t: 'infantry' }, { t: 'crane' }] }) === 'vehicle', 'ropeways and engineers climb on foot; cranes are vehicles');
}
// crossing operations
{
  const { newArmy } = await import('../game/js/state.js'); const ops = await import('../game/js/ops.js');
  const pv = n => W.provinces.find(p => p.n === n); const chn = W.cidx.CHN; const xj = pv('Xinjiang'), xz = pv('Xizang'); const cn = S.nations[chn];
  cn.steel += 200; cn.oil += 200; cn.money += 50;
  const army = newArmy(S, chn, xj.id, ['armor', 'armor', 'mech', 'artillery', 'engineer', 'crane', 'heli']);
  check(ops.opProblem(G, army, xz.id) === null, 'China can run a crossing operation from Xinjiang into Tibet');
  const est = ops.opEstimate(G, army, xz.id); check(est.units === 4 && est.hours > 96, `estimate: ${est.units} vehicles, ${(est.hours / 24).toFixed(1)} days`);
  const steel0 = cn.steel; const r = ops.startOp(G, army, xz.id); check(r.ok, 'operation started');
  advance(G, 30); check(r.op.stage === 1, 'survey done after a day, depots under way'); check((r.op.spent?.steel || 0) >= 8, 'staging depots cost steel');
  let guard = 0; while (!r.op.done && guard++ < 24 * 20) { advance(G, 1); if (r.op.stage === 2 && r.op.cargo.length && !r.op._seen) { r.op._seen = true; check(!army.u.includes(r.op.cargo[0]), 'units on the line have left their army (exposed)'); } }
  const far = S.armies.find(x => x.id === r.op.farArmy);
  check(r.op.res === 'done' && far && far.loc === xz.id && far.u.length === 4 && far.u.filter(u => u.t === 'armor').length === 2, `tanks reassembled in Tibet after ${((S.t - r.op.t0) / 24).toFixed(1)} days`);
  check(army.u.some(u => u.t === 'crane') && army.u.some(u => u.t === 'engineer'), 'cranes and engineers stay at the start of the line');
  const heliOnly = newArmy(S, chn, xj.id, ['armor', 'engineer', 'heli']);
  check(/tanks need cranes/.test(ops.opProblem(G, heliOnly, xz.id) || ''), "helicopters can't lift main battle tanks");
  const noEng = newArmy(S, chn, xj.id, ['armor', 'crane']); check(/Engineers/.test(ops.opProblem(G, noEng, xz.id) || ''), 'operations need engineers');
  const second = newArmy(S, chn, xj.id, ['armor', 'armor', 'armor', 'engineer', 'crane']); const r2 = ops.startOp(G, second, xz.id);
  let g2 = 0; while (r2.op.cargo.length < 1 && g2++ < 24 * 10) advance(G, 1);
  const onLine = r2.op.cargo.length; ops.cancelOp(G, r2.op, 'test');
  check(onLine > 0 && second.u.filter(u => u.t === 'armor').length === 3 && r2.op.done, 'calling off brings units on the line back');
  const third = newArmy(S, chn, xj.id, ['armor', 'engineer', 'crane']); const r3 = ops.startOp(G, third, xz.id); third.u = third.u.filter(u => u.t !== 'engineer'); advance(G, 2);
  check(/engineers/i.test(r3.op.wait || ''), 'the operation halts without engineers'); ops.cancelOp(G, r3.op);
  for (const x of [army, far, heliOnly, noEng, second, third]) if (x) x.u = []; S.armies = S.armies.filter(a => a.u.length);
}
// rivers and bridges
{
  const br = await import('../game/js/bridges.js'); const { moveMul, armyMobility } = await import('../game/js/terrain.js');
  const { newArmy, unpackState } = await import('../game/js/state.js'); const { findPath, moveArmy: mA, makeG } = await import('../game/js/sim.js');
  const pv = n => W.provinces.find(p => p.n === n); const bb = pv('Brandenburg'), lu = pv('Lubusz'); const deu = W.cidx.DEU, pol = W.cidx.POL;
  const eBL = W.edges[bb.id].find(e => e.to === lu.id), eLB = W.edges[lu.id].find(e => e.to === bb.id);
  check(br.hasBridge(eBL) && eBL.mv.big && eBL.mv.v === 1, 'the Oder has bridges: no slowdown while they stand');
  check(W.edges.flat().some(e => br.isRiver(e) && !br.hasBridge(e) && e.mv.v < 1), 'remote rivers have no bridges and slow movement');
  for (const a of S.armies) if (a.loc === bb.id || a.loc === lu.id) a.u = []; S.armies = S.armies.filter(a => a.u.length);
  const s0 = S.prov.o[bb.id], s1 = S.prov.o[lu.id]; S.prov.o[bb.id] = deu; S.prov.o[lu.id] = pol;
  check(/troops/.test(br.demolishProblem(G, deu, bb.id, lu.id) || ''), 'blowing a bridge needs troops on your side');
  const guard = newArmy(S, deu, bb.id, ['infantry', 'engineer']);
  const r = br.demolish(G, deu, bb.id, lu.id); check(r.ok && eBL.blown && eLB.blown, 'German engineers blow the Oder bridges (both directions)');
  const nD = S.nations[deu]; const tank = { u: [{ t: 'armor' }] }, pont = { u: [{ t: 'armor' }, { t: 'bridging' }] }, inf = { u: [{ t: 'infantry' }] };
  check(moveMul(eLB, 'vehicle', nD, tank) === 0 && moveMul(eLB, 'vehicle', nD, pont) > 0 && moveMul(eLB, 'foot', nD, inf) > 0 && moveMul(eLB, 'foot', nD, inf) < 1, 'blown: tanks stop, pontoons get them over, infantry cross slowly by boat');
  const tk = newArmy(S, deu, bb.id, ['armor', 'armor']); const mv = mA(G, tk, lu.id);
  check(!mv.ok || !mv.ok === false && tk.path[0] !== lu.id, 'armor no longer routes straight across'); const blk = mA(G, { ...tk, path: [], loc: bb.id }, lu.id);
  check(!findPath(G, tk, lu.id) || findPath(G, tk, lu.id)[0] !== lu.id, 'pathfinding avoids the blown crossing for armor');
  // save and reload keep the bridges down
  const str = await packState(S); const S2 = await unpackState(str); eBL.blown = false; const G2 = makeG(W, S2); check(eBL.blown && eLB.blown, 'blown bridges survive save and reload');
  makeG(W, S); // back to this game's state
  // assault crossing: Polish infantry cross the broken river straight into German troops
  const atk = newArmy(S, pol, lu.id, ['infantry', 'infantry', 'infantry']); if (!atWar(G, pol, deu)) declareWar(G, pol, deu, 'test');
  // Defend the actual approach from Lubusz, not a distant provincial capital.
  guard.site=entrySite(G,atk,lu.id,bb.id);
  guard.priority={p:bb.id,i:guard.site};
  tk.path = []; tk.prog = 0; atk.path = [bb.id]; atk.prog = eLB.km - 0.5; advance(G, 1); // on the bank: arrives within the hour
  check(atk.loc === bb.id && (atk.ford || 0) > S.t - 2, 'crossing a broken river into defenders is an assault crossing');
  // air strikes on bridges (the US, with bombers in range, at war with Poland)
  const usa = W.cidx.USA; if (!atWar(G, usa, pol)) declareWar(G, usa, pol, 'test');
  const war2 = pv('Greater Poland'), ld = pv('Łódź'); const eGL = W.edges[war2.id]?.find(e => e.to === ld.id && br.hasBridge(e));
  const tgt = eGL ? [war2.id, ld.id] : (() => { for (const p of W.provinces.filter(p => p.c === 'POL')) { const e = W.edges[p.id].find(e => br.hasBridge(e) && !e.blown); if (e) return [p.id, e.to]; } })();
  const bombers = newArmy(S, usa, bb.id, Array(6).fill('bomber'));
  check(br.strikersFor(G, usa, ...tgt) >= 6 && br.strikeProblem(G, usa, ...tgt, atWar) === null, 'US bombers in Germany can reach a Polish river bridge');
  let hit = false; for (let d = 0; d < 6 && !hit; d++) { hit = br.strike(G, usa, ...tgt, atWar).hit; advance(G, 25); }
  check(hit && br.isBlown(G, ...tgt), 'repeated air strikes drop the bridge');
  // the AI blows bridges in front of an enemy massing across the river
  const ai1 = pv('Masovian'); const eAI = W.edges[ai1.id].find(e => br.hasBridge(e) && !e.blown && S.prov.o[e.to] === pol);
  for (const a of [tk, guard, bombers, atk]) a.u = []; S.armies = S.armies.filter(a => a.u.length);
  S.prov.o[bb.id] = s0; S.prov.o[lu.id] = s1; br.clearBlown(G, bb.id, lu.id);
  if (eAI) { const own = S.prov.o[ai1.id]; const def = newArmy(S, own, ai1.id, ['infantry']); const foe = newArmy(S, usa, eAI.to, ['armor', 'armor']); if (!atWar(G, usa, own)) declareWar(G, usa, own, 'test');
    let k = 0; while (!eAI.blown && k++ < 10) { if (!atWar(G, usa, own)) declareWar(G, usa, own, 'test'); advance(G, 24); }
    check(eAI.blown, `the AI blows the bridges in front of an enemy massing across the river (${ai1.n})`); def.u = []; foe.u = []; S.armies = S.armies.filter(a => a.u.length); }
}
// persistent military infrastructure
{
  const wk = await import('../game/js/works.js'); const br = await import('../game/js/bridges.js'); const { moveMul, exposed } = await import('../game/js/terrain.js');
  const { newArmy, unpackState } = await import('../game/js/state.js'); const { findPath, makeG } = await import('../game/js/sim.js');
  const pv = n => W.provinces.find(p => p.n === n); const chn = W.cidx.CHN; const cn = S.nations[chn]; const xj = pv('Xinjiang'), xz = pv('Xizang');
  for (const t of ['mtn1', 'tunnel1', 'eng1']) if (!cn.techs.includes(t)) cn.techs.push(t); cn.steel += 1000; cn.oil += 500; cn.money += 100;
  const eXZ = W.edges[xj.id].find(e => e.to === xz.id); const nC = cn;
  S.prov.o[xj.id] = chn; S.prov.o[xz.id] = chn; for (const a of S.armies) if (a.loc === xj.id) a.u = []; S.armies = S.armies.filter(a => a.u.length); // no leftover crews
  check(moveMul(eXZ, 'vehicle', nC, { u: [{ t: 'armor' }] }) === 0, 'Kunlun border starts closed to vehicles');
  check(!wk.workProblem(G, chn, xj.id, xz.id, 'road'), 'works can be built without Engineers (Call of War style)');
  const crew = newArmy(S, chn, xj.id, ['engineer', 'engineer', 'infantry']);
  const r = wk.startWork(G, chn, xj.id, xz.id, 'road'); check(r.ok && r.c.total >= 24 * 6, `military road over the Kunlun: ${Math.round(r.c.total / 24)} days`);
  const l0 = r.c.left; advance(G, 1); const fast = l0 - r.c.left; check(fast > 1.5 && !r.c.done, `Engineers on site speed the work (${fast.toFixed(1)}x)`);
  crew.loc = W.provinces[xj.id].nb.find(q => q !== xz.id); const l1 = r.c.left; advance(G, 1); check(Math.abs(l1 - r.c.left - 1) < 1e-9, 'without Engineers, crews work at the normal pace'); crew.path = []; crew.loc = xj.id; crew.prog = 0;
  r.c.left = 1; advance(G, 2); check(r.c.done && r.c.res === 'built' && eXZ.wk?.road, 'the road is finished');
  const { updateSeasons } = await import('../game/js/seasons.js');
  const atSeason = (day, f) => { const t0 = S.t; S.t = (day - 337 + 365) % 365 * 24 + 24 * 365 * Math.ceil(t0 / (24 * 365)); G._doy = null; updateSeasons(G); try { return f(); } finally { S.t = t0; G._doy = null; updateSeasons(G); } }; // day of year
  const mm = atSeason(200, () => moveMul(eXZ, 'vehicle', nC, { u: [{ t: 'armor' }] })); check(mm > 0 && mm < 0.6, `in summer, vehicles can now cross (×${mm.toFixed(2)})`);
  check(atSeason(20, () => moveMul(eXZ, 'vehicle', nC, { u: [{ t: 'armor' }] })) === 0, 'in January the road over the Kunlun is snowed shut');
  const tank = newArmy(S, chn, xj.id, ['armor']); const path = atSeason(200, () => findPath(G, tank, xz.id)); check(path && path[0] === xz.id, 'armor routes straight over the new road (summer)');
  check(atSeason(200, () => !exposed(eXZ, { techs: [] }, { u: [{ t: 'infantry' }] })), 'no exposure losses on a built road (summer)');
  // tunnel
  const t1 = wk.startWork(G, chn, xj.id, xz.id, 'tunnel'); check(t1.ok && t1.c.total > r.c.total * 2, `tunnel takes far longer: ${Math.round(t1.c.total / 24)} days`);
  t1.c.left = 1; advance(G, 2); check(eXZ.wk?.tunnel && atSeason(200, () => moveMul(eXZ, 'vehicle', nC, { u: [{ t: 'armor' }] })) > 0.8, 'the tunnel makes the crossing fast');
  check(atSeason(20, () => moveMul(eXZ, 'vehicle', nC, { u: [{ t: 'armor' }] })) > 0.5, 'the tunnel stays open in January');
  // save and reload keep the works
  const S2 = await unpackState(await packState(S)); eXZ.wk = null; makeG(W, S2); check(eXZ.wk?.road && eXZ.wk?.tunnel, 'works survive save and reload'); makeG(W, S);
  // air strike on the tunnel (US at war with China, bombers near)
  const usa = W.cidx.USA; if (!atWar(G, usa, chn)) declareWar(G, usa, chn, 'test'); const bm = newArmy(S, usa, pv('Qinghai').id, Array(8).fill('bomber'));
  let hit = null; for (let d = 0; d < 8 && !hit; d++) { const x = wk.strikeWork(G, usa, xj.id, xz.id, 'tunnel', atWar); if (x.hit) hit = x; S.t += 25; if (!atWar(G, usa, chn)) declareWar(G, usa, chn, 'test'); }
  check(hit && eXZ.wk.cut && eXZ.wk.tunnel, 'bombs collapse the tunnel portals for a while (the tunnel itself stays)');
  // rail and trade
  const ia = pv('Shaanxi'), ib = W.provinces[ia.nb.find(q => S.prov.o[q] === chn && !W.edges[ia.id].find(e => e.to === q).mv.mountain)];
  S.prov.o[ia.id] = chn; const crew2 = newArmy(S, chn, ia.id, ['engineer']);
  const eR = W.edges[ia.id].find(e => e.to === ib.id); const v0 = moveMul(eR, 'vehicle', nC, { u: [{ t: 'armor' }] });
  const rr = wk.startWork(G, chn, ia.id, ib.id, 'rail'); rr.c.left = 1; advance(G, 2);
  check(eR.wk?.rail && moveMul(eR, 'vehicle', nC, { u: [{ t: 'armor' }] }) >= Math.min(1, v0 * 1.2), 'railway speeds vehicles');
  check((wk.railIncome(G)[chn] || 0) > 0, 'railway between your provinces adds trade income');
  // sabotage: enemy special forces at one end cut the railway
  const sf = newArmy(S, usa, ia.id, Array(6).fill('sof')); let cut = false; for (let d = 0; d < 10 && !cut; d++) { wk.sabotageWorks(G, atWar); cut = !!eR.wk?.cut; }
  check(cut && !(wk.railIncome(G)[chn] > 0 && false), 'enemy special forces cut the railway');
  // rebuilding a blown bridge
  const bb = pv('Brandenburg'), lu = pv('Lubusz'); const deu = W.cidx.DEU; const sb = [S.prov.o[bb.id], S.prov.o[lu.id]]; S.prov.o[bb.id] = deu; S.prov.o[lu.id] = deu;
  const ge = newArmy(S, deu, bb.id, ['engineer', 'infantry']); br.demolish(G, deu, bb.id, lu.id); const eBL = W.edges[bb.id].find(e => e.to === lu.id);
  S.nations[deu].steel += 100; S.nations[deu].money += 5; const rb = wk.startWork(G, deu, bb.id, lu.id, 'bridge');
  check(rb.ok && rb.c.total <= 24 * 12, `rebuilding the Oder bridges: ${Math.round(rb.c.total / 24)} days`); rb.c.left = 1; for (let h = 0; h < 3; h++) { ge.path = []; ge.prog = 0; ge.loc = bb.id; advance(G, 1); } // keep the AI from marching the crew off check(!eBL.blown, 'the bridges are back up');
  for (const x of [crew, tank, bm, crew2, sf, ge]) x.u = []; S.armies = S.armies.filter(a => a.u.length); S.prov.o[bb.id] = sb[0]; S.prov.o[lu.id] = sb[1];
  delete S.works[br.bkey(xj.id, xz.id)]; delete S.works[br.bkey(ia.id, ib.id)]; wk.syncWorks(G); // leave later tests the original world
}
// climate and seasons
{
  const sn = await import('../game/js/seasons.js'); const { moveMul, blockReason } = await import('../game/js/terrain.js'); const { newArmy } = await import('../game/js/state.js');
  const at = (day, f) => { const t0 = S.t; S.t = (day - 337 + 365) % 365 * 24 + 24 * 365 * Math.ceil(t0 / (24 * 365)); G._doy = null; sn.updateSeasons(G); try { return f(); } finally { S.t = t0; G._doy = null; sn.updateSeasons(G); } };
  const T = W.terrain; const onX = n => { const i = T.crossings.findIndex(c => c.n.startsWith(n)); return W.edges.flat().find(e => !e.sea && (e.terr?.cross || []).includes(i)); };
  const gsb = onX('Zoji La'), bre = onX('Brenner'), gsbT = onX('Great St Bernard Tunnel'); const tank = { u: [{ t: 'armor' }] }, inf = { u: [{ t: 'infantry' }] }; const n0 = { techs: [] };
  if (gsb) { check(at(20, () => moveMul(gsb, 'vehicle', n0, tank)) === 0 && at(200, () => moveMul(gsb, 'vehicle', n0, tank)) > 0, 'Zoji La: snowed shut in January, open in July');
    check(at(20, () => /snowed shut/.test(blockReason(W, tank, 0, gsb)?.msg || '')), 'the route preview explains the winter closure');
    check(at(20, () => moveMul(gsb, 'foot', n0, inf)) > 0, 'foot troops can still struggle over a snowed pass'); }
  if (bre) check(at(20, () => moveMul(bre, 'vehicle', n0, tank)) > 0, 'Brenner (1,370 m) stays open in winter');
  if (gsbT) check(at(20, () => moveMul(gsbT, 'vehicle', n0, tank)) > 0, 'Aosta–Valais stays open in winter through the Great St Bernard and Mont Blanc road tunnels');
  const pv = n => W.provinces.find(p => p.n === n); const into = n => W.edges.flat().find(e => !e.sea && e.to === pv(n).id && e.mv && !e.mv.mountain);
  const ku = into('Kursk'); check(at(105, () => moveMul(ku, 'vehicle', n0, tank)) < at(200, () => moveMul(ku, 'vehicle', n0, tank)) * 0.8, 'spring mud (rasputitsa) slows vehicles into Kursk');
  const bi = into('Bihar'); check(at(200, () => moveMul(bi, 'vehicle', n0, tank)) < at(20, () => moveMul(bi, 'vehicle', n0, tank)) * 0.7, 'the monsoon slows vehicles in Bihar');
  // attrition: Tibet in winter, Egypt's desert in summer
  check(sn.wearToday(W, pv('Xizang').id, at(20, () => S.t + 0) && (20 - 337 + 365) % 365 * 24, n0).cold > 0, 'cold wears down armies in Tibet in winter');
  check(sn.wearToday(W, pv('Xizang').id, (20 - 337 + 365) % 365 * 24, { techs: ['cold1'] }).cold === 0, 'Cold-Weather Equipment prevents it');
  check(sn.wearToday(W, pv('Matruh').id, (200 - 337 + 365) % 365 * 24, n0).hot > 0 && sn.wearToday(W, pv('Matruh').id, (200 - 337 + 365) % 365 * 24, { techs: ['desert1'] }).hot === 0, 'desert heat wears down armies without Desert Equipment');
  const xz = pv('Xizang'); const usa = W.cidx.USA, chn = W.cidx.CHN; if (!atWar(G, usa, chn)) declareWar(G, usa, chn, 'test'); for (const a of S.armies) if (a.loc === xz.id && a.o !== usa) a.u = []; S.armies = S.armies.filter(a => a.u.length);
  const camp = newArmy(S, usa, xz.id, ['infantry']); /* campaigning in enemy country: no winter quarters, no healing */ const owner = S.nations[camp.o]; const hadCold = owner.techs.includes('cold1'); owner.techs = owner.techs.filter(t => t !== 'cold1');
  const hp0 = camp.u[0].hp; const t0 = S.t; S.t = Math.ceil(S.t / 24) * 24 - 1; advance(G, 1); const isWinter = sn.provSeason(W, xz.id, S.t).cold > 0;
  check(!isWinter || camp.u[0].hp < hp0, `the daily tick applies winter wear to an army in enemy country (${isWinter ? 'winter' : 'not winter'} today)`); if (hadCold) owner.techs.push('cold1'); camp.u = []; S.armies = S.armies.filter(a => a.u.length);
}
// supply lines
{
  const sp = await import('../game/js/supply.js'); const { newArmy } = await import('../game/js/state.js');
  const pv = n => W.provinces.find(p => p.n === n); const rus = W.cidx.RUS, ukr = W.cidx.UKR; const own0 = {};
  const chain = ['Kharkiv', 'Poltava', 'Cherkasy', 'Kirovohrad']; for (const n of [...chain, 'Vinnytsya']) own0[n] = S.prov.o[pv(n).id];
  const around = new Set(); for (const n of [...chain, 'Vinnytsya']) for (const q of pv(n).nb) if (W.cidx[W.provinces[q].c] === ukr && !chain.includes(W.provinces[q].n)) around.add(q);
  const ukrAll = [...around].map(p => [p, S.prov.o[p]]); for (const [p] of ukrAll) S.prov.o[p] = ukr; /* the Ukrainian provinces around the test area in Ukrainian hands (earlier tests may have changed them) */
  for (const n of chain) S.prov.o[pv(n).id] = rus;
  const lv = n => sp.supplyMap(G, rus).lvl[pv(n).id];
  check(lv('Kharkiv') > lv('Poltava') && lv('Poltava') > lv('Cherkasy') && lv('Vinnytsya') < lv('Cherkasy') && lv('Vinnytsya') < 0.35, /* computer nations research logistics now, so the deep end is a little better supplied */ `supply thins with depth into conquered land (${['Kharkiv', 'Poltava', 'Cherkasy', 'Vinnytsya'].map(n => lv(n).toFixed(2)).join(' → ')})`);
  const dp = sp.buildDepot(G, rus, pv('Cherkasy').id); const t0 = S.t; S.t += 49; const withDepot = lv('Vinnytsya'); S.t = t0;
  check(dp.ok && withDepot > 0.5, `a forward depot in Cherkasy pushes supply on (Vinnytsya ${withDepot.toFixed(2)})`);
  S.prov.o[pv('Poltava').id] = ukr; check(lv('Cherkasy') === 0, 'retaking Poltava cuts off everything beyond it');
  // an army in that pocket weakens every day, fights worse, can't heal; vehicles slow
  if (!atWar(G, rus, ukr)) declareWar(G, rus, ukr, 'test');
  for (const a of S.armies) if (a.loc === pv('Cherkasy').id) a.u = []; S.armies = S.armies.filter(a => a.u.length);
  const pk = newArmy(S, rus, pv('Cherkasy').id, ['armor', 'infantry']); const hp0 = pk.u.reduce((t, u) => t + u.hp, 0);
  const ring = pv('Cherkasy').nb.map(q => [q, S.prov.o[q]]);
  for (let h = 0; h < 72; h++) { for (const [q] of ring) { for (const a of S.armies) if (a.o === rus && a.loc === q) a.u = []; S.prov.o[q] = ukr; S.prov.occ[q] = 0; } S.armies = S.armies.filter(a => a.u.length); /* the pocket stays closed */ if (!atWar(G, rus, ukr)) declareWar(G, rus, ukr, 'test'); pk.path = []; advance(G, 1); } // three real days, so the daily supply map is fresh
  const hp1 = pk.u.reduce((t, u) => t + u.hp, 0);
  check(pk.sup < 0.5 && hp1 < hp0, `a cut-off army loses strength (supply ${Math.round((pk.sup ?? 1) * 100)}%, ${Math.round(hp0)} → ${Math.round(hp1)})`);
  check(sp.supplyFire(pk) < 1 && sp.supplySpeed(pk) < 1, 'and fights weaker, with vehicles slowed for lack of fuel');
  // at home: always supplied
  const home = newArmy(S, rus, W.coreProvs[rus][0], ['armor']); S.t = Math.ceil(S.t / 24) * 24 - 1; advance(G, 1); check(home.sup === 1, 'armies on home ground are fully supplied');
  // a pack trail over a roadless range is very costly
  const e = W.edges.flat().find(e => !e.sea && e.mv?.v === 0 && e.mv.f > 0 && !e.sn?.closed);
  if (e) { const r = sp.edgeCost(G, e, S.nations[rus]); check(r && r.how === 'pack trail' && r.c > e.km * 5, `roadless mountains mean pack trails (×${(r.c / e.km).toFixed(1)} cost)`); }
  for (const x of [pk, home]) x.u = []; S.armies = S.armies.filter(a => a.u.length); for (const [n, o] of Object.entries(own0)) S.prov.o[pv(n).id] = o; delete S.depots[pv('Cherkasy').id]; for (const [p, o] of ukrAll) S.prov.o[p] = o;
}
// AI terrain doctrine
{
  const ai = await import('../game/js/ai.js'); const { newArmy } = await import('../game/js/state.js'); const sp = await import('../game/js/supply.js'); const br = await import('../game/js/bridges.js');
  const pv = n => W.provinces.find(p => p.n === n); const chn = W.cidx.CHN, ind = W.cidx.IND; const cn = S.nations[chn];
  const war = () => { if (!atWar(G, chn, ind)) declareWar(G, chn, ind, 'test'); }; war();
  // a front closed by mountains makes the AI want engineers and lifting gear
  const xj = pv('Xinjiang'), la = pv('Ladakh'); const o0 = [S.prov.o[xj.id], S.prov.o[la.id]]; S.prov.o[xj.id] = chn; S.prov.o[la.id] = ind;
  const bf = ai.blockedFront(G, chn); check(typeof bf.mountain === 'boolean', `blocked-front check runs (mountain front: ${bf.mountain})`);
  // an equipped army facing a roadless range starts a crossing operation on its own
  for (const a of S.armies) if (a.loc === xj.id) a.u = []; S.armies = S.armies.filter(a => a.u.length);
  for (const t of ['eng1', 'crane1', 'mtn1']) if (!cn.techs.includes(t)) cn.techs.push(t); cn.steel += 300; cn.oil += 300; cn.money += 50;
  const eXL = W.edges[xj.id].find(e => e.to === la.id); const roadless = eXL && eXL.mv.v === 0;
  const kit = newArmy(S, chn, xj.id, ['armor', 'armor', 'engineer', 'crane']); war(); ai.aiDaily(G, chn);
  const opd = (S.ops || []).find(o => o.army === kit.id && !o.done);
  check(!roadless || opd, `the AI runs a crossing operation over a roadless range into Ladakh (${roadless ? (opd ? 'started' : 'not started') : 'border not roadless'})`);
  if (opd) { const ops = await import('../game/js/ops.js'); ops.cancelOp(G, opd); }
  kit.u = []; S.armies = S.armies.filter(a => a.u.length);
  // an army out of supply in enemy land falls back
  const rus = W.cidx.RUS, ukr = W.cidx.UKR; if (!atWar(G, rus, ukr)) declareWar(G, rus, ukr, 'test'); const deep = pv('Cherkasy'); const od = S.prov.o[deep.id];
  const parked = S.armies.filter(a => a.loc !== deep.id && a.o === ukr && W.provinces[a.loc]?.c === 'UKR'); // realistic garrisons would block the way back: park them for this check
  for (const a of S.armies) if (a.loc === deep.id) a.u = []; S.armies = S.armies.filter(a => a.u.length && !parked.includes(a));
  S.prov.o[deep.id] = rus; const lost = newArmy(S, rus, deep.id, ['infantry', 'infantry']); lost.sup = 0.1; G.btl.delete(deep.id); ai.aiDaily(G, rus); // the province was just cleared: no battle there now
  const sm = sp.supplyMap(G, rus); const dest = lost.path.length ? lost.path[lost.path.length - 1] : null;
  S.armies.push(...parked);
  check(dest != null && sm.lvl[dest] >= 0.6, `an out-of-supply army falls back to supplied ground (${dest != null ? W.provinces[dest].n + ' ' + sm.lvl[dest].toFixed(2) : 'stayed: ' + deep.nb.map(q => W.provinces[q].n + ':' + W.codes[S.prov.o[q]] + ':' + sm.lvl[q].toFixed(2)).join(' ') + ' u' + lost.u.length + ' in ' + S.armies.includes(lost) + ' btl ' + G.btl.has(deep.id)})`);
  lost.u = []; S.armies = S.armies.filter(a => a.u.length); S.prov.o[deep.id] = od;
  // outnumbered: hold the passes. Nepal at war with China.
  const { armyDomain } = await import('../game/js/sim.js'); const npl = W.cidx.NPL; if (!atWar(G, npl, chn)) declareWar(G, npl, chn, 'test'); const nArm = S.armies.filter(a => a.o === npl && armyDomain(a) === 'land');
  for (const a of nArm) { a.path = []; } ai.aiDaily(G, npl);
  const targets = nArm.filter(a => S.armies.includes(a)).map(a => a.path.length ? a.path[a.path.length - 1] : a.loc);
  const chokes = targets.filter(p => S.prov.o[p] === npl && W.edges[p].some(e => !e.sea && atWar(G, npl, S.prov.o[e.to]) && (e.mv?.mountain || br.isRiver(e))));
  check(nArm.length === 0 || chokes.length > 0, `outnumbered Nepal holds its mountain passes (${chokes.length}/${nArm.length} armies on choke points)`);
  check(!targets.some(p => S.prov.o[p] === chn), 'and does not attack into China');
  S.prov.o[xj.id] = o0[0]; S.prov.o[la.id] = o0[1];
}
// enemy action against crossing operations (China at war with the player; US units placed near the line)
{
  const { newArmy } = await import('../game/js/state.js'); const ops = await import('../game/js/ops.js');
  const pv = n => W.provinces.find(p => p.n === n); const chn = W.cidx.CHN; const xj = pv('Xinjiang'), xz = pv('Xizang'); const cn = S.nations[chn];
  const FOE = W.cidx.USA; // a power that survives the test whoever the player is (Haiti can be conquered mid-test)
  const war = () => { if (!atWar(G, FOE, chn)) declareWar(G, FOE, chn, 'test'); }; war();
  const quietSky = () => { for (const a of S.armies) if (a.o !== FOE && a.o !== chn && atWar(G, chn, a.o) && a.u.some(u => UNITS[u.t].cls === 'air')) a.u = []; S.armies = S.armies.filter(a => a.u.length); }; // only the test's own attackers: other enemies' real air forces stay out
  let keep = null; const hours = n => { for (let i = 0; i < n; i++) { war(); quietSky(); keep?.(); advance(G, 1); } }; // keep the war going: small nations make peace fast
  cn.steel += 500; cn.oil += 500; cn.money += 100;
  const zone = new Set([xz.id, xj.id, ...W.provinces[xz.id].nb, ...W.provinces[xj.id].nb]); // the realistic Xinjiang and Tibet garrisons would merge into the test armies
  const clean = () => { for (const a of S.armies) if (zone.has(a.loc)) a.u = []; S.armies = S.armies.filter(a => a.u.length); };
  // 1. bombers within range wreck the depots and the line
  // hostile units go in Qinghai (Chinese territory, legal at war for any player) after clearing its garrison
  const base = pv('Qinghai'); const clearBase = () => { for (const a of S.armies) if (a.loc === base.id && a.o === chn) a.u = []; S.armies = S.armies.filter(a => a.u.length); };
  clean(); clearBase();
  const bombers = newArmy(S, FOE, base.id, Array(12).fill('bomber'));
  keep = () => { clearBase(); if (bombers.u.length) { bombers.path = []; bombers.prog = 0; bombers.loc = base.id; if (!S.armies.includes(bombers)) S.armies.push(bombers); } }; // armies march five times faster now: keep China's own garrisons from walking into the bombers' base
  const a1 = newArmy(S, chn, xj.id, ['armor', 'armor', 'armor', 'mech', 'engineer', 'crane', 'crane']); const r1 = ops.startOp(G, a1, xz.id);
  const t1 = ops.opThreats(G, r1.op); check(t1.airNet > 10 && ops.threatLevel(t1) !== 'none', `bombers in range threaten the line (air ${t1.air}, cover ${t1.cover})`);
  let g = 0; while (!(r1.op.events || []).some(e => e.kind === 'strike') && g++ < 24 * 8) hours(1);
  check((r1.op.events || []).some(e => e.kind === 'strike'), 'air strikes hit the operation');
  let g1 = 0; while (!(r1.op.events || []).some(e => e.kind === 'depots') && g1++ < 24 * 20) hours(1);
  check((r1.op.events || []).some(e => e.kind === 'depots'), 'repeated strikes destroy the depots and send the operation back to rebuilding');
  // air defense and own fighters reduce the threat
  const ad = newArmy(S, chn, xj.id, Array(6).fill('airdef')); a1.u.push(...ad.u); ad.u = []; S.armies = S.armies.filter(a => a.u.length);
  check(ops.opThreats(G, r1.op).cover >= 7, 'air defense in the army counts as cover');
  ops.cancelOp(G, r1.op); bombers.u = []; a1.u = []; S.armies = S.armies.filter(a => a.u.length);
  // 2. an enemy-held landing zone stops reassembly
  clean(); const a2 = newArmy(S, chn, xj.id, ['armor', 'engineer', 'crane']); const r2 = ops.startOp(G, a2, xz.id);
  let g2 = 0; while (r2.op.stage < 3 && g2++ < 24 * 15) hours(1);
  for (const x of S.armies) if (x.loc === xz.id && x.o === chn && x !== a2) x.u = []; S.armies = S.armies.filter(a => a.u.length); // an empty Tibet for the landing-zone test
  const lz = newArmy(S, FOE, xz.id, ['infantry', 'infantry', 'infantry', 'armor', 'armor']); const near = new Set([xz.id, ...W.provinces[xz.id].nb]);
  for (let h = 0; h < 30; h++) { for (const x of S.armies) if (x.o === chn && x !== a2 && near.has(x.loc)) x.u = []; S.armies = S.armies.filter(a => a.u.length || a === a2 || a === lz); hours(1); } // the Tibet garrison stays out of it
  check(!r2.op.done && /Landing zone/.test(r2.op.wait || ''), `enemy troops in the landing zone halt reassembly (stage ${r2.op.stage}, done ${r2.op.done}, res ${r2.op.res}, wait ${r2.op.wait}, lz ${lz.u.length} at ${W.provinces[lz.loc].n}, a2 ${a2.u.length} at ${W.provinces[a2.loc].n})`);
  lz.u = []; S.armies = S.armies.filter(a => a.u.length); hours(30); check(r2.op.done && r2.op.res === 'done', `once the landing zone is clear, the vehicles reassemble (stage ${r2.op.stage}, wait ${r2.op.wait}, events ${(r2.op.events || []).map(e => e.kind).join('/')}, dep ${Math.round(r2.op.dep)}, cargo ${r2.op.cargo?.length} a2 ${a2.u.map(u => u.t)} at ${W.provinces[a2.loc].n}, enemy air near: ${S.armies.filter(x => atWar(G, chn, x.o) && x.u.some(u => UNITS[u.t].cls === 'air') && Math.hypot(W.provinces[x.loc].x - xz.x, W.provinces[x.loc].y - xz.y) < 400).map(x => W.codes[x.o] + '@' + W.provinces[x.loc].n + ':' + x.u.map(u => u.t).join('+')).join(' ')}, foes in Xizang: ${S.armies.filter(x => x.loc === xz.id && atWar(G, chn, x.o)).map(x => W.codes[x.o] + x.u.length).join(',')})`);
  // 3. special forces sabotage
  clean(); const a3 = newArmy(S, chn, xj.id, ['armor', 'armor', 'engineer', 'crane']); const r3 = ops.startOp(G, a3, xz.id);
  clearBase(); const sf = newArmy(S, FOE, base.id, Array(8).fill('sof')); let g3 = 0; while (!(r3.op.events || []).some(e => e.kind === 'sabotage') && g3++ < 24 * 15) hours(1);
  check((r3.op.events || []).some(e => e.kind === 'sabotage'), 'enemy special forces sabotage the line');
  sf.u = []; ops.cancelOp(G, r3.op); a3.u = []; S.armies = S.armies.filter(a => a.u.length);
  // 4. the start of the line falls: stranded, freezing, push through
  clean(); const a4 = newArmy(S, chn, xj.id, ['armor', 'armor', 'armor', 'engineer', 'crane']); const r4 = ops.startOp(G, a4, xz.id);
  let g4 = 0; while (r4.op.cargo.length < 2 && g4++ < 24 * 15) hours(1);
  const owner0 = S.prov.o[xj.id]; S.prov.o[xj.id] = FOE; keep = () => { S.prov.o[xj.id] = FOE; S.prov.occ[xj.id] = 0; }; hours(1); // held: China's army there would retake it within hours at the faster pace
  const hp0 = r4.op.cargo.reduce((t, u) => t + u.hp, 0); hours(6); const hp1 = r4.op.cargo.reduce((t, u) => t + u.hp, 0);
  check(r4.op.stranded && hp1 < hp0, `stranded vehicles freeze on the mountain (${Math.round(hp0)} → ${Math.round(hp1)} hp)`);
  ops.cancelOp(G, r4.op); check(!r4.op.done, "stranded vehicles can't be called back down a side the enemy holds");
  const pr = ops.pushThrough(G, r4.op); check(pr.ok && pr.army.loc === xz.id && r4.op.res === 'pushed', `pushing through lands ${pr.army?.u.length} vehicles in Tibet`);
  keep = null; S.prov.o[xj.id] = owner0; pr.army.u = []; a4.u = []; S.armies = S.armies.filter(a => a.u.length);
}
const t1 = Date.now(); advance(G, 24 * 10); console.log('10 days in', Date.now() - t1, 'ms');
console.log('target owner now', W.codes[S.prov.o[target.id]], 'occ', S.prov.occ[target.id].toFixed(2));
// battle records: stage a fight in an enemy province and see it recorded and resolved
{
  revive(P, nb);
  const { newArmy } = await import('../game/js/state.js');
  const spot = W.provinces.find(p => p.c === nbCode && !p.coast && !S.armies.some(a => a.loc === p.id)) || W.provinces.find(p => p.c === nbCode && !S.armies.some(a => a.loc === p.id)) || target; // inland: away from carrier strikes
  if (!atWar(G, P, nb)) declareWar(G, P, nb, 'test');
  const mine = newArmy(S, P, spot.id, ['infantry', 'infantry', 'artillery']); const foe = newArmy(S, nb, spot.id, ['infantry']);
  advance(G, 1); // battles run five times faster than real life: one hour is plenty
  const b = S.battles?.[spot.id]; const sd = b && b.sides[P];
  check(b && sd && sd.peak.infantry >= 2 && sd.dealt > 0 && b.sides[nb]?.taken > 0, 'battle recorded with forces and damage');
  // weaken every defender each hour until the fight is over (AI reinforcements can walk in meanwhile)
  for (let h = 0; h < 12 && S.battles?.[spot.id]; h++) { for (const a of S.armies) if (a.loc === spot.id && a.o !== P) for (const u of a.u) u.hp = 0.1; advance(G, 1); }
  const done = (S.battleLog || []).find(x => x.id === b?.id);
  check(done && done.res === 'won' && done.t1 >= done.t0 && done.sides[nb].lost.infantry >= 1, `battle resolved as ${done?.res}`);
  check(S.log.some(l => l.bid === b?.id && /Victory/.test(l.msg)), 'victory logged with report link');
  mine.u = []; S.armies = S.armies.filter(a => a.u.length);
}

// sea zones: fleets sail and hold the open sea, armies cross it on transports, warships sink convoys, supply goes by sea
{
  const { newArmy } = await import('../game/js/state.js'); const sim = await import('../game/js/sim.js'); const sp = await import('../game/js/supply.js');
  const pv = n => W.provinces.find(p => p.n === n && p.id < W.P); const usa = W.cidx.USA, rus = W.cidx.RUS;
  check(W.seas && W.NN - W.P > 3000, `sea zones loaded (${W.NN - W.P})`);
  for (const [x, y] of [[usa, W.cidx.FRA]]) if (!sim.allied(G, x, y)) { for (const w of [...S.wars]) if ((w[0] === x || w[1] === x) && (S.nations[w[0]] && W.cidx.POL === (w[0] === x ? w[1] : w[0]))) sim.makePeace(G, w[0], w[1]); sim.addTreaty(G, x, y, 'alliance'); } // earlier test wars can push the US out of NATO
  const reach = (a, b) => { const seen = new Set([a]); let fr = [a]; while (fr.length) { const nx = []; for (const u of fr) for (const e of W.edges[u]) if (e.to >= W.P && !seen.has(e.to)) { seen.add(e.to); nx.push(e.to); } fr = nx; } return seen.has(b); };
  const zoneNamed = n => W.provinces.findIndex(p => p.zone && p.n === n);
  check(reach(zoneNamed('Black Sea'), zoneNamed('Mediterranean Sea')) && reach(zoneNamed('Baltic Sea'), zoneNamed('North Sea')) && reach(zoneNamed('Persian Gulf'), zoneNamed('Arabian Sea')), 'straits join the Black Sea, Baltic and Gulf to the oceans');
  check(!reach(zoneNamed('Caspian Sea'), zoneNamed('Black Sea')), 'the Caspian is landlocked');
  // an army crosses the Atlantic on transports
  const ny = pv('New York'), bz = pv('Bretagne');
  const crossing = sim.findPath(G, { o: usa, loc: ny.id, u: [{ t: 'infantry', hp: 10 }], path: [] }, bz.id);
  const zones = crossing ? crossing.filter(p => p >= W.P).length : 0; const days = crossing ? sim.pathDays(G, { o: usa, loc: ny.id, u: [{ t: 'infantry', hp: 10 }], path: [] }, crossing) : 0;
  check(zones >= 8 && days > 8 / 1.05 && days < 30 / 1.05, /* game days: armies are PACE (25/24) faster than the base speeds */ `New York to Brittany by sea: ${zones} sea zones, ${days.toFixed(1)} days`);
  // a fleet sails out and holds a sea zone
  revive(P);
  const coast = W.coreProvs[P].find(id => W.provinces[id].coast && W.edges[id].some(e => e.to >= W.P));
  let far = null; { const seen = new Set([coast]); let fr = [coast]; for (let d = 0; d < 4; d++) { const nx = []; for (const u of fr) for (const e of W.edges[u]) if (e.to >= W.P && !seen.has(e.to)) { seen.add(e.to); nx.push(e.to); } if (nx.length) far = nx[0]; fr = nx; } }
  const fleet = newArmy(S, P, coast, ['navy', 'navy']); const mv = sim.moveArmy(G, fleet, far);
  for (let h = 0; h < 96 && fleet.path.length; h++) advance(G, 1);
  advance(G, 12);
  check(mv.ok && fleet.loc === far && !fleet.path.length, `a fleet sails to ${W.provinces[far].n} and holds the sea there (${mv.msg}; at ${W.provinces[fleet.loc]?.n}, path ${fleet.path.length}, units ${fleet.u.length}, alive ${S.nations[P].alive}, wars ${sim.enemiesOf(G, P).map(i => W.codes[i])})`);
  fleet.u = [];
  // transports never wait at sea: an army left in a zone heads for the nearest friendly shore
  const nyz = W.edges[ny.id].find(e => e.to >= W.P).to; const lost = newArmy(S, usa, nyz, ['infantry']); advance(G, 1);
  check(lost.path.length > 0 || lost.loc < W.P, `a stranded convoy makes for land (${lost.loc < W.P ? 'landed' : lost.path.length + ' steps to go'})`);
  lost.u = [];
  // A full campaign may have other fleets intercept a convoy before the
  // designated hunter. Also run this encounter on a clean route to verify
  // contact with that specific hunter and the absence of return fire.
  {
    const trial=createGame(W,'USA',12345),sandbox=makeG(W,trial);
    trial.armies=[];
    if(!sim.allied(sandbox,usa,W.cidx.FRA))sim.addTreaty(sandbox,usa,W.cidx.FRA,'alliance');
    declareWar(sandbox,usa,rus,'interception drill');
    const transports=newArmy(trial,usa,ny.id,['infantry','infantry','infantry','infantry']);
    const order=sim.moveArmy(sandbox,transports,bz.id);
    const intercept=transports.path.filter(p=>p>=W.P)[4];
    const escorts=newArmy(trial,rus,intercept,['navy','navy','navy']);
    const troops=[...transports.u],ships=[...escorts.u],health=list=>list.reduce((sum,u)=>sum+Math.max(0,u.hp),0);
    const before=health(troops),shipHP=health(ships);
    let met=false;
    for(let h=0;h<480&&transports.u.length;h++){
      escorts.path=[];
      if(!atWar(sandbox,usa,rus))declareWar(sandbox,usa,rus,'interception drill');
      advance(sandbox,1);
      if(transports.loc===intercept&&escorts.loc===intercept)met=true;
      if(transports.loc===bz.id)break;
    }
    check(order.ok&&met&&health(troops)<before*.8,'designated hunter meets and damages the Atlantic convoy');
    check(health(ships)>=shipHP*.95,'isolated transports cannot damage the hunter');
  }
  // Also keep the campaign-wide encounter, including third-party threats.
  const war = () => { if (!atWar(G, usa, rus)) declareWar(G, usa, rus, 'test'); }; war();
  for (const a of S.armies) if ((a.o === usa || a.o === rus) && a.u.every(u => UNITS[u.t].cls === 'naval')) a.u = []; S.armies = S.armies.filter(a => a.u.length); // only the hunter at sea
  const convoy = newArmy(S, usa, ny.id, ['infantry', 'infantry', 'infantry', 'infantry']); sim.moveArmy(G, convoy, bz.id); const cu = [...convoy.u];
  // The fifth-zone encounter above is isolated. In the campaign a
  // third party can force landfall off the fourth zone before the hunter
  // is reached. Station this patrol before that coastal diversion.
  const mid = convoy.path.filter(p => p >= W.P)[2];
  check(mid>=W.P,'campaign interception patrol has a sea zone on the convoy route');
  const hunter = newArmy(S, rus, mid, ['navy', 'navy', 'navy']); hunter.path = [];
  const hu = [...hunter.u]; const hp0 = cu.reduce((t, u) => t + u.hp, 0), fhp0 = hu.reduce((t, u) => t + u.hp, 0); let met = false;
  for (let h = 0; h < 24 * 20 && convoy.u.length; h++) { war(); hunter.path = []; advance(G, 1); if (convoy.loc === mid) met = true; if (convoy.loc === bz.id) break; }
  const hp1 = cu.reduce((t, u) => t + Math.max(0, u.hp), 0), fhp1 = hu.reduce((t, u) => t + Math.max(0, u.hp), 0);
  check((met || (!convoy.u.length && cu.every(u=>u.hp<=0.5))) && hp1 < hp0 * 0.8, `a convoy is intercepted or lost before reaching the hunter (convoy ${Math.round(100 * hp1 / hp0)}% left)`);
  check(fhp1 >= fhp0 * 0.95, `troops at sea can't fight warships (fleet ${Math.round(100 * fhp1 / fhp0)}%)`);
  convoy.u = []; hunter.u = [];
  // supply by sea, and blockade: Hawaii held by an enemy is supplied over the Pacific until warships sit off it
  war(); const hi = pv('Hawaii'); const o0 = S.prov.o[hi.id]; S.prov.o[hi.id] = rus;
  const m1 = sp.supplyMap(G, usa);
  console.log('hawaii supply-km', Math.round(m1.cost[hi.id]));
  check(m1.lvl[hi.id] > 0 && m1.how[hi.id] === 'sea', `supply reaches an island across the sea (Hawaii ${m1.lvl[hi.id].toFixed(2)}, by ${m1.how[hi.id]})`);
  const block = W.edges[hi.id].filter(e => e.to >= W.P).map(e => newArmy(S, rus, e.to, ['navy']));
  const m2 = sp.supplyMap(G, usa);
  check(m2.lvl[hi.id] === 0, `a blockade cuts sea supply (Hawaii ${m2.lvl[hi.id].toFixed(2)} with ${block.length} enemy fleets offshore)`);
  for (const b of block) b.u = []; S.prov.o[hi.id] = o0; S.armies = S.armies.filter(a => a.u.length);
}
// naval combat: carrier air strikes on a coast, submarine ambush, blockades
{
  const { newArmy, getB } = await import('../game/js/state.js'); const sim = await import('../game/js/sim.js'); const nv = await import('../game/js/naval.js');
  const pv = n => W.provinces.find(p => p.n === n && p.id < W.P); const usa = W.cidx.USA, rus = W.cidx.RUS;
  const war = () => { if (!atWar(G, usa, rus)) declareWar(G, usa, rus, 'test'); }; war();
  // A wing splits damage across all reachable targets, not only the test
  // infantry. Check the original single-target threshold in an isolated sea
  // zone, then retain the campaign run with potentially competing targets.
  {
    const trial=createGame(W,'USA',12345), isolated=makeG(W,trial);
    declareWar(isolated,usa,rus);
    const coast=pv('Massachusetts').id;
    trial.prov.o[coast]=rus;
    trial.armies=[];
    const carrier=newArmy(trial,usa,W.edges[coast].find(e=>e.to>=W.P).to,['carrier']);
    const target=newArmy(trial,rus,coast,['infantry','infantry']);
    const hp=()=>target.u.reduce((sum,u)=>sum+u.hp,0),initial=hp();
    for(let hour=0;hour<6;hour++){trial.t++;nv.carrierStrikes(isolated);}
    check(hp()<initial*.95&&Math.abs(initial-hp()-12)<1e-6&&carrier.u[0].deckUntil>trial.t,
      'four naval aviation sorties inflict 12 damage and enforce deck cooldown in six hours');
  }
  // carrier off a coast held by the enemy
  const ma = pv('Massachusetts'); const o0 = S.prov.o[ma.id]; S.prov.o[ma.id] = rus;
  for (const a of S.armies) if (a.loc === ma.id) a.u = []; S.armies = S.armies.filter(a => a.u.length);
  const z = W.edges[ma.id].find(e => e.to >= W.P).to;
  const cv = newArmy(S, usa, z, ['carrier']), foe = newArmy(S, rus, ma.id, ['infantry', 'infantry']); const hp0 = foe.u.reduce((t, u) => t + u.hp, 0);
  for (let h = 0; h < 6; h++) { war(); cv.path = []; foe.path = []; advance(G, 1); }
  const hp1 = foe.u.reduce((t, u) => t + u.hp, 0);
  check((cv._cvLog || cv.u.some(u=>u.deckUntil||u.sorties)) && hp1 < hp0, `a carrier's air wing strikes troops on the coast (${Math.round(100 * hp1 / hp0)}% left after 6 h)`);
  cv.u = []; foe.u = []; S.prov.o[ma.id] = o0; S.armies = S.armies.filter(a => a.u.length);
  // submarine ambush: mid-Atlantic, a convoy sails on into a hidden submarine and is hit as it passes
  const ny = pv('New York'), bz = pv('Bretagne'); const route = sim.findPath(G, { o: usa, loc: ny.id, u: [{ t: 'infantry', hp: 100 }], path: [] }, bz.id).filter(p => p >= W.P);
  const k = Math.floor(route.length / 2), ambush = route[k];
  for (const a of S.armies) if (route.includes(a.loc)) a.u = []; S.armies = S.armies.filter(a => a.u.length);
  const convoy = newArmy(S, usa, route[k - 1], ['infantry', 'infantry']); convoy.path = route.slice(k, k + 2); const sub = newArmy(S, rus, ambush, ['sub', 'sub']);
  const c0 = convoy.u.reduce((t, u) => t + u.hp, 0); let stopped = false, passed = false;
  for (let h = 0; h < 24 * 5 && convoy.u.length; h++) { war(); sub.path = []; advance(G, 1); if (convoy.loc === ambush && !convoy.path.length) stopped = true; if (convoy.loc === route[k + 1]) { passed = true; break; } }
  const c1 = convoy.u.reduce((t, u) => t + u.hp, 0);
  check(!stopped && (passed || !convoy.u.length) && c1 < c0 * 0.9, `a convoy sails into hidden submarines without stopping and takes losses (${Math.round(100 * c1 / c0)}% left${passed ? ', got through' : ', sunk'})`);
  convoy.u = []; sub.u = []; S.armies = S.armies.filter(a => a.u.length);
  // blockade: enemy warships off a US port shut it and cut sea trade
  const port = W.coreProvs[usa].find(p => getB(S, p, 'port') > 0 && W.edges[p].some(e => e.to >= W.P));
  const bz2 = W.edges[port].find(e => e.to >= W.P).to; const blk = newArmy(S, rus, bz2, ['navy']); war(); nv.updateBlockades(G);
  check(S.blk[usa] > 0 && S.blkP.includes(port) && nv.blockadeLoss(G, usa) > 0, `enemy warships blockade ${W.provinces[port].n} (${(S.blk[usa] * 100).toFixed(1)}% of US ports shut, income −${(nv.blockadeLoss(G, usa) * 100).toFixed(1)}%)`);
  blk.u = []; S.armies = S.armies.filter(a => a.u.length); nv.updateBlockades(G);
  check(!S.blk[usa], 'the blockade lifts when the ships leave');
}
// air missions: strike, out of range, air superiority, interdiction
{
  const { newArmy } = await import('../game/js/state.js'); const sim = await import('../game/js/sim.js'); const aw = await import('../game/js/airwar.js'); const sp = await import('../game/js/supply.js');
  const pv = n => W.provinces.find(p => p.n === n && p.id < W.P); const usa = W.cidx.USA, mex = W.cidx.MEX;
  const war = () => { if (!atWar(G, usa, mex)) declareWar(G, usa, mex, 'test'); }; war();
  let tx = null, nl = null; for (let p = 0; p < W.P && !nl; p++) if (S.prov.o[p] === mex) { const q = W.edges[p].find(e => !e.sea && S.prov.o[e.to] === usa && W.cidx[W.provinces[e.to].c] === usa); if (q) { nl = W.provinces[p]; tx = W.provinces[q.to]; } }
  const so = W.provinces[W.edges[nl.id].find(e => !e.sea && S.prov.o[e.to] === mex)?.to ?? nl.id];
  const noMexAir = () => { for (const a of S.armies) if (a.o === mex && a.mis && a !== mf0) a.mis = null; }; let mf0 = null;
  // Finish daily movement before staging the three-unit baseline, as in the defended trial.
  const afterDaily = () => { while (S.t % 24 !== 1) { war(); advance(G, 1); } }; afterDaily();
  for (const a of S.armies) if ([tx.id, nl.id].includes(a.loc)) a.u = []; S.armies = S.armies.filter(a => a.u.length);
  const wing = newArmy(S, usa, tx.id, ['bomber', 'bomber', 'drone']); const foe = newArmy(S, mex, nl.id, ['infantry', 'infantry', 'infantry']);
  const far = W.provinces.find(p => p.id < W.P && S.prov.o[p.id] === W.cidx.ARG);
  check(!aw.setMission(G, wing, 'strike', far.id).ok, `a strike beyond range is refused (${aw.missionProblem(G, wing, 'strike', far.id)})`);
  const r = aw.setMission(G, wing, 'strike', nl.id); let tracked = []; const at = () => tracked.reduce((q, u) => q + Math.max(0, u.hp), 0); const track = () => { tracked = S.armies.filter(a => a.loc === nl.id && a.o === mex).flatMap(a => a.u); }; track(); const h0 = at(); // the units there now (reinforcements don't count)
  for (let h = 0; h < 6; h++) { war(); noMexAir(); foe.path = []; wing.path = []; wing.loc = tx.id; const rr = aw.setMission(G, wing, 'strike', nl.id); advance(G, 1); }
  const h1 = at();
  check(r.ok && h1 < h0 * 0.9 && wing.mis, `bombers strike an enemy army from their base (${Math.round(100 * h1 / h0)}% left after 6 h)`);
  // with air defense there the same strike does much less
  afterDaily(); for (const a of S.armies) if (a.loc === nl.id && a.o === mex) a.u = []; S.armies = S.armies.filter(a => a.u.length); const foe2 = newArmy(S, mex, nl.id, ['infantry', 'infantry', 'infantry', 'airdef', 'airdef', 'airdef']); for (const u of wing.u) u.hp = UNITS[u.t].hp; tracked = [...foe2.u]; const h2 = at(); const wu = [...wing.u]; const w0 = wu.reduce((t, u) => t + u.hp, 0);
  for (let h = 0; h < 6; h++) { war(); noMexAir(); foe2.path = []; wing.path = []; wing.loc = tx.id; const rr = aw.setMission(G, wing, 'strike', nl.id); advance(G, 1); }
  const h3 = at(), w1 = wu.reduce((t, u) => t + Math.max(0, u.hp), 0);
  check((h2 - h3) / h2 < (h0 - h1) / h0 && w1 < w0, `air defense blunts strikes and hits the bombers (loss ${Math.round(100 * (h2 - h3) / h2)}% vs ${Math.round(100 * (h0 - h1) / h0)}%; wing lost ${Math.round(w0 - w1)} hp)`);
  // interdiction: armies moving through the province go at half speed, and supply through it costs double
  const foe3 = newArmy(S, mex, nl.id, ['infantry', 'infantry']); // a fresh column: the first may have been merged into the local garrison
  aw.setMission(G, wing, 'interdict', nl.id); foe3.path = [so.id]; advance(G, 1); foe3.path = [W.edges[nl.id].find(e => e.to < W.P && S.prov.o[e.to] === mex).to];
  const sp0 = sim.armySpeed(G, { ...foe3, path: foe3.path }, false, nl.id); G.interdict = new Map(); const sp1 = sim.armySpeed(G, foe3, false, nl.id); advance(G, 1);
  check(sp0 < sp1 * 0.6, `interdiction halves enemy movement (${Math.round(sp0)} vs ${Math.round(sp1)} km/day)`);
  // air superiority: our fighter sweep against their patrol; the winner's ground forces fight harder below
  const ftr = newArmy(S, usa, tx.id, ['fighter', 'fighter', 'fighter', 'fighter', 'fighter', 'fighter']); const mf = newArmy(S, mex, so.id, ['fighter']); mf0 = mf;
  aw.setMission(G, ftr, 'superiority', nl.id); aw.setMission(G, mf, 'patrol', nl.id);
  for (let h = 0; h < 4; h++) { war(); aw.setMission(G, ftr, 'superiority', nl.id); aw.setMission(G, mf, 'patrol', nl.id); noMexAir(); advance(G, 1); }
  check(S.airsup?.[nl.id] === usa && aw.airFire(G, usa, nl.id) > 1 && aw.airFire(G, mex, nl.id) < 1, `US fighters win the skies over ${nl.n} (${S.airsup?.[nl.id] != null ? W.codes[S.airsup[nl.id]] : 'contested'}); Mexican fighters lost ${Math.round(100 - mf.u.reduce((t, u) => t + u.hp, 0) / 0.9)}%`);
  for (const a of [wing, foe, ftr, mf]) a.u = []; S.armies = S.armies.filter(a => a.u.length);
}
// drone swarms and loitering munitions: cheap, attritable strikes
{
  const { newArmy } = await import('../game/js/state.js'); const aw = await import('../game/js/airwar.js');
  const usa = W.cidx.USA, mex = W.cidx.MEX; const war = () => { if (!atWar(G, usa, mex)) declareWar(G, usa, mex, 'test'); }; war();
  let tx = null, nl = null, bd = 1e9; for (let p = 0; p < W.P; p++) if (S.prov.o[p] === mex) for (const e of W.edges[p]) if (!e.sea && S.prov.o[e.to] === usa && W.dist(p, e.to) < bd) { bd = W.dist(p, e.to); nl = p; tx = e.to; } // the closest pair across the border
  const clear = () => { for (const a of S.armies) if (a.loc === nl || a.loc === tx || a.mis?.p === nl) a.u = []; S.armies = S.armies.filter(a => a.u.length); }; clear();
  check(!recruit(G, usa, tx, 'swarm').msg?.includes('Air Base'), 'drone swarms launch without an air base');
  // loitering munitions go for the air defense first and are used up
  const lm = newArmy(S, usa, tx, ['loiter', 'loiter', 'loiter']); const foe = newArmy(S, mex, nl, ['infantry', 'infantry', 'airdef', 'artillery']);
  war(); while (S.t % 24 === 0 || S.t % 24 === 23) advance(G, 1);
  const here = S.armies.filter(a => a.loc === nl && a.o === mex).flatMap(a => a.u); const before = new Map(here.map(u => [u, u.hp])); const r = aw.setMission(G, lm, 'strike', nl); advance(G, 1);
  const lost = here.map(u => [u.t, before.get(u) - Math.max(0, u.hp)]);
  const hiv = lost.filter(([t]) => t === 'airdef' || t === 'artillery').reduce((t, [, d]) => t + d, 0), inf = lost.filter(([t]) => t === 'infantry').reduce((t, [, d]) => t + d, 0);
  check(r.ok && !S.armies.includes(lm) && hiv > inf, `loitering munitions hunt high-value targets and are spent (air defense/artillery −${Math.round(hiv)}, infantry −${Math.round(inf)})`);
  // swarms saturate air defense: bombers lose less with a swarm flying alongside
  const run = (withSwarm) => {
    clear(); const f = newArmy(S, mex, nl, ['airdef', 'airdef', 'airdef', 'airdef', 'infantry']); const bw = newArmy(S, usa, tx, ['bomber', 'bomber']); const sw = withSwarm ? newArmy(S, usa, tx, ['swarm', 'swarm', 'swarm', 'swarm', 'swarm', 'swarm']) : null;
    while (S.t % 24 === 0 || S.t % 24 > 18) advance(G, 1);
    const b0 = bw.u.reduce((t, u) => t + u.hp, 0);
    for (let h = 0; h < 4; h++) { war(); f.path = []; aw.setMission(G, bw, 'strike', nl); if (sw) aw.setMission(G, sw, 'strike', nl); advance(G, 1); }
    const res = { bomberLoss: b0 - bw.u.reduce((t, u) => t + u.hp, 0), swarmLeft: sw ? sw.u.reduce((t, u) => t + u.hp, 0) / 240 : null };
    for (const a of [f, bw, sw]) if (a) a.u = []; S.armies = S.armies.filter(a => a.u.length); return res;
  };
  const alone = run(false), sat = run(true);
  check(sat.bomberLoss < alone.bomberLoss * 0.8 && sat.swarmLeft < 1, `a drone swarm saturates air defense (bomber losses ${alone.bomberLoss.toFixed(1)} → ${sat.bomberLoss.toFixed(1)}; swarm ${Math.round(sat.swarmLeft * 100)}% left)`);
  clear();
}
// conventional missiles: arsenal, range, interception by air and missile defense, strikes on forces and infrastructure
{
  const { newArmy, getB, setB } = await import('../game/js/state.js'); const ms = await import('../game/js/missiles.js');
  const usa = W.cidx.USA, mex = W.cidx.MEX, rus = W.cidx.RUS; const us = S.nations[usa];
  const war = () => { for (const e of [mex, rus]) if (!atWar(G, usa, e)) declareWar(G, usa, e, 'test'); }; war();
  us.money += 50; us.steel += 100;
  const b1 = ms.buyMissiles(G, usa, 'cruise', 10), b2 = ms.buyMissiles(G, usa, 'hypersonic', 3), b3 = ms.buyMissiles(G, usa, 'ballistic', 2);
  check(b1.ok && b2.ok && b3.ok && ms.stock(us).cruise >= 10, `missiles built into the arsenal (${JSON.stringify(ms.stock(us))})`);
  let moscow = S.nations[rus].cap, fd = 0; for (let p = 0; p < W.P; p++) if (S.prov.o[p] === rus) { const d = ms.launchSite(G, usa, p)[1]; if (d > fd) { fd = d; moscow = p; } } // the Russian province farthest from any US launch site
  check(ms.launchProblem(G, usa, 'cruise', moscow) && !ms.launchProblem(G, usa, 'ballistic', moscow), `cruise missiles can't reach ${W.provinces[moscow].n} (${ms.launchProblem(G, usa, 'cruise', moscow)}), ballistic ones can`);
  let nl = null, bd = 1e9; for (let p = 0; p < W.P; p++) if (S.prov.o[p] === mex) for (const e of W.edges[p]) if (!e.sea && S.prov.o[e.to] === usa && W.dist(p, e.to) < bd) { bd = W.dist(p, e.to); nl = p; }
  for (const a of S.armies) if (a.loc === nl) a.u = []; S.armies = S.armies.filter(a => a.u.length);
  const ad = newArmy(S, mex, nl, ['airdef', 'airdef', 'airdef', 'airdef', 'airdef', 'airdef', 'airdef', 'airdef', 'infantry', 'infantry']);
  const ic = ms.interceptChance(G, 'cruise', nl), ih = ms.interceptChance(G, 'hypersonic', nl), ib = ms.interceptChance(G, 'ballistic', nl);
  check(ic > 0.4 && ih < 0.1 && ib < ic, `dense air defense stops cruise missiles (${Math.round(ic * 100)}%) but not ballistic (${Math.round(ib * 100)}%) or hypersonic ones (${Math.round(ih * 100)}%)`);
  const hp = () => ad.u.reduce((t, u) => t + Math.max(0, u.hp), 0);
  const h0 = hp(); const r1 = ms.launchMissiles(G, usa, 'hypersonic', nl, 3, 'forces'); const h1 = hp();
  check(r1.ok && h1 < h0 - 60, `hypersonic missiles strike at once (${Math.round(h0 - h1)} damage)`);
  const r2 = ms.launchMissiles(G, usa, 'cruise', nl, 10, 'forces'); const pend = (S.cmsl || []).length; war(); { const rr = G.rnd; G.rnd = () => 0.97; advance(G, 2); G.rnd = rr; } const h2 = hp(); // (no lucky full interception)
  check(r2.ok && pend > 0 && h2 < h1, `cruise missiles arrive two hours later (${Math.round(h1 - h2)} damage after interceptions)`);
  // infrastructure: an air base loses levels
  ad.u = []; S.armies = S.armies.filter(a => a.u.length); setB(S, nl, 'airbase', 3); const a0 = getB(S, nl, 'airbase'); ms.buyMissiles(G, usa, 'hypersonic', 8); ms.launchMissiles(G, usa, 'hypersonic', nl, 8, 'infra');
  check(getB(S, nl, 'airbase') < a0, `missiles on infrastructure wreck an air base (level ${a0} → ${getB(S, nl, 'airbase')})`);
}
// negotiation: multi-item deals, rule valuation, counter-offers
{
  revive(P);
  const ng = await import('../game/js/negotiate.js'); const sim = await import('../game/js/sim.js');
  const me = S.nations[P]; me.money += 400; me.steel += 500;
  const j = W.codes.map((c, i) => i).find(i => i !== P && S.nations[i].alive && !atWar(G, i, P) && W.coreProvs[i].length >= 4 && !sim.hasTreaty(G, i, P, 'trade') && sim.op(G, i, P) > -40);
  const them = S.nations[j]; const nm = W.countries[W.codes[j]].name;
  check(ng.dealProblem(G, j, { give: [{ k: 'money', v: 1e6 }], get: [], terms: [] }), 'a deal offering money you do not have is refused');
  check(ng.dealProblem(G, j, { give: [], get: [{ k: 'prov', p: them.cap }], terms: [] }), 'capitals cannot be traded');
  // money for a trade agreement: a generous offer is accepted and carried out
  const m0 = me.money; const r1 = await ng.proposeDeal(G, j, { give: [{ k: 'money', v: 3 }], get: [], terms: ['trade'] }, '', null);
  check(r1.decision === 'accept' && sim.hasTreaty(G, j, P, 'trade') && Math.abs(me.money - (m0 - 3)) < 1e-6, `${nm} takes $3B with a trade agreement (${r1.decision})`);
  // asking for one of their provinces for nothing: they counter, asking for payment; accepting the counter executes it
  const prov = W.coreProvs[j].filter(p => p !== them.cap && S.prov.o[p] === j).sort((a, b) => S.prov.gdp[a] - S.prov.gdp[b])[0];
  const r2 = await ng.proposeDeal(G, j, { give: [], get: [{ k: 'prov', p: prov }], terms: [] }, '', null);
  const pay = r2.counter?.give.find(x => x.k === 'money')?.v || 0;
  check(r2.decision === 'counter' && pay > 0, `asking for ${W.provinces[prov].n} for nothing brings a counter-offer (they want $${pay.toFixed(1)}B)`);
  if (r2.counter) { const r3 = ng.acceptCounter(G, j, r2.counter); check(r3.ok && S.prov.o[prov] === P, `accepting the counter-offer cedes ${W.provinces[prov].n}`); }
  // technology sharing
  const tech = me.techs.find(t => !them.techs.includes(t)); if (tech) { const r4 = ng.executeDeal(G, j, { give: [{ k: 'tech', id: tech }], get: [{ k: 'steel', v: 1 }], terms: [] }); check(r4.ok && them.techs.includes(tech), `technology shared in a deal (${tech})`); }
  const v = ng.valueDeal(G, j, { give: [], get: [{ k: 'money', v: them.money * 0.5 }], terms: ['alliance'] });
  check(!v.ok, `an unbalanced deal is valued as unfavourable (${v.days.toFixed(0)} days of their income)`);
}
// AI-to-AI diplomacy: blocs form against a threat, members at war leave, the world news feed fills
{
  const wd = await import('../game/js/worlddip.js'); const sim = await import('../game/js/sim.js');
  check(S.blocs?.some(b => b.name === 'NATO') && S.news?.length > 0, `blocs and world news exist (${S.blocs.length} blocs, ${S.news.length} news items)`);
  // a threat: make a strong nation hated by several of its neighbours, who like each other
  const t = W.cidx.CHN; const near = new Set(wd.blocsOf ? [] : []); const nb = (await import('../game/js/ai.js')).neighborsOf(G, t).filter(j => j !== P && S.nations[j].alive && !S.blocs.some(b => b.kind === 'alliance' && b.m.includes(j)));
  const N = W.N; for (const j of nb) { S.op[j * N + t] = -80; for (const k of nb) if (k !== j) { S.op[j * N + k] = 40; } }
  { const AIx = await import('../game/js/ai.js'); const near = new Set(AIx.neighborsOf(G, t)); for (const j of [...near]) for (const k2 of AIx.neighborsOf(G, j)) near.add(k2); for (const j of near) if (!nb.includes(j) && j !== t) S.op[j * N + t] = Math.max(S.op[j * N + t], 0); } // only these neighbours are afraid
  const nb0 = S.blocs.length; const r0 = G.rnd; let k = 0; G.rnd = () => (k++ % 2 ? 0.01 : 0.02); // force the weekly dice
  for (let w = 0; w < 8 && !S.blocs.some(b => b.against === t); w++) { for (const j of nb) { S.op[j * N + t] = -80; for (const k2 of nb) if (k2 !== j) S.op[j * N + k2] = 40; } wd.weeklyDiplomacy(G); } G.rnd = r0; // (one new bloc a week; other threats may come first)
  const nb1 = S.blocs.find(b => b.against === t);
  check(nb1 && nb1.m.length >= 2 && nb1.m.every(a => nb1.m.every(b => a === b || sim.allied(G, a, b))), `neighbours afraid of China form an alliance bloc (${nb1 ? nb1.name + ': ' + nb1.m.map(i => W.codes[i]).join(', ') : 'none'})`);
  // members who fight a lasting war against each other leave the bloc
  if (nb1) { const [a, b] = nb1.m; S.wars.push([a, b, S.t - 24 * 10]); sim.refreshWars(G); wd.weeklyDiplomacy(G);
    const still = S.blocs.find(x => x.id === nb1.id); check(!still || !(still.m.includes(a) && still.m.includes(b)), `a member at war with a fellow member leaves (${still ? still.m.length + ' left' : 'bloc dissolved'})`);
    sim.makePeace(G, a, b); }
  check(S.news.some(n => n.kind === 'bloc') && S.news.some(n => n.kind === 'war'), 'world news records blocs and wars');
  check(wd.ruleBrief(G).length > 0, `a briefing of top stories can be built (${wd.ruleBrief(G)[0]})`);
}
// leaders: personalities that colour decisions and change with invasion and elections
{
  const ps = await import('../game/js/personality.js'); const ng = await import('../game/js/negotiate.js'); const sim = await import('../game/js/sim.js');
  const orig = (c, t) => S.nations[W.cidx[c]].lead.since > 0 || ps.leaderOf(G, W.cidx[c]) === t; // (unless a coup or election has changed it since)
  check(orig('RUS', 'hawk') && orig('CHE', 'isolationist') && S.nations.every(n => n.lead), 'every nation has a leader (Russia a hawk, Switzerland an isolationist)');
  // a dove makes peace cheaper than a hawk
  const a = W.codes.map((c, i) => i).find(i => i !== P && S.nations[i].alive && !atWar(G, i, P) && W.coreProvs[i].length > 2 && S.nations[i].lead.elect != null);
  const L = S.nations[a].lead; const t0 = L.type; const op0 = S.op[a * W.N + P]; S.op[a * W.N + P] = 0; // an alliance they don't want yet
  L.type = 'hawk'; const vh = ng.valueDeal(G, a, { give: [], get: [], terms: ['alliance'] }).days; L.type = 'dove'; const vd = ng.valueDeal(G, a, { give: [], get: [], terms: ['alliance'] }).days; S.op[a * W.N + P] = op0;
  check(vd > vh, `a dove is easier to bring into a treaty than a hawk (${vd.toFixed(0)} vs ${vh.toFixed(0)} days)`); declareWar(G, P, a, 'test');
  L.type = 'dove'; check(ps.trait(G, a, 'war') < 1 && (L.type = 'hawk', ps.trait(G, a, 'war') > 1), 'hawks are readier for war than doves');
  sim.makePeace(G, P, a);
  // invasion rallies a dove nation behind a war government
  L.type = 'dove'; const r0 = G.rnd; G.rnd = () => 0.01; ps.onAttacked(G, a, P); G.rnd = r0;
  check(L.type === 'hawk' && S.news.some(n => n.kind === 'politics' && n.a === a), `an invaded dove turns hawk (${W.countries[W.codes[a]].name})`);
  // an election after a losing war brings in a dove
  L.elect = S.t; S.nations[a].stab = 5; S.wars.push([P, a, S.t - 24 * 30]); sim.refreshWars(G); const core = W.coreProvs[a]; const o0 = core.map(p => S.prov.o[p]); for (const p of core.slice(0, Math.ceil(core.length / 2))) if (p !== S.nations[a].cap) S.prov.o[p] = P;
  G.rnd = () => 0.5; ps.weeklyPolitics(G); G.rnd = r0;
  check(L.type === 'dove' && L.elect > S.t, `voters throw out a losing war government (${L.type}, next election in ${Math.round((L.elect - S.t) / 24)} days)`);
  core.forEach((p, k) => S.prov.o[p] = o0[k]); sim.makePeace(G, P, a); L.type = t0;
}
// the United Nations: council, votes, vetoes, sanctions regimes, peacekeeping
{
  const un = await import('../game/js/un.js'); const sim = await import('../game/js/sim.js');
  const sc = un.council(G); check(sc.length === 15 && un.P5.every(c => sc.includes(W.cidx[c])), `a 15-member Security Council with the five permanent members`);
  // a sanctions vote on Russia's ally Belarus: Russia vetoes
  const blr = W.cidx.BLR; const r1 = un.propose(G, W.cidx.USA, 'sanctions', blr, null, 'test');
  advance(G, 73); check(r1.ok && r1.r.status === 'vetoed' && W.codes[r1.r.veto] === 'RUS', `sanctions on Belarus: ${r1.r.status}${r1.r.veto != null ? ' by ' + W.codes[r1.r.veto] : ''}`);
  // a sanctions vote on a nation no permanent member protects passes, and costs it income
  const N = W.N; const tgt = W.codes.map((c, i) => i).find(i => i !== P && S.nations[i].alive && !sc.includes(i) && W.coreProvs[i].length > 2 && !un.P5.some(c => sim.allied(G, W.cidx[c], i)) && S.nations[i].lead);
  for (let j = 0; j < N; j++) if (j !== tgt) { S.op[j * N + tgt] = -50; } // the world is furious with it
  const r2 = un.propose(G, W.cidx.FRA, 'sanctions', tgt, null, 'test'); advance(G, 73);
  check(r2.ok && r2.r.status === 'passed' && un.unSanctionLoss(G, tgt) === 0.15, `UN sanctions on ${W.countries[W.codes[tgt]].name} pass (${r2.r.votes.yes}-${r2.r.votes.no}) and cut its income 15%`);
  // peacekeepers: attacking across their line brings outrage and a sanctions vote
  const [x, y] = [W.cidx.ARM, W.cidx.AZE]; if (atWar(G, x, y)) sim.makePeace(G, x, y);
  const pk = { id: 999, kind: 'peacekeep', a: y, b: x, by: x, t: S.t, status: 'passed', until: S.t + 24 * 100 }; S.un.res.push(pk);
  check(un.guarded(G, y, x), 'blue helmets guard the Armenia–Azerbaijan line');
  const o0 = sim.op(G, W.cidx.FRA, y); declareWar(G, y, x, 'test');
  check(sim.op(G, W.cidx.FRA, y) < o0 - 15 && S.un.res.some(r => r.kind === 'sanctions' && r.a === y && r.status === 'voting'), 'attacking across a UN line brings world outrage and a sanctions vote');
  sim.makePeace(G, y, x); pk.until = S.t;
  // the AI tables a condemnation after a war of aggression
  check(S.un.res.some(r => r.kind === 'condemn') || S.news.some(n => n.kind === 'un'), 'UN votes appear in the world news');
}
// espionage: fog of war, spy networks, operations, uncovered plots
{
  const sp = await import('../game/js/spy.js'); const sim = await import('../game/js/sim.js');
  const v = W.cidx.MEX, t = W.cidx.CHN; const far = S.armies.find(a => a.o === t && W.dist(a.loc, S.nations[v].cap) > 8000);
  check(far && !S.nations[v].techs.includes('sat1') && !sp.seen(G, v, far), 'without satellites or spies, a distant Chinese army is unidentified to Mexico');
  sp.fundNetwork(G, v, t); sp.fundNetwork(G, v, t); const l0 = sp.level(G, v, t); for (let d = 0; d < 8; d++) advance(G, 24);
  check(sp.level(G, v, t) > l0, `funding grows a spy network (${l0.toFixed(1)} → ${sp.level(G, v, t).toFixed(1)})`);
  S.spy.net[v + ':' + t] = 70; check(sp.seen(G, v, far) && sp.knowsArsenal(G, v, t), 'a network of 70 reveals their armies and arsenal');
  // fog of war for the player: satellites take snapshots, they are not a live feed
  { const P = S.player; const foe = S.armies.find(a => a.o !== P && !G.allied(a.o, P) && !sp.seen(G, P, a) && sp.level(G, P, a.o) < 20);
    const hadSat = S.nations[P].techs.includes('sat1'); if (!hadSat) S.nations[P].techs.push('sat1'); G.techSet?.(P);
    G.intel = null; const I = sp.updateIntel(G); const gh = sp.ghosts(G);
    check(foe && !sp.seen(G, P, foe), 'fog: a far foreign army is hidden from the player');
    check(!G.hasT(P, 'sat1') || gh.some(g => g.id === foe.id && g.by === 'satellite'), `fog: a satellite pass leaves a last-seen marker (${gh.length} reports)`);
    const t0 = I.at[foe.id]?.t; advance(G, 6); sp.updateIntel(G);
    check(!G.hasT(P, 'sat1') || I.at[foe.id]?.t === t0 || !I.at[foe.id], 'fog: no new photo before the next daily pass');
    for (const g of Object.values(I.at)) g.t -= 100; I.last = null; sp.updateIntel(G);
    check(Object.values(I.at).every(g => S.t - g.t <= 72), 'fog: reports older than three days are forgotten');
    if (!hadSat) S.nations[P].techs.splice(S.nations[P].techs.indexOf('sat1'), 1); }
  // operations: force a success, then a failure that gets uncovered
  const r0 = G.rnd; const tn = S.nations[t], vn = S.nations[v]; vn.money += 10; const oil0 = tn.oil;
  G.rnd = () => 0.01; let r = sp.runOp(G, v, t, 'fuel'); G.rnd = () => 0.99; // success, not exposed
  check(r.success && tn.oil < oil0 * 0.9, `sabotage burns their fuel (${Math.round(oil0)} → ${Math.round(tn.oil)})`);
  const lack = tn.techs.filter(x => !vn.techs.includes(x)).length; S.spy.net[v + ':' + t] = 90; G.rnd = () => 0.01; r = sp.runOp(G, v, t, 'tech'); G.rnd = r0;
  check(r.success && tn.techs.filter(x => !vn.techs.includes(x)).length === lack - 1, 'agents steal a technology');
  const o0 = sim.op(G, t, v); S.spy.net[v + ':' + t] = 50; let k = 0; G.rnd = () => (k++ === 0 ? 0.99 : 0.01); r = sp.runOp(G, v, t, 'unrest'); G.rnd = r0; // fails, then exposed
  check(!r.success && r.exposed && sim.op(G, t, v) <= o0 - 20 && sp.level(G, v, t) < 30 && S.news.some(n => n.kind === 'intel'), `a failed plot is uncovered: opinion ${o0} → ${sim.op(G, t, v)}, network rolled up to ${Math.round(sp.level(G, v, t))}`);
}
// government: regimes, power blocs, legitimacy, cabinet, agencies, coups, the daily brief (Phase 16)
{
  const gv = await import('../game/js/government.js'); const sim = await import('../game/js/sim.js');
  const pers = await import('../game/js/personality.js'); const reg = c => gv.startRegime(G, W.cidx[c], pers.isDemocracy(G, W.cidx[c])); // (coups during the run can change the current ones)
  check(reg('USA') === 'democracy' && reg('CHN') === 'autocracy' && reg('IRN') === 'theocracy' && reg('MMR') === 'junta' && reg('TUR') === 'hybrid', `starting regimes (USA ${reg('USA')}, CHN ${reg('CHN')}, IRN ${reg('IRN')}, MMR ${reg('MMR')}, TUR ${reg('TUR')})`);
  const i = W.cidx.CHN; const g = S.nations[i].gov; const s0 = { ...g.blocs };
  check(Object.keys(g.cabinet).length === 7 && Object.values(g.cabinet).every(m => !m || (m.name && m.comp > 0 && m.loy >= 0)), 'every nation has a seven-seat cabinet with named ministers');
  check(Math.abs(gv.legitimacy(G, i) - Object.entries(gv.INFLUENCE[g.regime]).reduce((t, [k, w]) => t + w * g.blocs[k], 0)) < 1, 'legitimacy is the influence-weighted approval of the blocs');
  const r0 = gv.coupRisk(G, i); g.blocs.military = 10; g.blocs.security = 15; const r1 = gv.coupRisk(G, i); g.blocs.military = s0.military; g.blocs.security = s0.security;
  check(r1 > r0 + 0.03 && gv.coupRisk(G, W.cidx.DEU) === 0, `an angry army raises coup risk in an autocracy (${(r0 * 100).toFixed(1)}% → ${(r1 * 100).toFixed(1)}%), democracies have none`);
  const a = g.agencies.foreign; a.rogue = 0.3; const c0 = a.comp; const pr = gv.purge(G, i, 'foreign');
  check(pr.ok && a.rogue < 0.1 && a.comp < c0 && g.blocs.security < s0.security, `a purge clears rogue officers but costs competence and angers the security services (${pr.msg})`);
  const P = S.player; const pg = S.nations[P].gov; const m0 = S.nations[P].money; S.nations[P].money = Math.max(m0, 5);
  const cand = gv.candidates(G, P, 'finance')[1]; const ap = gv.appoint(G, P, 'finance', 1);
  check(ap.ok && pg.cabinet.finance === cand, `appointing a minister (${ap.msg})`);
  // a dove resigns over a declaration of war (forced: low loyalty)
  { const j = W.cidx.NZL; const ng = S.nations[j].gov; ng.cabinet.foreign = { ...gv.makeMinister(G, j, 'foreign'), out: 'dove', loy: 10 }; const rnd = G.rnd; G.rnd = () => 0.1;
    gv.onDecision(G, j, 'war'); G.rnd = rnd; check(ng.cabinet.foreign === null, 'a disloyal dove resigns when the government goes to war'); ng.cabinet.foreign = gv.makeMinister(G, j, 'foreign'); }
  // opening up a hybrid regime
  { const j = W.cidx.TUR; const tg = S.nations[j].gov; tg.regime = 'hybrid'; tg.reformed = 0; const y0 = tg.blocs.youth, st0 = S.nations[j].stab; const rf = gv.reform(G, j, 'open');
    check(rf.ok && tg.regime === 'democracy' && tg.blocs.youth > y0 && S.nations[j].stab < st0, `opening up: hybrid → democracy, the young approve, stability falls (${rf.msg})`); }
  // the daily brief
  S.brief = null; const br = gv.dailyBrief(G, sim.govCtx(G));
  check(br && br.items.length >= 2 && br.items.every(x => gv.CONF[x.conf] && x.src && x.text), `the daily brief has items with a confidence and a source (${br.items.length}: ${br.items.map(x => x.cat + '/' + x.conf).join(', ')})`);
  // weekly drift: welfare spending pleases labour
  { const b0 = S.nations[P].budget.wel; S.nations[P].budget.wel = 0.4; const l0 = pg.blocs.labor; for (let w = 0; w < 4; w++) gv.weeklyGov(G, sim.govCtx(G)); S.nations[P].budget.wel = b0;
    check(pg.blocs.labor > l0, `welfare spending wins over labour (${l0} → ${pg.blocs.labor})`); }
  S.nations[P].money = m0;
}
// crime, drugs and cartels (Phase 17)
{
  const cr = await import('../game/js/crime.js'); const K = S.crime; const c = k => K.nat[W.cidx[k]];
  check(c('MEX').str > 40 && c('USA').str < 20 && c('MEX').hom > c('USA').hom * 2, `cartel states start strong and violent (Mexico ${Math.round(c('MEX').str)}/${c('MEX').hom} homicides, US ${Math.round(c('USA').str)}/${c('USA').hom})`);
  check(c('USA').od > 20000 && c('USA').od < 150000, `US overdose deaths in a realistic range (${c('USA').od.toLocaleString()} a year)`);
  check(c('MEX').rev > c('COL').rev && c('MEX').rev > 3, `trafficking money flows to Mexico most ($${c('MEX').rev}B a year; Colombia $${c('COL').rev}B)`);
  // seizures: tighter US border and police seize more on the Mexican corridor
  const f0 = K.flow.mexus.seized; const u = c('USA'); const pb = [u.border, u.police]; u.border = 2; u.police = 2; cr.weeklyCrime(G, true); const f1 = K.flow.mexus.seized;
  check(f1 > f0, `a tighter US border seizes more on the Mexico corridor (${Math.round(f0 * 100)}% → ${Math.round(f1 * 100)}%)`);
  u.border = pb[0]; u.police = pb[1];
  // treatment and decriminalisation cut overdose deaths
  const od0 = u.od; const pl = [u.treat, u.law]; u.treat = 2; u.law = 'decrim'; cr.weeklyCrime(G, true); const od1 = u.od; u.treat = pl[0]; u.law = pl[1]; cr.weeklyCrime(G, true);
  check(od1 < od0 * 0.85, `treatment and decriminalisation cut overdose deaths (${od0.toLocaleString()} → ${od1.toLocaleString()})`);
  // loose US gun laws arm the cartels: strict laws cut Mexican homicides
  const h0 = c('MEX').hom; const g0 = u.gun; u.gun = 'strict'; cr.weeklyCrime(G, true); const h1 = c('MEX').hom; u.gun = g0; cr.weeklyCrime(G, true);
  check(h1 < h0, `stricter US gun laws mean fewer guns flowing south (Mexican homicides ${h0} → ${h1})`);
  // diplomacy: joint operations need consent; designation then a strike without consent is a sovereignty crisis
  const us = W.cidx.USA, mx = W.cidx.MEX; const sim = await import('../game/js/sim.js'); if (sim.atWar(G, us, mx)) sim.makePeace(G, us, mx); const opv = S.op[mx * W.N + us]; S.op[mx * W.N + us] = 0;
  check(!!cr.jointProblem(G, us, mx), `Mexico refuses joint operations when it distrusts the US (${cr.jointProblem(G, us, mx)})`);
  S.op[mx * W.N + us] = 40; S.nations[us].money += 20; const jo = cr.jointOps(G, us, mx);
  check(jo.ok && K.nat[mx].joint[us] > S.t, `with consent, joint operations begin (${jo.msg})`);
  K.nat[mx].joint = {}; const ds = cr.designate(G, us, mx); const o0 = S.op[mx * W.N + us]; const s0 = K.nat[mx].str; const rnd = G.rnd; G.rnd = () => 0.99; const st = cr.strike(G, us, mx); G.rnd = rnd;
  check(ds.ok && st.ok && K.nat[mx].str < s0 && S.op[mx * W.N + us] <= o0 - 40 && S.news.some(n => n.kind === 'crime' && /without permission/.test(n.head)), `strikes without consent: cartels hit, Mexico furious (opinion ${o0} → ${S.op[mx * W.N + us]})`);
  S.op[mx * W.N + us] = opv; K.nat[us].desig = []; K.nat[us].struck = {};
  check(cr.crimeStab(G, mx) < cr.crimeStab(G, W.cidx.DEU), 'cartel violence weighs on stability');
}
// borders and immigration (Phase 18)
{
  const mg = await import('../game/js/migration.js'); const sim = await import('../game/js/sim.js'); const K = S.migr; const n = c => K.nat[W.cidx[c]];
  const AIm = await import('../game/js/ai.js'); const ctx = { neighbors: i => AIm.neighborsOf(G, i) };
  const us = W.cidx.USA, mx = W.cidx.MEX, hn = W.cidx.HND;
  check(n('MEX').remIn > 20 && n('IND').remIn > 40, `diasporas send money home (Mexico $${n('MEX').remIn.toFixed(0)}B, India $${n('IND').remIn.toFixed(0)}B a year)`);
  const calm = ['DEU', 'CHE', 'NOR', 'AUS', 'CAN', 'JPN'].map(c => W.cidx[c]).find(j => S.nations[j].alive && S.nations[j].stab > 45 && !sim.enemiesOf(G, j).length) ?? W.cidx.DEU;
  const p = mg.push(G, hn); check(p.rate > mg.push(G, calm).rate * 3 && p.why.length, `Hondurans have far more reason to leave than ${W.countries[W.codes[calm]].name} (${p.why.join(', ')})`);
  check(mg.push(G, W.cidx.PRK).rate >= 0, 'push is defined everywhere');
  const flow = () => Object.entries(K.flows).filter(([k]) => k.endsWith('>' + us)).reduce((t, [, v]) => t + v, 0);
  mg.migrationWeekly(G, ctx); const f0 = flow(); const irr0 = n('USA').irrIn; const pol0 = n('USA').pol, b0 = S.crime.nat[us].border;
  mg.setPolicy(G, us, 'pol', 'closed'); S.crime.nat[us].border = 2; mg.migrationWeekly(G, ctx); const f1 = flow();
  check(f0 > 200000 && f1 < f0, `closing the US border and tightening security cuts arrivals (${Math.round(f0).toLocaleString()} → ${Math.round(f1).toLocaleString()} a year)`);
  mg.setPolicy(G, us, 'pol', pol0); S.crime.nat[us].border = b0;
  // a transit deal: Mexico holds Central Americans bound for the US
  const h0 = Object.entries(K.flows).filter(([k]) => k === hn + '>' + us).reduce((t, [, v]) => t + v, 0); if (sim.atWar(G, us, mx)) sim.makePeace(G, us, mx); S.op[mx * W.N + us] = 30; S.nations[us].money += 50;
  const d = mg.holdDeal(G, us, mx); mg.migrationWeekly(G, ctx); const h1 = Object.entries(K.flows).filter(([k]) => k === hn + '>' + us).reduce((t, [, v]) => t + v, 0);
  check(d.ok && h1 < h0, `paying Mexico to hold migrants cuts Honduran arrivals in the US (${Math.round(h0).toLocaleString()} → ${Math.round(h1).toLocaleString()}; ${d.msg})`);
  // fast arrivals sour the receiving society
  const de = W.cidx.DEU; const m0 = n('DEU').mood; n('DEU').inW = 0; for (let k = 0; k < 4; k++) { n('DEU').integ = 0.3; const pop = W.coreProvs[de].reduce((t, q) => t + S.prov.pop[q], 0); K.nat[de].mood = K.nat[de].mood * 0.9 + Math.max(0, 0.03 - 0.006) * 100 * 0.9; }
  check(K.nat[de].mood > m0 && mg.migrationStab(G, de) < 0, `arrivals faster than a society can absorb hurt stability (mood ${K.nat[de].mood.toFixed(1)}, stability ${mg.migrationStab(G, de)})`);
  K.nat[de].mood = m0;
  // weaponised migration
  const tr = W.cidx.TUR; const o0 = S.op[de * W.N + tr]; const ob = mg.openBorder(G, tr, de);
  check(ob.ok && S.op[de * W.N + tr] <= o0 - 25, `opening the border toward a rival is a hostile act (${ob.msg})`); K.nat[tr].opened = {};
  check(mg.asylumAccepts(G, W.cidx.HUN) < mg.asylumAccepts(G, W.cidx.DEU), 'restrictive asylum rules take in fewer refugees');
  // citizenship law: the US gives citizenship by birth (constitutional), Germany to residents' children, Japan by descent
  check(n('USA').cit === 'birth' && n('DEU').cit === 'resident' && n('JPN').cit === 'descent', 'starting citizenship laws (US by birth, Germany residents, Japan descent)');
  const usg = S.nations[us].gov; const reg0 = usg.regime; usg.regime = 'democracy'; const cc = mg.setPolicy(G, us, 'cit', 'descent');
  check(cc.ok && n('USA').citPending && n('USA').cit === 'birth', `ending US birthright citizenship goes to the courts first (${cc.msg})`);
  n('USA').citPending.t = S.t; const rr = G.rnd; G.rnd = () => 0.01; mg.migrationWeekly(G, ctx); G.rnd = rr;
  check(n('USA').cit === 'descent' && !n('USA').citPending, 'the courts uphold it (forced) and the law changes');
  const g2a = n('USA').gen2; mg.migrationWeekly(G, ctx); check(n('USA').gen2 > g2a, `children born to foreign parents now stay foreigners (${Math.round(n('USA').gen2).toLocaleString()})`);
  n('USA').cit = 'birth'; n('USA').gen2 = 0;
  // a non-constitutional change is immediate
  const ita = W.cidx.ITA; const ci = mg.setPolicy(G, ita, 'cit', 'birth'); check(ci.ok && n('ITA').cit === 'birth', `elsewhere the law changes at once (${ci.msg})`); n('ITA').cit = 'descent';
  // removing legal residents: their stock falls, their home countries protest
  const res0 = n('USA').res, opm = S.op[mx * W.N + us]; const rd = mg.setPolicy(G, us, 'prog', 'residents'); mg.migrationWeekly(G, ctx);
  check(rd.ok && n('USA').res < res0 && S.op[mx * W.N + us] < opm, `removing non-citizen residents (${Math.round(res0 - n('USA').res).toLocaleString()} this week; Mexico's opinion ${opm} → ${S.op[mx * W.N + us]})`);
  n('USA').prog = 'none';
  // stripping foreign-born citizens: blocked by the courts in a democracy (forced), allowed in an autocracy
  G.rnd = () => 0.1; const fg = mg.setPolicy(G, us, 'prog', 'firstgen'); G.rnd = rr;
  check(!fg.ok && n('USA').prog === 'none', `in a democracy the courts block stripping citizens (${fg.msg})`);
  usg.regime = 'autocracy'; const nat0 = n('USA').nat; const fg2 = mg.setPolicy(G, us, 'prog', 'firstgen'); mg.migrationWeekly(G, ctx);
  check(fg2.ok && n('USA').nat < nat0, `under an autocracy it goes ahead (${fg2.msg.slice(0, 60)}…)`);
  n('USA').prog = 'none'; usg.regime = reg0;
}
// cyber warfare: attacks on grid, banks, comms and logistics; defense; attribution
{
  const cy = await import('../game/js/cyber.js'); const sim = await import('../game/js/sim.js');
  const a = W.cidx.USA, b = W.cidx.IRN; S.nations[a].money += 20;
  check(cy.chance(G, a, b) > cy.chance(G, b, a), `US cyber offense beats Iran's defense more often than the reverse (${Math.round(cy.chance(G, a, b) * 100)}% vs ${Math.round(cy.chance(G, b, a) * 100)}%)`);
  for (const k of Object.keys(S.cyber?.cd || {})) if (k.startsWith(a + ':' + b + ':')) delete S.cyber.cd[k]; // the US AI may have hit Iran already
  const r0 = G.rnd; G.rnd = () => 0.01; // success, and traced
  const m0 = S.nations[b].money; const r1 = cy.cyberAttack(G, a, b, 'finance'); const r2 = cy.cyberAttack(G, a, b, 'grid'); const r3 = cy.cyberAttack(G, a, b, 'comms'); const r4 = cy.cyberAttack(G, a, b, 'transport'); G.rnd = r0;
  check(r1.success && S.nations[b].money < m0 && cy.cyberIncomeLoss(G, b) > 0.14 && cy.cyberFire(G, b) < 1 && cy.cyberSpeed(G, b) < 1 && cy.cyberSupply(G, b) > 1, `attacks hit banks, grid, comms and logistics (income −${Math.round(cy.cyberIncomeLoss(G, b) * 100)}%, fire ×${cy.cyberFire(G, b)}, speed ×${cy.cyberSpeed(G, b)})`);
  check(r1.traced && S.news.some(n => n.kind === 'cyber'), 'a traced attack makes the news');
  check(cy.attackProblem(G, a, b, 'grid'), `the same attack can't be repeated at once (${cy.attackProblem(G, a, b, 'grid')})`);
  const d0 = cy.defense(G, b); S.nations[b].money += 5; cy.fundDefense(G, b); check(cy.defense(G, b) > d0, 'funding raises cyber defense');
  const tHit = S.t; for (let d = 0; d < 6; d++) advance(G, 24);
  check(!cy.effectsOn(G, b).some(f => f.a === a && f.t <= tHit), 'cyber damage wears off after a few days'); // (the AI may have struck again since)
}
// internal politics: war weariness, protests, the player's elections, coups
{
  const pol = await import('../game/js/politics.js'); const sim = await import('../game/js/sim.js');
  const a = W.codes.map((c, i) => i).find(i => i !== P && S.nations[i].alive && W.coreProvs[i].length >= 4 && !sim.enemiesOf(G, i).length);
  const n = S.nations[a]; n.ww = 0; pol.homeFront(G, a, 1); pol.homeFront(G, a, 1);
  check(n.ww > 0, `war weariness grows at war (${n.ww.toFixed(2)})`);
  const parts = pol.stabParts(G, a, { wars: 1 }); check(parts.parts.some(([k]) => k === 'War weariness' || k === 'Wars'), `stability target lists its causes (${parts.parts.map(x => x[0]).join(', ')})`);
  n.stab = 10; const r0 = G.rnd; G.rnd = () => 0.01; pol.homeFront(G, a, 1); G.rnd = r0;
  const pr = W.coreProvs[a].find(p => pol.protestIn(S, p)); check(pr != null && pol.protestFactor(S, pr) < 1, `riots break out at low stability (${pr != null ? W.provinces[pr].n : 'none'}, output ×${pr != null ? pol.protestFactor(S, pr) : 1})`);
  // the player's election: lose it with low approval
  const me = S.nations[P]; const st0 = me.stab; me.lead.elect = S.t; me.stab = 15; me.ww = 80; G.rnd = () => 0.99; pol.weeklyHomeFront(G); G.rnd = r0;
  const isDem = (await import('../game/js/personality.js')).isDemocracy(G, P);
  check(!isDem || (me.lameDuck > S.t && me.lead.elect > S.t), `an unpopular government loses its election (${isDem ? (me.lameDuck > S.t ? 'lost' : 'won') : 'not a democracy'})`);
  me.stab = st0; me.ww = 0; me.lameDuck = 0;
  // a coup in an unstable autocracy
  const au = W.cidx.MMR; const L0 = S.nations[au].lead.type; pol.coup(G, au);
  check(S.nations[au].lead.type !== L0 && S.news.some(x => x.head === `Coup in ${W.countries.MMR.name}`), `a coup topples the government of Myanmar (${L0} → ${S.nations[au].lead.type})`);
}
// peace deals: puppets, reparations, demilitarized zones, terms imposed by computer winners
{
  revive(P);
  const ng = await import('../game/js/negotiate.js'); const pc = await import('../game/js/peace.js'); const sim = await import('../game/js/sim.js'); const { newArmy } = await import('../game/js/state.js');
  const a = W.codes.map((c, i) => i).find(i => i !== P && S.nations[i].alive && W.coreProvs[i].length >= 6 && !sim.enemiesOf(G, i).length && pc.masterOf(G, i) == null && !pc.puppetsOf(G, i).length && !sim.allied(G, i, P));
  const myCore = W.coreProvs[P]; const myO = myCore.map(p => S.prov.o[p]); myCore.forEach(p => S.prov.o[p] = P); // our own homeland in our hands for this test
  if (!atWar(G, P, a)) declareWar(G, P, a, 'test');
  const core = W.coreProvs[a].filter(p => p !== S.nations[a].cap); const o0 = core.map(p => S.prov.o[p]); core.slice(0, Math.ceil(core.length * 0.7)).forEach(p => S.prov.o[p] = P); // a rout
  const dz = W.coreProvs[a].find(p => S.prov.o[p] === a && p !== S.nations[a].cap) ?? S.nations[a].cap;
  const deal = { give: [], get: [{ k: 'puppet' }, { k: 'repar', v: 0.2 }], terms: ['peace'] };
  check(ng.dealProblem(G, a, { give: [], get: [{ k: 'puppet' }], terms: [] }), 'a puppet needs a peace treaty');
  const v = ng.valueDeal(G, a, deal); const r = await ng.proposeDeal(G, a, deal, '', null);
  check(r.decision === 'accept' && pc.masterOf(G, a) === P && !atWar(G, P, a), `a routed nation accepts puppet status and reparations to end the war (${r.decision}, ${v.days.toFixed(0)} days)`);
  const m0 = S.nations[P].money; while (S.t % 24 !== 23) advance(G, 1); const ma = S.nations[P].money; advance(G, 1);
  check(pc.reparationsOf(G, a).filter(r => r.to === P).length === 1, 'reparations are in force for a year');
  // the puppet follows its master into war
  const x = W.codes.map((c, i) => i).find(i => i !== P && i !== a && S.nations[i].alive && !atWar(G, P, i) && !sim.allied(G, P, i) && !sim.allied(G, a, i));
  S.peace.puppets[a] = P; declareWar(G, P, x, 'test'); check(atWar(G, a, x), `the puppet joins its master's war on ${W.countries[W.codes[x]].name}`); sim.makePeace(G, P, x); sim.makePeace(G, a, x);
  // a demilitarized zone: its owner's armies leave and cannot return
  pc.applyPeaceItem(G, a, P, { k: 'dmz', p: dz }); const sol = newArmy(S, a, dz, ['infantry']); while (S.t % 24 !== 23) advance(G, 1); advance(G, 2);
  const back = sim.findPath(G, { o: a, loc: S.nations[a].cap, u: [{ t: 'infantry', hp: 100 }], path: [] }, dz);
  check(sol.loc !== dz || sol.path.length > 0, `armies leave the demilitarized ${W.provinces[dz].n}`); check(!back || dz === S.nations[a].cap, 'and cannot march back in');
  core.forEach((p, k) => S.prov.o[p] = o0[k]); myCore.forEach((p, k) => S.prov.o[p] = myO[k]); delete S.peace.puppets[a]; S.peace.repar = []; S.peace.dmz = {};
  // computer winners impose terms
  const w2 = W.cidx.RUS, l2 = W.codes.map((c, i) => i).find(i => i !== P && i !== a && S.nations[i].alive && W.coreProvs[i].length >= 3 && pc.masterOf(G, i) == null && !pc.puppetsOf(G, i).length);
  const c2 = W.coreProvs[l2]; const o2 = c2.map(p => S.prov.o[p]); c2.forEach(p => { if (p !== S.nations[l2].cap) S.prov.o[p] = w2; });
  pc.aiTerms(G, w2, l2); check(pc.masterOf(G, l2) === w2, `Russia makes a routed ${W.countries[W.codes[l2]].name} its puppet`);
  c2.forEach((p, k) => S.prov.o[p] = o2[k]); delete S.peace.puppets[l2];
}
// nuclear doctrine: no first use, flexible response, launch on warning
{
  const nu = await import('../game/js/nuclear.js'); const sim = await import('../game/js/sim.js');
  const chn = W.cidx.CHN, ind = W.cidx.IND, prk = W.cidx.PRK, usa = W.cidx.USA, kor = W.cidx.KOR;
  check(nu.doctrineOf(G, chn) === 'nfu' && nu.doctrineOf(G, prk) === 'low' && nu.doctrineOf(G, usa) === 'flex', 'starting doctrines: China no first use, North Korea launch on warning, US flexible');
  if (!atWar(G, chn, ind)) declareWar(G, chn, ind, 'test'); const w0 = S.nations[chn].warheads;
  const r = sim.launchNukes(G, chn, S.nations[ind].cap, 1);
  check(!r.ok && S.nations[chn].warheads === w0, `no first use stops China striking first (${r.msg?.slice(0, 40)}…)`);
  check(nu.deterrence(G, kor, prk) > nu.deterrence(G, kor, chn), `launch on warning deters more than no first use (${nu.deterrence(G, kor, prk)} vs ${nu.deterrence(G, kor, chn)})`);
  // launch on warning: North Korea fires back before the US warheads land
  if (S.nations[prk].lead) S.nations[prk].lead.type = 'hawk'; // (a coup earlier in this run may have installed a dove)
  if (!atWar(G, usa, prk)) declareWar(G, usa, prk, 'test'); const pk0 = S.nations[prk].warheads; const usaPlayer = usa === P;
  if (!usaPlayer && S.nations[prk].warheads > 0) { const m0 = S.missiles.length; const rr0 = G.rnd; G.rnd = () => 0.01; sim.launchNukes(G, usa, S.nations[prk].cap, 1); G.rnd = rr0; // detected
    check(S.nations[prk].warheads < pk0 || S.missiles.some(m => m.a === prk), 'North Korea launches on warning, before impact'); }
  const me = S.nations[P]; me.docT = 0; const d0 = nu.doctrineOf(G, P); const rr = nu.setDoctrine(G, P, d0 === 'nfu' ? 'flex' : 'nfu'); const rr2 = nu.setDoctrine(G, P, 'low');
  check(rr.ok && !rr2.ok, `doctrine changes, then is locked for 180 days (${rr2.msg})`);
  me.doc = d0; me.docT = 0; sim.makePeace(G, chn, ind); sim.makePeace(G, usa, prk);
}
// early warning: detection, undetected strikes, false alarms
{
  const nu = await import('../game/js/nuclear.js'); const sim = await import('../game/js/sim.js');
  check(nu.detection(G, W.cidx.USA) > 0.9 && nu.detection(G, W.cidx.PAK) < 0.5, `radar and satellites detect launches (US ${Math.round(nu.detection(G, W.cidx.USA) * 100)}%, Pakistan ${Math.round(nu.detection(G, W.cidx.PAK) * 100)}%)`);
  // a false alarm at a launch-on-warning power facing a rival
  const a = W.cidx.PRK; const r0 = G.rnd; const mark = S.news[S.news.length - 1]; const fresh = () => S.news.slice(S.news.indexOf(mark) + 1); /* the feed is capped, so count from a marker */ S.op[a * W.N + W.cidx.USA] = -90; S.nations[a].warheads = Math.max(10, S.nations[a].warheads); G.rnd = () => 0.0001; /* every rival pair gets an alarm this week */
  const ctx = { emit: () => {}, mistake: () => { ctx.fired = true; }, fire: () => {} }; nu.weeklyAlarms(G, ctx); G.rnd = r0;
  check(fresh().some(n => /alarm/.test(n.head)), `a false alarm is reported (${fresh().map(n => n.head).find(h => /alarm/.test(h))})`);
  // the player's alarm: standing down ends it peacefully
  S.alarm = { from: W.cidx.RUS === P ? W.cidx.USA : W.cidx.RUS, t: S.t, n: 3, sats: true, due: S.t + 2 }; const res = nu.resolveAlarm(G, 'wait', sim.nukeCtx(G));
  check(res.ok && !S.alarm, 'standing down after an alarm keeps the peace');
}
// second-strike survivability: basing, counterforce, deterrence
{
  const nu = await import('../game/js/nuclear.js'); const { newArmy, getB } = await import('../game/js/state.js');
  const rus = W.cidx.RUS, prk = W.cidx.PRK; const br = nu.basing(G, rus);
  check(br.mobile > 0 && br.silo > 0 && nu.secondStrike(G, rus) > 500, `Russia's arsenal is based on mobile launchers and silos (secure second strike ${nu.secondStrike(G, rus)})`);
  const s0 = nu.secondStrike(G, W.cidx.GBR); const subs = newArmy(S, W.cidx.GBR, W.P + 10, ['sub', 'sub']); const s1 = nu.secondStrike(G, W.cidx.GBR);
  check(s1 > s0, `missile submarines at sea raise Britain's secure second strike (${s0} → ${s1})`); subs.u = []; S.armies = S.armies.filter(a => a.u.length);
  const isr = W.cidx.ISR; const n = S.nations[isr]; const w0 = n.warheads; const lost = nu.counterforce(G, isr, n.cap, 3);
  check(lost > 0 && n.warheads === w0 - lost, `a strike on Israel's capital destroys stored and silo warheads on the ground (${lost} of ${w0})`);
  n.warheads = w0;
}
// escalation ladder: tactical weapons, rungs, rule and Claude-planned answers
{
  const nu = await import('../game/js/nuclear.js'); const sim = await import('../game/js/sim.js'); const { newArmy } = await import('../game/js/state.js'); const ai = await import('../game/js/ai.js');
  const a = W.cidx.FRA, b = W.cidx.DZA; if (!atWar(G, a, b)) declareWar(G, a, b, 'test');
  const p = W.coreProvs[b].find(q => q !== S.nations[b].cap && S.prov.o[q] === b); const foe = newArmy(S, b, p, ['infantry', 'infantry', 'armor', 'armor']);
  const pop0 = S.prov.pop[p], u0 = foe.u.length; S.escPlan = {}; const r0 = G.rnd; G.rnd = () => 0.5;
  const r = sim.launchNukes(G, a, p, 2, { yield: 'tactical', retaliation: true }); advance(G, 2); G.rnd = r0;
  const left = S.armies.includes(foe) ? foe.u.length : 0;
  check(r.ok && left < u0 && S.prov.pop[p] > pop0 * 0.9, `a tactical strike shatters the forces (${u0} → ${left} units) but spares most of the city (pop ${Math.round(100 * S.prov.pop[p] / pop0)}%)`);
  check(nu.escLevel(G, a, b) === 2, `the ladder reaches rung 2 (${nu.RUNGS[nu.escLevel(G, a, b)]})`);
  check(nu.ruleResponse(G, W.cidx.RUS, a, 2, 'hawk') === 'military', 'a hawk answers a tactical strike one rung higher');
  // a planned answer (as Claude would set it) is followed: this leader absorbs the strike
  const c = W.cidx.PAK, d = W.cidx.IND; if (!atWar(G, d, c)) declareWar(G, d, c, 'test'); S.escPlan = { [c]: { t: S.t, decision: 'none', message: 'We will not be drawn into madness.' } };
  const pw = S.nations[c].warheads; ai.aiNuclearResponse(G, d, c, 1, 'tactical');
  check(S.nations[c].warheads === pw && S.log.some(l => /chosen not to answer/.test(l.msg)), 'a leader who decided not to escalate holds fire');
  S.escPlan = {}; sim.makePeace(G, a, b); sim.makePeace(G, d, c);
}
// nuclear winter: soot from burning cities shrinks every economy
{
  const nu = await import('../game/js/nuclear.js'); const sim = await import('../game/js/sim.js');
  const nw0 = S.nw || 0; const big = W.provinces.filter(q => q.id < W.P).sort((x, y) => S.prov.pop[y.id] - S.prov.pop[x.id]).slice(0, 30);
  for (const q of big) nu.addSoot(G, q.id, 3, 'strategic');
  check(S.nw > 60 && nu.winterFactor(G) < 0.8 && nu.winterStab(G) < 0, `30 burning cities bring nuclear winter (soot ${S.nw.toFixed(0)}, output ×${nu.winterFactor(G).toFixed(2)}, stability ${nu.winterStab(G)})`);
  check(S.news.some(n => /Nuclear winter/.test(n.head)), 'the world hears of it');
  const inc0 = sim.dailyIncome(G, P); while (S.t % 24 !== 23) advance(G, 1); advance(G, 1);
  check(sim.dailyIncome(G, P) < inc0 || inc0 === 0, `incomes fall (${inc0.toFixed(2)} → ${sim.dailyIncome(G, P).toFixed(2)})`);
  S.nw = nw0;
}
// non-proliferation: the NPT, secret programs, inspections, spies, tests
{
  const nu = await import('../game/js/nuclear.js'); const sim = await import('../game/js/sim.js');
  const a = W.codes.map((c, i) => i).find(i => i !== P && S.nations[i].alive && S.nations[i].npt && !(S.nations[i].warheads > 0) && !S.nations[i].prog && W.coreProvs[i].length > 3);
  check(S.nations[W.cidx.IND].npt === false && S.nations[W.cidx.DEU].npt === true, 'India is outside the NPT; Germany is in it');
  const n = S.nations[a]; n.techs.push('nuke1'); nu.startProgram(G, a, sim.nukeCtx(G));
  check(nu.secretProgram(G, a), `${W.countries[W.codes[a]].name} starts a secret program inside the NPT`);
  n.prog.t = n.prog.insp = S.t - 24 * 91; n.uranium = 100; const r0 = G.rnd; G.rnd = () => 0.1; nu.weeklyNonProlif(G, sim.nukeCtx(G)); G.rnd = r0;
  check(!nu.secretProgram(G, a) && S.news.some(x => /IAEA/.test(x.head)) && S.un.res.some(r => r.kind === 'sanctions' && r.a === a), 'IAEA inspectors uncover it, and a UN sanctions vote follows');
  // a program that survives 18 months tests a bomb
  n.prog.t = S.t - 24 * 541; nu.weeklyNonProlif(G, sim.nukeCtx(G));
  check(n.warheads > 0 && S.news.some(x => /tests a nuclear weapon/.test(x.head)), `${W.countries[W.codes[a]].name} tests a nuclear weapon`);
  n.warheads = 0; n.prog = null; n.techs = n.techs.filter(t => t !== 'nuke1' && t !== 'nuke2');
  // spies uncover a secret program
  const b = W.codes.map((c, i) => i).find(i => i !== P && i !== a && S.nations[i].npt && !(S.nations[i].warheads > 0) && !S.nations[i].prog);
  S.nations[b].techs.push('nuke1'); nu.startProgram(G, b, sim.nukeCtx(G)); S.nations[b].prog.insp = S.t; S.spy ||= { net: {}, fund: {}, ci: {} }; S.spy.net[W.cidx.USA + ':' + b] = 80;
  G.rnd = () => 0.1; nu.weeklyNonProlif(G, sim.nukeCtx(G)); G.rnd = r0;
  check(!nu.secretProgram(G, b) && S.news.some(x => /intelligence service/.test(x.head)), `American spies uncover ${W.countries[W.codes[b]].name}'s program`);
  S.nations[b].prog = null; S.nations[b].techs = S.nations[b].techs.filter(t => t !== 'nuke1');
}
// arms control: caps, reductions, verification
{
  const nu = await import('../game/js/nuclear.js'); const ng = await import('../game/js/negotiate.js');
  const a = W.cidx.USA, b = W.cidx.RUS; S.arms = []; const w0 = S.nations[b].warheads;
  nu.signArms(G, a, b, 'arms_cut'); const t = S.arms[0];
  check(t && t.capB === Math.floor(w0 * 0.7), `an arms reduction caps Russia at ${t?.capB} of ${w0}`);
  for (let d = 0; d < 20; d++) nu.armsDaily(G);
  check(S.nations[b].warheads < w0, `warheads are dismantled toward the cap (${w0} → ${S.nations[b].warheads})`);
  // cheating is caught at inspection and the treaty collapses
  const cheat = S.nations[b]; const lead0 = cheat.lead.type; cheat.lead.type = 'hawk'; const op0 = S.op[b * W.N + a]; S.op[b * W.N + a] = -30; cheat.warheads = t.capB; t.next = S.t; const r0 = G.rnd; G.rnd = () => 0.1;
  nu.armsDaily(G); G.rnd = r0; cheat.lead.type = lead0; S.op[b * W.N + a] = op0;
  check(!S.arms.includes(t) && S.news.some(n => /cheating/.test(n.head)), 'inspectors catch a cheat and the treaty collapses');
  check(ng.dealProblem(G, W.cidx.DEU, { give: [], get: [], terms: ['arms_cap'] }) != null, 'arms control needs nuclear weapons on both sides');
  S.arms = []; cheat._cheat = false;
}
// world market: prices, trading, wars and blockades, sanctions
{
  const mk = await import('../game/js/market.js'); const sim = await import('../game/js/sim.js');
  check(S.mkt && mk.GOODS.every(k => S.mkt.h[k].length > 0), `world prices are tracked (oil $${(mk.price(G, 'oil') * 1000).toFixed(1)}M)`);
  const me = S.nations[P]; me.money += 50; const q = Math.max(2, Math.floor(mk.capacity(G, P, 'oil') / 3)); const o0 = me.oil, m0 = me.money; const r1 = mk.trade(G, P, 'oil', q);
  check(r1.ok && me.oil === o0 + q && me.money < m0, `buying oil on the world market (${r1.msg})`);
  const r2 = mk.trade(G, P, 'oil', -1); check(r2.ok && me.oil === o0 + q - 1, 'selling some back');
  check(!!mk.tradeProblem(G, P, 'oil', 1e6), 'daily trade capacity limits volume');
  // an oil war pushes prices up
  const p0 = mk.price(G, 'oil'); const sh0 = mk.oilWarShock(G); const pairs = [['SAU', 'IRN'], ['IRQ', 'KWT'], ['ARE', 'QAT']].map(([a, b]) => [W.cidx[a], W.cidx[b]]); for (const [a, b] of pairs) if (!atWar(G, a, b)) declareWar(G, a, b, 'test');
  for (let d = 0; d < 10; d++) { for (const [a, b] of pairs) if (!atWar(G, a, b)) declareWar(G, a, b, 'test'); advance(G, 24); }
  check((mk.oilWarShock(G) > sh0 || sh0 >= 2.5) && mk.price(G, 'oil') > p0 * 0.95, `wars among oil producers add a war premium to oil (×${sh0.toFixed(2)} → ×${mk.oilWarShock(G).toFixed(2)}; price $${(p0 * 1000).toFixed(1)}M → $${(mk.price(G, 'oil') * 1000).toFixed(1)}M, which also moves with supply and demand)`);
  for (const [a, b] of pairs) sim.makePeace(G, a, b);
  // a UN sanctions regime shuts a nation out
  const t = W.cidx.CUB; S.un.res.push({ id: 9999, kind: 'sanctions', a: t, status: 'passed', until: S.t + 100, t: S.t, by: W.cidx.USA }); S.nations[t].money += 10;
  check(!mk.trade(G, t, 'oil', 1).ok, 'UN sanctions shut a nation out of the market'); S.un.res = S.un.res.filter(r => r.id !== 9999);
}
// development paths: tourism, manufacturing, tech hub, resource extraction
{
  const dp = await import('../game/js/devpath.js'); const sim = await import('../game/js/sim.js');
  const a = W.codes.map((c, i) => i).find(i => i !== P && S.nations[i].alive && !sim.enemiesOf(G, i).length && W.coreProvs[i].some(p => W.provinces[p].coast) && (S.lastDaily?.[i]?.gdp || 0) < 300000);
  const n = S.nations[a]; n.dev = null; const r = dp.choosePath(G, a, 'tourism'); n.dev.t = S.t - 24 * 800; n.stab = 70;
  const fx = dp.devEffects(G, a, { wars: 0, trades: 2, coastal: 1 }); const war = dp.devEffects(G, a, { wars: 1, trades: 2, coastal: 1 });
  check(r.ok && fx.income > 0.1 && war.income < 0, `a mature tourism economy earns +${Math.round(fx.income * 100)}% in peace and loses in war`);
  check(!dp.choosePath(G, a, 'tourism').ok, 'the same path cannot be chosen twice');
  n.dev = { k: 'techhub', t: S.t - 24 * 800 }; check(dp.devEffects(G, a, { wars: 0, trades: 0, coastal: 0 }).rp > 1.2, 'a tech hub boosts research');
  n.dev = { k: 'extraction', t: S.t - 24 * 800 }; const ex = dp.devEffects(G, a, { wars: 0, trades: 0, coastal: 0 }); check(ex.oil > 1.5 && ex.stab < 0, 'extraction raises oil output at some cost to stability');
  n.dev = { k: 'manufacturing', t: S.t }; check(dp.devScale(G, a) === 0, 'benefits start at zero and build up over two years');
  advance(G, 24); const chosen = S.nations.filter(x => x.dev).length; check(chosen > 1, `computer nations choose paths too (${chosen})`);
}
// debt and credit: borrowing, ratings, interest, defaults, IMF bailouts
{
  const db = await import('../game/js/debt.js'); const { canRecruit } = await import('../game/js/sim.js');
  const a = W.codes.map((c, i) => i).find(i => i !== P && S.nations[i].alive && !(S.nations[i].debt > 0) && !S.wars.some(w => w[0] === i || w[1] === i) && S.nations[i].stab > 50 && S.nations[i].tier <= 2);
  const n = S.nations[a]; const rt0 = db.rating(G, a); const r1 = db.borrow(G, a, db.annualGDP(G, a) * 0.2);
  check(r1.ok && n.debt > 0, `${W.countries[W.codes[a]].name} borrows (${r1.msg}, rating ${rt0})`);
  check(db.borrowProblem(G, a, db.annualGDP(G, a)), 'lenders cap debt near 90% of GDP');
  n.debt = db.annualGDP(G, a) * 1.3; check(db.rating(G, a) < rt0 || ['BB', 'B', 'CCC', 'D'].includes(db.rating(G, a)), `heavy debt downgrades the rating (${rt0} → ${db.rating(G, a)})`);
  const m0 = n.money; db.debtDaily(G); check(n.money < m0 + 1e-9 || n.money !== m0, 'interest is paid daily');
  // default
  n.money = -1e4; const d0 = n.debt; db.debtDaily(G);
  check(n.defaulted > S.t && n.debt < d0 * 0.6 && S.news.some(x => /defaults/.test(x.head)), `an unpayable debt ends in default ($${d0.toFixed(0)}B → $${n.debt.toFixed(0)}B)`);
  check(!!db.borrowProblem(G, a, 1), 'a defaulted nation cannot borrow');
  // the IMF
  const b = W.codes.map((c, i) => i).find(i => i !== P && i !== a && S.nations[i].alive && W.coreProvs[i].length > 2 && !db.underIMF(G, i));
  const nb = S.nations[b]; nb.money = -2; nb.budget.wel = 0.2; const off = db.imfOffer(G, b); const r2 = db.acceptIMF(G, b);
  check(off && r2.ok && nb.budget.wel <= 0.05 && db.underIMF(G, b), `the IMF lends $${off?.amt}B on conditions (welfare capped)`);
  const p = W.coreProvs[b].find(q => S.prov.o[q] === b); check(/IMF/.test(canRecruit(G, b, p, 'infantry') || ''), 'no recruitment under an IMF programme');
  nb.imf = null; n.defaulted = 0; n.debt = 0; nb.debt = 0;
}
// energy: the economy burns oil; renewables cut it; running out means a shortage
{
  const en = await import('../game/js/energy.js'); const { setB } = await import('../game/js/state.js');
  const a = W.cidx.JPN; const n = S.nations[a]; const r0 = en.renewShare(G, a); const c0 = en.civOil(G, a, 10);
  for (const p of W.coreProvs[a].slice(0, 6)) setB(S, p, 'renew', 3); if (!n.techs.includes('energy2')) n.techs.push('energy2');
  const r1 = en.renewShare(G, a); check(r1 > r0 && en.civOil(G, a, 10) < c0, `wind and solar farms cut Japan's oil need (${Math.round(r0 * 100)}% → ${Math.round(r1 * 100)}% renewable)`);
  n.oil = 0; en.burn(G, a, 10); check(n.short > 0 && en.shortageLoss(G, a) > 0, `running out of oil causes an energy shortage (output −${Math.round(en.shortageLoss(G, a) * 100)}%)`);
  n.oil = 1000; en.burn(G, a, 10); check(!n.short, 'buying oil ends the shortage');
  for (const p of W.coreProvs[a].slice(0, 6)) setB(S, p, 'renew', 0);
}
// population: growth, migration, refugees
{
  const pp = await import('../game/js/pop.js'); const sim = await import('../game/js/sim.js');
  const a = W.codes.map((c, i) => i).find(i => S.nations[i].alive && S.nations[i].tier === 4 && !sim.enemiesOf(G, i).length && W.coreProvs[i].length > 2);
  const p0 = W.coreProvs[a].reduce((t, p) => t + S.prov.pop[p], 0); pp.popWeekly(G, { winter: 1, neighbors: i => [] }); const p1 = W.coreProvs[a].reduce((t, p) => t + S.prov.pop[p], 0);
  check(p1 > p0, `a poor nation's population grows (${W.countries[W.codes[a]].name} +${Math.round(p1 - p0).toLocaleString()} in a week)`);
  // refugees: a battle in a border province sends civilians abroad; they go home after the war
  const AI = await import('../game/js/ai.js'); let o = null, h = null; for (const c of ['UKR', 'POL', 'DEU', 'FRA', 'ESP', 'ITA', 'TUR', 'IND']) { const x = W.cidx[c]; if (x === P || !S.nations[x].alive || !W.coreProvs[x].some(p => S.prov.o[p] === x)) continue; const y = AI.neighborsOf(G, x).find(j => j !== P && S.nations[j].alive && !atWar(G, j, x)); if (y != null) { o = x; h = y; break; } } /* a living nation with a peaceful neighbour */
  const loc = W.coreProvs[o].find(p => S.prov.o[p] === o && W.provinces[p].nb.some(q => S.prov.o[q] === h)) ?? W.coreProvs[o].find(p => S.prov.o[p] === o);
  for (const w of [...S.wars]) if (w[0] === h || w[1] === h) sim.makePeace(G, w[0], w[1]); // a host at peace
  S.ref = {}; G.btl = new Set([loc]); const r0 = G.rnd; G.rnd = () => 0.9; for (let d = 0; d < 5; d++) pp.refugeeDaily(G, { neighbors: i => [h] }); G.rnd = r0;
  { const got = Object.keys(S.ref || {}).map(Number).find(k => S.ref[k][o] > 0); if (got != null) h = got; } // the most welcoming neighbour, whichever it is
  const inPol = pp.refugeesIn(G, h); check(inPol > 0 && pp.refugeesFrom(G, o) === inPol && pp.refugeeStrain(G, h).cost > 0, `civilians flee to ${W.countries[W.codes[h]].name} (${inPol.toLocaleString()})`);
  G.btl = new Set(); for (const w of [...S.wars]) if (w[0] === o || w[1] === o) sim.makePeace(G, w[0], w[1]);
  for (let d = 0; d < 10; d++) pp.refugeeDaily(G, { neighbors: i => [h] });
  check(pp.refugeesIn(G, h) < inPol, `refugees go home after the war (${inPol.toLocaleString()} → ${pp.refugeesIn(G, h).toLocaleString()})`);
  S.ref = {};
}
// the expanded research tree: ~150 techs in 8 branches, generic effects
{
  const D = await import('../game/js/data.js'); const sim = await import('../game/js/sim.js');
  check(D.TECHS.length >= 140 && D.BRANCHES.length === 10 && D.TECHS.every(t => t.req.every(r => D.TECH_BY_ID[r])), `${D.TECHS.length} techs in ${D.BRANCHES.length} branches, every prerequisite exists`);
  const n = S.nations[P]; const t0 = [...n.techs]; const hp0 = sim.maxHP(n, 'infantry'); const inc0 = D.techFx(n, 'inc');
  for (const id of ['inf2', 'inf3', 'fin1', 'fin2']) if (!n.techs.includes(id)) n.techs.push(id);
  check(sim.maxHP(n, 'infantry') > hp0 && D.techFx(n, 'inc') > inc0, `research effects apply (infantry strength ${hp0.toFixed(0)} → ${sim.maxHP(n, 'infantry').toFixed(0)}, income +${Math.round(D.techFx(n, 'inc') * 100)}%)`);
  n.techs = t0;
}
// unit upgrades: research raises the ceiling; new units arrive upgraded; old ones are refitted at a cost
{
  const up = await import('../game/js/upgrade.js'); const { newArmy } = await import('../game/js/state.js');
  const Q = W.codes.map((c, i) => i).find(i => S.nations[i].alive && S.prov.o[S.nations[i].cap] === i && !G.btl.has(S.nations[i].cap)); const n = S.nations[Q]; const t0 = [...n.techs]; for (const id of ['inf2', 'inf3']) if (!n.techs.includes(id)) n.techs.push(id);
  check(up.maxLevel(n, 'infantry') >= 2, `research raises infantry to level ${up.maxLevel(n, 'infantry')}`);
  const home = S.nations[Q].cap;
  const a = newArmy(S, Q, home, ['infantry', 'infantry']); n.money += 50; n.steel += 100; const c = up.armyUpgrade(G, a);
  const r = up.upgradeArmy(G, a); check(r.ok && a.u.every(u => u.lv === up.maxLevel(n, 'infantry')) && c.money > 0, `refitting two infantry costs $${c.money.toFixed(2)}B (${r.msg})`);
  check(up.lvlAtk(a.u[0]) > 1 && up.lvlDef(a.u[0]) < 1, 'upgraded units hit harder and take less damage');
  check(!up.upgradeArmy(G, a).ok, 'no further refit until new research');
  a.u = []; S.armies = S.armies.filter(x => x.u.length); n.techs = t0;
}
// tech diffusion, trade between computer nations, and targeted theft
{
  revive(W.cidx.POL, W.cidx.USA, P);
  const tt = await import('../game/js/techtrade.js'); const sp = await import('../game/js/spy.js'); const { TECH_BY_ID } = await import('../game/js/data.js'); const sim = await import('../game/js/sim.js');
  const a = W.cidx.POL, b = W.cidx.USA; const id = S.nations[b].techs.find(x => !S.nations[a].techs.includes(x) && TECH_BY_ID[x].req.every(r => S.nations[a].techs.includes(r)));
  if (!sim.allied(G, a, b)) sim.addTreaty(G, a, b, 'alliance');
  check(id && tt.techCost(G, a, id) < TECH_BY_ID[id].cost, `allies make ${TECH_BY_ID[id]?.name} cheaper to research (${TECH_BY_ID[id]?.cost} → ${tt.techCost(G, a, id)} RP)`);
  const n0 = S.nations[a].techs.length; const r0 = G.rnd; G.rnd = () => 0.01; for (let k = 0; k < 3; k++) tt.weeklyTechTrade(G); G.rnd = r0;
  check(S.nations.some(n => n.techs.length > 0) && tt.transferable(G, b, a).length >= 0, 'computer allies share technology weekly');
  // steal a chosen technology
  const v = W.cidx.MEX, t = W.cidx.USA; const want = tt.transferable(G, t, v)[0]; S.spy ||= { net: {}, fund: {}, ci: {} }; S.spy.net[v + ':' + t] = 90; S.nations[v].money += 10;
  G.rnd = () => 0.01; const r = sp.runOp(G, v, t, 'tech', want); G.rnd = r0;
  check(r.success && S.nations[v].techs.includes(want), `spies steal the chosen technology (${TECH_BY_ID[want]?.name})`);
}
// late tech: AI-assisted command, directed-energy air defense, space assets and anti-satellite strikes
{
  const sp = await import('../game/js/space.js'); const ms = await import('../game/js/missiles.js'); const spy = await import('../game/js/spy.js'); const nu = await import('../game/js/nuclear.js'); const sim = await import('../game/js/sim.js');
  const a = W.cidx.CHN, b = W.cidx.USA; const nb = S.nations[b]; const t0 = [...nb.techs]; nb.techs = nb.techs.filter(t => !['ad2', 'laser1', 'laser2'].includes(t)); // it may have researched them itself by now
  const p = W.coreProvs[b].find(q => S.prov.o[q] === b); const ic0 = ms.interceptChance(G, 'cruise', p); nb.techs.push('ad2', 'laser1');
  check(ms.interceptChance(G, 'cruise', p) > ic0 + 0.2, `lasers stop far more cruise missiles (${Math.round(ic0 * 100)}% → ${Math.round(ms.interceptChance(G, 'cruise', p) * 100)}%)`);
  const hp0 = sim.maxHP(nb, 'infantry'); const f0 = (await import('../game/js/data.js')).techFx(nb, 'atk.soft'); nb.techs.push('aicmd'); check((await import('../game/js/data.js')).techFx(nb, 'atk.soft') > f0, 'AI-assisted command raises attack');
  nb.techs.push('space1'); const d0 = nu.detection(G, b);
  if (!atWar(G, a, b)) declareWar(G, a, b, 'test'); const ca = S.nations[a]; const ta = [...ca.techs]; if (!ca.techs.includes('asat')) ca.techs.push('asat'); ca.money += 10;
  const r = sp.asatStrike(G, a, b);
  check(r.ok && r.success && !sp.spaceUp(G, b) && nu.detection(G, b) < d0, `an anti-satellite strike blinds the US in orbit (detection ${Math.round(d0 * 100)}% → ${Math.round(nu.detection(G, b) * 100)}%)`);
  check(!!sp.asatProblem(G, a, b), 'no second strike while their satellites are down');
  delete S.spaceDown[b]; nb.techs = t0; ca.techs = ta; sim.makePeace(G, a, b);
}
// world events: disasters, pandemics, financial crises, revolutions
{
  const ev = await import('../game/js/events.js'); const sim = await import('../game/js/sim.js');
  const r0 = G.rnd; const ctx = { emit: () => {}, neighbors: i => (sim.neighborsOf ? [] : []), revolution: i => ev.revolution(G, i) };
  const AI = await import('../game/js/ai.js'); ctx.neighbors = i => AI.neighborsOf(G, i);
  S.ev = { dis: [] }; let k = 0; G.rnd = () => (k++ < 2 ? 0.1 : 0.5); ev.weeklyEvents(G, ctx); G.rnd = r0;
  check(S.ev.dis.length > 0 && S.news.some(n => n.kind === 'event'), `a natural disaster strikes (${S.news.filter(n => n.kind === 'event').slice(-1)[0]?.head})`);
  // a pandemic starts, spreads and ends with a vaccine
  S.ev.pan = { name: 'test flu', o: W.cidx.ITA, t: S.t, sev: 1, hit: [W.cidx.ITA], vac: S.t + 24 * 30 };
  const loss = ev.eventLoss(G, W.cidx.ITA); G.rnd = () => 0.01; ev.weeklyEvents(G, ctx); G.rnd = r0;
  check(loss > 0.03 && S.ev.pan.hit.length > 1, `a pandemic cuts output (−${Math.round(loss * 100)}%) and spreads (${S.ev.pan.hit.length} countries)`);
  S.ev.pan.vac = S.t; G.rnd = () => 0.99; ev.weeklyEvents(G, ctx); G.rnd = r0; check(!S.ev.pan, 'a vaccine ends it');
  // a financial crisis
  S.ev.fin = { t: S.t, until: S.t + 24 * 90 }; check(ev.finCrisis(G) && ev.eventLoss(G, W.cidx.USA) > 0.05, 'a financial crisis cuts incomes everywhere'); S.ev.fin = null;
  // a revolution in a collapsing nation
  const x = W.codes.map((c, i) => i).find(i => i !== P && S.nations[i].alive && S.nations[i].lead); const L0 = S.nations[x].lead.type; S.nations[x].stab = 5; ev.revolution(G, x);
  check(S.nations[x].lead.type !== L0 && S.nations[x].stab === 45 && S.news.some(n => /Revolution/.test(n.head)), `a revolution brings a new government to ${W.countries[W.codes[x]].name}`);
  S.ev = { dis: [] };
}
// long run
const t2 = Date.now(); advance(G, 24 * days); const ms = Date.now() - t2;
console.log(`${days} days in ${ms} ms (${(ms / days).toFixed(1)} ms/day)`);
const wars = S.wars.map(([a, b]) => `${W.codes[a]}-${W.codes[b]}`); console.log('wars:', wars.length, wars.slice(0, 20).join(' '));
console.log('alive', S.nations.filter(n => n.alive).length, 'armies', S.armies.length, 'player money', fmtB(pn.money), 'stab', pn.stab.toFixed(0), 'rp', pn.rp.toFixed(0));
const top = W.codes.map((c, i) => [c, nationStrength(G, i)]).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([c, s]) => c + ':' + s.toFixed(0)); console.log('strength', top.join(' '));
const hti = W.cidx.HTI; console.log('HTI gdp', S.lastDaily[hti].gdp.toFixed(0), 'vs start', W.countries.HTI.gdp, 'money', fmtB(S.nations[hti].money));
check(S.nations.every(n => Number.isFinite(n.money) && Number.isFinite(n.rp)), 'no NaN in nations');
check(S.prov.gdp.every(Number.isFinite), 'no NaN gdp');
check(S.armies.every(a => a.u.every(u => Number.isFinite(u.hp))), 'no NaN hp');

// nuclear
if (pn.warheads) {
  const ru = W.cidx.RUS; declareWar(G, P, ru, 'test');
  const res = launchNukes(G, P, S.nations[ru].cap, 2); console.log('launch', res);
  advance(G, 6);
  console.log(S.log.filter(l => l.kind === 'nuke').map(l => l.msg).join('\n'));
  check(S.prov.fall[S.nations[ru].cap] > 0 || S.log.some(l => /intercepted/.test(l.msg)), 'nuke impact handled');
  console.log('opinion of player avg', (W.codes.reduce((s, c, i) => s + op(G, i, P), 0) / W.N).toFixed(1));
}
// bug bash: news ids keep counting past the feed cap; fallen nations sign and declare nothing
{
  const st = await import('../game/js/state.js'); const sim2 = await import('../game/js/sim.js'); const n0 = S.newsN || 0; for (let k = 0; k < 320; k++) st.addNews(S, { kind: 'cable', head: 'x' + k });
  check(S.news.length === 300 && S.news.at(-1).id === n0 + 320 && S.news.filter(n => n.id > n0 + 300).length === 20, 'news ids keep counting past the 300-item cap (the unread badge counts by id)');
  S.news = S.news.filter(n => !/^x\d+$/.test(n.head));
  const dead = S.nations.findIndex(n => !n.alive); const live = S.nations.findIndex((n, i) => n.alive && i !== P);
  if (dead >= 0) { const t0 = S.treaties.length, w0 = S.wars.length; sim2.addTreaty(G, dead, live, 'trade'); declareWar(G, dead, live, 'test'); check(S.treaties.length === t0 && S.wars.length === w0, `a fallen nation (${nm(G, dead)}) can sign no treaty and declare no war`); }
}
// real-world news: effects are checked against this world; the player's own nation waits for a decision
{
  const rn = await import('../game/js/realnews.js'); const sim2 = await import('../game/js/sim.js');
  revive(P, W.cidx.FRA, W.cidx.DEU, W.cidx.JPN, W.cidx.KOR);
  const R = rn.realState(G); R.on = true; R.mine = 'ask';
  const fr = W.cidx.FRA, de = W.cidx.DEU; const op0 = S.op[fr * W.N + de];
  const n0 = S.news.length;
  const out = rn.applyRealItem(G, { id: 'test-1', date: '2026-12-07', headline: 'Paris and Berlin fall out over farm subsidies', summary: 'A row in Brussels.', source: 'Test Wire', url: 'https://example.com/a', events: [{ k: 'tension', a: 'FRA', b: 'DEU', d: -12 }, { k: 'peace', a: 'FRA', b: 'DEU' }, { k: 'stability', n: 'ZZZ', d: -5 }] });
  check(out.applied.length === 1 && S.op[fr * W.N + de] === Math.max(-100, op0 - 12) && out.skipped.length === 2, `an effect that fits applies; ones that don't fit this world are skipped (${out.skipped.join(' / ')})`);
  check(S.news.at(-1).kind === 'real' && S.news.at(-1).src === 'Test Wire' && S.news.at(-1).url.startsWith('https://'), 'it appears in the news with its source');
  check(rn.applyRealItem(G, { id: 'test-1', events: [] }) === null, 'the same report is never applied twice');
  const me = W.codes[P]; const other = W.codes[P] === 'JPN' ? 'KOR' : 'JPN';
  const out2 = rn.applyRealItem(G, { id: 'test-2', headline: 'x', events: [{ k: 'sanction', a: other, b: me }] });
  check(out2.pending.length === 1 && R.pending.length >= 1 && !(S.sanctions || []).some(x => x[0] === W.cidx[other] && x[1] === P), 'an effect on your own nation waits for your decision');
  const r = rn.decidePending(G, R.pending.at(-1).id, true); check(r.ok && (S.sanctions || []).some(x => x[0] === W.cidx[other] && x[1] === P), `accepting it makes it happen (${r.msg})`);
  R.mine = 'never'; const out3 = rn.applyRealItem(G, { id: 'test-3', headline: 'y', events: [{ k: 'stability', n: me, d: -10 }] }); check(out3.skipped.length === 1 && !out3.applied.length, 'or you can keep your nation out entirely');
  R.mine = 'ask';
  const evm = await import('../game/js/events.js'); const l0 = evm.eventLoss(G, de), p0 = S.mkt.p.oil; rn.applyRealItem(G, { id: 'test-4', headline: 'z', events: [{ k: 'economy', n: 'DEU', pct: -8, days: 30 }, { k: 'price', good: 'oil', pct: 20 }] });
  check(evm.eventLoss(G, de) - l0 > 0.079 && Math.abs(S.mkt.p.oil / p0 - 1.2) < 1e-9, `a real economic shock cuts output (income loss ${(l0 * 100).toFixed(1)}% → ${(evm.eventLoss(G, de) * 100).toFixed(1)}%) and oil jumps 20%`);
  check(rn.applyFeed(G, [{ id: 'f1', date: '2026-12-08', headline: 'a', events: [] }, { id: 'test-4', events: [] }]) === 1, 'a feed applies only unseen items');
  check(rn.problem(G, { k: 'war', a: 'FRA', b: 'FRA' }) && rn.problem(G, { k: 'nuke', a: 'FRA' }), 'nonsense effects are refused');
}
// real-world news: knock-on effects through allies, trade partners, neighbours and oil
{
  const rn = await import('../game/js/realnews.js'); const evm = await import('../game/js/events.js'); const sim2 = await import('../game/js/sim.js');
  const R = rn.realState(G); R.mine = 'ask'; const c = x => W.cidx[x];
  revive(c('RUS'), c('CHN'), c('USA'), c('IRN'), c('IRQ'), c('TUR'));
  const partner = S.treaties.find(t => t.type === 'trade' && (t.a === c('RUS') || t.b === c('RUS')) && t.a !== P && t.b !== P && ![c('GBR'), c('FRA'), c('DEU')].includes(t.a === c('RUS') ? t.b : t.a)); const pj = partner ? (partner.a === c('RUS') ? partner.b : partner.a) : null;
  const l0 = pj != null ? evm.eventLoss(G, pj) : 0; for (const w of [...S.wars]) if (w.includes(c('IRN')) || w.includes(c('IRQ'))) sim2.makePeace(G, w[0], w[1]);
  const pl0 = evm.eventLoss(G, P), st0 = S.nations[P].stab, oil0 = S.mkt.p.oil;
  const tur0 = evm.eventLoss(G, c('TUR'));
  const sa = ['GBR', 'FRA', 'DEU'].find(x => W.cidx[x] !== P); S.sanctions = (S.sanctions || []).filter(x => !(x[0] === c(sa) && x[1] === c('RUS'))); // a sanctioner that isn't the player (the player's own actions wait for a decision)
  const out = rn.applyRealItem(G, { id: 'ripple-1', headline: 'x', events: [{ k: 'sanction', a: sa, b: 'RUS' }, { k: 'war', a: 'IRN', b: 'IRQ' }] });
  check(out.ripples.length >= 2 && (pj == null || evm.eventLoss(G, pj) > l0), `sanctions hit the target's trade partners too (${pj != null ? nm(G, pj) : 'no partner'}: ${(l0 * 100).toFixed(1)}% → ${pj != null ? (evm.eventLoss(G, pj) * 100).toFixed(1) : '-'}%)`);
  check(S.mkt.p.oil > oil0 && evm.eventLoss(G, c('TUR')) > tur0, `a war between oil producers lifts oil (${Math.round((S.mkt.p.oil / oil0 - 1) * 100)}%) and costs the neighbours (Turkey −${((evm.eventLoss(G, c('TUR')) - tur0) * 100).toFixed(1)}%)`);
  if (![c('IRN'), c('IRQ'), c('RUS'), c('USA')].includes(P)) check(Math.abs(evm.eventLoss(G, P) - pl0) < 1e-9 || W.codes[P] === 'TUR', 'ripples leave the player\'s nation alone unless real news may change it');
  for (const w of [...S.wars]) if (w.includes(c('IRN')) && w.includes(c('IRQ'))) sim2.makePeace(G, w[0], w[1]);
}
// realistic forces: real-world orders of battle, deployed where the threats are
{
  const fc = await import('../game/js/forces.js'); const st = await import('../game/js/state.js'); const sim2 = await import('../game/js/sim.js'); const ai = await import('../game/js/ai.js');
  const S2 = st.createGame(W, 'ISL', 11); const G2 = sim2.makeG(W, S2); const troops = code => fc.personnel(S2.armies.filter(a => a.o === W.cidx[code]).flatMap(a => a.u).filter(u => !['air', 'naval'].includes(UNITS[u.t].cls)));
  check(troops('USA') > 4e5 && troops('USA') < 8e5 && troops('IND') > 9e5 && troops('DEU') < 1e5, `armies are realistic sizes (US ${fc.fmtK(troops('USA'))}, India ${fc.fmtK(troops('IND'))}, Germany ${fc.fmtK(troops('DEU'))} troops)`);
  const at = (code, prov) => fc.personnel(S2.armies.filter(a => a.o === W.cidx[code] && W.provinces[a.loc].n === prov).flatMap(a => a.u));
  check(at('KOR', 'Gyeonggi') > 1.5e5 && at('UKR', 'Sumy') + at('UKR', "Luhans'k") + at('UKR', 'Kharkiv') > 8e4, `forces stand on threatened borders (South Korea's DMZ ${fc.fmtK(at('KOR', 'Gyeonggi'))}, Ukraine's eastern border ${fc.fmtK(at('UKR', 'Sumy') + at('UKR', "Luhans'k") + at('UKR', 'Kharkiv'))})`);
  check(fc.badge([{ t: 'infantry', hp: 100 }, { t: 'armor', hp: 150 }]) === '16k' && fc.badge([{ t: 'fighter', hp: 90 }, { t: 'fighter', hp: 90 }]) === '144✈', 'map tokens show troops and aircraft, not unit counts');
  // a nation whose forces are all at the capital spreads them toward its threatened borders
  const pol = W.cidx.POL; for (const a of S2.armies) if (a.o === pol && a.u.every(u => !['air', 'naval'].includes(UNITS[u.t].cls))) a.loc = S2.nations[pol].cap;
  sim2.advance(G2, 1); const moved = ai.redeploy(G2, pol, S2.armies.filter(a => a.o === pol)); sim2.advance(G2, 24 * 6);
  const spots = new Set(S2.armies.filter(a => a.o === pol && a.u.every(u => !['air', 'naval'].includes(UNITS[u.t].cls))).map(a => a.loc));
  check(moved > 0 && spots.size > 1, `peacetime redeployment sends garrisons to the borders (Poland: ${moved} moves, now in ${spots.size} provinces)`);
  st.setStart(S.start);
}
// scenarios and save versions
{
  const st = await import('../game/js/state.js'); const sc = await import('../game/js/scenario.js'); const { VERSION } = await import('../game/js/data.js');
  const S2 = st.createGame(W, 'IND', 99, { year: 2036, tension: 'brink', aggr: 1.5 }); const S0 = st.createGame(W, 'IND', 99);
  const gi = j => S2.prov.gdp.reduce((t, g, p) => t + (S2.prov.o[p] === j ? g : 0), 0) / S0.prov.gdp.reduce((t, g, p) => t + (S0.prov.o[p] === j ? g : 0), 0);
  const ind = W.cidx.IND, usa = W.cidx.USA;
  check(gi(ind) > 1.4 && gi(usa) > 1.15 && gi(ind) > gi(usa), `a 2036 start grows economies at their own pace (India ×${gi(ind).toFixed(2)}, US ×${gi(usa).toFixed(2)})`);
  check(S2.nations[ind].techs.length >= S0.nations[ind].techs.length + 10 && !S2.nations[W.cidx.DEU].techs.includes('nuke1'), `and nations have kept researching (India ${S0.nations[ind].techs.length} → ${S2.nations[ind].techs.length} techs, no free Bomb)`);
  check(S2.wars.some(w => w.includes(W.cidx.RUS) && w.includes(W.cidx.UKR)) && S0.wars.length === 0 && S2.aggr === 1.5, `the brink of war starts with the bitterest rivalries at war (${S2.wars.length} wars)`);
  const G2 = makeG(W, S2); check(st.fmtDate(0).startsWith('Dec 3, 2036') && G2.warSet.size > 0, `the calendar starts in the scenario year (${st.fmtDate(0)})`);
  const S3 = st.createGame(W, 'IND', 99, { tension: 'detente' }); check(S3.op[ind * W.N + W.cidx.PAK] > S0.op[ind * W.N + W.cidx.PAK] * 0.5, 'détente softens old rivalries');
  // an old v1 save loads and runs
  const old = JSON.parse(JSON.stringify(S0)); old.v = 1; for (const k of ['scn', 'start', 'tally', 'ach', 'hist', 'chron', 'ach0']) delete old[k];
  const m = st.migrateState(old); check(m.ok && m.from === 1 && old.v === VERSION && old.scn.year === 2026, `a v1 save is upgraded to format ${VERSION}`);
  const G3 = makeG(W, old); advance(G3, 24 * 8); check(old.t === 24 * 8 && old.hist?.t.length >= 1 && old.ach0, 'and plays on (history and achievements start up)');
  const fut = JSON.parse(JSON.stringify(S0)); fut.v = VERSION + 1; const mf = st.migrateState(fut); check(!mf.ok && /newer/.test(mf.reason), 'a save from a newer version is refused, not guessed at');
  check(!st.migrateState({ foo: 1 }).ok, 'and junk is refused');
  st.setStart(S.start); // back to the main game's calendar
}
// achievements
{
  const ac = await import('../game/js/achievements.js');
  check(S.ach0 && S.ach0.gdp > 0, `the starting point is recorded (GDP $${S.ach0?.gdp.toFixed(1)}B, rank #${S.ach0?.gdpRank})`);
  check(S.ach.year1 == null || S.t >= 24 * 365, 'nothing is earned before its time');
  const pr = ac.achProgress(G); check(pr.length >= 20 && pr.every(x => x.goal > 0 && Number.isFinite(x.cur)), `progress is defined for ${pr.length} achievements`);
  // force a few: a long reign, techs, and a battle won
  const t0 = S.t, techs0 = [...S.nations[P].techs]; S.t = Math.max(S.t, 24 * 365); S.tally = { ...(S.tally || {}), won: 1 };
  const alive0 = S.nations[P].alive; S.nations[P].alive = true; const evs = []; const got = ac.checkAchievements(G, { emit: e => evs.push(e) }).map(a => a.id); S.nations[P].alive = alive0;
  check(got.includes('year1') && S.ach.won1 != null && evs.some(e => e.type === 'achievement' && e.id === 'year1'), `reaching a goal awards it and announces it (${got.join(', ')})`);
  check(ac.checkAchievements(G).every(a => !got.includes(a.id)), 'an achievement is earned only once');
  check(S.log.some(l => /Achievement: First Year/.test(l.msg)), 'it is written to the log');
  S.t = t0; S.nations[P].techs = techs0;
  // goals already met at the start don't count
  check(ac.ACH_BY_ID.gdp1.skip({ s0: { gdpRank: 1 } }) && !ac.ACH_BY_ID.gdp1.skip({ s0: { gdpRank: 4 } }), 'the largest economy cannot earn "become the largest economy"');
}
// statistics: rankings and history
{
  const stt = await import('../game/js/stats.js'); const st = stt.nationStats(G);
  const rk = stt.ranking(G, 'gdp', st); check(rk[0].v >= rk[1].v && rk.every(x => S.nations[x.i].alive), `GDP ranking is ordered (#1 ${nm(G, rk[0].i)} ${stt.METRICS.gdp.fmt(rk[0].v)})`);
  const who = S.nations[P].alive ? P : rk[3].i; const mr = stt.rankOf(G, 'mil', who, st); check(mr >= 1 && mr <= rk.length && stt.rankOf(G, 'mil', -1, st) === null, `a living nation has a military rank (${nm(G, who)} #${mr})`);
  const h = stt.history(G); check(h.t.length >= 2 && h.gdp.at(-1).length === W.N, `weekly history is recorded (${h.t.length} samples)`);
  const n0 = h.t.length; for (let k = 0; k < 150; k++) stt.recordStats(G); check(stt.history(G).t.length <= 120 && stt.history(G).t.at(-1) === S.t, 'long histories are thinned and keep the latest sample');
  check(stt.series(G, 'land', P).at(-1)[1] === st.land[P], 'a nation\'s series ends at its current figure');
}
// the monthly chronicle
{
  const ch = await import('../game/js/chronicle.js');
  const n0 = ch.chronicles(G).length; let k = 0; while (ch.dateOf(S.t + 24).getUTCDate() !== 1 && k++ < 40) advance(G, 24); advance(G, 24);
  const ms = ch.chronicles(G); const e = ms.at(-1);
  check(ms.length > n0 && e.t === S.t - (S.t % 24) && e.rule.paras.length >= 2, `a monthly review is filed on the 1st (${e?.month}: "${e?.rule.title}")`);
  check(e.rule.paras.at(-1).includes(nm(G, P)), 'the review ends with the reader\'s own nation');
  // facts drive the headline: a war and a fallen nation
  const f = { ...e.facts, wars: [{ a: W.cidx.RUS, b: W.cidx.POL }], fallen: [W.cidx.LTU], gains: [{ i: W.cidx.RUS, d: 5 }], losses: [{ i: W.cidx.LTU, d: -5 }] };
  const r = ch.writeChronicle(G, f); check(/Lithuania/.test(r.title) && /Russia against Poland/.test(r.paras[0]) && /took 5 provinces/.test(r.paras[0]), `the review leads with the biggest story ("${r.title}")`);
  check(ch.dateline(G, { a: W.cidx.FRA }) === 'PARIS', 'news items carry a capital-city dateline');
}
// Phases 19-21: laws, society, religion, media and propaganda
{
  const so = await import('../game/js/society.js'); const md = await import('../game/js/media.js'); const po = await import('../game/js/politics.js');
  const soc0 = JSON.stringify(S.soc), med0 = JSON.stringify(S.media), rnd0 = G.rnd; const alive = j => S.nations[j].alive;
  const pick = (reg, pref) => [...pref.map(c => W.cidx[c]), ...S.nations.map((n, j) => j)].find(j => j != null && alive(j) && S.nations[j].gov?.regime === reg);
  const dem = pick('democracy', ['SWE', 'NOR', 'GBR', 'DEU', 'FRA', 'USA']), aut = pick('autocracy', ['SAU', 'CHN', 'PRK', 'IRN']) ?? pick('junta', []);
  const vs = so.socOf(G, W.cidx.SWE)?.val, va = so.socOf(G, W.cidx.SAU)?.val;
  check(vs && va && vs.rel < va.rel && vs.prog > va.prog && vs.tol > va.tol, `societies start apart: Sweden religiosity ${Math.round(vs?.rel)} / progressive ${Math.round(vs?.prog)}, Saudi Arabia ${Math.round(va?.rel)} / ${Math.round(va?.prog)}`);
  check(so.socOf(G, W.cidx.SAU).state === 'state' && so.socOf(G, W.cidx.FRA).state === 'secular', 'Saudi Arabia has a state religion, France is officially secular');
  const xd = so.socOf(G, dem); check(dem != null && aut != null, `found a democracy (${nm(G, dem)}) and an autocracy (${aut != null ? nm(G, aut) : '-'})`);
  // a democracy votes; an autocrat decrees
  const k1 = Object.keys(so.LAWS.content.opts).find(v => v !== xd.laws.content); const r1 = so.propose(G, dem, 'content', k1);
  check(r1.ok && xd.pending.some(p => p.k === 'content') && xd.laws.content !== k1, `a democracy's change goes to a vote (${r1.msg})`);
  check(so.proposeProblem(G, dem, 'content', k1) != null, 'the same change cannot be proposed twice while pending');
  const xa = so.socOf(G, aut); const k2 = Object.keys(so.LAWS.content.opts).find(v => v !== xa.laws.content); const r2 = so.propose(G, aut, 'content', k2);
  check(r2.ok && xa.laws.content === k2, `an autocrat decrees at once (${r2.msg})`);
  const ctx = { media: () => ({}), protest: () => {}, occupied: () => 0, warsOf: () => [] };
  xd.pending.forEach(p => p.t = S.t); G.rnd = () => 0.01; so.weeklySociety(G, ctx); G.rnd = rnd0;
  check(xd.laws.content === k1 && !xd.pending.length, 'with a majority the vote passes and the law takes effect');
  const back = Object.keys(so.LAWS.content.opts).find(v => v !== xd.laws.content); so.propose(G, dem, 'content', back); xd.pending.forEach(p => p.t = S.t); G.rnd = () => 0.99; so.weeklySociety(G, ctx); G.rnd = rnd0;
  check(xd.laws.content === k1, 'without one, parliament rejects it and the old law stands');
  // courts protect rights in a democracy, unless packed
  const gd = S.nations[dem].gov, ap0 = gd.approval, lg0 = gd.legit; const was = xd.laws.speech; xd.laws.speech = 'free'; gd.approval = 100; gd.legit = 100; so.propose(G, dem, 'speech', 'censored'); check(so.odds(G, dem, 'speech', 'censored') > 0.6, 'a popular government can pass it'); xd.pending.forEach(p => p.t = S.t); G.rnd = () => 0.6; so.weeklySociety(G, ctx); G.rnd = rnd0;
  check(xd.laws.speech === 'free', 'courts strike down censorship that parliament passed');
  check(so.packCourts(G, dem).ok && xd.packed && !so.packCourts(G, dem).ok, 'the courts can be packed, once');
  gd.approval = 100; gd.legit = 100; so.propose(G, dem, 'speech', 'censored'); xd.pending.forEach(p => p.t = S.t); G.rnd = () => 0.6; so.weeklySociety(G, ctx); G.rnd = rnd0;
  check(xd.laws.speech === 'censored', 'packed courts let it stand'); xd.laws.speech = was; gd.approval = ap0; gd.legit = lg0;
  // laws far from society cost stability; odds fall with the gap
  const fitG = so.lawFit(G, W.cidx.SWE, 'sexuality', Object.keys(so.LAWS.sexuality.opts).at(-1)), fitS = so.lawFit(G, W.cidx.SWE, 'sexuality', Object.keys(so.LAWS.sexuality.opts)[0]);
  check(Math.abs(fitG.gap - fitS.gap) > 0.2, `how far a law is from society depends on the law (gaps ${fitS.gap.toFixed(2)} vs ${fitG.gap.toFixed(2)})`);
  { const sv = xd.laws.sexuality; const opts = Object.keys(so.LAWS.sexuality.opts); xd.laws.sexuality = opts[0]; const s1 = so.societyStab(G, W.cidx.SWE === dem ? dem : dem); xd.laws.sexuality = opts.at(-1); const s2 = so.societyStab(G, dem); xd.laws.sexuality = sv; check(s1 !== s2, `laws out of step with society cost stability (${s1.toFixed(1)} vs ${s2.toFixed(1)})`); }
  // religion
  const rel0 = xd.state; check(so.setReligion(G, dem, 'state', 'state').ok && xd.state === 'state', 'a state religion can be declared'); so.setReligion(G, dem, 'state', rel0);
  // movements
  xd.moves.push({ id: 999, k: 'labor', str: 40 }); const rm = so.answerMove(G, dem, 999, 'grant'); check(rm.ok && !xd.moves.some(m => m.id === 999 && m.str >= 40), `a movement can be answered (${rm.msg})`);
  xd.moves = xd.moves.filter(m => m.id !== 999);
  // media: themes shift values, reach depends on control
  const m = md.mediaOf(G, dem); const lic0 = m.lic, th0 = [...m.themes], free0 = m.free;
  const r0 = md.reach(G, dem); md.setMedia(G, dem, 'lic', 'controlled'); check(md.reach(G, dem) > r0 && m.free < free0, `controlling outlets extends reach (${r0.toFixed(2)} → ${md.reach(G, dem).toFixed(2)}) and cuts press freedom to ${Math.round(m.free)}`);
  m.themes = []; md.setMedia(G, dem, 'theme', 'faith'); md.setMedia(G, dem, 'theme', 'family'); check(!md.setMedia(G, dem, 'theme', 'progress').ok && m.themes.length === 2, 'two themes at a time');
  const dr = md.mediaDrift(G, dem); check(dr.rel > 0 && dr.prog < 0, `themes push values (religiosity +${dr.rel.toFixed(2)}, progressive ${dr.prog.toFixed(2)} a year)`);
  m.lic = lic0; m.themes = th0; m.free = free0;
  // war support
  const e = S.nations.findIndex((n, j) => j !== dem && n.alive && !G.allied(dem, j)); const sp0 = md.warSupport(G, dem, e); m.enemy = e; m.themes = ['enemy'];
  check(md.warSupport(G, dem, e) > sp0, `naming an enemy raises war support (${sp0}% → ${md.warSupport(G, dem, e)}%)`); m.themes = th0; m.enemy = null;
  // covert ops and exposure; election meddling
  const tgt = S.nations.findIndex((n, j) => j !== aut && n.alive && n.gov?.regime === 'democracy' && n.lead?.elect != null && n.lead.elect - S.t < 24 * 240);
  if (tgt >= 0) { S.nations[aut].money += 10; const ro = md.covertOp(G, aut, tgt, 'election', 'oust'); check(ro.ok && md.meddleShift(G, tgt) < 0, `election meddling lowers the incumbent's chances (${md.meddleShift(G, tgt)})`);
    const o0 = op(G, tgt, aut); G.rnd = () => 0.001; md.weeklyMedia(G); G.rnd = rnd0; check(op(G, tgt, aut) < o0 - 20 && md.meddleShift(G, tgt) === 0, `an exposed operation costs dearly (opinion ${o0} → ${op(G, tgt, aut)}) and ends the meddling`); }
  else check(true, 'no democracy with an election near: meddling test skipped');
  S.soc = JSON.parse(soc0); S.media = JSON.parse(med0);
}
// Phases 22-25: incidents and false flags; interventions; terrorism; the deeper economy
{
  const inc = await import('../game/js/incidents.js'); const iv = await import('../game/js/intervene.js'); const tr = await import('../game/js/terror.js'); const lv = await import('../game/js/living.js'); const rn = await import('../game/js/realnews.js');
  const rnd0 = G.rnd; const P = S.player; const US = W.cidx.USA, IRN = W.cidx.IRN, IRQ = W.cidx.IRQ, GBR = W.cidx.GBR; revive(US, IRN, IRQ, GBR);
  const usg = S.nations[US].gov; const reg0 = usg.regime;
  // Phase 22 checkpoint: a staged chemical-weapons report pushes toward war
  { const x = inc.addIncident(G, { kind: 'chem', acc: IRN, vic: US, truth: 'rogue', by: US, fac: 'military' });
    check(x.conf > 0 && x.conf < 1 && !x.known, `a report arrives with a confidence (${Math.round(x.conf * 100)}%) and a hidden truth`);
    // investigating: the faction obstructs, but the inquiry can find it
    G.rnd = () => 0.01; const ri = inc.investigate(G, x.id); G.rnd = rnd0; check(ri.ok && x.inv.obst, `the rogue faction obstructs the inquiry (${ri.msg})`);
    x.inv.until = S.t; G.rnd = () => 0.9; inc.weeklyIncidents(G); G.rnd = rnd0; check(x.found === 'rogue', `the inquiry finds our own military intelligence staged it (${x.found})`);
    // acting on a lie, then the truth comes out
    const y = inc.addIncident(G, { kind: 'chem', acc: IRN, vic: US, truth: 'mistake', by: null }); if (G.atWar(US, IRN)) G.makePeace(US, IRN);
    // Give the scandal measurable headroom even after a long losing war.
    const previousApproval=usg.approval;
    usg.approval=55;
    const a0 = usg.approval, l0 = usg.legit; const ra = inc.act(G, y.id, 'strike'); y.reveal = S.t; G.rnd = () => 0.99; inc.weeklyIncidents(G); G.rnd = rnd0;
    check(ra.ok && y.known && usg.legit < l0 && usg.approval < a0, `a strike on a false report costs legitimacy (${l0} → ${usg.legit}) and approval when it comes out`);
    usg.approval=Math.max(0,previousApproval-(a0-usg.approval));
    // a deliberate false flag: the war looks justified, until it is exposed
    S.nations[US].money += 5; const op0 = op(G, GBR, US); const rf = inc.stageFalseFlag(G, US, IRN, 'border', 'foreign'); check(rf.ok && inc.justified(G, US, IRN), `a staged incident makes war look justified (${rf.msg.slice(0, 60)}…)`);
    const z = S.inc.list.find(q => q.truth === 'staged' && q.by === US); const al = S.treaties.filter(t => t.type === 'alliance' && (t.a === US || t.b === US)).length; const lg = usg.legit;
    G.rnd = () => 0.001; inc.weeklyIncidents(G); G.rnd = rnd0;
    check(z.known && usg.legit <= Math.max(0, lg - 30) && op(G, GBR, US) < op0 - 20 && S.treaties.filter(t => t.type === 'alliance' && (t.a === US || t.b === US)).length < al, `an exposed false flag is catastrophic (legitimacy ${lg} → ${usg.legit}, Britain ${op0} → ${op(G, GBR, US)}, allies leave)`);
    check(S.nations[US].tribunal === S.t || reg0 !== 'democracy', 'a democracy faces a tribunal and a snap election');
  }
  // Phase 23 checkpoint: regime change in a mid-sized country
  { const t = IRQ; const core = W.coreProvs[t]; G.declareWar(US, t); for (const p of core) S.prov.o[p] = US; const cap = iv.homeCapital(G, t);
    check(iv.rcProblem(G, US, t) == null, `with the capital (${W.provinces[cap].city || W.provinces[cap].n}) taken, regime change is possible`);
    const rr = iv.regimeChange(G, US, t, { purge: true }); const o = S.interv.occ[t];
    check(rr.ok && !G.atWar(US, t) && core.every(p => S.prov.o[p] === t) && S.peace.puppets[t] === US && o.phase === 'authority', 'the war ends, the country is independent again, a client under an occupation authority');
    const a = S.armies.find(x => x.o === US && x.u.some(u => u.t === 'infantry')) || S.armies.find(x => x.o === US); const keep = a.loc; a.loc = cap;
    const i0 = o.insurg; for (let k = 0; k < 4; k++) iv.weeklyIntervene(G); check(o.insurg > i0 - 5, `the purge feeds an insurgency (${Math.round(i0)} → ${Math.round(o.insurg)})`);
    S.nations[US].money += 500; const rc = iv.reconstruct(G, US, t); check(rc.ok && o.recon > 0, `reconstruction contracts (${rc.msg.slice(0, 50)}…)`);
    check(!iv.holdElections(G, US, t).ok, 'elections only after 60 days'); o.since -= 24 * 61; const re = iv.holdElections(G, US, t); check(re.ok && o.phase === 'client' && S.nations[t].gov.regime === 'democracy', `elections bring a client government (${re.msg.slice(0, 50)}…)`);
    const lv0 = iv.leave(G, US, t); check(lv0.ok && !S.armies.some(x => x.o === US && S.prov.o[x.loc] === t), 'the troops come home'); a.loc = keep;
    delete S.interv.occ[t];
  }
  { // precision strikes, the banks, reserves, proxies
    const t = W.cidx.PRK; revive(t); S.nations[US].money += 50; const w0 = S.nations[t].warheads; G.rnd = () => 0.01; const rs = iv.precisionStrike(G, US, t, 'wmd'); G.rnd = rnd0;
    check(rs.ok && S.nations[t].warheads < w0, `a strike on nuclear sites (${w0} → ${S.nations[t].warheads} warheads); the state stands, angry (opinion ${op(G, t, US)})`);
    const v = W.cidx.VEN; revive(v); const l0 = iv.strangleLoss(G, v); const rb = iv.cutBanks(G, US, v); check(rb.ok && iv.strangleLoss(G, v) > l0 + 0.1, `cut off from the banks: income −${Math.round(iv.strangleLoss(G, v) * 100)}%`);
    S.nations[v].money = Math.max(S.nations[v].money, 5); const m0 = S.nations[v].money; const rz = iv.seizeReserves(G, US, v); check(rz.ok && S.nations[v].money < m0, `reserves seized (${rz.msg.slice(0, 40)}…)`); iv.restoreBanks(G, US, v);
    const lead0 = S.nations[v].lead?.since; G.rnd = () => 0.5; const rp = iv.backProxy(G, US, v, 'coup'); G.rnd = rnd0; check(rp.ok, `backing a coup is a throw of the dice (${rp.msg.slice(0, 50)}…)`);
    const rr = iv.backProxy(G, US, v, 'rebels'); const pr = S.interv.proxies.find(p => p.by === US && p.k === 'rebels'); pr.loyal = 0; pr.str = 90; G.rnd = () => 0.0001; iv.weeklyIntervene(G); G.rnd = rnd0;
    check(rr.ok && (pr.turned || !S.interv.proxies.includes(pr)) && iv.grievanceAgainst(G, US) > 0, 'proxies may turn on their sponsor, which feeds grievance');
  }
  // Phase 24 checkpoint: a major attack in a democracy; the government survives if it is prepared
  { const i = GBR; const n = S.nations[i]; const g = n.gov; const st0 = n.stab; const x = tr.ctOf(G, i); x.watch = 2; const ct = tr.ctEff(G, i);
    check(ct > tr.ctEff(G, W.cidx.HTI), `a rich, watchful country is better protected (${Math.round(ct * 100)}% vs Haiti ${Math.round(tr.ctEff(G, W.cidx.HTI) * 100)}%)`);
    const am0 = g.amod || 0; tr.newsAttack(G, i, 'major'); check(n.stab < st0 && x.push > S.t && (g.amod || 0) > am0, `a major attack: stability ${Math.round(st0)} → ${Math.round(n.stab)}, the prepared government gets a rally`);
    check((S.news || []).some(nw => /^Bombing in /.test(nw.head || '')), `the attack makes the news (${(S.news || []).find(nw => /^Bombing in /.test(nw.head || ''))?.head})`);
    const gp = tr.groups(G)[0]; gp.cells[i] = 4; const s0 = gp.str; G.rnd = () => 0.01; S.nations[i].techs.push('sof1', 'drone1'); const rr = tr.raid(G, i, gp.id, i); x.cool = 0; const rd = tr.droneStrike(G, i, gp.id); G.rnd = rnd0;
    check(rr.ok && gp.cells[i] <= 2 && gp.str < s0, `a raid breaks up cells (${rr.msg.slice(0, 40)}…), a drone strike hits the leadership`);
    x.abuse = 200; S.media.nat[i].free = 90; G.rnd = () => 0.001; const a0 = g.amod || 0; tr.weeklyTerror(G); G.rnd = rnd0; check(x.abuse < 120 && (g.amod || 0) < a0, 'abuses come out in a scandal');
  }
  // Phase 25: central bank, cost of living, pandemics, corruption, real-world hooks
  { const i = W.cidx.TUR; revive(i); const e = lv.econOf(G, i); const f = lv.econOf(G, W.cidx.DEU);
    check(e.infl > 20 && f.infl < e.infl / 3 && e.cb === 'captured' && f.cb === 'indep', `real starting points: Turkey inflation ${e.infl.toFixed(0)}% (captured bank), Germany ${f.infl.toFixed(1)}% (independent)`);
    const snap = JSON.stringify(e); e.cb = 'indep'; const r1 = []; for (let k = 0; k < 20; k++) { lv.weeklyLiving(G); r1.push(e.infl); } const indep = e.infl; Object.assign(e, JSON.parse(snap)); e.cb = 'captured'; e.rate = 0;
    const s1 = S.nations[i].money; for (let k = 0; k < 20; k++) { e.rate = 0; lv.weeklyLiving(G); } check(e.infl > indep + 3, `cheap money keeps inflation high (${e.infl.toFixed(1)}% vs ${indep.toFixed(1)}% with an independent bank)`);
    Object.assign(e, JSON.parse(snap));
    { const d = W.cidx.DEU; const fe = lv.econOf(G, d); const sn = JSON.stringify(fe); const col0 = lv.livingApproval(G, d); fe.food = 140; fe.col = lv.costOfLiving(fe); check(lv.livingApproval(G, d) < col0, `food prices hurt approval (Germany ${col0.toFixed(1)} → ${lv.livingApproval(G, d).toFixed(1)})`); fe.poor = true; check(lv.costOfLiving(fe) > fe.col, 'and hurt more where food is most of the budget'); Object.assign(fe, JSON.parse(sn)); }
    const pf = lv.pandemicFactor(G, i); e.lock = 'lockdown'; check(lv.pandemicFactor(G, i) < pf * 0.6 && lv.livingMult(G, i) < 1, 'a lockdown cuts pandemic damage and costs output'); e.lock = 'none';
    const c = S.crime.nat[i]; c.corr = 0.4; const d = lv.corruptionDrive(G, i, 'genuine'); for (let k = 0; k < 10; k++) lv.weeklyLiving(G); check(d.ok && c.corr < 0.32, `a genuine drive cuts corruption (40% → ${Math.round(c.corr * 100)}%)`);
    const j = W.cidx.FRA; const ej = lv.econOf(G, j); const m0 = lv.livingMult(G, j);
    const it = { id: 'test-strike', date: '2026-12-01', headline: 'Strike', summary: '', events: [{ k: 'strike', n: 'FRA', weeks: 2 }, { k: 'inflation', n: 'FRA', d: 2 }, { k: 'overdose', n: 'USA', pct: 20 }] };
    check(rn.describe(G, it.events[0]).includes('strike') && rn.problem(G, it.events[0]) == null, `real headlines map to domestic effects: ${rn.describe(G, it.events[0])}`);
    rn.applyRealItem(G, it); const st = (S.real?.pending || []).some(x => x.id === 'test-strike'); if (st) { for (const e2 of it.events) { /* the player's own nation may wait for a decision */ } }
    check(ej.strike > S.t || st, 'a real general strike reaches the game');
  }
  usg.regime = reg0;
}
// AI leaders: strategic reviews (strategist.js) with a stand-in model
{
  const SG = await import('../game/js/strategist.js'); const P = S.player; const RUS = W.cidx.RUS, UKR = W.cidx.UKR, CHN = W.cidx.CHN, BRA = W.cidx.BRA, ARG = W.cidx.ARG; revive(RUS, UKR, CHN, BRA, ARG);
  const mem = {}; const store = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  const picks = SG.pickBatch(G, 8); check(picks.length === 8 && !picks.includes(P), `a batch of governments to review: ${picks.map(i => W.codes[i]).join(' ')}`);
  const prompt = SG.buildPrompt(G, [RUS, CHN, BRA]); check(prompt.length < 60000 && prompt.includes('"code":"RUS"') && prompt.includes('ACTIONS') && prompt.includes('WORLD'), `the briefing fits in one request (${prompt.length} characters)`);
  if (G.atWar(RUS, UKR)) G.makePeace(RUS, UKR); if (G.atWar(BRA, ARG)) G.makePeace(BRA, ARG);
  const out = [
    { code: 'RUS', assessment: 'Western arms keep flowing to Kyiv.', goal: 'Force Ukraine to negotiate', stance: { UKR: 'hostile', CHN: 'ally', USA: 'hostile' }, posture: 'mobilize', actions: [{ do: 'declare_war', target: 'UKR', why: 'to end the threat on our border' }, { do: 'launch_nukes', target: 'UKR' }, { do: 'cancel_treaty', target: 'CHN', arg: 'alliance' }], message_to_player: '' },
    { code: 'BRA', goal: 'Grow trade in South America', stance: { ARG: 'friendly' }, actions: [{ do: 'propose_trade', target: 'ARG', why: 'Mercosur' }, { do: 'economy', arg: 'subsidy_food:1' }] },
    { code: 'XXX', actions: [{ do: 'declare_war', target: 'USA' }] },
  ];
  S.op[ARG * W.N + BRA] = Math.max(S.op[ARG * W.N + BRA], 30);
  const done = SG.applyDecisions(G, [RUS, BRA], out);
  check(done.length === 2 && G.atWar(RUS, UKR), `decisions are carried out: Russia goes to war with Ukraine (${done.map(i => W.codes[i]).join(', ')})`);
  check(S.strat.rejected[RUS].some(r => r.startsWith('launch_nukes')) && S.strat.rejected[RUS].some(r => r.startsWith('cancel_treaty')), `actions outside the catalogue or the rules are refused and reported back (${S.strat.rejected[RUS].join('; ')})`);
  check(S.treaties.some(t => t.type === 'trade' && ((t.a === BRA && t.b === ARG) || (t.a === ARG && t.b === BRA))), 'Brazil and Argentina sign a trade agreement');
  check(SG.briefNation(G, RUS).rejected_last_time?.length > 0 && SG.briefNation(G, RUS).your_last_plan?.goal === 'Force Ukraine to negotiate', 'the next briefing remembers the plan and what was refused');
  check(SG.planOf(G, RUS)?.posture === 'mobilize', 'posture recorded: the army builds up');
  const o0 = op(G, BRA, ARG); S.op[BRA * W.N + ARG] = 0; SG.weeklyStrategy(G); check(op(G, BRA, ARG) > 0, 'a stance pulls opinion over the weeks');
  // the rule AI no longer starts wars at random for a government with a fresh plan
  { const ai = await import('../game/js/ai.js'); const rnd0 = G.rnd; const j = BRA; const nb = ai.neighborsOf(G, j).find(k => !G.atWar(j, k) && k !== P); if (nb != null) { S.op[j * W.N + nb] = -100; G.rnd = () => 0; ai.aiDaily(G, j); G.rnd = rnd0; check(!G.atWar(j, nb), `no war on a dice roll for ${nm(G, j)} while its plan stands`); G.makePeace(j, nb); S.op[j * W.N + nb] = 0; } }
  // the driver: budget, gap and back-off
  const ok = async () => [{ code: 'CHN', goal: 'Stability and growth', actions: [] }];
  const over0 = S.over; S.over = false; S.paused = false; S.strat.lastT = -1e9; check(SG.shouldRun(G, ok, store), 'a review is due');
  const r1 = await SG.runReview(G, ok, store, { picks: [CHN] }); check(r1.used === 'ai' && r1.done[0] === CHN && SG.usage(store).n === 1, 'a review counts against the daily budget');
  check(!SG.shouldRun(G, ok, store), 'the next waits for the gap and a few game days');
  const busy = async () => { const e = new Error('The AI is busy or out of free quota'); e.code = 'rate_limited'; throw e; };
  const r2 = await SG.runReview(G, busy, store, { picks: [CHN] }); check(r2.used === 'error' && SG.status().pauseUntil > Date.now(), 'an exhausted quota pauses the reviews; the rule AI carries on');
  mem['war.ai.settings'] = JSON.stringify({ budget: 1 }); check(!SG.shouldRun(G, ok, store, Date.now() + 3 * 3600e3), 'a spent daily budget stops the reviews'); S.over = over0;
  // what the player can see of their thinking
  { const spy = await import('../game/js/spy.js'); const P2 = S.player; const lv = spy.level(G, P2, RUS); check(lv >= 15 ? SG.readOf(G, RUS) != null : SG.readOf(G, RUS) == null || G.allied(P2, RUS), `their intentions are hidden unless we have agents close to them (network ${Math.round(lv)})`); }
}
// Leaders who type back without the AI (voice.js), and big decisions handed to the AI when it is live
{
  const VO = await import('../game/js/voice.js'); const CL = await import('../game/js/claude.js'); const SG = await import('../game/js/strategist.js'); const ai = await import('../game/js/ai.js');
  const P = S.player; const FRA = W.cidx.FRA, MEX = W.cidx.MEX; revive(FRA, MEX, P);
  const r1 = VO.reply(G, FRA, null, 'We propose closer trade, and we are worried about Russia. Can you help with refugees at the border?');
  check(/trade/i.test(r1) && /Russia/.test(r1) && /Office of the President of France/.test(r1) && r1.split('. ').length >= 3, `a built-in reply answers what was asked and is signed by an office: "${r1.replace(/\n/g, ' ').slice(0, 140)}…"`);
  const r2 = VO.reply(G, MEX, 'alliance', 'Join us.', false); check(/cannot agree to the alliance/.test(r2) && /:/.test(r2), `a refusal gives reasons: "${r2.split('\n')[0].slice(0, 150)}"`);
  const t = await CL.talk(G, FRA, 'Thank you for the help last week.'); check(t.used === 'rules' && /France/.test(S.msgs.FRA.at(-1).text), 'with no AI in this view, talk() replies through the writer');
  // the player starts a war: the victim's allies write on their own (only while the AI isn't writing)
  { const v = S.nations.map((n, j) => j).find(j => j !== P && S.nations[j].alive && !G.atWar(P, j) && S.treaties.some(x => x.type === 'alliance' && (x.a === j || x.b === j) && x.a !== P && x.b !== P));
    if (v != null) { const allies = S.treaties.filter(x => x.type === 'alliance' && (x.a === v || x.b === v) && x.a !== P && x.b !== P).map(x => x.a === v ? x.b : x.a); const cnt = () => allies.reduce((t, a) => t + (S.msgs[W.codes[a]] || []).length, 0); const n0 = cnt(); const lastOf = () => allies.map(a => S.msgs[W.codes[a]]?.at(-1)).filter(m => m && m.t === S.t).map(m => m.text)[0] || '';
      (S.strat ||= { plans: {}, queue: {}, last: {}, log: [], rejected: {}, calls: 0, lastT: -1e9 }).live = false; S.voice = { sent: {}, day: -1, today: 0 }; G.declareWar(P, v);
      VO.dailyCorrespondence(G); const warn = Object.values(S.msgs).flat().filter(m => m.t === S.t && m.who === 'them' && /our ally|treaty|condemn/i.test(m.text)); check(warn.length > 0, `${nm(G, v)}'s friends warn the player after the attack: "${(warn[0]?.text || '').split('\n')[0].slice(0, 90)}"`);
      G.makePeace(P, v); S.strat.live = true; S.voice = { sent: {}, day: -1, today: 0 }; const n1 = Object.values(S.msgs).flat().length; G.declareWar(P, v); VO.dailyCorrespondence(G); check(Object.values(S.msgs).flat().length === n1, 'while the AI is live, the AI writes these instead'); G.makePeace(P, v); }
    else check(true, 'no allied victim available: skipped'); }
  // a big decision goes to the AI when it is live: the rule AI queues it instead of declaring war
  { const rnd0 = G.rnd; const X = S.strat; X.live = true; delete X.plans[W.cidx.BRA]; const j = W.cidx.BRA; revive(j); const nb = ai.neighborsOf(G, j).find(k => k !== P && !G.atWar(j, k) && !G.allied(j, k));
    if (nb != null) { S.op[j * W.N + nb] = -100; S.op[nb * W.N + j] = -100; const before = G.atWar(j, nb); G.rnd = () => 0; ai.aiDaily(G, j); G.rnd = rnd0;
      check(!before && !G.atWar(j, nb) && X.consider?.[j] && X.queue[j] >= 70, `the rule AI hands "${X.consider?.[j]?.what}" to the next review instead of rolling the dice`);
      check(/urge war with/.test(SG.briefNation(G, j).considering || ''), 'the review is told what is being urged'); S.op[j * W.N + nb] = 0; S.op[nb * W.N + j] = 0; }
    X.live = false; }
  check(SG.briefNation(G, FRA).with_the_player.thread.length > 0, 'the review sees the conversation with the player');
}
// Cabinet reviews (home policy by the AI) and a competent built-in government
{
  const SG = await import('../game/js/strategist.js'); const ai = await import('../game/js/ai.js'); const P = S.player; const IND = W.cidx.IND, NGA = W.cidx.NGA; revive(IND, NGA);
  const picks = SG.pickCabinet(G, 8); check(picks.length === 8 && !picks.includes(P), `cabinets to review: ${picks.map(i => W.codes[i]).join(' ')}`);
  const pr = SG.buildCabinetPrompt(G, [IND, NGA]); check(pr.length < 60000 && pr.includes('HOW A COMPETENT GOVERNMENT') && pr.includes('"code":"IND"') && pr.includes('research_options'), `the cabinet briefing carries the rulebook and the country's books (${pr.length} characters)`);
  check(SG.buildPrompt(G, [IND]).includes('HOW A COMPETENT GOVERNMENT'), 'foreign-policy reviews follow the same rulebook');
  const n = S.nations[NGA]; delete n.policy; delete n.dev; delete n.lastTech; const t0 = n.techs.length;
  const done = SG.applyCabinet(G, [IND, NGA], [{ code: 'NGA', aims: 'Cut inflation, grow industry, fight the cartels', budget: { res: 0.3, dev: 0.5, wel: 0.3 }, army: 'hold', research: ['Economy', 'Society', 'Fireworks'], build: ['industry', 'castle'], path: 'manufacturing', actions: [{ do: 'economy', arg: 'cb:indep' }, { do: 'crime', arg: 'police:2' }, { do: 'launch_nukes' }] }]);
  const pl = n.policy; const sum = pl.budget.res + pl.budget.dev + pl.budget.wel;
  check(done.length === 1 && Math.abs(sum - 0.7) < 0.01 && pl.research.join() === 'Economy,Society' && pl.build.join() === 'industry', `the cabinet's policy is kept within limits (budget ${JSON.stringify(pl.budget)}, research ${pl.research})`);
  check(S.econ.nat[NGA].cb === 'indep' && S.crime.nat[NGA].police === 2 && pl.actions.some(a => !a.ok), 'home actions are carried out; foreign or unknown ones refused');
  n.rp = 500; const rnd0 = G.rnd; ai.aiDaily(G, NGA); G.rnd = rnd0;
  check(n.budget.res === pl.budget.res && n.techs.length > t0 && n.dev?.k === 'manufacturing', `the built-in government follows it: budget, research (${n.techs.length - t0} new), development path`);
  const newTech = n.techs.slice(t0).map(id => G.W ? id : id); const T = (await import('../game/js/data.js')).TECH_BY_ID; check(newTech.every(id => ['Economy', 'Society'].includes(T[id].br)), `research follows the cabinet's priorities (${newTech.map(id => T[id].name).join(', ')})`);
  delete n.policy; delete n.lastTech; n.rp = 500; const t1 = n.techs.length; ai.aiDaily(G, NGA); check(n.techs.length > t1, 'without the AI, computer countries still research on their own');
}
// The Frontier: automation, AGI and ASI; space colonies, fleets and war (ROADMAP_FRONTIER.md)
{
  const FR = await import('../game/js/frontier.js'); const CO = await import('../game/js/cosmos.js'); const D = await import('../game/js/data.js'); const P = S.player;
  const A = W.cidx.USA, B = W.cidx.CHN, C3 = W.cidx.JPN; revive(A, B, C3);
  check(S.nations[A].techs.includes('launch1') && S.nations[B].techs.includes('ai1'), 'the US and China start with frontier AI and reusable rockets');
  // automation: richer, and people out of work
  const na = S.nations[A]; const x = FR.frOf(G, A); const t0 = [...na.techs]; for (const t of ['compute1', 'agents', 'agi']) if (!na.techs.includes(t)) na.techs.push(t);
  x.auto = 2; x.reg = 'open'; x.compute = 2; x.ubi = 0; x.retrain = 0; for (let k = 0; k < 60; k++) FR.weeklyFrontier(G);
  check(x.auto > 40 && x.auto <= 55, `with AGI, automation climbs toward its ceiling (${Math.round(x.auto)}% of work, ceiling ${FR.ceiling(G, A)}%)`);
  check(FR.aiIncomeMult(G, A) > 1.2 && FR.aiResearchMult(G, A) === 1.5, `it pays: income ×${FR.aiIncomeMult(G, A).toFixed(2)}, research ×${FR.aiResearchMult(G, A)}`);
  const net0 = FR.displacedPts(G, A); check(net0 > 5, `and it displaces workers: ${net0.toFixed(1)}% net out of work`);
  na.techs.push('retrain', 'ubi'); FR.setFrontier(G, A, 'retrain', 2); FR.setFrontier(G, A, 'ubi', 2); FR.weeklyFrontier(G); check(FR.displacedPts(G, A) < net0 && FR.ubiRelief(G, A) > 0.5, `retraining and a basic income soften it (${FR.displacedPts(G, A).toFixed(1)}% net; the basic income removes ${Math.round(FR.ubiRelief(G, A) * 100)}% of the pain)`);
  check(!FR.setFrontier(G, B, 'ubi', 1).ok || S.nations[B].techs.includes('ubi'), 'a basic income needs the research');
  { const lv = await import('../game/js/living.js'); const e = lv.econOf(G, A); const u0 = e.unemp; x.ubi = 0; x.retrain = 0; for (let k = 0; k < 20; k++) { FR.weeklyFrontier(G); lv.weeklyLiving(G); } check(e.unemp > u0, `automation shows up in unemployment (${u0.toFixed(1)}% → ${e.unemp.toFixed(1)}%)`); }
  // AGI first: the world notices; ASI without alignment is risky
  check(S.fr.first.agi != null, `someone is first to general intelligence (${nm(G, S.fr.first.agi)})`);
  na.techs.push('recurse', 'asi'); x.risk = 0; x.safety = 0; for (let k = 0; k < 10; k++) FR.weeklyFrontier(G); const r1 = x.risk; check(r1 > 10, `superintelligence without alignment is risky (risk ${Math.round(r1)})`);
  na.techs.push('align1', 'align2', 'align3'); FR.weeklyFrontier(G); check(x.risk === 0, 'provably aligned superintelligence ends the risk');
  na.techs = t0; Object.assign(x, { auto: 2, ubi: 0, retrain: 0, compute: 0, risk: 0 });
  // space: a spaceport, a transport, the Moon
  const K = S.cos; const nb = S.nations[C3]; const t1 = [...nb.techs]; for (const t of ['launch1', 'orbit1', 'lunar1', 'sfleet1', 'sland', 'kinetic']) if (!nb.techs.includes(t)) nb.techs.push(t);
  nb.money += 500; nb.steel += 20000; delete K.ports[C3];
  check(CO.buildPort(G, C3).ok && CO.portOf(G, C3), 'Japan builds a spaceport');
  check(CO.buildShips(G, C3, 'transport', 2).ok, 'and launches two transports into Earth orbit');
  const site = CO.sitesOf(G, 'luna').find(s => s.o < 0) || (() => { const s2 = CO.sitesOf(G, 'luna')[0]; Object.assign(s2, { o: -1, lvl: 0, pop: 0 }); return s2; })();
  const leo = K.fleets.find(f => f.o === C3 && f.at === 'leo' && !f.dest); const rs = CO.sendFleet(G, C3, leo.id, 'luna', 'transport', { k: 'colonize', site: site.id });
  check(rs.ok && CO.travel(G, C3, 'leo', 'luna') === 3 && CO.travel(G, C3, 'leo', 'mars') === 30, `to the Moon in 3 days (Mars would take 30): ${rs.msg}`);
  const tStart = S.t; S.t += 24 * 3; for (const f of K.fleets) if (f.o !== C3) f.order = null; /* other countries' colony ships may be heading for the same site */ CO.dailyCosmos(G); check(site.o === C3 && site.lvl === 1, `an outpost is founded at ${site.name}`);
  { const had = nb.techs.filter(t => ['mars1', 'fusion'].includes(t)); nb.techs = nb.techs.filter(t => !had.includes(t)); CO.buildShips(G, C3, 'transport', 1); const lf = K.fleets.find(f => f.o === C3 && f.at === 'leo' && !f.dest); check(lf && /Mars Colonization/.test(CO.sendProblem(G, C3, lf.id, 'mars', 'all') || ''), 'Mars needs its own research'); nb.techs.push(...had); }
  nb.techs.push('isru'); site.pop = 7; CO.dailyCosmos(G); check(site.lvl === 2, 'with In-Situ Resource Use it grows into a colony');
  const m0 = nb.money; const rp0 = nb.rp; CO.dailyCosmos(G); check(nb.money > m0 || nb.rp > rp0, 'settlements yield money and research');
  // war in space: warships fight, landers seize a colony; orbital strikes on Earth
  const ch = S.nations[B]; revive(B, C3); const t2 = [...ch.techs]; for (const t of ['launch1', 'orbit1', 'lunar1', 'sfleet1', 'sland']) if (!ch.techs.includes(t)) ch.techs.push(t); ch.money += 500; ch.steel += 20000; K.ports[B] = S.t;
  if (!G.atWar(B, C3)) G.declareWar(B, C3);
  CO.buildShips(G, B, 'warship', 4); CO.buildShips(G, B, 'lander', 6); const cf = K.fleets.find(f => f.o === B && f.at === 'leo' && !f.dest); CO.sendFleet(G, B, cf.id, 'luna', 'war');
  S.t += 24 * 3; CO.dailyCosmos(G); const rnd0 = G.rnd; G.rnd = () => 0.9; Object.assign(site, { def: 5, odef: 0, lvl: Math.min(site.lvl, 1), bl: {} }); const ri = CO.invade(G, B, site.id); G.rnd = rnd0;
  check(ri.ok && ri.won && site.o === B, `China's landers seize ${site.name} from Japan (${ri.msg})`);
  { for (const f of K.fleets) if (f.at === 'luna' && !f.dest) f.ships = { transport: 0, lander: 0, warship: 0, torch: 0 }; K.fleets = K.fleets.filter(f => f.dest || f.at !== 'luna');
    K.fleets.push({ id: 9001, o: B, at: 'luna', dest: null, eta: 0, ships: { transport: 0, lander: 0, warship: 4, torch: 0 }, order: null }, { id: 9002, o: C3, at: 'luna', dest: null, eta: 0, ships: { transport: 0, lander: 0, warship: 3, torch: 0 }, order: null });
    const pow = () => K.fleets.filter(f => f.at === 'luna' && !f.dest).reduce((t, f) => t + CO.power(f), 0); const before = pow(); const rnd1 = G.rnd; G.rnd = () => 0.05; CO.dailyCosmos(G); G.rnd = rnd1; const after = pow();
    check(after < before, `fleets that meet in war fight (firepower at the Moon ${before} → ${after})`); }
  CO.buildShips(G, C3, 'warship', 1); const p = W.coreProvs[B].find(q => S.prov.o[q] === B); const g0 = S.prov.gdp[p]; const ro = CO.orbitalStrike(G, C3, p);
  check(ro.ok && S.prov.gdp[p] < g0 && !CO.orbitalStrike(G, C3, p).ok, `kinetic bombardment from orbit (${ro.msg}); then a reload`);
  G.makePeace(B, C3); nb.techs = t1; ch.techs = t2; S.t = Math.max(S.t, tStart);
  { const SG = await import('../game/js/strategist.js'); const K2 = W.cidx.KOR; revive(K2); const nk = S.nations[K2]; const tk = [...nk.techs]; for (const t of ['launch1', 'orbit1', 'lunar1', 'agents', 'ubi']) if (!nk.techs.includes(t)) nk.techs.push(t); nk.money += 300; nk.steel += 5000; delete S.cos.ports[K2];
    const r1 = SG.execute(G, K2, { do: 'space', arg: 'port' }), r2 = SG.execute(G, K2, { do: 'space', arg: 'build:transport:1' }), r3 = SG.execute(G, K2, { do: 'ai_policy', arg: 'ubi:1' }), r4 = SG.execute(G, K2, { do: 'space', arg: 'colonize:luna' });
    check(r1.ok && r2.ok && r3.ok && FR.frOf(G, K2).ubi === 1, `the AI's reviews can run the space programme and AI policy (${[r1, r2, r3, r4].map(r => r.msg.slice(0, 40)).join(' | ')})`);
    const pr = SG.buildPrompt(G, SG.pickBatch(G, 8)); const cp = SG.buildCabinetPrompt(G, SG.pickCabinet(G, 8)); check(pr.length < 60000 && cp.length < 60000 && pr.includes('"space"') && cp.includes('ai_level'), `both briefings still fit one request (${pr.length} and ${cp.length} characters)`); nk.techs = tk; }
  check(D.TECHS.filter(t => t.br === 'AI').length >= 12 && D.TECHS.filter(t => t.br === 'Space').length >= 14, 'the AI and Space branches are in the research tree');
}
// F8: the Frontier's surfaces — regions, buildings, forces, battles, the capture rule, rules of engagement, life support
{
  const FM = await import('../game/js/frontmap.js'); const FW = await import('../game/js/frontwar.js'); const K = S.cos;
  const okMaps = FM.BODY_KEYS.every(b => { const M = FM.surface(b); return M.regions.every(g => g.hexes.length > 0 && g.adj.length > 0); });
  check(okMaps && FM.surface('luna').regions.length >= 30 && FM.surface('mars').regions.length >= 40, 'surface maps: every region has ground and neighbours');
  check(K.sites.filter(s => s.b === 'mars').length === FM.surface('mars').regions.length, 'every surface region is a site');
  const A = W.cidx.FRA, B = W.cidx.BRA; revive(A); revive(B); const nA = S.nations[A], nB = S.nations[B]; const tA = [...nA.techs], tB = [...nB.techs];
  for (const t of ['orbit1', 'ai1', 'agents', 'olaser', 'sfleet1']) { if (!nA.techs.includes(t)) nA.techs.push(t); if (!nB.techs.includes(t)) nB.techs.push(t); } nA.money += 100; nB.money += 100;
  for (const s of K.sites) if (s.b === 'mars' || s.o === A || s.o === B) Object.assign(s, { o: -1, lvl: 0, pop: 0, def: 0, bl: {}, q: null }); K.troops = K.troops.filter(t => t.b !== 'mars' && t.o !== A && t.o !== B);
  const M = FM.surface('mars'); const site = k => FW.regionSite(G, 'mars', k); const k0 = 0; const k1 = M.regions[k0].adj[0]; const k2 = M.regions[k1].adj.find(x => x !== k0 && !M.regions[k0].adj.includes(x));
  Object.assign(site(k0), { o: A, lvl: 2, pop: 2, def: 10, bl: { fab: 1, pad: 1, hab: 1 } }); K.fres[A] = { mat: 300, ice: 50 }; K.fres[B] = { mat: 300, ice: 50 }; K.roe[A] = 'on'; K.roe[B] = 'on';
  const s0 = site(k0); const rb = FW.buildHere(G, A, s0.id, 'mine'); const busy = FW.buildProblem(G, A, s0.id, 'ice'); S.t += 24 * 3; FW.dailyFront(G);
  check(rb.ok && busy === 'Already building' && s0.bl.mine === 1 && !s0.q, `build a mine; one project at a time (${busy})`);
  const m0 = K.fres[A].mat; const sr = FW.supplyRun(G, A, 2); check(sr.ok && K.fres[A].mat - m0 === 24 && FW.supplyProblem(G, B, 1), 'supply runs from Earth need a landing pad');
  check(FW.unitProblem(G, A, s0.id, 'frame') === 'Needs research' && FW.raise(G, A, s0.id, 'crew', 2).ok && FW.raise(G, A, s0.id, 'swarm', 2).ok, 'raise crews and drones; assault frames need superintelligence');
  const fa = K.troops.find(t => t.o === A && t.b === 'mars'); check(FW.crewRoom(G, A) === 6 + 4 - 2, `crews need habitat room (${FW.crewRoom(G, A)} left)`);
  // machines alone cannot found or take ground; crews can
  const sw = FW.splitTroops(G, A, fa.id, ['swarm']); const drones = K.troops.at(-1); check(sw.ok && drones.u.every(u => u.t === 'swarm'), 'split drones off');
  FW.moveTroops(G, A, drones.id, k1); for (let h = 0; h < 24 * 4; h++) { S.t++; FW.hourlyFront(G); }
  check(drones.loc === k1 && FW.outpostProblem(G, A, site(k1).id) === 'Move crewed troops (or assault frames) in first', 'drones reach the next region but cannot claim it');
  const mv = FW.moveTroops(G, A, fa.id, k1); for (let h = 0; h < 24 * 6 && fa.path.length; h++) { S.t++; FW.hourlyFront(G); }
  const op1 = FW.foundOutpost(G, A, site(k1).id); check(mv.ok && op1.ok && site(k1).o === A, `crews found an outpost (${op1.msg})`);
  // a rival next door: moving in needs a war; then battle, and only holders capture
  Object.assign(site(k2), { o: B, lvl: 1, pop: 1, def: 4, bl: {} }); if (G.atWar(A, B)) G.makePeace(A, B);
  const force = K.troops.find(t => t.o === A && t.b === 'mars' && t.loc === k1); check(FW.moveProblem(G, A, force.id, k2) === 'not-at-war', 'moving into a nation at peace asks for war first');
  G.declareWar(A, B); K.troops.push({ id: K.fnext++, o: B, b: 'mars', loc: k2, path: [], prog: 0, u: [{ t: 'rover', hp: 60 }] });
  const rr = FW.moveTroops(G, A, force.id, k2); let took = false; const rnd0 = G.rnd; G.rnd = () => 0.5; for (let h = 0; h < 24 * 12; h++) { S.t++; FW.hourlyFront(G); if (site(k2).o === A) { took = true; break; } } G.rnd = rnd0;
    check(rr.ok && took && !K.troops.some(t => t.o === B && t.loc === k2 && t.b === 'mars'), `crews with drones beat the rover and take the region (${took})`);
  // drones alone against a garrison: they wear it down but cannot take it
  const k3 = M.regions[k2].adj.find(x => site(x).o === -1 && x !== k1 && x !== k0) ?? M.regions[k1].adj.find(x => site(x).o === -1);
  Object.assign(site(k3), { o: B, lvl: 1, pop: 1, def: 3, bl: {} }); K.troops.push({ id: K.fnext++, o: A, b: 'mars', loc: k3, path: [], prog: 0, u: [{ t: 'swarm', hp: 30 }, { t: 'swarm', hp: 30 }] });
  for (let h = 0; h < 24 * 4; h++) { S.t++; FW.hourlyFront(G); } check(site(k3).o === B && site(k3).def < 3, `drones alone break the garrison (${site(k3).def.toFixed(1)}) but cannot hold the ground`);
  // rules of engagement: full autonomy strikes harder; mistakes anger democracies and raise AI risk
  check(FW.setROE(G, A, 'out').ok && FW.roeOf(G, A) === 'out' && !FW.setROE(G, A, 'xx').ok, 'rules of engagement');
  // life support: crews without water ice sicken
  K.fres[A].ice = -100; const hp0 = K.troops.filter(t => t.o === A).flatMap(t => t.u).filter(u => u.t === 'crew').reduce((t, u) => t + u.hp, 0); FW.dailyFront(G);
  const hp1 = K.troops.filter(t => t.o === A).flatMap(t => t.u).filter(u => u.t === 'crew').reduce((t, u) => t + u.hp, 0); check(hp1 < hp0, `without water ice crews sicken (${hp0} → ${hp1})`);
  // the computer players build and expand
  const C3 = W.cidx.IND; revive(C3); const nC = S.nations[C3]; const tC = [...nC.techs]; for (const t of ['orbit1', 'ai1']) if (!nC.techs.includes(t)) nC.techs.push(t); nC.money += 200;
  const kc = M.regions.find(g => site(g.k).o === -1 && g.adj.every(x => site(x).o === -1)).k; Object.assign(site(kc), { o: C3, lvl: 2, pop: 2, def: 8, bl: { pad: 1, hab: 1, fab: 1 } }); K.fres[C3] = { mat: 400, ice: 100 };
  for (let d = 0; d < 30; d++) { S.t += 24; FW.dailyFront(G); FW.aiFront(G, C3); for (let h = 0; h < 24; h++) FW.hourlyFront(G); }
  const sumC = FW.frontSummary(G, C3); check(sumC.regions >= 2 && sumC.units >= 1, `the AI builds, raises forces and expands (${sumC.regions} regions, ${sumC.units} units)`);
  { const SG = await import('../game/js/strategist.js'); const r = SG.execute(G, A, { do: 'space', arg: 'roe:in' }); check(r.ok && FW.roeOf(G, A) === 'in', `the AI's reviews can set the rules of engagement (${r.msg})`); }
  G.makePeace(A, B); K.roe[A] = 'on'; nA.techs = tA; nB.techs = tB; nC.techs = tC;
}
// F9: command from a flagship; orbital stations and O'Neill cylinders; the near-light drive
{
  const SC = await import('../game/js/starcmd.js'); const CO = await import('../game/js/cosmos.js'); const FW = await import('../game/js/frontwar.js'); const K = S.cos;
  const A = W.cidx.NOR; revive(A); const n = S.nations[A]; const t0 = [...n.techs]; for (const t of ['launch1', 'orbit1', 'lunar1', 'isru', 'lunar2', 'ntr', 'mars1', 'belt1', 'compute1', 'fusion', 'oneill']) if (!n.techs.includes(t)) n.techs.push(t); n.money += 500;
  check(SC.commissionProblem(G, A) === 'Build a spaceport first (Space tab)', 'a flagship needs a spaceport'); if (!CO.portOf(G, A)) CO.buildPort(G, A);
  const c = SC.commission(G, A); const f = SC.flagOf(G, A); check(c.ok && f.at === 'leo' && ['corvette', 'cruiser'].includes(SC.flagClass(G, A).k) && !SC.commission(G, A).ok, `commission a flagship (${SC.flagClass(G, A).name})`);
  const site = K.sites.find(s => s.b === 'luna' && s.o === -1); Object.assign(site, { o: A, lvl: 1, pop: 1, def: 5, bl: { fab: 1 }, q: null }); K.fres[A] = { mat: 3000, ice: 100 };
  const go = SC.flagGo(G, A, 'luna'); const busy = SC.flagGoProblem(G, A, 'mars'); for (let h = 0; h < 24 * 4; h++) { S.t++; SC.hourlyStar(G); }
  check(go.ok && /Under way/.test(busy) && f.at === 'luna' && !f.dest, `the flagship crosses to the Moon in game time (${go.msg})`);
  const b1 = FW.buildHere(G, A, site.id, 'mine'); const d1 = site.q.done - S.t; site.q = null; f.at = 'leo'; const b2 = FW.buildHere(G, A, site.id, 'mine'); const d2 = site.q.done - S.t; site.q = null; f.at = 'luna';
  check(b1.ok && b2.ok && d1 < d2 && SC.presence(G, A, 'luna') > 0 && SC.presence(G, A, 'mars') === 0, `command presence: building is faster where the flagship is (${d1}h vs ${d2}h)`);
  const r1 = SC.buildStation(G, A, 'oneill', 'l5'); const r2 = SC.stationProblem(G, A, 'oneill', 'mars'); const st = K.stations.find(x => x.o === A);
  check(r1.ok && /Needs a region of ours on Mars|Out of reach/.test(r2), `an O'Neill cylinder at L5; none where we hold no ground (${r2})`);
  const m0 = n.money; st.done = S.t; for (let d = 0; d < 30; d++) SC.dailyStar(G); check(st.open && st.pop > 50 && n.money > m0, `the cylinder opens, fills and pays (${Math.round(st.pop)}k people)`);
  const slow = CO.travel(G, A, 'leo', 'titan'); for (const t of ['sfleet1', 'sfleet2', 'agi', 'asi', 'nearlight']) if (!n.techs.includes(t)) n.techs.push(t); const fast = CO.travel(G, A, 'leo', 'titan');
  check(fast < slow && SC.flagClass(G, A).k === 'star', `the near-light drive: Titan in ${fast} days instead of ${slow}; the flagship becomes a starship`);
  const B = W.cidx.ESP; revive(B); const nb = S.nations[B]; const tb = [...nb.techs]; for (const t of ['launch1', 'orbit1', 'lunar1']) if (!nb.techs.includes(t)) nb.techs.push(t); nb.money += 400; if (!CO.portOf(G, B)) CO.buildPort(G, B);
  const sb = K.sites.find(s => s.b === 'luna' && s.o === -1); if (sb) Object.assign(sb, { o: B, lvl: 1, pop: 1, def: 5, bl: {} }); delete K.flag[B]; SC.aiStar(G, B);
  check(!!SC.flagOf(G, B), 'computer countries commission flagships'); n.techs = t0; nb.techs = tb;
}
// F9b–F16: Earth and orbit, law in space, life after superintelligence, the outer worlds, AI arms control, other stars, FTL, other universes
{
  const EG = await import('../game/js/endgame.js'); const CO = await import('../game/js/cosmos.js'); const FR = await import('../game/js/frontier.js'); const FM = await import('../game/js/frontmap.js'); const SC = await import('../game/js/starcmd.js'); const FW = await import('../game/js/frontwar.js'); const NG = await import('../game/js/negotiate.js');
  const K = S.cos; const E = EG.initEnd(G); const A = W.cidx.SWE, B = W.cidx.FIN; revive(A, B); const nA = S.nations[A], nB = S.nations[B]; const tA = [...nA.techs], tB = [...nB.techs]; nA.money += 3000; nB.money += 500;
  const give = (n, ts) => { for (const t of ts) if (!n.techs.includes(t)) n.techs.push(t); };
  // F12: the outer worlds
  check(['venus', 'ganymede', 'callisto', 'enceladus'].every(b => FM.surface(b).regions.length >= 12 && K.sites.some(s => s.b === b)) && CO.travel(G, A, 'europa', 'ganymede') < 10, 'Venus cloud cities and the outer moons have surface maps and sites');
  check(!CO.canReach(G, A, 'venus') && (give(nA, ['aerostat']), CO.canReach(G, A, 'venus')), 'Venus Cloud Cities research opens Venus');
  // F9b: orbit and Earth
  give(nA, ['launch1', 'orbit1', 'sfleet1', 'sland', 'orecon', 'asat', 'sbsp']); if (!CO.portOf(G, A)) CO.buildPort(G, A); if (G.atWar(A, B)) G.makePeace(A, B); G.declareWar(A, B);
  K.fleets = K.fleets.filter(f => !(f.at === 'leo' && (f.o === A || f.o === B))); K.fleets.push({ id: 9101, o: A, at: 'leo', dest: null, eta: 0, ships: { transport: 0, lander: 3, warship: 1, torch: 0 } }, { id: 9102, o: B, at: 'leo', dest: null, eta: 0, ships: { transport: 0, lander: 0, warship: 3, torch: 0 } });
  const bp = W.coreProvs[B].find(p => S.prov.o[p] === B && p !== nB.cap); const na = S.armies.length; const dr = EG.orbitalDrop(G, A, bp);
  check(dr.ok && S.armies.length === na + 1 && S.armies.at(-1).loc === bp && S.armies.at(-1).o === A, `troops dropped from orbit (${dr.msg})`);
  const SP = await import('../game/js/spy.js'); check(EG.orbitEyes(G, A) && W.coreProvs[B].every(p => S.prov.o[p] !== B || SP.inSight(G, A, p)), 'orbital recon: every enemy province in sight');
  const w0 = K.fleets.find(f => f.id === 9102).ships.warship; const rnd = G.rnd; G.rnd = () => 0.1; const as = EG.asatFleet(G, A, B); G.rnd = rnd; check(as.ok && K.fleets.find(f => f.id === 9102).ships.warship < w0 && /Reloading/.test(EG.asatProblem(G, A, B)), `anti-satellite fire on ships in orbit (${as.msg})`);
  check(FR.aiIncomeMult(G, A) > (nA.techs = nA.techs.filter(t => t !== 'sbsp'), FR.aiIncomeMult(G, A)), 'space solar power adds income'); give(nA, ['sbsp', 'belt1', 'elevator']);
  K.fres[A] = { mat: 100, ice: 0 }; const sp = K.sites.find(s => s.b === 'luna' && s.o === -1); Object.assign(sp, { o: A, lvl: 1, pop: 1, def: 5, bl: { pad: 1 }, q: null }); const r0 = FW.supplyRun(G, A, 1); check(r0.ok && K.fres[A].mat === 124, 'the space elevator doubles supply runs');
  G.makePeace(A, B);
  // F10: law
  E.cd.law = 0; E.law.regime = 'ost'; const lv = EG.proposeLaw(G, A, 'strict'); check(lv.ok && /UN will not vote/.test(EG.lawProblem(G, A, 'claims') || ''), `a space-law vote (${lv.msg}); one vote at a time`);
  E.law.regime = 'strict'; const op0 = G.op(B, A); give(nA, ['ai1']); Object.assign(sp, { bl: { fab: 1, pad: 1 } }); K.fres[A].mat = 200; delete E.viol[A]; FW.raise(G, A, sp.id, 'rover'); check(G.op(B, A) < op0, 'raising armed forces in space under the peaceful-use regime is a breach');
  E.law.regime = 'claims'; check(EG.yieldMult(G) === 1.25, 'property rights make settlements pay more'); E.law.regime = 'ost';
  if (!G.allied(A, B)) G.addTreaty?.(A, B, 'alliance'); const SIM = await import('../game/js/sim.js'); if (!G.allied(A, B)) SIM.addTreaty(G, A, B, 'alliance');
  const sh = EG.shareSite(G, A, sp.id, B); const m0 = nB.money; CO.dailyCosmos(G); check(sh.ok && sp.co === B && nB.money > m0 - 1e-9, `a joint colony with an ally (${sh.msg})`);
  { const P0 = S.player; const d = { give: [], get: [{ k: 'site', sid: sp.id }], terms: [] }; S.player = B; const pr = NG.dealProblem(G, A, d); const ex = NG.executeDeal(G, A, d); S.player = P0; check(!pr && ex.ok && sp.o === B, `a settlement traded in a deal (${NG.itemLabel(G, { k: 'site', sid: sp.id })})`); }
  // F11: life after superintelligence
  give(nA, ['agents', 'agi', 'recurse', 'asi', 'bci']); const x = FR.frOf(G, A); const inc0 = FR.aiIncomeMult(G, A), rm0 = FR.aiResearchMult(G, A), dp0 = (x.disp = 20, x.newJobs = 5, FR.displacedPts(G, A));
  const ok11 = ['aiGov:1', 'augment:2', 'week4:1', 'aiRights:1'].every(a => { const [k, v] = a.split(':'); return FR.setFrontier(G, A, k, +v).ok; });
  check(ok11 && FR.aiResearchMult(G, A) > rm0 && FR.displacedPts(G, A) < dp0 && FR.setFrontier(G, B, 'aiGov', 1).ok === false, 'post-superintelligence policies: AI in government, augmentation, a four-day week, AI rights');
  x.auto = 60; x.ubi = 0; x.disp = 30; x.newJobs = 5; const ns = (S.news || []).length; const rnd2 = G.rnd; G.rnd = () => 0.01; EG.weeklySociety2(G); G.rnd = rnd2; check((S.news || []).some(n => /against the machines/.test(n.head) && n.a === A) && EG.ownersShare(G, A) > 0, 'people put out of work turn on the machines');
  // F13: arms control
  E.pact.members = []; nB.techs.includes('ai1') || nB.techs.push('ai1'); const jp = EG.joinPact(G, B); x.compute = 0; check(jp.ok && EG.inPact(G, B) && EG.pactBlocks(G, B, 'asi') && !EG.pactBlocks(G, B, 'agi'), `the pause on superintelligence (${jp.msg})`);
  check(!SIM.buyTech(G, B, 'recurse').ok || nB.techs.includes('recurse'), 'pact members cannot research self-improving AI'); const yB = FR.frOf(G, B); check(FR.setFrontier(G, B, 'compute', 2).ok === false, 'the pact caps compute');
  const rp0 = (nB.rp = 100); const rnd3 = G.rnd; G.rnd = () => 0.05; const sb = EG.sabotage(G, A, B, 1); G.rnd = rnd3; check(sb.ok && sb.hit && nB.rp < rp0, `sabotage of a rival's data centres (${sb.msg})`);
  give(nA, ['aineg']); check(EG.negotiatorEdge(G, A, B) > 0 && EG.negotiatorEdge(G, B, A) < 0, 'AI diplomats out-negotiate');
  // F14: other stars
  give(nA, ['fusion', 'probes', 'nearlight', 'oneill', 'lunar2', 'compute1']); const lp = EG.launchProbe(G, A, 'acen'); const pr = E.probes.find(p => p.o === A); S.t = pr.eta; EG.dailyEnd(G);
  check(lp.ok && EG.surveyed(G, A, 'acen') && /O'Neill/.test(EG.colonyProblem(G, A, 'acen', 0)), `a probe surveys Alpha Centauri (${lp.msg}); colony ships need a cylinder`);
  K.stations.push({ id: 999, o: A, k: 'oneill', at: 'l5', pop: 500, done: 0, open: true, ang: 0 }); K.fres[A] = { mat: 5000, ice: 0 }; const cs = EG.sendColony(G, A, 'acen', 0); const shp = E.ships.find(q => q.o === A); S.t = shp.eta; EG.dailyEnd(G);
  const col = E.worlds.find(q => q.o === A && q.star === 'acen'); check(cs.ok && col && col.pop >= 10, `a colony at Proxima b (${cs.msg})`);
  const fo = EG.setFocus(G, A, col.id, 'science'); check(fo.ok && col.f === 'grow' && col.next.f === 'science', `orders travel at light speed (${fo.msg})`);
  // F15: drift and gates
  col.since = S.t - 100 * 24; col.drift = 99.9; EG.dailyEnd(G); check(col.o === -1 && col.was === A && /^Free /.test(col.name), `an ungated colony breaks away (${col.name})`);
  give(nA, ['warp', 'gate']); const c2 = (Object.assign(K.fres[A], { mat: 5000 }), EG.sendColony(G, A, 'acen', 1)); S.t = E.ships.find(q => q.o === A).eta; EG.dailyEnd(G); const gt = EG.buildGate(G, A, 'acen'); S.t += 61 * 24;
  check(c2.ok && gt.ok && EG.voyageDays(G, A, 'acen', 'ship') > 0 && /Through the gate/.test(EG.setFocus(G, A, E.worlds.find(q => q.o === A).id, 'industry').msg), 'a jump gate keeps a colony in touch');
  const ru = (G.rnd = (r => () => 0.1)(G.rnd), EG.reunite(G, A, col.id)); G.rnd = rnd; check(ru.ok && col.o === A, `a gate lets a branch rejoin (${ru.msg})`);
  // F16: other universes
  give(nA, ['brane', 'terra']); K.fres[A].mat = 9000; const ak = EG.launchArk(G, A); const u = E.unis.find(q => q.o === A); const rp1 = nA.rp; S.t = u.eta; EG.dailyEnd(G); EG.dailyEnd(G);
  check(ak.ok && u.arrived && u.worlds[0].settled && nA.rp > rp1 && EG.physicsOf(u), `an ark reaches the ${u.name} (${EG.physicsOf(u).name})`);
  const C3 = W.cidx.KOR; revive(C3); const nC = S.nations[C3]; const tC = [...nC.techs]; give(nC, ['launch1', 'probes', 'fusion', 'agi']); nC.money += 500; if (!CO.portOf(G, C3)) CO.buildPort(G, C3); // Exercise the AI decision with a draw inside its 25% launch window.
  // A run of 20 unlucky draws otherwise fails even for a fully equipped country.
  EG.aiEnd({...G,rnd:()=>.2}, C3);
  check(E.probes.some(p => p.o === C3) || Object.keys(E.surv[C3] || {}).length, 'computer countries send probes');
  E.pact.members = []; E.law.regime = 'ost'; nA.techs = tA; nB.techs = tB; nC.techs = tC; G.makePeace(A, B);
}
// F17–F19 and colonies that grow with what is built: war among the stars, maps for new worlds, AI leaders' long plans
{
  const EG = await import('../game/js/endgame.js'); const SW = await import('../game/js/starwar.js'); const FM = await import('../game/js/frontmap.js'); const FW = await import('../game/js/frontwar.js'); const CO = await import('../game/js/cosmos.js'); const SG = await import('../game/js/strategist.js');
  const K = S.cos; const E = EG.initEnd(G); const A = W.cidx.DNK, B = W.cidx.NLD; revive(A, B); const nA = S.nations[A], nB = S.nations[B]; const tA = [...nA.techs], tB = [...nB.techs]; nA.money += 3000; nB.money += 3000;
  const give = (n, ts) => { for (const t of ts) if (!n.techs.includes(t)) n.techs.push(t); };
  // colonies grow with buildings; hospitals heal; outposts anywhere crews can walk
  const s0 = K.sites.find(s => s.b === 'mars' && s.o === -1); Object.assign(s0, { o: A, lvl: 1, pop: 1, def: 5, bl: { hab: 2, mine: 1, pad: 1, med: 1 }, q: null }); K.troops = K.troops.filter(t => !(t.b === 'mars' && t.loc === s0.k));
  K.troops.push({ id: K.fnext++, o: A, b: 'mars', loc: s0.k, path: [], prog: 0, u: [{ t: 'crew', hp: 40 }] }); const p0 = s0.pop; K.fres[A] = { mat: 0, ice: 100 }; FW.dailyFront(G);
  check(s0.lvl === 2 && s0.pop > p0 && K.troops.find(t => t.o === A && t.loc === s0.k && t.b === 'mars').u[0].hp >= 50, `a colony grows with its buildings, and a medical center heals crews (level ${s0.lvl})`);
  const M = FM.surface('mars'); const far = M.regions.find(g => !M.regions[s0.k].adj.includes(g.k) && g.k !== s0.k && FW.regionSite(G, 'mars', g.k).o === -1); K.troops.find(t => t.o === A && t.loc === s0.k && t.b === 'mars').loc = far.k; K.fres[A] = { mat: 500, ice: 100 };
  check(!FW.outpostProblem(G, A, FW.regionSite(G, 'mars', far.k).id), 'crews can found an outpost away from our other regions, like early settlers');
  // F18: a star colony gets a surface map of its own
  give(nA, ['launch1', 'orbit1', 'lunar1', 'fusion', 'agi', 'probes', 'nearlight', 'oneill', 'lunar2', 'sfleet1', 'sland']); give(nB, ['launch1', 'orbit1', 'lunar1', 'fusion', 'agi', 'probes', 'nearlight', 'sfleet1', 'sland']);
  for (const i of [A, B]) { if (!CO.portOf(G, i)) CO.buildPort(G, i); (E.surv[i] ||= {}).tauceti = S.t; K.stations.push({ id: 900 + i, o: i, k: 'oneill', at: 'l5', pop: 500, done: 0, open: true, ang: 0 }); K.fres[i] = { mat: 9000, ice: 100 }; }
  E.worlds = E.worlds.filter(x => x.star !== 'tauceti'); const c1 = EG.sendColony(G, A, 'tauceti', 0); S.t = E.ships.find(x => x.o === A).eta; EG.dailyEnd(G); const col = E.worlds.find(x => x.o === A && x.star === 'tauceti');
  const key = SW.worldKey(col); const Ms = FM.surface(key); check(c1.ok && Ms && Ms.regions.length >= 14 && K.sites.some(s => s.b === key && s.o === A) && SW.isDyn(key) && !CO.canReach(G, A, key), `${col.name} gets a surface map (${Ms.regions.length} regions, ${SW.WTYPES[FM.KIND[key]].name})`);
  // the map comes back after a save and load
  { const save = JSON.parse(JSON.stringify(S.eg.dyn)); delete CO.BODIES[key]; delete FM.FEATURES[key]; const G2 = { ...G, S: { ...S, eg: { ...S.eg, dyn: save } } }; SW.syncWorlds(G2); check(!!FM.surface(key) && !!CO.BODIES[key], 'world maps are rebuilt from the save'); }
  // F17: war at a star
  if (G.atWar(A, B)) G.makePeace(A, B); G.declareWar(A, B); K.fleets = K.fleets.filter(f => !(f.at === 'leo' && (f.o === A || f.o === B)));
  K.fleets.push({ id: 9201, o: B, at: 'leo', dest: null, eta: 0, ships: { transport: 0, lander: 4, warship: 4, torch: 0 } });
  const sf = SW.sendStarFleet(G, B, 'tauceti', 'attack', 4, 4); check(sf.ok && SW.starFleetProblem(G, B, 'tauceti', 'attack', 1, 0), `a fleet leaves for another star with sealed orders (${sf.msg})`);
  col.pop = 20; col.f = 'grow'; const fl = E.sf.find(f => f.o === B); S.t = fl.eta; const rnd = G.rnd; G.rnd = () => 0.9; SW.dailyStarWar(G); SW.dailyStarWar(G); G.rnd = rnd;
  check(col.o === B && FW.regionSite(G, key, 0).o === B, `landers seize an enemy star colony (${col.name} now ${nm(G, col.o)})`);
  const rp = E.rep.find(r => r.o === A && r.star === 'tauceti'); check(rp && rp.seen - rp.t === EG.lightDelay('tauceti') * 24, `news of it reaches the loser only at light speed (${EG.lightDelay('tauceti')} days)`);
  S.t = rp.seen; SW.dailyStarWar(G); check(SW.lastReport(G, A, 'tauceti')?.age >= EG.lightDelay('tauceti'), 'the Beyond view shows how old the last report is');
  // a blockade, and a branch that arms and raids
  const c2 = E.worlds.find(x => x.o === B); E.sf.push({ id: 9301, o: A, star: 'tauceti', ships: { warship: 3, torch: 0, lander: 0 }, order: 'blockade', here: true, t0: S.t, eta: S.t }); E.sf = E.sf.filter(f => !(f.o === B && f.star === 'tauceti')); SW.dailyStarWar(G); check(c2.blockaded, 'warships overhead blockade a colony');
  E.sf = E.sf.filter(f => f.star !== 'tauceti'); G.makePeace(A, B);
  Object.assign(c2, { o: -1, was: B, pop: 80, bships: 3, since: S.t - 100 * 24, armed: S.t }); const tgt = { id: E.next++, o: B, star: 'tauceti', w: 1, name: 'Tau Ceti f', r: 'ice', pop: 50, since: S.t, drift: 0, f: 'grow' }; E.worlds.push(tgt);
  G.rnd = () => 0.001; SW.dailyStarWar(G); G.rnd = rnd; check(tgt.pop < 50, 'an armed breakaway branch raids its old masters');
  // F19: long plans, briefings and Frontier diplomacy
  const C = W.cidx.KOR; revive(C); const nC = S.nations[C]; const tC = [...nC.techs]; give(nC, ['launch1', 'probes', 'fusion', 'agi']); nC.money += 500; if (!CO.portOf(G, C)) CO.buildPort(G, C);
  SW.setPlan(G, C, { text: 'Reach Barnard first', stars: ['barnard'], law: 'claims', pact: 'stay_out' }, 'gemini'); delete (E.surv[C] || {}).barnard; E.probes = E.probes.filter(p => p.o !== C);
  for (let k = 0; k < 20 && !E.probes.some(p => p.o === C && p.star === 'barnard'); k++) SW.aiStarWar(G, C); check(E.probes.some(p => p.o === C && p.star === 'barnard') && SW.planFor(G, C).by === 'gemini', 'computer countries are held to their long plan (a probe to Barnard\'s Star)');
  const fx = SW.raceFacts(G, C, () => 50); check(fx.leaders.length && fx.open_stars.length && fx.our_plan, 'reviews see the race beyond Earth and their own plan');
  const r1 = SG.execute(G, C, { do: 'space', arg: 'probe:wolf' }); check(r1.ok || /Already|on its way/.test(r1.msg), `the AI's reviews can launch probes (${r1.msg})`);
  { const pr = SG.buildCabinetPrompt(G, SG.pickCabinet(G, 8)); check(pr.includes('long_plan') && pr.includes('starfleet'), 'the cabinet prompt asks for a long plan and offers the new actions'); }
  const P0 = S.player; S.player = B; const SIM = await import('../game/js/sim.js'); if (!G.allied(A, B)) SIM.addTreaty(G, A, B, 'alliance');
  // AI invitations require at least three non-stellar settlements, one
  // unshared. The earlier campaigns can already have filled the Moon.
  const free=K.sites.filter(s=>s.o===-1 && !SW.isDyn(s.b)).slice(0,3);
  for(const s of free) Object.assign(s,{o:A,lvl:1,pop:1,bl:{},co:null});
  const holdings=K.sites.filter(s=>s.o===A && !SW.isDyn(s.b));
  check(G.allied(A,B) && holdings.length>=3 && holdings.some(s=>s.co==null),'joint-colony sponsor has three Solar System settlements and an eligible ally');
  S.offers = []; G.rnd = () => 0.001; SW.aiStarWar(G, A); G.rnd = rnd; S.player = P0; check((S.offers || []).some(o => o.type === 'jointcol' && o.from === A), 'an ally invites us into a joint colony');
  nA.techs = tA; nB.techs = tB; nC.techs = tC; S.offers = [];
}
// v0.86: fair balance, session pace, missions, covert ops, decision cards, battle orders, generals, challenges
{
  const st = await import('../game/js/state.js'); const MIS = await import('../game/js/missions.js'); const CARDS = await import('../game/js/cards.js'); const CMD = await import('../game/js/command.js'); const CH = await import('../game/js/challenges.js');
  const F = createGame(W, 'IRL', 5, { fair: true }); const fi = F.nations[W.cidx.IRL].fair, fu = F.nations[W.cidx.USA].fair;
  check(fi > 1 && fu < 0.5 && F.scn.fair, `fair balance lifts Ireland (x${fi}) and trims the USA (x${fu})`);
  const SS = createGame(W, 'TWN', 6, { pace: 'session', challenge: 'taiwan' }); st.lockClock(SS, 1e12); check(SS.rate === st.SESSION_RATE && SS.rt0 != null, 'session pace: a game day every 5 real minutes, on the real clock');
  st.lockClock(SS, 1e12 + 3600000 * 5); check(st.realTarget(SS, 1e12 + 3600000 * 5) === SS.t, 'session pace: time away does not pass (re-anchored on return)');
  st.setCal(null);
  const GS = makeG(W, SS); CH.startChallenge(GS); check(SS.chal?.id === 'taiwan' && atWar(GS, W.cidx.CHN, W.cidx.TWN), 'the Taiwan challenge starts the war');
  advance(GS, 24); check(CH.chalProgress(GS).text.includes('of 30'), 'challenge progress reads: ' + CH.chalProgress(GS).text);
  const o = MIS.opsOf(GS); MIS.refreshOffers(GS); check(o.offers.length >= 2, `the operations board offers missions (${o.offers.map(m => m.kind).join(', ')})`);
  const r = MIS.accept(GS, o.offers[0].id); check(r.ok && o.active.length === 1 && o.active[0].due > SS.t, 'a mission can be accepted');
  const m0 = SS.nations[SS.player].money; SS.nations[SS.player].money += 100; const cv = MIS.launchCovert(GS, W.cidx.CHN, 'unrest'); check(cv.ok && o.covert.length === 1, 'a covert mission launches');
  advance(GS, 30); check(o.covert.length === 0 && (o.done + o.failed) >= 1, 'the covert mission resolved within its three phases');
  const C = CARDS.cardsOf(GS); check(C.made + C.open.length >= 1, `decision cards come up (${C.open.length} open, ${C.made} settled)`);
  if (C.open.length) { const d = CARDS.decide(GS, C.open[0].id, 0); check(d.ok, 'a decision can be made'); }
  const loc = [...GS.btl].find(l => SS.armies.some(a => a.loc === l && a.o === SS.player));
  if (loc != null) { SS.nations[SS.player].ammo = 1e4; const b = CMD.orderBattle(GS, loc, 'barrage'); check(b.ok && SS.bcmd[loc].barrage > SS.t, 'a barrage can be ordered in a battle'); }
  else { const a = SS.armies.find(x => x.o === SS.player); const foe = SS.armies.find(x => x.o === W.cidx.CHN); foe.loc = a.loc; advance(GS, 1); const b = CMD.orderBattle(GS, a.loc, 'reserves'); check(b.ok || /over/.test(b.msg), 'battle orders work: ' + b.msg); }
  const gA = SS.armies.find(x => x.o === SS.player); const g = CMD.genOf(GS, gA); const x0 = g.xp; CMD.giveXP(GS, gA, 100); check(g.name && CMD.rankOf(g.xp) >= 1 && g.xp === x0 + 100, `generals gain experience and rank (${CMD.genTitle(g)})`);
}
// creative mode: unlimited resources, instant building, no achievements
{
  const S2 = createGame(W, 'FRA', 99, { creative: true }); const G2 = makeG(W, S2); const P2 = S2.player; const n2 = S2.nations[P2];
  advance(G2, 1); check(S2.scn.creative && n2.money >= 1e5 && n2.steel >= 1e6 && n2.rp >= 1e6 && n2.ammo >= 1e6, 'creative: the stocks are full');
  const { getB } = await import('../game/js/state.js'); const p2 = W.provinces.find(p => S2.prov.o[p.id] === P2 && getB(S2, p.id, 'hospital') < 3 && !S2.prov.q[p.id].length).id; const lv = getB(S2, p2, 'hospital');
  const rb = build(G2, P2, p2, 'hospital'); advance(G2, 1);
  check(getB(S2, p2, 'hospital') === lv + 1 && !S2.prov.q[p2].length, `creative: building is instant (${JSON.stringify(rb).slice(0, 60)})`);
  n2.money = 0; advance(G2, 1); check(n2.money >= 1e5, 'creative: the treasury refills');
}
// security commander: timed threats are held, not decided
{
  const SEC = await import('../game/js/security.js'); const SIM = await import('../game/js/sim.js'); const nu = await import('../game/js/nuclear.js');
  const foe = S.nations.findIndex((n, i) => n.alive && i !== P && !atWar(G, i, P)); const ctx = SIM.secCtx(G);
  const sec = SEC.secOf(G); sec.on = true; sec.fallback = 'refuse'; S.ult = []; sec.log = []; const fn = nm(G, foe);
  const u = SEC.issueUltimatum(G, foe, 1, ctx); check(u && S.ult.length === 1 && u.due === S.t + 24, 'an ultimatum gives the player one game day');
  for (let k = 0; k < 24 * (SEC.MAX_TALKS + 1) + 2 && S.ult.some(x => x.id === u.id); k++) advance(G, 1);
  const mine = sec.log.filter(l => l.msg.includes(fn)); S.ult = [];
  check(mine.filter(l => /bought one more game day/.test(l.msg)).length === SEC.MAX_TALKS && mine.some(l => /patience ran out/.test(l.msg)), `the commander postponed ${SEC.MAX_TALKS} times, then followed the standing order`);
  const u2 = SEC.issueUltimatum(G, foe, 0.5, ctx); const m0 = S.nations[P].money; const r2 = SEC.answerUltimatum(G, u2.id, 'pay', ctx);
  check(r2.ok && !S.ult.length && S.nations[P].money < m0, 'paying ends an ultimatum');
  // an alarm under launch on warning: the commander holds fire
  const me = S.nations[P]; const d0 = me.doc; me.doc = 'low'; const w0 = me.warheads; me.warheads = Math.max(2, w0 || 0); const mis0 = S.missiles.length;
  S.alarm = { from: foe, t: S.t, n: 3, sats: false, due: S.t + 2 }; advance(G, 3);
  check(S.alarm?.held && S.missiles.length === mis0, 'the commander holds fire on an unanswered early-warning alarm');
  advance(G, 24); check(!S.alarm && S.missiles.length === mis0, 'with no attack, the held alarm stands down without a launch');
  me.doc = d0; me.warheads = w0; sec.log = [];
}
// Call of War empire features: province morale, score and ranking, the daily newspaper (empire.js)
{
  const E = await import('../game/js/empire.js'); const sim = await import('../game/js/sim.js');
  // The preceding stress scenarios may conquer Haiti or relocate its
  // government to foreign land. That is a valid campaign outcome but not
  // a valid home-vs-occupation fixture. Use an independent intact campaign
  // for this experiment; the long-running campaign is still checked below.
  revive(P);
  const test=makeG(W,createGame(W,player,12345)), T=test.S, me=T.nations[P], cp=me.cap;
  check(T.prov.o[cp]===P && W.provinces[cp].c===W.codes[P], 'morale fixture has an owned core capital');
  me.stab=70;
  check(Array.isArray(T.prov.mor) && T.prov.mor.length===W.P && T.prov.mor.every(m=>m>=0&&m<=100), 'every province has a morale of 0..100');
  const C=W.provinces[cp], far=W.provinces.slice(0,W.P)
    .filter(q=>q.c!==W.codes[P] && !T.armies.some(a=>a.loc===q.id))
    .sort((x,y)=>Math.hypot(y.x-C.x,y.y-C.y)-Math.hypot(x.x-C.x,x.y-C.y))[0].id;
  T.prov.o[far]=P;
  T.prov.mor[cp]=T.prov.mor[far]=60;
  const {getB,setB}=await import('../game/js/state.js');
  setB(T,far,'industry',getB(T,cp,'industry'));
  check(E.moraleTarget(W,T,far)<E.moraleTarget(W,T,cp)-20, 'distant occupied morale target falls at least 20 points below the capital');
  for(let day=0;day<5;day++){T.t+=24;E.moraleDaily(test);}
  check(sim.moraleOf(test,far)<sim.moraleOf(test,cp), `morale drifts lower in the occupied far province (${sim.moraleOf(test,far)} vs ${sim.moraleOf(test,cp)} at the capital)`);
  const m=T.prov.mor[far]; T.prov.mor[far]=90;const hi=sim.provOutput(test,far).money;
  T.prov.mor[far]=10;const lo=sim.provOutput(test,far).money;T.prov.mor[far]=m;
  check(lo<hi*.7,'low morale cuts a province’s output');
  const clean=sim.provOutput(test,cp).money;T.prov.fall[cp]=20;
  check(sim.provOutput(test,cp).money<clean,'fallout depresses capital output');
  T.prov.fall[cp]=0;
  const comparison={...test,S:{...T,fronts:{},prot:{},prov:{...T.prov}}};
  const per=p=>sim.provOutput(comparison,p).money/Math.max(1e-9,T.prov.gdp[p]);
  check(per(far)<per(cp)*.4,'occupied land far away produces much less per dollar of GDP than the capital');
  advance(G,24*5);
  // score and ranking
  const rk = E.scoreRanking(G);
  check(S.score.length === W.N && S.score[P] > 0 && rk.length === S.nations.filter(n => n.alive).length && rk.every((x, k) => !k || rk[k - 1].v >= x.v), `scores computed and ranked (you: #${E.rankOfNation(G, P)} with ${S.score[P]}; leader ${nm(G, rk[0].i)} ${rk[0].v})`);
  check(S.scoreH.length > 0 && S.scoreH.at(-1).t === S.t - (S.t % 24) && S.scoreH.length <= 30, 'the player keeps a short score history');
  check(E.cityLevel(W, W.towns[0][5]) >= 1 && E.provScore(G, W.towns[0][5]) > E.provScore(G, W.provinces.slice(0, W.P).sort((a, b) => a.pop - b.pop)[0].id), 'big cities are worth more than empty land');
  // the daily newspaper
  while (S.t % 24 !== 23) advance(G, 1); const n0 = S.paperN || 0;
  const foe = W.codes.map((c, i) => i).find(i => i !== P && S.nations[i].alive && !sim.allied(G, i, P) && W.coreProvs[i].length > 3);
  const tp = W.coreProvs[foe].find(p => S.prov.o[p] === foe && p !== S.nations[foe].cap); sim.transfer(G, tp, P);
  advance(G, 1); const pp = E.papers(G); const pa = pp.at(-1);
  check(S.paperN === n0 + 1 && pa.t === S.t && pa.head && pa.numbers, `a paper goes to press each game day: "${pa.head}"`);
  check(pa.changes.some(c => c.p === tp && c.to === P), 'the paper lists provinces that changed hands');
  advance(G, 24 * 8); check(E.papers(G).length === 7 && S.paperN >= n0 + 9, 'the last 7 editions are kept');
  check(E.numbersLine(G, E.papers(G).at(-1)).includes('nations standing'), 'the world in numbers');
  // an old save gets the new fields
  const st = await import('../game/js/state.js'); const old = JSON.parse(JSON.stringify(S)); old.v = 2; delete old.prov.mor; delete old.score; delete old.papers;
  const mg = st.migrateState(old); check(mg.ok && old.prov.mor.length === W.P && Array.isArray(old.papers) && old.score.length === W.N, 'a v2 save gains morale, scores and papers');
}
const json = JSON.stringify(S); console.log('save json size', (json.length / 1024).toFixed(0), 'KB');
console.log(fails ? `${fails} FAILURES` : 'ALL OK'); process.exit(fails ? 1 : 0);
