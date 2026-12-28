// Game state creation, derived caches, save/load. No DOM.
import { edgeRule } from './terrain.js';
import { applyScenario, scenarioLabel } from './scenario.js';
import { startingForces, deployWeights, allocate } from './forces.js';
import { applyFair } from './balance.js';
import { initMorale } from './empire.js';
import { VERSION, UNITS, MIL_PCT, PPP, TECH_TIER, TECH_EXTRA, TECH_TERRAIN, TECH_BY_ID, NUKES, NATO, CSTO, EU, EXTRA_ALLIANCES, EXTRA_TRADE, TENSIONS, BLD_ORDER, PERSONA } from './data.js';

export let START_DATE = Date.UTC(2026, 11, 3); // game day 0 = 3 Dec of the scenario's start year (2026 by default)
export function setStart(ms) { START_DATE = ms || Date.UTC(2026, 11, 3); }
// ---- The real clock ----
// The calendar is the real US Eastern date and time (in the scenario's year). The simulation runs RATE game hours
// per real hour, so a game day (income, research, building, diplomacy) passes every 5 real hours; armies move and
// fight at PACE on top of that (data.js), five times the real pace. S.rt0 is the real moment (ms) of game hour 0,
// S.rate the rate it was set with, S.yoff the year shift of a scenario.
export const HOUR = 3600000;
export const RATE = 24 / 5;
// Session pace (new game → Pace): a game day every 5 real minutes while you play; the world pauses when you leave.
// The clock still shows real Eastern time (calMs maps game hours to real moments with the current anchor).
export const SESSION_RATE = 24 * 12;
export const rateOf = S => S?.scn?.pace === 'session' ? SESSION_RATE : RATE;
const etFmt = typeof Intl !== 'undefined' ? new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }) : null;
export function etParts(ms = Date.now()) {
  const p = {}; for (const x of etFmt.formatToParts(new Date(ms))) p[x.type] = +x.value;
  return { y: p.year, mo: p.month - 1, d: p.day, h: p.hour % 24, mi: p.minute };
}
export const realTarget = (S, ms = Date.now()) => Math.floor((ms - S.rt0) * (S.rate || 1) / HOUR); // the game hour the real clock is at
export const hourFrac = (S, ms = Date.now()) => (ms - S.rt0) * (S.rate || 1) / HOUR - S.t; // how far into the current game hour
// tie a world to the real clock: new worlds, saves from before the lock, and saves made at another rate
export function lockClock(S, ms = Date.now()) {
  if (S.rt0 == null) S.yoff ??= (S.scn?.year || 2026) - etParts(ms).y;
  const rate = rateOf(S);
  if (rate === SESSION_RATE) { S.rate = rate; S.rt0 = ms - S.t * HOUR / rate; } // a session world: no time passed while away
  else if (S.rt0 == null || S.rate !== rate) { S.rate = rate; S.rt0 = ms - S.t * HOUR / rate; }
  setCal(S);
}
// the calendar of the open world: game hour t -> a time whose UTC fields read as the Eastern date and hour
let CAL = null; const calCache = new Map();
export function setCal(S) { CAL = S && S.rt0 != null ? { rt0: S.rt0, rate: S.rate || 1, yoff: S.yoff || 0 } : null; calCache.clear(); }
export function calMs(t) {
  if (!CAL || !etFmt) return START_DATE + t * HOUR; // no clock (tests, tools): the scenario's own calendar
  const k = Math.floor(t); let v = calCache.get(k); if (v != null) return v;
  const q = etParts(CAL.rt0 + k * HOUR / CAL.rate); v = Date.UTC(q.y + CAL.yoff, q.mo, q.d, q.h, q.mi);
  if (calCache.size > 5000) calCache.clear(); calCache.set(k, v); return v;
}
// now, on the calendar of a world (the real minute)
export function nowCal(S, ms = Date.now()) { const q = etParts(ms); return Date.UTC(q.y + (S?.yoff || 0), q.mo, q.d, q.h, q.mi); }
export const fmtCal = ms => { const d = new Date(ms); return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }) + ` ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };

// Deterministic RNG (mulberry32)
export function rng(state) {
  let a = state.seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); state.seed = a; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function incomeTier(income) { return ({ '1. High income: OECD': 1, '2. High income: nonOECD': 2, '3. Upper middle income': 3, '4. Lower middle income': 4, '5. Low income': 5 })[income] || 4; }

// Build derived, static caches from world.json
export function buildWorld(W) {
  const R = 6371, rad = Math.PI / 180;
  const hav = (a, b) => { const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad; const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(h))); };
  W.codes = Object.keys(W.countries).sort();
  W.cidx = Object.fromEntries(W.codes.map((c, i) => [c, i]));
  W.N = W.codes.length;
  W.P = W.provinces.length; // land provinces are ids 0..P-1; sea zones (if any) follow them
  // sea zones: ~400 km ocean regions. Ships sail zone to zone; armies embark on transports from the coast.
  // Without zone data (an old world.json) coastal provinces keep their direct sea links.
  const SZ = W.seas; const shoreOf = new Map();
  if (SZ && !W.provinces[W.P - 1].zone) {
    SZ.z.forEach(([x, y, lon, lat, ni], k) => W.provinces.push({ id: W.P + k, zone: true, n: ni >= 0 ? SZ.names[ni] : 'Open sea', x, y, lon, lat, c: null, nb: [], coast: false, pop: 0, gdp: 0, area: 0, g: [] }));
    for (const [p, ...zs] of SZ.shore) shoreOf.set(p, zs.map(k => W.P + k));
    W.straits = (SZ.st || []).map(([a, b, n]) => ({ a: W.P + a, b: W.P + b, n }));
  }
  W.NN = W.provinces.length; W.isZone = p => p >= W.P;
  W.edges = W.provinces.map(p => {
    const e = [];
    if (p.zone) { // zone to zone, and zone to every shore it washes
      for (const k of SZ.nb[p.id - W.P]) e.push({ to: W.P + k, km: Math.max(40, hav(p, W.provinces[W.P + k]) * 1.1), sea: true, fixed: -1, zz: true });
      return e;
    }
    p.nb.forEach((q, i) => { const t = p.nbt?.[i]; e.push({ to: q, km: Math.max(30, hav(p, W.provinces[q]) * 1.15), sea: false, terr: t ? { kind: t[0], sev: t[1], pass: t[2], crest: t[3], rr: t[4], river: t[5], range: t[6], cross: t[7] || [] } : null }); });
    const zs = shoreOf.get(p.id);
    for (const q of (p.sea || [])) {
      const fx = (p.seax || []).find(x => x[0] === q); const km = hav(p, W.provinces[q]);
      if (zs && !fx && km > 150) continue; // the open sea is crossed through the zones; short hops (straits, nearby islands) stay
      e.push({ to: q, km: Math.max(60, km * 1.2), sea: true, fixed: fx ? fx[1] : -1 }); // fixed: a bridge or tunnel across the water
    }
    for (const z of zs || []) e.push({ to: z, km: Math.max(40, hav(p, W.provinces[z]) * 1.1), sea: true, fixed: -1, shore: true });
    return e;
  });
  // shores: each zone links back to the coasts it washes
  for (let p = 0; p < W.P; p++) for (const e of W.edges[p]) if (e.shore) W.edges[e.to].push({ to: p, km: e.km, sea: true, fixed: -1, shore: true });
  if (W.terrain) W.edges.forEach((es, from) => { for (const e of es) if (!e.sea) e.mv = edgeRule(W, from, e.to, e.terr); });
  W.dist = (a, b) => hav(W.provinces[a], W.provinces[b]);
  W.coreProvs = W.codes.map(c => W.provinces.filter(p => p.c === c).map(p => p.id));
  return W;
}

let armyId = 1;
export function newArmy(S, owner, loc, units) {
  const id = S.nextArmy++;
  const a = { id, o: owner, loc, u: units.map(t => ({ t, hp: UNITS[t].hp })), path: [], prog: 0 };
  S.armies.push(a);
  return a;
}

export function createGame(W, playerCode, seed = Date.now() % 1e9, scn = null) {
  const N = W.N, P = W.P;
  const S = {
    v: VERSION, nextFormation:1, seed, t: 0, speed: 1, paused: false, player: W.cidx[playerCode], lastReal: Date.now(),
    nations: [], prov: { o: new Array(P), b: new Array(P * BLD_ORDER.length).fill(0), pop: [], gdp: [], fall: new Array(P).fill(0), occ: new Array(P).fill(0), occBy: new Array(P).fill(-1), q: Array.from({ length: P }, () => []) },
    armies: [], nextArmy: 1, wars: [], treaties: [], op: new Array(N * N).fill(0),
    log: [], msgs: {}, missiles: [], fx: [], stats: { battles: 0 }, ai: { enabled: false, lastCall: 0, calls: 0 },
  };
  const rnd = rng(S);
  for (let i = 0; i < P; i++) { const p = W.provinces[i]; S.prov.o[i] = W.cidx[p.c]; S.prov.pop[i] = p.pop; S.prov.gdp[i] = p.gdp; }

  for (let i = 0; i < N; i++) {
    const code = W.codes[i], c = W.countries[code];
    const tier = incomeTier(c.income);
    const techs = new Set([...TECH_TIER[tier], ...(TECH_EXTRA[code] || []), ...(TECH_TERRAIN[code] || [])]);
    for (const t of [...techs]) for (const r of TECH_BY_ID[t]?.req || []) techs.add(r); // prerequisites come with what you start with
    const provs = W.coreProvs[i];
    // capital: province with capital city, else most populous
    let cap = provs.find(id => W.provinces[id].cap) ?? provs.reduce((b, id) => (W.provinces[id].pop > (W.provinces[b]?.pop ?? -1) ? id : b), provs[0]);
    const gdpB = (c.gdp || 50) / 1000;
    S.nations.push({
      money: Math.max(0.05, gdpB * 0.3 / 365 * 40), manpower: (c.pop || 1e5) * 0.004 / 1000, steel: 20 + gdpB * 0.05, oil: 20 + gdpB * 0.05, uranium: NUKES[code] ? 50 : 0, rp: 10,
      techs: [...techs], budget: { res: 0.12, dev: 0.12, wel: 0.08 }, stab: tier <= 2 ? 75 : tier === 3 ? 62 : tier === 4 ? 52 : 40,
      warheads: NUKES[code] || 0, cap, alive: true, tier, lastAI: 0, lastClaude: 0, persona: PERSONA[code] || null, mood: 0,
    });
  }

  // starting buildings: scale with development
  for (let i = 0; i < N; i++) {
    const n = S.nations[i]; const provs = W.coreProvs[i];
    const tier = n.tier;
    for (const id of provs) {
      const p = W.provinces[id]; const rich = p.gdp / ((W.countries[W.codes[i]].gdp || 1) / provs.length);
      const base = tier <= 2 ? 1 : tier === 3 ? 1 : 0;
      setB(S, id, 'industry', Math.min(3, base + (rich > 1.5 ? 1 : 0) + (rich > 4 ? 1 : 0)));
      setB(S, id, 'infra', Math.min(3, (tier <= 2 ? 2 : tier === 3 ? 1 : 0) + (rich > 3 ? 1 : 0)));
      if (tier <= 3 && rich > 1) setB(S, id, 'hospital', tier <= 2 ? 2 : 1);
      if (tier <= 2 && rich > 2) setB(S, id, 'lab', 1);
      // Starting industrial districts are a development proxy, not a facility census.
      if (tier <= 3 && rich > 1.5 && p.gdp > 50000) setB(S, id, 'steelmill', 1);
      if (tier <= 3 && rich > 2.5 && p.gdp > 100000) setB(S, id, 'munitions', 1);
    }
    const cap = n.cap;
    setB(S, cap, 'fort', tier <= 3 ? 2 : 1);
    setB(S, cap, 'hospital', Math.max(getB(S, cap, 'hospital'), 1));
    if (n.techs.includes('jet1') || n.techs.includes('drone1')) setB(S, cap, 'airbase', 1);
    const coastCap = provs.filter(id => W.provinces[id].coast).sort((a, b) => W.provinces[b].pop - W.provinces[a].pop)[0];
    if (coastCap != null && n.techs.includes('navy1')) setB(S, coastCap, 'port', 1);
    if (n.warheads && !['GBR','FRA'].includes(W.codes[i])) {
      const fields=W.codes[i]==='USA' ? provs.filter(p=>['Montana','Wyoming','North Dakota'].includes(W.provinces[p].n)) : [];
      if(fields.length===3)for(const p of fields)setB(S,p,'silo',p===fields[0]?2:3);
      else setB(S,cap,'silo',1);
    }
  }

  // starting militaries: approximate real orders of battle (forces.js), deployed where each nation's threats are
  const pools = [];
  for (let i = 0; i < N; i++) {
    const code = W.codes[i], c = W.countries[code], n = S.nations[i];
    const gdpB = (c.gdp || 50) / 1000;
    const mil = gdpB * (MIL_PCT[code] ?? 1.4) / 100 * (PPP[c.income] || 2);
    const fallback = Math.max(1, Math.min(70, Math.round(Math.sqrt(mil) * 2.4)));
    const has = t => !UNITS[t].tech || n.techs.includes(UNITS[t].tech);
    const coastal = W.coreProvs[i].some(id => W.provinces[id].coast);
    pools[i] = startingForces(code, n.tier, has, coastal, fallback);
  }
  const nbOf = i => { const set = new Set(); for (const p of W.coreProvs[i]) for (const q of W.provinces[p].nb) { const j = W.cidx[W.provinces[q].c]; if (j != null && j !== i) set.add(j); } return [...set]; };
  const ctx = { neighbors: nbOf, strength: i => pools[i].filter(t => UNITS[t].cls !== 'air' && UNITS[t].cls !== 'naval').length, atWar: (a, b) => S.wars.some(w => (w[0] === a && w[1] === b) || (w[0] === b && w[1] === a)), allied: (a, b) => S.treaties.some(t => t.type === 'alliance' && ((t.a === a && t.b === b) || (t.a === b && t.b === a))) };
  const dist = (p, q) => Math.hypot(W.provinces[p].x - W.provinces[q].x, W.provinces[p].y - W.provinces[q].y);
  const spread = (cands, k) => { const out = []; for (const p of cands) { if (out.length >= k) break; if (!out.length || out.every(q => dist(p, q) > 60)) out.push(p); } for (const p of cands) { if (out.length >= k) break; if (!out.includes(p)) out.push(p); } return out; };
  for (let i = 0; i < N; i++) {
    const n = S.nations[i]; const pool = pools[i]; const provs = W.coreProvs[i]; if (!provs.length) continue;
    const byType = {}; for (const t of pool.filter(t => UNITS[t].cls !== 'air' && UNITS[t].cls !== 'naval')) (byType[t] ||= []).push(t);
    const land = []; const order = Object.keys(byType).sort((a, b) => byType[b].length - byType[a].length); while (order.some(t => byType[t].length)) for (const t of order) if (byType[t].length) land.push(byType[t].pop()); // dealt round-robin: every garrison is combined arms
    const air = pool.filter(t => UNITS[t].cls === 'air'), sea = pool.filter(t => UNITS[t].cls === 'naval');
    // land: garrisons on the threatened borders, a reserve at the capital
    const w = deployWeights({ S, W }, i, ctx); const plan = allocate(w, land.length, Math.max(3, Math.min(16, Math.ceil(land.length / 3))));
    let k = 0; for (const [p, m] of plan) { const part = land.slice(k, k + m); k += m; if (part.length) newArmy(S, i, p, part); }
    // air: wings split over up to four bases (the capital, then the provinces nearest the threats)
    if (air.length) { const nb = Math.min(4, Math.max(1, Math.ceil(air.length / 6))); const cands = [n.cap, ...[...w.entries()].sort((a, b) => b[1] - a[1]).map(([p]) => p), ...[...provs].sort((a, b) => S.prov.pop[b] - S.prov.pop[a])];
      const bases = spread([...new Set(cands)], nb); bases.forEach((p, j) => { if (getB(S, p, 'airbase') < 1) setB(S, p, 'airbase', 1); const part = air.filter((_, x) => x % bases.length === j); if (part.length) newArmy(S, i, p, part); }); }
    // sea: fleets split over up to three ports far apart (different coasts and seas)
    if (sea.length) { const coast = provs.filter(id => W.provinces[id].coast).sort((a, b) => (getB(S, b, 'port') - getB(S, a, 'port')) || S.prov.pop[b] - S.prov.pop[a]);
      const np = Math.min(3, Math.max(1, Math.ceil(sea.length / 5))); const ports = coast.length ? spread(coast, np) : [];
      ports.forEach((p, j) => { if (getB(S, p, 'port') < 1) setB(S, p, 'port', 1); const part = sea.filter((_, x) => x % ports.length === j); if (part.length) newArmy(S, i, p, part); }); }
  }
  // Haiti: from scratch — a small national police force
  const hti = W.cidx.HTI; if (hti != null) { S.armies = S.armies.filter(a => a.o !== hti); newArmy(S, hti, S.nations[hti].cap, ['militia', 'militia']); }

  // diplomacy
  const ix = c => W.cidx[c];
  const setOp = (a, b, v) => { if (a == null || b == null) return; S.op[a * N + b] = v; S.op[b * N + a] = v; };
  const addT = (a, b, type) => { if (a == null || b == null || a === b) return; if (!S.treaties.some(t => t.type === type && ((t.a === a && t.b === b) || (t.a === b && t.b === a)))) S.treaties.push({ a, b, type, t: 0 }); };
  const bloc = (list, type, op) => { const l = list.map(ix).filter(x => x != null); for (const a of l) for (const b of l) if (a < b) { addT(a, b, type); if (op) setOp(a, b, Math.max(S.op[a * N + b], op)); } };
  bloc(NATO, 'alliance', 45); bloc(CSTO, 'alliance', 35); bloc(EU, 'trade', 40);
  for (const [a, b] of EXTRA_ALLIANCES) { addT(ix(a), ix(b), 'alliance'); setOp(ix(a), ix(b), 40); }
  for (const [a, b] of EXTRA_TRADE) addT(ix(a), ix(b), 'trade');
  // neighbors: mild positive or neutral, regional flavor
  for (let i = 0; i < N; i++) for (const id of W.coreProvs[i]) for (const q of W.provinces[id].nb) { const j = W.cidx[W.provinces[q].c]; if (j !== i && S.op[i * N + j] === 0) setOp(i, j, 10); }
  for (const [a, b, v] of TENSIONS) setOp(ix(a), ix(b), v);
  // NATO vs CSTO coolness
  for (const a of NATO.map(ix)) for (const b of CSTO.map(ix)) if (a != null && b != null && S.op[a * N + b] > -30) setOp(a, b, -30);

  applyScenario(W, S, scn, rnd); setStart(S.start);
  if (S.scn.fair) applyFair(W, S); // fair balance: pull every nation toward a mid-sized power (balance.js)
  if(!S.scn.fair) {
    // Deterrent patrols begin one sea zone out, drawn from existing fleets.
    for(const [o,n] of S.nations.entries()){
      if(!n.warheads||!n.techs.includes('slbm'))continue;
      const fleet=S.armies.find(a=>a.o===o&&a.u.some(u=>u.t==='sub')&&W.edges[a.loc].some(e=>e.to>=W.P));
      if(!fleet)continue;
      const sea=W.edges[fleet.loc].find(e=>e.to>=W.P).to;
      if(fleet.u.length===1)fleet.loc=sea;
      else{
        fleet.u.splice(fleet.u.findIndex(u=>u.t==='sub'),1);
        newArmy(S,o,sea,['sub']);
      }
    }
    // Playable reserves, not estimates of classified real-world inventories.
    const groups=S.nations.map(()=>0);
    for(const a of S.armies)for(const u of a.u)
      if(['navy','sub','carrier','artillery','bomber'].includes(u.t))groups[a.o]++;
    S.nations.forEach((n,i)=>{
      const scale=Math.min(8,1+Math.floor(Math.sqrt(groups[i])));
      n.msl={cruise:n.techs.includes('cm1')?scale*3:0,
        ballistic:n.techs.includes('srbm1')?scale*2:0,
        hypersonic:n.techs.includes('hyp1')?Math.ceil(scale/3):0};
    });
    // Detach existing formations, preserving national totals and home reserves.
    const us=ix('USA');
    function post(code,name,kind,types){
      const host=ix(code);
      const p=W.coreProvs[host]?.find(q=>W.provinces[q].n===name);
      if(p==null||host!==us&&!S.treaties.some(t=>t.type==='alliance'&&
          ((t.a===us&&t.b===host)||(t.b===us&&t.a===host))))return;
      setB(S,p,kind,Math.max(1,getB(S,p,kind)));
      const moved=[];
      for(const type of types){
        const donor=S.armies.find(a=>a.o===us&&S.prov.o[a.loc]===us&&a.loc!==p&&a.u.length>1&&a.u.some(u=>u.t===type));
        if(!donor)continue;
        donor.u.splice(donor.u.findIndex(u=>u.t===type),1);
        moved.push(type);
      }
      if(moved.length)newArmy(S,us,p,moved);
    }
    post('JPN','Kanto','port',['navy','navy','navy']);
    post('JPN','Kyushu','port',['navy']);
    post('ESP','Cádiz','port',['navy','navy']);
    post('KOR','Gyeonggi','airbase',['airdef','artillery']);
    post('DEU','Baden-Württemberg','airbase',['airdef','artillery']);
    post('USA','Guam','airbase',['airdef']);
  }
  initMorale(W, S); // per-province morale (empire.js)
  S.score = new Array(N).fill(0); S.papers = [];
  S.lastReal = Date.now();
  addLog(S, 'start', `Game begins on ${fmtDate(0)}. You lead ${W.countries[playerCode].name}.${S.scn.year !== 2026 || S.scn.tension !== 'normal' ? ` Scenario: ${scenarioLabel(S.scn)}.` : ''}`);
  return S;
}

export function getB(S, p, k) { return S.prov.b[p * BLD_ORDER.length + BLD_ORDER.indexOf(k)]; }
export function setB(S, p, k, v) { S.prov.b[p * BLD_ORDER.length + BLD_ORDER.indexOf(k)] = v; }

export function fmtDate(t) { return fmtCal(calMs(t)); }
export function addNews(S, item) { (S.news ||= []).push({ t: S.t, ...item, id: (S.newsN = (S.newsN || 0) + 1) }); /* id: the unread badge counts by id, since the feed is capped */ if (S.news.length > 300) S.news.splice(0, S.news.length - 300); }
export function addLog(S, kind, msg, extra) { S.log.push({ t: S.t, kind, msg, ...(extra || {}) }); if (S.log.length > 400) S.log.splice(0, S.log.length - 400); }

// ---- Save versions ----
// S.v is the save format version. Each step upgrades a save by one version, in place.
// Loading a save from a newer build than this one is refused rather than guessed at.
export const MIGRATIONS = {
  // v1 → v2 (v0.55): scenarios, achievements, statistics, chronicle
  1: S => { S.scn ||= { year: 2026, tension: 'normal' }; S.start ||= Date.UTC(2026, 11, 3); S.tally ||= {}; S.ach ||= {}; S.stats ||= { battles: 0 };
    if (S.mkt?.p) { const f = { steel: 0.0015 / 0.03, oil: 0.003 / 0.04, uranium: 0.04 / 0.6 }; for (const k of Object.keys(f)) { if (S.mkt.p[k] != null) S.mkt.p[k] *= f[k]; if (S.mkt.h?.[k]) S.mkt.h[k] = S.mkt.h[k].map(x => +(x * f[k]).toFixed(5)); } } }, // world prices were rescaled in the balance pass
  // v2 → v3: per-province morale, score and ranking, the daily newspaper (empire.js). Morale starts at national stability;
  // the first game day moves it toward its proper target.
  // Existing orders retain the original quote and deliver one unit.
  3: S => { S.nextFormation??=1; },
  2: S => { if (!Array.isArray(S.prov.mor)) S.prov.mor = S.prov.o.map(o => Math.round(S.nations[o]?.stab ?? 50)); S.score ||= S.nations.map(() => 0); S.scoreH ||= []; S.papers ||= []; },
  // v4 → v5: retain the actual serialized front order as stable district IDs.
  // Existing army, march and priority indices continue to refer to that order.
  // Untagged weighted fronts retain their legacy rules until they finish.
  4: S => {
    S.siteOrder??={};
    for(const [p,f] of Object.entries(S.fronts||{})) {
      if(!Array.isArray(f.sites))continue;
      const keys=f.sites.map(s=>s.kind);
      if(keys.every(k=>typeof k==='string'&&k.length)&&new Set(keys).size===keys.length)S.siteOrder[p]=keys;
    }
    // Old damage totals and last-hit timestamps do not reveal precise building condition.
    // Preserve them rather than inventing a per-district damage distribution.
    for(const d of Object.values(S.damage||{}))d.structures??={};
  },
};
export function migrateState(S) {
  if (!S || !Array.isArray(S.nations) || !S.prov) return { ok: false, reason: 'not a saved world' };
  S.v = S.v || 1; const from = S.v;
  if (S.v > VERSION) return { ok: false, reason: `this save comes from a newer version of the game (format ${S.v}; this one reads up to ${VERSION})` };
  while (S.v < VERSION) { const step = MIGRATIONS[S.v]; if (!step) return { ok: false, reason: `no upgrade path from save format ${S.v}` }; step(S); S.v++; (S.migrated ||= []).push(from); }
  return { ok: true, from, to: S.v };
}

// ---- Save format: JSON -> gzip -> base64 ----
export async function packState(S) {
  const json = JSON.stringify({ ...S, fx: [] });
  if (typeof CompressionStream === 'undefined') return 'J' + json;
  const cs = new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'));
  const buf = new Uint8Array(await new Response(cs).arrayBuffer());
  let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return 'G' + btoa(bin);
}
export async function unpackState(str) {
  if (!str) return null;
  if (str[0] === 'J') return JSON.parse(str.slice(1));
  const bin = atob(str.slice(1)); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  const ds = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  const S = JSON.parse(await new Response(ds).text());
  S.fx = []; return S;
}
