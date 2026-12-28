// Scenarios (no DOM; runs in Node). DESIGN.md "Scenarios".
// A new game can start in a later year (a projected world: economies and populations grown,
// research advanced) and at a chosen level of world tension (from détente to the brink of war).
import { TECHS, TENSIONS } from './data.js';

export const BASE_YEAR = 2026, MAX_YEAR = 2040;
export const TENSION = {
  detente: { name: 'Détente', desc: 'Old rivalries have cooled. Hostility is a fraction of today\'s.' },
  normal: { name: 'Present day', desc: 'The world as it stands, with today\'s rivalries.' },
  tense: { name: 'Rising tensions', desc: 'Rivals are angrier, friendships thinner. Wars come sooner.' },
  brink: { name: 'Brink of war', desc: 'Rising tensions, and the bitterest rivalries have already turned into wars.' },
};
export const SCENARIO_DEFAULT = { year: BASE_YEAR, tension: 'normal', aggr: 1 };
export const normScenario = s => ({ year: Math.max(BASE_YEAR, Math.min(MAX_YEAR, Math.round(+s?.year || BASE_YEAR))), tension: TENSION[s?.tension] ? s.tension : 'normal', aggr: Math.max(0, Math.min(2, +(s?.aggr ?? 1) || 0)), ...(s?.classicCapture===true ? {classicCapture:true} : {}), ...(s?.creative ? { creative: true } : {}), ...(s?.pace === 'session' ? { pace: 'session' } : {}), ...(s?.fair ? { fair: true } : {}), ...(s?.challenge ? { challenge: String(s.challenge) } : {}) });
// Creative mode: the player's resources never run out (and, by default, building and training are instant), to try
// everything out. Achievements are off in creative worlds.
export const CREATIVE = { money: 1e5, manpower: 1e5, steel: 1e6, oil: 1e6, uranium: 1e5, rp: 1e6, ammo: 1e6 };
export const AGGR = [[0.5, 'Peaceful'], [1, 'Normal'], [1.5, 'Aggressive'], [2, 'Warlike']];
export const startDateOf = scn => Date.UTC(normScenario(scn).year, 11, 3);
export const scenarioLabel = scn => { const s = normScenario(scn); return `${s.pace === 'session' ? 'Session · ' : ''}${s.fair ? 'Fair · ' : ''}${s.creative ? 'Creative · ' : ''}${s.year} · ${TENSION[s.tension].name}${s.aggr !== 1 ? ` · ${(AGGR.find(a => a[0] === s.aggr) || [0, `AI ${Math.round(s.aggr * 100)}%`])[1]} AI` : ''}`; };

// by income tier (1 rich … 5 poor): annual real growth, population growth, technologies researched a year
const GROW = [0, 0.018, 0.025, 0.035, 0.045, 0.04];
const POPG = [0, 0.002, 0.006, 0.01, 0.018, 0.025];
const TECHY = [0, 4, 3, 2, 1, 0.5];
const NO_AUTO = new Set(['nuke1', 'nuke2', 'icbm']); // the years that pass never hand anyone the Bomb

// called by createGame once the 2026 world is built
export function applyScenario(W, S, scnIn, rnd) {
  const scn = normScenario(scnIn); S.scn = scn; S.start = startDateOf(scn); if (scn.aggr !== 1) S.aggr = scn.aggr;
  const k = scn.year - BASE_YEAR;
  if (k > 0) {
    for (let p = 0; p < W.P; p++) { const i = S.prov.o[p]; const tier = S.nations[i]?.tier || 3; S.prov.gdp[p] *= (1 + GROW[tier]) ** k; S.prov.pop[p] = Math.round(S.prov.pop[p] * (1 + POPG[tier]) ** k); }
    for (const n of S.nations) {
      const g = (1 + GROW[n.tier]) ** k; n.money *= g; n.steel *= g; n.oil *= g; n.manpower *= (1 + POPG[n.tier]) ** k;
      let want = TECHY[n.tier] * k; const have = new Set(n.techs);
      while (want >= 1 || (want > 0 && rnd() < want)) {
        want -= 1;
        const open = TECHS.filter(t => !have.has(t.id) && !NO_AUTO.has(t.id) && (t.req || []).every(r => have.has(r)));
        if (!open.length) break; open.sort((a, b) => a.cost - b.cost || a.id.localeCompare(b.id));
        const pick = open[Math.floor(rnd() * Math.min(3, open.length))]; have.add(pick.id);
      }
      n.techs = [...have];
    }
  }
  const N = W.N; const ix = c => W.cidx[c];
  if (scn.tension === 'detente') for (let j = 0; j < N * N; j++) if (S.op[j] < 0) S.op[j] = Math.round(S.op[j] * 0.35);
  if (scn.tension === 'tense' || scn.tension === 'brink') for (let j = 0; j < N * N; j++) S.op[j] = S.op[j] < 0 ? Math.max(-100, Math.round(S.op[j] * 1.5)) : Math.round(S.op[j] * 0.8);
  if (scn.tension === 'brink') for (const [a, b, v] of TENSIONS) { const x = ix(a), y = ix(b); if (v <= -80 && x != null && y != null && !S.wars.some(w => (w[0] === x && w[1] === y) || (w[0] === y && w[1] === x))) { S.wars.push([x, y]); const d = S.nations[y]; d.manpower += W.coreProvs[y].reduce((t, p) => t + S.prov.pop[p], 0) * 0.004 / 1000; d.mobT = 0; } } // the attacked side has already mobilized
  return scn;
}
