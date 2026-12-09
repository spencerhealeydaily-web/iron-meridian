// Media, propaganda and information war (no DOM; runs in Node). ROADMAP_STATECRAFT.md Phase 21, DESIGN.md "Media".
// - Each nation has a media landscape: press freedom, state media, how outlets are licensed (free, pressured or
//   controlled), social platforms (open, throttled or banned) and public trust in the media.
// - Themes in news and entertainment (patriotism, faith, family values, tolerance, progress, an enemy image) slowly move
//   the society's values (society.js), more where the state reaches further. Heavy-handed propaganda erodes trust.
// - Campaigns: rally the country for a war against a named enemy, calm it, or blame outsiders.
// - Abroad: foreign-language broadcasting, covert influence campaigns that destabilise a rival, and election
//   interference. They can be exposed, and a counter-disinformation agency makes that likelier.
// - War support: how the public sees each war. In a democracy a war without support wears the country down faster.
import { addLog, addNews } from './state.js';

export const LICENSE = { free: 'Free press', pressured: 'Pressured owners', controlled: 'State-controlled' };
export const PLATFORMS = { open: 'Open', throttled: 'Throttled', banned: 'Foreign platforms banned' };
export const THEMES = {
  patriotism: { name: 'Patriotism', d: { natl: 2 } }, faith: { name: 'Faith', d: { rel: 2 } }, family: { name: 'Traditional family', d: { prog: -2 } },
  tolerance: { name: 'Tolerance', d: { tol: 2, prog: 0.5 } }, progress: { name: 'Progressive values', d: { prog: 2 } }, enemy: { name: 'An enemy image', d: { natl: 1, tol: -1 } },
};
export const CAMPAIGNS = { war: 'Rally for war against an enemy', calm: 'Calm the country', blame: 'Blame outsiders' };
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
const M = G => G.S.media;
const FREE0 = { NOR: 95, FIN: 92, SWE: 90, DNK: 90, NLD: 88, IRL: 85, CHE: 85, DEU: 82, CAN: 80, NZL: 85, GBR: 75, FRA: 72, AUS: 75, USA: 70, JPN: 65, KOR: 68, ITA: 62, ESP: 70, ISR: 55, IND: 35, TUR: 25, RUS: 12, CHN: 5, PRK: 1, IRN: 8, SAU: 10, EGY: 15, VEN: 18, CUB: 8, BLR: 10, MEX: 40, BRA: 55, HUN: 45, POL: 60 };
const BANNED = ['CHN', 'PRK', 'IRN', 'TKM']; const THROTTLED = ['RUS', 'BLR', 'TUR', 'PAK', 'VNM', 'SAU', 'EGY', 'MMR'];

export function initMedia(G) {
  const { S, W } = G; if (S.media) return false;
  const nat = S.nations.map((n, i) => {
    const c = W.codes[i]; const reg = n.gov?.regime || 'hybrid'; const free = FREE0[c] ?? ({ democracy: 72, hybrid: 38, autocracy: 15, theocracy: 12, junta: 18 })[reg];
    const lic = free > 60 ? 'free' : free > 28 ? 'pressured' : 'controlled';
    return { free, state: free > 60 ? 0 : 1, lic, plat: BANNED.includes(c) ? 'banned' : THROTTLED.includes(c) ? 'throttled' : 'open', themes: lic === 'controlled' ? ['patriotism'] : [], enemy: null, camp: null, bcast: ['USA', 'GBR', 'RUS', 'CHN', 'FRA', 'DEU', 'QAT', 'IRN', 'TUR'].includes(c) ? 1 : 0, ops: [], counter: free > 60 ? 1 : 0, trust: clamp(S.soc?.nat[i]?.val.trust ?? 50), exposed: 0 };
  });
  S.media = { nat }; return true;
}
export const mediaOf = (G, i) => M(G)?.nat[i];
// how far the state's messaging reaches into homes (0.2..1.2)
export function reach(G, i) { const m = mediaOf(G, i); if (!m) return 0; return Math.min(1.2, 0.2 + 0.25 * m.state + ({ free: 0, pressured: 0.2, controlled: 0.45 })[m.lic] + ({ open: 0, throttled: 0.1, banned: 0.2 })[m.plat]); }
// yearly drift of the society's values from the media (used by society.js)
export function mediaDrift(G, i) {
  const m = mediaOf(G, i); if (!m) return {}; const r = reach(G, i); const out = {};
  for (const t of m.themes) for (const [k, d] of Object.entries(THEMES[t]?.d || {})) out[k] = (out[k] || 0) + d * r;
  out.trust = (m.lic === 'controlled' && m.themes.length >= 2 ? -1.5 : 0) + (m.free > 70 ? 0.3 : 0) - (m.camp ? 0.8 : 0);
  return out;
}

// ---- war support ----
export function warSupport(G, i, e) {
  const { S } = G; const m = mediaOf(G, i); const n = S.nations[i]; const v = S.soc?.nat[i]?.val; if (!m) return 50;
  const w = S.wars.find(x => (x[0] === i && x[1] === e) || (x[0] === e && x[1] === i)); const defending = w && w[1] === i;
  let s = 50 + (defending ? 22 : 0) + (m.enemy === e && m.themes.includes('enemy') ? 12 : 0) + (m.camp?.k === 'war' && m.camp.target === e && m.camp.until > S.t ? 20 : 0) + ((v?.natl ?? 50) - 50) / 3 - (n.ww || 0) * 0.5 - (m.free > 60 ? (n.ww || 0) * 0.2 : 0);
  if (m.lic === 'controlled') s += 10; // little dissent gets aired
  return Math.round(clamp(s));
}
// war weariness grows faster when a war has little support (democracies and hybrids; autocrats can ignore it)
export function wearSupport(G, i) {
  const n = G.S.nations[i]; const reg = n.gov?.regime; if (reg !== 'democracy' && reg !== 'hybrid') return 1;
  const foes = G.S.wars.filter(w => w[0] === i || w[1] === i).map(w => w[0] === i ? w[1] : w[0]); if (!foes.length) return 1;
  const avg = foes.reduce((t, e) => t + warSupport(G, i, e), 0) / foes.length; return 1.5 - avg / 100;
}

// ---- weekly ----
export function weeklyMedia(G) {
  const { S, W } = G; const K = M(G); if (!K) return;
  for (let i = 0; i < W.N; i++) {
    const n = S.nations[i]; const m = K.nat[i]; if (!n.alive || !m) continue; const g = n.gov; const inc = (G._inc?.[i] || 0) * 7;
    m.trust = clamp(m.trust + mediaDrift(G, i).trust / 52 * 4);
    // the law book shapes the press: censorship and total surveillance chill it, protected speech frees it; slowly
    { const L = S.soc?.nat[i]?.laws; if (L) { const want = 50 + (L.speech === 'free' ? 30 : L.speech === 'censored' ? -30 : 0) + (L.surveil === 'total' ? -12 : L.surveil === 'limited' ? 6 : 0) - ['free', 'pressured', 'controlled'].indexOf(m.lic) * 15; m.free = clamp(m.free + (want - m.free) * 0.01); } }
    n.money -= inc * (0.0015 * m.state + 0.001 * m.bcast + 0.001 * m.counter);
    if (g) { g.blocs.media = clamp(g.blocs.media + (m.free - 50) / 400); if (m.plat === 'banned') g.blocs.youth = clamp(g.blocs.youth - 0.2); }
    if (m.plat === 'banned') n.rp = Math.max(0, n.rp - 0.05);
    if (m.camp && m.camp.until <= S.t) m.camp = null;
    if (m.camp?.k === 'calm') n.stab = Math.min(100, n.stab + 0.4);
    // broadcasting abroad: publics with open platforms warm a little
    if (m.bcast) for (let j = 0; j < W.N; j++) if (j !== i && K.nat[j]?.plat === 'open' && G.rnd() < 0.05 * m.bcast) G.addOp?.(j, i, 1);
    // covert operations against other nations
    for (const op of [...m.ops]) {
      if (op.until <= S.t || !S.nations[op.t]?.alive) { m.ops.splice(m.ops.indexOf(op), 1); continue; }
      const tm = K.nat[op.t]; const shield = 1 - 0.3 * (tm?.counter || 0); const tn = S.nations[op.t]; const platF = ({ open: 1, throttled: 0.6, banned: 0.25 })[tm?.plat || 'open'];
      if (op.k === 'influence') { tn.stab = Math.max(0, tn.stab - 0.5 * shield * platF); if (tm) tm.trust = clamp(tm.trust - 0.6 * shield * platF); if (tn.gov) tn.gov.blocs.youth = clamp(tn.gov.blocs.youth - 0.4 * shield * platF); }
      const expose = 0.02 + 0.04 * (tm?.counter || 0) + (op.k === 'election' ? 0.02 : 0);
      if (G.rnd() < expose) { exposeOp(G, i, op); m.ops.splice(m.ops.indexOf(op), 1); }
    }
  }
  aiMedia(G);
}
function exposeOp(G, a, op) {
  const { S } = G; G.addOp?.(op.t, a, -30); for (let j = 0; j < G.W.N; j++) if (j !== a && j !== op.t && S.nations[j].gov?.regime === 'democracy') G.addOp?.(j, a, -3);
  if (S.nations[op.t].meddle?.by === a) S.nations[op.t].meddle = null; mediaOf(G, a).exposed++;
  addNews(S, { kind: 'intel', a, b: op.t, head: `${nm(G, op.t)} exposes ${nm(G, a)}'s ${op.k === 'election' ? 'election interference' : 'influence campaign'}`, text: `Fake accounts, paid influencers and planted stories traced back to ${nm(G, a)}.` });
  if (a === S.player) addLog(S, 'war', `Our ${op.k === 'election' ? 'election interference' : 'influence campaign'} in ${nm(G, op.t)} has been exposed: their opinion of us −30.`);
  if (op.t === S.player) addLog(S, 'war', `We exposed a ${nm(G, a)} ${op.k === 'election' ? 'plot to sway our election' : 'disinformation campaign'} against us.`);
}
function aiMedia(G) {
  const { S, W } = G; const K = M(G);
  for (let i = 0; i < W.N; i++) {
    const n = S.nations[i]; if (!n.alive || i === S.player) continue; const m = K.nat[i];
    if (m.exposed === 0 && (n.lead?.type === 'hawk' || n.lead?.type === 'opportunist') && m.lic !== 'free' && G.rnd() < 0.01) {
      const rivals = []; for (let j = 0; j < W.N; j++) if (j !== i && S.nations[j].alive && G.op(i, j) < -35 && S.nations[j].gov?.regime === 'democracy') rivals.push(j);
      const t = rivals[Math.floor(G.rnd() * rivals.length)]; if (t != null && !m.ops.some(o => o.t === t)) m.ops.push({ t, k: 'influence', until: S.t + 24 * 120 });
    }
    // a war a government is losing gets a rally campaign
    if (S.wars.some(w => w[0] === i || w[1] === i) && !m.camp && m.lic !== 'free' && G.rnd() < 0.05) { const w = S.wars.find(x => x[0] === i || x[1] === i); m.camp = { k: 'war', target: w[0] === i ? w[1] : w[0], until: S.t + 24 * 60 }; }
  }
}

// ---- levers ----
export function setMedia(G, i, k, v) {
  const { S, W } = G; const m = mediaOf(G, i); const g = S.nations[i].gov; const was = m[k];
  if (k === 'lic' && LICENSE[v] && v !== was) {
    const d = ['free', 'pressured', 'controlled'].indexOf(v) - ['free', 'pressured', 'controlled'].indexOf(was); m.lic = v; m.free = clamp(m.free - d * 25); m.trust = clamp(m.trust - Math.max(0, d) * 8);
    if (g) { g.blocs.media = clamp(g.blocs.media - d * 12); g.blocs.security = clamp(g.blocs.security + d * 4); g.blocs.youth = clamp(g.blocs.youth - d * 4); }
    if (d > 0) for (let j = 0; j < W.N; j++) if (j !== i && S.nations[j].gov?.regime === 'democracy') G.addOp?.(j, i, -2 * d);
    return { ok: true, msg: `${LICENSE[v]}: press freedom ${d > 0 ? 'falls' : 'rises'} to ${Math.round(m.free)}.` };
  }
  if (k === 'plat' && PLATFORMS[v] && v !== was) { const d = ['open', 'throttled', 'banned'].indexOf(v) - ['open', 'throttled', 'banned'].indexOf(was); m.plat = v; if (g) { g.blocs.youth = clamp(g.blocs.youth - d * 6); g.blocs.business = clamp(g.blocs.business - d * 2); g.blocs.security = clamp(g.blocs.security + d * 3); } return { ok: true, msg: `Social platforms: ${PLATFORMS[v].toLowerCase()}.` }; }
  if (['state', 'bcast', 'counter'].includes(k)) { m[k] = Math.max(0, Math.min(2, +v)); return { ok: true }; }
  if (k === 'theme') { const t = v; if (!THEMES[t]) return { ok: false, msg: 'No such theme' }; if (m.themes.includes(t)) m.themes = m.themes.filter(x => x !== t); else { if (m.themes.length >= 2) return { ok: false, msg: 'Two themes at a time: drop one first' }; m.themes.push(t); } return { ok: true }; }
  if (k === 'enemy') { m.enemy = v == null || v === '' ? null : +v; return { ok: true }; }
  return { ok: false, msg: 'Nothing changed' };
}
export function campaign(G, i, k, target) {
  const { S } = G; const m = mediaOf(G, i); const n = S.nations[i]; const g = n.gov; if (!CAMPAIGNS[k]) return { ok: false, msg: 'No such campaign' };
  if (m.camp && m.camp.until > S.t) return { ok: false, msg: 'A campaign is already running' }; const cost = Math.max(0.2, (G._inc?.[i] || 1) * 1.5); if (n.money < cost) return { ok: false, msg: `Needs $${cost.toFixed(1)}B` };
  if (k === 'war' && (target == null || target === i)) return { ok: false, msg: 'Name the enemy' };
  n.money -= cost; m.camp = { k, target: k === 'war' ? target : null, until: S.t + 24 * 60 }; m.trust = clamp(m.trust - 3);
  if (k === 'blame') { const v = S.soc?.nat[i]?.val; if (v) { v.natl = clamp(v.natl + 2); v.tol = clamp(v.tol - 3); } if (g) { g.approval = clamp(g.approval + 4); g.blocs.regions = clamp(g.blocs.regions + 3); } for (let j = 0; j < G.W.N; j++) if (j !== i && S.nations[j].gov?.regime === 'democracy') G.addOp?.(j, i, -1); }
  if (k === 'war') G.addOp?.(target, i, -8);
  return { ok: true, msg: `${CAMPAIGNS[k]}: 60 days ($${cost.toFixed(1)}B).${k === 'war' ? ` Support for a war with ${nm(G, target)} rises.` : k === 'calm' ? ' Stability creeps up.' : ' Approval rises; tolerance falls.'}` };
}
export function opProblem(G, a, t, k) {
  const { S } = G; const m = mediaOf(G, a); if (a === t) return 'That is you'; if (m.ops.some(o => o.t === t && o.k === k)) return 'Already running there';
  if (k === 'election') { const tn = S.nations[t]; const holds = tn.gov?.regime === 'democracy' || tn.gov?.regime === 'hybrid'; if (!holds || tn.lead?.elect == null) return `${nm(G, t)} holds no real elections`; if (tn.lead.elect - S.t > 24 * 240) return 'Their next election is too far off (within 240 days)'; }
  const cost = k === 'election' ? 3 : 1.5; if (S.nations[a].money < cost) return `Needs $${cost}B`; return null;
}
export function covertOp(G, a, t, k, want) {
  const why = opProblem(G, a, t, k); if (why) return { ok: false, msg: why }; const { S } = G;
  S.nations[a].money -= k === 'election' ? 3 : 1.5; mediaOf(G, a).ops.push({ t, k, until: S.t + 24 * (k === 'election' ? 240 : 120), want });
  if (k === 'election') S.nations[t].meddle = { by: a, want: want === 'keep' ? 'keep' : 'oust', until: S.t + 24 * 240 };
  return { ok: true, msg: k === 'election' ? `Covert campaign to ${want === 'keep' ? 'keep' : 'unseat'} ${nm(G, t)}'s government at its next election. It may be exposed.` : `Influence campaign in ${nm(G, t)} for four months: fake accounts and planted stories sap their stability and trust. It may be exposed.` };
}
// how foreign meddling shifts an election: +/- to the incumbent's chance
export function meddleShift(G, t) { const md = G.S.nations[t].meddle; if (!md || md.until <= G.S.t) return 0; const shield = 1 - 0.3 * (mediaOf(G, t)?.counter || 0); return (md.want === 'keep' ? 0.12 : -0.12) * shield; }
export function mediaBrief(G) {
  const { S } = G; const P = S.player; const m = mediaOf(G, P); if (!m) return []; const out = [];
  for (const w of S.wars.filter(x => x[0] === P || x[1] === P)) { const e = w[0] === P ? w[1] : w[0]; const s = warSupport(G, P, e); if (s < 45) out.push({ cat: 'home', conf: 'moderate', src: 'Pollsters', text: `Only ${s}% back the war with ${nm(G, e)}.${S.nations[P].gov?.regime === 'democracy' ? ' Without support, war weariness grows faster.' : ''}` }); }
  if (m.trust < 30) out.push({ cat: 'home', conf: 'moderate', src: 'Pollsters', text: `Trust in the media is down to ${Math.round(m.trust)}%. Messages land less well.` });
  return out;
}
