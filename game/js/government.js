// Government, cabinet and loyalty (no DOM; runs in Node). ROADMAP_STATECRAFT.md Phase 16, DESIGN.md "Government".
// Every nation has:
//  - a regime type: democracy, hybrid, autocracy, theocracy or junta. It decides who holds power and how you lose it
//    (elections for democracies, managed elections for hybrids, coups everywhere else).
//  - power blocs (military, security services, business, labour, clergy, media, youth, the regions), each with an
//    approval of the government (0..100) and an influence that depends on the regime. Legitimacy is the
//    influence-weighted approval of the blocs: whether those who matter accept your right to rule.
//  - public approval (0..100): what voters think, from stability, the economy, war weariness and wars.
//  - a cabinet of named ministers with competence, loyalty and an outlook. Ministers make their ministries work
//    better or worse, can leak, and resign in protest at decisions they oppose.
//  - security agencies with loyalty, competence and a share of rogue officers. Neglect breeds rogue cells;
//    purges clear them but cost competence and anger the security services.
// The player also gets a daily brief: the day's intelligence, home and world items, each with a confidence and a source.
import { addLog, addNews } from './state.js';
import { crimeBrief } from './crime.js';
import { migrationBrief } from './migration.js';
import { societyBrief } from './society.js';
import { mediaBrief } from './media.js';
import { incidentBrief } from './incidents.js';
import { interveneBrief } from './intervene.js';
import { terrorBrief } from './terror.js';
import { livingBrief, livingApproval } from './living.js';
import { frontierBrief } from './frontier.js';
import { cosmosBrief } from './cosmos.js';

export const REGIMES = {
  democracy: { name: 'Democracy', desc: 'Free elections every four years. Parliament must back wars; the press is free.', elect: true },
  hybrid: { name: 'Hybrid regime', desc: 'Managed elections the government rarely loses, a pliant press, strong security services.', elect: true, managed: true },
  autocracy: { name: 'Autocracy', desc: 'No real vote. Power rests on the security services, the army and money. The danger is a coup.' },
  theocracy: { name: 'Theocracy', desc: 'Clerics hold final authority. The clergy and the security services keep the system in place.' },
  junta: { name: 'Military junta', desc: 'The army rules. Keep the officers content or another faction of them will take over.' },
};
export const BLOCS = {
  military: { name: 'Military', desc: 'The officer corps' }, security: { name: 'Security services', desc: 'Intelligence and the secret police' },
  business: { name: 'Business', desc: 'Industry, banks and the rich' }, labor: { name: 'Labour', desc: 'Unions and working families' },
  clergy: { name: 'Clergy', desc: 'Religious authorities' }, media: { name: 'Media', desc: 'Press, broadcasters and platforms' },
  youth: { name: 'Youth', desc: 'Students and the young' }, regions: { name: 'Regional elites', desc: 'Governors, provinces and local bosses' },
};
// influence of each bloc by regime (sums to 1)
export const INFLUENCE = {
  democracy: { military: 0.07, security: 0.06, business: 0.2, labor: 0.15, clergy: 0.08, media: 0.15, youth: 0.12, regions: 0.17 },
  hybrid: { military: 0.15, security: 0.18, business: 0.2, labor: 0.1, clergy: 0.08, media: 0.09, youth: 0.08, regions: 0.12 },
  autocracy: { military: 0.25, security: 0.28, business: 0.17, labor: 0.04, clergy: 0.08, media: 0.04, youth: 0.04, regions: 0.1 },
  theocracy: { military: 0.18, security: 0.22, business: 0.1, labor: 0.04, clergy: 0.32, media: 0.03, youth: 0.03, regions: 0.08 },
  junta: { military: 0.45, security: 0.2, business: 0.12, labor: 0.03, clergy: 0.05, media: 0.03, youth: 0.02, regions: 0.1 },
};
// starting regimes (approximate, for simulation); democracies come from personality.js's list, others default to hybrid
const START = {
  theocracy: ['IRN', 'AFG'],
  hybrid: ['TUR', 'PAK', 'BGD', 'SRB', 'GEO', 'ARM', 'KGZ', 'LBN', 'IRQ', 'TZA', 'UGA', 'ZWE', 'ETH', 'DZA', 'TUN', 'MAR', 'JOR', 'MYS', 'SGP', 'KHM', 'THA', 'NGA', 'KEN', 'BOL', 'HTI'],
  junta: ['MMR', 'MLI', 'BFA', 'NER', 'SDN', 'GIN', 'TCD', 'GAB'],
  autocracy: ['CHN', 'PRK', 'RUS', 'BLR', 'SAU', 'ARE', 'QAT', 'KWT', 'OMN', 'BHR', 'EGY', 'SYR', 'VEN', 'CUB', 'NIC', 'VNM', 'LAO', 'ERI', 'TKM', 'TJK', 'UZB', 'KAZ', 'AZE', 'RWA', 'CMR', 'GNQ', 'SWZ', 'BRN', 'LBY', 'YEM', 'SSD', 'BDI', 'COG', 'TGO', 'DJI'],
};
export const ROLES = {
  defense: { name: 'Defence', bloc: 'military' }, interior: { name: 'Interior', bloc: 'regions' }, foreign: { name: 'Foreign Affairs', bloc: 'media' },
  finance: { name: 'Finance', bloc: 'business' }, intel: { name: 'Intelligence', bloc: 'security' }, health: { name: 'Health', bloc: 'labor' }, justice: { name: 'Justice', bloc: 'clergy' },
};
export const OUTLOOKS = { hawk: 'Hawk', dove: 'Dove', technocrat: 'Technocrat', hardliner: 'Hardliner', reformer: 'Reformer' };
export const AGENCIES = {
  foreign: { name: 'Foreign intelligence', does: 'spy operations abroad' }, domestic: { name: 'Domestic security', does: 'counter-intelligence and coup-proofing' },
  military: { name: 'Military intelligence', does: 'how well enemy movements are read' }, police: { name: 'National police', does: 'keeping protests from spreading' },
};
export const AGENCY_SHARE = 0.005; // of daily output, per agency per funding level

// ---- names ----
const NAMES = {
  anglo: [['James', 'Sarah', 'Michael', 'Emily', 'Robert', 'Laura', 'David', 'Karen', 'Thomas', 'Rachel'], ['Walker', 'Hughes', 'Bennett', 'Collins', 'Reed', 'Carter', 'Murphy', 'Hayes', 'Foster', 'Graham']],
  hispanic: [['Carlos', 'María', 'Javier', 'Lucía', 'Andrés', 'Carmen', 'Diego', 'Elena', 'Raúl', 'Isabel'], ['García', 'Hernández', 'Morales', 'Ruiz', 'Castillo', 'Ortega', 'Vargas', 'Romero', 'Navarro', 'Medina']],
  lusophone: [['João', 'Ana', 'Pedro', 'Mariana', 'Lucas', 'Beatriz', 'Rafael', 'Camila'], ['Silva', 'Santos', 'Oliveira', 'Costa', 'Pereira', 'Almeida', 'Ferreira', 'Rocha']],
  franco: [['Jean', 'Claire', 'Pierre', 'Sophie', 'Luc', 'Camille', 'Antoine', 'Élise', 'Mamadou', 'Aïssatou'], ['Martin', 'Bernard', 'Dubois', 'Laurent', 'Moreau', 'Fournier', 'Diallo', 'Traoré', 'Mercier', 'Lefèvre']],
  german: [['Klaus', 'Anna', 'Stefan', 'Katrin', 'Lukas', 'Julia', 'Matthias', 'Sabine'], ['Müller', 'Schmidt', 'Weber', 'Wagner', 'Becker', 'Hoffmann', 'Schäfer', 'Koch']],
  nordic: [['Erik', 'Ingrid', 'Lars', 'Anna', 'Mikael', 'Sofie', 'Johan', 'Maja'], ['Andersson', 'Nielsen', 'Hansen', 'Lindqvist', 'Berg', 'Johansson', 'Virtanen', 'Larsen']],
  slavic: [['Dmitri', 'Olga', 'Sergei', 'Irina', 'Andrei', 'Natalia', 'Pavel', 'Elena', 'Tomasz', 'Katarzyna'], ['Ivanov', 'Petrova', 'Volkov', 'Sokolova', 'Kowalski', 'Novak', 'Kuznetsov', 'Popescu', 'Horvat', 'Shevchenko']],
  arabic: [['Ahmed', 'Fatima', 'Omar', 'Layla', 'Khalid', 'Mariam', 'Youssef', 'Nour', 'Hassan', 'Amira'], ['Al-Hashimi', 'Haddad', 'Mansour', 'Khalil', 'Saleh', 'Nasser', 'Farouk', 'Aziz', 'Hamdan', 'Rahman']],
  persian: [['Ali', 'Maryam', 'Reza', 'Zahra', 'Hossein', 'Fatemeh', 'Mohammad', 'Shirin'], ['Hosseini', 'Rezaei', 'Mohammadi', 'Karimi', 'Jafari', 'Ahmadi', 'Rahimi', 'Moradi']],
  turkic: [['Mehmet', 'Ayşe', 'Emre', 'Zeynep', 'Murat', 'Elif', 'Nurlan', 'Aigerim'], ['Yılmaz', 'Kaya', 'Demir', 'Çelik', 'Aliyev', 'Nazarbayev', 'Karimov', 'Öztürk']],
  southasian: [['Rajesh', 'Priya', 'Amit', 'Ananya', 'Imran', 'Ayesha', 'Vikram', 'Sunita'], ['Sharma', 'Patel', 'Khan', 'Singh', 'Reddy', 'Chowdhury', 'Iyer', 'Malik']],
  chinese: [['Wei', 'Li', 'Jun', 'Mei', 'Hao', 'Xin', 'Lei', 'Yan'], ['Wang', 'Zhang', 'Liu', 'Chen', 'Yang', 'Huang', 'Zhao', 'Zhou']],
  japanese: [['Hiroshi', 'Yuko', 'Takeshi', 'Akiko', 'Kenji', 'Naomi', 'Daisuke', 'Emi'], ['Sato', 'Suzuki', 'Takahashi', 'Tanaka', 'Watanabe', 'Ito', 'Yamamoto', 'Nakamura']],
  korean: [['Min-jun', 'Seo-yeon', 'Ji-ho', 'Ha-eun', 'Hyun-woo', 'Soo-jin'], ['Kim', 'Lee', 'Park', 'Choi', 'Jung', 'Kang']],
  seasian: [['Nguyen', 'Linh', 'Budi', 'Siti', 'Somchai', 'Maria', 'Arjun', 'Dewi'], ['Tran', 'Santoso', 'Wongsakul', 'Reyes', 'Rahman', 'Pham', 'Lim', 'Cruz']],
  african: [['Kwame', 'Amina', 'Chinedu', 'Wanjiru', 'Tendai', 'Thandiwe', 'Abebe', 'Nala', 'Kofi', 'Zainab'], ['Mensah', 'Okafor', 'Mwangi', 'Ndlovu', 'Kamau', 'Bekele', 'Adeyemi', 'Banda', 'Osei', 'Mutasa']],
  hebrew: [['Avi', 'Noa', 'Yossi', 'Tamar', 'Eitan', 'Shira'], ['Cohen', 'Levi', 'Mizrahi', 'Peretz', 'Friedman', 'Shapiro']],
  italian: [['Marco', 'Giulia', 'Luca', 'Francesca', 'Paolo', 'Chiara', 'Nikos', 'Eleni'], ['Rossi', 'Bianchi', 'Romano', 'Colombo', 'Ricci', 'Greco', 'Papadopoulos', 'Conti']],
};
const BY_CODE = { BRA: 'lusophone', PRT: 'lusophone', AGO: 'lusophone', MOZ: 'lusophone', GNB: 'lusophone', CPV: 'lusophone', HTI: 'franco', FRA: 'franco', BEL: 'franco', DEU: 'german', AUT: 'german', CHE: 'german', LUX: 'german',
  ITA: 'italian', GRC: 'italian', CYP: 'italian', MLT: 'italian', ESP: 'hispanic', IRN: 'persian', AFG: 'persian', TJK: 'persian', TUR: 'turkic', AZE: 'turkic', KAZ: 'turkic', UZB: 'turkic', TKM: 'turkic', KGZ: 'turkic',
  ISR: 'hebrew', CHN: 'chinese', TWN: 'chinese', HKG: 'chinese', SGP: 'chinese', JPN: 'japanese', KOR: 'korean', PRK: 'korean', GBR: 'anglo', IRL: 'anglo', PHL: 'seasian', MNG: 'turkic',
  SEN: 'franco', CIV: 'franco', MLI: 'franco', BFA: 'franco', NER: 'franco', GIN: 'franco', TCD: 'franco', CMR: 'franco', GAB: 'franco', COG: 'franco', COD: 'franco', TGO: 'franco', BEN: 'franco', MDG: 'franco', CAF: 'franco', BDI: 'franco', RWA: 'franco', DJI: 'franco' };
const BY_SUB = { 'Northern America': 'anglo', 'Australia and New Zealand': 'anglo', 'Central America': 'hispanic', 'South America': 'hispanic', Caribbean: 'hispanic', 'Northern Europe': 'nordic', 'Western Europe': 'german',
  'Eastern Europe': 'slavic', 'Southern Europe': 'slavic', 'Northern Africa': 'arabic', 'Western Asia': 'arabic', 'Central Asia': 'turkic', 'Southern Asia': 'southasian', 'Eastern Asia': 'chinese', 'South-Eastern Asia': 'seasian',
  'Western Africa': 'african', 'Eastern Africa': 'african', 'Middle Africa': 'african', 'Southern Africa': 'african', Melanesia: 'seasian', Micronesia: 'seasian', Polynesia: 'seasian' };
function namePool(G, i) { const c = G.W.countries[G.W.codes[i]] || {}; return NAMES[BY_CODE[c.code] || BY_SUB[c.sub] || 'anglo'] || NAMES.anglo; }
const pick = (G, arr) => arr[Math.floor(G.rnd() * arr.length)];
export function makeMinister(G, i, role) {
  const [f, l] = namePool(G, i); const outs = Object.keys(OUTLOOKS);
  return { role, name: `${pick(G, f)} ${pick(G, l)}`, comp: +(0.45 + G.rnd() * 0.5).toFixed(2), loy: Math.round(35 + G.rnd() * 55), out: pick(G, outs), since: G.S.t };
}

// ---- setup ----
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
export function startRegime(G, i, isDem) {
  const code = G.W.codes[i]; for (const [r, list] of Object.entries(START)) if (list.includes(code)) return r;
  return isDem ? 'democracy' : 'hybrid';
}
export function initGov(G, isDem) {
  const { S } = G; let made = 0;
  S.nations.forEach((n, i) => {
    if (n.gov) return; made++;
    const regime = startRegime(G, i, isDem(G, i)); const h = k => (((i + 1) * 2654435761 + k * 40503) >>> 0) % 1000 / 1000; // stable per nation
    const blocs = {}; Object.keys(BLOCS).forEach((k, j) => { blocs[k] = Math.round(48 + h(j) * 20); });
    const cabinet = {}; for (const r of Object.keys(ROLES)) cabinet[r] = makeMinister(G, i, r);
    const agencies = {}; for (const k of Object.keys(AGENCIES)) agencies[k] = { loy: Math.round(55 + h(20 + k.length) * 30), comp: +(0.5 + h(30 + k.length) * 0.35).toFixed(2), rogue: +(0.02 + h(40 + k.length) * 0.08).toFixed(3), fund: 1 };
    n.gov = { regime, blocs, cabinet, agencies, approval: 55, legit: 55, orders: { defend: false, solvent: true }, since: S.t };
    n.gov.legit = legitimacy(G, i);
  });
  return made;
}
export const gov = (G, i) => G.S.nations[i]?.gov;
export const regimeOf = (G, i) => gov(G, i)?.regime || 'hybrid';
export const holdsElections = (G, i) => !!REGIMES[regimeOf(G, i)]?.elect;
export function legitimacy(G, i) { const g = gov(G, i); if (!g) return 50; const w = INFLUENCE[g.regime]; let s = 0; for (const k in w) s += w[k] * (g.blocs[k] ?? 50); return Math.round(s); }
// a minister's competence, 0.4 when the post is empty
export const comp = (G, i, role) => gov(G, i)?.cabinet[role]?.comp ?? 0.4;
// effects of the cabinet and agencies on the rest of the simulation (small, so a bad cabinet hurts without ruining)
export const incomeMult = (G, i) => 1 + (comp(G, i, 'finance') - 0.65) * 0.1;          // ±4%
export const stabBonus = (G, i) => { const g = gov(G, i); if (!g) return 0; return Math.round((comp(G, i, 'interior') - 0.65) * 12 + (g.legit - 55) / 4); };
export const spyMult = (G, i) => { const a = gov(G, i)?.agencies.foreign; return a ? 0.85 + a.comp * 0.3 * (1 - a.rogue) : 1; };
export const ciBonus = (G, i) => { const a = gov(G, i)?.agencies.domestic; return a ? (a.comp - 0.6) * 0.15 : 0; };
export const protestMult = (G, i) => { const a = gov(G, i)?.agencies.police; return a ? 1.25 - a.comp * 0.5 : 1; };
export const wearMult = (G, i) => 1.25 - comp(G, i, 'defense') * 0.4;
// chance per week of a coup in nation i (democracies don't have them unless they've slid into another regime)
export function coupRisk(G, i) {
  const g = gov(G, i); const n = G.S.nations[i]; if (!g || g.regime === 'democracy') return 0;
  const guns = (g.blocs.military * 0.6 + g.blocs.security * 0.4); const ds = g.agencies.domestic;
  const rogue = Object.values(g.agencies).reduce((t, a) => t + a.rogue, 0) / 4;
  let r = guns < 40 ? (40 - guns) / 400 : 0; r += Math.max(0, (25 - n.stab) / 500) + rogue * 0.05;
  r *= 1.3 - (ds?.comp ?? 0.6) * 0.6; return Math.min(0.2, r);
}

// ---- weekly drift of the blocs, agencies and ministers ----
export function weeklyGov(G, ctx) {
  const { S } = G;
  S.nations.forEach((n, i) => {
    const g = n.gov; if (!n.alive || !g) return; const b = n.budget || { res: 0.1, dev: 0.1, wel: 0.1 };
    const wars = ctx.warsOf(i); const sanc = ctx.sancOn(i); const occ = ctx.occupied(i); const grow = ctx.growth(i); const lost = n._lostWeek || 0; n._lostWeek = 0;
    const t = { // where each bloc is heading this week, around 55
      military: 55 + (wars ? 6 : 0) - Math.min(25, lost * 0.6) - (n.ww || 0) / 6 + (g.purgedMil > S.t ? -20 : 0),
      security: 55 + (avgFund(g) - 1) * 12 - (g.purgedSec > S.t ? 25 : 0) + (n.stab < 30 ? -6 : 0),
      business: 55 + grow * 400 - sanc * 6 - (wars ? 5 : 0) - (n.money < 0 ? 15 : 0),
      labor: 45 + b.wel * 120 + grow * 200 - (n.money < 0 ? 10 : 0),
      clergy: 50 + (n.stab - 50) / 5 + (g.regime === 'theocracy' ? 8 : 0),
      media: 52 + (g.regime === 'democracy' ? 6 : g.regime === 'hybrid' ? -4 : -10) - (n.ww || 0) / 5,
      youth: 45 + b.res * 120 - (wars ? 10 : 0) - (n.ww || 0) / 5 + (g.regime === 'democracy' ? 6 : -6),
      regions: 55 + b.dev * 80 - occ * 50 - ctx.protests(i) * 4,
    };
    for (const k in t) { const cur = g.blocs[k] ?? 50; g.blocs[k] = Math.round(clamp(cur + (clamp(t[k]) - cur) * 0.12) * 10) / 10; }
    // agencies: loyalty follows funding and legitimacy; low loyalty breeds rogue officers
    for (const a of Object.values(g.agencies)) {
      a.loy = Math.round(clamp(a.loy + ((45 + a.fund * 12 + (g.legit - 50) / 3) - a.loy) * 0.08));
      if (a.loy < 50) a.rogue = Math.min(0.6, a.rogue + (50 - a.loy) / 50 * 0.01); else a.rogue = Math.max(0, a.rogue - 0.002);
      if (a.oversight > S.t) a.rogue = Math.max(0, a.rogue - 0.01);
      a.comp = +clamp(a.comp + (a.fund - 1) * 0.004 + 0.001, 0.2, 0.95).toFixed(3);
    }
    // ministers: loyalty drifts with legitimacy; the disloyal leak
    for (const [r, m] of Object.entries(g.cabinet)) {
      if (!m) continue; m.loy = Math.round(clamp(m.loy + ((g.legit - 50) / 10)));
      if (m.loy < 25 && G.rnd() < 0.06) leak(G, i, r);
    }
    g.approval = Math.round(publicApproval(G, i)); g.legit = legitimacy(G, i); g.amod = (g.amod || 0) * 0.9;
  });
}
const avgFund = g => Object.values(g.agencies).reduce((t, a) => t + a.fund, 0) / 4;
// public approval 0..100: stability, the economy, war weariness, wars
export function publicApproval(G, i) {
  const n = G.S.nations[i]; const g = gov(G, i); const wars = G.S.wars.filter(w => w[0] === i || w[1] === i).length;
  return clamp(15 + n.stab * 0.7 - (n.ww || 0) * 0.4 + (wars ? 3 : 0) + (n.money > 0 ? 4 : -10) + ((g?.blocs.media ?? 50) - 50) / 5 + livingApproval(G, i) + (g?.amod || 0) - (g?.homePenalty || 0)); // prices and jobs; lasting shocks (attacks, scandals, exposures)
}
function leak(G, i, role) {
  const { S } = G; const g = gov(G, i); const m = g.cabinet[role]; g.blocs.media = clamp(g.blocs.media - 4); g.approval = clamp(g.approval - 3);
  const msg = `${m.name}, minister of ${ROLES[role].name}, is suspected of leaking cabinet secrets to the press.`;
  if (i === S.player) addLog(S, 'diplo', msg + ' Public approval falls. Replace the minister or win back their loyalty.');
  addNews(S, { kind: 'politics', a: i, head: `Cabinet leak in ${nm(G, i)}`, text: msg });
}

// ---- reactions to the big decisions ----
// war declared or peace made: ministers whose outlook clashes may resign in protest; blocs react
export function onDecision(G, i, kind) {
  const { S } = G; const g = gov(G, i); if (!g) return;
  const clash = kind === 'war' ? ['dove', 'reformer'] : kind === 'peace' ? ['hawk', 'hardliner'] : [];
  for (const [r, m] of Object.entries(g.cabinet)) {
    if (!m || !clash.includes(m.out) || m.loy > 70 || G.rnd() > 0.45) continue;
    g.cabinet[r] = null; g.blocs[ROLES[r].bloc] = clamp(g.blocs[ROLES[r].bloc] - 5);
    const msg = `${m.name} resigns as minister of ${ROLES[r].name} in protest at the ${kind === 'war' ? 'declaration of war' : 'peace deal'}.`;
    if (i === S.player) addLog(S, 'diplo', msg + ' The post is empty until you appoint someone (Government tab).');
    addNews(S, { kind: 'politics', a: i, head: `Resignation in ${nm(G, i)}`, text: msg });
  }
  if (kind === 'war') { g.blocs.military = clamp(g.blocs.military + 5); g.blocs.youth = clamp(g.blocs.youth - 4); g.blocs.business = clamp(g.blocs.business - 3); }
  if (kind === 'peace') { g.blocs.business = clamp(g.blocs.business + 4); g.blocs.military = clamp(g.blocs.military - (S.nations[i].ww > 40 ? 0 : 4)); }
}

// ---- the player's levers ----
export function appointProblem(G, i, role) { const n = G.S.nations[i]; return n.money < 0.5 ? 'Needs $0.5B' : null; }
// three candidates for a post, generated on demand and kept until one is appointed
export function candidates(G, i, role) {
  const g = gov(G, i); g.cands ||= {}; if (!g.cands[role]) g.cands[role] = [0, 1, 2].map(() => makeMinister(G, i, role)); return g.cands[role];
}
export function appoint(G, i, role, k) {
  const g = gov(G, i); const why = appointProblem(G, i, role); if (why) return { ok: false, msg: why };
  const c = candidates(G, i, role)[k]; if (!c) return { ok: false, msg: 'No such candidate' };
  const old = g.cabinet[role]; G.S.nations[i].money -= 0.5; c.since = G.S.t; g.cabinet[role] = c; delete g.cands[role];
  if (old && old.loy > 60) g.blocs[ROLES[role].bloc] = clamp(g.blocs[ROLES[role].bloc] - 6); // sacking a loyal, well-connected minister has a cost
  return { ok: true, msg: `${c.name} is the new minister of ${ROLES[role].name}${old ? `, replacing ${old.name}` : ''}.` };
}
export function dismiss(G, i, role) {
  const g = gov(G, i); const m = g.cabinet[role]; if (!m) return { ok: false, msg: 'The post is already empty' };
  g.cabinet[role] = null; g.blocs[ROLES[role].bloc] = clamp(g.blocs[ROLES[role].bloc] - (m.loy > 60 ? 6 : 2));
  return { ok: true, msg: `${m.name} is dismissed.` };
}
export function setFunding(G, i, k, lvl) { const a = gov(G, i).agencies[k]; a.fund = Math.max(0, Math.min(2, lvl)); return { ok: true }; }
export const agencyShare = g => Object.values(g.agencies).reduce((t, a) => t + a.fund, 0) * AGENCY_SHARE; // share of daily output
export const agencyCost = (G, i) => (G._inc?.[i] || 0) * agencyShare(gov(G, i)); // $B per day
export function purge(G, i, k) {
  const { S } = G; const g = gov(G, i); const a = g.agencies[k]; if (a.purged > S.t) return { ok: false, msg: 'A purge is still under way' };
  const was = a.rogue; a.rogue = +(a.rogue * 0.25).toFixed(3); a.comp = +Math.max(0.2, a.comp - 0.15).toFixed(3); a.loy = clamp(a.loy + 10); a.purged = S.t + 24 * 60;
  g.blocs.security = clamp(g.blocs.security - 10); g.purgedSec = S.t + 24 * 30; if (k === 'military') { g.blocs.military = clamp(g.blocs.military - 8); g.purgedMil = S.t + 24 * 30; }
  return { ok: true, msg: `${AGENCIES[k].name} purged: rogue officers ${Math.round(was * 100)}% → ${Math.round(a.rogue * 100)}%, but experience is lost (competence −15) and the security services are shaken.` };
}
export function oversight(G, i, k) {
  const { S } = G; const n = S.nations[i]; const a = gov(G, i).agencies[k]; if (n.money < 1) return { ok: false, msg: 'Needs $1B' }; if (a.oversight > S.t) return { ok: false, msg: 'Oversight reform is already under way' };
  n.money -= 1; a.oversight = S.t + 24 * 90; a.loy = clamp(a.loy - 5); return { ok: true, msg: `Oversight of ${AGENCIES[k].name} reformed: rogue cells will be rooted out over three months. The officers resent it.` };
}
// placate a bloc with money or concessions (a blunt tool: costs money and annoys others)
export const PLACATE = { military: 'Raise officers’ pay and promotions', security: 'Expand the security budget', business: 'Tax breaks and contracts', labor: 'A wage deal with the unions', clergy: 'Fund religious institutions', media: 'Open briefings and access', youth: 'Student grants and jobs schemes', regions: 'Transfers to the regions' };
export function placate(G, i, k) {
  const { S } = G; const n = S.nations[i]; const g = gov(G, i); const cost = Math.max(0.5, +(n.gdp || 100) / 1e5); if (n.money < cost) return { ok: false, msg: `Needs $${cost.toFixed(1)}B` };
  if (g.placated?.[k] > S.t) return { ok: false, msg: 'They have just been placated; it would look like weakness' };
  n.money -= cost; g.blocs[k] = clamp(g.blocs[k] + 12); (g.placated ||= {})[k] = S.t + 24 * 30;
  const rival = { military: 'youth', security: 'media', business: 'labor', labor: 'business', clergy: 'youth', media: 'security', youth: 'clergy', regions: 'business' }[k]; g.blocs[rival] = clamp(g.blocs[rival] - 3);
  g.legit = legitimacy(G, i); return { ok: true, msg: `${PLACATE[k]}: ${BLOCS[k].name} +12, ${BLOCS[rival].name} −3 ($${cost.toFixed(1)}B).` };
}
// changing the regime type is a crisis: open up (more democratic) or close down (more authoritarian)
const LADDER = ['democracy', 'hybrid', 'autocracy'];
export function reformProblem(G, i, dir) {
  if(G.S.integrity?.owner===i) return 'Constitutional changes require a vote in Laws and society.';
  const g = gov(G, i); const at = LADDER.indexOf(g.regime); if (g.reformed > G.S.t) return 'The last change of regime is too recent'; if (at < 0) return dir === 'open' ? null : 'Already as closed as it gets'; if (dir === 'open' && at === 0) return 'Already a democracy'; if (dir === 'close' && at === 2) return 'Already an autocracy'; return null; }
export function reform(G, i, dir) {
  const { S } = G; const n = S.nations[i]; const g = gov(G, i); const why = reformProblem(G, i, dir); if (why) return { ok: false, msg: why };
  const at = LADDER.indexOf(g.regime); const was = g.regime; g.regime = at < 0 ? 'hybrid' : LADDER[at + (dir === 'open' ? -1 : 1)];
  n.stab = Math.max(5, n.stab - 15); g.reformed = S.t + 24 * 365;
  if (dir === 'open') { g.blocs.youth = clamp(g.blocs.youth + 15); g.blocs.media = clamp(g.blocs.media + 15); g.blocs.business = clamp(g.blocs.business + 5); g.blocs.security = clamp(g.blocs.security - 15); g.blocs.military = clamp(g.blocs.military - 8); }
  else { g.blocs.security = clamp(g.blocs.security + 12); g.blocs.military = clamp(g.blocs.military + 6); g.blocs.youth = clamp(g.blocs.youth - 15); g.blocs.media = clamp(g.blocs.media - 15); g.blocs.business = clamp(g.blocs.business - 5); }
  if (g.regime === 'democracy' && n.lead) n.lead.elect = S.t + 24 * 365; if (g.regime !== 'democracy' && g.regime !== 'hybrid' && n.lead) n.lead.elect = null;
  else if (n.lead && n.lead.elect == null) n.lead.elect = S.t + 24 * 365;
  g.legit = legitimacy(G, i);
  addNews(S, { kind: 'politics', a: i, head: dir === 'open' ? `${nm(G, i)} opens up` : `${nm(G, i)} tightens its grip`, text: `${nm(G, i)} moves from ${REGIMES[was].name.toLowerCase()} to ${REGIMES[g.regime].name.toLowerCase()}.` });
  return { ok: true, msg: `${REGIMES[was].name} → ${REGIMES[g.regime].name}. The country is shaken (stability −15) while the new order settles.` };
}

// ---- standing orders while the player is away ----
// defend: the Defence minister moves idle armies toward threatened borders each week (the computer's own rebalance)
// solvent: the Finance minister cuts research and development spending before the treasury runs dry
export function standingOrders(G, ctx) {
  const { S } = G; const P = S.player; const n = S.nations[P]; const g = n?.gov; if (!g || !n.alive) return [];
  const did = [];
  if (g.orders.solvent && n.money < 2 && n.budget && (n.budget.res > 0.02 || n.budget.dev > 0.02)) { n.budget.res = Math.max(0, n.budget.res - 0.03); n.budget.dev = Math.max(0, n.budget.dev - 0.03); did.push('Finance cut research and development spending to keep the treasury solvent'); }
  if (g.orders.defend && ctx.redeploy && ctx.weekly) { const k = ctx.redeploy(); if (k) did.push(`Defence moved ${k} formation${k > 1 ? 's' : ''} toward threatened borders`); }
  for (const d of did) addLog(S, 'diplo', `Standing orders: ${d}.`);
  return did;
}

// ---- the daily brief (player only) ----
const CONF = { high: 'High confidence', moderate: 'Moderate confidence', low: 'Low confidence' };
export { CONF };
export function dailyBrief(G, ctx) {
  const { S, W } = G; const P = S.player; const n = S.nations[P]; const g = n?.gov; if (!g) return null;
  const day = Math.floor(S.t / 24); if (S.brief?.day === day) return S.brief;
  const items = []; const mi = g.agencies.military;
  // 1. threats: foreign forces near our ground (seen or last seen), largest first
  const near = ctx.threats();
  for (const x of near.slice(0, 3)) {
    const conf = x.by === 'sight' ? 'high' : x.by === 'satellite' ? (mi.comp > 0.65 ? 'high' : 'moderate') : 'low';
    items.push({ cat: 'intel', conf, src: x.by === 'sight' ? 'Our forces' : x.by === 'satellite' ? 'Satellite imagery' : 'Agents', p: x.loc, text: `${x.atWar ? 'Enemy: ' : ''}${nm(G, x.o)} has ${x.size} near ${W.provinces[x.loc].n}${x.age > 1 ? ` (as of ${Math.round(x.age)} h ago)` : ''}.` });
  }
  // 2. the home front, opening with where the government stands
  items.push({ cat: 'home', conf: 'high', src: 'Chief of staff', text: `Public approval ${g.approval}%, legitimacy ${g.legit}${holdsElections(G, P) ? '' : ` (in a ${REGIMES[g.regime].name.toLowerCase()}, legitimacy is what keeps you in power)`}. Stability ${Math.round(n.stab)}.` });
  const ranked = Object.entries(g.blocs).sort((a, b) => a[1] - b[1]);
  const [lowK, lowV] = ranked[0];
  if (lowV < 40) items.push({ cat: 'home', conf: 'high', src: 'Interior ministry', text: `${BLOCS[lowK].name} are turning against the government (approval ${Math.round(lowV)}).${INFLUENCE[g.regime][lowK] >= 0.15 ? ' They matter a great deal in this system.' : ''}` });
  const cr = coupRisk(G, P); if (cr > 0.02) items.push({ cat: 'home', conf: g.agencies.domestic.comp > 0.6 ? 'moderate' : 'low', src: 'Domestic security', text: `Officers are talking about a coup. Risk this week about ${Math.round(cr * 100)}%. Placate the military or security services, or purge.` });
  for (const [k, a] of Object.entries(g.agencies)) if (a.rogue > 0.2) { items.push({ cat: 'home', conf: 'low', src: 'Inspector general', text: `${AGENCIES[k].name}: rogue cells may be operating without orders (about ${Math.round(a.rogue * 100)}% of officers).` }); break; }
  for (const [r, m] of Object.entries(g.cabinet)) if (!m) { items.push({ cat: 'home', conf: 'high', src: 'Chief of staff', text: `The ministry of ${ROLES[r].name} has no minister.` }); break; } else if (m.loy < 30) { items.push({ cat: 'home', conf: 'moderate', src: 'Chief of staff', text: `${m.name} (${ROLES[r].name}) is disloyal and may leak.` }); break; }
  const prot = ctx.protests(P); if (prot) items.push({ cat: 'home', conf: 'high', src: 'National police', text: `${prot} cit${prot > 1 ? 'ies' : 'y'} with protests or riots.` });
  if (holdsElections(G, P) && n.lead?.elect != null) { const d = Math.round((n.lead.elect - S.t) / 24); if (d < 120) items.push({ cat: 'home', conf: 'moderate', src: 'Party pollsters', text: `Election in ${d} days. Public approval ${g.approval}%.` }); }
  for (const x of crimeBrief(G)) items.push(x);
  for (const x of migrationBrief(G)) items.push(x);
  for (const x of societyBrief(G)) items.push(x);
  for (const x of mediaBrief(G)) items.push(x);
  for (const x of incidentBrief(G)) items.push(x);
  for (const x of interveneBrief(G)) items.push(x);
  for (const x of terrorBrief(G)) items.push(x);
  for (const x of livingBrief(G)) items.push(x);
  for (const x of frontierBrief(G)) items.push(x);
  for (const x of cosmosBrief(G)) items.push(x);
  // 3. the economy
  { const f = S.flow?.[P]; items.push({ cat: 'econ', conf: 'high', src: 'Finance ministry', text: n.money < 0 ? 'The treasury is in deficit: we are running on debt.' : `Treasury $${n.money.toFixed(1)}B${f ? `, ${f.money >= 0 ? '+' : ''}$${f.money.toFixed(2)}B a day` : ''}${n.money < 5 ? '. Running low.' : '.'}` }); }
  // 4. the world: the latest big stories
  const W8 = { war: 6, nuclear: 6, real: 5, peace: 4, un: 3, alliance: 3, intel: 3, cyber: 3, demand: 3, bloc: 2, politics: 2, event: 2, diplo: 2 };
  const big = x => (W8[x.kind] || 1) + (x.a === P || x.b === P ? 6 : 0) + Math.log10(1 + (G.S.nations[x.a]?.gdp ?? ctx.gdpOf?.(x.a) ?? 0)) * 0;
  for (const x of S.news.slice(-40).filter(x => x.kind !== 'cable' && x.t >= S.t - 72).sort((a, b) => big(b) - big(a) || b.t - a.t).slice(0, 3)) items.push({ cat: 'world', conf: x.kind === 'real' ? 'high' : 'moderate', src: x.kind === 'real' ? (x.src || 'Wire services') : 'Embassies', text: x.head + (x.text ? `: ${String(x.text).slice(0, 140)}` : '') });
  S.brief = { day, t: S.t, items: items.slice(0, 10), read: false };
  return S.brief;
}
