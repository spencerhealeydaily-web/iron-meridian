// Laws, society and religion (no DOM; runs in Node). ROADMAP_STATECRAFT.md Phases 19 and 20, DESIGN.md "Laws and society".
// - Society: six slow value axes per nation (religiosity, progressive vs traditional, individualism, trust in
//   institutions, nationalism, tolerance of outsiders), seeded from regional survey-style patterns. They drift a little
//   each year with education, prosperity, migration, the media (media.js) and the law itself.
// - The law book: economic, social and family, rights and security laws, each with options. A law far from what the
//   society believes costs approval with the blocs that disagree; abroad, like-minded nations warm and opposed ones cool.
//   The game takes no side: it rewards matching or patiently shaping your society, whatever direction you choose.
// - Passage depends on the regime: a democracy's legislature votes (and may refuse), courts can strike down laws that
//   curb rights (unless packed); a hybrid regime's parliament mostly obliges; autocrats rule by decree.
// - Emergency powers calm the streets but cost legitimacy the longer they last.
// - Religion: a state religion, official secularism or neutrality; funding religious institutions; co-religionists abroad.
// - Social movements rise from grievances (labour, religious revival, youth protest, nationalism, separatism). Grant what
//   they want, co-opt their leaders or suppress them.
import { addLog, addNews } from './state.js';

export const AXES = { rel: 'Religiosity', prog: 'Progressive vs traditional', ind: 'Individualism', trust: 'Trust in institutions', natl: 'Nationalism', tol: 'Tolerance of outsiders' };
const REGION = {
  'Northern Europe': [25, 75, 70, 62, 40, 70], 'Western Europe': [30, 72, 68, 58, 42, 66], 'Southern Europe': [48, 60, 55, 42, 50, 58], 'Eastern Europe': [52, 38, 45, 35, 65, 42],
  'Northern America': [50, 60, 82, 45, 60, 65], 'Central America': [75, 38, 45, 30, 55, 52], 'South America': [70, 45, 48, 30, 55, 56], Caribbean: [75, 40, 45, 32, 55, 52],
  'Northern Africa': [88, 15, 30, 40, 70, 30], 'Western Asia': [82, 20, 32, 42, 72, 32], 'Southern Asia': [85, 25, 35, 45, 70, 35], 'Central Asia': [60, 28, 38, 45, 70, 38],
  'Eastern Asia': [25, 42, 42, 58, 68, 38], 'South-Eastern Asia': [75, 30, 35, 50, 62, 45], 'Western Africa': [88, 18, 35, 40, 55, 42], 'Eastern Africa': [86, 20, 35, 42, 55, 42],
  'Middle Africa': [85, 20, 35, 35, 55, 42], 'Southern Africa': [80, 35, 45, 35, 55, 48], 'Australia and New Zealand': [30, 72, 72, 60, 45, 72], Melanesia: [85, 25, 35, 40, 55, 45], Micronesia: [85, 30, 35, 45, 50, 50], Polynesia: [88, 30, 35, 45, 50, 50],
};
const OVERRIDE = { USA: [55, 55, 85, 40, 65, 60], CAN: [35, 70, 72, 60, 45, 75], RUS: [40, 25, 40, 40, 78, 35], CHN: [15, 35, 35, 66, 78, 32], JPN: [20, 55, 50, 45, 45, 40], KOR: [35, 50, 50, 40, 55, 40],
  IRN: [80, 25, 35, 30, 70, 30], ISR: [60, 50, 55, 45, 75, 40], TUR: [70, 30, 40, 40, 78, 35], IND: [85, 28, 35, 55, 75, 38], POL: [70, 38, 50, 38, 65, 40], HUN: [45, 35, 45, 40, 70, 30],
  SAU: [92, 15, 30, 55, 75, 25], ARE: [80, 25, 35, 70, 65, 55], BRA: [75, 45, 48, 28, 50, 58], MEX: [75, 42, 45, 28, 60, 52], NLD: [20, 80, 75, 65, 40, 72], SWE: [15, 85, 80, 70, 35, 75], DEU: [30, 72, 68, 62, 38, 65], FRA: [28, 70, 68, 45, 50, 60], GBR: [30, 72, 72, 52, 50, 68], ITA: [55, 58, 55, 38, 52, 55], ESP: [40, 70, 60, 40, 48, 65], UKR: [60, 40, 45, 35, 78, 45], AFG: [97, 5, 25, 30, 65, 20], VNM: [25, 35, 40, 60, 70, 40], PHL: [92, 30, 40, 50, 60, 55], IDN: [93, 20, 35, 55, 65, 40], NGA: [95, 15, 35, 35, 55, 40], ZAF: [80, 45, 45, 30, 50, 50], CUB: [35, 45, 30, 50, 70, 45], PRK: [10, 20, 10, 80, 95, 10] };
export const RELIGIONS = { christian: 'Christianity', muslim: 'Islam', hindu: 'Hinduism', buddhist: 'Buddhism', jewish: 'Judaism', secular: 'Largely secular', folk: 'Folk and traditional faiths' };
const REL = { 'Northern Africa': 'muslim', 'Western Asia': 'muslim', 'Central Asia': 'muslim', 'Southern Asia': 'muslim', 'South-Eastern Asia': 'buddhist', 'Eastern Asia': 'secular' };
const REL_CODE = { IND: 'hindu', NPL: 'hindu', ISR: 'jewish', IDN: 'muslim', MYS: 'muslim', BRN: 'muslim', PHL: 'christian', TLS: 'christian', ARM: 'christian', GEO: 'christian', CYP: 'christian', KOR: 'christian', JPN: 'buddhist', MNG: 'buddhist', LKA: 'buddhist', BTN: 'buddhist', CHN: 'secular', PRK: 'secular', CZE: 'secular', EST: 'secular', NGA: 'muslim', SEN: 'muslim', MLI: 'muslim', NER: 'muslim', GIN: 'muslim', SOM: 'muslim', SDN: 'muslim', TCD: 'muslim', MRT: 'muslim', GMB: 'muslim', BFA: 'muslim', DJI: 'muslim', ALB: 'muslim', BIH: 'muslim', KOS: 'muslim', AZE: 'muslim', LBN: 'muslim' };
const STATE_REL = ['SAU', 'IRN', 'AFG', 'PAK', 'MDV', 'MRT', 'BRN', 'GBR', 'DNK', 'NOR', 'ISL', 'GRC', 'ARE', 'QAT', 'KWT', 'OMN', 'BHR', 'YEM', 'LBY', 'MYS', 'EGY', 'MAR', 'DZA', 'TUN', 'JOR', 'IRQ', 'BGD', 'LKA', 'KHM', 'THA', 'BTN', 'ISR', 'ARM', 'GEO', 'MLT', 'MCO', 'LIE', 'CRI', 'ARG', 'TON', 'SMR'];
const SECULAR = ['FRA', 'TUR', 'USA', 'MEX', 'IND', 'CHN', 'PRK', 'VNM', 'CUB', 'KAZ', 'UZB', 'TJK', 'AZE', 'PRT', 'URY', 'JPN', 'KOR'];

// ---- the law book ----
// each option: stance on the axes it touches (p: progressive −1..1, l: liberty −1..1, s: state economic role −1..1),
// blocs it pleases or angers while in force, and plain effects (weekly money as a share of output, growth, research,
// stability). 'con': rights the courts protect in a democracy.
export const LAWS = {
  tax: { name: 'Taxes', cat: 'economy', opts: { low: { name: 'Low', s: -1, eff: { money: -0.012, growth: 0.003 }, blocs: { business: 6, labor: -3 } }, mid: { name: 'Moderate', s: 0 }, high: { name: 'High', s: 1, eff: { money: 0.015, growth: -0.003 }, blocs: { business: -7, labor: 3 } } } },
  health: { name: 'Healthcare', cat: 'economy', opts: { private: { name: 'Private', s: -1, eff: { money: 0.004 }, blocs: { labor: -5, business: 3 } }, mixed: { name: 'Mixed', s: 0 }, universal: { name: 'Universal', s: 1, eff: { money: -0.008, stab: 3 }, blocs: { labor: 6, business: -3 } } } },
  school: { name: 'Education', cat: 'economy', opts: { minimal: { name: 'Minimal', s: -1, eff: { money: 0.003, rp: -0.1 }, blocs: { youth: -5 } }, public: { name: 'Free schools', s: 0 }, free: { name: 'Free university', s: 1, eff: { money: -0.006, rp: 0.15, growth: 0.002 }, blocs: { youth: 7 } } } },
  pension: { name: 'Pensions', cat: 'economy', opts: { low: { name: 'Low', s: -1, eff: { money: 0.005 }, blocs: { labor: -4 } }, std: { name: 'Standard', s: 0 }, generous: { name: 'Generous', s: 1, eff: { money: -0.008, stab: 2 }, blocs: { labor: 5, youth: -2 } } } },
  wage: { name: 'Minimum wage', cat: 'economy', opts: { none: { name: 'None', s: -1, eff: { growth: 0.001 }, blocs: { labor: -6, business: 4 } }, moderate: { name: 'Moderate', s: 0 }, high: { name: 'High', s: 1, eff: { growth: -0.001, stab: 1 }, blocs: { labor: 6, business: -5 } } } },
  housing: { name: 'Housing', cat: 'economy', opts: { market: { name: 'Market', s: -1, blocs: { business: 3, youth: -3 } }, subsidised: { name: 'Subsidised', s: 0, eff: { money: -0.003 }, blocs: { youth: 2 } }, rentcap: { name: 'Rent control', s: 1, eff: { growth: -0.001 }, blocs: { youth: 4, business: -5 } } } },
  energy: { name: 'Energy', cat: 'economy', opts: { fossil: { name: 'Fossil first', s: -1, eff: { growth: 0.001 }, blocs: { business: 3, youth: -4 } }, mixed: { name: 'Mixed', s: 0 }, green: { name: 'Green transition', s: 1, eff: { money: -0.004 }, blocs: { youth: 5, business: -3 } } } },
  speech: { name: 'Speech', cat: 'rights', con: true, opts: { free: { name: 'Free', l: 1, blocs: { media: 4, security: -2 } }, limited: { name: 'Hate speech limited', l: 0 }, censored: { name: 'Censored', l: -1, blocs: { media: -10, youth: -5, security: 5 }, eff: { rp: -0.05 } } } },
  protest: { name: 'Protest', cat: 'rights', con: true, opts: { free: { name: 'Free', l: 1, blocs: { youth: 3, security: -2 } }, permitted: { name: 'By permit', l: 0 }, banned: { name: 'Banned', l: -1, blocs: { youth: -8, media: -5, security: 5 } } } },
  surveil: { name: 'Surveillance', cat: 'rights', con: true, opts: { limited: { name: 'Limited', l: 1, blocs: { security: -4, media: 2 } }, broad: { name: 'Broad', l: 0 }, total: { name: 'Total', l: -1, blocs: { security: 8, media: -6, youth: -5 } } } },
  marriage: { name: 'Marriage', cat: 'social', opts: { traditional: { name: 'Between a man and a woman', p: -1 }, unions: { name: 'Civil unions for all', p: 0 }, equal: { name: 'Equal marriage', p: 1 } } },
  sexuality: { name: 'Same-sex relations', cat: 'social', opts: { criminal: { name: 'A crime', p: -1, l: -0.5 }, legal: { name: 'Legal', p: 0 }, protected: { name: 'Protected from discrimination', p: 1 } } },
  abortion: { name: 'Abortion', cat: 'social', opts: { banned: { name: 'Banned', p: -1 }, restricted: { name: 'Restricted', p: 0 }, legal: { name: 'Legal on request', p: 1 } } },
  divorce: { name: 'Divorce', cat: 'social', opts: { restricted: { name: 'Restricted', p: -1 }, allowed: { name: 'Allowed', p: 0.3 } } },
  schoolfaith: { name: 'Religion in schools', cat: 'social', opts: { secular: { name: 'Secular', p: 0.6, r: -1 }, optional: { name: 'Optional classes', p: 0, r: 0 }, mandatory: { name: 'Mandatory', p: -0.6, r: 1 } } },
  dress: { name: 'Dress code', cat: 'social', opts: { none: { name: 'None', p: 0.4 }, modesty: { name: 'Public modesty rules', p: -0.4 }, religious: { name: 'Enforced religious dress', p: -1, l: -0.6 } } },
  content: { name: 'Moral censorship of media', cat: 'social', opts: { none: { name: 'None', p: 0.6, l: 0.4 }, obscenity: { name: 'Obscenity only', p: 0 }, broad: { name: 'Broad moral codes', p: -0.8, l: -0.5 } } },
  emergency: { name: 'Emergency powers', cat: 'security', opts: { off: { name: 'Off', l: 0 }, on: { name: 'In force', l: -1 } } },
};
export const LAW_CATS = { economy: 'Economy', rights: 'Rights', social: 'Social and family', security: 'Security' };
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
const O = G => G.S.soc;
const optOf = (k, v) => LAWS[k]?.opts[v];
// what a society with these values would pick for each social law (used to seed starting law books)
function defaultLaws(v, code, regime) {
  const pick = (k, lo, hi) => { const keys = Object.keys(LAWS[k].opts); return v.prog < lo ? keys[0] : v.prog > hi ? keys[keys.length - 1] : keys[Math.floor(keys.length / 2)]; };
  const L = { tax: 'mid', health: v.ind > 75 ? 'mixed' : v.prog > 55 ? 'universal' : 'mixed', school: v.prog > 65 ? 'free' : 'public', pension: 'std', wage: 'moderate', housing: 'subsidised', energy: v.prog > 65 ? 'green' : 'mixed',
    speech: regime === 'democracy' ? 'limited' : regime === 'hybrid' ? 'limited' : 'censored', protest: regime === 'democracy' ? 'free' : regime === 'hybrid' ? 'permitted' : 'banned', surveil: regime === 'democracy' ? 'broad' : 'total',
    marriage: pick('marriage', 50, 68), sexuality: v.prog < 22 ? 'criminal' : v.prog > 60 ? 'protected' : 'legal', abortion: pick('abortion', 30, 55), divorce: v.prog < 15 ? 'restricted' : 'allowed',
    schoolfaith: v.rel > 80 ? 'mandatory' : v.rel < 40 ? 'secular' : 'optional', dress: v.rel > 88 && v.prog < 15 ? 'religious' : v.prog < 25 ? 'modesty' : 'none', content: v.prog < 30 ? 'broad' : v.prog > 60 ? 'none' : 'obscenity', emergency: 'off' };
  if (code === 'USA') Object.assign(L, { health: 'mixed', school: 'public', speech: 'free', abortion: 'restricted' });
  if (code === 'IRN' || code === 'AFG') L.dress = 'religious';
  return L;
}

export function initSociety(G) {
  const { S, W } = G; if (S.soc) return false;
  const nat = S.nations.map((n, i) => {
    const c = W.codes[i]; const sub = W.countries[c]?.sub || ''; const base = OVERRIDE[c] || REGION[sub] || [60, 40, 45, 45, 60, 45];
    const jit = k => ((((i + 1) * 2654435761 + k * 97) >>> 0) % 9) - 4; // a little variety between neighbours
    const val = {}; Object.keys(AXES).forEach((k, j) => { val[k] = clamp(base[j] + (OVERRIDE[c] ? 0 : jit(j))); });
    const religion = REL_CODE[c] || REL[sub] || (val.rel < 35 ? 'secular' : 'christian');
    const regime = n.gov?.regime || 'hybrid';
    return { val, religion, state: STATE_REL.includes(c) ? 'state' : SECULAR.includes(c) ? 'secular' : 'neutral', fund: 0, laws: defaultLaws(val, c, regime), pending: [], moves: [], packed: false, emergT: 0 };
  });
  S.soc = { nat, mv: 0 }; return true;
}
export const socOf = (G, i) => O(G)?.nat[i];
// how far a law sits from what the society wants: 0 (fits) .. 1 (far off); and in which direction
export function lawFit(G, i, k, v) {
  const x = socOf(G, i); const o = optOf(k, v || x.laws[k]); if (!o) return { gap: 0, dir: 0 };
  let gap = 0, dir = 0;
  if (o.p != null) { const want = (x.val.prog - 50) / 50; const d = o.p - want; gap = Math.max(gap, Math.abs(d) / 2); dir = Math.sign(d); }
  if (o.r != null) { const want = (x.val.rel - 50) / 50; gap = Math.max(gap, Math.abs(o.r - want) / 2); }
  if (o.l != null && o.l < 0) { const want = (x.val.ind - 40) / 40; gap = Math.max(gap, Math.max(0, want - o.l) / 3); }
  return { gap: Math.max(0, gap - 0.15), dir }; // small gaps are tolerated
}

// ---- passing laws ----
export function proposeProblem(G, i, k, v) { const x = socOf(G, i); if (!optOf(k, v)) return 'No such law'; if (x.laws[k] === v) return 'Already the law'; if (x.pending.some(p => p.k === k)) return 'Already before parliament'; return null; }
export function propose(G, i, k, v) {
  const { S } = G; const why = proposeProblem(G, i, k, v); if (why) return { ok: false, msg: why };
  const x = socOf(G, i); const reg = S.nations[i].gov?.regime || 'hybrid';
  if (reg === 'democracy' || reg === 'hybrid') { const days = reg === 'democracy' ? 21 : 7; x.pending.push({ k, v, t: S.t + 24 * days }); return { ok: true, msg: `${LAWS[k].name}: ${optOf(k, v).name}. Parliament votes in ${days} days.` }; }
  enact(G, i, k, v, 'by decree'); return { ok: true, msg: `${LAWS[k].name}: ${optOf(k, v).name}, by decree.` };
}
function voteOdds(G, i, k, v) {
  const n = G.S.nations[i]; const g = n.gov; const x = socOf(G, i); const reg = g?.regime;
  const fit = lawFit(G, i, k, v).gap; const support = optOf(k, v).blocs ? Object.entries(optOf(k, v).blocs).reduce((t, [b, d]) => t + d * ((g?.blocs[b] ?? 50) - 50) / 500, 0) : 0;
  return clamp(0.35 + ((g?.approval ?? 50) - 50) / 80 + ((g?.legit ?? 50) - 50) / 120 - fit * 0.5 + support + (reg === 'hybrid' ? 0.45 : 0), 0.05, 0.95);
}
export const odds = voteOdds;
function enact(G, i, k, v, how) {
  const { S, W } = G; const x = socOf(G, i); const was = x.laws[k]; x.laws[k] = v; const o = optOf(k, v), ow = optOf(k, was); const g = S.nations[i].gov;
  // the blocs react to the change
  if (g) { for (const [b, d] of Object.entries(o.blocs || {})) g.blocs[b] = clamp(g.blocs[b] + d); for (const [b, d] of Object.entries(ow?.blocs || {})) g.blocs[b] = clamp(g.blocs[b] - d * 0.5); }
  // social laws: the side of society that disagrees reacts; abroad, like-minded and opposed nations take note
  if (o.p != null && ow?.p != null && o.p !== ow.p) {
    const toward = Math.sign(o.p - ow.p); const f = lawFit(G, i, k, v);
    if (g) { if (toward > 0) { g.blocs.clergy = clamp(g.blocs.clergy - 6 - f.gap * 10); g.blocs.youth = clamp(g.blocs.youth + 4); g.blocs.media = clamp(g.blocs.media + 2); } else { g.blocs.clergy = clamp(g.blocs.clergy + 6); g.blocs.youth = clamp(g.blocs.youth - 4 - f.gap * 8); g.blocs.media = clamp(g.blocs.media - 3); } }
    const strong = Math.abs(o.p - ow.p) >= 1 && (k === 'sexuality' || k === 'dress') ? 2 : 1;
    for (let j = 0; j < W.N; j++) { if (j === i || !S.nations[j].alive) continue; const vj = socOf(G, j).val.prog; const side = (vj - 50) / 50; const d = Math.round(toward * side * 4 * strong); if (d) G.addOp?.(j, i, d); }
  }
  if (o.l != null && ow?.l != null && o.l < ow.l) for (let j = 0; j < W.N; j++) if (j !== i && S.nations[j].gov?.regime === 'democracy') G.addOp?.(j, i, -2);
  if (k === 'emergency') x.emergT = v === 'on' ? S.t : 0;
  addNews(S, { kind: 'politics', a: i, head: `${nm(G, i)}: ${LAWS[k].name.toLowerCase()} — ${o.name.toLowerCase()}`, text: `The new law was passed ${how}.` });
  if (i === S.player) addLog(S, 'diplo', `Law passed ${how}: ${LAWS[k].name}: ${o.name}.`);
}
// the courts strike down laws that curb protected rights in a democracy, unless they have been packed
function courtCheck(G, i, k, v) { const o = optOf(k, v); const reg = G.S.nations[i].gov?.regime; if (reg !== 'democracy' || !LAWS[k].con || (o.l ?? 0) >= 0) return true; return G.rnd() < (socOf(G, i).packed ? 0.85 : 0.35); }
export function packCourts(G, i) {
  const x = socOf(G, i); const g = G.S.nations[i].gov; if (x.packed) return { ok: false, msg: 'The courts are already packed' };
  x.packed = true; if (g) { g.blocs.media = clamp(g.blocs.media - 10); g.blocs.youth = clamp(g.blocs.youth - 6); g.blocs.security = clamp(g.blocs.security + 4); g.legit = Math.max(0, g.legit - 6); }
  for (let j = 0; j < G.W.N; j++) if (j !== i && G.S.nations[j].gov?.regime === 'democracy') G.addOp?.(j, i, -3);
  addNews(G.S, { kind: 'politics', a: i, head: `${nm(G, i)} packs its courts`, text: 'Loyal judges are appointed to the highest court. Critics call it the end of judicial independence.' });
  return { ok: true, msg: 'The courts are packed: they will rarely stand in your way. The media and the young are alarmed, and the democracies notice.' };
}

// ---- weekly: votes, drift, movements, effects ----
export function weeklySociety(G, ctx) {
  const { S, W } = G; const K = O(G); if (!K) return; const N = W.N;
  for (let i = 0; i < N; i++) {
    const n = S.nations[i]; const x = K.nat[i]; if (!n.alive || !x) continue; const g = n.gov;
    // votes and court rulings
    for (const p of [...x.pending]) if (S.t >= p.t) {
      x.pending.splice(x.pending.indexOf(p), 1);
      const bill=(S.integrity?.owner===i ? S.integrity.submissions : x.submissions)?.find(b=>b.k===p.k && b.v===p.v && b.due===p.t && b.status==='submitted');
      if (G.rnd() > voteOdds(G, i, p.k, p.v)) { if(bill) bill.status='rejected'; addNews(S, { kind: 'politics', a: i, head: `${nm(G, i)}'s parliament rejects a change to ${LAWS[p.k].name.toLowerCase()}`, text: `The proposal (${optOf(p.k, p.v).name.toLowerCase()}) failed to win a majority.` }); if (i === S.player) addLog(S, 'war', `Parliament voted down your law: ${LAWS[p.k].name}: ${optOf(p.k, p.v).name}.`); if (g) g.approval = clamp(g.approval - 2); continue; }
      if (!courtCheck(G, i, p.k, p.v)) { if(bill) bill.status='struck'; addNews(S, { kind: 'politics', a: i, head: `Courts strike down ${nm(G, i)}'s new ${LAWS[p.k].name.toLowerCase()} law`, text: 'Judges ruled it unconstitutional.' }); if (i === S.player) addLog(S, 'war', `The courts struck down your law: ${LAWS[p.k].name}: ${optOf(p.k, p.v).name}. Packing the courts would change that.`); continue; }
      if(bill) bill.status='passed';
      enact(G, i, p.k, p.v, 'by parliament');
    }
    // value drift: about half a point a year, more with deliberate effort (education, the media, the law)
    const v = x.val; const yr = 1 / 52; const med = ctx.media?.(i) || {};
    const prosperity = ({ 1: 1, 2: 0.4, 3: 0, 4: -0.3 })[n.tier] ?? 0;
    const lawPull = Object.keys(LAWS).reduce((t, k) => { const o = optOf(k, x.laws[k]); return t + (o?.p ?? 0); }, 0) / 6; // laws slowly pull society their way
    v.prog = clamp(v.prog + yr * (0.4 * prosperity + 0.5 * lawPull + (x.laws.school === 'free' ? 0.4 : x.laws.school === 'minimal' ? -0.3 : 0) + (med.prog || 0)));
    v.rel = clamp(v.rel + yr * (-0.5 * prosperity + (x.state === 'state' ? 0.3 : x.state === 'secular' ? -0.3 : 0) + x.fund * 0.6 + (x.laws.schoolfaith === 'mandatory' ? 0.5 : x.laws.schoolfaith === 'secular' ? -0.3 : 0) + (med.rel || 0)));
    v.natl = clamp(v.natl + yr * ((ctx.warsOf(i) ? 2 : -0.2) + (med.natl || 0)));
    v.tol = clamp(v.tol + yr * (0.3 * prosperity - (S.migr?.nat[i]?.mood || 0) * 0.8 + (med.tol || 0)));
    v.trust = clamp(v.trust + yr * (((g?.legit ?? 50) - 50) / 10 - (x.emergT ? 2 : 0) + (med.trust || 0)));
    v.ind = clamp(v.ind + yr * (0.3 * prosperity));
    // laws that sit far from the society cost the blocs that disagree, a little every week
    if (g) for (const k of Object.keys(LAWS)) { const f = lawFit(G, i, k); if (f.gap <= 0) continue; if (f.dir > 0) g.blocs.clergy = clamp(g.blocs.clergy - f.gap * 0.6); else if (f.dir < 0) g.blocs.youth = clamp(g.blocs.youth - f.gap * 0.5); }
    // economic laws: money, growth, research (weekly, as a share of output)
    const inc = (G._inc?.[i] || 0) * 7; let dm = 0, rp = 0;
    for (const k of Object.keys(LAWS)) { const e = optOf(k, x.laws[k])?.eff; if (!e) continue; dm += (e.money || 0) * inc; rp += e.rp || 0; if (e.growth && n.cap != null) S.prov.gdp[n.cap] *= 1 + e.growth / 52; }
    n.money += dm; n.rp = Math.max(0, n.rp + rp);
    // emergency powers: legitimacy drains faster the longer they last; in a democracy the courts end them after 90 days
    if (x.laws.emergency === 'on') { const wk = (S.t - x.emergT) / 168; if (g) g.legit = Math.max(0, g.legit - 0.3 - wk * 0.05); if (g?.regime === 'democracy' && wk > 13 && !x.packed && G.rnd() < 0.3) { x.laws.emergency = 'off'; x.emergT = 0; addNews(S, { kind: 'politics', a: i, head: `Courts end emergency rule in ${nm(G, i)}`, text: 'Judges ruled the emergency had outlived its justification.' }); } }
    // religion: co-religionist governments with a state religion warm to each other
    if (x.state === 'state' && G.rnd() < 0.1) for (let j = 0; j < N; j++) { if (j === i) continue; const y = K.nat[j]; if (y?.state === 'state' && y.religion === x.religion && G.rnd() < 0.2) G.addOp?.(i, j, 1); }
    if (x.fund) n.money -= inc * 0.002 * x.fund;
    // social movements
    movements(G, i, x, ctx);
  }
}
// stability from the society: laws out of step, emergency calm, active movements
export function societyStab(G, i) {
  const x = socOf(G, i); if (!x) return 0; let s = 0;
  for (const k of Object.keys(LAWS)) s -= lawFit(G, i, k).gap * 2.2;
  for (const k of Object.keys(LAWS)) s += optOf(k, x.laws[k])?.eff?.stab || 0;
  if (x.laws.emergency === 'on') s += 4;
  for (const m of x.moves) s -= m.str / 25;
  return Math.max(-15, Math.round(s));
}
export const protestDamp = (G, i) => { const x = socOf(G, i); return !x ? 1 : (x.laws.emergency === 'on' ? 0.3 : 1) * (x.laws.protest === 'banned' ? 0.6 : 1); };

// ---- social movements ----
export const MOVES = {
  labor: { name: 'Labour movement', wants: ['wage', 'high'], why: 'unions angry at wages and welfare' },
  faith: { name: 'Religious revival', wants: null, why: 'believers who feel the law has left them behind' },
  youth: { name: 'Youth protest movement', wants: ['speech', 'free'], why: 'students and the young demanding freedoms and a future' },
  nation: { name: 'Nationalist movement', wants: null, why: 'nationalists angry about immigration and decline' },
  separ: { name: 'Separatist movement', wants: null, why: 'regions demanding autonomy or independence' },
};
function movements(G, i, x, ctx) {
  const { S } = G; const g = S.nations[i].gov; if (!g) return; const v = x.val;
  const grievance = { labor: g.blocs.labor < 35, faith: g.blocs.clergy < 35 && v.rel > 55, youth: g.blocs.youth < 33, nation: (S.migr?.nat[i]?.mood || 0) > 1 && v.natl > 55, separ: g.blocs.regions < 30 && ctx.occupied(i) === 0 && G.W.coreProvs[i].length > 8 };
  for (const [k, on] of Object.entries(grievance)) {
    const m = x.moves.find(y => y.k === k);
    if (m) { m.str = clamp(m.str + (on ? 3 : -4)); if (m.str <= 0) x.moves.splice(x.moves.indexOf(m), 1); else if (m.str > 60 && G.rnd() < 0.15) ctx.protest?.(i, m.str > 80); continue; }
    if (on && G.rnd() < 0.08) { x.moves.push({ k, str: 15, since: S.t, id: ++O(G).mv }); addNews(S, { kind: 'politics', a: i, head: `${MOVES[k].name} grows in ${nm(G, i)}`, text: MOVES[k].why[0].toUpperCase() + MOVES[k].why.slice(1) + '.' }); if (i === S.player) addLog(S, 'war', `A ${MOVES[k].name.toLowerCase()} is growing: ${MOVES[k].why}.`); }
  }
}
export function answerMove(G, i, id, how) {
  const { S } = G; const x = socOf(G, i); const m = x.moves.find(y => y.id === id); if (!m) return { ok: false, msg: 'No such movement' }; const g = S.nations[i].gov; const n = S.nations[i];
  if (how === 'grant') {
    const w = MOVES[m.k].wants; if (w) { x.laws[w[0]] = w[1]; } const bloc = { labor: 'labor', faith: 'clergy', youth: 'youth', nation: 'regions', separ: 'regions' }[m.k];
    if (g) { g.blocs[bloc] = clamp(g.blocs[bloc] + 15); g.blocs.security = clamp(g.blocs.security - (m.k === 'separ' ? 8 : 2)); }
    if (m.k === 'faith') x.fund = Math.min(2, x.fund + 1); if (m.k === 'nation' && S.migr) S.migr.nat[i].pol = 'closed';
    x.moves.splice(x.moves.indexOf(m), 1); return { ok: true, msg: `You give the ${MOVES[m.k].name.toLowerCase()} what it wants${w ? ` (${LAWS[w[0]].name}: ${optOf(w[0], w[1]).name})` : m.k === 'faith' ? ' (more funding for religious institutions)' : m.k === 'nation' ? ' (closed borders)' : ' (regional autonomy)'}. It fades.` };
  }
  if (how === 'coopt') { const cost = Math.max(0.3, (G._inc?.[i] || 1) * 2); if (n.money < cost) return { ok: false, msg: `Needs $${cost.toFixed(1)}B` }; n.money -= cost; m.str = Math.round(m.str * 0.45); if (g) g.legit = Math.min(100, g.legit + 1); return { ok: true, msg: `Its leaders are given posts and money ($${cost.toFixed(1)}B). The movement loses half its strength.` }; }
  if (how === 'suppress') {
    const sec = g?.agencies?.police?.comp ?? 0.6; const ok = G.rnd() < 0.4 + sec * 0.5; if (g) { g.blocs.youth = clamp(g.blocs.youth - 6); g.blocs.media = clamp(g.blocs.media - 5); g.blocs.security = clamp(g.blocs.security + 3); }
    for (let j = 0; j < G.W.N; j++) if (j !== i && S.nations[j].gov?.regime === 'democracy') G.addOp?.(j, i, -2);
    if (ok) { m.str = Math.round(m.str * 0.3); return { ok: true, msg: 'The police break it up. Its leaders are arrested; the media and the young are furious, and the democracies protest.' }; }
    m.str = clamp(m.str + 20); n.stab = Math.max(0, n.stab - 5); return { ok: true, msg: 'The crackdown backfires: the movement grows and riots spread (stability −5).' };
  }
  return { ok: false, msg: 'Unknown response' };
}
// religion levers
export function setReligion(G, i, k, v) {
  const x = socOf(G, i); const g = G.S.nations[i].gov;
  if (k === 'state' && ['state', 'neutral', 'secular'].includes(v) && v !== x.state) { const d = ['secular', 'neutral', 'state'].indexOf(v) - ['secular', 'neutral', 'state'].indexOf(x.state); x.state = v; if (g) { g.blocs.clergy = clamp(g.blocs.clergy + 8 * d); g.blocs.youth = clamp(g.blocs.youth - 3 * d); g.blocs.media = clamp(g.blocs.media - 2 * d); } return { ok: true, msg: v === 'state' ? `${RELIGIONS[x.religion]} becomes the state religion.` : v === 'secular' ? 'The state becomes officially secular.' : 'The state is neutral between faiths.' }; }
  if (k === 'fund') { x.fund = Math.max(0, Math.min(2, +v)); return { ok: true }; }
  return { ok: false, msg: 'Nothing changed' };
}
// what the brief says about society
export function societyBrief(G) {
  const { S } = G; const P = S.player; const x = socOf(G, P); if (!x) return []; const out = [];
  for (const p of x.pending) out.push({ cat: 'home', conf: 'moderate', src: 'Parliamentary whips', text: `Vote on ${LAWS[p.k].name.toLowerCase()} (${optOf(p.k, p.v).name.toLowerCase()}) in ${Math.max(1, Math.round((p.t - S.t) / 24))} days: about ${Math.round(voteOdds(G, P, p.k, p.v) * 100)}% likely to pass.` });
  for (const m of x.moves.filter(m => m.str > 35)) out.push({ cat: 'home', conf: 'high', src: 'Interior ministry', text: `${MOVES[m.k].name} at strength ${Math.round(m.str)}: ${MOVES[m.k].why}.` });
  if (x.laws.emergency === 'on') out.push({ cat: 'home', conf: 'high', src: 'Chief of staff', text: `Emergency rule for ${Math.round((S.t - x.emergT) / 24)} days: legitimacy is draining.` });
  return out;
}
