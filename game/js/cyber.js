// Cyber warfare (no DOM; runs in Node). DESIGN.md "Cyber warfare".
// Nations with cyber capabilities can attack another nation's networks, in war or in peace:
//  - grid:    power grid down: income −10% for 5 days
//  - finance: banks and markets hit: 2% of the treasury lost (up to $5B) and income −5% for 5 days
//  - comms:   military communications jammed: its forces fight at −15% for 3 days
//  - transport: rail and logistics systems scrambled: its supply costs +50% and armies move −20% for 4 days
// Success depends on the attacker's offense against the target's defense. Attacks may be traced back:
// attribution costs opinion (more in peacetime) and makes the news. Cyber defense comes from research
// (Cyber Defense, Hardened Networks) and from funding a defense effort.
import { addLog, addNews } from './state.js';
import { cyberBonus } from './devpath.js';
import { techFx } from './data.js';

export const ATTACKS = {
  grid:      { name: 'Power grid',  cost: 0.5, cd: 5, dur: 5, desc: 'Black out their grid: income −10% for 5 days' },
  finance:   { name: 'Banks',       cost: 0.4, cd: 5, dur: 5, desc: 'Hit their banks and markets: 2% of their treasury lost (up to $5B), income −5% for 5 days' },
  comms:     { name: 'Military comms', cost: 0.6, cd: 4, dur: 3, desc: 'Jam their command networks: their forces fight at −15% for 3 days' },
  transport: { name: 'Logistics',   cost: 0.4, cd: 4, dur: 4, desc: 'Scramble rail and logistics: their supply costs +50% and armies move −20% for 4 days' },
};
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const cy = G => (G.S.cyber ||= { fx: [], cd: {}, def: {} });
let emitFn = null; export function setCyberEmitter(f) { emitFn = f; }

export function offense(G, a) { return techFx(G.S.nations[a], 'cyo') + (G.hasT(a, 'cyber1') ? 0.6 : 0.2) + (G.hasT(a, 'cyber2') ? 1.2 : 0) + (G.hasT(a, 'cyber3') ? 1.2 : 0); }
export function defense(G, b) { return 0.5 + (G.hasT(b, 'cyber1') ? 0.6 : 0) + (G.hasT(b, 'cyd2') ? 1.0 : 0) + (G.hasT(b, 'cyber3') ? 0.3 : 0) + (cy(G).def[b] || 0) + cyberBonus(G, b) + techFx(G.S.nations[b], 'cyd'); }
export function chance(G, a, b) { const o = offense(G, a), d = defense(G, b); return Math.max(0.05, Math.min(0.9, 1.25 * o / (o + d))); }
const active = (G, b, k) => (G.S.cyber?.fx||[]).filter(f => f.b === b && f.k === k && f.until > G.S.t);

export function attackProblem(G, a, b, k) {
  const A = ATTACKS[k]; if (!A) return 'Unknown attack'; if (a === b) return 'That is you'; if (!G.S.nations[a]?.alive || !G.S.nations[b]?.alive) return 'Only a living government can do that';
  if (!G.hasT(a, 'cyber1')) return 'Needs Cyber Defense research (the foundation of a cyber force)';
  if (G.S.nations[a].money < A.cost) return `Needs $${A.cost}B`;
  const c = cy(G).cd[a + ':' + b + ':' + k]; if (c > G.S.t) return `Ready again in ${Math.ceil((c - G.S.t) / 24)} day(s)`;
  return null;
}
export function cyberAttack(G, a, b, k) {
  const why = attackProblem(G, a, b, k); if (why) return { ok: false, msg: why };
  const { S, W } = G; const A = ATTACKS[k]; const C = cy(G); S.nations[a].money -= A.cost; C.cd[a + ':' + b + ':' + k] = S.t + 24 * A.cd;
  const ok = G.rnd() < chance(G, a, b); let what = '';
  if (ok) {
    C.fx.push({ a, b, k, until: S.t + 24 * A.dur, t: S.t });
    if (k === 'finance') { const t = S.nations[b]; const lost = Math.min(5, Math.max(0, t.money) * 0.02); t.money -= lost; what = `$${lost.toFixed(2)}B wiped out; `; }
    what += A.desc.split(':')[1]?.trim() || '';
  }
  const traced = G.rnd() < (ok ? 0.35 : 0.6) * Math.min(1.5, defense(G, b) / 1.5);
  if (traced) {
    const peace = !G.atWar(a, b); S.op[b * W.N + a] = Math.max(-100, S.op[b * W.N + a] - (peace ? 20 : 8));
    addNews(S, { kind: 'cyber', a: b, b: a, head: `${nm(G, b)} blames ${nm(G, a)} for cyber attack`, text: `${nm(G, b)} says ${nm(G, a)} was behind ${ok ? 'an attack' : 'a failed attack'} on its ${A.name.toLowerCase()} systems.${peace ? ' The attack in peacetime has caused outrage.' : ''}` });
  }
  if (a === S.player) addLog(S, 'intel', `Cyber attack on ${nm(G, b)} (${A.name.toLowerCase()}): ${ok ? 'success — ' + what : 'repelled'}.${traced ? ' It was traced back to us.' : ''}`, { b });
  else if (b === S.player && ok) { addLog(S, 'intel', `Cyber attack on our ${A.name.toLowerCase()} systems${traced ? ` by ${nm(G, a)}` : ' (attacker unknown)'}: ${A.desc.split(':')[1]?.trim()}.`, { a: traced ? a : undefined }); emitFn?.(G, { type: 'cyber', a: traced ? a : null, k }); }
  return { ok: true, success: ok, traced, msg: `${A.name}: ${ok ? 'the attack got through' : 'their defenses held'}${traced ? ' — and it was traced to us' : ''}` };
}
export function fundDefense(G, a) { const n = G.S.nations[a]; if (n.money < 0.3) return { ok: false, msg: 'Needs $0.3B' }; n.money -= 0.3; const C = cy(G); C.def[a] = Math.min(1.5, (C.def[a] || 0) + 0.25); return { ok: true, msg: 'Cyber defenses reinforced' }; }

// effects on the target
export const cyberIncomeLoss = (G, b) => (active(G, b, 'grid').length ? 0.1 : 0) + (active(G, b, 'finance').length ? 0.05 : 0);
export const cyberFire = (G, b) => active(G, b, 'comms').length ? 0.85 : 1;
export const cyberSupply = (G, b) => active(G, b, 'transport').length ? 1.5 : 1;
export const cyberSpeed = (G, b) => active(G, b, 'transport').length ? 0.8 : 1;
export const effectsOn = (G, b) => cy(G).fx.filter(f => f.b === b && f.until > G.S.t);

// daily: expire effects, decay funded defense; the AI attacks enemies (and sometimes rivals in peacetime)
export function cyberDaily(G) {
  const { S, W } = G; const C = cy(G); C.fx = C.fx.filter(f => f.until > S.t);
  for (const k of Object.keys(C.def)) { C.def[k] = Math.max(0, C.def[k] - 0.02); if (!C.def[k]) delete C.def[k]; }
  for (const k of Object.keys(C.cd)) if (C.cd[k] <= S.t) delete C.cd[k];
  for (let a = 0; a < W.N; a++) {
    if (a === S.player || !S.nations[a].alive || !G.hasT(a, 'cyber1') || G.rnd() > 0.12) continue;
    const foes = W.codes.map((c, i) => i).filter(b => b !== a && S.nations[b].alive && (G.atWar(a, b) || (S.op[a * W.N + b] < -60 && G.hasT(a, 'cyber2') && G.rnd() < 0.3)));
    if (!foes.length) continue; const b = foes[Math.floor(G.rnd() * foes.length)];
    const ks = Object.keys(ATTACKS).filter(k => !attackProblem(G, a, b, k)); if (ks.length) cyberAttack(G, a, b, ks[Math.floor(G.rnd() * ks.length)]);
  }
}
