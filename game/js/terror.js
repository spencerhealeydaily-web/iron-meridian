// Internal security and terrorism (no DOM; runs in Node). ROADMAP_STATECRAFT.md Phase 24, DESIGN.md "Terrorism".
// - Terror groups (invented names) with a home base, cells in other countries, a motive (religious, nationalist or
//   ideological), and sometimes a state sponsor. Wars, occupations, strikes and proxies that turn feed them (blowback).
// - Domestic extremism grows from nationalism, intolerance, angry migration politics, economic pain and distrust.
// - Counter-terrorism: surveillance law (Laws and society), watch lists, border screening, special forces raids and
//   drone strikes abroad. It trades civil liberties for security, and abuses can surface later.
// - Attacks are turning points: public mood, values and the law book shift. A well-prepared government gets a
//   rally; an unprepared one gets the blame. They are prime moments for false flags (incidents.js).
import { addLog, addNews } from './state.js';
import { addIncident } from './incidents.js';

const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
// approval changes that last: publicApproval (government.js) adds g.amod, which fades about 10% a week
const bumpApproval = (g, d) => { if (!g) return; g.approval = clamp(g.approval + d); g.amod = Math.max(-40, Math.min(40, (g.amod || 0) + d)); };
const DAY = 24;
const T = G => G.S.terror;
const NAMES = { religious: ['Banner of the Faithful', 'The Pure Path', 'Covenant of the Sword', 'Heralds of the Last Day'], nationalist: ['Front for a Free Homeland', 'Mountain Liberation Army', 'The Sons of the Soil'], ideological: ['Black Dawn', 'The Iron Collective', 'Cell Zero'] };
export const MOTIVES = { religious: 'Religious', nationalist: 'Nationalist', ideological: 'Ideological' };
export const SIZES = { small: 'Small attack', major: 'Major attack', mass: 'Mass-casualty attack' };
const SURV = { limited: 0.05, broad: 0.22, total: 0.38 };

export function initTerror(G) {
  const { S, W } = G; if (S.terror) return false;
  const nat = S.nations.map(() => ({ watch: 0, screen: 0, abuse: 0, ext: 5, push: 0, cool: 0, last: null }));
  S.terror = { groups: [], nat, next: 1, attacks: [] };
  const alive = S.nations.map((n, i) => i).filter(i => S.nations[i].alive && bigEnough(G, i));
  const shaky = alive.filter(i => S.nations[i].tier >= 4).sort((a, b) => S.nations[a].stab - S.nations[b].stab);
  const mid = alive.filter(i => S.nations[i].tier === 3 || S.nations[i].tier === 4).sort((a, b) => S.nations[a].stab - S.nations[b].stab);
  const seed = [['religious', shaky[0]], ['religious', shaky[2]], ['nationalist', mid[3]], ['ideological', alive.filter(i => S.nations[i].tier <= 3)[7]]];
  for (const [motive, home] of seed) if (home != null) spawn(G, motive, home, true);
  return true;
}
const bigEnough = (G, i) => G.W.coreProvs[i].length >= 2 && (G.W.countries[G.W.codes[i]]?.pop || 0) > 1.5e6;
const fitMotive = (G, i, want) => want === 'religious' && (G.S.soc?.nat[i]?.val.rel ?? 50) < 45 ? 'nationalist' : want;
function spawn(G, motive, home, quiet) {
  const { S, W } = G; motive = fitMotive(G, home, motive); const K = T(G); const used = new Set(K.groups.map(g => g.name)); const name = NAMES[motive].find(x => !used.has(x)) || `${NAMES[motive][0]} (${nm(G, home)})`;
  // enemies: powerful nations the home resents, and whoever has done it harm
  const rich = S.nations.map((n, j) => j).filter(j => j !== home && S.nations[j].alive).sort((a, b) => (G._inc?.[b] || S.nations[b].money) - (G._inc?.[a] || S.nations[a].money));
  const foes = motive === 'ideological' ? [home, ...rich.filter(j => S.nations[j].gov?.regime === 'democracy').slice(0, 2)] : motive === 'nationalist' ? [home, ...(G.neighbors?.(home) || []).filter(j => G.op(home, j) < -10 || S.interv?.broke?.[home] === j).slice(0, 2)] : S.nations.map((n, j) => j).filter(j => j !== home && S.nations[j].alive && (G.op(home, j) < -15 || (S.interv?.broke?.[home] === j))).sort((a, b) => (G._inc?.[b] || 0) - (G._inc?.[a] || 0)).slice(0, 3);
  if (!foes.length) foes.push(rich[0]);
  const spon = S.nations.map((n, j) => j).find(j => j !== home && S.nations[j].alive && S.nations[j].gov && S.nations[j].gov.regime !== 'democracy' && foes.some(f => G.op(j, f) < -40) && G.rnd() < 0.5) ?? null;
  const g = { id: K.next++, name, motive, home, sponsor: spon, str: 20 + Math.round(G.rnd() * 20), cells: { [home]: 6 }, foes, leader: true, since: S.t };
  for (const f of foes) if (f !== home) g.cells[f] = G.rnd() < 0.6 ? 1 : 0;
  K.groups.push(g); if (!quiet) addNews(S, { kind: 'intel', a: home, head: `A new armed group emerges in ${nm(G, home)}: ${name}`, text: `${MOTIVES[motive]} militants announce themselves.${spon != null ? ` Intelligence services suspect ${nm(G, spon)} of backing them.` : ''}` });
  return g;
}
export const groups = G => T(G)?.groups || [];
export const ctOf = (G, i) => T(G)?.nat[i];
// how well a country is protected (0..0.85)
export function ctEff(G, i) {
  const x = ctOf(G, i); if (!x) return 0; const law = G.S.soc?.nat[i]?.laws.surveil; const g = G.S.nations[i].gov;
  const reach = 1.1 - G.S.nations[i].tier * 0.1; // a poor state can't watch everyone, whatever the law says
  return clamp(((SURV[law] ?? 0.15) + x.watch * 0.12 + x.screen * 0.06 + ((g?.agencies.domestic.comp ?? 0.5) - 0.4) * 0.4) * reach + (G.S.nations[i].tier <= 2 ? 0.08 : 0), 0, 0.85);
}
export function threat(G, i) { const K = T(G); if (!K) return 0; let t = K.nat[i].ext * 0.4; for (const g of K.groups) t += (g.cells[i] || 0) * g.str / 12; return Math.round(clamp(t * (1 - ctEff(G, i) * 0.6))); }

// ---- attacks ----
// a real-world attack reported in the news (realnews.js)
export function newsAttack(G, i, size) { if (!T(G) || !SIZES[size]) return false; attack(G, i, null, size, 'attackers named in real-world reports'); return true; }
function attack(G, i, g, size, label) {
  const { S, W } = G; const K = T(G); const n = S.nations[i]; const x = K.nat[i]; const gv = n.gov; const ct = ctEff(G, i); const mine = i === S.player;
  const deaths = size === 'small' ? 2 + Math.round(G.rnd() * 15) : size === 'major' ? 25 + Math.round(G.rnd() * 150) : 300 + Math.round(G.rnd() * 2500);
  const city = W.provinces[n.cap]?.city || W.provinces[n.cap]?.n || 'the capital'; const by = g ? g.name : label || 'domestic extremists';
  const sev = { small: 1, major: 2.5, mass: 6 }[size];
  n.stab = Math.max(0, n.stab - sev * 1.6); const v = S.soc?.nat[i]?.val; if (v) { v.natl = clamp(v.natl + sev * 0.8); v.tol = clamp(v.tol - sev * 0.8); v.trust = clamp(v.trust + (ct > 0.35 ? 0.5 : -1) * sev); }
  if (gv) { if (ct > 0.3 || gv.regime !== 'democracy') { bumpApproval(gv, ((size === 'small' ? 0 : sev * 1.5))); gv.blocs.security = clamp(gv.blocs.security + sev); } else { bumpApproval(gv, -(sev * 2)); gv.blocs.security = clamp(gv.blocs.security - sev); } }
  if (size !== 'small') { x.push = S.t + DAY * 60; x.pushLaw = { surveil: S.soc?.nat[i]?.laws.surveil, emergency: S.soc?.nat[i]?.laws.emergency }; x.pushSev = sev; }
  x.last = { t: S.t, by, size, deaths }; if (size !== 'small') x.shock = { until: S.t + DAY * (size === 'mass' ? 56 : 28), m: size === 'mass' ? 0.05 : 0.015 }; K.attacks.push({ t: S.t, i, by, size, deaths, g: g?.id ?? null }); if (K.attacks.length > 60) K.attacks.shift();
  addNews(S, { kind: 'war', a: i, head: `${size === 'mass' ? 'Massacre' : size === 'major' ? 'Bombing' : 'Attack'} in ${city}: ${deaths} dead`, text: `${g ? `${by}, a ${MOTIVES[g.motive].toLowerCase()} group based in ${nm(G, g.home)}, claimed it.` : label ? 'As reported in the real world.' : 'Police blame domestic extremists.'}` });
  if (mine) addLog(S, 'war', `${SIZES[size]} in ${city}: ${deaths} dead (${by}). ${size === 'small' ? '' : ct > 0.3 ? 'The country rallies behind the government. People will accept tougher laws for a while (Laws and society, Security tabs).' : 'People ask why the security services failed. They want tougher laws.'}`);
  // a turning point: and a moment for real and false accusations
  if (size !== 'small' && g) {
    if (g.sponsor != null && G.rnd() < 0.7) addIncident(G, { kind: 'terror', acc: g.sponsor, vic: i, truth: 'real', by: g.sponsor });
    else if (gv && G.rnd() < 0.25) { const foes = S.nations.map((m, j) => j).filter(j => j !== i && S.nations[j].alive && G.op(i, j) < -30); if (foes.length) { const k = Object.entries(gv.agencies).sort((a, b) => b[1].rogue - a[1].rogue)[0][0]; addIncident(G, { kind: 'terror', acc: foes[Math.floor(G.rnd() * foes.length)], vic: i, truth: G.rnd() < 0.5 ? 'rogue' : 'mistake', by: null, fac: k }); } }
  }
  // the AI tightens the law after a big attack
  if (!mine && size !== 'small' && G.rnd() < 0.5) { const x2 = S.soc?.nat[i]; if (x2 && x2.laws.surveil === 'limited') x2.laws.surveil = 'broad'; else if (x2 && x2.laws.surveil === 'broad' && gv?.regime !== 'democracy') x2.laws.surveil = 'total'; x.watch = Math.min(2, x.watch + 1); }
}

// ---- weekly ----
export function weeklyTerror(G, ctx = {}) {
  const { S, W } = G; const K = T(G); if (!K) return; const griev = S.interv?.griev || {};
  for (const g of [...K.groups]) {
    const home = S.nations[g.home];
    if (!home.alive) { K.groups.splice(K.groups.indexOf(g), 1); continue; }
    // grievances: the nations that harmed the home or the cause become targets; blowback makes the group grow
    for (const [a, v] of Object.entries(griev)) if (v > 20 && !g.foes.includes(+a) && +a !== g.home && G.rnd() < 0.1) g.foes.push(+a);
    const fuel = g.foes.reduce((t, f) => t + (griev[f] || 0), 0) / 60;
    g.str = clamp(g.str + 0.25 + (g.sponsor != null && S.nations[g.sponsor]?.alive ? 0.4 : 0) + fuel + (S.interv?.failed?.[g.home] ? 0.8 : 0) - home.stab / 120 - (g.leader ? 0 : 0.3) + (G.rnd() - 0.5) * 0.6);
    if (g.str < 3) { K.groups.splice(K.groups.indexOf(g), 1); addNews(S, { kind: 'intel', a: g.home, head: `${g.name} is finished`, text: 'Its last cells have been broken up or have given up.' }); continue; }
    if (!g.leader && G.rnd() < 0.03) g.leader = true;
    // cells spread to the countries it targets; screening slows them
    for (const f of g.foes) if (S.nations[f]?.alive && G.rnd() < g.str / 350 * (1 - K.nat[f].screen * 0.3) * (1 - ctEff(G, f) * 0.4)) g.cells[f] = Math.min(10, (g.cells[f] || 0) + 1);
    // attacks where it has cells
    for (const [k, c] of Object.entries(g.cells)) {
      const i = +k; if (!c || !S.nations[i]?.alive) continue; const ct = ctEff(G, i);
      if (G.rnd() < ct * 0.04 * c) { g.cells[i] = c - 1; if (i === S.player && G.rnd() < 0.4) addLog(S, 'diplo', `Police broke up a ${g.name} cell before it could strike.`); continue; } // a plot foiled
      const p = c * g.str / 2500 * (1 - ct) * (i === g.home ? 0.5 : 1);
      if (G.rnd() < p) { const r = G.rnd(); attack(G, i, g, r < 0.62 ? 'small' : r < 0.93 || g.str < 45 ? 'major' : 'mass'); }
    }
  }
  // failed states breed new groups
  for (const [k] of Object.entries(S.interv?.failed || {})) if (bigEnough(G, +k) && !K.groups.some(g => g.home === +k) && G.rnd() < 0.04) spawn(G, G.rnd() < 0.7 ? 'religious' : 'nationalist', +k);
  if (K.groups.length < 3 && G.rnd() < 0.05) { const cand = S.nations.map((n, j) => j).filter(j => S.nations[j].alive && S.nations[j].stab < 30 && bigEnough(G, j) && !K.groups.some(g => g.home === j)); if (cand.length) spawn(G, 'religious', cand[Math.floor(G.rnd() * cand.length)]); }
  for (let i = 0; i < W.N; i++) {
    const n = S.nations[i]; const x = K.nat[i]; if (!n.alive) continue;
    // domestic extremism
    const v = S.soc?.nat[i]?.val; const mood = S.migr?.nat?.[i]?.mood || 0; const gr = S.econ?.nat?.[i]?.growth ?? 0;
    const ec = S.econ?.nat?.[i]; const tgt = v ? Math.min(60, Math.max(0, (v.natl - 60) * 0.3 + (45 - v.tol) * 0.3 + mood * 5 + (gr < -0.01 ? 6 : 0) + (45 - v.trust) * 0.15 + (ec?.unemp > 10 ? 5 : 0) + Math.max(0, (ec?.ineq || 0) - 42) * 0.15 + (ec?.col > 25 ? 3 : 0))) : 5;
    x.ext = clamp(x.ext + (tgt - x.ext) * 0.05);
    if (G.rnd() < x.ext / 2600 * (1 - ctEff(G, i))) attack(G, i, null, G.rnd() < 0.85 ? 'small' : 'major');
    // the cost of watch lists and screening, and abuses that may surface later
    n.money -= (G._inc?.[i] || 0) * (x.watch + x.screen) * 0.02;
    const law = S.soc?.nat[i]?.laws.surveil; x.abuse += (law === 'total' ? 0.5 : law === 'broad' ? 0.2 : 0) + x.watch * 0.25;
    const free = (S.media?.nat[i]?.free ?? 50) / 100;
    if (x.abuse > 10 && G.rnd() < x.abuse / 700 * (0.3 + free)) {
      const g = n.gov; if (g) { bumpApproval(g, -(6)); g.blocs.media = clamp(g.blocs.media - 8); g.blocs.youth = clamp(g.blocs.youth - 5); g.legit = Math.max(0, g.legit - 3); } x.abuse *= 0.4;
      addNews(S, { kind: 'politics', a: i, head: `Leaked files reveal abuses by ${nm(G, i)}'s security services`, text: 'Innocent people on watch lists, warrantless spying on journalists and opponents.' });
      if (i === S.player) addLog(S, 'war', 'A scandal: leaked files reveal abuses of our surveillance powers and watch lists. Approval and the media turn against us.');
    }
    // after an attack people back tougher laws: tightening them now is popular
    if (x.push > S.t && x.pushLaw && i === S.player) { const L = S.soc?.nat[i]?.laws; if (L && (L.surveil !== x.pushLaw.surveil || L.emergency !== x.pushLaw.emergency)) { const g = n.gov; if (g) bumpApproval(g, (4 + x.pushSev)); x.pushLaw = null; addLog(S, 'diplo', 'The public backs the tougher security laws passed after the attack.'); } }
  }
}

// ---- counter-terrorism ----
export function setCT(G, i, k, v) { const x = ctOf(G, i); if (!['watch', 'screen'].includes(k)) return { ok: false, msg: 'No such setting' }; x[k] = Math.max(0, Math.min(2, +v)); return { ok: true }; }
const sofUnits = (G, i) => G.S.armies.reduce((s, a) => s + (a.o === i ? a.u.filter(u => u.t === 'sof').length : 0), 0);
export function raidProblem(G, i, gid, where) { const g = groups(G).find(x => x.id === gid); if (!g) return 'No such group'; if (!(g.cells[where] > 0)) return 'No known cells there'; if (!(sofUnits(G, i) || G.hasT(i, 'sof1'))) return 'Needs special forces (Special Forces research or units)'; if (ctOf(G, i).cool > G.S.t) return 'The teams are still recovering (14 days)'; return null; }
export function raid(G, i, gid, where) {
  const why = raidProblem(G, i, gid, where); if (why) return { ok: false, msg: why }; const { S } = G; const g = groups(G).find(x => x.id === gid); const x = ctOf(G, i); x.cool = S.t + DAY * 14;
  const abroad = where !== i && !G.allied(i, where) && G.op(where, i) < 40; if (abroad) { G.addOp(where, i, -15); }
  const p = clamp(0.45 + sofUnits(G, i) * 0.03 + (G.hasT(i, 'sof2') ? 0.15 : 0) - (abroad ? 0.1 : 0), 0.1, 0.9);
  if (G.rnd() < p) { g.cells[where] = Math.floor(g.cells[where] / 2); g.str = clamp(g.str - 8); let lead = ''; if (where === g.home && g.leader && G.rnd() < 0.35) { g.leader = false; g.str = clamp(g.str - 8); lead = ' Its leader was killed.'; }
    addNews(S, { kind: 'war', a: i, b: where, head: `${nm(G, i)} special forces raid ${g.name} in ${nm(G, where)}`, text: `Cells broken up.${lead}${abroad ? ` ${nm(G, where)} protests the violation of its sovereignty.` : ''}` }); return { ok: true, msg: `The raid succeeded: ${g.name}'s cells in ${nm(G, where)} are broken up.${lead}${abroad ? ` ${nm(G, where)} protests (opinion −15).` : ''}` }; }
  for (const a of S.armies) if (a.o === i) { const u = a.u.find(u => u.t === 'sof'); if (u) { u.hp -= 40; break; } } (S.interv ||= { occ: {}, nfz: {}, swift: [], frozen: {}, proxies: [], failed: {}, broke: {}, next: 1 }).griev = { ...(S.interv.griev || {}), [i]: (S.interv.griev?.[i] || 0) + 3 };
  return { ok: true, msg: `The raid failed: the cell was warned. Our teams took casualties.${abroad ? ` ${nm(G, where)} protests (opinion −15).` : ''}` };
}
export function droneProblem(G, i, gid) { const g = groups(G).find(x => x.id === gid); if (!g) return 'No such group'; if (!G.hasT(i, 'drone1')) return 'Needs Strike Drones research'; if (!g.leader) return 'Its leadership is already dead'; if (ctOf(G, i).cool > G.S.t) return 'Not ready (14 days)'; return null; }
export function droneStrike(G, i, gid) {
  const why = droneProblem(G, i, gid); if (why) return { ok: false, msg: why }; const { S } = G; const g = groups(G).find(x => x.id === gid); ctOf(G, i).cool = S.t + DAY * 14;
  const hit = G.rnd() < 0.55 + (G.hasT(i, 'drone2') ? 0.15 : 0); const civ = G.rnd() < 0.3;
  if (hit) { g.leader = false; g.str = clamp(g.str - 15); } if (civ) { G.addOp(g.home, i, -10); const I = (S.interv ||= { occ: {}, nfz: {}, swift: [], frozen: {}, proxies: [], failed: {}, broke: {}, next: 1 }); I.griev = I.griev || {}; I.griev[i] = (I.griev[i] || 0) + 8; }
  addNews(S, { kind: 'war', a: i, b: g.home, head: `Drone strike in ${nm(G, g.home)}`, text: `${hit ? `${g.name}'s leader is reported killed.` : 'The target escaped.'}${civ ? ' Civilians, including children, were among the dead.' : ''}` });
  return { ok: true, msg: `${hit ? `${g.name}'s leader is dead.` : 'The leader escaped.'}${civ ? ' Civilians were killed: anger in the region feeds recruitment.' : ''}` };
}
export function terrorStab(G, i) { const K = T(G); if (!K) return 0; const l = K.nat[i].last; return l && G.S.t - l.t < DAY * 30 ? -({ small: 1, major: 3, mass: 6 })[l.size] : 0; }
export function terrorBrief(G) {
  const { S } = G; const P = S.player; const K = T(G); if (!K) return []; const out = []; const th = threat(G, P);
  if (th > 25) { const g = K.groups.filter(g => g.cells[P]).sort((a, b) => b.str * b.cells[P] - a.str * a.cells[P])[0]; out.push({ cat: 'intel', conf: ctEff(G, P) > 0.4 ? 'moderate' : 'low', src: 'Domestic security', text: `Terror threat ${th >= 60 ? 'severe' : th >= 40 ? 'substantial' : 'moderate'}${g ? `: ${g.name} has cells here` : ': domestic extremists are active'} (Security tab).` }); }
  const x = K.nat[P]; if (x.push > S.t && x.pushLaw) out.push({ cat: 'home', conf: 'high', src: 'Pollsters', text: 'After the attack most people want tougher security laws. Passing them now is popular.' });
  return out;
}
