// Hands-on battle command and named generals (the player's side only).
// In a battle the player has up to CALLS orders: an artillery barrage (fire +50% for 3 game hours, uses
// munitions), committing reserves (damage taken -25% for 6 game hours, uses manpower), air support (fire +30% for
// 3 game hours, needs aircraft or an air base nearby, uses oil), and a fighting retreat (the armies pull back to the
// best neighbouring province we hold, losing 10% strength).
// Every army of the player has a general who gains experience in battle and from missions; each rank adds 5% to
// the army's fire and 3% to its toughness.
import { UNITS } from './data.js';
import { getB, addLog } from './state.js';
import { allied } from './sim.js';

export const CALLS = 3;
export const ORDERS = {
  barrage: { name: 'Artillery barrage', hours: 3, desc: 'Fire +50% for 3 game hours. Uses munitions.' },
  reserves: { name: 'Commit reserves', hours: 6, desc: 'Damage taken −25% for 6 game hours. Uses manpower.' },
  air: { name: 'Air support', hours: 3, desc: 'Fire +30% for 3 game hours. Needs aircraft or an air base nearby. Uses oil.' },
  retreat: { name: 'Fighting retreat', desc: 'Pull back to the best neighbouring province we hold (−10% strength).' },
};
export const RANKS = [['Brigadier', 0], ['Major General', 60], ['Lieutenant General', 180], ['General', 400], ['Field Marshal', 800]];
const FIRST = ['Alex', 'Morgan', 'Jordan', 'Casey', 'Riley', 'Taylor', 'Quinn', 'Avery', 'Rowan', 'Elena', 'Marco', 'Aisha', 'Hiro', 'Lena', 'Omar', 'Sofia', 'Ivan', 'Nadia', 'Tomas', 'Priya', 'Kenji', 'Amara', 'Lucas', 'Mei', 'Dmitri', 'Ines', 'Kofi', 'Freya', 'Mateo', 'Yara'];
const LAST = ['Hale', 'Varga', 'Okafor', 'Lindqvist', 'Moreau', 'Tanaka', 'Novak', 'Reyes', 'Kowalski', 'Haddad', 'Brennan', 'Sato', 'Ferreira', 'Mensah', 'Petrov', 'Castillo', 'Nakamura', 'Larsen', 'Duarte', 'Achebe', 'Romano', 'Kaplan', 'Osei', 'Vance', 'Albescu', 'Quist', 'Harlow', 'Iyer', 'Stroud', 'Fontaine'];

export const rankOf = xp => { let r = 0; for (let i = 0; i < RANKS.length; i++) if (xp >= RANKS[i][1]) r = i; return r; };
// Profiles are fiction generated from immutable formation identity; the preview
// never consumes RNG, creates a general or changes a save. Legacy names and XP
// are retained, with optional traits materialized only on actual appointment.
const named = a => `${FIRST[(a.id*7+a.o*3)%FIRST.length]} ${LAST[(a.id*11+a.o*5)%LAST.length]}`;
const hash = (a,salt) => (Math.imul((a.id+1)*137+(a.o+1)*17+salt,2654435761)>>>0)%101;
function specialty(a){
  const counts={armor:0,infantry:0,air:0,naval:0};
  for(const u of a.u){const c={hard:'armor',soft:'infantry',air:'air',naval:'naval'}[UNITS[u.t]?.cls];if(c)counts[c]++;}
  return Object.keys(counts).sort((a,b)=>counts[b]-counts[a]||a.localeCompare(b))[0];
}
export function commanderProfile(a){
  const g=a.gen||{},traits=g.traits||{competence:55+Math.floor(hash(a,7)*.4),aggression:20+Math.floor(hash(a,41)*.6),loyalty:60+Math.floor(hash(a,93)*.4),specialization:specialty(a)};
  const record=g.record||{completed:0,setbacks:0};
  return {name:g.name||named(a),xp:g.xp||0,traits:{...traits},record:{...record},reputation:Math.max(0,Math.min(100,50+5*record.completed-7*record.setbacks))};
}
export function genOf(G,a){
  if(!a.gen){G.S.genN=(G.S.genN||0)+1;a.gen={name:named(a),xp:0};}
  return a.gen;
}
export function commission(G,a){
  const g=genOf(G,a),p=commanderProfile(a);
  g.traits??=p.traits;g.record??=p.record;return commanderProfile(a);
}
const fitByOrder={blitz:{aggression:80,specialization:'armor'},attack:{aggression:65,specialization:'infantry'},encircle:{aggression:35,specialization:'infantry'},siege:{aggression:30,specialization:'infantry'},raid:{aggression:45,specialization:'infantry'},occupy:{aggression:20,specialization:'infantry'}};
export function commanderCandidates(list,kind){
  const fit=fitByOrder[kind]||{aggression:40,specialization:'infantry'};
  return list.filter(a=>a.u.length).map(a=>{
    const profile=commanderProfile(a),t=profile.traits,rank=rankOf(profile.xp);
    const manner=100-Math.abs(fit.aggression-t.aggression),match=t.specialization===fit.specialization;
    const score=Math.round(t.competence*.3+t.loyalty*.15+profile.reputation*.15+manner*.15+rank*2+(match?15:5));
    const reason=`${match?'Matching':'Cross-role'} ${t.specialization} specialty · ${rank?RANKS[rank][0]:'Junior'} rank · competence ${t.competence} · tempo fit ${manner} · loyalty ${t.loyalty} · reputation ${profile.reputation}`;
    return {army:a.id,title:genTitle(profile),score,reason,profile};
  }).sort((a,b)=>b.score-a.score||a.army-b.army);
}
export function appointCommander(G,units,kind,requested){
  const candidates=commanderCandidates(units,kind),chosen=requested==null?candidates[0]:candidates.find(c=>c.army===requested);
  if(!chosen)return null;
  commission(G,units.find(a=>a.id===chosen.army));
  return {...chosen,manual:requested!=null&&requested!==candidates[0].army};
}
export function commandOutcome(G,a,result){
  if(!a)return;
  const completed=result==='Province secured'||result.startsWith('Limited patrol complete');
  const setback=/No formations|No raid formations|Supply shortfall|Halted|route lost/.test(result);
  if(!completed&&!setback)return;
  commission(G,a);
  if(completed){a.gen.record.completed++;giveXP(G,a,5);}
  else a.gen.record.setbacks++;
}
export const genTitle = g => `${RANKS[rankOf(g.xp)][0]} ${g.name}`;
export function giveXP(G, a, x) {
  const g = genOf(G, a); const r0 = rankOf(g.xp); g.xp += x; const r1 = rankOf(g.xp);
  if (r1 > r0) { addLog(G.S, 'ops', `${g.name} is promoted to ${RANKS[r1][0]}.`, { p: a.loc }); return `${g.name} promoted to ${RANKS[r1][0]}`; }
  return `+${x} experience for ${g.name}`;
}

const cmd = (G, loc) => (G.S.bcmd ||= {})[loc];
// fire and toughness multipliers used by combat (sim.js)
export function cmdFire(G, A, loc) {
  const S = G.S; if (A.o !== S.player) return 1; let f = 1 + 0.05 * (A.gen ? rankOf(A.gen.xp) : 0);
  const c = cmd(G, loc); if (c) { if (c.barrage > S.t) f *= 1.5; if (c.air > S.t) f *= 1.3; } return f;
}
export function cmdGuard(G, B, loc) {
  const S = G.S; if (B.o !== S.player) return 1; let g = 1 + 0.03 * (B.gen ? rankOf(B.gen.xp) : 0);
  const c = cmd(G, loc); if (c && c.reserves > S.t) g *= 1 / 0.75; return g;
}

// a battle the player is in, as the panel shows it
export function battleInfo(G, loc) {
  const { S } = G; const P = S.player; const here = S.armies.filter(a => a.loc === loc);
  const pow = l => l.reduce((t, a) => t + a.u.reduce((s, u) => s + u.hp * (UNITS[u.t].atk.reduce((x, y) => x + y, 0) + 1), 0), 0);
  const mine = here.filter(a => a.o === P || allied(G, a.o, P)), them = here.filter(a => !mine.includes(a));
  const c = cmd(G, loc) || {};
  return { loc, mine, them, us: pow(mine), foe: pow(them), calls: CALLS - (c.used || 0), c };
}

export function canAir(G, loc) {
  const { S, W } = G; const P = S.player;
  if (S.armies.some(a => a.o === P && a.loc === loc && a.u.some(u => UNITS[u.t].cls === 'air'))) return true;
  const near = [loc, ...(W.provinces[loc]?.nb || [])]; return near.some(p => p < W.P && S.prov.o[p] === P && getB(S, p, 'airbase') > 0);
}

export function orderBattle(G, loc, kind) {
  const { S, W } = G; const P = S.player; const n = S.nations[P];
  if (!G.btl.has(loc)) return { ok: false, msg: 'That battle is over' };
  const mine = S.armies.filter(a => a.loc === loc && a.o === P); if (!mine.length) return { ok: false, msg: 'None of our armies are in that battle' };
  const c = ((S.bcmd ||= {})[loc] ||= { used: 0 }); if ((c.used || 0) >= CALLS) return { ok: false, msg: `No orders left in this battle (${CALLS} per battle)` };
  const size = mine.reduce((t, a) => t + a.u.length, 0);
  if (kind === 'barrage') { const need = Math.max(5, size * 1.5); if ((n.ammo ?? 0) < need) return { ok: false, msg: 'Not enough munitions' }; n.ammo -= need; c.barrage = S.t + ORDERS.barrage.hours; }
  else if (kind === 'reserves') { const need = Math.max(2, size * 0.5); if (n.manpower < need) return { ok: false, msg: 'Not enough manpower' }; n.manpower -= need; c.reserves = S.t + ORDERS.reserves.hours; }
  else if (kind === 'air') { if (!canAir(G, loc)) return { ok: false, msg: 'No aircraft here and no air base next door' }; const need = Math.max(3, size); if (n.oil < need) return { ok: false, msg: 'Not enough oil' }; n.oil -= need; c.air = S.t + ORDERS.air.hours; }
  else if (kind === 'retreat') {
    const opts = (W.provinces[loc]?.nb || []).filter(p => p < W.P && S.prov.o[p] === P && !G.btl.has(p));
    if (!opts.length) return { ok: false, msg: 'Nowhere safe to fall back to' };
    const to = opts.sort((a, b) => S.armies.filter(x => x.loc === b && x.o === P).length - S.armies.filter(x => x.loc === a && x.o === P).length)[0];
    for (const a of mine) { a.loc = to; a.path = []; a.prog = 0; for (const u of a.u) u.hp *= 0.9; }
    c.used = (c.used || 0) + 1; addLog(S, 'battle', `Our armies fall back from ${W.provinces[loc].n} to ${W.provinces[to].n}.`, { p: to });
    return { ok: true, msg: `Fell back to ${W.provinces[to].n}.` };
  } else return { ok: false, msg: 'Unknown order' };
  c.used = (c.used || 0) + 1;
  return { ok: true, msg: `${ORDERS[kind].name} ordered at ${W.provinces[loc].n}. ${CALLS - c.used} order${CALLS - c.used === 1 ? '' : 's'} left here.` };
}

// after each combat hour: experience, wins and losses, and tidying finished battles
export function commandTick(G, prev, now) {
  const { S } = G; const P = S.player; S.stats ||= {}; const mine = (G._myBtl ||= new Set());
  for (const loc of now) for (const a of S.armies) if (a.loc === loc && a.o === P) { genOf(G, a).xp += 1; mine.add(loc); }
  for (const loc of prev) if (!now.has(loc)) {
    if (S.bcmd) delete S.bcmd[loc]; if (!mine.has(loc)) continue; mine.delete(loc);
    const ours = S.armies.filter(a => a.loc === loc && a.o === P);
    if (ours.length) { S.stats.won = (S.stats.won || 0) + 1; for (const a of ours) giveXP(G, a, 15); }
    else S.stats.lostB = (S.stats.lostB || 0) + 1;
  }
}
